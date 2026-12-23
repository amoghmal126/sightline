export type VenueType = "CONCERT_ARENA" | "CINEMA_HALL" | "FINE_DINING";
export type EventCategory = "CONCERT" | "MOVIE" | "SHOW" | "DINING";
export type EventStatus = "DRAFT" | "PUBLISHED" | "SOLD_OUT" | "CANCELLED";
export type SeatType =
  | "STANDARD"
  | "VIP"
  | "FLOOR"
  | "SWEET_SPOT"
  | "BALCONY"
  | "TABLE_2"
  | "TABLE_4"
  | "BOOTH"
  | "WINDOW";

export type SeatAvailabilityStatus =
  | "AVAILABLE"
  | "SELECTED"
  | "HELD_BY_ME"
  | "HELD_BY_OTHER"
  | "SOLD";

export type AtmosphereMode = "HOUSE_LIGHTS" | "SHOWTIME";

export type CameraMode = "OVERVIEW" | "ZONE_FOCUS" | "FIRST_PERSON";

export interface ZoneCameraPreset {
  id: string;
  label: string;
  section: string;
  description: string;
  camPos: [number, number, number];
  target: [number, number, number];
  accent: string;
}

export interface VenueMetadata {
  zones: ZoneCameraPreset[];
  atmosphereLabels: {
    house: string;
    showtime: string;
  };
  sweetSpotBounds?: {
    x: number;
    y: number;
    z: number;
    width: number;
    depth: number;
  };
}

export interface PricingTierDTO {
  id: string;
  tierKey: string;
  label: string;
  priceCents: number;
  colorHex: string;
}

export interface SeatDTO {
  id: string;
  section: string;
  row: string;
  number: number;
  label: string;
  seatType: SeatType;
  tierKey: string;
  tierLabel: string;
  tierColor: string;
  priceCents: number;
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
  status: SeatAvailabilityStatus;
  holdExpiresAt?: string | null;
}

export interface VenueDTO {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  city: string;
  address: string;
  type: VenueType;
  capacity: number;
  glbUrl: string | null;
  overviewCamX: number;
  overviewCamY: number;
  overviewCamZ: number;
  focalPointX: number;
  focalPointY: number;
  focalPointZ: number;
  metadata: VenueMetadata | null;
}

export interface EventSummaryDTO {
  id: string;
  slug: string;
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
  status: EventStatus;
  featured: boolean;
  venue: {
    id: string;
    slug: string;
    name: string;
    city: string;
    type: VenueType;
    capacity: number;
  };
  minPriceCents: number;
  maxPriceCents: number;
  availableCount: number;
  totalSeats: number;
}

export interface EventDetailDTO extends Omit<EventSummaryDTO, "venue"> {
  venue: VenueDTO;
  pricingTiers: PricingTierDTO[];
  seats: SeatDTO[];
}

export interface StrandedSingleIssue {
  section: string;
  row: string;
  strandedSeatId: string;
  strandedSeatLabel: string;
  message: string;
}

export interface ActiveHoldDTO {
  holdToken: string;
  eventId: string;
  seatIds: string[];
  expiresAt: string;
}

export interface TicketStubDTO {
  id: string;
  ticketCode: string;
  priceCents: number;
  tierLabel: string;
  status: string;
  qrDataUrl: string;
  seat: {
    section: string;
    row: string;
    number: number;
    label: string;
    seatType: SeatType;
    capacity: number;
  };
}

export interface OrderDetailDTO {
  id: string;
  bookingRef: string;
  status: string;
  subtotalCents: number;
  serviceFeeCents: number;
  totalCents: number;
  currency: string;
  paymentProvider: string;
  transactionId: string | null;
  customerEmail: string;
  customerName: string;
  emailSentAt: string | null;
  createdAt: string;
  event: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    category: EventCategory;
    artistOrHost: string;
    accentColor: string;
    startsAt: string;
    endsAt: string;
    doorsOpenAt: string | null;
    venue: {
      name: string;
      city: string;
      address: string;
      type: VenueType;
    };
  };
  tickets: TicketStubDTO[];
}
