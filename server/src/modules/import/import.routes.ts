// Import d'un graphe (GEDCOM) dans un arbre : remap atomique des ids puis
// renvoi du graphe complet. Les relations restent connectées après import.

import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { prisma } from '../../lib/prisma.js';
import { insertGraph } from '../../lib/graph-insert.js';
import { importPayloadSchema } from '../../lib/schemas.js';
import { getGraph } from '../tree/tree.service.js';

export const importRouter = Router({ mergeParams: true });

importRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const treeId = req.params.treeId as string;
    const payload = importPayloadSchema.parse(req.body);

    await prisma.$transaction((tx) => insertGraph(tx, treeId, payload));

    res.json(await getGraph(treeId));
  }),
);
