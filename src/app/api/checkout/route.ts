import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateOrderPricing } from "@/lib/booking/pricing";
import { getPaymentProcessor, type MockDemoOutcome } from "@/lib/payments";
import { sendTicketConfirmationEmail } from "@/lib/email";
import { generateBookingRef, generateTicketCode } from "@/lib/utils";

const checkoutSchema = z.object({
  eventId: z.string().min(1),
  holdToken: z.string().min(1),
  customerEmail: z.string().email(),
  customerName: z.string().min(1).max(120),
  cardLast4: z.string().optional(),
  demoOutcome: z.enum(["SUCCESS", "CARD_DECLINED", "HOLD_EXPIRED"]).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        { error: "Authentication required to complete checkout.", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your checkout details.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { eventId, holdToken, customerEmail, customerName, cardLast4, demoOutcome } =
      parsed.data;

    const now = new Date();

    // 1. Verify active, unexpired holds owned by this user
    const activeHolds = await prisma.seatHold.findMany({
      where: {
        eventId,
        holdToken,
        userId: session.user.id,
        expiresAt: { gt: now },
      },
      include: {
        seat: true,
      },
    });

    if (activeHolds.length === 0) {
      return NextResponse.json(
        {
          error: "Your 10-minute seat hold has expired. Please re-select your seats.",
          code: "HOLD_EXPIRED",
        },
        { status: 410 }
      );
    }

    // 2. Load event & authoritative pricing tiers
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        venue: true,
        pricingTiers: true,
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const tierMap = new Map(event.pricingTiers.map((t) => [t.tierKey, t]));
    const pricedItems = activeHolds.map((hold) => {
      const tier = tierMap.get(hold.seat.tierKey);
      return {
        seatId: hold.seatId,
        seat: hold.seat,
        priceCents: tier?.priceCents ?? 9900,
        tierLabel: tier?.label ?? hold.seat.tierKey,
      };
    });

    const pricing = calculateOrderPricing(pricedItems.map((i) => i.priceCents));
    const bookingRef = generateBookingRef();

    // 3. Execute payment via PaymentProcessor adapter pattern
    const processor = getPaymentProcessor();
    const chargeResult = await processor.charge(pricing.totalCents, "USD", bookingRef, {
      eventTitle: event.title,
      customerEmail,
      cardLast4,
      demoOutcome: demoOutcome as MockDemoOutcome | undefined,
    });

    if (!chargeResult.success) {
      // If simulating Hold Expired, release the hold cleanly in PostgreSQL too
      if (chargeResult.errorCode === "HOLD_EXPIRED") {
        await prisma.seatHold.deleteMany({
          where: { holdToken, userId: session.user.id },
        });
      }

      return NextResponse.json(
        {
          error: chargeResult.errorMessage || "Payment could not be completed.",
          code: chargeResult.errorCode || "PAYMENT_FAILED",
          provider: chargeResult.provider,
        },
        { status: chargeResult.errorCode === "HOLD_EXPIRED" ? 410 : 402 }
      );
    }

    // 4. Atomically commit CONFIRMED Order + Tickets and remove consumed holds
    const committedOrder = await prisma.$transaction(async (tx) => {
      // Re-verify holds still exist and haven't expired during the 1.5s gateway latency
      const verifiedHolds = await tx.seatHold.findMany({
        where: {
          eventId,
          holdToken,
          userId: session.user.id,
          expiresAt: { gt: new Date() },
        },
      });

      if (verifiedHolds.length !== activeHolds.length) {
        throw new Error("HOLD_EXPIRED_MID_CHARGE");
      }

      const order = await tx.order.create({
        data: {
          bookingRef,
          userId: session.user.id,
          eventId: event.id,
          status: "CONFIRMED",
          subtotalCents: pricing.subtotalCents,
          serviceFeeCents: pricing.serviceFeeCents,
          totalCents: pricing.totalCents,
          currency: "USD",
          paymentProvider: chargeResult.provider,
          transactionId: chargeResult.transactionId,
          customerEmail,
          customerName,
          tickets: {
            create: pricedItems.map((item) => ({
              ticketCode: generateTicketCode(),
              eventId: event.id,
              seatId: item.seatId,
              priceCents: item.priceCents,
              tierLabel: item.tierLabel,
              status: "VALID",
            })),
          },
        },
        include: {
          tickets: {
            include: { seat: true },
          },
        },
      });

      // Consume the temporary seat holds
      await tx.seatHold.deleteMany({
        where: { holdToken, userId: session.user.id },
      });

      return order;
    });

    // 5. Trigger real confirmation email with QR code via Resend + React Email
    let emailDispatch: { sent: boolean; mode: string; warning?: string } = {
      sent: false,
      mode: "preview",
    };
    try {
      const emailResult = await sendTicketConfirmationEmail(committedOrder.bookingRef);
      emailDispatch = {
        sent: emailResult.sent,
        mode: emailResult.mode,
        warning: emailResult.warning,
      };
    } catch (emailErr) {
      console.error("Post-checkout email dispatch error:", emailErr);
    }

    return NextResponse.json(
      {
        order: {
          id: committedOrder.id,
          bookingRef: committedOrder.bookingRef,
          status: committedOrder.status,
          totalCents: committedOrder.totalCents,
          paymentProvider: committedOrder.paymentProvider,
          transactionId: committedOrder.transactionId,
          ticketCount: committedOrder.tickets.length,
        },
        email: emailDispatch,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "HOLD_EXPIRED_MID_CHARGE") {
      return NextResponse.json(
        {
          error: "Your seat hold expired during payment processing. Please try again.",
          code: "HOLD_EXPIRED",
        },
        { status: 410 }
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          error: "Database double-booking protection prevented a duplicate seat reservation.",
          code: "SEAT_CONFLICT",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/checkout failed:", error);
    return NextResponse.json(
      { error: "Checkout failed unexpectedly. Please try again." },
      { status: 500 }
    );
  }
}
