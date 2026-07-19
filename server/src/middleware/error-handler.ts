// Gestionnaire d'erreurs central : normalise toutes les réponses d'erreur
// vers `{ error, code? }` et applique les bons statuts HTTP.

import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { HttpError } from '../lib/http-error.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // next est requis pour qu'Express reconnaisse un handler d'erreur.
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    const message = err.issues
      .map((issue) => {
        const path = issue.path.join('.');
        return path ? `${path}: ${issue.message}` : issue.message;
      })
      .join('; ');
    res.status(400).json({ error: message, code: 'VALIDATION' });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }

  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2025'
  ) {
    res.status(404).json({ error: 'Ressource introuvable.', code: 'NOT_FOUND' });
    return;
  }

  // eslint-disable-next-line no-console
  console.error('Erreur non gérée :', err);
  res.status(500).json({ error: 'Internal server error' });
}
