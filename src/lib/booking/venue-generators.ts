import type { SeatType, VenueMetadata, VenueType } from "@/types/booking";

export interface GeneratedSeatInput {
  section: string;
  row: string;
  number: number;
  label: string;
  seatType: SeatType;
  tierKey: string;
  capacity: number;
  isAccessible: boolean;
  posX: number;
  posY: number;
  posZ: number;
  rotY: number;
  lookAtX: number;
  lookAtY: number;
  lookAtZ: number;
  mapX: number;
  mapY: number;
}

export interface GeneratedVenueSpec {
  slug: string;
  name: string;
  tagline: string;
  city: string;
  address: string;
  type: VenueType;
  overviewCamX: number;
  overviewCamY: number;
  overviewCamZ: number;
  focalPointX: number;
  focalPointY: number;
  focalPointZ: number;
  metadata: VenueMetadata;
  seats: GeneratedSeatInput[];
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function yawToTarget(fromX: number, fromZ: number, toX: number, toZ: number): number {
  return round3(Math.atan2(toX - fromX, toZ - fromZ));
}

function normalizeMap(val: number, min: number, max: number): number {
  const clamped = Math.max(min, Math.min(max, val));
  return round3(((clamped - min) / (max - min)) * 86 + 7);
}

/**
 * VENUE 1: THE OBSIDIAN DOME (Concert Arena)
 * Curved tiered seating, floor pit, VIP mezzanine, upper balcony, stage at z = -16
 */
export function generateConcertArenaSpec(): GeneratedVenueSpec {
  const seats: GeneratedSeatInput[] = [];
  const stageX = 0;
  const stageY = 2.4;
  const stageZ = -16;
  const arcCenterZ = -6;

  // 1. Floor Pit: 5 rows (A-E) x 12 seats = 60 seats
  const floorRows = ["A", "B", "C", "D", "E"];
  floorRows.forEach((row, rIdx) => {
    const z = -6.2 + rIdx * 1.55;
    const count = 12;
    for (let i = 0; i < count; i++) {
      const num = i + 1;
      const aisleOffset = i >= count / 2 ? 0.45 : -0.45;
      const x = (i - (count - 1) / 2) * 1.12 + aisleOffset;
      const y = 0.0;
      seats.push({
        section: "Floor Pit",
        row,
        number: num,
        label: `FP-${row}${num}`,
        seatType: "FLOOR",
        tierKey: "FLOOR_VIP",
        capacity: 1,
        isAccessible: row === "E" && (num === 1 || num === 12),
        posX: round3(x),
        posY: round3(y),
        posZ: round3(z),
        rotY: yawToTarget(x, z, stageX, stageZ),
        lookAtX: stageX,
        lookAtY: stageY,
        lookAtZ: stageZ,
        mapX: normalizeMap(x, -30, 30),
        mapY: normalizeMap(z, -16, 30),
      });
    }
  });

  // Helper for curved arena tiers
  const addArcSection = (opts: {
    section: string;
    rows: string[];
    seatsPerRow: number[];
    startRadius: number;
    radiusStep: number;
    startY: number;
    yStep: number;
    startDeg: number;
    endDeg: number;
    seatType: SeatType;
    tierKey: string;
    labelPrefix: string;
  }) => {
    opts.rows.forEach((row, rIdx) => {
      const r = opts.startRadius + rIdx * opts.radiusStep;
      const y = opts.startY + rIdx * opts.yStep;
      const count = opts.seatsPerRow[rIdx];
      const startRad = (opts.startDeg * Math.PI) / 180;
      const endRad = (opts.endDeg * Math.PI) / 180;

      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const theta = startRad + t * (endRad - startRad);
        const x = Math.sin(theta) * r;
        const z = arcCenterZ + Math.cos(theta) * r;
        const num = i + 1;

        seats.push({
          section: opts.section,
          row,
          number: num,
          label: `${opts.labelPrefix}-${row}${num}`,
          seatType: opts.seatType,
          tierKey: opts.tierKey,
          capacity: 1,
          isAccessible: rIdx === 0 && (i === 0 || i === count - 1),
          posX: round3(x),
          posY: round3(y),
          posZ: round3(z),
          rotY: yawToTarget(x, z, stageX, stageZ),
          lookAtX: stageX,
          lookAtY: stageY,
          lookAtZ: stageZ,
          mapX: normalizeMap(x, -30, 30),
          mapY: normalizeMap(z, -16, 30),
        });
      }
    });
  };

