import {
  ApiError,
  type ClientProfile,
  type PublicUser,
  type Session,
  type SimulatedEmail,
  type User,
} from '../types/domain';
import {
  generateSalt,
  generateToken,
  hashPassword,
  verifyPassword,
} from './crypto';
import { ensureSeeded } from './seed';
import {
  createId,
  readStorage,
  removeStorage,
  simulateLatency,
  STORAGE_KEYS,
  writeStorage,
} from './storage';

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function toPublicUser(user: User): PublicUser {
  const { salt: _s, passwordHash: _p, ...rest } = user;
  return rest;
}

export function getAuthenticatedUserSync(): User {
  const session = readStorage<Session | null>(STORAGE_KEYS.session, null);
  if (!session || session.expiresAt <= Date.now()) {
    removeStorage(STORAGE_KEYS.session);
    throw new ApiError('UNAUTHORIZED', 'Session expirée ou non authentifiée.');
  }
  const users = readStorage<User[]>(STORAGE_KEYS.users, []);
  const user = users.find((u) => u.id === session.userId);
  if (!user) {
    removeStorage(STORAGE_KEYS.session);
    throw new ApiError('UNAUTHORIZED', 'Utilisateur introuvable.');
  }
  if (!user.isActive) {
    removeStorage(STORAGE_KEYS.session);
    throw new ApiError('ACCOUNT_DISABLED', 'Compte désactivé.');
  }
  return user;
}

export const authService = {
  async getCurrentSession(): Promise<PublicUser | null> {
    await ensureSeeded();
    await simulateLatency();
    const session = readStorage<Session | null>(STORAGE_KEYS.session, null);
    if (!session || session.expiresAt <= Date.now()) {
      removeStorage(STORAGE_KEYS.session);
      return null;
    }
    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    const user = users.find((u) => u.id === session.userId);
    if (!user || !user.isActive) {
      removeStorage(STORAGE_KEYS.session);
      return null;
    }
    return toPublicUser(user);
  },

  async signup(input: {
    fullName: string;
    email: string;
    password: string;
    profile: ClientProfile;
  }): Promise<PublicUser> {
    await ensureSeeded();
    await simulateLatency();

    const fullName = input.fullName.trim();
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (fullName.length < 2) {
      throw new ApiError('VALIDATION_ERROR', 'Le nom complet doit contenir au moins 2 caractères.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError('VALIDATION_ERROR', 'Adresse e-mail invalide.');
    }
    if (password.length < 6) {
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
    const passwordHash = await hashPassword(password, salt);
    const nowIso = new Date().toISOString();
    const newUser: User = {
      id: createId('user'),
      email,
      fullName,
      role: 'client',
      profile: input.profile,
      salt,
      passwordHash,
      isActive: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeStorage(STORAGE_KEYS.users, [...users, newUser]);

    const session: Session = {
      token: generateToken(),
      userId: newUser.id,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    writeStorage(STORAGE_KEYS.session, session);

    return toPublicUser(newUser);
  },

  async login(emailInput: string, password: string): Promise<PublicUser> {
    await ensureSeeded();
    await simulateLatency();

    const email = emailInput.trim().toLowerCase();
    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    const user = users.find((u) => u.email.toLowerCase() === email);

    if (!user) {
      throw new ApiError('UNAUTHORIZED', 'Identifiants invalides.');
    }

    if (!user.isActive) {
      throw new ApiError('ACCOUNT_DISABLED', 'Compte désactivé.');
    }

    const valid = await verifyPassword(password, user.salt, user.passwordHash);
    if (!valid) {
      throw new ApiError('UNAUTHORIZED', 'Identifiants invalides.');
    }

    const session: Session = {
      token: generateToken(),
      userId: user.id,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    writeStorage(STORAGE_KEYS.session, session);

    return toPublicUser(user);
  },

  async logout(): Promise<void> {
    await simulateLatency();
    removeStorage(STORAGE_KEYS.session);
  },

  async requestPasswordReset(emailInput: string): Promise<SimulatedEmail | null> {
    await ensureSeeded();
    await simulateLatency();

    const email = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError('VALIDATION_ERROR', 'Veuillez saisir une adresse e-mail valide.');
    }

    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    const user = users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return null;
    }

    const mailbox = readStorage<SimulatedEmail[]>(STORAGE_KEYS.mailbox, []);
    const mail: SimulatedEmail = {
      id: createId('mail'),
      toEmail: user.email,
      subject: 'Réinitialisation de votre mot de passe Calma WorkSpace',
      resetToken: generateToken(16),
      createdAt: new Date().toISOString(),
      used: false,
    };
    writeStorage(STORAGE_KEYS.mailbox, [mail, ...mailbox]);
    return mail;
  },

  async getSimulatedMailbox(): Promise<SimulatedEmail[]> {
    await ensureSeeded();
    await simulateLatency();
    return readStorage<SimulatedEmail[]>(STORAGE_KEYS.mailbox, []);
  },

  async confirmPasswordReset(resetToken: string, newPassword: string): Promise<void> {
    await ensureSeeded();
    await simulateLatency();

    if (newPassword.length < 6) {
      throw new ApiError(
        'VALIDATION_ERROR',
        'Le nouveau mot de passe doit contenir au moins 6 caractères.'
      );
    }

    const mailbox = readStorage<SimulatedEmail[]>(STORAGE_KEYS.mailbox, []);
    const mail = mailbox.find((m) => m.resetToken === resetToken && !m.used);
    if (!mail) {
      throw new ApiError(
        'VALIDATION_ERROR',
        'Lien de réinitialisation invalide ou déjà utilisé.'
      );
    }

    const users = readStorage<User[]>(STORAGE_KEYS.users, []);
    const userIdx = users.findIndex(
      (u) => u.email.toLowerCase() === mail.toEmail.toLowerCase()
    );
    if (userIdx === -1) {
      throw new ApiError('NOT_FOUND', 'Compte introuvable.');
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(newPassword, salt);
    users[userIdx] = {
      ...users[userIdx],
      salt,
      passwordHash,
      updatedAt: new Date().toISOString(),
    };

    const updatedMailbox = mailbox.map((m) =>
      m.id === mail.id ? { ...m, used: true } : m
    );

    writeStorage(STORAGE_KEYS.users, users);
    writeStorage(STORAGE_KEYS.mailbox, updatedMailbox);
  },
};
