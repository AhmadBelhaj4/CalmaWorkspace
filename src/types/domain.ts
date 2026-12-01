export type UserRole = 'client' | 'gerant' | 'agent_suivi' | 'agent_paiement';

export type ClientProfile =
  | 'etudiant'
  | 'eleve_secondaire'
  | 'developpeur'
  | 'entrepreneur';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  profile?: ClientProfile;
  salt: string;
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<User, 'salt' | 'passwordHash'>;

export type RoomType = 'individuelle' | 'multi-personnes' | 'reunion' | 'formation';

export type EquipmentKey =
  | 'projecteur'
  | 'tableau_blanc'
  | 'prise'
  | 'ecran'
  | 'visioconference';

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  capacity: number;
  equipment: string[];
  description: string;
  createdAt: string;
  updatedAt: string;
}

export type ReservationNature =
  | 'revision_personnelle'
  | 'tache_personnelle'
  | 'reunion_travail'
  | 'formation_groupe';

export type ReservationStatus = 'active' | 'cancelled';

export type AppliedPriceMode = 'horaire' | 'plafond_journee' | 'journee';

export interface PriceBreakdown {
  hours: number;
  hourlyRate: number;
  dailyRate: number;
  hourlySubtotal: number;
  finalPrice: number;
  appliedMode: AppliedPriceMode;
}

export interface Reservation {
  id: string;
  roomId: string;
  roomNameSnapshot: string;
  roomTypeSnapshot: RoomType;
  userId: string;
  userNameSnapshot: string;
  date: string; // YYYY-MM-DD
  startMinutes: number;
  endMinutes: number;
  isFullDay: boolean;
  nature: ReservationNature;
  participants: number;
  computedPrice: number;
  priceBreakdown: PriceBreakdown;
  status: ReservationStatus;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod = 'especes' | 'carte' | 'virement';

export interface Payment {
  id: string;
  reservationId: string;
  userId: string;
  userNameSnapshot: string;
  roomNameSnapshot: string;
  reservationDate: string;
  startMinutes: number;
  endMinutes: number;
  recordedByAgentId: string;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  receiptNumber: string; // REC-YYYY-NNNN
  priceBreakdown: PriceBreakdown;
}

export interface RoomTypeRate {
  hourlyRate: number;
  dailyRate: number;
}

export interface Settings {
  openingStartMinutes: number;
  openingEndMinutes: number;
  maxDurationMinutes: number;
  bufferMinutes: number;
  rates: Record<RoomType, RoomTypeRate>;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: number;
}

export interface SimulatedEmail {
  id: string;
  toEmail: string;
  subject: string;
  resetToken: string;
  createdAt: string;
  used: boolean;
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'CAPACITY_EXCEEDED'
  | 'BUFFER_VIOLATION'
  | 'MAX_DURATION_EXCEEDED'
  | 'ROOM_TYPE_MISMATCH'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'ACCOUNT_DISABLED'
  | 'NOT_FOUND'
  | 'ALREADY_PAID'
  | 'ROOM_HAS_FUTURE_RESERVATIONS';

export interface ApiErrorPayload {
  code: ApiErrorCode;
  message: string;
}

export class ApiError extends Error implements ApiErrorPayload {
  public readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

export interface ScheduleItem {
  reservation: Reservation;
  room: Room | null;
  client: PublicUser | null;
  payment: Payment | null;
}

export interface RoomOccupancy {
  roomId: string;
  roomName: string;
  roomType: RoomType;
  bookedMinutes: number;
  availableMinutes: number;
  occupancyRate: number; // 0..100
}

export interface OccupancyReport {
  startDate: string;
  endDate: string;
  dayCount: number;
  overallRate: number; // 0..100
  totalBookedMinutes: number;
  totalAvailableMinutes: number;
  rooms: RoomOccupancy[];
}