  // 2. Lower Center: 5 rows x 12 seats = 60 seats
  addArcSection({
    section: "Lower Center",
    rows: ["A", "B", "C", "D", "E"],
    seatsPerRow: [10, 11, 12, 13, 14],
    startRadius: 14.4,
    radiusStep: 1.65,
    startY: 1.35,
    yStep: 0.85,
    startDeg: -22,
    endDeg: 22,
    seatType: "STANDARD",
    tierKey: "LOWER_PREMIUM",
    labelPrefix: "LC",
  });

  // 3. Lower West: 4 rows = 40 seats
  addArcSection({
    section: "Lower West",
    rows: ["A", "B", "C", "D"],
    seatsPerRow: [9, 10, 10, 11],
    startRadius: 14.4,
    radiusStep: 1.65,
    startY: 1.35,
    yStep: 0.85,
    startDeg: -66,
    endDeg: -31,
    seatType: "STANDARD",
    tierKey: "LOWER_STANDARD",
    labelPrefix: "LW",
  });

  // 4. Lower East: 4 rows = 40 seats
  addArcSection({
    section: "Lower East",
    rows: ["A", "B", "C", "D"],
    seatsPerRow: [9, 10, 10, 11],
    startRadius: 14.4,
    radiusStep: 1.65,
    startY: 1.35,
    yStep: 0.85,
    startDeg: 31,
    endDeg: 66,
    seatType: "STANDARD",
    tierKey: "LOWER_STANDARD",
    labelPrefix: "LE",
  });

  // 5. VIP Mezzanine: 2 rows = 32 seats
  addArcSection({
    section: "VIP Mezzanine",
    rows: ["M1", "M2"],
    seatsPerRow: [16, 16],
    startRadius: 24.4,
    radiusStep: 1.65,
    startY: 7.1,
    yStep: 0.85,
    startDeg: -34,
    endDeg: 34,
    seatType: "VIP",
    tierKey: "MEZZANINE_VIP",
    labelPrefix: "VM",
  });

  // 6. Upper Balcony: 4 rows = 88 seats
  addArcSection({
    section: "Upper Balcony",
    rows: ["U1", "U2", "U3", "U4"],
    seatsPerRow: [20, 22, 22, 24],
    startRadius: 28.4,
    radiusStep: 1.65,
    startY: 10.1,
    yStep: 0.95,
    startDeg: -56,
    endDeg: 56,
    seatType: "BALCONY",
    tierKey: "UPPER_BALCONY",
    labelPrefix: "UB",
  });

  return {
    slug: "obsidian-dome-arena",
    name: "The Obsidian Dome",
    tagline: "360° Acoustic Bowl & Kinetic Stage Rig",
    city: "New York, NY",
    address: "420 Hudson Yards Plaza, New York, NY 10001",
    type: "CONCERT_ARENA",
    overviewCamX: 0,
    overviewCamY: 25,
    overviewCamZ: 38,
    focalPointX: stageX,
    focalPointY: 3.0,
    focalPointZ: -6,
    metadata: {
      atmosphereLabels: {
        house: "House Lights",
        showtime: "Showtime Dim",
      },
      zones: [
        {
          id: "floor-pit",
          label: "Floor Pit",
          section: "Floor Pit",
          description: "Front-row energy steps from the stage thrust",
          camPos: [0, 8.5, 11],
          target: [0, 1.5, -5],
          accent: "#F59E0B",
        },
        {
          id: "lower-center",
          label: "Lower Center",
          section: "Lower Center",
          description: "Head-on elevated sightlines & balanced acoustics",
          camPos: [0, 11.5, 25],
          target: [0, 3.0, 10],
          accent: "#38BDF8",
        },
        {
          id: "lower-west",
          label: "Lower West",
          section: "Lower West",
          description: "Angled stage-right tiered seating",
          camPos: [-24, 10.5, 16],
          target: [-12, 2.8, 3],
          accent: "#6366F1",
        },
        {
          id: "lower-east",
          label: "Lower East",
          section: "Lower East",
          description: "Angled stage-left tiered seating",
          camPos: [24, 10.5, 16],
          target: [12, 2.8, 3],
          accent: "#6366F1",
        },
        {
          id: "vip-mezzanine",
          label: "VIP Mezzanine",
          section: "VIP Mezzanine",
          description: "Elevated luxury deck with uninterrupted stage sweep",
          camPos: [0, 15.5, 31],
          target: [0, 7.2, 16],
          accent: "#EC4899",
        },
        {
          id: "upper-balcony",
          label: "Upper Balcony",
          section: "Upper Balcony",
          description: "Panoramic aerial command of the entire arena",
          camPos: [0, 22, 41],
          target: [0, 10.5, 22],
          accent: "#2DD4BF",
        },
      ],
    },
    seats,
  };
}

