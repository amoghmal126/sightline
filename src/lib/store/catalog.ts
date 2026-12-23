import {
  getAllGeneratedVenues,
  type GeneratedSeatInput,
  type GeneratedVenueSpec,
} from "@/lib/booking/venue-generators";
import type { EventCategory, PricingTierDTO, VenueDTO } from "@/types/booking";

export interface StaticSeatRecord extends GeneratedSeatInput {
  id: string;
  venueId: string;
}

export interface StaticVenueRecord extends VenueDTO {
  seats: StaticSeatRecord[];
}

export interface StaticEventRecord {
  id: string;
  slug: string;
  venueId: string;
  title: string;
  subtitle: string;
  category: EventCategory;
  artistOrHost: string;
  description: string;
  accentColor: string;
  coverImage: string | null;
  startsAt: string;
  endsAt: string;
  doorsOpenAt: string | null;
  status: "PUBLISHED";
  featured: boolean;
  pricingTiers: PricingTierDTO[];
  initialSoldSeatIds: Set<string>;
  initialOtherHeldSeatIds: Set<string>;
}

interface SeedEventDef {
  id: string;
  slug: string;
  venueSlug: string;
  title: string;
  subtitle: string;
  category: EventCategory;
  artistOrHost: string;
  description: string;
  accentColor: string;
  daysFromNow: number;
  startHour: number;
  durationHours: number;
  featured: boolean;
  tiers: Array<{
    tierKey: string;
    label: string;
    priceCents: number;
    colorHex: string;
  }>;
  soldPatternModulo: number;
  soldPatternOffset: number;
}

