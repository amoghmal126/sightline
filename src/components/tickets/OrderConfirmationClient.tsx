"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Loader2,
  Mail,
  Printer,
  Send,
  Sparkles,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TicketStub3D } from "./TicketStub3D";
import { PrintableTicketPass } from "./PrintableTicketPass";
import { formatCents, formatEventDate, formatEventTime } from "@/lib/utils";
import type { OrderDetailDTO } from "@/types/booking";

interface OrderConfirmationClientProps {
  order: OrderDetailDTO;
  justConfirmed?: boolean;
}

export function OrderConfirmationClient({
  order,
  justConfirmed = false,
}: OrderConfirmationClientProps) {
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    sent: boolean;
    message: string;
  } | null>(
    order.emailSentAt
      ? {
          sent: true,
          message: `Confirmation email delivered to ${order.customerEmail}`,
        }
      : null
  );
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const handleDispatchEmail = async (openPreview: boolean) => {
    setSendingEmail(true);
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(order.bookingRef)}/email?preview=1`,
        { method: "POST" }
      );
      const data = (await res.json()) as {
        email?: {
          sent: boolean;
          mode: string;
          recipient: string;
          previewHtml?: string;
          warning?: string;
        };
        error?: string;
      };

      if (!res.ok || !data.email) {
        setEmailStatus({
          sent: false,
          message: data.error || "Could not dispatch confirmation email.",
        });
      } else {
        if (data.email.previewHtml) {
          setPreviewHtml(data.email.previewHtml);
          if (openPreview || !data.email.sent) {
            setPreviewOpen(true);
          }
        }
        setEmailStatus({
          sent: data.email.sent,
          message: data.email.sent
            ? `Real confirmation email sent via Resend to ${data.email.recipient}!`
            : data.email.warning ||
              `Email preview generated for ${data.email.recipient} (set RESEND_API_KEY in .env for live inbox delivery).`,
        });
      }
    } catch {
      setEmailStatus({
        sent: false,
        message: "Network error while triggering email confirmation.",
      });
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <>
      <main className="no-print mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/tickets">
            <Button variant="glass" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              All My Tickets
            </Button>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="glass"
              size="sm"
              disabled={sendingEmail}
              onClick={() => handleDispatchEmail(true)}
            >
              {sendingEmail ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Eye className="h-3.5 w-3.5 text-sky-300" />
              )}
              Preview Email Pass
            </Button>
            <Button
              variant="glass"
              size="sm"
              disabled={sendingEmail}
              onClick={() => handleDispatchEmail(false)}
            >
              <Send className="h-3.5 w-3.5 text-violet-300" />
              Resend Email
            </Button>
            <Button
              variant="electric"
              size="sm"
              onClick={() => window.print()}
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </Button>
          </div>
        </div>

        {/* Celebratory Confirmation Header */}
        <div className="hud-glass-strong relative mt-6 overflow-hidden rounded-3xl p-6 sm:p-8">
          <div
            className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full opacity-25 blur-3xl"
            style={{ backgroundColor: order.event.accentColor }}
          />
          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="emerald" className="px-3 py-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {justConfirmed ? "Reservation Confirmed!" : "Confirmed Booking"}
                </Badge>
                <span className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-0.5 font-mono text-xs font-bold text-sky-300">
                  {order.bookingRef}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {order.event.title}
              </h1>
              <p className="mt-1 text-sm text-zinc-400">
                {order.event.venue.name} · {order.event.venue.city} ·{" "}
                {formatEventDate(order.event.startsAt)} at{" "}
                {formatEventTime(order.event.startsAt)}
              </p>

              {/* Email delivery status bar */}
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2 text-xs text-zinc-300">
                <Mail className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                <span>
                  {emailStatus
                    ? emailStatus.message
                    : `Confirmation pass prepared for ${order.customerEmail}. Click "Preview Email Pass" or add RESEND_API_KEY for live delivery.`}
                </span>
              </div>
            </div>

            {/* Payment Receipt Mini-Card */}
            <div className="w-full shrink-0 rounded-2xl border border-white/10 bg-black/40 p-4 text-xs lg:w-72">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                Order Receipt
              </p>
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-zinc-400">
                  <span>Tickets ({order.tickets.length})</span>
                  <span className="font-mono">{formatCents(order.subtotalCents)}</span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Service Fee</span>
                  <span className="font-mono">{formatCents(order.serviceFeeCents)}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 font-display text-sm font-bold text-white">
                  <span>Total Paid</span>
                  <span>{formatCents(order.totalCents, order.currency)}</span>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 font-mono text-[10px] text-zinc-500">
                <span>Provider: {order.paymentProvider}</span>
                <span className="truncate pl-2">{order.transactionId}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 3D Collectible Ticket Stubs Showcase */}
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                Collectible 3D Ticket Stubs
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                Move Your Cursor Over Each Pass to Inspect Holographic Foil
              </h2>
            </div>
            <Link href={`/events/${order.event.slug}`}>
              <Button variant="glass" size="sm">
                <Ticket className="h-3.5 w-3.5 text-sky-400" />
                Re-Enter 3D Venue
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3">
            {order.tickets.map((ticket, idx) => (
              <TicketStub3D
                key={ticket.id}
                order={order}
                ticket={ticket}
                index={idx}
                totalInOrder={order.tickets.length}
              />
            ))}
          </div>
        </section>
      </main>

      {/* Print-only optimized clean physical sheet */}
      <PrintableTicketPass order={order} />

      {/* React Email Receipt Live Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Confirmation Email Preview (React Email)</DialogTitle>
            <DialogDescription>
              Exact movie-ticket-style email rendered for {order.customerEmail} via Resend
              + React Email with embedded QR codes.
            </DialogDescription>
          </DialogHeader>
          {previewHtml && (
            <div className="mt-3 overflow-hidden rounded-2xl border border-white/15 bg-[#09090B]">
              <iframe
                title="Confirmation Email Preview"
                srcDoc={previewHtml}
                className="h-[68vh] w-full border-0"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
