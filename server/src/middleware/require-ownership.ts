// Vérifie que l'arbre visé (`:treeId`) appartient à l'utilisateur authentifié.
// À monter APRÈS `authenticate`. Lève un 404 si l'arbre n'est pas possédé.

import type { NextFunction, Request, Response } from 'express';
import { assertOwnedTree } from '../modules/tree/tree.service.js';

export function requireOwnership(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  assertOwnedTree(req.userId, req.params.treeId as string)
    .then(() => next())
    .catch(next);
}
