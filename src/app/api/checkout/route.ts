import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { getCatalog } from "@/lib/store/catalog";
import {
  getMemoryStore,
  getSoldSeatIdsForEvent,
  purgeExpiredMemoryHolds,
  readCookieHold,
  saveOrderToRuntimeAndCookie,
  writeCookieHold,
  type StoredOrderRecord,
} from "@/lib/store/runtime-store";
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

    purgeExpiredMemoryHolds();
    const store = getMemoryStore();

    // Look up active hold in memory OR signed cookie fallback (works cleanly across Vercel serverless instances)
    const memHold = store.holdsByToken.get(holdToken);
    const cookieHold = await readCookieHold();
    const activeHold =
      memHold ??
      (cookieHold && cookieHold.holdToken === holdToken ? cookieHold : null);

    if (
      !activeHold ||
      activeHold.eventId !== eventId ||
      activeHold.userId !== session.user.id ||
      new Date(activeHold.expiresAt).getTime() <= Date.now()
    ) {
      return NextResponse.json(
        {
          error: "Your 10-minute seat hold has expired. Please re-select your seats.",
          code: "HOLD_EXPIRED",
        },
        { status: 410 }
      );
    }

    const catalog = getCatalog();
    const event = catalog.eventsById.get(eventId);
    const venue = event ? catalog.venuesById.get(event.venueId) : null;
    if (!event || !venue) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const seatMap = new Map(venue.seats.map((s) => [s.id, s]));
    const tierMap = new Map(event.pricingTiers.map((t) => [t.tierKey, t]));
    const alreadySold = await getSoldSeatIdsForEvent(event.id);

    for (const sid of activeHold.seatIds) {
      if (event.initialSoldSeatIds.has(sid) || alreadySold.has(sid)) {
        return NextResponse.json(
          {
            error: "One of your seats is no longer available.",
            code: "SEAT_CONFLICT",
          },
          { status: 409 }
        );
      }
    }

    const pricedItems = activeHold.seatIds.map((seatId) => {
      const seat = seatMap.get(seatId)!;
      const tier = tierMap.get(seat.tierKey);
      return {
        seatId,
        priceCents: tier?.priceCents ?? 9900,
        tierLabel: tier?.label ?? seat.tierKey,
      };
    });

    const pricing = calculateOrderPricing(pricedItems.map((i) => i.priceCents));
    const bookingRef = generateBookingRef();

    // Execute payment via PaymentProcessor adapter pattern
    const processor = getPaymentProcessor();
    const chargeResult = await processor.charge(pricing.totalCents, "USD", bookingRef, {
      eventTitle: event.title,
      customerEmail,
      cardLast4,
      demoOutcome: demoOutcome as MockDemoOutcome | undefined,
    });

    if (!chargeResult.success) {
      if (chargeResult.errorCode === "HOLD_EXPIRED") {
        store.holdsByToken.delete(holdToken);
        await writeCookieHold(null);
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

    const committedOrder: StoredOrderRecord = {
      id: `ord_${crypto.randomBytes(6).toString("hex")}`,
      bookingRef,
      userId: session.user.id,
      eventId: event.id,
      eventSlug: event.slug,
      status: "CONFIRMED",
      subtotalCents: pricing.subtotalCents,
      serviceFeeCents: pricing.serviceFeeCents,
      totalCents: pricing.totalCents,
      currency: "USD",
      paymentProvider: chargeResult.provider,
      transactionId: chargeResult.transactionId,
      customerEmail,
      customerName,
      emailSentAt: null,
      createdAt: new Date().toISOString(),
      tickets: pricedItems.map((item) => ({
        id: `tkt_${crypto.randomBytes(5).toString("hex")}`,
        ticketCode: generateTicketCode(),
        seatId: item.seatId,
        priceCents: item.priceCents,
        tierLabel: item.tierLabel,
        status: "VALID",
      })),
    };

    // Persist order in runtime memory + signed HTTP-only cookie and release hold
    await saveOrderToRuntimeAndCookie(committedOrder);
    store.holdsByToken.delete(holdToken);
    await writeCookieHold(null);

    // Trigger Resend + React Email confirmation (graceful preview fallback if RESEND_API_KEY unset)
    let emailDispatch: { sent: boolean; mode: string; warning?: string } = {
      sent: false,
      mode: "preview",
    };
    try {
      const emailResult = await sendTicketConfirmationEmail(committedOrder.bookingRef, {
        userId: session.user.id,
      });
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
    console.error("POST /api/checkout failed:", error);
    return NextResponse.json(
      { error: "Checkout failed unexpectedly. Please try again." },
      { status: 500 }
    );
  }
}
