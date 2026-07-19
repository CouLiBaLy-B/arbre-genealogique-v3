// Chargement et validation des variables d'environnement.
// Échoue immédiatement (fail fast) avec un message clair si la config est invalide.

import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL est requis.'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET doit contenir au moins 16 caractères.'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const message = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  // eslint-disable-next-line no-console
  console.error(`Configuration d'environnement invalide :\n${message}`);
  process.exit(1);
}

/** Configuration typée et figée de l'application. */
export const env = Object.freeze(parsed.data);

export type Env = typeof env;
