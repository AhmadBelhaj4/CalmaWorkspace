import type {
  ApiErrorCode,
  OccupancyReport,
  PriceBreakdown,
  Reservation,
  ReservationNature,
  Room,
  RoomType,
  RoomTypeRate,
  Settings,
} from '../types/domain';
import { formatDuration, formatMinutesToTime, NATURE_LABELS } from './formatters';

export interface RuleResult {
  ok: boolean;
  code?: ApiErrorCode;
  message?: string;
}

export const ALLOWED_ROOM_TYPES_BY_NATURE: Record<ReservationNature, RoomType[]> = {
  revision_personnelle: ['individuelle'],
  tache_personnelle: ['individuelle'],
  reunion_travail: ['reunion', 'multi-personnes'],
  formation_groupe: ['formation'],
};

export const SOLO_NATURES: ReservationNature[] = [
  'revision_personnelle',
  'tache_personnelle',
];

export function isSoloNature(nature: ReservationNature): boolean {
  return SOLO_NATURES.includes(nature);
}

export function isRoomTypeAllowedForNature(
  nature: ReservationNature,
  roomType: RoomType
): boolean {
  return ALLOWED_ROOM_TYPES_BY_NATURE[nature].includes(roomType);
}

export function isOnHalfHourGrid(minutes: number): boolean {
  return Number.isInteger(minutes) && minutes >= 0 && minutes <= 1440 && minutes % 30 === 0;
}

export function hasOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function checkTimeSlotBounds(
  startMinutes: number,
  endMinutes: number,
  isFullDay: boolean,
  settings: Settings
): RuleResult {
  if (!isOnHalfHourGrid(startMinutes) || !isOnHalfHourGrid(endMinutes)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Les horaires doivent être alignés sur une grille de 30 minutes.',
    };
  }
  if (startMinutes >= endMinutes) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: "L'heure de fin doit être postérieure à l'heure de début.",
    };
  }
  if (isFullDay) {
    if (
      startMinutes !== settings.openingStartMinutes ||
      endMinutes !== settings.openingEndMinutes
    ) {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        message: `La Journée complète couvre l'ensemble des horaires d'ouverture (${formatMinutesToTime(
          settings.openingStartMinutes
        )}–${formatMinutesToTime(settings.openingEndMinutes)}).`,
      };
    }
    return { ok: true };
  }
  if (
    startMinutes < settings.openingStartMinutes ||
    endMinutes > settings.openingEndMinutes
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: `Le créneau doit être compris dans les horaires d'ouverture (${formatMinutesToTime(
        settings.openingStartMinutes
      )}–${formatMinutesToTime(settings.openingEndMinutes)}).`,
    };
  }
  return { ok: true };
}

export function checkCapacity(
  participants: number,
  roomCapacity: number,
  nature?: ReservationNature
): RuleResult {
  if (!Number.isInteger(participants) || participants < 1) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Le nombre de participants doit être un entier positif.',
    };
  }
  if (nature && isSoloNature(nature) && participants !== 1) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: `Une réservation de type « ${NATURE_LABELS[nature]} » est individuelle (1 participant).`,
    };
  }
  if (participants > roomCapacity) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      message: `Capacité dépassée : cette salle accueille au maximum ${roomCapacity} place(s) (${participants} demandée(s)).`,
    };
  }
  return { ok: true };
}

export function checkMaxDuration(
  startMinutes: number,
  endMinutes: number,
  isFullDay: boolean,
  maxDurationMinutes: number
): RuleResult {
  if (isFullDay) {
    return { ok: true };
  }
  const duration = endMinutes - startMinutes;
  if (duration > maxDurationMinutes) {
    return {
      ok: false,
      code: 'MAX_DURATION_EXCEEDED',
      message: `Durée maximale dépassée : la réservation horaire est limitée à ${formatDuration(
        maxDurationMinutes
      )}. Utilisez l'option Journée complète pour la journée entière.`,
    };
  }
  return { ok: true };
}

