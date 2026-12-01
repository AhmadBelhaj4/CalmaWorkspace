import { calculateOccupancy } from '../domain/rules';
import {
  ApiError,
  type OccupancyReport,
  type Reservation,
  type Room,
  type Settings,
} from '../types/domain';
import { getAuthenticatedUserSync } from './authService';
import { DEFAULT_SETTINGS, ensureSeeded } from './seed';
import { readStorage, simulateLatency, STORAGE_KEYS } from './storage';

export const analyticsService = {
  async getOccupancyReport(
    startDate: string,
    endDate: string
  ): Promise<OccupancyReport> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Accès réservé au Gérant.');
    }

    if (endDate < startDate) {
      throw new ApiError(
        'VALIDATION_ERROR',
        'La date de fin doit être postérieure ou égale à la date de début.'
      );
    }

    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const settings = readStorage<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

    return calculateOccupancy({
      rooms,
      reservations,
      settings,
      startDate,
      endDate,
    });
  },
};
