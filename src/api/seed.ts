import {
  addDaysToDateString,
  toLocalDateString,
} from '../domain/formatters';
import { calculateReservationPrice } from '../domain/rules';
import type {
  Payment,
  PaymentMethod,
  Reservation,
  ReservationNature,
  Room,
  Settings,
  User,
} from '../types/domain';
import { generateSalt, hashPassword } from './crypto';
import {
  clearAppStorage,
  readStorage,
  STORAGE_KEYS,
  type StorageMeta,
  writeStorage,
} from './storage';

export interface DemoAccountInfo {
  roleLabel: string;
  fullName: string;
  email: string;
  password: string;
  profileLabel?: string;
}

export const DEMO_ACCOUNTS: DemoAccountInfo[] = [
  {
    roleLabel: 'Gérant',
    fullName: 'Mohsen Ben Ali',
    email: 'gerant@calma.tn',
    password: 'Password123!',
  },
  {
    roleLabel: 'Agent de suivi',
    fullName: 'Ahmed Trabelsi',
    email: 'suivi@calma.tn',
    password: 'Password123!',
  },
  {
    roleLabel: 'Agent de paiement',
    fullName: 'Kalil Mansouri',
    email: 'paiement@calma.tn',
    password: 'Password123!',
  },
  {
    roleLabel: 'Client (Étudiant)',
    fullName: 'Amina Gharbi',
    email: 'amina@calma.tn',
    password: 'Password123!',
    profileLabel: 'Étudiant',
  },
  {
    roleLabel: 'Client (Élève du secondaire)',
    fullName: 'Youssef Jaziri',
    email: 'youssef@calma.tn',
    password: 'Password123!',
    profileLabel: 'Élève du secondaire',
  },
];

export const DEFAULT_SETTINGS: Settings = {
  openingStartMinutes: 480, // 08:00
  openingEndMinutes: 1200, // 20:00
  maxDurationMinutes: 240, // 4 h
  bufferMinutes: 30, // 30 min
  rates: {
    individuelle: { hourlyRate: 8, dailyRate: 50 },
    'multi-personnes': { hourlyRate: 18, dailyRate: 110 },
    reunion: { hourlyRate: 25, dailyRate: 150 },
    formation: { hourlyRate: 40, dailyRate: 240 },
  },
};

let seedingPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  const meta = readStorage<StorageMeta | null>(STORAGE_KEYS.meta, null);
  if (meta?.seeded) return;

  if (!seedingPromise) {
    seedingPromise = performSeed().finally(() => {
      seedingPromise = null;
    });
  }
  await seedingPromise;
}

export async function resetDemoData(): Promise<void> {
  clearAppStorage();
  await performSeed();
}

