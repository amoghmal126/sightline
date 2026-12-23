import "dotenv/config";
import { PrismaClient, Prisma } from "@prisma/client";
import { getAllGeneratedVenues } from "../src/lib/booking/venue-generators";

const prisma = new PrismaClient();

interface SeedEventDef {
  slug: string;
  venueSlug: string;
  title: string;
  subtitle: string;
  category: "CONCERT" | "MOVIE" | "SHOW" | "DINING";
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
  /** Deterministic ratio of seats pre-sold to make 3D maps feel realistically populated */
  soldPatternModulo: number;
  soldPatternOffset: number;
}

const SEED_EVENTS: SeedEventDef[] = [
  {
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

async function main() {
  console.log("Seeding Sightline 3D venues, permanent seats, and events...");

  // 1. Seed a synthetic guest/collector user for pre-existing demo sold tickets
  const demoCollector = await prisma.user.upsert({
    where: { email: "boxoffice-demo@sightline.app" },
    update: {},
    create: {
      id: "seed-collector-user",
      name: "Box Office Allocation",
      email: "boxoffice-demo@sightline.app",
      emailVerified: true,
    },
  });

  // 2. Upsert all 3 physical venues + their permanent 3D seats
  const generatedVenues = getAllGeneratedVenues();
  const venueMap = new Map<string, { id: string; seatIds: Array<{ id: string; tierKey: string; number: number; row: string; section: string }> }>();

  for (const spec of generatedVenues) {
    const venue = await prisma.venue.upsert({
      where: { slug: spec.slug },
      update: {
        name: spec.name,
        tagline: spec.tagline,
        city: spec.city,
        address: spec.address,
        type: spec.type,
        capacity: spec.seats.reduce((sum, s) => sum + s.capacity, 0),
        overviewCamX: spec.overviewCamX,
        overviewCamY: spec.overviewCamY,
        overviewCamZ: spec.overviewCamZ,
        focalPointX: spec.focalPointX,
        focalPointY: spec.focalPointY,
        focalPointZ: spec.focalPointZ,
        metadata: spec.metadata as unknown as Prisma.InputJsonValue,
      },
      create: {
        slug: spec.slug,
        name: spec.name,
        tagline: spec.tagline,
        city: spec.city,
        address: spec.address,
        type: spec.type,
        capacity: spec.seats.reduce((sum, s) => sum + s.capacity, 0),
        overviewCamX: spec.overviewCamX,
        overviewCamY: spec.overviewCamY,
        overviewCamZ: spec.overviewCamZ,
        focalPointX: spec.focalPointX,
        focalPointY: spec.focalPointY,
        focalPointZ: spec.focalPointZ,
        metadata: spec.metadata as unknown as Prisma.InputJsonValue,
      },
    });

    // Only create seats if venue has none yet (preserves permanent seat IDs across re-seeds)
    const existingSeatCount = await prisma.seat.count({ where: { venueId: venue.id } });
    if (existingSeatCount === 0) {
      await prisma.seat.createMany({
        data: spec.seats.map((seat) => ({
          venueId: venue.id,
          ...seat,
        })),
      });
      console.log(`  + Created ${spec.seats.length} spatial 3D seats for ${venue.name}`);
    } else {
      console.log(`  = Reusing ${existingSeatCount} permanent seats for ${venue.name}`);
    }

    const dbSeats = await prisma.seat.findMany({
      where: { venueId: venue.id },
      select: { id: true, tierKey: true, number: true, row: true, section: true },
      orderBy: [{ section: "asc" }, { row: "asc" }, { number: "asc" }],
    });
    venueMap.set(spec.slug, { id: venue.id, seatIds: dbSeats });
  }

  // 3. Upsert events, pricing tiers, and realistic pre-sold & held seats
  for (const def of SEED_EVENTS) {
    const venueEntry = venueMap.get(def.venueSlug);
    if (!venueEntry) continue;

    const startsAt = new Date();
    startsAt.setDate(startsAt.getDate() + def.daysFromNow);
    startsAt.setHours(def.startHour, 0, 0, 0);

    const endsAt = new Date(startsAt.getTime() + def.durationHours * 3600 * 1000);
    const doorsOpenAt = new Date(startsAt.getTime() - 45 * 60 * 1000);

    const event = await prisma.event.upsert({
      where: { slug: def.slug },
      update: {
        title: def.title,
        subtitle: def.subtitle,
        category: def.category,
        artistOrHost: def.artistOrHost,
        description: def.description,
        accentColor: def.accentColor,
        startsAt,
        endsAt,
        doorsOpenAt,
        featured: def.featured,
        status: "PUBLISHED",
      },
      create: {
        slug: def.slug,
        venueId: venueEntry.id,
        title: def.title,
        subtitle: def.subtitle,
        category: def.category,
        artistOrHost: def.artistOrHost,
        description: def.description,
        accentColor: def.accentColor,
        startsAt,
        endsAt,
        doorsOpenAt,
        featured: def.featured,
        status: "PUBLISHED",
      },
    });

    // Upsert pricing tiers
    const tierPriceLookup = new Map<string, { priceCents: number; label: string }>();
    for (const tier of def.tiers) {
      tierPriceLookup.set(tier.tierKey, { priceCents: tier.priceCents, label: tier.label });
      await prisma.eventPricingTier.upsert({
        where: {
          eventId_tierKey: { eventId: event.id, tierKey: tier.tierKey },
        },
        update: {
          label: tier.label,
          priceCents: tier.priceCents,
          colorHex: tier.colorHex,
        },
        create: {
          eventId: event.id,
          tierKey: tier.tierKey,
          label: tier.label,
          priceCents: tier.priceCents,
          colorHex: tier.colorHex,
        },
      });
    }

    // Seed initial pre-sold tickets in natural pairs (so we don't seed artificial stranded singles)
    const existingTickets = await prisma.ticket.count({ where: { eventId: event.id } });
    if (existingTickets === 0) {
      // Group seats by section+row and pick deterministic pairs
      const rowGroups = new Map<string, typeof venueEntry.seatIds>();
      for (const s of venueEntry.seatIds) {
        const key = `${s.section}::${s.row}`;
        const arr = rowGroups.get(key) ?? [];
        arr.push(s);
        rowGroups.set(key, arr);
      }

      const seatsToSell: typeof venueEntry.seatIds = [];
      const seatsToHold: typeof venueEntry.seatIds = [];
      let rowIdx = 0;

      for (const [, rowSeats] of rowGroups) {
        rowIdx++;
        if (rowSeats.length <= 2) {
          if ((rowIdx + def.soldPatternOffset) % def.soldPatternModulo === 0) {
            seatsToSell.push(rowSeats[0]);
          }
          continue;
        }
        // Sell clean pairs near the middle or edges without leaving 1-seat gaps
        if ((rowIdx + def.soldPatternOffset) % 2 === 0) {
          const mid = Math.floor(rowSeats.length / 2) - 1;
          if (mid >= 2 && mid + 2 <= rowSeats.length - 2) {
            seatsToSell.push(rowSeats[mid], rowSeats[mid + 1]);
          } else {
            seatsToSell.push(rowSeats[0], rowSeats[1]);
          }
        }
        if ((rowIdx + def.soldPatternOffset) % def.soldPatternModulo === 0 && rowSeats.length >= 6) {
          const candidateA = rowSeats[rowSeats.length - 2];
          const candidateB = rowSeats[rowSeats.length - 1];
          if (!seatsToSell.some((s) => s.id === candidateA.id || s.id === candidateB.id)) {
            if (seatsToHold.length < 4) {
              seatsToHold.push(candidateA, candidateB);
            } else {
              seatsToSell.push(candidateA, candidateB);
            }
          }
        }
      }

      if (seatsToSell.length > 0) {
        const subtotal = seatsToSell.reduce(
          (sum, s) => sum + (tierPriceLookup.get(s.tierKey)?.priceCents ?? 10000),
          0
        );
        const seedRef = `SL-SEED-${def.slug.slice(0, 4).toUpperCase()}`;

        const seedOrder = await prisma.order.create({
          data: {
            bookingRef: seedRef,
            userId: demoCollector.id,
            eventId: event.id,
            status: "CONFIRMED",
            subtotalCents: subtotal,
            serviceFeeCents: 0,
            totalCents: subtotal,
            currency: "USD",
            paymentProvider: "MOCK",
            transactionId: `mock_seed_${event.id.slice(-6)}`,
            customerEmail: demoCollector.email,
            customerName: demoCollector.name,
          },
        });

        await prisma.ticket.createMany({
          data: seatsToSell.map((s, idx) => {
            const info = tierPriceLookup.get(s.tierKey);
            return {
              ticketCode: `SEED-${def.slug.slice(0, 4).toUpperCase()}-${String(idx + 1).padStart(3, "0")}`,
              orderId: seedOrder.id,
              eventId: event.id,
              seatId: s.id,
              priceCents: info?.priceCents ?? 10000,
              tierLabel: info?.label ?? s.tierKey,
              status: "VALID",
            };
          }),
          skipDuplicates: true,
        });
      }

      // Add a couple live "Held by Another User" seats (20 min demo hold) for visual clarity
      if (seatsToHold.length > 0) {
        const holdExpires = new Date(Date.now() + 20 * 60 * 1000);
        await prisma.seatHold.createMany({
          data: seatsToHold.map((s) => ({
            eventId: event.id,
            seatId: s.id,
            userId: demoCollector.id,
            holdToken: `demo-other-user-${event.slug}`,
            expiresAt: holdExpires,
          })),
          skipDuplicates: true,
        });
      }

      console.log(
        `  + Seeded event "${def.title}" (${seatsToSell.length} pre-sold, ${seatsToHold.length} held)`
      );
    } else {
      console.log(`  = Event "${def.title}" already seeded`);
    }
  }

  console.log("Sightline database seed complete!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
