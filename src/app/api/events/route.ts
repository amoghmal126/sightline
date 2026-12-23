import { NextRequest, NextResponse } from "next/server";
import { getPublishedEvents } from "@/lib/booking/event-queries";
import type { EventCategory } from "@/types/booking";

const VALID_CATEGORIES = new Set<EventCategory>(["CONCERT", "MOVIE", "SHOW", "DINING"]);

export async function GET(request: NextRequest) {
  try {
    const categoryParam = request.nextUrl.searchParams.get("category")?.toUpperCase();
    const category =
      categoryParam && VALID_CATEGORIES.has(categoryParam as EventCategory)
        ? (categoryParam as EventCategory)
        : undefined;

    const events = await getPublishedEvents(category);
    return NextResponse.json({ events });
  } catch (error) {
    console.error("GET /api/events failed:", error);
    return NextResponse.json({ error: "Failed to load events" }, { status: 500 });
  }
}