/**
 * VENUE 2: LUMIÈRE GRAND IMAX (Cinema Hall)
 * Sloped stadium risers, curved 20m IMAX screen at z = -14, glowing Acoustic Sweet Spot
 */
export function generateCinemaHallSpec(): GeneratedVenueSpec {
  const seats: GeneratedSeatInput[] = [];
  const screenX = 0;
  const screenY = 4.9;
  const screenZ = -13.5;

  const rowLetters = ["A", "B", "C", "D", "E", "F", "G", "H"];

  rowLetters.forEach((row, rIdx) => {
    const z = -5.2 + rIdx * 1.75;
    const y = 0.55 + rIdx * 0.68;

    // Front Orchestra (A-B): 12 seats continuous
    if (rIdx <= 1) {
      const count = 12;
      for (let i = 0; i < count; i++) {
        const num = i + 1;
        const x = (i - (count - 1) / 2) * 1.15;
        seats.push({
          section: "Front Orchestra",
          row,
          number: num,
          label: `${row}-${num}`,
          seatType: "STANDARD",
          tierKey: "FRONT_VALUE",
          capacity: 1,
          isAccessible: rIdx === 0 && (num === 1 || num === 12),
          posX: round3(x),
          posY: round3(y),
          posZ: round3(z),
          rotY: yawToTarget(x, z, screenX, screenZ),
          lookAtX: screenX,
          lookAtY: screenY,
          lookAtZ: screenZ,
          mapX: normalizeMap(x, -10.5, 10.5),
          mapY: normalizeMap(z, -12, 9),
        });
      }
      return;
    }

    // Mid Stadium (C-F): Split into Stadium West (4), Acoustic Sweet Spot (8), Stadium East (4)
    if (rIdx >= 2 && rIdx <= 5) {
      // Stadium West: 4 seats
      for (let i = 0; i < 4; i++) {
        const num = i + 1;
        const x = -8.45 + i * 1.12;
        seats.push({
          section: "Stadium West",
          row,
          number: num,
          label: `W-${row}${num}`,
          seatType: "STANDARD",
          tierKey: "STADIUM_STD",
          capacity: 1,
          isAccessible: false,
          posX: round3(x),
          posY: round3(y),
          posZ: round3(z),
          rotY: yawToTarget(x, z, screenX, screenZ),
          lookAtX: screenX,
          lookAtY: screenY,
          lookAtZ: screenZ,
          mapX: normalizeMap(x, -10.5, 10.5),
          mapY: normalizeMap(z, -12, 9),
        });
      }

      // Acoustic Sweet Spot: 8 center seats
      for (let i = 0; i < 8; i++) {
        const num = i + 1;
        const x = -3.85 + i * 1.1;
        seats.push({
          section: "Acoustic Sweet Spot",
          row,
          number: num,
          label: `SS-${row}${num}`,
          seatType: "SWEET_SPOT",
          tierKey: "SWEET_SPOT",
          capacity: 1,
          isAccessible: false,
          posX: round3(x),
          posY: round3(y),
          posZ: round3(z),
          rotY: yawToTarget(x, z, screenX, screenZ),
          lookAtX: screenX,
          lookAtY: screenY,
          lookAtZ: screenZ,
          mapX: normalizeMap(x, -10.5, 10.5),
          mapY: normalizeMap(z, -12, 9),
        });
      }

      // Stadium East: 4 seats
      for (let i = 0; i < 4; i++) {
        const num = i + 1;
        const x = 5.09 + i * 1.12;
        seats.push({
          section: "Stadium East",
          row,
          number: num,
          label: `E-${row}${num}`,
          seatType: "STANDARD",
          tierKey: "STADIUM_STD",
          capacity: 1,
          isAccessible: false,
          posX: round3(x),
          posY: round3(y),
          posZ: round3(z),
          rotY: yawToTarget(x, z, screenX, screenZ),
          lookAtX: screenX,
          lookAtY: screenY,
          lookAtZ: screenZ,
          mapX: normalizeMap(x, -10.5, 10.5),
          mapY: normalizeMap(z, -12, 9),
        });
      }
      return;
    }

    // VIP Recliner Balcony (G-H): 14 plush wide seats
    const count = 14;
    for (let i = 0; i < count; i++) {
      const num = i + 1;
      const aisleOffset = i >= count / 2 ? 0.35 : -0.35;
      const x = (i - (count - 1) / 2) * 1.2 + aisleOffset;
      seats.push({
        section: "VIP Recliner Balcony",
        row,
        number: num,
        label: `VIP-${row}${num}`,
        seatType: "VIP",
        tierKey: "VIP_RECLINER",
        capacity: 1,
        isAccessible: rIdx === 7 && (num === 1 || num === 14),
        posX: round3(x),
        posY: round3(y + 0.35),
        posZ: round3(z + 0.4),
        rotY: yawToTarget(x, z, screenX, screenZ),
        lookAtX: screenX,
        lookAtY: screenY,
        lookAtZ: screenZ,
        mapX: normalizeMap(x, -10.5, 10.5),
        mapY: normalizeMap(z + 0.4, -12, 9),
      });
    }
  });

  return {
    slug: "lumiere-grand-imax",
    name: "Lumière Grand IMAX",
    tagline: "70mm Dual-Laser Curved Screen & Dolby Atmos Hall",
    city: "Los Angeles, CA",
    address: "8800 Sunset Boulevard, West Hollywood, CA 90069",
    type: "CINEMA_HALL",
    overviewCamX: 12.5,
    overviewCamY: 11.5,
    overviewCamZ: 15.5,
    focalPointX: 0,
    focalPointY: 3.8,
    focalPointZ: -3.0,
    metadata: {
      atmosphereLabels: {
        house: "House Lights",
        showtime: "Showtime Dim",
      },
      sweetSpotBounds: {
        x: 0,
        y: 2.95,
        z: 0.92,
        width: 8.8,
        depth: 6.4,
      },
      zones: [
        {
          id: "sweet-spot",
          label: "Acoustic Sweet Spot",
          section: "Acoustic Sweet Spot",
          description: "Calibrated Dolby Atmos focal center & ideal FOV",
          camPos: [0, 8.2, 9.8],
          target: [0, 2.8, 0.5],
          accent: "#22D3EE",
        },
        {
          id: "vip-balcony",
          label: "VIP Recliners",
          section: "VIP Recliner Balcony",
          description: "Zero-gravity heated leather recliners in upper rows",
          camPos: [0, 10.8, 15.2],
          target: [0, 5.4, 6.2],
          accent: "#F59E0B",
        },
        {
          id: "front-orchestra",
          label: "Front Orchestra",
          section: "Front Orchestra",
          description: "Full peripheral immersion close to the curved screen",
          camPos: [7.5, 5.2, 3.2],
          target: [0, 1.4, -4.4],
          accent: "#818CF8",
        },
        {
          id: "stadium-west",
          label: "Stadium West",
          section: "Stadium West",
          description: "Left wing tiered rows with quick aisle access",
          camPos: [-11.5, 7.6, 8.5],
          target: [-6.5, 2.9, 1.0],
          accent: "#38BDF8",
        },
        {
          id: "stadium-east",
          label: "Stadium East",
          section: "Stadium East",
          description: "Right wing tiered rows with quick aisle access",
          camPos: [11.5, 7.6, 8.5],
          target: [6.5, 2.9, 1.0],
          accent: "#38BDF8",
        },
      ],
    },
    seats,
  };
}

