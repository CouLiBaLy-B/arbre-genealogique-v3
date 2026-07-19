// Augmentation du type Request d'Express : identifiant de l'utilisateur
// authentifié, injecté par le middleware `authenticate`.

import 'express';

declare global {
  namespace Express {
    interface Request {
      userId: string;
    }
  }
}

export {};
