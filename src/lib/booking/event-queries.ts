import { getCatalog } from "@/lib/store/catalog";
import {
  getActiveHoldsForEvent,
  getSoldSeatIdsForEvent,
} from "@/lib/store/runtime-store";
import type {
  EventCategory,
  EventDetailDTO,
  EventSummaryDTO,
  SeatAvailabilityStatus,
  SeatDTO,
} from "@/types/booking";

export async function getPublishedEvents(
  category?: EventCategory
): Promise<EventSummaryDTO[]> {
  const catalog = getCatalog();
  const filtered = category
    ? catalog.events.filter((e) => e.category === category)
    : catalog.events;

  return Promise.all(
    filtered.map(async (ev) => {
      const venue = catalog.venuesById.get(ev.venueId)!;
      const dynamicSold = await getSoldSeatIdsForEvent(ev.id);
      const dynamicHolds = await getActiveHoldsForEvent(ev.id);

      const unavailableIds = new Set<string>([
        ...ev.initialSoldSeatIds,
        ...ev.initialOtherHeldSeatIds,
        ...dynamicSold,
      ]);
      for (const h of dynamicHolds) {
        for (const sid of h.seatIds) unavailableIds.add(sid);
      }

      const prices = ev.pricingTiers.map((t) => t.priceCents);
      const minPriceCents = prices.length ? Math.min(...prices) : 0;
      const maxPriceCents = prices.length ? Math.max(...prices) : 0;
      const totalSeats = venue.seats.length;
      const availableCount = Math.max(0, totalSeats - unavailableIds.size);

      return {
        id: ev.id,
        slug: ev.slug,
        title: ev.title,
        subtitle: ev.subtitle,
        category: ev.category,
        artistOrHost: ev.artistOrHost,
        description: ev.description,
        accentColor: ev.accentColor,
        coverImage: ev.coverImage,
        startsAt: ev.startsAt,
        endsAt: ev.endsAt,
        doorsOpenAt: ev.doorsOpenAt,
        status: ev.status,
        featured: ev.featured,
        venue: {
          id: venue.id,
          slug: venue.slug,
          name: venue.name,
          city: venue.city,
          type: venue.type,
          capacity: venue.capacity,
        },
        minPriceCents,
        maxPriceCents,
        availableCount,
        totalSeats,
      };
    })
  );
}

export async function getEventDetailBySlug(
  slug: string,
  options?: { holdToken?: string | null; userId?: string | null }
): Promise<EventDetailDTO | null> {
  const catalog = getCatalog();
  const event = catalog.eventsBySlug.get(slug);
  if (!event) return null;

  const venue = catalog.venuesById.get(event.venueId);
  if (!venue) return null;

  const dynamicSold = await getSoldSeatIdsForEvent(event.id);
  const dynamicHolds = await getActiveHoldsForEvent(event.id);

  const tierMap = new Map(event.pricingTiers.map((t) => [t.tierKey, t]));
  const holdBySeat = new Map<
    string,
    { holdToken: string; userId: string; expiresAt: string }
  >();

  for (const hold of dynamicHolds) {
    for (const sid of hold.seatIds) {
      holdBySeat.set(sid, {
        holdToken: hold.holdToken,
        userId: hold.userId,
        expiresAt: hold.expiresAt,
      });
    }
  }

  const seats: SeatDTO[] = venue.seats.map((s) => {
    const tier = tierMap.get(s.tierKey);
    const hold = holdBySeat.get(s.id);
    let status: SeatAvailabilityStatus = "AVAILABLE";

    if (event.initialSoldSeatIds.has(s.id) || dynamicSold.has(s.id)) {
      status = "SOLD";
    } else if (hold) {
      const ownedByViewer =
        (options?.holdToken && hold.holdToken === options.holdToken) ||
        (options?.userId && hold.userId === options.userId);
      status = ownedByViewer ? "HELD_BY_ME" : "HELD_BY_OTHER";
    } else if (event.initialOtherHeldSeatIds.has(s.id)) {
      status = "HELD_BY_OTHER";
    }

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
      status,
      holdExpiresAt: hold?.expiresAt ?? null,
    };
  });

  const prices = event.pricingTiers.map((t) => t.priceCents);
  const availableCount = seats.filter((s) => s.status === "AVAILABLE").length;

  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    subtitle: event.subtitle,
    category: event.category,
    artistOrHost: event.artistOrHost,
    description: event.description,
    accentColor: event.accentColor,
    coverImage: event.coverImage,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    doorsOpenAt: event.doorsOpenAt,
    status: event.status,
    featured: event.featured,
    minPriceCents: prices.length ? Math.min(...prices) : 0,
    maxPriceCents: prices.length ? Math.max(...prices) : 0,
    availableCount,
    totalSeats: seats.length,
    pricingTiers: event.pricingTiers,
    venue: {
      id: venue.id,
      slug: venue.slug,
      name: venue.name,
      tagline: venue.tagline,
      city: venue.city,
      address: venue.address,
      type: venue.type,
      capacity: venue.capacity,
      glbUrl: venue.glbUrl,
      overviewCamX: venue.overviewCamX,
      overviewCamY: venue.overviewCamY,
      overviewCamZ: venue.overviewCamZ,
      focalPointX: venue.focalPointX,
      focalPointY: venue.focalPointY,
      focalPointZ: venue.focalPointZ,
      metadata: venue.metadata,
    },
    seats,
  };
}
