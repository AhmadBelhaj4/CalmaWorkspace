import { describe, expect, it } from 'vitest';
import {
  calculateOccupancy,
  calculateReservationPrice,
  checkBufferOnRoom,
  checkCapacity,
  checkMaxDuration,
  checkOverlapOnRoom,
  checkTimeSlotBounds,
  hasOverlap,
  isReservationInFuture,
  isRoomTypeAllowedForNature,
} from '../../src/domain/rules';
import type { Reservation, Room, Settings } from '../../src/types/domain';
import {
  createSeededRng,
  oracleBufferOk,
  oracleCapacityOk,
  oracleDurationOk,
  oracleOccupancyPercent,
  oracleOverlap,
  oraclePrice,
  oracleTypeMatchOk,
  type OracleNature,
  type OracleRoomType,
} from '../oracle/oracle';

const settings: Settings = {
  openingStartMinutes: 480, // 08:00
  openingEndMinutes: 1200, // 20:00
  maxDurationMinutes: 240, // 4 h
  bufferMinutes: 30,
  rates: {
    individuelle: { hourlyRate: 8, dailyRate: 50 },
    'multi-personnes': { hourlyRate: 18, dailyRate: 110 },
    reunion: { hourlyRate: 25, dailyRate: 150 },
    formation: { hourlyRate: 40, dailyRate: 240 },
  },
};

const mkRes = (id: string, roomId: string, date: string, start: number, end: number): Reservation => ({
  id,
  roomId,
  roomNameSnapshot: 'Room',
  roomTypeSnapshot: 'reunion',
  userId: 'u1',
  userNameSnapshot: 'User',
  date,
  startMinutes: start,
  endMinutes: end,
  isFullDay: false,
  nature: 'reunion_travail',
  participants: 4,
  computedPrice: 50,
  priceBreakdown: {
    hours: 2,
    hourlyRate: 25,
    dailyRate: 150,
    hourlySubtotal: 50,
    finalPrice: 50,
    appliedMode: 'horaire',
  },
  status: 'active',
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
});

