import { getCurrentLocalMinutes, toLocalDateString } from '../domain/formatters';
import {
  calculateReservationPrice,
  canCancelReservation,
  canModifyReservation,
  searchAvailableRooms as searchAvailableRoomsPure,
  type SearchRoomsQuery,
  validateReservation,
} from '../domain/rules';
import {
  ApiError,
  type Payment,
  type PriceBreakdown,
  type Reservation,
  type ReservationNature,
  type Room,
  type ScheduleItem,
  type Settings,
  type User,
} from '../types/domain';
import { getAuthenticatedUserSync, toPublicUser } from './authService';
import { DEFAULT_SETTINGS, ensureSeeded } from './seed';
import {
  createId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage';

export interface ReservationWithPayment {
  reservation: Reservation;
  payment: Payment | null;
}

export interface CreateReservationInput {
  roomId: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  isFullDay: boolean;
  nature: ReservationNature;
  participants: number;
}

export interface UpdateReservationInput {
  date: string;
  startMinutes: number;
  endMinutes: number;
  isFullDay: boolean;
  nature: ReservationNature;
  participants: number;
}

export const reservationsService = {
  async searchAvailableRooms(
    query: SearchRoomsQuery
  ): Promise<Array<{ room: Room; price: PriceBreakdown }>> {
    await ensureSeeded();
    await simulateLatency();
    getAuthenticatedUserSync();

    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const settings = readStorage<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

    return searchAvailableRoomsPure({ rooms, reservations, settings, query });
  },

  async createReservation(input: CreateReservationInput): Promise<Reservation> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'client') {
      throw new ApiError('FORBIDDEN', 'Seul un compte Client peut effectuer une réservation.');
    }

    // Always re-read latest storage snapshot immediately before validation & write
    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const settings = readStorage<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

    const room = rooms.find((r) => r.id === input.roomId);
    if (!room) {
      throw new ApiError('NOT_FOUND', 'Salle introuvable.');
    }

    const startMinutes = input.isFullDay
      ? settings.openingStartMinutes
      : input.startMinutes;
    const endMinutes = input.isFullDay ? settings.openingEndMinutes : input.endMinutes;

    const validation = validateReservation({
      room,
      date: input.date,
      startMinutes,
      endMinutes,
      isFullDay: input.isFullDay,
      nature: input.nature,
      participants: input.participants,
      existingReservations: reservations,
      settings,
    });

    if (!validation.ok) {
      throw new ApiError(
        validation.code ?? 'VALIDATION_ERROR',
        validation.message ?? 'Réservation invalide.'
      );
    }

    const priceBreakdown = calculateReservationPrice({
      startMinutes,
      endMinutes,
      isFullDay: input.isFullDay,
      roomType: room.type,
      rates: settings.rates,
    });

    const nowIso = new Date().toISOString();
    const newReservation: Reservation = {
      id: createId('res'),
      roomId: room.id,
      roomNameSnapshot: room.name,
      roomTypeSnapshot: room.type,
      userId: actor.id,
      userNameSnapshot: actor.fullName,
      date: input.date,
      startMinutes,
      endMinutes,
      isFullDay: input.isFullDay,
      nature: input.nature,
      participants: input.participants,
      computedPrice: priceBreakdown.finalPrice,
      priceBreakdown,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeStorage(STORAGE_KEYS.reservations, [...reservations, newReservation]);
    return newReservation;
  },

  async listMyReservations(): Promise<ReservationWithPayment[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'client') {
      throw new ApiError('FORBIDDEN', 'Accès réservé au Client.');
    }

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);

    return reservations
      .filter((r) => r.userId === actor.id)
      .sort((a, b) =>
        a.date !== b.date
          ? b.date.localeCompare(a.date)
          : a.startMinutes - b.startMinutes
      )
      .map((reservation) => ({
        reservation,
        payment: payments.find((p) => p.reservationId === reservation.id) ?? null,
      }));
  },

  async listAllReservations(): Promise<ReservationWithPayment[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Accès réservé au Gérant.');
    }

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);

    return reservations
      .slice()
      .sort((a, b) =>
        a.date !== b.date
          ? b.date.localeCompare(a.date)
          : a.startMinutes - b.startMinutes
      )
      .map((reservation) => ({
        reservation,
        payment: payments.find((p) => p.reservationId === reservation.id) ?? null,
      }));
  },

  async listDaySchedule(date: string): Promise<ScheduleItem[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'agent_suivi' && actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', "Accès réservé à l'Agent de suivi ou au Gérant.");
    }

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);

    return reservations
      .filter((r) => r.status === 'active' && r.date === date)
      .sort((a, b) => a.startMinutes - b.startMinutes)
      .map((reservation) => {
        const room = rooms.find((rm) => rm.id === reservation.roomId) ?? null;
        const rawUser = users.find((u) => u.id === reservation.userId);
        const payment =
          payments.find((p) => p.reservationId === reservation.id) ?? null;
        return {
          reservation,
          room,
          client: rawUser ? toPublicUser(rawUser) : null,
          payment,
        };
      });
  },

  async updateReservation(
    reservationId: string,
    input: UpdateReservationInput
  ): Promise<Reservation> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);
    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const settings = readStorage<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

    const existing = reservations.find((r) => r.id === reservationId);
    if (!existing) {
      throw new ApiError('NOT_FOUND', 'Réservation introuvable.');
    }
    if (actor.role !== 'client' || existing.userId !== actor.id) {
      throw new ApiError('FORBIDDEN', 'Vous ne pouvez modifier que vos propres réservations.');
    }

    const isPaid = payments.some((p) => p.reservationId === existing.id);
    const modGuard = canModifyReservation(
      existing,
      isPaid,
      toLocalDateString(),
      getCurrentLocalMinutes()
    );
    if (!modGuard.ok) {
      throw new ApiError(
        modGuard.code ?? 'VALIDATION_ERROR',
        modGuard.message ?? 'Modification impossible.'
      );
    }

    const room = rooms.find((r) => r.id === existing.roomId);
    if (!room) {
      throw new ApiError('NOT_FOUND', "La salle associée n'existe plus.");
    }

    const startMinutes = input.isFullDay
      ? settings.openingStartMinutes
      : input.startMinutes;
    const endMinutes = input.isFullDay ? settings.openingEndMinutes : input.endMinutes;

    const validation = validateReservation({
      room,
      date: input.date,
      startMinutes,
      endMinutes,
      isFullDay: input.isFullDay,
      nature: input.nature,
      participants: input.participants,
      existingReservations: reservations,
      settings,
      excludeReservationId: existing.id,
    });

    if (!validation.ok) {
      throw new ApiError(
        validation.code ?? 'VALIDATION_ERROR',
        validation.message ?? 'Modification invalide.'
      );
    }

    const priceBreakdown = calculateReservationPrice({
      startMinutes,
      endMinutes,
      isFullDay: input.isFullDay,
      roomType: room.type,
      rates: settings.rates,
    });

    const updated: Reservation = {
      ...existing,
      date: input.date,
      startMinutes,
      endMinutes,
      isFullDay: input.isFullDay,
      nature: input.nature,
      participants: input.participants,
      computedPrice: priceBreakdown.finalPrice,
      priceBreakdown,
      updatedAt: new Date().toISOString(),
    };

    writeStorage(
      STORAGE_KEYS.reservations,
      reservations.map((r) => (r.id === reservationId ? updated : r))
    );
    return updated;
  },

  async cancelReservation(reservationId: string): Promise<Reservation> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);

    const existing = reservations.find((r) => r.id === reservationId);
    if (!existing) {
      throw new ApiError('NOT_FOUND', 'Réservation introuvable.');
    }
    if (actor.role !== 'client' || existing.userId !== actor.id) {
      throw new ApiError('FORBIDDEN', 'Vous ne pouvez annuler que vos propres réservations.');
    }

    const isPaid = payments.some((p) => p.reservationId === existing.id);
    const cancelGuard = canCancelReservation(
      existing,
      isPaid,
      toLocalDateString(),
      getCurrentLocalMinutes()
    );
    if (!cancelGuard.ok) {
      throw new ApiError(
        cancelGuard.code ?? 'VALIDATION_ERROR',
        cancelGuard.message ?? 'Annulation impossible.'
      );
    }

    const updated: Reservation = {
      ...existing,
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    };
    writeStorage(
      STORAGE_KEYS.reservations,
      reservations.map((r) => (r.id === reservationId ? updated : r))
    );
    return updated;
  },
};
