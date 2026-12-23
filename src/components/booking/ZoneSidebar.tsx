"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Map as MapIcon, Navigation } from "lucide-react";
import type { EventDetailDTO, SeatDTO, ZoneCameraPreset } from "@/types/booking";

interface ZoneSidebarProps {
  event: EventDetailDTO;
  seats: SeatDTO[];
  selectedSeatIds: Set<string>;
  hoveredSeatId: string | null;
  activeZoneId: string | null;
  heatmapEnabled: boolean;
  onFocusZone: (zone: ZoneCameraPreset | null) => void;
  onMiniMapSeatHover: (seat: SeatDTO | null) => void;
  onMiniMapSeatClick: (seat: SeatDTO) => void;
}

export function ZoneSidebar({
  event,
  seats,
  selectedSeatIds,
  hoveredSeatId,
  activeZoneId,
  heatmapEnabled,
  onFocusZone,
  onMiniMapSeatHover,
  onMiniMapSeatClick,
}: ZoneSidebarProps) {
  const [miniMapOpen, setMiniMapOpen] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const zones = event.venue.metadata?.zones ?? [];
  const isDining = event.venue.type === "FINE_DINING";

  // Available seat count per section
  const availabilityBySection = useMemo(() => {
    const counts = new Map<string, { open: number; total: number }>();
    for (const s of seats) {
      const entry = counts.get(s.section) ?? { open: 0, total: 0 };
      entry.total += 1;
      if (s.status === "AVAILABLE" || s.status === "HELD_BY_ME") {
        entry.open += 1;
      }
      counts.set(s.section, entry);
    }
    return counts;
  }, [seats]);

  const focalLabel =
    event.venue.type === "CONCERT_ARENA"
      ? "STAGE"
      : event.venue.type === "CINEMA_HALL"
      ? "CURVED IMAX SCREEN"
      : "SKYLINE GLASS WALL";

  return (
    <aside className="pointer-events-auto fixed bottom-4 left-3 z-20 hidden w-72 flex-col gap-2.5 lg:flex xl:left-4">
      {/* Zone Quick-Fly Panel */}
      <div className="hud-glass rounded-2xl p-3">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex w-full items-center justify-between text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
            <Navigation className="h-3.5 w-3.5 text-sky-400" />
            Quick-Fly Zones
          </span>
          {collapsed ? (
            <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
          )}
        </button>

        {!collapsed && (
          <div className="mt-2.5 space-y-1">
            <button
              type="button"
              onClick={() => onFocusZone(null)}
              className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs transition-all cursor-pointer ${
                activeZoneId === null
                  ? "bg-white/12 text-white"
                  : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
              }`}
            >
              <span className="font-medium">Full Venue Overview</span>
              <span className="font-mono text-[10px] text-zinc-500">360°</span>
            </button>

            {zones.map((zone) => {
              const stat = availabilityBySection.get(zone.section);
              const isActive = activeZoneId === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => onFocusZone(zone)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-all cursor-pointer ${
                    isActive
                      ? "bg-white/14 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                      : "text-zinc-300 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: zone.accent,
                        boxShadow: `0 0 8px ${zone.accent}`,
                      }}
                    />
                    <span className="truncate font-medium">{zone.label}</span>
                  </span>
                  <span className="ml-2 shrink-0 font-mono text-[10px] text-zinc-400">
                    {stat?.open ?? 0} {isDining ? "tbl" : "open"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Synced 2D Tactical Mini-Map for Trackpad / Precision Selection */}
      <div className="hud-glass rounded-2xl p-3">
        <button
          type="button"
          onClick={() => setMiniMapOpen((v) => !v)}
          className="flex w-full items-center justify-between text-left cursor-pointer"
        >
          <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
            <MapIcon className="h-3.5 w-3.5 text-violet-400" />
            Synced 2D Mini-Map
          </span>
          {miniMapOpen ? (
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
          )}
        </button>

        {miniMapOpen && (
          <div className="mt-2.5">
            <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#07070B] p-2">
              <div className="mb-1 text-center font-mono text-[9px] uppercase tracking-[0.2em] text-sky-300/80">
                {focalLabel}
              </div>
              <svg viewBox="0 0 100 100" className="h-44 w-full select-none">
                {/* Focal Stage / Screen Bar */}
                <rect
                  x="22"
                  y="2"
                  width="56"
                  height="4.5"
                  rx="2"
                  fill={event.accentColor}
                  fillOpacity="0.65"
                />
                {seats.map((seat) => {
                  const isSelected = selectedSeatIds.has(seat.id);
                  const isHovered = hoveredSeatId === seat.id;
                  let fill = "#38BDF8";
                  if (seat.status === "SOLD") fill = "#27272A";
                  else if (seat.status === "HELD_BY_OTHER") fill = "#FB923C";
                  else if (isSelected) fill = "#C084FC";
                  else if (seat.status === "HELD_BY_ME") fill = "#A855F7";
                  else if (heatmapEnabled) fill = seat.tierColor;

                  const radius = isDining ? (seat.seatType === "BOOTH" ? 2.8 : 2.2) : 1.15;

                  return (
                    <circle
                      key={seat.id}
                      cx={seat.mapX}
                      cy={seat.mapY}
                      r={isHovered || isSelected ? radius * 1.45 : radius}
                      fill={fill}
                      stroke={isHovered ? "#ffffff" : isSelected ? "#f5d0fe" : "none"}
                      strokeWidth={isHovered || isSelected ? 0.65 : 0}
                      className={
                        seat.status === "SOLD" ? "cursor-not-allowed" : "cursor-pointer"
                      }
                      onMouseEnter={() => onMiniMapSeatHover(seat)}
                      onMouseLeave={() => onMiniMapSeatHover(null)}
                      onClick={() => onMiniMapSeatClick(seat)}
                    />
                  );
                })}
              </svg>
              <p className="mt-1 text-center font-mono text-[9px] text-zinc-500">
                Click any dot for precision seat selection
              </p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
