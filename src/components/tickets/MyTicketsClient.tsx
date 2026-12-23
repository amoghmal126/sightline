"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Calendar,
  Lock,
  MapPin,
  Sparkles,
  Ticket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AuthModal } from "@/components/layout/AuthModal";
import { TicketStub3D } from "./TicketStub3D";
import { formatCents, formatEventDate, formatEventTime } from "@/lib/utils";
import type { OrderDetailDTO } from "@/types/booking";

interface MyTicketsClientProps {
  isAuthenticated: boolean;
  userName?: string | null;
  orders: OrderDetailDTO[];
}

export function MyTicketsClient({
  isAuthenticated,
  userName,
  orders,
}: MyTicketsClientProps) {
  const [authOpen, setAuthOpen] = useState(false);
  const router = useRouter();

  // Lazy Login Prompt when visiting "My Tickets" as a guest
  if (!isAuthenticated) {
    return (
      <main className="mx-auto flex min-h-[75vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
        <div className="hud-glass-strong w-full rounded-3xl p-8 sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-500/15 text-violet-300 shadow-[0_0_36px_-8px_rgba(168,85,247,0.7)]">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-bold text-white">
            Sign In to View Your 3D Tickets
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
            Guests can browse and explore every 3D venue freely. Sign in to unlock your
            confirmed QR passes, holographic 3D ticket stubs, and printable receipts.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button variant="primary" size="lg" onClick={() => setAuthOpen(true)}>
              <Sparkles className="h-4 w-4" />
              Sign In / Create Pass
            </Button>
            <Link href="/">
              <Button variant="glass" size="lg">
                Continue Exploring Venues
              </Button>
            </Link>
          </div>
        </div>

        <AuthModal
          open={authOpen}
          onOpenChange={setAuthOpen}
          contextMessage="Sign in to open your collectible 3D tickets and QR confirmation passes."
          onAuthenticated={() => router.refresh()}
        />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-sky-400">
            Sightline Vault · {userName}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            My Collectible Tickets
          </h1>
        </div>
        <Link href="/">
          <Button variant="glass" size="md">
            Explore More 3D Venues
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="hud-glass mt-12 rounded-3xl p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-sky-400/70" />
          <h2 className="mt-4 font-display text-xl font-bold text-white">
            No Tickets Claimed Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Step inside The Obsidian Dome, Lumière Grand IMAX, or Aurelia Sky Terrace to
            preview your first-person sightline and book your first collectible pass.
          </p>
          <Link href="/" className="mt-6 inline-block">
            <Button variant="primary" size="lg">
              Discover 3D Events
            </Button>
          </Link>
        </div>
      ) : (
        <div className="mt-10 space-y-12">
          {orders.map((order) => (
            <section
              key={order.id}
              className="hud-glass rounded-3xl p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="emerald">{order.status}</Badge>
                    <span className="font-mono text-xs font-bold text-sky-300">
                      {order.bookingRef}
                    </span>
                    <span className="font-mono text-xs text-zinc-500">
                      · {formatCents(order.totalCents, order.currency)} ({order.paymentProvider})
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-2xl font-bold text-white">
                    {order.event.title}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-sky-400" />
                      {formatEventDate(order.event.startsAt)} ·{" "}
                      {formatEventTime(order.event.startsAt)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-violet-400" />
                      {order.event.venue.name} · {order.event.venue.city}
                    </span>
                  </div>
                </div>

                <Link href={`/tickets/${encodeURIComponent(order.bookingRef)}`}>
                  <Button variant="electric" size="sm">
                    Open Pass, Print &amp; Email
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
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
          ))}
        </div>
      )}
    </main>
  );
}
