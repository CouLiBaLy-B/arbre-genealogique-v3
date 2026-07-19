// Logique d'authentification : inscription (avec amorçage d'un premier arbre
// de démonstration), connexion, émission de JWT.

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import type { AuthResponse, AuthUser } from '@shared/types';
import { demoGraph } from '@shared/demoData';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import { conflict, unauthorized } from '../../lib/http-error.js';
import { insertGraph } from '../../lib/graph-insert.js';
import { toAuthUser } from '../../lib/mappers.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';

const BCRYPT_ROUNDS = 10;

function signToken(userId: string): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId }, env.JWT_SECRET, options);
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw conflict('Cet e-mail est déjà utilisé.', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        displayName: input.displayName,
      },
    });
    const tree = await tx.tree.create({
      data: {
        name: 'Ma famille',
        description: 'Arbre de démonstration',
        ownerId: created.id,
      },
    });
    await insertGraph(tx, tree.id, demoGraph);
    return created;
  });

  return { token: signToken(user.id), user: toAuthUser(user) };
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    throw unauthorized('Identifiants invalides.', 'INVALID_CREDENTIALS');
  }
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) {
    throw unauthorized('Identifiants invalides.', 'INVALID_CREDENTIALS');
  }
  return { token: signToken(user.id), user: toAuthUser(user) };
}

export async function getUser(userId: string): Promise<AuthUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw unauthorized('Session invalide.', 'INVALID_SESSION');
  }
  return toAuthUser(user);
}
