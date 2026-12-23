import crypto from "crypto";
import { cookies } from "next/headers";

export interface StoredHoldRecord {
  holdToken: string;
  eventId: string;
  seatIds: string[];
  userId: string;
  expiresAt: string;
}

export interface StoredTicketRecord {
  id: string;
  ticketCode: string;
  seatId: string;
  priceCents: number;
  tierLabel: string;
  status: "VALID";
}

export interface StoredOrderRecord {
  id: string;
  bookingRef: string;
  userId: string;
  eventId: string;
  eventSlug: string;
  status: "CONFIRMED";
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
  tickets: StoredTicketRecord[];
}

interface RuntimeMemoryStore {
  holdsByToken: Map<string, StoredHoldRecord>;
  ordersByRef: Map<string, StoredOrderRecord>;
}

const globalForStore = globalThis as unknown as {
  __sightlineRuntimeStore?: RuntimeMemoryStore;
};

export function getMemoryStore(): RuntimeMemoryStore {
  if (!globalForStore.__sightlineRuntimeStore) {
    globalForStore.__sightlineRuntimeStore = {
      holdsByToken: new Map(),
      ordersByRef: new Map(),
    };
  }
  return globalForStore.__sightlineRuntimeStore;
}

const HOLD_COOKIE = "sightline_hold";
const ORDERS_COOKIE = "sightline_orders";

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.BETTER_AUTH_SECRET ||
    "sightline-prototype-cookie-secret-key"
  );
}

export function signPayload<T>(payload: T): string {
  const json = JSON.stringify(payload);
  const b64 = Buffer.from(json, "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(b64)
    .digest("base64url");
  return `${b64}.${sig}`;
}

export function verifyPayload<T>(token: string | undefined): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSigningSecret())
    .update(b64)
    .digest("base64url");
  if (sig.length !== expected.length) return null;
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return null;
    }
    const json = Buffer.from(b64, "base64url").toString("utf8");
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export function purgeExpiredMemoryHolds(): void {
  const store = getMemoryStore();
  const now = Date.now();
  for (const [token, hold] of store.holdsByToken) {
    if (new Date(hold.expiresAt).getTime() <= now) {
      store.holdsByToken.delete(token);
    }
  }
}

export async function readCookieHold(): Promise<StoredHoldRecord | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(HOLD_COOKIE)?.value;
    const hold = verifyPayload<StoredHoldRecord>(raw);
    if (!hold) return null;
    if (new Date(hold.expiresAt).getTime() <= Date.now()) {
      return null;
    }
    return hold;
  } catch {
    return null;
  }
}

export async function writeCookieHold(hold: StoredHoldRecord | null): Promise<void> {
  const cookieStore = await cookies();
  if (!hold) {
    cookieStore.delete(HOLD_COOKIE);
    return;
  }
  cookieStore.set(HOLD_COOKIE, signPayload(hold), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15,
  });
}

export async function readCookieOrders(): Promise<StoredOrderRecord[]> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(ORDERS_COOKIE)?.value;
    const parsed = verifyPayload<StoredOrderRecord[]>(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveOrderToRuntimeAndCookie(
  order: StoredOrderRecord
): Promise<void> {
  const store = getMemoryStore();
  store.ordersByRef.set(order.bookingRef, order);

  const existing = await readCookieOrders();
  // Keep newest 8 orders in cookie so we stay comfortably under browser 4KB cookie limit
  const merged = [
    order,
    ...existing.filter((o) => o.bookingRef !== order.bookingRef),
  ].slice(0, 8);

  const cookieStore = await cookies();
  cookieStore.set(ORDERS_COOKIE, signPayload(merged), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function getAllOrdersForViewer(
  userId?: string
): Promise<StoredOrderRecord[]> {
  const store = getMemoryStore();
  const cookieOrders = await readCookieOrders();
  const byRef = new Map<string, StoredOrderRecord>();

  for (const o of store.ordersByRef.values()) {
    if (!userId || o.userId === userId) {
      byRef.set(o.bookingRef, o);
    }
  }
  for (const o of cookieOrders) {
    if (!userId || o.userId === userId) {
      byRef.set(o.bookingRef, o);
    }
  }

  return Array.from(byRef.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function findOrderByBookingRef(
  bookingRef: string,
  userId?: string
): Promise<StoredOrderRecord | null> {
  const store = getMemoryStore();
  const mem = store.ordersByRef.get(bookingRef);
  if (mem && (!userId || mem.userId === userId)) {
    return mem;
  }

  const cookieOrders = await readCookieOrders();
  const fromCookie = cookieOrders.find(
    (o) => o.bookingRef === bookingRef && (!userId || o.userId === userId)
  );
  if (fromCookie) {
    store.ordersByRef.set(fromCookie.bookingRef, fromCookie);
    return fromCookie;
  }
  return null;
}

export async function getSoldSeatIdsForEvent(eventId: string): Promise<Set<string>> {
  const store = getMemoryStore();
  const sold = new Set<string>();

  for (const order of store.ordersByRef.values()) {
    if (order.eventId === eventId) {
      for (const t of order.tickets) sold.add(t.seatId);
    }
  }

  const cookieOrders = await readCookieOrders();
  for (const order of cookieOrders) {
    if (order.eventId === eventId) {
      for (const t of order.tickets) sold.add(t.seatId);
    }
  }

  return sold;
}

export async function getActiveHoldsForEvent(
  eventId: string
): Promise<StoredHoldRecord[]> {
  purgeExpiredMemoryHolds();
  const store = getMemoryStore();
  const byToken = new Map<string, StoredHoldRecord>();

  for (const hold of store.holdsByToken.values()) {
    if (hold.eventId === eventId) {
      byToken.set(hold.holdToken, hold);
    }
  }

  const cookieHold = await readCookieHold();
  if (cookieHold && cookieHold.eventId === eventId) {
    byToken.set(cookieHold.holdToken, cookieHold);
  }

  return Array.from(byToken.values());
}
