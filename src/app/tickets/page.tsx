import { getServerSession } from "@/lib/auth";
import { getUserOrdersWithTickets } from "@/lib/booking/ticket-queries";
import { AuthNavbar } from "@/components/layout/AuthNavbar";
import { MyTicketsClient } from "@/components/tickets/MyTicketsClient";

export const dynamic = "force-dynamic";

export default async function MyTicketsPage() {
  const session = await getServerSession();
  const orders = session?.user
    ? await getUserOrdersWithTickets(session.user.id)
    : [];

  return (
    <div className="hud-grid-bg min-h-screen bg-[#09090B]">
      <AuthNavbar />
      <MyTicketsClient
        isAuthenticated={Boolean(session?.user)}
        userName={session?.user?.name}
        orders={orders}
      />
    </div>
  );
}
