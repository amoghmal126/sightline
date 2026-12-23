import type { SeatDTO, StrandedSingleIssue, VenueType } from "@/types/booking";

/**
 * No Stranded Singles Rule:
 * For CONCERT_ARENA and CINEMA_HALL venues, prevents leaving a newly isolated single
 * empty seat in a row between occupied seats or against a row boundary.
 * Dining floors (independent tables) are excluded.
 */
export function detectStrandedSingles(
  seats: SeatDTO[],
  selectedSeatIds: Set<string>,
  venueType: VenueType
): StrandedSingleIssue[] {
  if (venueType === "FINE_DINING" || selectedSeatIds.size === 0) {
    return [];
  }

  // Group seats by (section, row)
  const rowsMap = new Map<string, SeatDTO[]>();
  for (const seat of seats) {
    const key = `${seat.section}::${seat.row}`;
    const list = rowsMap.get(key);
    if (list) {
      list.push(seat);
    } else {
      rowsMap.set(key, [seat]);
    }
  }

  const issues: StrandedSingleIssue[] = [];

  for (const [, rowSeats] of rowsMap) {
    // Only inspect rows where the user actually selected at least one seat
    const touchesRow = rowSeats.some((s) => selectedSeatIds.has(s.id));
    if (!touchesRow) continue;

    const sorted = [...rowSeats].sort((a, b) => a.number - b.number);

    const isInitiallyOccupied = (s: SeatDTO) =>
      s.status === "SOLD" || s.status === "HELD_BY_OTHER";

    const isOccupiedAfterSelection = (s: SeatDTO) =>
      isInitiallyOccupied(s) || selectedSeatIds.has(s.id);

    // Find runs of available seats BEFORE selection so we don't blame users for pre-existing singles
    const preExistingSingles = new Set<string>();
    let idx = 0;
    while (idx < sorted.length) {
      if (isInitiallyOccupied(sorted[idx])) {
        idx++;
        continue;
      }
      const start = idx;
      while (idx < sorted.length && !isInitiallyOccupied(sorted[idx])) {
        idx++;
      }
      const runLen = idx - start;
      if (runLen === 1) {
        preExistingSingles.add(sorted[start].id);
      }
    }

    // Find runs of available seats AFTER user's selection
    idx = 0;
    while (idx < sorted.length) {
      if (isOccupiedAfterSelection(sorted[idx])) {
        idx++;
        continue;
      }
      const start = idx;
      while (idx < sorted.length && !isOccupiedAfterSelection(sorted[idx])) {
        idx++;
      }
      const runLen = idx - start;
      if (runLen === 1) {
        const stranded = sorted[start];
        if (!preExistingSingles.has(stranded.id)) {
          issues.push({
            section: stranded.section,
            row: stranded.row,
            strandedSeatId: stranded.id,
            strandedSeatLabel: stranded.label,
            message: `Leaves an isolated single seat (${stranded.label}) in ${stranded.section}, Row ${stranded.row}. Shift by 1 seat or include it to keep seats bookable in pairs.`,
          });
        }
      }
    }
  }

  return issues;
}
