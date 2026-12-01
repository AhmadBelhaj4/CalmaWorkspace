import {
  ApiError,
  type Payment,
  type PaymentMethod,
  type Reservation,
} from '../types/domain';
import { getAuthenticatedUserSync } from './authService';
import type { ReservationWithPayment } from './reservationsService';
import { ensureSeeded } from './seed';
import {
  createId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  type StorageMeta,
  writeStorage,
} from './storage';

export const paymentsService = {
  async listReservationsForPayment(): Promise<ReservationWithPayment[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'agent_paiement' && actor.role !== 'gerant') {
      throw new ApiError(
        'FORBIDDEN',
        "Accès réservé à l'Agent de paiement ou au Gérant."
      );
    }

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);

    return reservations
      .filter((r) => r.status === 'active')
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

  async recordPayment(input: {
    reservationId: string;
    amount: number;
    method: PaymentMethod;
  }): Promise<Payment> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'agent_paiement') {
      throw new ApiError(
        'FORBIDDEN',
        "Seul l'Agent de paiement peut enregistrer un paiement."
      );
    }

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);
    const meta = readStorage<StorageMeta>(STORAGE_KEYS.meta, {
      seeded: true,
      receiptSeqByYear: {},
    });

    const reservation = reservations.find((r) => r.id === input.reservationId);
    if (!reservation) {
      throw new ApiError('NOT_FOUND', 'Réservation introuvable.');
    }
    if (reservation.status !== 'active') {
      throw new ApiError(
        'VALIDATION_ERROR',
        "Impossible d'encaisser une réservation annulée."
      );
    }
    if (payments.some((p) => p.reservationId === reservation.id)) {
      throw new ApiError('ALREADY_PAID', 'Cette réservation a déjà été payée.');
    }
    if (
      Number.isNaN(input.amount) ||
      input.amount <= 0 ||
      Math.abs(input.amount - reservation.computedPrice) > 0.01
    ) {
      throw new ApiError(
        'VALIDATION_ERROR',
        `Le montant saisi doit correspondre au tarif calculé (${reservation.computedPrice.toFixed(
          2
        )} DT).`
      );
    }

    const year = String(new Date().getFullYear());
    const nextSeq = (meta.receiptSeqByYear[year] ?? 0) + 1;
    const receiptNumber = `REC-${year}-${String(nextSeq).padStart(4, '0')}`;

    const payment: Payment = {
      id: createId('pay'),
      reservationId: reservation.id,
      userId: reservation.userId,
      userNameSnapshot: reservation.userNameSnapshot,
      roomNameSnapshot: reservation.roomNameSnapshot,
      reservationDate: reservation.date,
      startMinutes: reservation.startMinutes,
      endMinutes: reservation.endMinutes,
      recordedByAgentId: actor.id,
      amount: reservation.computedPrice,
      method: input.method,
      paidAt: new Date().toISOString(),
      receiptNumber,
      priceBreakdown: reservation.priceBreakdown,
    };

    writeStorage(STORAGE_KEYS.payments, [payment, ...payments]);
    writeStorage<StorageMeta>(STORAGE_KEYS.meta, {
      ...meta,
      receiptSeqByYear: {
        ...meta.receiptSeqByYear,
        [year]: nextSeq,
      },
    });

    return payment;
  },

  async listAllPayments(): Promise<Payment[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'agent_paiement' && actor.role !== 'gerant') {
      throw new ApiError(
        'FORBIDDEN',
        "Accès réservé à l'Agent de paiement ou au Gérant."
      );
    }
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);
    return payments.slice().sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  },

  async listMyPayments(): Promise<Payment[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'client') {
      throw new ApiError('FORBIDDEN', 'Accès réservé au Client.');
    }
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);
    return payments
      .filter((p) => p.userId === actor.id)
      .sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  },

  async getReceiptByPaymentId(paymentId: string): Promise<Payment> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    const payments = readStorage<Payment[]>(STORAGE_KEYS.payments, []);
    const payment = payments.find((p) => p.id === paymentId);
    if (!payment) {
      throw new ApiError('NOT_FOUND', 'Reçu introuvable.');
    }
    if (
      actor.role === 'client' &&
      payment.userId !== actor.id
    ) {
      throw new ApiError('FORBIDDEN', 'Vous ne pouvez consulter que vos propres reçus.');
    }
    return payment;
  },
};
