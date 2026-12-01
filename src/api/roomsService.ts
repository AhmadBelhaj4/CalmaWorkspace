import { getCurrentLocalMinutes, toLocalDateString } from '../domain/formatters';
import { canDeleteRoom } from '../domain/rules';
import { ApiError, type Reservation, type Room, type RoomType } from '../types/domain';
import { getAuthenticatedUserSync } from './authService';
import { ensureSeeded } from './seed';
import {
  createId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage';

export interface RoomInput {
  name: string;
  type: RoomType;
  capacity: number;
  equipment: string[];
  description: string;
}

export const roomsService = {
  async listRooms(): Promise<Room[]> {
    await ensureSeeded();
    await simulateLatency();
    return readStorage<Room[]>(STORAGE_KEYS.rooms, []);
  },

  async getRoomById(roomId: string): Promise<Room> {
    await ensureSeeded();
    await simulateLatency();
    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const room = rooms.find((r) => r.id === roomId);
    if (!room) {
      throw new ApiError('NOT_FOUND', 'Salle introuvable.');
    }
    return room;
  },

  async createRoom(input: RoomInput): Promise<Room> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Seul le Gérant peut ajouter une salle.');
    }

    validateRoomInput(input);

    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const normalizedName = input.name.trim();
    if (rooms.some((r) => r.name.toLowerCase() === normalizedName.toLowerCase())) {
      throw new ApiError('CONFLICT', 'Une salle porte déjà ce nom.');
    }

    const nowIso = new Date().toISOString();
    const room: Room = {
      id: createId('room'),
      name: normalizedName,
      type: input.type,
      capacity: input.capacity,
      equipment: Array.from(new Set(input.equipment)),
      description: input.description.trim(),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeStorage(STORAGE_KEYS.rooms, [...rooms, room]);
    return room;
  },

  async updateRoom(roomId: string, input: RoomInput): Promise<Room> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Seul le Gérant peut modifier une salle.');
    }

    validateRoomInput(input);

    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const existing = rooms.find((r) => r.id === roomId);
    if (!existing) {
      throw new ApiError('NOT_FOUND', 'Salle introuvable.');
    }

    const normalizedName = input.name.trim();
    if (
      rooms.some(
        (r) => r.id !== roomId && r.name.toLowerCase() === normalizedName.toLowerCase()
      )
    ) {
      throw new ApiError('CONFLICT', 'Une autre salle porte déjà ce nom.');
    }

    const updated: Room = {
      ...existing,
      name: normalizedName,
      type: input.type,
      capacity: input.capacity,
      equipment: Array.from(new Set(input.equipment)),
      description: input.description.trim(),
      updatedAt: new Date().toISOString(),
    };

    writeStorage(
      STORAGE_KEYS.rooms,
      rooms.map((r) => (r.id === roomId ? updated : r))
    );
    return updated;
  },

  async deleteRoom(roomId: string): Promise<void> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Seul le Gérant peut supprimer une salle.');
    }

    const rooms = readStorage<Room[]>(STORAGE_KEYS.rooms, []);
    const existing = rooms.find((r) => r.id === roomId);
    if (!existing) {
      throw new ApiError('NOT_FOUND', 'Salle introuvable.');
    }

    const reservations = readStorage<Reservation[]>(STORAGE_KEYS.reservations, []);
    const check = canDeleteRoom(
      roomId,
      reservations,
      toLocalDateString(),
      getCurrentLocalMinutes()
    );
    if (!check.ok) {
      throw new ApiError(
        check.code ?? 'ROOM_HAS_FUTURE_RESERVATIONS',
        check.message ?? 'Suppression impossible.'
      );
    }

    writeStorage(
      STORAGE_KEYS.rooms,
      rooms.filter((r) => r.id !== roomId)
    );
  },
};

function validateRoomInput(input: RoomInput): void {
  if (input.name.trim().length < 2) {
    throw new ApiError('VALIDATION_ERROR', 'Le nom de la salle doit contenir au moins 2 caractères.');
  }
  if (!Number.isInteger(input.capacity) || input.capacity < 1 || input.capacity > 200) {
    throw new ApiError('VALIDATION_ERROR', 'La capacité doit être un entier entre 1 et 200.');
  }
  if (input.type === 'individuelle' && input.capacity !== 1) {
    throw new ApiError(
      'VALIDATION_ERROR',
      'Une salle de type « Individuelle » doit avoir une capacité de 1 place.'
    );
  }
}
