import { ApiError } from '../types/domain';

export const STORAGE_KEYS = {
  users: 'calma_ws_v1_users',
  rooms: 'calma_ws_v1_rooms',
  reservations: 'calma_ws_v1_reservations',
  payments: 'calma_ws_v1_payments',
  settings: 'calma_ws_v1_settings',
  session: 'calma_ws_v1_session',
  mailbox: 'calma_ws_v1_mailbox',
  meta: 'calma_ws_v1_meta',
} as const;

export interface StorageMeta {
  seeded: boolean;
  receiptSeqByYear: Record<string, number>;
}

export async function simulateLatency(): Promise<void> {
  const ms = 150 + Math.floor(Math.random() * 251); // 150–400 ms
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    throw new ApiError(
      'VALIDATION_ERROR',
      'Impossible de sauvegarder les données dans le navigateur (stockage indisponible).'
    );
  }
}

export function removeStorage(key: string): void {
  window.localStorage.removeItem(key);
}

export function clearAppStorage(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    window.localStorage.removeItem(key);
  });
}

export function subscribeStorageChanges(callback: (key: string | null) => void): () => void {
  const handler = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith('calma_ws_v1_')) {
      callback(event.key);
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

export function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}
