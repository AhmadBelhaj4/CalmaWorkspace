import { isOnHalfHourGrid } from '../domain/rules';
import { ApiError, type RoomType, type RoomTypeRate, type Settings } from '../types/domain';
import { getAuthenticatedUserSync } from './authService';
import { DEFAULT_SETTINGS, ensureSeeded, resetDemoData } from './seed';
import { readStorage, simulateLatency, STORAGE_KEYS, writeStorage } from './storage';

export const settingsService = {
  async getSettings(): Promise<Settings> {
    await ensureSeeded();
    await simulateLatency();
    return readStorage<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  },

  async updateRules(input: {
    openingStartMinutes: number;
    openingEndMinutes: number;
    maxDurationMinutes: number;
    bufferMinutes: number;
  }): Promise<Settings> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Seul le Gérant peut modifier les règles.');
    }

    if (
      !isOnHalfHourGrid(input.openingStartMinutes) ||
      !isOnHalfHourGrid(input.openingEndMinutes)
    ) {
      throw new ApiError(
        'VALIDATION_ERROR',
        "Les horaires d'ouverture doivent être alignés sur des tranches de 30 minutes."
      );
    }
    if (input.openingStartMinutes >= input.openingEndMinutes) {
      throw new ApiError(
        'VALIDATION_ERROR',
        "L'heure de fermeture doit être postérieure à l'heure d'ouverture."
      );
    }
    if (
      !Number.isInteger(input.maxDurationMinutes) ||
      input.maxDurationMinutes < 30 ||
      input.maxDurationMinutes % 30 !== 0
    ) {
      throw new ApiError(
        'VALIDATION_ERROR',
        'La durée maximale doit être un multiple de 30 minutes (minimum 30 min).'
      );
    }
    if (
      !Number.isInteger(input.bufferMinutes) ||
      input.bufferMinutes < 0 ||
      input.bufferMinutes > 120
    ) {
      throw new ApiError(
        'VALIDATION_ERROR',
        'Le temps de battement doit être compris entre 0 et 120 minutes.'
      );
    }

    const current = readStorage<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    const updated: Settings = {
      ...current,
      openingStartMinutes: input.openingStartMinutes,
      openingEndMinutes: input.openingEndMinutes,
      maxDurationMinutes: input.maxDurationMinutes,
      bufferMinutes: input.bufferMinutes,
    };
    writeStorage(STORAGE_KEYS.settings, updated);
    return updated;
  },

  async updateRates(rates: Record<RoomType, RoomTypeRate>): Promise<Settings> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Seul le Gérant peut modifier les tarifs.');
    }

    for (const [roomType, rate] of Object.entries(rates)) {
      if (
        Number.isNaN(rate.hourlyRate) ||
        Number.isNaN(rate.dailyRate) ||
        rate.hourlyRate <= 0 ||
        rate.dailyRate <= 0
      ) {
        throw new ApiError(
          'VALIDATION_ERROR',
          `Les tarifs pour le type « ${roomType} » doivent être strictement positifs.`
        );
      }
    }

    const current = readStorage<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
    const updated: Settings = { ...current, rates };
    writeStorage(STORAGE_KEYS.settings, updated);
    return updated;
  },

  async resetDemoData(): Promise<void> {
    await simulateLatency();
    await resetDemoData();
  },
};
