// Middleware d'authentification : vérifie le JWT porté par l'en-tête
// `Authorization: Bearer <token>` et renseigne `req.userId`.

import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { unauthorized } from '../lib/http-error.js';

interface TokenPayload {
  sub: string;
}

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return next(unauthorized('Token manquant.'));
  }

  const token = header.slice('Bearer '.length).trim();
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    if (!payload.sub) {
      return next(unauthorized('Token invalide.'));
    }
    req.userId = payload.sub;
    next();
  } catch {
    next(unauthorized('Token invalide.'));
  }
}
