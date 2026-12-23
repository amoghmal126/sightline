import { getCatalog } from "@/lib/store/catalog";
import {
  findOrderByBookingRef,
  getAllOrdersForViewer,
  type StoredOrderRecord,
} from "@/lib/store/runtime-store";
import { generateTicketQrDataUrl } from "@/lib/qr";
import type { OrderDetailDTO } from "@/types/booking";

async function hydrateOrderWithQr(order: StoredOrderRecord): Promise<OrderDetailDTO | null> {
  const catalog = getCatalog();
  const event = catalog.eventsById.get(order.eventId);
  if (!event) return null;
  const venue = catalog.venuesById.get(event.venueId);
  if (!venue) return null;

  const seatMap = new Map(venue.seats.map((s) => [s.id, s]));

  const hydratedTickets = await Promise.all(
    order.tickets.map(async (t) => {
      const seat = seatMap.get(t.seatId);
      const seatInfo = seat
        ? {
            section: seat.section,
            row: seat.row,
            number: seat.number,
            label: seat.label,
            seatType: seat.seatType,
            capacity: seat.capacity,
          }
        : {
            section: "General",
            row: "A",
            number: 1,
            label: t.seatId,
            seatType: "STANDARD" as const,
            capacity: 1,
          };

      const qrDataUrl = await generateTicketQrDataUrl({
        platform: "SIGHTLINE",
        bookingRef: order.bookingRef,
        ticketCode: t.ticketCode,
        eventTitle: event.title,
        venueName: venue.name,
        seatLabel: seatInfo.label,
        section: seatInfo.section,
        row: seatInfo.row,
        startsAt: event.startsAt,
      });

      return {
        id: t.id,
        ticketCode: t.ticketCode,
        priceCents: t.priceCents,
        tierLabel: t.tierLabel,
        status: t.status,
        qrDataUrl,
        seat: seatInfo,
      };
    })
  );

  return {
    id: order.id,
    bookingRef: order.bookingRef,
    status: order.status,
    subtotalCents: order.subtotalCents,
    serviceFeeCents: order.serviceFeeCents,
    totalCents: order.totalCents,
    currency: order.currency,
    paymentProvider: order.paymentProvider,
    transactionId: order.transactionId,
    customerEmail: order.customerEmail,
    customerName: order.customerName,
    emailSentAt: order.emailSentAt,
    createdAt: order.createdAt,
    event: {
      id: event.id,
      slug: event.slug,
      title: event.title,
      subtitle: event.subtitle,
      category: event.category,
      artistOrHost: event.artistOrHost,
      accentColor: event.accentColor,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      doorsOpenAt: event.doorsOpenAt,
      venue: {
        name: venue.name,
        city: venue.city,
        address: venue.address,
        type: venue.type,
      },
    },
    tickets: hydratedTickets,
  };
}

export async function getOrderDetailByBookingRef(
  bookingRef: string,
  userId?: string
): Promise<OrderDetailDTO | null> {
  const order = await findOrderByBookingRef(bookingRef, userId);
  if (!order) return null;
  return hydrateOrderWithQr(order);
}

export async function getUserOrdersWithTickets(
  userId: string
): Promise<OrderDetailDTO[]> {
  const orders = await getAllOrdersForViewer(userId);
  const hydrated = await Promise.all(orders.map(hydrateOrderWithQr));
  return hydrated.filter((o): o is OrderDetailDTO => o !== null);
}
