"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Compass,
  Eye,
  Flame,
  Moon,
  RotateCcw,
  Sun,
  Ticket,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { formatEventDate, formatEventTime } from "@/lib/utils";
import type { AtmosphereMode, CameraMode, EventDetailDTO, SeatDTO } from "@/types/booking";

interface TopHudBarProps {
  event: EventDetailDTO;
  atmosphere: AtmosphereMode;
  heatmapEnabled: boolean;
  cameraMode: CameraMode;
  firstPersonSeat: SeatDTO | null;
  onAtmosphereChange: (mode: AtmosphereMode) => void;
  onHeatmapChange: (enabled: boolean) => void;
  onResetCamera: () => void;
  onExitFirstPerson: () => void;
}

export function TopHudBar({
  event,
  atmosphere,
  heatmapEnabled,
  cameraMode,
  firstPersonSeat,
  onAtmosphereChange,
  onHeatmapChange,
  onResetCamera,
  onExitFirstPerson,
}: TopHudBarProps) {
  const houseLabel = event.venue.metadata?.atmosphereLabels?.house ?? "House Lights";
  const showtimeLabel = event.venue.metadata?.atmosphereLabels?.showtime ?? "Showtime Dim";

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex flex-col items-center gap-3 p-3 sm:p-4">
      <div className="pointer-events-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2.5">
        {/* Left: Back + Event Identity */}
        <div className="hud-glass flex items-center gap-3 rounded-2xl px-3 py-2">
          <Link href="/">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-xl">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div className="h-6 w-px bg-white/10" />
          <div className="min-w-0 pr-1">
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{
                  backgroundColor: event.accentColor,
                  boxShadow: `0 0 10px ${event.accentColor}`,
                }}
              />
              <h1 className="truncate font-display text-sm font-bold text-white sm:text-base">
                {event.title}
              </h1>
            </div>
            <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
              {event.venue.name} · {formatEventDate(event.startsAt)} ·{" "}
              {formatEventTime(event.startsAt)}
            </p>
          </div>
        </div>

        {/* Right: Atmosphere, Heatmap, Reset View, My Tickets */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Atmosphere Lighting Toggle */}
          <div className="hud-glass flex items-center gap-1 rounded-2xl p-1">
            <button
              type="button"
              onClick={() => onAtmosphereChange("HOUSE_LIGHTS")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                atmosphere === "HOUSE_LIGHTS"
                  ? "bg-white/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Sun className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden sm:inline">{houseLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onAtmosphereChange("SHOWTIME")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                atmosphere === "SHOWTIME"
                  ? "bg-violet-500/30 text-violet-100 shadow-[inset_0_1px_0_rgba(196,181,253,0.3)]"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Moon className="h-3.5 w-3.5 text-violet-300" />
              <span className="hidden sm:inline">{showtimeLabel}</span>
            </button>
          </div>

          {/* Pricing Heatmap Toggle */}
          <label className="hud-glass flex cursor-pointer items-center gap-2 rounded-2xl px-3 py-2 text-xs font-medium text-zinc-200">
            <Flame
              className={`h-3.5 w-3.5 transition-colors ${
                heatmapEnabled ? "text-amber-400" : "text-zinc-500"
              }`}
            />
            <span className="hidden md:inline">Price Heatmap</span>
            <Switch checked={heatmapEnabled} onCheckedChange={onHeatmapChange} />
          </label>

          {/* Reset Camera */}
          <Button
            variant="glass"
            size="sm"
            onClick={onResetCamera}
            className="hud-glass h-9 rounded-2xl px-3"
            title="Reset to venue overview"
          >
            <RotateCcw className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden lg:inline">Overview</span>
          </Button>

          {/* My Tickets Link */}
          <Link href="/tickets">
            <Button variant="glass" size="sm" className="hud-glass h-9 rounded-2xl px-3">
              <Ticket className="h-3.5 w-3.5 text-violet-300" />
              <span className="hidden xl:inline">My Tickets</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* First-Person Sightline Active Banner */}
      {cameraMode === "FIRST_PERSON" && firstPersonSeat && (
        <div className="pointer-events-auto hud-glass-strong flex items-center gap-3 rounded-full border-violet-400/40 px-4 py-2 shadow-[0_0_32px_-8px_rgba(168,85,247,0.75)]">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/25 text-violet-300">
            <Eye className="h-3.5 w-3.5" />
          </span>
          <div className="text-xs">
            <span className="font-semibold text-white">
              View From {firstPersonSeat.label}
            </span>
            <span className="mx-1.5 text-zinc-500">·</span>
            <span className="text-zinc-300">
              {firstPersonSeat.section} · Row {firstPersonSeat.row}
            </span>
            <span className="ml-2 hidden font-mono text-[10px] uppercase tracking-wider text-sky-300 sm:inline">
              Drag to look around
            </span>
          </div>
          <Button
            variant="glass"
            size="sm"
            onClick={onExitFirstPerson}
            className="ml-1 h-7 rounded-full px-2.5 text-[11px]"
          >
            <X className="h-3 w-3" />
            Exit (Esc)
          </Button>
        </div>
      )}

      {/* Subtle Spatial Hint when in Overview */}
      {cameraMode !== "FIRST_PERSON" && (
        <div className="hidden items-center gap-2 rounded-full border border-white/[0.06] bg-black/45 px-3 py-1 font-mono text-[10px] tracking-wider text-zinc-400 backdrop-blur-md md:flex">
          <Compass className="h-3 w-3 text-sky-400" />
          DRAG TO ORBIT · SCROLL TO ZOOM · CLICK ANY SEAT TO SELECT OR PREVIEW SIGHTLINE
        </div>
      )}
    </div>
  );
}
