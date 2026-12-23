"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Eye,
  MapPin,
  Sparkles,
  Box,
  Layers,
  Armchair,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  formatCents,
  formatEventDate,
  formatEventTime,
  getCategoryLabel,
  getVenueTypeLabel,
} from "@/lib/utils";
import type { EventSummaryDTO } from "@/types/booking";

interface HeroSpotlightProps {
  featuredEvent: EventSummaryDTO;
  quickVenueEvents: EventSummaryDTO[];
}

export function HeroSpotlight({ featuredEvent, quickVenueEvents }: HeroSpotlightProps) {
  const occupancyPct = Math.round(
    ((featuredEvent.totalSeats - featuredEvent.availableCount) /
      Math.max(1, featuredEvent.totalSeats)) *
      100
  );

  return (
    <section className="relative overflow-hidden border-b border-white/[0.07]">
      {/* Ambient radial light blooms */}
      <div
        className="pointer-events-none absolute -left-32 -top-40 h-[520px] w-[520px] rounded-full opacity-25 blur-[130px]"
        style={{ background: featuredEvent.accentColor }}
      />
      <div className="pointer-events-none absolute -right-24 top-10 h-[440px] w-[440px] rounded-full bg-sky-500/20 blur-[140px]" />

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-20">
        {/* Left editorial hero */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="violet" className="px-3 py-1">
              <Sparkles className="h-3 w-3" />
              Real-Time 3D Venue Sightlines
            </Badge>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
              WebGL · 60fps InstancedMesh
            </span>
          </div>

          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Step inside the venue{" "}
            <span className="bg-gradient-to-r from-sky-300 via-violet-300 to-fuchsia-300 bg-clip-text text-transparent">
              before you book.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Orbit 3D concert arenas, IMAX halls, and skyline dining rooms. Fly straight to
            eye-level in any seat to inspect your exact sightline—then reserve in seconds.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link href={`/events/${featuredEvent.slug}`}>
              <Button variant="primary" size="lg" className="h-12 px-6 text-sm">
                <Eye className="h-4 w-4" />
                Enter {featuredEvent.venue.name} in 3D
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#catalog">
              <Button variant="glass" size="lg" className="h-12 px-5">
                Browse All Experiences
              </Button>
            </a>
          </div>

          {/* 3-Architecture Spatial Telemetry Strip */}
          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {quickVenueEvents.map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.slug}`}
                className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.06]"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: ev.accentColor,
                      boxShadow: `0 0 12px ${ev.accentColor}`,
                    }}
                  />
                  <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                </div>
                <p className="mt-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-500">
                  {getVenueTypeLabel(ev.venue.type)}
                </p>
                <p className="mt-0.5 font-display text-sm font-semibold text-zinc-100">
                  {ev.venue.name}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {ev.availableCount} of {ev.totalSeats}{" "}
                  {ev.venue.type === "FINE_DINING" ? "tables" : "seats"} open
                </p>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Right Featured Event Spatial Telemetry Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5"
        >
          <div className="hud-glass-strong relative overflow-hidden rounded-3xl p-6">
            {/* Subtle top spatial stage wire illustration */}
            <div className="relative mb-5 overflow-hidden rounded-2xl border border-white/10 bg-[#07070B] p-5">
              <div
                className="pointer-events-none absolute inset-0 opacity-30"
                style={{
                  background: `radial-gradient(circle at 50% 0%, ${featuredEvent.accentColor}, transparent 68%)`,
                }}
              />
              {/* Stylized schematic 3D bowl arcs */}
              <svg
                viewBox="0 0 320 140"
                className="relative z-10 h-32 w-full"
                fill="none"
                aria-hidden="true"
              >
                {/* Stage */}
                <rect
                  x="110"
                  y="14"
                  width="100"
                  height="16"
                  rx="4"
                  fill="rgba(168,85,247,0.35)"
                  stroke="#C084FC"
                  strokeWidth="1.2"
                />
                <text
                  x="160"
                  y="25"
                  textAnchor="middle"
                  fill="#E9D5FF"
                  fontSize="7"
                  fontFamily="monospace"
                  letterSpacing="2"
                >
                  STAGE RIG
                </text>
                {/* Concentric 3D bowl curves */}
                <path
                  d="M 96 52 Q 160 72 224 52"
                  stroke="#F59E0B"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="4 5"
                />
                <path
                  d="M 66 76 Q 160 112 254 76"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="4 6"
                />
                <path
                  d="M 40 100 Q 160 148 280 100"
                  stroke="#6366F1"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray="4 6"
                />
                {/* Sightline ray */}
                <line
                  x1="192"
                  y1="95"
                  x2="160"
                  y2="24"
                  stroke="#A855F7"
                  strokeWidth="1"
                  strokeDasharray="2 3"
                />
                <circle cx="192" cy="95" r="4.5" fill="#A855F7" />
                <circle
                  cx="192"
                  cy="95"
                  r="9"
                  stroke="#A855F7"
                  strokeOpacity="0.45"
                  strokeWidth="1.2"
                />
              </svg>

              <div className="relative z-10 mt-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-sky-300">
                  <Box className="h-3 w-3" />
                  Interactive 3D Mesh
                </span>
                <span>EYE-LEVEL FOV 52°</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Badge variant="violet">{getCategoryLabel(featuredEvent.category)}</Badge>
              <span className="font-mono text-xs text-zinc-400">
                From{" "}
                <span className="font-semibold text-white">
                  {formatCents(featuredEvent.minPriceCents)}
                </span>
              </span>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-white">
              {featuredEvent.title}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">{featuredEvent.subtitle}</p>

            <div className="mt-4 space-y-2 border-y border-white/[0.08] py-3.5 text-xs text-zinc-300">
              <div className="flex items-center gap-2">
                <Calendar className="h-3.5 w-3.5 text-sky-400" />
                <span>
                  {formatEventDate(featuredEvent.startsAt)} ·{" "}
                  {formatEventTime(featuredEvent.startsAt)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-violet-400" />
                <span>
                  {featuredEvent.venue.name} · {featuredEvent.venue.city}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-zinc-400">
                <Armchair className="h-3.5 w-3.5 text-emerald-400" />
                <strong className="text-zinc-100">{featuredEvent.availableCount}</strong> seats
                available
              </span>
              <span className="font-mono text-[11px] text-zinc-500">{occupancyPct}% claimed</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-sky-400"
                style={{ width: `${Math.max(8, occupancyPct)}%` }}
              />
            </div>

            <Link href={`/events/${featuredEvent.slug}`} className="mt-5 block">
              <Button variant="electric" className="w-full" size="lg">
                <Layers className="h-4 w-4" />
                Inspect Seats &amp; View From Seat
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
