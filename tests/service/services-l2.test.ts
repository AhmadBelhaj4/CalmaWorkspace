import { beforeEach, describe, expect, it } from 'vitest';
import { authService } from '../../src/api/authService';
import { reservationsService } from '../../src/api/reservationsService';
import { resetDemoData } from '../../src/api/seed';
import { settingsService } from '../../src/api/settingsService';
import { STORAGE_KEYS } from '../../src/api/storage';
import { addDaysToDateString, toLocalDateString } from '../../src/domain/formatters';
import { ApiError } from '../../src/types/domain';

function snapshotReservations(): string | null {
  return window.localStorage.getItem(STORAGE_KEYS.reservations);
}

describe('L2 — Service-layer rule enforcement & storage atomicity (B1–B8, B10, B11, NF2)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await resetDemoData();
    await authService.login('amina@calma.tn', 'Password123!');
  });

  it('B1 Service Overlap (US6.1): refuses conflict with typed {code, message} and leaves storage unchanged', async () => {
    const date = addDaysToDateString(toLocalDateString(), 10);
    await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 600,
      endMinutes: 720,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    const before = snapshotReservations();

    let caught: unknown;
    try {
      await reservationsService.createReservation({
        roomId: 'room-5',
        date,
        startMinutes: 660,
        endMinutes: 780,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 4,
      });
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(ApiError);
    expect((caught as ApiError).code).toBe('CONFLICT');
    expect((caught as ApiError).message).toMatch(/10:00–12:00/);
    expect(snapshotReservations()).toBe(before);
  });

  it('B2 & B3 Service Buffer (US6.4): refuses <30m before and <30m after; accepts exact 30m', async () => {
    const date = addDaysToDateString(toLocalDateString(), 11);
    await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 600, // 10:00-12:00
      endMinutes: 720,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    const before = snapshotReservations();

    // B2 before: 08:30-10:00 (0 min gap) -> refused
    await expect(
      reservationsService.createReservation({
        roomId: 'room-5',
        date,
        startMinutes: 510,
        endMinutes: 600,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 4,
      })
    ).rejects.toMatchObject({ code: 'BUFFER_VIOLATION' });

    // B3 after: 12:00-13:00 (0 min gap) -> refused
    await expect(
      reservationsService.createReservation({
        roomId: 'room-5',
        date,
        startMinutes: 720,
        endMinutes: 780,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 4,
      })
    ).rejects.toMatchObject({ code: 'BUFFER_VIOLATION' });

    expect(snapshotReservations()).toBe(before);

    // Accepted exact 30m gaps: 08:30-09:30 and 12:30-13:30
    await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 510,
      endMinutes: 570,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 750,
      endMinutes: 810,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
  });

  it('B4 Service Buffer=0 (DEC-03): accepts touching slots when buffer is configured to 0', async () => {
    await authService.logout();
    await authService.login('gerant@calma.tn', 'Password123!');
    await settingsService.updateRules({
      openingStartMinutes: 480,
      openingEndMinutes: 1200,
      maxDurationMinutes: 240,
      bufferMinutes: 0,
    });
    await authService.logout();
    await authService.login('amina@calma.tn', 'Password123!');

    const date = addDaysToDateString(toLocalDateString(), 12);
    await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 600,
      endMinutes: 720,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    const touching = await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 720,
      endMinutes: 780,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    expect(touching.startMinutes).toBe(720);
  });

  it('B5, B6, B7, B8 Service Validation: capacity, max duration, opening hours, type matching', async () => {
    const date = addDaysToDateString(toLocalDateString(), 13);
    const before = snapshotReservations();

    // B5 capacity
    await expect(
      reservationsService.createReservation({
        roomId: 'room-4', // cap 6
        date,
        startMinutes: 540,
        endMinutes: 660,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 7,
      })
    ).rejects.toMatchObject({ code: 'CAPACITY_EXCEEDED' });

    // B6 max duration (4h30)
    await expect(
      reservationsService.createReservation({
        roomId: 'room-4',
        date,
        startMinutes: 480,
        endMinutes: 750,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 4,
      })
    ).rejects.toMatchObject({ code: 'MAX_DURATION_EXCEEDED' });

    // B7 opening hours
    await expect(
      reservationsService.createReservation({
        roomId: 'room-4',
        date,
        startMinutes: 450,
        endMinutes: 540,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 4,
      })
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });

    // B8 type match (solo on reunion)
    await expect(
      reservationsService.createReservation({
        roomId: 'room-5',
        date,
        startMinutes: 540,
        endMinutes: 660,
        isFullDay: false,
        nature: 'revision_personnelle',
        participants: 1,
      })
    ).rejects.toMatchObject({ code: 'ROOM_TYPE_MISMATCH' });

    expect(snapshotReservations()).toBe(before);
  });

  it('B10 Service Modify Self (US5.4): accepts overlap with own old slot; refuses overlap with other', async () => {
    const date = addDaysToDateString(toLocalDateString(), 14);
    const mine = await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 540,
      endMinutes: 660,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    await reservationsService.createReservation({
      roomId: 'room-5',
      date,
      startMinutes: 780,
      endMinutes: 900,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });

    const moved = await reservationsService.updateReservation(mine.id, {
      date,
      startMinutes: 600,
      endMinutes: 720,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    expect(moved.startMinutes).toBe(600);

    await expect(
      reservationsService.updateReservation(mine.id, {
        date,
        startMinutes: 810,
        endMinutes: 930,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 4,
      })
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('B11 Service Past Booking (DEC-06): creating a booking in the past must be refused', async () => {
    const pastDate = addDaysToDateString(toLocalDateString(), -2);
    await expect(
      reservationsService.createReservation({
        roomId: 'room-1',
        date: pastDate,
        startMinutes: 540,
        endMinutes: 660,
        isFullDay: false,
        nature: 'revision_personnelle',
        participants: 1,
      })
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('NF2 Service Concurrency: two immediate calls for same slot allow exactly one', async () => {
    const date = addDaysToDateString(toLocalDateString(), 15);
    const payload = {
      roomId: 'room-1',
      date,
      startMinutes: 540,
      endMinutes: 660,
      isFullDay: false,
      nature: 'revision_personnelle' as const,
      participants: 1,
    };

    const results = await Promise.allSettled([
      reservationsService.createReservation(payload),
      reservationsService.createReservation(payload),
    ]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);
  });
});
