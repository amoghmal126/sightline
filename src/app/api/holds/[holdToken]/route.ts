import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { releaseSeatHolds } from "@/lib/booking/hold-service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ holdToken: string }> }
) {
  try {
    const { holdToken } = await context.params;
    const now = new Date();
    const holds = await prisma.seatHold.findMany({
      where: { holdToken, expiresAt: { gt: now } },
      select: { seatId: true, eventId: true, expiresAt: true },
    });

    if (holds.length === 0) {
      return NextResponse.json({ active: false, seatIds: [] }, { status: 404 });
    }

    return NextResponse.json({
      active: true,
      holdToken,
      eventId: holds[0].eventId,
      seatIds: holds.map((h) => h.seatId),
      expiresAt: holds[0].expiresAt.toISOString(),
    });
  } catch (error) {
    console.error("GET /api/holds/[holdToken] failed:", error);
    return NextResponse.json({ error: "Failed to check hold" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ holdToken: string }> }
) {
  try {
    const session = await getServerSession();
    const { holdToken } = await context.params;
    const releasedCount = await releaseSeatHolds(holdToken, session?.user?.id);
    return NextResponse.json({ released: releasedCount });
  } catch (error) {
    console.error("DELETE /api/holds/[holdToken] failed:", error);
    return NextResponse.json({ error: "Failed to release seat hold" }, { status: 500 });
  }
}
