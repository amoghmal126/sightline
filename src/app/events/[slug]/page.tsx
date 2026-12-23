import { notFound } from "next/navigation";
import { getEventDetailBySlug } from "@/lib/booking/event-queries";
import { BookingWorkspace } from "@/components/booking/BookingWorkspace";

export const dynamic = "force-dynamic";

export default async function EventBookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventDetailBySlug(slug);

  if (!event) {
    notFound();
  }

  return <BookingWorkspace initialEvent={event} />;
}
