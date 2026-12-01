import type {
  ClientProfile,
  PaymentMethod,
  ReservationNature,
  RoomType,
  UserRole,
} from '../types/domain';

export const ROLE_LABELS: Record<UserRole, string> = {
  client: 'Client',
  gerant: 'Gérant',
  agent_suivi: 'Agent de suivi',
  agent_paiement: 'Agent de paiement',
};

export const CLIENT_PROFILE_LABELS: Record<ClientProfile, string> = {
  etudiant: 'Étudiant',
  eleve_secondaire: 'Élève du secondaire',
  developpeur: 'Développeur',
  entrepreneur: 'Entrepreneur',
};

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  individuelle: 'Individuelle',
  'multi-personnes': 'Multi-personnes',
  reunion: 'Réunion',
  formation: 'Formation',
};

export const NATURE_LABELS: Record<ReservationNature, string> = {
  revision_personnelle: 'Révision personnelle',
  tache_personnelle: 'Tâche personnelle',
  reunion_travail: 'Réunion de travail',
  formation_groupe: 'Formation de groupe',
};

export const EQUIPMENT_LABELS: Record<string, string> = {
  projecteur: 'Projecteur',
  tableau_blanc: 'Tableau blanc',
  prise: 'Prises électriques',
  ecran: 'Écran',
  visioconference: 'Visioconférence',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  especes: 'Espèces',
  carte: 'Carte bancaire',
  virement: 'Virement',
};

export function formatEquipmentLabel(key: string): string {
  return EQUIPMENT_LABELS[key] ?? key;
}

export function formatMinutesToTime(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function parseTimeToMinutes(hhmm: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return Number.NaN;
  const hrs = Number(match[1]);
  const mins = Number(match[2]);
  if (hrs < 0 || hrs > 23 || mins < 0 || mins > 59) return Number.NaN;
  return hrs * 60 + mins;
}

export function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} h`;
  return `${hrs} h ${String(mins).padStart(2, '0')}`;
}

export function formatCurrency(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')} DT`;
}

export function toLocalDateString(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentLocalMinutes(date: Date = new Date()): number {
  return date.getHours() * 60 + date.getMinutes();
}

export function addDaysToDateString(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + offsetDays);
  return toLocalDateString(dt);
}

export function formatDateFr(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTimeFr(iso: string): string {
  const dt = new Date(iso);
  return dt.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateTimeGridOptions(
  startMinutes: number,
  endMinutes: number,
  stepMinutes = 30
): number[] {
  const options: number[] = [];
  for (let m = startMinutes; m <= endMinutes; m += stepMinutes) {
    options.push(m);
  }
  return options;
}
