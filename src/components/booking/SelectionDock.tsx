"use client";

import {
  AlertTriangle,
  ArrowRight,
  Eye,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateOrderPricing } from "@/lib/booking/pricing";
import { formatCents } from "@/lib/utils";
import type {
  EventDetailDTO,
  SeatDTO,
  StrandedSingleIssue,
} from "@/types/booking";

interface SelectionDockProps {
  event: EventDetailDTO;
  selectedSeats: SeatDTO[];
  inspectedSeat: SeatDTO | null;
  firstPersonSeatId: string | null;
  heatmapEnabled: boolean;
  strandedIssues: StrandedSingleIssue[];
  isSubmittingHold: boolean;
  errorMessage: string | null;
  onViewFromSeat: (seat: SeatDTO) => void;
  onRemoveSeat: (seatId: string) => void;
  onQuickAddSeat: (seatId: string) => void;
  onClearAll: () => void;
  onCheckout: () => void;
}

export function SelectionDock({
  event,
  selectedSeats,
  inspectedSeat,
  firstPersonSeatId,
  heatmapEnabled,
  strandedIssues,
  isSubmittingHold,
  errorMessage,
  onViewFromSeat,
  onRemoveSeat,
  onQuickAddSeat,
  onClearAll,
  onCheckout,
}: SelectionDockProps) {
  const isDining = event.venue.type === "FINE_DINING";
  const pricing = calculateOrderPricing(selectedSeats.map((s) => s.priceCents));
  const hasStrandedError = strandedIssues.length > 0;

  return (
    <aside className="pointer-events-auto fixed bottom-3 right-3 z-20 flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2.5 sm:bottom-4 sm:right-4">
      {/* Active Inspected Seat — "View From My Seat" Signature Card */}
      {inspectedSeat && (
        <div className="hud-glass-strong rounded-2xl border-sky-400/25 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-sky-400">
                Active Focus · {inspectedSeat.tierLabel}
              </p>
              <h3 className="mt-0.5 font-display text-sm font-bold text-white">
                {inspectedSeat.section} ·{" "}
                {isDining
                  ? `${inspectedSeat.label} (${inspectedSeat.capacity} Guests)`
                  : `Row ${inspectedSeat.row}, Seat ${inspectedSeat.number}`}
              </h3>
            </div>
            <span className="font-display text-sm font-bold text-white">
              {formatCents(inspectedSeat.priceCents)}
            </span>
          </div>

          <Button
            variant={firstPersonSeatId === inspectedSeat.id ? "glass" : "primary"}
            size="sm"
            className="mt-3 w-full"
            onClick={() => onViewFromSeat(inspectedSeat)}
          >
            <Eye className="h-3.5 w-3.5" />
            {firstPersonSeatId === inspectedSeat.id
              ? "Currently Inside This Sightline"
              : isDining
              ? "Preview View From This Table"
              : "View From My Seat"}
          </Button>
        </div>
      )}

      {/* Main Selection & Checkout Dock */}
      <div className="hud-glass-strong flex max-h-[58vh] flex-col rounded-2xl p-4">
        {/* Legend */}
        <div className="border-b border-white/[0.08] pb-3">
          {heatmapEnabled ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-amber-300">
                Pricing Heatmap Tiers
              </p>
              <div className="flex flex-wrap gap-1.5">
                {event.pricingTiers.map((tier) => (
                  <span
                    key={tier.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-200"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: tier.colorHex }}
                    />
                    {tier.label} · {formatCents(tier.priceCents)}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
                Held
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
                Sold
              </span>
            </div>
          )}
        </div>

        {/* Selected Seats List */}
        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.15em] text-zinc-400">
            Your Selection ({selectedSeats.length}/6)
          </span>
          {selectedSeats.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-500 transition-colors hover:text-rose-300 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          )}
        </div>

        {selectedSeats.length === 0 ? (
          <div className="my-4 rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-4 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-sky-400/70" />
            <p className="mt-2 text-xs font-medium text-zinc-300">
              {isDining
                ? "Click any glowing table in 3D to reserve"
                : "Click any available seat in 3D or the 2D mini-map"}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500">
              Preview exact first-person sightlines before checking out.
            </p>
          </div>
        ) : (
          <div className="my-2.5 max-h-40 space-y-1.5 overflow-y-auto pr-1">
            {selectedSeats.map((seat) => (
              <div
                key={seat.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-white">
                    {seat.section} · {seat.label}
                  </p>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-400">
                    <span>{seat.tierLabel}</span>
                    {isDining && (
                      <span className="inline-flex items-center gap-0.5 text-amber-300">
                        <Users className="h-2.5 w-2.5" />
                        {seat.capacity}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <span className="mr-1 font-mono text-xs font-semibold text-zinc-100">
                    {formatCents(seat.priceCents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onViewFromSeat(seat)}
                    className="rounded-lg p-1.5 text-sky-300 transition-colors hover:bg-sky-500/20 cursor-pointer"
                    title="View From My Seat"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSeat(seat.id)}
                    className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-rose-500/20 hover:text-rose-300 cursor-pointer"
                    title="Remove seat"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No Stranded Singles Rule Warning */}
        {hasStrandedError && (
          <div className="mb-3 rounded-xl border border-amber-400/35 bg-amber-500/12 p-3">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div className="min-w-0 text-xs">
                <p className="font-semibold text-amber-200">
                  No Stranded Single Seat Policy
                </p>
                <p className="mt-0.5 leading-relaxed text-amber-100/80">
                  {strandedIssues[0].message}
                </p>
                {selectedSeats.length < 6 && (
                  <button
                    type="button"
                    onClick={() => onQuickAddSeat(strandedIssues[0].strandedSeatId)}
                    className="mt-2 inline-flex items-center rounded-lg border border-amber-300/35 bg-amber-400/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-200 transition-colors hover:bg-amber-400/25 cursor-pointer"
                  >
                    + Include {strandedIssues[0].strandedSeatLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {errorMessage && (
          <div className="mb-3 rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
            {errorMessage}
          </div>
        )}

        {/* Pricing Footer & Checkout CTA */}
        <div className="border-t border-white/[0.08] pt-3">
          {selectedSeats.length > 0 && (
            <div className="mb-3 space-y-1 text-xs">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span className="font-mono">{formatCents(pricing.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Venue &amp; Service Fee</span>
                <span className="font-mono">{formatCents(pricing.serviceFeeCents)}</span>
              </div>
              <div className="flex justify-between pt-1 font-display text-sm font-bold text-white">
                <span>Total</span>
                <span>{formatCents(pricing.totalCents)}</span>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={selectedSeats.length === 0 || hasStrandedError || isSubmittingHold}
            onClick={onCheckout}
          >
            {isSubmittingHold
              ? "Locking Seats (10:00)..."
              : selectedSeats.length === 0
              ? isDining
                ? "Select a Table to Continue"
                : "Select Seats to Continue"
              : `Lock ${selectedSeats.length} ${
                  isDining
                    ? selectedSeats.length === 1
                      ? "Table"
                      : "Tables"
                    : selectedSeats.length === 1
                    ? "Seat"
                    : "Seats"
                } & Checkout`}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
