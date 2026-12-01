import {
  ApiError,
  type ClientProfile,
  type PublicUser,
  type User,
} from '../types/domain';
import { getAuthenticatedUserSync, toPublicUser } from './authService';
import { generateSalt, hashPassword } from './crypto';
import { ensureSeeded } from './seed';
import {
  createId,
  readStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage';

export const usersService = {
  async updateOwnProfile(input: {
    fullName: string;
    email: string;
    profile?: ClientProfile;
  }): Promise<PublicUser> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();

    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    if (fullName.length < 2) {
      throw new ApiError('VALIDATION_ERROR', 'Le nom complet doit contenir au moins 2 caractères.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError('VALIDATION_ERROR', 'Adresse e-mail invalide.');
    }

    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    if (users.some((u) => u.id !== actor.id && u.email.toLowerCase() === email)) {
      throw new ApiError('CONFLICT', 'Cette adresse e-mail est déjà utilisée.');
    }

    const updated: User = {
      ...actor,
      fullName,
      email,
      profile: actor.role === 'client' ? (input.profile ?? actor.profile) : actor.profile,
      updatedAt: new Date().toISOString(),
    };

    writeStorage(
      STORAGE_KEYS.users,
      users.map((u) => (u.id === actor.id ? updated : u))
    );
    return toPublicUser(updated);
  },

  async listClients(): Promise<PublicUser[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Accès réservé au Gérant.');
    }
    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    return users.filter((u) => u.role === 'client').map(toPublicUser);
  },

  async listAllUsers(): Promise<PublicUser[]> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Accès réservé au Gérant.');
    }
    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    return users.map(toPublicUser);
  },

  async createStaffAccount(input: {
    fullName: string;
    email: string;
    password: string;
    role: 'agent_suivi' | 'agent_paiement';
  }): Promise<PublicUser> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Seul le Gérant peut créer un compte agent.');
    }

    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    if (fullName.length < 2) {
      throw new ApiError('VALIDATION_ERROR', 'Le nom complet doit contenir au moins 2 caractères.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError('VALIDATION_ERROR', 'Adresse e-mail invalide.');
    }
    if (input.password.length < 6) {
      throw new ApiError(
        'VALIDATION_ERROR',
        'Le mot de passe doit contenir au moins 6 caractères.'
      );
    }

    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new ApiError('CONFLICT', 'Un compte existe déjà avec cette adresse e-mail.');
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(input.password, salt);
    const nowIso = new Date().toISOString();

    const newUser: User = {
      id: createId('user'),
      email,
      fullName,
      role: input.role,
      salt,
      passwordHash,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeStorage(STORAGE_KEYS.users, [...users, newUser]);
    return toPublicUser(newUser);
  },

  async toggleUserActive(userId: string, isActive: boolean): Promise<PublicUser> {
    await ensureSeeded();
    await simulateLatency();
    const actor = getAuthenticatedUserSync();
    if (actor.role !== 'gerant') {
      throw new ApiError('FORBIDDEN', 'Seul le Gérant peut activer ou désactiver un compte.');
    }

    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    const target = users.find((u) => u.id === userId);
    if (!target) {
      throw new ApiError('NOT_FOUND', 'Utilisateur introuvable.');
    }
    if (target.role === 'gerant') {
      throw new ApiError('FORBIDDEN', 'Le compte Gérant ne peut pas être désactivé.');
    }

    const updated: User = {
      ...target,
      isActive,
      updatedAt: new Date().toISOString(),
    };
    writeStorage(
      STORAGE_KEYS.users,
      users.map((u) => (u.id === userId ? updated : u))
    );
    return toPublicUser(updated);
  },
};
