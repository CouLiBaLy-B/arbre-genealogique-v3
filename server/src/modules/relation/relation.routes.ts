// Routes des relations, scopées à un arbre. La création applique les règles
// métier partagées (validateRelation) côté serveur : source de vérité.

import { Router } from 'express';
import { validateRelation } from '@shared/validation';
import { asyncHandler } from '../../lib/async-handler.js';
import { notFound, unprocessable } from '../../lib/http-error.js';
import { prisma } from '../../lib/prisma.js';
import { toRelation } from '../../lib/mappers.js';
import { relationInputSchema } from '../../lib/schemas.js';
import { getGraph } from '../tree/tree.service.js';

export const relationRouter = Router({ mergeParams: true });

relationRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const treeId = req.params.treeId as string;
    const input = relationInputSchema.parse(req.body);

    const graph = await getGraph(treeId);
    const result = validateRelation(input, {
      persons: graph.persons,
      relations: graph.relations,
    });
    if (!result.valid) {
      throw unprocessable(
        result.error ?? 'Relation invalide.',
        'RELATION_INVALID',
      );
    }

    const relation = await prisma.relation.create({
      data: {
        treeId,
        type: input.type,
        from: input.from,
        to: input.to,
        parentRelationType: input.parentRelationType ?? null,
        marriageDate: input.marriageDate ?? null,
        divorceDate: input.divorceDate ?? null,
        unionStatus: input.unionStatus ?? null,
      },
    });
    res.status(201).json(toRelation(relation));
  }),
);

relationRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const relation = await prisma.relation.findFirst({
      where: {
        id: req.params.id as string,
        treeId: req.params.treeId as string,
      },
    });
    if (!relation) {
      throw notFound('Relation introuvable.', 'RELATION_NOT_FOUND');
    }
    await prisma.relation.delete({ where: { id: relation.id } });
    res.status(204).send();
  }),
);
