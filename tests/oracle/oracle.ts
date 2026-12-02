/**
 * Independent Oracle derived strictly from the Product Backlog & Section 3 DEC-nn rules.
 * Does NOT import from src/domain/rules.ts.
 */

export type OracleRoomType = 'individuelle' | 'multi-personnes' | 'reunion' | 'formation';
export type OracleNature =
  | 'revision_personnelle'
  | 'tache_personnelle'
  | 'reunion_travail'
  | 'formation_groupe';

export interface OracleSettings {
  openingStartMinutes: number;
  openingEndMinutes: number;
  maxDurationMinutes: number;
  bufferMinutes: number;
  rates: Record<OracleRoomType, { hourlyRate: number; dailyRate: number }>;
}

export interface OracleBooking {
  id: string;
  roomId: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  status: 'active' | 'cancelled';
}

/** DEC-04: Overlap iff startA < endB && startB < endA */
export function oracleOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** DEC-02 & DEC-03: Buffer gap on both directions on same room & date; 0 allows touching */
export function oracleBufferOk(
  candidateStart: number,
  candidateEnd: number,
  sameRoomDayActive: OracleBooking[],
  bufferMinutes: number,
  excludeId?: string
): boolean {
  for (const b of sameRoomDayActive) {
    if (b.status !== 'active' || b.id === excludeId) continue;
    if (oracleOverlap(candidateStart, candidateEnd, b.startMinutes, b.endMinutes)) return false;
    if (b.endMinutes <= candidateStart && candidateStart - b.endMinutes < bufferMinutes) {
      return false;
    }
    if (candidateEnd <= b.startMinutes && b.startMinutes - candidateEnd < bufferMinutes) {
      return false;
    }
  }
  return true;
}

/** US6.2: positive integer <= capacity; solo natures require 1 */
export function oracleCapacityOk(
  participants: number,
  roomCapacity: number,
  nature?: OracleNature
): boolean {
  if (!Number.isInteger(participants) || participants < 1) return false;
  if (
    (nature === 'revision_personnelle' || nature === 'tache_personnelle') &&
    participants !== 1
  ) {
    return false;
  }
  return participants <= roomCapacity;
}

/** US6.3: <= maxDuration unless isFullDay */
export function oracleDurationOk(
  startMinutes: number,
  endMinutes: number,
  isFullDay: boolean,
  maxDurationMinutes: number
): boolean {
  if (endMinutes <= startMinutes) return false;
  if (isFullDay) return true;
  return endMinutes - startMinutes <= maxDurationMinutes;
}

/** DEC-05: Nature to allowed room types */
export function oracleTypeMatchOk(nature: OracleNature, roomType: OracleRoomType): boolean {
  switch (nature) {
    case 'revision_personnelle':
    case 'tache_personnelle':
      return roomType === 'individuelle';
    case 'reunion_travail':
      return roomType === 'reunion' || roomType === 'multi-personnes';
    case 'formation_groupe':
      return roomType === 'formation';
  }
}

/** DEC-01: min(hours * hourly, daily); fullDay = daily */
export function oraclePrice(
  startMinutes: number,
  endMinutes: number,
  isFullDay: boolean,
  hourlyRate: number,
  dailyRate: number
): number {
  if (isFullDay) return Math.round(dailyRate * 100) / 100;
  const hours = (endMinutes - startMinutes) / 60;
  const raw = Math.min(hours * hourlyRate, dailyRate);
  return Math.round(raw * 100) / 100;
}

/** DEC-10: booked minutes / available opening minutes * 100 */
export function oracleOccupancyPercent(
  bookedMinutes: number,
  roomCount: number,
  dayCount: number,
  openingStart: number,
  openingEnd: number
): number {
  const denom = roomCount * dayCount * Math.max(0, openingEnd - openingStart);
  if (denom <= 0) return 0;
  return Math.min(100, Math.round((bookedMinutes / denom) * 1000) / 10);
}

/** Seeded deterministic PRNG (Mulberry32) */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