export function checkOverlapOnRoom(
  roomId: string,
  date: string,
  startMinutes: number,
  endMinutes: number,
  reservations: Reservation[],
  excludeReservationId?: string
): RuleResult {
  const conflict = reservations.find(
    (r) =>
      r.status === 'active' &&
      r.roomId === roomId &&
      r.date === date &&
      r.id !== excludeReservationId &&
      hasOverlap(startMinutes, endMinutes, r.startMinutes, r.endMinutes)
  );
  if (conflict) {
    return {
      ok: false,
      code: 'CONFLICT',
      message: `Chevauchement détecté : cette salle est déjà réservée sur le créneau ${formatMinutesToTime(
        conflict.startMinutes
      )}–${formatMinutesToTime(conflict.endMinutes)}.`,
    };
  }
  return { ok: true };
}

export function checkBufferOnRoom(
  roomId: string,
  date: string,
  startMinutes: number,
  endMinutes: number,
  reservations: Reservation[],
  bufferMinutes: number,
  excludeReservationId?: string
): RuleResult {
  if (bufferMinutes <= 0) {
    return { ok: true };
  }
  const sameRoomDay = reservations.filter(
    (r) =>
      r.status === 'active' &&
      r.roomId === roomId &&
      r.date === date &&
      r.id !== excludeReservationId
  );

  for (const existing of sameRoomDay) {
    if (
      existing.endMinutes <= startMinutes &&
      startMinutes < existing.endMinutes + bufferMinutes
    ) {
      const earliestStart = existing.endMinutes + bufferMinutes;
      return {
        ok: false,
        code: 'BUFFER_VIOLATION',
        message: `Temps de battement non respecté (${bufferMinutes} min requis après la réservation se terminant à ${formatMinutesToTime(
          existing.endMinutes
        )}). Début autorisé au plus tôt : ${formatMinutesToTime(earliestStart)}.`,
      };
    }

    if (
      endMinutes <= existing.startMinutes &&
      endMinutes + bufferMinutes > existing.startMinutes
    ) {
      const latestEnd = existing.startMinutes - bufferMinutes;
      return {
        ok: false,
        code: 'BUFFER_VIOLATION',
        message: `Temps de battement non respecté (${bufferMinutes} min requis avant la réservation commençant à ${formatMinutesToTime(
          existing.startMinutes
        )}). Fin autorisée au plus tard : ${formatMinutesToTime(latestEnd)}.`,
      };
    }
  }

  return { ok: true };
}

export function calculateReservationPrice(params: {
  startMinutes: number;
  endMinutes: number;
  isFullDay: boolean;
  roomType: RoomType;
  rates: Record<RoomType, RoomTypeRate>;
}): PriceBreakdown {
  const { startMinutes, endMinutes, isFullDay, roomType, rates } = params;
  const rate = rates[roomType];
  const hours = Math.max(0, (endMinutes - startMinutes) / 60);
  const hourlySubtotal = roundCurrency(hours * rate.hourlyRate);
  const dailyRate = roundCurrency(rate.dailyRate);

  if (isFullDay) {
    return {
      hours,
      hourlyRate: rate.hourlyRate,
      dailyRate,
      hourlySubtotal,
      finalPrice: dailyRate,
      appliedMode: 'journee',
    };
  }

  const finalPrice = roundCurrency(Math.min(hourlySubtotal, dailyRate));
  const appliedMode = hourlySubtotal > dailyRate ? 'plafond_journee' : 'horaire';

  return {
    hours,
    hourlyRate: rate.hourlyRate,
    dailyRate,
    hourlySubtotal,
    finalPrice,
    appliedMode,
  };
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface ReservationValidationInput {
  room: Room;
  date: string;
  startMinutes: number;
  endMinutes: number;
  isFullDay: boolean;
  nature: ReservationNature;
  participants: number;
  existingReservations: Reservation[];
  settings: Settings;
  excludeReservationId?: string;
}

export function validateReservation(input: ReservationValidationInput): RuleResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Format de date invalide.',
    };
  }

  const bounds = checkTimeSlotBounds(
    input.startMinutes,
    input.endMinutes,
    input.isFullDay,
    input.settings
  );
  if (!bounds.ok) return bounds;

  if (!isRoomTypeAllowedForNature(input.nature, input.room.type)) {
    return {
      ok: false,
      code: 'ROOM_TYPE_MISMATCH',
      message: `Cette salle (${input.room.type}) ne correspond pas à la nature « ${NATURE_LABELS[input.nature]} ».`,
    };
  }

  const capacity = checkCapacity(input.participants, input.room.capacity, input.nature);
  if (!capacity.ok) return capacity;

  const duration = checkMaxDuration(
    input.startMinutes,
    input.endMinutes,
    input.isFullDay,
    input.settings.maxDurationMinutes
  );
  if (!duration.ok) return duration;

  const overlap = checkOverlapOnRoom(
    input.room.id,
    input.date,
    input.startMinutes,
    input.endMinutes,
    input.existingReservations,
    input.excludeReservationId
  );
  if (!overlap.ok) return overlap;

  const buffer = checkBufferOnRoom(
    input.room.id,
    input.date,
    input.startMinutes,
    input.endMinutes,
    input.existingReservations,
    input.settings.bufferMinutes,
    input.excludeReservationId
  );
  if (!buffer.ok) return buffer;

  return { ok: true };
}

