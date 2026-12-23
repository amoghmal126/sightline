"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Clapperboard,
  Eye,
  MapPin,
  Music,
  Sparkles,
  UtensilsCrossed,
  Layers,
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatCents,
  formatEventDate,
  formatEventTime,
  getCategoryLabel,
  getVenueTypeLabel,
} from "@/lib/utils";
import type { EventCategory, EventSummaryDTO } from "@/types/booking";

type FilterValue = "ALL" | EventCategory;

const CATEGORY_TABS: Array<{
  value: FilterValue;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { value: "ALL", label: "All Experiences", icon: Sparkles },
  { value: "CONCERT", label: "Concerts", icon: Music },
  { value: "MOVIE", label: "Cinema", icon: Clapperboard },
  { value: "SHOW", label: "Live Shows", icon: Layers },
  { value: "DINING", label: "Fine Dining", icon: UtensilsCrossed },
];

export function EventCatalog({ events }: { events: EventSummaryDTO[] }) {
  const [activeCategory, setActiveCategory] = useState<FilterValue>("ALL");

  const filteredEvents = useMemo(() => {
    if (activeCategory === "ALL") return events;
    return events.filter((e) => e.category === activeCategory);
  }, [events, activeCategory]);

  return (
    <section id="catalog" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-sky-400">
            Now Booking · Spatial Venues
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
            Select an Event to Explore in 3D
          </h2>
        </div>

        <Tabs
          value={activeCategory}
          onValueChange={(v) => setActiveCategory(v as FilterValue)}
        >
          <TabsList className="flex-wrap">
            {CATEGORY_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger key={tab.value} value={tab.value}>
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </div>

      <motion.div
        layout
        className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
      >
        <AnimatePresence mode="popLayout">
          {filteredEvents.map((event) => {
            const isDining = event.venue.type === "FINE_DINING";
            const availableRatio =
              event.totalSeats > 0 ? event.availableCount / event.totalSeats : 0;

            return (
              <motion.article
                key={event.id}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.28 }}
                className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/[0.09] bg-[#101016] transition-all duration-300 hover:border-white/20 hover:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]"
              >
                {/* Spatial Accent Header Banner */}
                <div className="relative h-40 overflow-hidden border-b border-white/[0.07] bg-[#0B0B10] p-5">
                  <div
                    className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full opacity-35 blur-3xl transition-opacity duration-500 group-hover:opacity-55"
                    style={{ backgroundColor: event.accentColor }}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:22px_22px]" />

                  <div className="relative z-10 flex items-center justify-between">
                    <Badge
                      variant={
                        event.category === "CONCERT"
                          ? "violet"
                          : event.category === "MOVIE"
                          ? "sky"
                          : event.category === "DINING"
                          ? "amber"
                          : "emerald"
                      }
                    >
                      {getCategoryLabel(event.category)}
                    </Badge>
                    <span className="rounded-full border border-white/10 bg-black/50 px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-zinc-300 backdrop-blur-md">
                      {getVenueTypeLabel(event.venue.type)}
                    </span>
                  </div>

                  <div className="relative z-10 mt-6">
                    <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400">
                      {event.artistOrHost}
                    </p>
                    <h3 className="mt-1 line-clamp-1 font-display text-xl font-bold text-white transition-colors group-hover:text-sky-200">
                      {event.title}
                    </h3>
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-5">
                  <p className="line-clamp-2 text-sm leading-relaxed text-zinc-400">
                    {event.description}
                  </p>

                  <div className="mt-4 space-y-2 text-xs text-zinc-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-sky-400" />
                      <span>
                        {formatEventDate(event.startsAt)} · {formatEventTime(event.startsAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-violet-400" />
                      <span>
                        {event.venue.name} · {event.venue.city}
                      </span>
                    </div>
                  </div>

                  <div className="mt-auto pt-5">
                    <div className="flex items-end justify-between border-t border-white/[0.08] pt-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                          {isDining ? "Table Reservations" : "Tickets From"}
                        </p>
                        <p className="font-display text-lg font-bold text-white">
                          {formatCents(event.minPriceCents)}
                          <span className="ml-1 text-xs font-normal text-zinc-500">
                            – {formatCents(event.maxPriceCents)}
                          </span>
                        </p>
                      </div>

                      <div className="text-right">
                        <span
                          className="inline-flex items-center gap-1 font-mono text-[11px]"
                          style={{
                            color: availableRatio > 0.25 ? "#38BDF8" : "#FB923C",
                          }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: availableRatio > 0.25 ? "#38BDF8" : "#FB923C",
                            }}
                          />
                          {event.availableCount} {isDining ? "tables" : "seats"} left
                        </span>
                      </div>
                    </div>

                    <Link href={`/events/${event.slug}`} className="mt-4 block">
                      <Button variant="glass" className="w-full justify-between group-hover:border-white/25 group-hover:bg-white/[0.11]">
                        <span className="inline-flex items-center gap-2">
                          <Eye className="h-3.5 w-3.5 text-sky-400" />
                          Explore 3D Venue
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                      </Button>
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </section>
  );
}
