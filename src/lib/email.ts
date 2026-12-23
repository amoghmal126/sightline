import * as React from "react";
import { Resend } from "resend";
import { render } from "@react-email/render";
import { prisma } from "@/lib/prisma";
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
  options?: { includePreviewHtml?: boolean }
): Promise<EmailDispatchResult> {
  const order = await prisma.order.findUnique({
    where: { bookingRef },
    include: {
      event: {
        include: { venue: true },
      },
      tickets: {
        include: { seat: true },
        orderBy: [{ seat: { section: "asc" } }, { seat: { row: "asc" } }, { seat: { number: "asc" } }],
      },
    },
  });

  if (!order) {
    throw new Error(`Order ${bookingRef} not found`);
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const ticketsUrl = `${appUrl}/tickets/${encodeURIComponent(order.bookingRef)}`;
  const isDining = order.event.venue.type === "FINE_DINING";

  const payloads = order.tickets.map((t) => {
    const payload: TicketQrPayload = {
      platform: "SIGHTLINE",
      bookingRef: order.bookingRef,
      ticketCode: t.ticketCode,
      eventTitle: order.event.title,
      venueName: order.event.venue.name,
      seatLabel: t.seat.label,
      section: t.seat.section,
      row: t.seat.row,
      startsAt: order.event.startsAt.toISOString(),
    };
    return { ticket: t, payload };
  });

  const apiKey = process.env.RESEND_API_KEY?.trim();

  // Build preview HTML (uses data URLs so browsers render QR codes inside modal preview)
  const buildEmailElement = (items: EmailTicketItem[]) =>
    React.createElement(TicketConfirmationEmail, {
      customerName: order.customerName,
      bookingRef: order.bookingRef,
      eventTitle: order.event.title,
      eventSubtitle: order.event.subtitle,
      venueName: order.event.venue.name,
      venueAddress: order.event.venue.address,
      venueCity: order.event.venue.city,
      eventDate: formatEventDate(order.event.startsAt),
      eventTime: formatEventTime(order.event.startsAt),
      doorsTime: order.event.doorsOpenAt ? formatEventTime(order.event.doorsOpenAt) : null,
      accentColor: order.event.accentColor,
      isDining,
      totalFormatted: formatCents(order.totalCents, order.currency),
      paymentProvider: order.paymentProvider,
      ticketsUrl,
      tickets: items,
    });

  // Preview mode fallback when RESEND_API_KEY is not yet configured in .env
  if (!apiKey) {
    const previewItems: EmailTicketItem[] = await Promise.all(
      payloads.map(async ({ ticket, payload }) => ({
        ticketCode: ticket.ticketCode,
        section: ticket.seat.section,
        row: ticket.seat.row,
        seatLabel: ticket.seat.label,
        tierLabel: ticket.tierLabel,
        priceFormatted: formatCents(ticket.priceCents, order.currency),
        qrSrc: await generateTicketQrDataUrl(payload),
        capacity: ticket.seat.capacity,
      }))
    );

    const previewHtml = await render(buildEmailElement(previewItems));
    return {
      sent: false,
      mode: "preview",
      recipient: order.customerEmail,
      previewHtml,
      warning:
        "RESEND_API_KEY is not configured in .env yet. Rendered local email preview instead.",
    };
  }

  // Real Resend delivery using inline CID PNG QR attachments (renders cleanly in Gmail/Apple Mail/Outlook)
  const attachments: Array<{
    filename: string;
    content: Buffer;
    contentId: string;
  }> = [];

  const cidItems: EmailTicketItem[] = await Promise.all(
    payloads.map(async ({ ticket, payload }) => {
      const contentId = `qr-${ticket.ticketCode.toLowerCase()}`;
      const pngBuffer = await generateTicketQrBuffer(payload);
      attachments.push({
        filename: `${ticket.ticketCode}.png`,
        content: pngBuffer,
        contentId,
      });

      return {
        ticketCode: ticket.ticketCode,
        section: ticket.seat.section,
        row: ticket.seat.row,
        seatLabel: ticket.seat.label,
        tierLabel: ticket.tierLabel,
        priceFormatted: formatCents(ticket.priceCents, order.currency),
        qrSrc: `cid:${contentId}`,
        capacity: ticket.seat.capacity,
      };
    })
  );

  const html = await render(buildEmailElement(cidItems));
  const resend = new Resend(apiKey);
  const from = process.env.EMAIL_FROM || "Sightline Tickets <onboarding@resend.dev>";

  const { data, error } = await resend.emails.send({
    from,
    to: [order.customerEmail],
    subject: `Your Sightline Pass: ${order.event.title} (${order.bookingRef})`,
    html,
    attachments: attachments.map((a) => ({
      filename: a.filename,
      content: a.content,
      content_id: a.contentId,
    })),
  });

  if (error) {
    console.error("Resend email delivery error:", error);
    // Also generate browser-viewable preview HTML if requested
    let previewHtml: string | undefined;
    if (options?.includePreviewHtml) {
      const previewItems: EmailTicketItem[] = await Promise.all(
        payloads.map(async ({ ticket, payload }) => ({
          ticketCode: ticket.ticketCode,
          section: ticket.seat.section,
          row: ticket.seat.row,
          seatLabel: ticket.seat.label,
          tierLabel: ticket.tierLabel,
          priceFormatted: formatCents(ticket.priceCents, order.currency),
          qrSrc: await generateTicketQrDataUrl(payload),
          capacity: ticket.seat.capacity,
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

  await prisma.order.update({
    where: { id: order.id },
    data: { emailSentAt: new Date() },
  });

  let previewHtml: string | undefined;
  if (options?.includePreviewHtml) {
    const previewItems: EmailTicketItem[] = await Promise.all(
      payloads.map(async ({ ticket, payload }) => ({
        ticketCode: ticket.ticketCode,
        section: ticket.seat.section,
        row: ticket.seat.row,
        seatLabel: ticket.seat.label,
        tierLabel: ticket.tierLabel,
        priceFormatted: formatCents(ticket.priceCents, order.currency),
        qrSrc: await generateTicketQrDataUrl(payload),
        capacity: ticket.seat.capacity,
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