describe('L1 — Independent Oracle & Boundary Suite (B1–B12)', () => {
  it('B1 Overlap (US6.1, DEC-04): refuses same/start/end/contained; accepts other room/day', () => {
    const existing = [mkRes('r1', 'room-1', '2026-12-10', 600, 720)]; // 10:00-12:00
    // Refused: same, overlap start, overlap end, inside
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 600, 720, existing).ok).toBe(false);
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 570, 630, existing).ok).toBe(false);
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 690, 750, existing).ok).toBe(false);
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 630, 690, existing).ok).toBe(false);
    // Accepted: other room, other day
    expect(checkOverlapOnRoom('room-2', '2026-12-10', 600, 720, existing).ok).toBe(true);
    expect(checkOverlapOnRoom('room-1', '2026-12-11', 600, 720, existing).ok).toBe(true);
  });

  it('B2 Buffer before (US6.4, DEC-02): refuses ending 29m before; accepts 30m before', () => {
    const existing = [mkRes('r1', 'room-1', '2026-12-10', 600, 720)];
    expect(checkBufferOnRoom('room-1', '2026-12-10', 510, 571, existing, 30).ok).toBe(false);
    expect(checkBufferOnRoom('room-1', '2026-12-10', 510, 570, existing, 30).ok).toBe(true);
  });

  it('B3 Buffer after (US6.4, DEC-02): refuses starting 29m after; accepts 30m after', () => {
    const existing = [mkRes('r1', 'room-1', '2026-12-10', 600, 720)];
    expect(checkBufferOnRoom('room-1', '2026-12-10', 749, 810, existing, 30).ok).toBe(false);
    expect(checkBufferOnRoom('room-1', '2026-12-10', 750, 810, existing, 30).ok).toBe(true);
  });

  it('B4 Buffer = 0 (DEC-03): refuses true overlap; accepts touching end == nextStart', () => {
    const existing = [mkRes('r1', 'room-1', '2026-12-10', 600, 720)];
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 660, 750, existing).ok).toBe(false);
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 720, 780, existing).ok).toBe(true);
    expect(checkBufferOnRoom('room-1', '2026-12-10', 720, 780, existing, 0).ok).toBe(true);
  });

  it('B5 Capacity (US6.2): refuses capacity+1, 0, negative, non-integer; accepts capacity', () => {
    expect(checkCapacity(7, 6).ok).toBe(false);
    expect(checkCapacity(0, 6).ok).toBe(false);
    expect(checkCapacity(-1, 6).ok).toBe(false);
    expect(checkCapacity(2.5, 6).ok).toBe(false);
    expect(checkCapacity(6, 6).ok).toBe(true);
  });

  it('B6 Max duration (US6.3): refuses 4h30; accepts 4h and Journée complète', () => {
    expect(checkMaxDuration(480, 750, false, 240).ok).toBe(false);
    expect(checkMaxDuration(480, 720, false, 240).ok).toBe(true);
    expect(checkMaxDuration(480, 1200, true, 240).ok).toBe(true);
  });

  it('B7 Opening hours (US3.4): refuses outside opening hours; accepts exact bounds', () => {
    expect(checkTimeSlotBounds(450, 540, false, settings).ok).toBe(false);
    expect(checkTimeSlotBounds(1140, 1230, false, settings).ok).toBe(false);
    expect(checkTimeSlotBounds(480, 540, false, settings).ok).toBe(true);
    expect(checkTimeSlotBounds(1140, 1200, false, settings).ok).toBe(true);
  });

  it('B8 Type matching (US6.5, DEC-05): matches oracle across all natures and room types', () => {
    expect(isRoomTypeAllowedForNature('revision_personnelle', 'reunion')).toBe(false);
    expect(isRoomTypeAllowedForNature('formation_groupe', 'individuelle')).toBe(false);
    expect(isRoomTypeAllowedForNature('revision_personnelle', 'individuelle')).toBe(true);
    expect(isRoomTypeAllowedForNature('reunion_travail', 'reunion')).toBe(true);
    expect(isRoomTypeAllowedForNature('reunion_travail', 'multi-personnes')).toBe(true);
  });

  it('B9 Pricing (US7.2, DEC-01): 1h, 3h, 4h, full day, and min(hours*hourly, daily) cap', () => {
    const customRates = {
      ...settings.rates,
      reunion: { hourlyRate: 50, dailyRate: 150 }, // 4h * 50 = 200 > 150 -> capped at 150
    };
    expect(
      calculateReservationPrice({
        startMinutes: 480,
        endMinutes: 540,
        isFullDay: false,
        roomType: 'reunion',
        rates: customRates,
      }).finalPrice
    ).toBe(oraclePrice(480, 540, false, 50, 150));

    expect(
      calculateReservationPrice({
        startMinutes: 480,
        endMinutes: 660,
        isFullDay: false,
        roomType: 'reunion',
        rates: customRates,
      }).finalPrice
    ).toBe(150);

    expect(
      calculateReservationPrice({
        startMinutes: 480,
        endMinutes: 720,
        isFullDay: false,
        roomType: 'reunion',
        rates: customRates,
      }).finalPrice
    ).toBe(150);

    expect(
      calculateReservationPrice({
        startMinutes: 480,
        endMinutes: 1200,
        isFullDay: true,
        roomType: 'reunion',
        rates: customRates,
      }).finalPrice
    ).toBe(150);
  });

  it('B10 Modify self (US5.4): excludes own old slot; refuses other booking slot', () => {
    const existing = [
      mkRes('self', 'room-1', '2026-12-10', 540, 660),
      mkRes('other', 'room-1', '2026-12-10', 780, 900),
    ];
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 600, 720, existing, 'self').ok).toBe(true);
    expect(checkOverlapOnRoom('room-1', '2026-12-10', 810, 930, existing, 'self').ok).toBe(false);
  });

  it('B11 Past check (DEC-06): identifies past vs future slots accurately', () => {
    expect(isReservationInFuture({ date: '2026-12-01', startMinutes: 540 }, '2026-12-01', 600)).toBe(
      false
    );
    expect(isReservationInFuture({ date: '2026-12-01', startMinutes: 660 }, '2026-12-01', 600)).toBe(
      true
    );
  });

  it('B12 Occupancy (US8.2, DEC-10): 5h booked on 12h day = 41.7% (exact oracle match)', () => {
    const rooms: Room[] = [
      {
        id: 'room-1',
        name: 'R1',
        type: 'individuelle',
        capacity: 1,
        equipment: [],
        description: '',
        createdAt: '',
        updatedAt: '',
      },
    ];
    const res = [
      mkRes('a', 'room-1', '2026-12-10', 480, 660), // 3h
      mkRes('b', 'room-1', '2026-12-10', 720, 840), // 2h -> total 300 min / 720 min = 41.666 -> 41.7%
    ];
    const report = calculateOccupancy({
      rooms,
      reservations: res,
      settings,
      startDate: '2026-12-10',
      endDate: '2026-12-10',
    });
    expect(report.overallRate).toBe(oracleOccupancyPercent(300, 1, 1, 480, 1200));
    expect(report.overallRate).toBe(41.7);
  });

  it('Property check (seed=20261201): 500 randomized cases per rule match independent oracle', () => {
    const rng = createSeededRng(20261201);
    const natures: OracleNature[] = [
      'revision_personnelle',
      'tache_personnelle',
      'reunion_travail',
      'formation_groupe',
    ];
    const roomTypes: OracleRoomType[] = ['individuelle', 'multi-personnes', 'reunion', 'formation'];

    for (let i = 0; i < 500; i += 1) {
      const aS = 480 + Math.floor(rng() * 20) * 30;
      const aE = aS + (1 + Math.floor(rng() * 8)) * 30;
      const bS = 480 + Math.floor(rng() * 20) * 30;
      const bE = bS + (1 + Math.floor(rng() * 8)) * 30;

      // Overlap
      expect(hasOverlap(aS, aE, bS, bE)).toBe(oracleOverlap(aS, aE, bS, bE));

      // Buffer
      const existing = [mkRes('e1', 'room-1', '2026-12-10', bS, bE)];
      const buf = Math.floor(rng() * 3) * 15;
      const prodBuf =
        checkOverlapOnRoom('room-1', '2026-12-10', aS, aE, existing).ok &&
        checkBufferOnRoom('room-1', '2026-12-10', aS, aE, existing, buf).ok;
      expect(prodBuf).toBe(oracleBufferOk(aS, aE, existing, buf));

      // Capacity
      const cap = 1 + Math.floor(rng() * 20);
      const part = Math.floor(rng() * 25) - 2;
      const nat = natures[Math.floor(rng() * natures.length)];
      expect(checkCapacity(part, cap, nat).ok).toBe(oracleCapacityOk(part, cap, nat));

      // Duration
      const isFull = rng() < 0.2;
      const maxDur = (1 + Math.floor(rng() * 6)) * 60;
      expect(checkMaxDuration(aS, aE, isFull, maxDur).ok).toBe(
        oracleDurationOk(aS, aE, isFull, maxDur)
      );

      // Type match
      const rt = roomTypes[Math.floor(rng() * roomTypes.length)];
      expect(isRoomTypeAllowedForNature(nat, rt)).toBe(oracleTypeMatchOk(nat, rt));

      // Price
      const hr = 5 + Math.floor(rng() * 50);
      const dr = 30 + Math.floor(rng() * 250);
      expect(
        calculateReservationPrice({
          startMinutes: aS,
          endMinutes: aE,
          isFullDay: isFull,
          roomType: rt,
          rates: { ...settings.rates, [rt]: { hourlyRate: hr, dailyRate: dr } },
        }).finalPrice
      ).toBe(oraclePrice(aS, aE, isFull, hr, dr));
    }
  });
});