const SEED_EVENT_DEFS: SeedEventDef[] = [
  {
    id: "evt-solaris-nocturne",
    slug: "solaris-nocturne-world-tour",
    venueSlug: "obsidian-dome-arena",
    title: "SOLARIS: Nocturne World Tour",
    subtitle: "360° Kinetic Laser & Spatial Audio Premiere",
    category: "CONCERT",
    artistOrHost: "SOLARIS",
    description:
      "Experience SOLARIS inside The Obsidian Dome with an overhead kinetic laser array, 128-channel spatial soundscape, and an extended thrust stage bringing the floor pit face-to-face with the band.",
    accentColor: "#A855F7",
    daysFromNow: 12,
    startHour: 20,
    durationHours: 3,
    featured: true,
    tiers: [
      { tierKey: "FLOOR_VIP", label: "Floor Pit VIP", priceCents: 24500, colorHex: "#F59E0B" },
      { tierKey: "MEZZANINE_VIP", label: "VIP Mezzanine", priceCents: 21500, colorHex: "#EC4899" },
      { tierKey: "LOWER_PREMIUM", label: "Lower Center", priceCents: 16500, colorHex: "#38BDF8" },
      { tierKey: "LOWER_STANDARD", label: "Lower Wings", priceCents: 12500, colorHex: "#6366F1" },
      { tierKey: "UPPER_BALCONY", label: "Upper Balcony", priceCents: 8500, colorHex: "#2DD4BF" },
    ],
    soldPatternModulo: 5,
    soldPatternOffset: 1,
  },
  {
    id: "evt-kairos-symphony",
    slug: "kairos-holographic-symphony",
    venueSlug: "obsidian-dome-arena",
    title: "KAIROS: Holographic Symphony",
    subtitle: "72-Piece Philharmonic × Live Volumetric Projection",
    category: "SHOW",
    artistOrHost: "Metropolitan Future Orchestra",
    description:
      "An architectural audiovisual live show merging a full acoustic symphony orchestra with real-time volumetric stage sculpture. Preview exact balcony and bowl sightlines before reserving.",
    accentColor: "#38BDF8",
    daysFromNow: 19,
    startHour: 19,
    durationHours: 2.5,
    featured: true,
    tiers: [
      { tierKey: "FLOOR_VIP", label: "Conductor's Floor", priceCents: 19500, colorHex: "#F59E0B" },
      { tierKey: "MEZZANINE_VIP", label: "Acoustic Mezzanine", priceCents: 18500, colorHex: "#EC4899" },
      { tierKey: "LOWER_PREMIUM", label: "Lower Center", priceCents: 14000, colorHex: "#38BDF8" },
      { tierKey: "LOWER_STANDARD", label: "Lower Wings", priceCents: 10500, colorHex: "#6366F1" },
      { tierKey: "UPPER_BALCONY", label: "Upper Gallery", priceCents: 6800, colorHex: "#2DD4BF" },
    ],
    soldPatternModulo: 6,
    soldPatternOffset: 2,
  },
  {
    id: "evt-interstellar-70mm",
    slug: "interstellar-70mm-anniversary",
    venueSlug: "lumiere-grand-imax",
    title: "INTERSTELLAR: 70mm Anniversary",
    subtitle: "Original IMAX Film Print · Calibrated Dolby Atmos",
    category: "MOVIE",
    artistOrHost: "Directed by Christopher Nolan",
    description:
      "Projected on genuine 15/70mm celluloid across Lumière's curved 20-meter IMAX screen. Inspect our calibrated Acoustic Sweet Spot directly in 3D and verify your exact viewing angle.",
    accentColor: "#22D3EE",
    daysFromNow: 5,
    startHour: 20,
    durationHours: 3,
    featured: true,
    tiers: [
      { tierKey: "VIP_RECLINER", label: "VIP Heated Recliner", priceCents: 3800, colorHex: "#F59E0B" },
      { tierKey: "SWEET_SPOT", label: "Acoustic Sweet Spot", priceCents: 3200, colorHex: "#22D3EE" },
      { tierKey: "STADIUM_STD", label: "Stadium Tier", priceCents: 2400, colorHex: "#6366F1" },
      { tierKey: "FRONT_VALUE", label: "Front Immersion", priceCents: 1900, colorHex: "#818CF8" },
    ],
    soldPatternModulo: 4,
    soldPatternOffset: 0,
  },
  {
    id: "evt-eclipse-protocol",
    slug: "eclipse-protocol-directors-cut",
    venueSlug: "lumiere-grand-imax",
    title: "ECLIPSE PROTOCOL — Director's Cut",
    subtitle: "Late-Night Dual-Laser Premiere + Live Composer Q&A",
    category: "MOVIE",
    artistOrHost: "A24 × Lumière Special Screening",
    description:
      "A moody sci-fi noir experience mastered specifically for dual-laser HDR projection and thunderous sub-bass acoustics. Includes a 20-minute post-credits score breakdown.",
    accentColor: "#818CF8",
    daysFromNow: 8,
    startHour: 22,
    durationHours: 2.5,
    featured: false,
    tiers: [
      { tierKey: "VIP_RECLINER", label: "VIP Heated Recliner", priceCents: 3600, colorHex: "#F59E0B" },
      { tierKey: "SWEET_SPOT", label: "Acoustic Sweet Spot", priceCents: 2900, colorHex: "#22D3EE" },
      { tierKey: "STADIUM_STD", label: "Stadium Tier", priceCents: 2200, colorHex: "#6366F1" },
      { tierKey: "FRONT_VALUE", label: "Front Immersion", priceCents: 1700, colorHex: "#818CF8" },
    ],
    soldPatternModulo: 7,
    soldPatternOffset: 3,
  },
  {
    id: "evt-aurelia-tasting",
    slug: "aurelia-autumn-tasting-menu",
    venueSlug: "aurelia-sky-terrace",
    title: "Aurelia 9-Course Autumn Tasting",
    subtitle: "58th-Floor Skyline Seating · Sommelier Pairing Available",
    category: "DINING",
    artistOrHost: "Chef Matteo Vance (2 Michelin Stars)",
    description:
      "Select your exact table across our candlelit sky terrace—from panoramic window two-tops overlooking Lake Michigan to front-row seats beside the open wood-fired copper hearth.",
    accentColor: "#F59E0B",
    daysFromNow: 4,
    startHour: 19,
    durationHours: 3,
    featured: true,
    tiers: [
      { tierKey: "WINDOW_2", label: "Skyline Window (2 Guests)", priceCents: 34000, colorHex: "#F59E0B" },
      { tierKey: "CHEF_TABLE", label: "Chef's Hearth (2 Guests)", priceCents: 38000, colorHex: "#FB923C" },
      { tierKey: "BOOTH_6", label: "Velvet Booth (Up to 6)", priceCents: 78000, colorHex: "#EC4899" },
      { tierKey: "SALON_4", label: "Main Salon (4 Guests)", priceCents: 52000, colorHex: "#38BDF8" },
      { tierKey: "BISTRO_2", label: "Bistro Lounge (2 Guests)", priceCents: 26000, colorHex: "#A78BFA" },
    ],
    soldPatternModulo: 4,
    soldPatternOffset: 1,
  },
  {
    id: "evt-midnight-jazz",
    slug: "midnight-jazz-sommelier-supper",
    venueSlug: "aurelia-sky-terrace",
    title: "Midnight Jazz & Sommelier Supper",
    subtitle: "Live Quartet · 5-Course Candlelit Late Seating",
    category: "SHOW",
    artistOrHost: "Elena Rostova Quartet × Aurelia",
    description:
      "An intimate late-evening salon blending live acoustic jazz with vintage Krug pours and wood-fired small plates. Toggle Evening Ambiance to inspect table sightlines in warm candlelight.",
    accentColor: "#EC4899",
    daysFromNow: 10,
    startHour: 21,
    durationHours: 2.5,
    featured: false,
    tiers: [
      { tierKey: "WINDOW_2", label: "Skyline Window (2 Guests)", priceCents: 24000, colorHex: "#F59E0B" },
      { tierKey: "CHEF_TABLE", label: "Chef's Hearth (2 Guests)", priceCents: 26000, colorHex: "#FB923C" },
      { tierKey: "BOOTH_6", label: "Velvet Booth (Up to 6)", priceCents: 54000, colorHex: "#EC4899" },
      { tierKey: "SALON_4", label: "Main Salon (4 Guests)", priceCents: 36000, colorHex: "#38BDF8" },
      { tierKey: "BISTRO_2", label: "Bistro Lounge (2 Guests)", priceCents: 19000, colorHex: "#A78BFA" },
    ],
    soldPatternModulo: 5,
    soldPatternOffset: 2,
  },
];