export interface SearchRoomsQuery {
  date: string;
  startMinutes: number;
  endMinutes: number;
  isFullDay: boolean;
  participants: number;
  nature: ReservationNature;
  typeFilter?: RoomType | 'all';
  requiredEquipment?: string[];
}

export function searchAvailableRooms(params: {
  rooms: Room[];
  reservations: Reservation[];
  settings: Settings;
  query: SearchRoomsQuery;
}): Array<{ room: Room; price: PriceBreakdown }> {
  const { rooms, reservations, settings, query } = params;
  const requiredEquipment = query.requiredEquipment ?? [];

  const bounds = checkTimeSlotBounds(
    query.startMinutes,
    query.endMinutes,
    query.isFullDay,
    settings
  );
  if (!bounds.ok) return [];

  const durationCheck = checkMaxDuration(
    query.startMinutes,
    query.endMinutes,
    query.isFullDay,
    settings.maxDurationMinutes
  );
  if (!durationCheck.ok) return [];

  return rooms
    .filter((room) => {
      if (!isRoomTypeAllowedForNature(query.nature, room.type)) return false;
      if (query.typeFilter && query.typeFilter !== 'all' && room.type !== query.typeFilter) {
        return false;
      }
      if (!checkCapacity(query.participants, room.capacity, query.nature).ok) {
        return false;
      }
      if (
        requiredEquipment.length > 0 &&
        !requiredEquipment.every((eq) => room.equipment.includes(eq))
      ) {
        return false;
      }
      const overlap = checkOverlapOnRoom(
        room.id,
        query.date,
        query.startMinutes,
        query.endMinutes,
        reservations
      );
      if (!overlap.ok) return false;

      const buffer = checkBufferOnRoom(
        room.id,
        query.date,
        query.startMinutes,
        query.endMinutes,
        reservations,
        settings.bufferMinutes
      );
      return buffer.ok;
    })
    .map((room) => ({
      room,
      price: calculateReservationPrice({
        startMinutes: query.startMinutes,
        endMinutes: query.endMinutes,
        isFullDay: query.isFullDay,
        roomType: room.type,
        rates: settings.rates,
      }),
    }));
}

export function isReservationInFuture(
  reservation: Pick<Reservation, 'date' | 'startMinutes'>,
  nowDate: string,
  nowMinutes: number
): boolean {
  if (reservation.date > nowDate) return true;
  if (reservation.date < nowDate) return false;
  return reservation.startMinutes > nowMinutes;
}

