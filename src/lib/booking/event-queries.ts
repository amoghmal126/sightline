import { prisma } from "@/lib/prisma";
import type {
  EventCategory,
  EventDetailDTO,
  EventSummaryDTO,
  SeatAvailabilityStatus,
  SeatDTO,
  VenueMetadata,
} from "@/types/booking";

export async function getPublishedEvents(category?: EventCategory): Promise<EventSummaryDTO[]> {
  const now = new Date();

  const events = await prisma.event.findMany({
    where: {
      status: "PUBLISHED",
      ...(category ? { category } : {}),
    },
    include: {
      venue: {
        select: {
          id: true,
          slug: true,
          name: true,
          city: true,
          type: true,
          capacity: true,
          _count: { select: { seats: true } },
        },
      },
      pricingTiers: true,
      _count: {
        select: {
          tickets: true,
        },
      },
      seatHolds: {
        where: { expiresAt: { gt: now } },
        select: { id: true },
      },
    },
    orderBy: [{ featured: "desc" }, { startsAt: "asc" }],
  });

  return events.map((ev) => {
    const prices = ev.pricingTiers.map((t) => t.priceCents);
    const minPriceCents = prices.length ? Math.min(...prices) : 0;
    const maxPriceCents = prices.length ? Math.max(...prices) : 0;
    const totalSeats = ev.venue._count.seats;
    const unavailable = ev._count.tickets + ev.seatHolds.length;
    const availableCount = Math.max(0, totalSeats - unavailable);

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
      startsAt: ev.startsAt.toISOString(),
      endsAt: ev.endsAt.toISOString(),
      doorsOpenAt: ev.doorsOpenAt?.toISOString() ?? null,
      status: ev.status,
      featured: ev.featured,
      venue: {
        id: ev.venue.id,
        slug: ev.venue.slug,
        name: ev.venue.name,
        city: ev.venue.city,
        type: ev.venue.type,
        capacity: ev.venue.capacity,
      },
      minPriceCents,
      maxPriceCents,
      availableCount,
      totalSeats,
    };
  });
}

export async function getEventDetailBySlug(
  slug: string,
  options?: { holdToken?: string | null; userId?: string | null }
): Promise<EventDetailDTO | null> {
  const now = new Date();

  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      venue: {
        include: {
          seats: {
            orderBy: [{ section: "asc" }, { row: "asc" }, { number: "asc" }],
          },
        },
      },
      pricingTiers: {
        orderBy: { priceCents: "desc" },
      },
      tickets: {
        where: { status: { not: "CANCELLED" } },
        select: { seatId: true },
      },
      seatHolds: {
        where: { expiresAt: { gt: now } },
        select: { seatId: true, holdToken: true, userId: true, expiresAt: true },
      },
    },
  });

  if (!event) return null;

  // Opportunistically clean up expired holds in the background
  await prisma.seatHold
    .deleteMany({
      where: { eventId: event.id, expiresAt: { lte: now } },
    })
    .catch(() => {});

  const tierMap = new Map(event.pricingTiers.map((t) => [t.tierKey, t]));
  const soldSeatIds = new Set(event.tickets.map((t) => t.seatId));
  const holdMap = new Map(event.seatHolds.map((h) => [h.seatId, h]));

  const seats: SeatDTO[] = event.venue.seats.map((s) => {
    const tier = tierMap.get(s.tierKey);
    const hold = holdMap.get(s.id);
    let status: SeatAvailabilityStatus = "AVAILABLE";

    if (soldSeatIds.has(s.id)) {
      status = "SOLD";
    } else if (hold) {
      const ownedByViewer =
        (options?.holdToken && hold.holdToken === options.holdToken) ||
        (options?.userId && hold.userId === options.userId);
      status = ownedByViewer ? "HELD_BY_ME" : "HELD_BY_OTHER";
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
      holdExpiresAt: hold?.expiresAt.toISOString() ?? null,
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
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    doorsOpenAt: event.doorsOpenAt?.toISOString() ?? null,
    status: event.status,
    featured: event.featured,
    minPriceCents: prices.length ? Math.min(...prices) : 0,
    maxPriceCents: prices.length ? Math.max(...prices) : 0,
    availableCount,
    totalSeats: seats.length,
    pricingTiers: event.pricingTiers.map((t) => ({
      id: t.id,
      tierKey: t.tierKey,
      label: t.label,
      priceCents: t.priceCents,
      colorHex: t.colorHex,
    })),
    venue: {
      id: event.venue.id,
      slug: event.venue.slug,
      name: event.venue.name,
      tagline: event.venue.tagline,
      city: event.venue.city,
      address: event.venue.address,
      type: event.venue.type,
      capacity: event.venue.capacity,
      glbUrl: event.venue.glbUrl,
      overviewCamX: event.venue.overviewCamX,
      overviewCamY: event.venue.overviewCamY,
      overviewCamZ: event.venue.overviewCamZ,
      focalPointX: event.venue.focalPointX,
      focalPointY: event.venue.focalPointY,
      focalPointZ: event.venue.focalPointZ,
      metadata: (event.venue.metadata as unknown as VenueMetadata) ?? null,
    },
    seats,
  };
}
