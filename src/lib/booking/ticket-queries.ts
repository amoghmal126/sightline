import { prisma } from "@/lib/prisma";
import { generateTicketQrDataUrl } from "@/lib/qr";
import type { OrderDetailDTO } from "@/types/booking";

async function hydrateOrderWithQr(
  order: {
    id: string;
    bookingRef: string;
    status: string;
    subtotalCents: number;
    serviceFeeCents: number;
    totalCents: number;
    currency: string;
    paymentProvider: string;
    transactionId: string | null;
    customerEmail: string;
    customerName: string;
    emailSentAt: Date | null;
    createdAt: Date;
    event: {
      id: string;
      slug: string;
      title: string;
      subtitle: string;
      category: OrderDetailDTO["event"]["category"];
      artistOrHost: string;
      accentColor: string;
      startsAt: Date;
      endsAt: Date;
      doorsOpenAt: Date | null;
      venue: {
        name: string;
        city: string;
        address: string;
        type: OrderDetailDTO["event"]["venue"]["type"];
      };
    };
    tickets: Array<{
      id: string;
      ticketCode: string;
      priceCents: number;
      tierLabel: string;
      status: string;
      seat: {
        section: string;
        row: string;
        number: number;
        label: string;
        seatType: OrderDetailDTO["tickets"][number]["seat"]["seatType"];
        capacity: number;
      };
    }>;
  }
): Promise<OrderDetailDTO> {
  const hydratedTickets = await Promise.all(
    order.tickets.map(async (t) => {
      const qrDataUrl = await generateTicketQrDataUrl({
        platform: "SIGHTLINE",
        bookingRef: order.bookingRef,
        ticketCode: t.ticketCode,
        eventTitle: order.event.title,
        venueName: order.event.venue.name,
        seatLabel: t.seat.label,
        section: t.seat.section,
        row: t.seat.row,
        startsAt: order.event.startsAt.toISOString(),
      });

      return {
        id: t.id,
        ticketCode: t.ticketCode,
        priceCents: t.priceCents,
        tierLabel: t.tierLabel,
        status: t.status,
        qrDataUrl,
        seat: t.seat,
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
    emailSentAt: order.emailSentAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    event: {
      id: order.event.id,
      slug: order.event.slug,
      title: order.event.title,
      subtitle: order.event.subtitle,
      category: order.event.category,
      artistOrHost: order.event.artistOrHost,
      accentColor: order.event.accentColor,
      startsAt: order.event.startsAt.toISOString(),
      endsAt: order.event.endsAt.toISOString(),
      doorsOpenAt: order.event.doorsOpenAt?.toISOString() ?? null,
      venue: order.event.venue,
    },
    tickets: hydratedTickets,
  };
}

export async function getOrderDetailByBookingRef(
  bookingRef: string,
  userId?: string
): Promise<OrderDetailDTO | null> {
  const order = await prisma.order.findFirst({
    where: {
      bookingRef,
      ...(userId ? { userId } : {}),
    },
    include: {
      event: {
        include: {
          venue: {
            select: { name: true, city: true, address: true, type: true },
          },
        },
      },
      tickets: {
        include: {
          seat: {
            select: {
              section: true,
              row: true,
              number: true,
              label: true,
              seatType: true,
              capacity: true,
            },
          },
        },
        orderBy: [
          { seat: { section: "asc" } },
          { seat: { row: "asc" } },
          { seat: { number: "asc" } },
        ],
      },
    },
  });

  if (!order) return null;
  return hydrateOrderWithQr(order);
}

export async function getUserOrdersWithTickets(
  userId: string
): Promise<OrderDetailDTO[]> {
  const orders = await prisma.order.findMany({
    where: {
      userId,
      status: "CONFIRMED",
    },
    include: {
      event: {
        include: {
          venue: {
            select: { name: true, city: true, address: true, type: true },
          },
        },
      },
      tickets: {
        include: {
          seat: {
            select: {
              section: true,
              row: true,
              number: true,
              label: true,
              seatType: true,
              capacity: true,
            },
          },
        },
        orderBy: [
          { seat: { section: "asc" } },
          { seat: { row: "asc" } },
          { seat: { number: "asc" } },
        ],
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return Promise.all(orders.map(hydrateOrderWithQr));
}
