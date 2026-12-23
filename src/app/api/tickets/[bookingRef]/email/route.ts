import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendTicketConfirmationEmail } from "@/lib/email";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ bookingRef: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { bookingRef } = await context.params;
    const includePreviewHtml =
      request.nextUrl.searchParams.get("preview") === "1";

    const order = await prisma.order.findFirst({
      where: {
        bookingRef,
        userId: session.user.id,
      },
      select: { id: true, bookingRef: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const result = await sendTicketConfirmationEmail(order.bookingRef, {
      includePreviewHtml,
    });

    return NextResponse.json({ email: result });
  } catch (error) {
    console.error("POST /api/tickets/[bookingRef]/email failed:", error);
    return NextResponse.json(
      { error: "Failed to dispatch confirmation email." },
      { status: 500 }
    );
  }
}
