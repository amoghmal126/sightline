"use client";

import { formatCents, formatEventDate, formatEventTime } from "@/lib/utils";
import type { OrderDetailDTO } from "@/types/booking";

export function PrintableTicketPass({ order }: { order: OrderDetailDTO }) {
  const isDining = order.event.venue.type === "FINE_DINING";

  return (
    <div className="print-only hidden p-6 text-zinc-950">
      <div className="border-b-2 border-zinc-900 pb-4">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-600">
          SIGHTLINE OFFICIAL ENTRY PASS · REF {order.bookingRef}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{order.event.title}</h1>
        <p className="text-sm text-zinc-700">
          {order.event.venue.name} · {order.event.venue.address}
        </p>
        <p className="mt-1 font-mono text-sm font-semibold">
          {formatEventDate(order.event.startsAt)} at {formatEventTime(order.event.startsAt)}
        </p>
      </div>

      <div className="mt-6 space-y-4">
        {order.tickets.map((ticket) => (
          <div
            key={ticket.id}
            className="flex items-center justify-between rounded-xl border-2 border-dashed border-zinc-400 p-4"
          >
            <div>
              <p className="font-mono text-xs uppercase text-zinc-500">
                {ticket.tierLabel}
              </p>
              <p className="text-lg font-bold">{ticket.seat.section}</p>
              <p className="font-mono text-sm font-semibold">
                {isDining
                  ? `${ticket.seat.label} (${ticket.seat.capacity} Guests)`
                  : `Row ${ticket.seat.row} · Seat ${ticket.seat.number}`}
              </p>
              <p className="mt-2 font-mono text-xs text-zinc-600">
                Guest: {order.customerName} · Code: {ticket.ticketCode}
              </p>
              <p className="font-mono text-xs text-zinc-600">
                Paid: {formatCents(ticket.priceCents, order.currency)} ({order.paymentProvider})
              </p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ticket.qrDataUrl}
              alt={`Printable QR ${ticket.ticketCode}`}
              className="h-28 w-28 border border-zinc-300 p-1"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
