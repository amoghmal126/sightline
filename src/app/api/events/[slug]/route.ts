import { NextRequest, NextResponse } from "next/server";
import { getEventDetailBySlug } from "@/lib/booking/event-queries";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const holdToken = request.nextUrl.searchParams.get("holdToken");
    const event = await getEventDetailBySlug(slug, { holdToken });

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    return NextResponse.json({ event });
  } catch (error) {
    console.error("GET /api/events/[slug] failed:", error);
    return NextResponse.json({ error: "Failed to load event details" }, { status: 500 });
  }
}
