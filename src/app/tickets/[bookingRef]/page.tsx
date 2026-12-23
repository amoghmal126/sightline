import { notFound } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { getOrderDetailByBookingRef } from "@/lib/booking/ticket-queries";
import { AuthNavbar } from "@/components/layout/AuthNavbar";
import { OrderConfirmationClient } from "@/components/tickets/OrderConfirmationClient";

export const dynamic = "force-dynamic";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ bookingRef: string }>;
  searchParams: Promise<{ confirmed?: string }>;
}) {
  const { bookingRef } = await params;
  const { confirmed } = await searchParams;
  const session = await getServerSession();

  const order = await getOrderDetailByBookingRef(bookingRef, session?.user?.id);

  if (!order) {
    notFound();
  }

  return (
    <div className="hud-grid-bg min-h-screen bg-[#09090B]">
      <div className="no-print">
        <AuthNavbar />
      </div>
      <OrderConfirmationClient order={order} justConfirmed={confirmed === "1"} />
    </div>
  );
}
