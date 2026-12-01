import { describe, expect, it } from 'vitest';
import {
  calculateOccupancy,
  calculateReservationPrice,
  canCancelReservation,
  canDeleteRoom,
  canModifyReservation,
  checkBufferOnRoom,
  checkCapacity,
  checkMaxDuration,
  hasOverlap,
  isRoomTypeAllowedForNature,
  searchAvailableRooms,
  validateReservation,
} from '../rules';
import type { Reservation, Room, Settings } from '../../types/domain';

const defaultSettings: Settings = {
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

const makeRoom = (overrides: Partial<Room> = {}): Room => ({
  id: 'room-1',
  name: 'Salle Alpha',
  type: 'reunion',
  capacity: 6,
  equipment: ['projecteur', 'tableau_blanc'],
  description: 'Salle de réunion',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const makeReservation = (overrides: Partial<Reservation> = {}): Reservation => ({
  id: 'res-1',
  roomId: 'room-1',
  roomNameSnapshot: 'Salle Alpha',
  roomTypeSnapshot: 'reunion',
  userId: 'user-1',
  userNameSnapshot: 'Client Test',
  date: '2026-12-10',
  startMinutes: 540, // 09:00
  endMinutes: 660, // 11:00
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
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  ...overrides,
});

describe('rules.ts — pure domain rules', () => {
  describe('hasOverlap (US6.1)', () => {
    it('detects identical and partial overlaps', () => {
      expect(hasOverlap(540, 660, 540, 660)).toBe(true);
      expect(hasOverlap(540, 660, 600, 720)).toBe(true);
      expect(hasOverlap(600, 720, 540, 660)).toBe(true);
    });

    it('detects containment in both directions', () => {
      expect(hasOverlap(540, 720, 570, 630)).toBe(true);
      expect(hasOverlap(570, 630, 540, 720)).toBe(true);
    });

    it('allows touching boundaries (no overlap)', () => {
      expect(hasOverlap(540, 660, 660, 720)).toBe(false);
      expect(hasOverlap(660, 720, 540, 660)).toBe(false);
    });
  });

  describe('checkBufferOnRoom (US6.4)', () => {
    const existing = [makeReservation({ startMinutes: 540, endMinutes: 660 })]; // 09:00–11:00

    it('refuses a reservation starting right after without buffer and states earliest start', () => {
      const res = checkBufferOnRoom('room-1', '2026-12-10', 660, 720, existing, 30);
      expect(res.ok).toBe(false);
      expect(res.code).toBe('BUFFER_VIOLATION');
      expect(res.message).toContain('11:30');
    });

    it('refuses a reservation starting 15 min after when 30 min buffer is required', () => {
      const res = checkBufferOnRoom('room-1', '2026-12-10', 675, 735, existing, 30);
      expect(res.ok).toBe(false);
      expect(res.code).toBe('BUFFER_VIOLATION');
    });

    it('allows a reservation starting exactly after buffer', () => {
      const res = checkBufferOnRoom('room-1', '2026-12-10', 690, 750, existing, 30);
      expect(res.ok).toBe(true);
    });

    it('refuses a reservation ending too close before an existing one', () => {
      const res = checkBufferOnRoom('room-1', '2026-12-10', 480, 525, existing, 30);
      expect(res.ok).toBe(false);
      expect(res.code).toBe('BUFFER_VIOLATION');
      expect(res.message).toContain('08:30');
    });

    it('allows touching when buffer is 0 and ignores cancelled or excluded reservations', () => {
      expect(
        checkBufferOnRoom('room-1', '2026-12-10', 660, 720, existing, 0).ok
      ).toBe(true);
      expect(
        checkBufferOnRoom('room-1', '2026-12-10', 660, 720, existing, 30, 'res-1').ok
      ).toBe(true);
      const cancelled = [makeReservation({ status: 'cancelled' })];
      expect(
        checkBufferOnRoom('room-1', '2026-12-10', 660, 720, cancelled, 30).ok
      ).toBe(true);
    });
  });

  describe('checkCapacity (US6.2)', () => {
    it('allows within capacity and refuses exceeding capacity', () => {
      expect(checkCapacity(6, 6, 'reunion_travail').ok).toBe(true);
      const fail = checkCapacity(10, 6, 'reunion_travail');
      expect(fail.ok).toBe(false);
      expect(fail.code).toBe('CAPACITY_EXCEEDED');
    });

    it('enforces 1 participant for solo natures', () => {
      expect(checkCapacity(1, 1, 'revision_personnelle').ok).toBe(true);
      expect(checkCapacity(2, 4, 'revision_personnelle').ok).toBe(false);
    });
  });

  describe('checkMaxDuration (US6.3)', () => {
    it('allows up to maxDuration and refuses exceeding for hourly bookings', () => {
      expect(checkMaxDuration(480, 720, false, 240).ok).toBe(true); // 4h
      const over = checkMaxDuration(480, 750, false, 240); // 4h30
      expect(over.ok).toBe(false);
      expect(over.code).toBe('MAX_DURATION_EXCEEDED');
    });

    it('exempts Journée complète from maxDuration', () => {
      expect(checkMaxDuration(480, 1200, true, 240).ok).toBe(true);
    });
  });

  describe('isRoomTypeAllowedForNature (US6.5)', () => {
    it('matches nature to allowed room types', () => {
      expect(isRoomTypeAllowedForNature('revision_personnelle', 'individuelle')).toBe(true);
      expect(isRoomTypeAllowedForNature('revision_personnelle', 'reunion')).toBe(false);
      expect(isRoomTypeAllowedForNature('tache_personnelle', 'individuelle')).toBe(true);
      expect(isRoomTypeAllowedForNature('reunion_travail', 'reunion')).toBe(true);
      expect(isRoomTypeAllowedForNature('reunion_travail', 'multi-personnes')).toBe(true);
      expect(isRoomTypeAllowedForNature('reunion_travail', 'formation')).toBe(false);
      expect(isRoomTypeAllowedForNature('formation_groupe', 'formation')).toBe(true);
      expect(isRoomTypeAllowedForNature('formation_groupe', 'reunion')).toBe(false);
    });
  });

  describe('calculateReservationPrice (US7.1 / US7.2)', () => {
    it('computes hourly price when below dailyRate', () => {
      const p = calculateReservationPrice({
        startMinutes: 540,
        endMinutes: 720, // 3h
        isFullDay: false,
        roomType: 'reunion',
        rates: defaultSettings.rates,
      });
      expect(p.hours).toBe(3);
      expect(p.finalPrice).toBe(75);
      expect(p.appliedMode).toBe('horaire');
    });

    it('caps hourly subtotal at dailyRate using min()', () => {
      const p = calculateReservationPrice({
        startMinutes: 480,
        endMinutes: 1080, // 10h -> 250 > 150
        isFullDay: false,
        roomType: 'reunion',
        rates: defaultSettings.rates,
      });
      expect(p.hourlySubtotal).toBe(250);
      expect(p.finalPrice).toBe(150);
      expect(p.appliedMode).toBe('plafond_journee');
    });

    it('uses dailyRate for Journée complète', () => {
      const p = calculateReservationPrice({
        startMinutes: 480,
        endMinutes: 1200,
        isFullDay: true,
        roomType: 'individuelle',
        rates: defaultSettings.rates,
      });
      expect(p.finalPrice).toBe(50);
      expect(p.appliedMode).toBe('journee');
    });
  });

  describe('validateReservation & searchAvailableRooms', () => {
    it('filters rooms by nature, capacity, equipment, and availability', () => {
      const rooms: Room[] = [
        makeRoom({ id: 'r-ind', type: 'individuelle', capacity: 1, equipment: ['prise'] }),
        makeRoom({ id: 'r-small', type: 'multi-personnes', capacity: 3, equipment: ['ecran'] }),
        makeRoom({
          id: 'r-busy',
          type: 'reunion',
          capacity: 6,
          equipment: ['projecteur'],
        }),
        makeRoom({
          id: 'r-free',
          type: 'reunion',
          capacity: 8,
          equipment: ['projecteur', 'tableau_blanc'],
        }),
      ];
      const existing = [
        makeReservation({
          roomId: 'r-busy',
          date: '2026-12-10',
          startMinutes: 540,
          endMinutes: 660,
        }),
      ];

      const matches = searchAvailableRooms({
        rooms,
        reservations: existing,
        settings: defaultSettings,
        query: {
          date: '2026-12-10',
          startMinutes: 540,
          endMinutes: 660,
          isFullDay: false,
          participants: 4,
          nature: 'reunion_travail',
          requiredEquipment: ['projecteur'],
        },
      });
      expect(matches.map((m) => m.room.id)).toEqual(['r-free']);
    });

    it('rejects overlapping reservation in validateReservation', () => {
      const room = makeRoom();
      const existing = [makeReservation()];
      const res = validateReservation({
        room,
        date: '2026-12-10',
        startMinutes: 600,
        endMinutes: 720,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 4,
        existingReservations: existing,
        settings: defaultSettings,
      });
      expect(res.ok).toBe(false);
      expect(res.code).toBe('CONFLICT');
    });
  });

  describe('deletion, modification, cancellation & occupancy guards', () => {
    it('blocks room deletion when future active reservation exists', () => {
      const existing = [makeReservation({ date: '2026-12-10', endMinutes: 660 })];
      expect(canDeleteRoom('room-1', existing, '2026-12-09', 600).ok).toBe(false);
      expect(canDeleteRoom('room-1', existing, '2026-12-11', 600).ok).toBe(true);
    });

    it('blocks modification and cancellation when paid', () => {
      const future = makeReservation({ date: '2026-12-10', startMinutes: 600 });
      expect(canModifyReservation(future, true, '2026-12-01', 600).ok).toBe(false);
      expect(canCancelReservation(future, true, '2026-12-01', 600).ok).toBe(false);
      expect(canModifyReservation(future, false, '2026-12-01', 600).ok).toBe(true);
      expect(canCancelReservation(future, false, '2026-12-01', 600).ok).toBe(true);
    });

    it('computes occupancy rates accurately ignoring cancelled reservations', () => {
      const rooms = [makeRoom({ id: 'r1' }), makeRoom({ id: 'r2' })];
      const reservations = [
        makeReservation({
          id: 'a',
          roomId: 'r1',
          date: '2026-12-10',
          startMinutes: 480,
          endMinutes: 840, // 360 min = 50% of 720 min day
        }),
        makeReservation({
          id: 'b',
          roomId: 'r2',
          date: '2026-12-10',
          startMinutes: 480,
          endMinutes: 840,
          status: 'cancelled',
        }),
      ];
      const report = calculateOccupancy({
        rooms,
        reservations,
        settings: defaultSettings,
        startDate: '2026-12-10',
        endDate: '2026-12-10',
      });
      expect(report.rooms[0].occupancyRate).toBe(50);
      expect(report.rooms[1].occupancyRate).toBe(0);
      expect(report.overallRate).toBe(25);
    });
  });
});
