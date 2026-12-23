import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { releaseSeatHolds } from "@/lib/booking/hold-service";
import {
  getMemoryStore,
  purgeExpiredMemoryHolds,
  readCookieHold,
} from "@/lib/store/runtime-store";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ holdToken: string }> }
) {
  try {
    const { holdToken } = await context.params;
    purgeExpiredMemoryHolds();

    const store = getMemoryStore();
    const memHold = store.holdsByToken.get(holdToken);
    const cookieHold = await readCookieHold();
    const hold =
      memHold ?? (cookieHold?.holdToken === holdToken ? cookieHold : null);

    if (!hold || new Date(hold.expiresAt).getTime() <= Date.now()) {
      return NextResponse.json({ active: false, seatIds: [] }, { status: 404 });
    }

    return NextResponse.json({
      active: true,
      holdToken: hold.holdToken,
      eventId: hold.eventId,
      seatIds: hold.seatIds,
      expiresAt: hold.expiresAt,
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
