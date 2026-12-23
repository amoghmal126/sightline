"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TopHudBar } from "./TopHudBar";
import { ZoneSidebar } from "./ZoneSidebar";
import { SeatTooltip } from "./SeatTooltip";
import { SelectionDock } from "./SelectionDock";
import { CheckoutDrawer } from "./CheckoutDrawer";
import { AuthModal } from "@/components/layout/AuthModal";
import { useSession } from "@/lib/auth-client";
import { detectStrandedSingles } from "@/lib/booking/stranded-singles";
import type { HoverPayload } from "@/components/three/InstancedSeats";
import type { CameraCommand } from "@/components/three/CameraRig";
import type {
  ActiveHoldDTO,
  AtmosphereMode,
  CameraMode,
  EventDetailDTO,
  SeatAvailabilityStatus,
  SeatDTO,
  ZoneCameraPreset,
} from "@/types/booking";

const VenueCanvas = dynamic(
  () => import("@/components/three/VenueCanvas").then((mod) => mod.VenueCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#09090B]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-sky-400/20 border-t-sky-400" />
        <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-zinc-400">
          Initializing 3D Spatial Venue...
        </p>
      </div>
    ),
  }
);

const MAX_SEATS_PER_ORDER = 6;

interface BookingWorkspaceProps {
  initialEvent: EventDetailDTO;
}

