import { NextRequest, NextResponse } from "next/server";
import { getCatalog } from "@/lib/store/catalog";
import {
  getActiveHoldsForEvent,
  getSoldSeatIdsForEvent,
} from "@/lib/store/runtime-store";
import type { SeatAvailabilityStatus } from "@/types/booking";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const holdToken = request.nextUrl.searchParams.get("holdToken");
    const catalog = getCatalog();
    const event = catalog.eventsBySlug.get(slug);

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    const dynamicSold = await getSoldSeatIdsForEvent(event.id);
    const dynamicHolds = await getActiveHoldsForEvent(event.id);

    const statuses: Record<
      string,
      { status: SeatAvailabilityStatus; holdExpiresAt?: string | null }
    > = {};

    for (const sid of event.initialOtherHeldSeatIds) {
      statuses[sid] = { status: "HELD_BY_OTHER" };
    }

    for (const hold of dynamicHolds) {
      const isMine = Boolean(holdToken && hold.holdToken === holdToken);
      for (const sid of hold.seatIds) {
        statuses[sid] = {
          status: isMine ? "HELD_BY_ME" : "HELD_BY_OTHER",
          holdExpiresAt: hold.expiresAt,
        };
      }
    }

    for (const sid of event.initialSoldSeatIds) {
      statuses[sid] = { status: "SOLD" };
    }
    for (const sid of dynamicSold) {
      statuses[sid] = { status: "SOLD" };
    }

    return NextResponse.json({
      eventId: event.id,
      updatedAt: new Date().toISOString(),
      statuses,
    });
  } catch (error) {
    console.error("GET /api/events/[slug]/availability failed:", error);
    return NextResponse.json({ error: "Failed to check availability" }, { status: 500 });
  }
}