/**
 * VENUE 3: AURELIA SKY TERRACE (Fine Dining Floor)
 * Multi-tier walnut & marble terrace, skyline glass wall at z = -10, open chef hearth at x = +11
 */
export function generateFineDiningSpec(): GeneratedVenueSpec {
  const seats: GeneratedSeatInput[] = [];

  // 1. Window Alcove (6 romantic 2-top panoramic window tables)
  const windowXs = [-8.4, -5.0, -1.65, 1.65, 5.0, 8.4];
  windowXs.forEach((x, idx) => {
    const z = -7.0;
    const num = idx + 1;
    seats.push({
      section: "Window Alcove",
      row: "W",
      number: num,
      label: `Window W${num}`,
      seatType: "WINDOW",
      tierKey: "WINDOW_2",
      capacity: 2,
      isAccessible: num === 1 || num === 6,
      posX: round3(x),
      posY: 0,
      posZ: round3(z),
      rotY: 0,
      lookAtX: round3(x * 0.7),
      lookAtY: 2.3,
      lookAtZ: -18,
      mapX: normalizeMap(x, -11.5, 11.5),
      mapY: normalizeMap(z, -9.5, 9.5),
    });
  });

  // 2. Main Salon 4-Tops (6 tables in 2 spacious rows)
  const salon4Coords: Array<{ row: string; num: number; x: number; z: number }> = [
    { row: "S1", num: 1, x: -5.2, z: -2.2 },
    { row: "S1", num: 2, x: 0.0, z: -2.2 },
    { row: "S1", num: 3, x: 5.0, z: -2.2 },
    { row: "S2", num: 4, x: -5.2, z: 2.3 },
    { row: "S2", num: 5, x: 0.0, z: 2.3 },
    { row: "S2", num: 6, x: 5.0, z: 2.3 },
  ];
  salon4Coords.forEach((t) => {
    seats.push({
      section: "Main Salon",
      row: t.row,
      number: t.num,
      label: `Salon T${t.num}`,
      seatType: "TABLE_4",
      tierKey: "SALON_4",
      capacity: 4,
      isAccessible: t.num === 2 || t.num === 5,
      posX: t.x,
      posY: 0,
      posZ: t.z,
      rotY: 0,
      lookAtX: 0,
      lookAtY: 2.2,
      lookAtZ: -12,
      mapX: normalizeMap(t.x, -11.5, 11.5),
      mapY: normalizeMap(t.z, -9.5, 9.5),
    });
  });

  // 3. Bistro 2-Tops (6 intimate 2-top tables)
  const bistroCoords: Array<{ num: number; x: number; z: number }> = [
    { num: 1, x: -9.2, z: -3.2 },
    { num: 2, x: -9.2, z: 0.2 },
    { num: 3, x: -9.2, z: 3.6 },
    { num: 4, x: -3.6, z: 5.2 },
    { num: 5, x: 0.0, z: 5.2 },
    { num: 6, x: 3.6, z: 5.2 },
  ];
  bistroCoords.forEach((t) => {
    seats.push({
      section: "Bistro Lounge",
      row: "B",
      number: t.num,
      label: `Bistro B${t.num}`,
      seatType: "TABLE_2",
      tierKey: "BISTRO_2",
      capacity: 2,
      isAccessible: t.num === 4,
      posX: t.x,
      posY: 0,
      posZ: t.z,
      rotY: yawToTarget(t.x, t.z, 0, -10),
      lookAtX: 0,
      lookAtY: 2.0,
      lookAtZ: -11,
      mapX: normalizeMap(t.x, -11.5, 11.5),
      mapY: normalizeMap(t.z, -9.5, 9.5),
    });
  });

  // 4. Velvet Booths (4 raised curved 6-guest banquettes)
  const boothXs = [-6.6, -2.2, 2.2, 6.6];
  boothXs.forEach((x, idx) => {
    const z = 7.9;
    const num = idx + 1;
    seats.push({
      section: "Velvet Booths",
      row: "V",
      number: num,
      label: `Booth V${num}`,
      seatType: "BOOTH",
      tierKey: "BOOTH_6",
      capacity: 6,
      isAccessible: false,
      posX: x,
      posY: 0.55,
      posZ: z,
      rotY: Math.PI,
      lookAtX: 0,
      lookAtY: 2.2,
      lookAtZ: -11,
      mapX: normalizeMap(x, -11.5, 11.5),
      mapY: normalizeMap(z, -9.5, 9.5),
    });
  });

  // 5. Chef's Hearth Terrace (4 2-tops facing the open copper kitchen)
  const chefZs = [-3.6, -1.2, 1.2, 3.6];
  chefZs.forEach((z, idx) => {
    const x = 8.4;
    const num = idx + 1;
    seats.push({
      section: "Chef's Hearth",
      row: "C",
      number: num,
      label: `Chef C${num}`,
      seatType: "TABLE_2",
      tierKey: "CHEF_TABLE",
      capacity: 2,
      isAccessible: false,
      posX: x,
      posY: 0.2,
      posZ: z,
      rotY: -Math.PI / 2,
      lookAtX: 12.2,
      lookAtY: 1.85,
      lookAtZ: z * 0.4,
      mapX: normalizeMap(x, -11.5, 11.5),
      mapY: normalizeMap(z, -9.5, 9.5),
    });
  });

  return {
    slug: "aurelia-sky-terrace",
    name: "Aurelia Sky Terrace",
    tagline: "58th-Floor Panoramic Dining & Open Copper Hearth",
    city: "Chicago, IL",
    address: "401 N Michigan Ave, Penthouse 58, Chicago, IL 60611",
    type: "FINE_DINING",
    overviewCamX: -12,
    overviewCamY: 11.5,
    overviewCamZ: 14,
    focalPointX: 0,
    focalPointY: 1.4,
    focalPointZ: -1.5,
    metadata: {
      atmosphereLabels: {
        house: "Daylight Service",
        showtime: "Evening Ambiance",
      },
      zones: [
        {
          id: "window-alcove",
          label: "Window Alcove",
          section: "Window Alcove",
          description: "Floor-to-ceiling twilight skyline tables for two",
          camPos: [0, 5.2, 1.5],
          target: [0, 1.4, -7.2],
          accent: "#F59E0B",
        },
        {
          id: "main-salon",
          label: "Main Salon",
          section: "Main Salon",
          description: "Spacious walnut & linen 4-tops in the heart of the room",
          camPos: [-7.5, 7.2, 8.2],
          target: [0, 0.8, 0],
          accent: "#38BDF8",
        },
        {
          id: "velvet-booths",
          label: "Velvet Booths",
          section: "Velvet Booths",
          description: "Elevated curved banquettes seating up to 6 guests",
          camPos: [0, 6.2, 15.2],
          target: [0, 1.2, 7.5],
          accent: "#EC4899",
        },
        {
          id: "chefs-hearth",
          label: "Chef's Hearth",
          section: "Chef's Hearth",
          description: "Front-row culinary theater beside the wood-fired hearth",
          camPos: [2.2, 5.4, 6.2],
          target: [9.8, 1.4, 0],
          accent: "#FB923C",
        },
        {
          id: "bistro-lounge",
          label: "Bistro Lounge",
          section: "Bistro Lounge",
          description: "Intimate candlelit two-tops near the champagne bar",
          camPos: [-13.5, 6.0, 7.5],
          target: [-7.0, 0.9, 1.2],
          accent: "#A78BFA",
        },
      ],
    },
    seats,
  };
}

export function getAllGeneratedVenues(): GeneratedVenueSpec[] {
  return [generateConcertArenaSpec(), generateCinemaHallSpec(), generateFineDiningSpec()];
}