export function BookingWorkspace({ initialEvent }: BookingWorkspaceProps) {
  const router = useRouter();
  const { data: session, refetch: refetchSession } = useSession();

  const [seats, setSeats] = useState<SeatDTO[]>(initialEvent.seats);
  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<string>>(() => new Set());
  const [hoverPayload, setHoverPayload] = useState<HoverPayload | null>(null);
  const [miniMapHoveredSeatId, setMiniMapHoveredSeatId] = useState<string | null>(null);
  const [inspectedSeatId, setInspectedSeatId] = useState<string | null>(null);

  const [atmosphere, setAtmosphere] = useState<AtmosphereMode>("SHOWTIME");
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);
  const [activeZoneId, setActiveZoneId] = useState<string | null>(null);

  // Lazy Login, Seat Hold & Checkout Drawer states
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState(false);
  const [activeHold, setActiveHold] = useState<ActiveHoldDTO | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [isSubmittingHold, setIsSubmittingHold] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const cmdCounter = useRef(1);
  const [cameraCommand, setCameraCommand] = useState<CameraCommand>({
    id: 1,
    mode: "OVERVIEW",
  });

  const hoveredSeatId = hoverPayload?.seat.id ?? miniMapHoveredSeatId;

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedSeatIds.has(s.id)),
    [seats, selectedSeatIds]
  );

  const inspectedSeat = useMemo(
    () => seats.find((s) => s.id === inspectedSeatId) ?? null,
    [seats, inspectedSeatId]
  );

  const firstPersonSeat =
    cameraCommand.mode === "FIRST_PERSON" ? cameraCommand.seat ?? null : null;

  const strandedIssues = useMemo(
    () => detectStrandedSingles(seats, selectedSeatIds, initialEvent.venue.type),
    [seats, selectedSeatIds, initialEvent.venue.type]
  );

  const issueCameraCommand = useCallback((next: Omit<CameraCommand, "id">) => {
    cmdCounter.current += 1;
    setCameraCommand({ id: cmdCounter.current, ...next });
  }, []);

  const handleResetCamera = useCallback(() => {
    setActiveZoneId(null);
    issueCameraCommand({ mode: "OVERVIEW" });
  }, [issueCameraCommand]);

  const handleFocusZone = useCallback(
    (zone: ZoneCameraPreset | null) => {
      if (!zone) {
        handleResetCamera();
        return;
      }
      setActiveZoneId(zone.id);
      issueCameraCommand({
        mode: "ZONE_FOCUS",
        camPos: zone.camPos,
        target: zone.target,
      });
    },
    [handleResetCamera, issueCameraCommand]
  );

  const handleViewFromSeat = useCallback(
    (seat: SeatDTO) => {
      setInspectedSeatId(seat.id);
      setActiveZoneId(null);
      issueCameraCommand({ mode: "FIRST_PERSON", seat });
    },
    [issueCameraCommand]
  );

  const handleExitFirstPerson = useCallback(() => {
    issueCameraCommand({ mode: "OVERVIEW" });
  }, [issueCameraCommand]);

  // Esc key exits first-person seat sightline cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && cameraCommand.mode === "FIRST_PERSON") {
        handleExitFirstPerson();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cameraCommand.mode, handleExitFirstPerson]);

  // Periodically refresh live seat availability from PostgreSQL
  const refreshAvailability = useCallback(
    async (holdToken?: string | null) => {
      try {
        const token = holdToken ?? activeHold?.holdToken ?? null;
        const qs = token ? `?holdToken=${encodeURIComponent(token)}` : "";
        const res = await fetch(`/api/events/${initialEvent.slug}/availability${qs}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          statuses: Record<
            string,
            { status: SeatAvailabilityStatus; holdExpiresAt?: string | null }
          >;
        };

        setSeats((prev) =>
          prev.map((seat) => {
            const live = data.statuses[seat.id];
            if (live) {
              return {
                ...seat,
                status: live.status,
                holdExpiresAt: live.holdExpiresAt ?? null,
              };
            }
            return { ...seat, status: "AVAILABLE", holdExpiresAt: null };
          })
        );

        setSelectedSeatIds((prev) => {
          let changed = false;
          const next = new Set(prev);
          for (const id of prev) {
            const live = data.statuses[id];
            if (live && (live.status === "SOLD" || live.status === "HELD_BY_OTHER")) {
              next.delete(id);
              changed = true;
            }
          }
          return changed ? next : prev;
        });
      } catch {
        // Non-blocking background refresh
      }
    },
    [initialEvent.slug, activeHold?.holdToken]
  );

  useEffect(() => {
    const interval = setInterval(() => {
      void refreshAvailability();
    }, 15000);
    return () => clearInterval(interval);
  }, [refreshAvailability]);

  const handleSeatClick = useCallback((seat: SeatDTO) => {
    setErrorMessage(null);
    setInspectedSeatId(seat.id);

    if (seat.status === "SOLD" || seat.status === "HELD_BY_OTHER") {
      return;
    }

    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      if (next.has(seat.id)) {
        next.delete(seat.id);
      } else {
        if (next.size >= MAX_SEATS_PER_ORDER) {
          setErrorMessage(`Maximum ${MAX_SEATS_PER_ORDER} seats/tables per reservation.`);
          return prev;
        }
        next.add(seat.id);
      }
      return next;
    });
  }, []);

  const handleQuickAddSeat = useCallback((seatId: string) => {
    setErrorMessage(null);
    setSelectedSeatIds((prev) => {
      if (prev.size >= MAX_SEATS_PER_ORDER) return prev;
      const next = new Set(prev);
      next.add(seatId);
      return next;
    });
  }, []);

  const handleRemoveSeat = useCallback((seatId: string) => {
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      next.delete(seatId);
      return next;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    setSelectedSeatIds(new Set());
    setErrorMessage(null);
  }, []);

  // Acquire 10-minute seat hold in PostgreSQL and slide open Mock Checkout Drawer
  const lockSeatsAndOpenCheckout = useCallback(async () => {
    if (selectedSeatIds.size === 0) return;

    setErrorMessage(null);
    setIsSubmittingHold(true);

    try {
      const res = await fetch("/api/holds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: initialEvent.id,
          seatIds: Array.from(selectedSeatIds),
          previousHoldToken: activeHold?.holdToken ?? null,
        }),
      });

      const data = (await res.json()) as {
        hold?: ActiveHoldDTO;
        error?: string;
        code?: string;
      };

      if (res.status === 401) {
        setPendingCheckoutAfterAuth(true);
        setAuthModalOpen(true);
        setIsSubmittingHold(false);
        return;
      }

      if (!res.ok || !data.hold) {
        setErrorMessage(data.error || "Could not lock selected seats.");
        await refreshAvailability();
        setIsSubmittingHold(false);
        return;
      }

      setActiveHold(data.hold);
      await refreshAvailability(data.hold.holdToken);
      setCheckoutOpen(true);
      setIsSubmittingHold(false);
    } catch {
      setErrorMessage("Network error while locking seats. Please try again.");
      setIsSubmittingHold(false);
    }
  }, [initialEvent.id, selectedSeatIds, activeHold?.holdToken, refreshAvailability]);

  // Lazy Login Gate: browse & explore 3D completely free; sign-in prompts only on checkout
  const handleProceedToCheckout = useCallback(() => {
    if (selectedSeatIds.size === 0 || strandedIssues.length > 0) return;

    if (!session?.user) {
      setPendingCheckoutAfterAuth(true);
      setAuthModalOpen(true);
      return;
    }

    void lockSeatsAndOpenCheckout();
  }, [selectedSeatIds.size, strandedIssues.length, session?.user, lockSeatsAndOpenCheckout]);

  const handleAuthComplete = useCallback(async () => {
    await refetchSession();
    if (pendingCheckoutAfterAuth) {
      setPendingCheckoutAfterAuth(false);
      await lockSeatsAndOpenCheckout();
    }
  }, [refetchSession, pendingCheckoutAfterAuth, lockSeatsAndOpenCheckout]);

  const handleCloseCheckout = useCallback(
    async (shouldReleaseHold: boolean) => {
      setCheckoutOpen(false);
      if (shouldReleaseHold && activeHold?.holdToken) {
        try {
          await fetch(`/api/holds/${encodeURIComponent(activeHold.holdToken)}`, {
            method: "DELETE",
          });
        } catch {
          // Best-effort cleanup; server also auto-expires after 10 min
        }
        setActiveHold(null);
        await refreshAvailability(null);
      }
    },
    [activeHold?.holdToken, refreshAvailability]
  );

  const handleHoldExpired = useCallback(() => {
    setActiveHold(null);
    void refreshAvailability(null);
  }, [refreshAvailability]);

  const handleCheckoutSuccess = useCallback(
    (bookingRef: string) => {
      setCheckoutOpen(false);
      setActiveHold(null);
      setSelectedSeatIds(new Set());
      router.push(`/tickets/${encodeURIComponent(bookingRef)}?confirmed=1`);
    },
    [router]
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#09090B]">
      {/* Full-Viewport 100vw × 100vh Interactive 3D Venue */}
      <VenueCanvas
        venue={initialEvent.venue}
        seats={seats}
        accentColor={initialEvent.accentColor}
        atmosphere={atmosphere}
        heatmapEnabled={heatmapEnabled}
        selectedSeatIds={selectedSeatIds}
        hoveredSeatId={hoveredSeatId}
        inspectedSeatId={inspectedSeatId}
        firstPersonSeatId={firstPersonSeat?.id ?? null}
        cameraCommand={cameraCommand}
        onSeatHover={setHoverPayload}
        onSeatClick={handleSeatClick}
      />

      {/* Floating Spatial HUD */}
      <TopHudBar
        event={initialEvent}
        atmosphere={atmosphere}
        heatmapEnabled={heatmapEnabled}
        cameraMode={cameraCommand.mode as CameraMode}
        firstPersonSeat={firstPersonSeat}
        onAtmosphereChange={setAtmosphere}
        onHeatmapChange={setHeatmapEnabled}
        onResetCamera={handleResetCamera}
        onExitFirstPerson={handleExitFirstPerson}
      />

      <ZoneSidebar
        event={initialEvent}
        seats={seats}
        selectedSeatIds={selectedSeatIds}
        hoveredSeatId={hoveredSeatId}
        activeZoneId={activeZoneId}
        heatmapEnabled={heatmapEnabled}
        onFocusZone={handleFocusZone}
        onMiniMapSeatHover={(seat) => setMiniMapHoveredSeatId(seat?.id ?? null)}
        onMiniMapSeatClick={handleSeatClick}
      />

      <SelectionDock
        event={initialEvent}
        selectedSeats={selectedSeats}
        inspectedSeat={inspectedSeat}
        firstPersonSeatId={firstPersonSeat?.id ?? null}
        heatmapEnabled={heatmapEnabled}
        strandedIssues={strandedIssues}
        isSubmittingHold={isSubmittingHold}
        errorMessage={errorMessage}
        onViewFromSeat={handleViewFromSeat}
        onRemoveSeat={handleRemoveSeat}
        onQuickAddSeat={handleQuickAddSeat}
        onClearAll={handleClearAll}
        onCheckout={handleProceedToCheckout}
      />

      <SeatTooltip
        hover={hoverPayload}
        isSelected={hoverPayload ? selectedSeatIds.has(hoverPayload.seat.id) : false}
        venueType={initialEvent.venue.type}
      />

      {/* Lazy Login Modal (preserves 3D seat selection in-place) */}
      <AuthModal
        open={authModalOpen}
        onOpenChange={(open) => {
          setAuthModalOpen(open);
          if (!open) setPendingCheckoutAfterAuth(false);
        }}
        contextMessage={`Sign in or create a free account to lock your ${selectedSeats.length} selected ${
          initialEvent.venue.type === "FINE_DINING" ? "table(s)" : "seat(s)"
        } for 10 minutes.`}
        onAuthenticated={handleAuthComplete}
      />

      {/* Slide-Over Mock Checkout Drawer */}
      <CheckoutDrawer
        open={checkoutOpen}
        event={initialEvent}
        selectedSeats={selectedSeats}
        hold={activeHold}
        userEmail={session?.user?.email ?? ""}
        userName={session?.user?.name ?? ""}
        onClose={handleCloseCheckout}
        onHoldExpired={handleHoldExpired}
        onCheckoutSuccess={handleCheckoutSuccess}
      />
    </div>
  );
}