async function performSeed(): Promise<void> {
  const nowIso = new Date().toISOString();
  const today = toLocalDateString();
  const year = new Date().getFullYear();

  const users: User[] = await Promise.all([
    makeSeedUser('user-gerant', 'gerant@calma.tn', 'Mohsen Ben Ali', 'gerant', undefined, nowIso),
    makeSeedUser('user-suivi', 'suivi@calma.tn', 'Ahmed Trabelsi', 'agent_suivi', undefined, nowIso),
    makeSeedUser(
      'user-paiement',
      'paiement@calma.tn',
      'Kalil Mansouri',
      'agent_paiement',
      undefined,
      nowIso
    ),
    makeSeedUser(
      'user-client-1',
      'amina@calma.tn',
      'Amina Gharbi',
      'client',
      'etudiant',
      nowIso
    ),
    makeSeedUser(
      'user-client-2',
      'youssef@calma.tn',
      'Youssef Jaziri',
      'client',
      'eleve_secondaire',
      nowIso
    ),
    makeSeedUser(
      'user-client-3',
      'fedi.dev@calma.tn',
      'Fedi Hassine',
      'client',
      'developpeur',
      nowIso
    ),
    makeSeedUser(
      'user-client-4',
      'salma.startup@calma.tn',
      'Salma Karray',
      'client',
      'entrepreneur',
      nowIso
    ),
  ]);

  const rooms: Room[] = [
    {
      id: 'room-1',
      name: 'Cabine Jasmin',
      type: 'individuelle',
      capacity: 1,
      equipment: ['prise', 'ecran'],
      description: 'Box acoustique calme pour révisions ou travail individuel.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'room-2',
      name: 'Cabine Olivier',
      type: 'individuelle',
      capacity: 1,
      equipment: ['prise'],
      description: 'Poste individuel lumineux avec éclairage naturel.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'room-3',
      name: 'Salle Médina',
      type: 'multi-personnes',
      capacity: 4,
      equipment: ['tableau_blanc', 'prise', 'ecran'],
      description: 'Espace collaboratif compact pour petits groupes de travail.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'room-4',
      name: 'Salle Horizon',
      type: 'multi-personnes',
      capacity: 6,
      equipment: ['projecteur', 'tableau_blanc', 'prise'],
      description: 'Salle polyvalente équipée pour les travaux de groupe.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'room-5',
      name: 'Salle Carthage',
      type: 'reunion',
      capacity: 8,
      equipment: ['ecran', 'visioconference', 'tableau_blanc', 'prise'],
      description: 'Salle de réunion équipée pour appels vidéo et présentations.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'room-6',
      name: 'Salle Sidi Bou',
      type: 'reunion',
      capacity: 12,
      equipment: ['projecteur', 'visioconference', 'tableau_blanc', 'prise'],
      description: 'Grande salle de réunion adaptée aux comités et ateliers.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'room-7',
      name: 'Atelier Bizerte',
      type: 'formation',
      capacity: 16,
      equipment: ['projecteur', 'tableau_blanc', 'prise'],
      description: 'Salle de formation modulable en îlots ou en rangs.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'room-8',
      name: 'Amphithéâtre Calma',
      type: 'formation',
      capacity: 20,
      equipment: ['projecteur', 'ecran', 'visioconference', 'tableau_blanc', 'prise'],
      description: 'Grande salle de formation et séminaires équipée.',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const settings = DEFAULT_SETTINGS;

  interface SeedResSpec {
    id: string;
    roomIdx: number;
    userIdx: number;
    dayOffset: number;
    startMinutes: number;
    endMinutes: number;
    isFullDay: boolean;
    nature: ReservationNature;
    participants: number;
    paid?: PaymentMethod;
  }

  // Carefully scheduled to respect 30-min buffer & room types on every room/day
  const specs: SeedResSpec[] = [
    // Past days (-4 to -1)
    { id: 'res-seed-01', roomIdx: 0, userIdx: 3, dayOffset: -4, startMinutes: 540, endMinutes: 720, isFullDay: false, nature: 'revision_personnelle', participants: 1, paid: 'especes' },
    { id: 'res-seed-02', roomIdx: 4, userIdx: 6, dayOffset: -4, startMinutes: 600, endMinutes: 780, isFullDay: false, nature: 'reunion_travail', participants: 5, paid: 'carte' },
    { id: 'res-seed-03', roomIdx: 6, userIdx: 5, dayOffset: -3, startMinutes: 540, endMinutes: 780, isFullDay: false, nature: 'formation_groupe', participants: 12, paid: 'virement' },
    { id: 'res-seed-04', roomIdx: 1, userIdx: 4, dayOffset: -3, startMinutes: 840, endMinutes: 1020, isFullDay: false, nature: 'revision_personnelle', participants: 1, paid: 'especes' },
    { id: 'res-seed-05', roomIdx: 2, userIdx: 5, dayOffset: -2, startMinutes: 540, endMinutes: 720, isFullDay: false, nature: 'reunion_travail', participants: 4, paid: 'carte' },
    { id: 'res-seed-06', roomIdx: 5, userIdx: 6, dayOffset: -2, startMinutes: 840, endMinutes: 1080, isFullDay: false, nature: 'reunion_travail', participants: 9, paid: 'virement' },
    { id: 'res-seed-07', roomIdx: 7, userIdx: 6, dayOffset: -1, startMinutes: 480, endMinutes: 1200, isFullDay: true, nature: 'formation_groupe', participants: 18, paid: 'virement' },
    { id: 'res-seed-08', roomIdx: 3, userIdx: 3, dayOffset: -1, startMinutes: 600, endMinutes: 780, isFullDay: false, nature: 'reunion_travail', participants: 5, paid: 'especes' },

    // Today (dayOffset = 0) — 6 bookings sorted across the day
    { id: 'res-seed-09', roomIdx: 0, userIdx: 3, dayOffset: 0, startMinutes: 510, endMinutes: 690, isFullDay: false, nature: 'revision_personnelle', participants: 1, paid: 'carte' },
    { id: 'res-seed-10', roomIdx: 4, userIdx: 6, dayOffset: 0, startMinutes: 540, endMinutes: 720, isFullDay: false, nature: 'reunion_travail', participants: 6, paid: 'especes' },
    { id: 'res-seed-11', roomIdx: 1, userIdx: 4, dayOffset: 0, startMinutes: 600, endMinutes: 780, isFullDay: false, nature: 'tache_personnelle', participants: 1 },
    { id: 'res-seed-12', roomIdx: 6, userIdx: 5, dayOffset: 0, startMinutes: 660, endMinutes: 900, isFullDay: false, nature: 'formation_groupe', participants: 14 },
    { id: 'res-seed-13', roomIdx: 0, userIdx: 4, dayOffset: 0, startMinutes: 780, endMinutes: 960, isFullDay: false, nature: 'revision_personnelle', participants: 1 },
    { id: 'res-seed-14', roomIdx: 5, userIdx: 6, dayOffset: 0, startMinutes: 900, endMinutes: 1080, isFullDay: false, nature: 'reunion_travail', participants: 8 },

    // Tomorrow (+1)
    { id: 'res-seed-15', roomIdx: 0, userIdx: 3, dayOffset: 1, startMinutes: 540, endMinutes: 720, isFullDay: false, nature: 'tache_personnelle', participants: 1 },
    { id: 'res-seed-16', roomIdx: 2, userIdx: 5, dayOffset: 1, startMinutes: 600, endMinutes: 780, isFullDay: false, nature: 'reunion_travail', participants: 3 },
    { id: 'res-seed-17', roomIdx: 7, userIdx: 6, dayOffset: 1, startMinutes: 480, endMinutes: 1200, isFullDay: true, nature: 'formation_groupe', participants: 16 },
    { id: 'res-seed-18', roomIdx: 3, userIdx: 4, dayOffset: 1, startMinutes: 840, endMinutes: 1020, isFullDay: false, nature: 'reunion_travail', participants: 5 },

    // Future days (+2 to +5)
    { id: 'res-seed-19', roomIdx: 1, userIdx: 3, dayOffset: 2, startMinutes: 480, endMinutes: 1200, isFullDay: true, nature: 'revision_personnelle', participants: 1 },
    { id: 'res-seed-20', roomIdx: 4, userIdx: 5, dayOffset: 2, startMinutes: 600, endMinutes: 840, isFullDay: false, nature: 'reunion_travail', participants: 7 },
    { id: 'res-seed-21', roomIdx: 6, userIdx: 6, dayOffset: 3, startMinutes: 540, endMinutes: 780, isFullDay: false, nature: 'formation_groupe', participants: 11 },
    { id: 'res-seed-22', roomIdx: 3, userIdx: 5, dayOffset: 3, startMinutes: 900, endMinutes: 1080, isFullDay: false, nature: 'reunion_travail', participants: 4 },
    { id: 'res-seed-23', roomIdx: 0, userIdx: 4, dayOffset: 4, startMinutes: 600, endMinutes: 780, isFullDay: false, nature: 'revision_personnelle', participants: 1 },
    { id: 'res-seed-24', roomIdx: 5, userIdx: 6, dayOffset: 4, startMinutes: 840, endMinutes: 1020, isFullDay: false, nature: 'reunion_travail', participants: 10 },
    { id: 'res-seed-25', roomIdx: 7, userIdx: 5, dayOffset: 5, startMinutes: 540, endMinutes: 780, isFullDay: false, nature: 'formation_groupe', participants: 15 },
  ];

  const reservations: Reservation[] = [];
  const payments: Payment[] = [];
  let receiptSeq = 0;

  for (const spec of specs) {
    const room = rooms[spec.roomIdx];
    const client = users[spec.userIdx];
    const date = addDaysToDateString(today, spec.dayOffset);
    const priceBreakdown = calculateReservationPrice({
      startMinutes: spec.startMinutes,
      endMinutes: spec.endMinutes,
      isFullDay: spec.isFullDay,
      roomType: room.type,
      rates: settings.rates,
    });

    const reservation: Reservation = {
      id: spec.id,
      roomId: room.id,
      roomNameSnapshot: room.name,
      roomTypeSnapshot: room.type,
      userId: client.id,
      userNameSnapshot: client.fullName,
      date,
      startMinutes: spec.startMinutes,
      endMinutes: spec.endMinutes,
      isFullDay: spec.isFullDay,
      nature: spec.nature,
      participants: spec.participants,
      computedPrice: priceBreakdown.finalPrice,
      priceBreakdown,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    reservations.push(reservation);

    if (spec.paid) {
      receiptSeq += 1;
      const receiptNumber = `REC-${year}-${String(receiptSeq).padStart(4, '0')}`;
      payments.push({
        id: `pay-seed-${String(receiptSeq).padStart(2, '0')}`,
        reservationId: reservation.id,
        userId: client.id,
        userNameSnapshot: client.fullName,
        roomNameSnapshot: room.name,
        reservationDate: date,
        startMinutes: reservation.startMinutes,
        endMinutes: reservation.endMinutes,
        recordedByAgentId: 'user-paiement',
        amount: reservation.computedPrice,
        method: spec.paid,
        paidAt: nowIso,
        receiptNumber,
        priceBreakdown,
      });
    }
  }

  writeStorage(STORAGE_KEYS.users, users);
  writeStorage(STORAGE_KEYS.rooms, rooms);
  writeStorage(STORAGE_KEYS.settings, settings);
  writeStorage(STORAGE_KEYS.reservations, reservations);
  writeStorage(STORAGE_KEYS.payments, payments);
  writeStorage(STORAGE_KEYS.mailbox, []);
  writeStorage<StorageMeta>(STORAGE_KEYS.meta, {
    seeded: true,
    receiptSeqByYear: { [String(year)]: receiptSeq },
  });
}

async function makeSeedUser(
  id: string,
  email: string,
  fullName: string,
  role: User['role'],
  profile: User['profile'],
  nowIso: string
): Promise<User> {
  const salt = generateSalt();
  const passwordHash = await hashPassword('Password123!', salt);
  return {
    id,
    email,
    fullName,
    role,
    profile,
    salt,
    passwordHash,
    isActive: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
