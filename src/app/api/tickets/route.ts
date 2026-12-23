import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { getUserOrdersWithTickets } from "@/lib/booking/ticket-queries";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        { error: "Sign in to view your tickets." },
        { status: 401 }
      );
    }

    const orders = await getUserOrdersWithTickets(session.user.id);
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/tickets failed:", error);
    return NextResponse.json(
      { error: "Failed to load tickets." },
      { status: 500 }
    );
  }
}
