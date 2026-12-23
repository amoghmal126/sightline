import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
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

  const now = new Date();
  const expiresAt = new Date(now.getTime() + HOLD_DURATION_MS);
  const holdToken = crypto.randomUUID();

  try {
    return await prisma.$transaction(async (tx) => {
      // 1. Purge expired holds for this event
      await tx.seatHold.deleteMany({
        where: {
          eventId: params.eventId,
          expiresAt: { lte: now },
        },
      });

      // 2. Release any existing active holds held by this user on this event so they don't self-collide
      await tx.seatHold.deleteMany({
        where: {
          eventId: params.eventId,
          OR: [
            { userId: params.userId },
            ...(params.previousHoldToken ? [{ holdToken: params.previousHoldToken }] : []),
          ],
        },
      });

      // 3. Load event, venue seats, sold tickets, and other users' active holds
      const event = await tx.event.findUnique({
        where: { id: params.eventId },
        include: {
          venue: {
            include: { seats: true },
          },
          pricingTiers: true,
          tickets: {
            where: { status: { not: "CANCELLED" } },
            select: { seatId: true },
          },
          seatHolds: {
            where: { expiresAt: { gt: now } },
            select: { seatId: true },
          },
        },
      });

      if (!event) {
        throw new HoldServiceError("Event not found.", 404, "NOT_FOUND");
      }

      const venueSeatMap = new Map(event.venue.seats.map((s) => [s.id, s]));
      for (const sid of uniqueSeatIds) {
        if (!venueSeatMap.has(sid)) {
          throw new HoldServiceError(
            "One or more selected seats do not belong to this venue.",
            400,
            "INVALID_SEATS"
          );
        }
      }

      const soldSet = new Set(event.tickets.map((t) => t.seatId));
      const heldSet = new Set(event.seatHolds.map((h) => h.seatId));

      for (const sid of uniqueSeatIds) {
        if (soldSet.has(sid)) {
          const seat = venueSeatMap.get(sid);
          throw new HoldServiceError(
            `Seat ${seat?.label ?? sid} was just purchased by another guest.`,
            409,
            "SEAT_CONFLICT"
          );
        }
        if (heldSet.has(sid)) {
          const seat = venueSeatMap.get(sid);
          throw new HoldServiceError(
            `Seat ${seat?.label ?? sid} is currently held in another guest's checkout.`,
            409,
            "SEAT_CONFLICT"
          );
        }
      }

      // 4. Server-side No Stranded Singles validation
      const tierMap = new Map(event.pricingTiers.map((t) => [t.tierKey, t]));
      const seatDTOs: SeatDTO[] = event.venue.seats.map((s) => {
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
            : heldSet.has(s.id)
            ? "HELD_BY_OTHER"
            : "AVAILABLE",
        };
      });

      const stranded = detectStrandedSingles(
        seatDTOs,
        new Set(uniqueSeatIds),
        event.venue.type
      );
      if (stranded.length > 0) {
        throw new HoldServiceError(stranded[0].message, 400, "STRANDED_SINGLE");
      }

      // 5. Insert SeatHold rows protected by @@unique([eventId, seatId])
      await tx.seatHold.createMany({
        data: uniqueSeatIds.map((seatId) => ({
          eventId: params.eventId,
          seatId,
          userId: params.userId,
          holdToken,
          expiresAt,
        })),
      });

      return {
        holdToken,
        eventId: params.eventId,
        seatIds: uniqueSeatIds,
        expiresAt: expiresAt.toISOString(),
      };
    });
  } catch (error) {
    if (error instanceof HoldServiceError) {
      throw error;
    }
    // Database-level unique constraint protection against concurrent races
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new HoldServiceError(
        "One or more of these seats were just reserved by another user. Refreshing availability.",
        409,
        "SEAT_CONFLICT"
      );
    }
    throw error;
  }
}

export async function releaseSeatHolds(holdToken: string, userId?: string): Promise<number> {
  const result = await prisma.seatHold.deleteMany({
    where: {
      holdToken,
      ...(userId ? { userId } : {}),
    },
  });
  return result.count;
}
