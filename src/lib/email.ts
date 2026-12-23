import * as React from "react";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { getCatalog } from "@/lib/store/catalog";
import {
  findOrderByBookingRef,
  saveOrderToRuntimeAndCookie,
} from "@/lib/store/runtime-store";
import {
  generateTicketQrBuffer,
  generateTicketQrDataUrl,
  type TicketQrPayload,
} from "@/lib/qr";
import {
  TicketConfirmationEmail,
  type EmailTicketItem,
} from "@/emails/TicketConfirmationEmail";
import { formatCents, formatEventDate, formatEventTime } from "@/lib/utils";

export interface EmailDispatchResult {
  sent: boolean;
  mode: "resend" | "preview";
  recipient: string;
  messageId?: string;
  previewHtml?: string;
  warning?: string;
}

export async function sendTicketConfirmationEmail(
  bookingRef: string,
  options?: { includePreviewHtml?: boolean; userId?: string }
): Promise<EmailDispatchResult> {
  const order = await findOrderByBookingRef(bookingRef, options?.userId);
  if (!order) {
    throw new Error(`Order ${bookingRef} not found`);
  }

  const catalog = getCatalog();
  const event = catalog.eventsById.get(order.eventId);
  const venue = event ? catalog.venuesById.get(event.venueId) : null;
  if (!event || !venue) {
    throw new Error(`Event or venue for order ${bookingRef} not found`);
  }

  const seatMap = new Map(venue.seats.map((s) => [s.id, s]));
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const ticketsUrl = `${appUrl}/tickets/${encodeURIComponent(order.bookingRef)}`;
  const isDining = venue.type === "FINE_DINING";

  const payloads = order.tickets.map((t) => {
    const seat = seatMap.get(t.seatId);
    const payload: TicketQrPayload = {
      platform: "SIGHTLINE",
      bookingRef: order.bookingRef,
      ticketCode: t.ticketCode,
      eventTitle: event.title,
      venueName: venue.name,
      seatLabel: seat?.label ?? t.seatId,
      section: seat?.section ?? "General",
      row: seat?.row ?? "A",
      startsAt: event.startsAt,
    };
    return { ticket: t, seat, payload };
  });

  const apiKey = process.env.RESEND_API_KEY?.trim();

  const buildEmailElement = (items: EmailTicketItem[]) =>
    React.createElement(TicketConfirmationEmail, {
      customerName: order.customerName,
      bookingRef: order.bookingRef,
      eventTitle: event.title,
      eventSubtitle: event.subtitle,
      venueName: venue.name,
      venueAddress: venue.address,
      venueCity: venue.city,
      eventDate: formatEventDate(event.startsAt),
      eventTime: formatEventTime(event.startsAt),
      doorsTime: event.doorsOpenAt ? formatEventTime(event.doorsOpenAt) : null,
      accentColor: event.accentColor,
      isDining,
      totalFormatted: formatCents(order.totalCents, order.currency),
      paymentProvider: order.paymentProvider,
      ticketsUrl,
      tickets: items,
    });

  if (!apiKey) {
    const previewItems: EmailTicketItem[] = await Promise.all(
      payloads.map(async ({ ticket, seat, payload }) => ({
        ticketCode: ticket.ticketCode,
        section: seat?.section ?? "General",
        row: seat?.row ?? "A",
        seatLabel: seat?.label ?? ticket.seatId,
        tierLabel: ticket.tierLabel,
        priceFormatted: formatCents(ticket.priceCents, order.currency),
        qrSrc: await generateTicketQrDataUrl(payload),
        capacity: seat?.capacity ?? 1,
      }))
    );

    const previewHtml = await render(buildEmailElement(previewItems));
    return {
      sent: false,
      mode: "preview",
      recipient: order.customerEmail,
      previewHtml,
      warning:
        "RESEND_API_KEY is not configured yet. Showing the full rendered React Email ticket preview.",
    };
  }

  const attachments: Array<{
    filename: string;
    content: Buffer;
    contentId: string;
  }> = [];

  const cidItems: EmailTicketItem[] = await Promise.all(
    payloads.map(async ({ ticket, seat, payload }) => {
      const contentId = `qr-${ticket.ticketCode.toLowerCase()}`;
      const pngBuffer = await generateTicketQrBuffer(payload);
      attachments.push({
        filename: `${ticket.ticketCode}.png`,
        content: pngBuffer,
        contentId,
      });

      return {
        ticketCode: ticket.ticketCode,
        section: seat?.section ?? "General",
        row: seat?.row ?? "A",
        seatLabel: seat?.label ?? ticket.seatId,
        tierLabel: ticket.tierLabel,
        priceFormatted: formatCents(ticket.priceCents, order.currency),
        qrSrc: `cid:${contentId}`,
        capacity: seat?.capacity ?? 1,
      };
    })
  );

  const html = await render(buildEmailElement(cidItems));
  const resend = new Resend(apiKey);
  const from = process.env.EMAIL_FROM || "Sightline Tickets <onboarding@resend.dev>";

  const { data, error } = await resend.emails.send({
    from,
    to: [order.customerEmail],
    subject: `Your Sightline Pass: ${event.title} (${order.bookingRef})`,
    html,
    attachments: attachments.map((a) => ({
      filename: a.filename,
      content: a.content,
      content_id: a.contentId,
    })),
  });

  if (error) {
    console.error("Resend email delivery error:", error);
    let previewHtml: string | undefined;
    if (options?.includePreviewHtml) {
      const previewItems: EmailTicketItem[] = await Promise.all(
        payloads.map(async ({ ticket, seat, payload }) => ({
          ticketCode: ticket.ticketCode,
          section: seat?.section ?? "General",
          row: seat?.row ?? "A",
          seatLabel: seat?.label ?? ticket.seatId,
          tierLabel: ticket.tierLabel,
          priceFormatted: formatCents(ticket.priceCents, order.currency),
          qrSrc: await generateTicketQrDataUrl(payload),
          capacity: seat?.capacity ?? 1,
        }))
      );
      previewHtml = await render(buildEmailElement(previewItems));
    }
    return {
      sent: false,
      mode: "preview",
      recipient: order.customerEmail,
      previewHtml,
      warning: error.message || "Resend rejected email delivery.",
    };
  }

  order.emailSentAt = new Date().toISOString();
  await saveOrderToRuntimeAndCookie(order);

  let previewHtml: string | undefined;
  if (options?.includePreviewHtml) {
    const previewItems: EmailTicketItem[] = await Promise.all(
      payloads.map(async ({ ticket, seat, payload }) => ({
        ticketCode: ticket.ticketCode,
        section: seat?.section ?? "General",
        row: seat?.row ?? "A",
        seatLabel: seat?.label ?? ticket.seatId,
        tierLabel: ticket.tierLabel,
        priceFormatted: formatCents(ticket.priceCents, order.currency),
        qrSrc: await generateTicketQrDataUrl(payload),
        capacity: seat?.capacity ?? 1,
      }))
    );
    previewHtml = await render(buildEmailElement(previewItems));
  }

  return {
    sent: true,
    mode: "resend",
    recipient: order.customerEmail,
    messageId: data?.id,
    previewHtml,
  };
}
