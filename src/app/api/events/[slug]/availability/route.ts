import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { SeatAvailabilityStatus } from "@/types/booking";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const holdToken = request.nextUrl.searchParams.get("holdToken");
    const now = new Date();

    const event = await prisma.event.findUnique({
      where: { slug },
      select: {
        id: true,
        tickets: {
          where: { status: { not: "CANCELLED" } },
          select: { seatId: true },
        },
        seatHolds: {
          where: { expiresAt: { gt: now } },
          select: { seatId: true, holdToken: true, expiresAt: true },
        },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const statuses: Record<
      string,
      { status: SeatAvailabilityStatus; holdExpiresAt?: string | null }
    > = {};

    for (const hold of event.seatHolds) {
      const isMine = Boolean(holdToken && hold.holdToken === holdToken);
      statuses[hold.seatId] = {
        status: isMine ? "HELD_BY_ME" : "HELD_BY_OTHER",
        holdExpiresAt: hold.expiresAt.toISOString(),
      };
    }

    for (const ticket of event.tickets) {
      statuses[ticket.seatId] = { status: "SOLD" };
    }

    return NextResponse.json({
      eventId: event.id,
      updatedAt: now.toISOString(),
      statuses,
    });
  } catch (error) {
    console.error("GET /api/events/[slug]/availability failed:", error);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}
