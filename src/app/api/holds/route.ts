import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth";
import { acquireSeatHolds, HoldServiceError } from "@/lib/booking/hold-service";

const createHoldSchema = z.object({
  eventId: z.string().min(1),
  seatIds: z.array(z.string().min(1)).min(1).max(6),
  previousHoldToken: z.string().nullable().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        { error: "Please sign in to lock seats and proceed to checkout.", code: "UNAUTHORIZED" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createHoldSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid seat hold request.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const hold = await acquireSeatHolds({
      eventId: parsed.data.eventId,
      seatIds: parsed.data.seatIds,
      userId: session.user.id,
      previousHoldToken: parsed.data.previousHoldToken,
    });

    return NextResponse.json({ hold }, { status: 201 });
  } catch (error) {
    if (error instanceof HoldServiceError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    console.error("POST /api/holds failed:", error);
    return NextResponse.json(
      { error: "Could not lock selected seats. Please try again." },
      { status: 500 }
    );
  }
}
