import { beforeEach, describe, expect, it } from 'vitest';
import { authService } from '../authService';
import { paymentsService } from '../paymentsService';
import { reservationsService } from '../reservationsService';
import { roomsService } from '../roomsService';
import { resetDemoData } from '../seed';
import { usersService } from '../usersService';
import { addDaysToDateString, toLocalDateString } from '../../domain/formatters';
import { ApiError } from '../../types/domain';

describe('Calma WorkSpace — Service-level Acceptance Scenarios (US1.1–US9.3)', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await resetDemoData();
  });

  it('US1.1 & US2.1: create a student account, log in, and reject wrong password', async () => {
    const created = await authService.signup({
      fullName: 'Nour Haddad',
      email: 'nour.etudiante@calma.tn',
      password: 'Secret123!',
      profile: 'etudiant',
    });
    expect(created.role).toBe('client');
    expect(created.profile).toBe('etudiant');

    await authService.logout();

    const loggedIn = await authService.login('nour.etudiante@calma.tn', 'Secret123!');
    expect(loggedIn.email).toBe('nour.etudiante@calma.tn');

    await expect(
      authService.login('nour.etudiante@calma.tn', 'MauvaisMotDePasse')
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  });

  it('US3.1: Gérant adds a 6-seat room with a projector and finds it in room list', async () => {
    await authService.login('gerant@calma.tn', 'Password123!');
    const room = await roomsService.createRoom({
      name: 'Salle Kélibia',
      type: 'multi-personnes',
      capacity: 6,
      equipment: ['projecteur'],
      description: 'Nouvelle salle test',
    });

    const rooms = await roomsService.listRooms();
    const found = rooms.find((r) => r.id === room.id);
    expect(found).toBeDefined();
    expect(found?.capacity).toBe(6);
    expect(found?.equipment).toContain('projecteur');
  });

  it('US4.1: for a date, slot, and 4 people, only free rooms with capacity >= 4 are returned', async () => {
    await authService.login('amina@calma.tn', 'Password123!');
    const futureDate = addDaysToDateString(toLocalDateString(), 10);

    const results = await reservationsService.searchAvailableRooms({
      date: futureDate,
      startMinutes: 540, // 09:00
      endMinutes: 660, // 11:00
      isFullDay: false,
      participants: 4,
      nature: 'reunion_travail',
    });

    expect(results.length).toBeGreaterThan(0);
    for (const item of results) {
      expect(item.room.capacity).toBeGreaterThanOrEqual(4);
      expect(['reunion', 'multi-personnes']).toContain(item.room.type);
    }
  });

  it('US5.1: book an individual room and find it in Mes réservations', async () => {
    await authService.login('amina@calma.tn', 'Password123!');
    const futureDate = addDaysToDateString(toLocalDateString(), 12);

    const created = await reservationsService.createReservation({
      roomId: 'room-1',
      date: futureDate,
      startMinutes: 540,
      endMinutes: 660,
      isFullDay: false,
      nature: 'revision_personnelle',
      participants: 1,
    });

    const mine = await reservationsService.listMyReservations();
    expect(mine.some((m) => m.reservation.id === created.id)).toBe(true);
  });

  it('US5.2: book a room for 5 people (réunion) and verify participant count is stored', async () => {
    await authService.login('amina@calma.tn', 'Password123!');
    const futureDate = addDaysToDateString(toLocalDateString(), 13);

    const created = await reservationsService.createReservation({
      roomId: 'room-5', // capacity 8, type reunion
      date: futureDate,
      startMinutes: 600,
      endMinutes: 720,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 5,
    });

    expect(created.participants).toBe(5);
    const mine = await reservationsService.listMyReservations();
    const match = mine.find((m) => m.reservation.id === created.id);
    expect(match?.reservation.participants).toBe(5);
  });

  it('US6.1, US6.2 & US6.4: overlap, capacity overflow, and buffer violations are refused', async () => {
    await authService.login('amina@calma.tn', 'Password123!');
    const futureDate = addDaysToDateString(toLocalDateString(), 14);

    // Book 09:00–11:00 on room-4 (capacity 6, multi-personnes)
    await reservationsService.createReservation({
      roomId: 'room-4',
      date: futureDate,
      startMinutes: 540,
      endMinutes: 660,
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });

    // US6.1: Overlapping slot 10:00–12:00 on room-4 -> refused
    await expect(
      reservationsService.createReservation({
        roomId: 'room-4',
        date: futureDate,
        startMinutes: 600,
        endMinutes: 720,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 3,
      })
    ).rejects.toMatchObject({ code: 'CONFLICT' });

    // US6.2: 10 people in 6-seat room-4 -> refused
    await expect(
      reservationsService.createReservation({
        roomId: 'room-4',
        date: futureDate,
        startMinutes: 720,
        endMinutes: 840,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 10,
      })
    ).rejects.toMatchObject({ code: 'CAPACITY_EXCEEDED' });

    // US6.4: Right after (11:00–12:00) without 30-min buffer -> refused
    await expect(
      reservationsService.createReservation({
        roomId: 'room-4',
        date: futureDate,
        startMinutes: 660,
        endMinutes: 720,
        isFullDay: false,
        nature: 'reunion_travail',
        participants: 3,
      })
    ).rejects.toMatchObject({ code: 'BUFFER_VIOLATION' });
  });

  it('US7.2: price for 3 hours and for Journée complète matches configured rates', async () => {
    await authService.login('amina@calma.tn', 'Password123!');
    const futureDate = addDaysToDateString(toLocalDateString(), 15);

    // room-5 is reunion: hourlyRate = 25, dailyRate = 150
    const threeHours = await reservationsService.createReservation({
      roomId: 'room-5',
      date: futureDate,
      startMinutes: 540, // 09:00
      endMinutes: 720, // 12:00 (3h)
      isFullDay: false,
      nature: 'reunion_travail',
      participants: 4,
    });
    expect(threeHours.computedPrice).toBe(75);

    const nextDate = addDaysToDateString(toLocalDateString(), 16);
    const fullDay = await reservationsService.createReservation({
      roomId: 'room-5',
      date: nextDate,
      startMinutes: 480,
      endMinutes: 1200,
      isFullDay: true,
      nature: 'reunion_travail',
      participants: 4,
    });
    expect(fullDay.computedPrice).toBe(150);
  });

  it('US7.3 & US7.4: Agent de paiement records a payment and generates REC-YYYY-NNNN receipt', async () => {
    await authService.login('amina@calma.tn', 'Password123!');
    const futureDate = addDaysToDateString(toLocalDateString(), 17);
    const res = await reservationsService.createReservation({
      roomId: 'room-1',
      date: futureDate,
      startMinutes: 540,
      endMinutes: 660,
      isFullDay: false,
      nature: 'revision_personnelle',
      participants: 1,
    });

    await authService.logout();
    await authService.login('paiement@calma.tn', 'Password123!');

    const payment = await paymentsService.recordPayment({
      reservationId: res.id,
      amount: res.computedPrice,
      method: 'carte',
    });

    expect(payment.receiptNumber).toMatch(/^REC-\d{4}-\d{4}$/);
    const fetched = await paymentsService.getReceiptByPaymentId(payment.id);
    expect(fetched.receiptNumber).toBe(payment.receiptNumber);

    // US9.3 & US5.4: client cannot cancel or modify once paid
    await authService.logout();
    await authService.login('amina@calma.tn', 'Password123!');
    await expect(reservationsService.cancelReservation(res.id)).rejects.toMatchObject({
      code: 'ALREADY_PAID',
    });
  });

  it('US8.1: Agent de suivi schedule lists today reservations sorted by start time', async () => {
    await authService.login('suivi@calma.tn', 'Password123!');
    const today = toLocalDateString();
    const schedule = await reservationsService.listDaySchedule(today);

    expect(schedule.length).toBeGreaterThanOrEqual(4);
    for (let i = 1; i < schedule.length; i += 1) {
      expect(schedule[i].reservation.startMinutes).toBeGreaterThanOrEqual(
        schedule[i - 1].reservation.startMinutes
      );
    }
  });

  it('US1.5 & US2.3: Gérant cannot be deactivated; deactivated client cannot log in; simulated reset works', async () => {
    await authService.login('gerant@calma.tn', 'Password123!');
    const allUsers = await usersService.listAllUsers();
    const gerant = allUsers.find((u) => u.role === 'gerant')!;
    const client = allUsers.find((u) => u.email === 'youssef@calma.tn')!;

    await expect(usersService.toggleUserActive(gerant.id, false)).rejects.toBeInstanceOf(
      ApiError
    );

    await usersService.toggleUserActive(client.id, false);
    await authService.logout();

    await expect(authService.login('youssef@calma.tn', 'Password123!')).rejects.toMatchObject({
      code: 'ACCOUNT_DISABLED',
      message: 'Compte désactivé.',
    });

    // US2.3: Password reset flow
    const mail = await authService.requestPasswordReset('amina@calma.tn');
    expect(mail).not.toBeNull();
    await authService.confirmPasswordReset(mail!.resetToken, 'NouveauMdp2026!');
    const user = await authService.login('amina@calma.tn', 'NouveauMdp2026!');
    expect(user.email).toBe('amina@calma.tn');
  });
});