function buildVenueRecord(spec: GeneratedVenueSpec): StaticVenueRecord {
  const venueId = `venue-${spec.slug}`;
  const seats: StaticSeatRecord[] = spec.seats.map((seat) => ({
    ...seat,
    id: `${spec.slug}:${seat.section}:${seat.row}:${seat.number}`,
    venueId,
  }));

  return {
    id: venueId,
    slug: spec.slug,
    name: spec.name,
    tagline: spec.tagline,
    city: spec.city,
    address: spec.address,
    type: spec.type,
    capacity: seats.reduce((sum, s) => sum + s.capacity, 0),
    glbUrl: null,
    overviewCamX: spec.overviewCamX,
    overviewCamY: spec.overviewCamY,
    overviewCamZ: spec.overviewCamZ,
    focalPointX: spec.focalPointX,
    focalPointY: spec.focalPointY,
    focalPointZ: spec.focalPointZ,
    metadata: spec.metadata,
    seats,
  };
}

function buildInitialCatalog() {
  const venues = getAllGeneratedVenues().map(buildVenueRecord);
  const venuesById = new Map(venues.map((v) => [v.id, v]));
  const venuesBySlug = new Map(venues.map((v) => [v.slug, v]));

  const events: StaticEventRecord[] = SEED_EVENT_DEFS.map((def) => {
    const venue = venuesBySlug.get(def.venueSlug)!;
    const startsAt = new Date();
    startsAt.setDate(startsAt.getDate() + def.daysFromNow);
    startsAt.setHours(def.startHour, 0, 0, 0);
    const endsAt = new Date(startsAt.getTime() + def.durationHours * 3600 * 1000);
    const doorsOpenAt = new Date(startsAt.getTime() - 45 * 60 * 1000);

    // Deterministic pre-sold pairs & held seats (keeps 3D maps visually rich without creating stranded singles)
    const rowGroups = new Map<string, StaticSeatRecord[]>();
    for (const s of venue.seats) {
      const key = `${s.section}::${s.row}`;
      const arr = rowGroups.get(key) ?? [];
      arr.push(s);
      rowGroups.set(key, arr);
    }

    const initialSoldSeatIds = new Set<string>();
    const initialOtherHeldSeatIds = new Set<string>();
    let rowIdx = 0;

    for (const [, rowSeats] of rowGroups) {
      rowIdx++;
      if (rowSeats.length <= 2) {
        if ((rowIdx + def.soldPatternOffset) % def.soldPatternModulo === 0) {
          initialSoldSeatIds.add(rowSeats[0].id);
        }
        continue;
      }
      if ((rowIdx + def.soldPatternOffset) % 2 === 0) {
        const mid = Math.floor(rowSeats.length / 2) - 1;
        if (mid >= 2 && mid + 2 <= rowSeats.length - 2) {
          initialSoldSeatIds.add(rowSeats[mid].id);
          initialSoldSeatIds.add(rowSeats[mid + 1].id);
        } else {
          initialSoldSeatIds.add(rowSeats[0].id);
          initialSoldSeatIds.add(rowSeats[1].id);
        }
      }
      if (
        (rowIdx + def.soldPatternOffset) % def.soldPatternModulo === 0 &&
        rowSeats.length >= 6
      ) {
        const a = rowSeats[rowSeats.length - 2];
        const b = rowSeats[rowSeats.length - 1];
        if (!initialSoldSeatIds.has(a.id) && !initialSoldSeatIds.has(b.id)) {
          if (initialOtherHeldSeatIds.size < 4) {
            initialOtherHeldSeatIds.add(a.id);
            initialOtherHeldSeatIds.add(b.id);
          } else {
            initialSoldSeatIds.add(a.id);
            initialSoldSeatIds.add(b.id);
          }
        }
      }
    }

    return {
      id: def.id,
      slug: def.slug,
      venueId: venue.id,
      title: def.title,
      subtitle: def.subtitle,
      category: def.category,
      artistOrHost: def.artistOrHost,
      description: def.description,
      accentColor: def.accentColor,
      coverImage: null,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      doorsOpenAt: doorsOpenAt.toISOString(),
      status: "PUBLISHED",
      featured: def.featured,
      pricingTiers: def.tiers.map((t) => ({
        id: `${def.id}-tier-${t.tierKey}`,
        ...t,
      })),
      initialSoldSeatIds,
      initialOtherHeldSeatIds,
    };
  });

  const eventsById = new Map(events.map((e) => [e.id, e]));
  const eventsBySlug = new Map(events.map((e) => [e.slug, e]));

  return { venues, venuesById, venuesBySlug, events, eventsById, eventsBySlug };
}

type CatalogInstance = ReturnType<typeof buildInitialCatalog>;

const globalForCatalog = globalThis as unknown as {
  __sightlineCatalog?: CatalogInstance;
};

export function getCatalog(): CatalogInstance {
  if (!globalForCatalog.__sightlineCatalog) {
    globalForCatalog.__sightlineCatalog = buildInitialCatalog();
  }
  return globalForCatalog.__sightlineCatalog;
}
