"use client";

import { formatCents } from "@/lib/utils";
import type { HoverPayload } from "@/components/three/InstancedSeats";
import type { VenueType } from "@/types/booking";

interface SeatTooltipProps {
  hover: HoverPayload | null;
  isSelected: boolean;
  venueType: VenueType;
}

export function SeatTooltip({ hover, isSelected, venueType }: SeatTooltipProps) {
  if (!hover) return null;

  const { seat, x, y } = hover;
  const isDining = venueType === "FINE_DINING";

  const statusMeta =
    seat.status === "SOLD"
      ? { label: "Sold", color: "text-zinc-400 bg-zinc-800/80 border-zinc-700" }
      : seat.status === "HELD_BY_OTHER"
      ? {
          label: "Held by another guest",
          color: "text-orange-300 bg-orange-500/15 border-orange-400/30",
        }
      : isSelected
      ? {
          label: "Selected",
          color: "text-violet-200 bg-violet-500/25 border-violet-400/40",
        }
      : {
          label: "Available",
          color: "text-sky-200 bg-sky-500/15 border-sky-400/30",
        };

  return (
    <div
      className="pointer-events-none fixed z-50 w-56 transition-transform duration-75"
      style={{
        left: Math.min(x + 16, typeof window !== "undefined" ? window.innerWidth - 240 : x),
        top: Math.max(16, y - 18),
      }}
    >
      <div className="hud-glass-strong rounded-2xl p-3 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: seat.tierColor }}
            />
            {seat.tierLabel}
          </span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusMeta.color}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <div className="mt-2 flex items-baseline justify-between">
          <div>
            <p className="font-display text-sm font-bold text-white">{seat.section}</p>
            <p className="font-mono text-xs text-zinc-400">
              {isDining
                ? `${seat.label} · Seats ${seat.capacity}`
                : `Row ${seat.row} · Seat ${seat.number}`}
            </p>
          </div>
          <p className="font-display text-base font-bold text-white">
            {formatCents(seat.priceCents)}
          </p>
        </div>

        {seat.status === "AVAILABLE" && (
          <p className="mt-2 border-t border-white/10 pt-1.5 font-mono text-[10px] text-sky-300">
            {isSelected
              ? "Click to deselect · Inspect for 3D sightline"
              : "Click to select & preview View From Seat"}
          </p>
        )}
      </div>
    </div>
  );
}