export function canDeleteRoom(
  roomId: string,
  reservations: Reservation[],
  nowDate: string,
  nowMinutes: number
): RuleResult {
  const futureBookings = reservations.filter(
    (r) =>
      r.status === 'active' &&
      r.roomId === roomId &&
      (r.date > nowDate || (r.date === nowDate && r.endMinutes > nowMinutes))
  );
  if (futureBookings.length > 0) {
    return {
      ok: false,
      code: 'ROOM_HAS_FUTURE_RESERVATIONS',
      message: `Suppression impossible : cette salle possède ${futureBookings.length} réservation(s) à venir.`,
    };
  }
  return { ok: true };
}

export function canModifyReservation(
  reservation: Reservation,
  isPaid: boolean,
  nowDate: string,
  nowMinutes: number
): RuleResult {
  if (reservation.status !== 'active') {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Impossible de modifier une réservation annulée.',
    };
  }
  if (!isReservationInFuture(reservation, nowDate, nowMinutes)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Seules les réservations à venir peuvent être modifiées.',
    };
  }
  if (isPaid) {
    return {
      ok: false,
      code: 'ALREADY_PAID',
      message:
        "Cette réservation est déjà payée et ne peut plus être modifiée. Veuillez contacter l'Agent de paiement.",
    };
  }
  return { ok: true };
}

export function canCancelReservation(
  reservation: Reservation,
  isPaid: boolean,
  nowDate: string,
  nowMinutes: number
): RuleResult {
  if (reservation.status !== 'active') {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Cette réservation est déjà annulée.',
    };
  }
  if (!isReservationInFuture(reservation, nowDate, nowMinutes)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      message: 'Seules les réservations à venir peuvent être annulées.',
    };
  }
  if (isPaid) {
    return {
      ok: false,
      code: 'ALREADY_PAID',
      message:
        "Annulation refusée : cette réservation est déjà payée. Veuillez contacter l'Agent de paiement.",
    };
  }
  return { ok: true };
}

export function countDaysInclusive(startDate: string, endDate: string): number {
  const [sy, sm, sd] = startDate.split('-').map(Number);
  const [ey, em, ed] = endDate.split('-').map(Number);
  const start = Date.UTC(sy, sm - 1, sd);
  const end = Date.UTC(ey, em - 1, ed);
  if (end < start) return 0;
  return Math.floor((end - start) / 86400000) + 1;
}

export function calculateOccupancy(params: {
  rooms: Room[];
  reservations: Reservation[];
  settings: Settings;
  startDate: string;
  endDate: string;
}): OccupancyReport {
  const { rooms, reservations, settings, startDate, endDate } = params;
  const dayCount = countDaysInclusive(startDate, endDate);
  const dailyWindow = Math.max(
    0,
    settings.openingEndMinutes - settings.openingStartMinutes
  );
  const availablePerRoom = dayCount * dailyWindow;

  const activeInRange = reservations.filter(
    (r) => r.status === 'active' && r.date >= startDate && r.date <= endDate
  );

  const roomReports = rooms.map((room) => {
    const bookedMinutes = activeInRange
      .filter((r) => r.roomId === room.id)
      .reduce((sum, r) => sum + Math.max(0, r.endMinutes - r.startMinutes), 0);
    const occupancyRate =
      availablePerRoom > 0
        ? Math.min(100, Math.round((bookedMinutes / availablePerRoom) * 1000) / 10)
        : 0;
    return {
      roomId: room.id,
      roomName: room.name,
      roomType: room.type,
      bookedMinutes,
      availableMinutes: availablePerRoom,
      occupancyRate,
    };
  });

  const totalBookedMinutes = roomReports.reduce((sum, r) => sum + r.bookedMinutes, 0);
  const totalAvailableMinutes = rooms.length * availablePerRoom;
  const overallRate =
    totalAvailableMinutes > 0
      ? Math.min(
          100,
          Math.round((totalBookedMinutes / totalAvailableMinutes) * 1000) / 10
        )
      : 0;

  return {
    startDate,
    endDate,
    dayCount,
    overallRate,
    totalBookedMinutes,
    totalAvailableMinutes,
    rooms: roomReports,
  };
}
