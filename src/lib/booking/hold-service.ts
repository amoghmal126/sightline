import crypto from "crypto";
import { getCatalog } from "@/lib/store/catalog";
import {
  getActiveHoldsForEvent,
  getMemoryStore,
  getSoldSeatIdsForEvent,
  purgeExpiredMemoryHolds,
  writeCookieHold,
} from "@/lib/store/runtime-store";
import { detectStrandedSingles } from "@/lib/booking/stranded-singles";
import type { ActiveHoldDTO, SeatDTO } from "@/types/booking";

export const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export class HoldServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code:
      | "NOT_FOUND"
      | "SEAT_CONFLICT"
      | "STRANDED_SINGLE"
      | "INVALID_SEATS"
      | "HOLD_EXPIRED"
  ) {
    super(message);
    this.name = "HoldServiceError";
  }
}

export async function acquireSeatHolds(params: {
  eventId: string;
  seatIds: string[];
  userId: string;
  previousHoldToken?: string | null;
}): Promise<ActiveHoldDTO> {
  const uniqueSeatIds = Array.from(new Set(params.seatIds));
  if (uniqueSeatIds.length === 0 || uniqueSeatIds.length > 6) {
    throw new HoldServiceError(
      "Select between 1 and 6 seats or tables per reservation.",
      400,
      "INVALID_SEATS"
    );
  }

  purgeExpiredMemoryHolds();
  const catalog = getCatalog();
  const event = catalog.eventsById.get(params.eventId);
  if (!event) {
    throw new HoldServiceError("Event not found.", 404, "NOT_FOUND");
  }
  const venue = catalog.venuesById.get(event.venueId);
  if (!venue) {
    throw new HoldServiceError("Venue not found.", 404, "NOT_FOUND");
  }

  const store = getMemoryStore();

  // Release any previous hold owned by this user on this event so they don't self-collide
  for (const [token, hold] of store.holdsByToken) {
    if (
      hold.eventId === params.eventId &&
      (hold.userId === params.userId || token === params.previousHoldToken)
    ) {
      store.holdsByToken.delete(token);
    }
  }

  const venueSeatMap = new Map(venue.seats.map((s) => [s.id, s]));
  for (const sid of uniqueSeatIds) {
    if (!venueSeatMap.has(sid)) {
      throw new HoldServiceError(
        "One or more selected seats do not belong to this venue.",
        400,
        "INVALID_SEATS"
      );
    }
  }

  const dynamicSold = await getSoldSeatIdsForEvent(event.id);
  const soldSet = new Set<string>([...event.initialSoldSeatIds, ...dynamicSold]);

  const activeHolds = await getActiveHoldsForEvent(event.id);
  const heldByOthersSet = new Set<string>(event.initialOtherHeldSeatIds);
  for (const h of activeHolds) {
    if (h.userId !== params.userId && h.holdToken !== params.previousHoldToken) {
      for (const sid of h.seatIds) heldByOthersSet.add(sid);
    }
  }

  for (const sid of uniqueSeatIds) {
    if (soldSet.has(sid)) {
      const seat = venueSeatMap.get(sid);
      throw new HoldServiceError(
        `Seat ${seat?.label ?? sid} was just purchased by another guest.`,
        409,
        "SEAT_CONFLICT"
      );
    }
    if (heldByOthersSet.has(sid)) {
      const seat = venueSeatMap.get(sid);
      throw new HoldServiceError(
        `Seat ${seat?.label ?? sid} is currently held in another guest's checkout.`,
        409,
        "SEAT_CONFLICT"
      );
    }
  }

  // Server-side No Stranded Singles validation
  const tierMap = new Map(event.pricingTiers.map((t) => [t.tierKey, t]));
  const seatDTOs: SeatDTO[] = venue.seats.map((s) => {
    const tier = tierMap.get(s.tierKey);
    return {
      id: s.id,
      section: s.section,
      row: s.row,
      number: s.number,
      label: s.label,
      seatType: s.seatType,
      tierKey: s.tierKey,
      tierLabel: tier?.label ?? s.tierKey,
      tierColor: tier?.colorHex ?? "#38BDF8",
      priceCents: tier?.priceCents ?? 9900,
      capacity: s.capacity,
      isAccessible: s.isAccessible,
      posX: s.posX,
      posY: s.posY,
      posZ: s.posZ,
      rotY: s.rotY,
      lookAtX: s.lookAtX,
      lookAtY: s.lookAtY,
      lookAtZ: s.lookAtZ,
      mapX: s.mapX,
      mapY: s.mapY,
      status: soldSet.has(s.id)
        ? "SOLD"
        : heldByOthersSet.has(s.id)
        ? "HELD_BY_OTHER"
        : "AVAILABLE",
    };
  });

  const stranded = detectStrandedSingles(seatDTOs, new Set(uniqueSeatIds), venue.type);
  if (stranded.length > 0) {
    throw new HoldServiceError(stranded[0].message, 400, "STRANDED_SINGLE");
  }

  const holdToken = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + HOLD_DURATION_MS).toISOString();

  const record = {
    holdToken,
    eventId: event.id,
    seatIds: uniqueSeatIds,
    userId: params.userId,
    expiresAt,
  };

  store.holdsByToken.set(holdToken, record);
  await writeCookieHold(record);

  return {
    holdToken,
    eventId: event.id,
    seatIds: uniqueSeatIds,
    expiresAt,
  };
}

export async function releaseSeatHolds(
  holdToken: string,
  userId?: string
): Promise<number> {
  const store = getMemoryStore();
  const existing = store.holdsByToken.get(holdToken);
  let released = 0;

  if (existing && (!userId || existing.userId === userId)) {
    released = existing.seatIds.length;
    store.holdsByToken.delete(holdToken);
  }

  await writeCookieHold(null);
  return released;
}
