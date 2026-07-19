// Routes des arbres (authentifiées). Monte aussi les sous-routeurs scopés à un
// arbre (personnes, relations, événements, import), tous protégés par le
// contrôle de propriété.

import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { requireOwnership } from '../../middleware/require-ownership.js';
import { treeInputSchema, treePatchSchema } from '../../lib/schemas.js';
import { personRouter } from '../person/person.routes.js';
import { relationRouter } from '../relation/relation.routes.js';
import { eventRouter } from '../event/event.routes.js';
import { importRouter } from '../import/import.routes.js';
import {
  createTree,
  deleteTree,
  getGraph,
  listTrees,
  updateTree,
} from './tree.service.js';

export const treeRouter = Router({ mergeParams: true });

treeRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    res.json(await listTrees(req.userId));
  }),
);

treeRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = treeInputSchema.parse(req.body);
    res.status(201).json(await createTree(req.userId, input));
  }),
);

treeRouter.get(
  '/:treeId',
  requireOwnership,
  asyncHandler(async (req, res) => {
    const trees = await listTrees(req.userId);
    res.json(trees.find((t) => t.id === req.params.treeId));
  }),
);

treeRouter.patch(
  '/:treeId',
  requireOwnership,
  asyncHandler(async (req, res) => {
    const input = treePatchSchema.parse(req.body);
    res.json(await updateTree(req.params.treeId as string, input));
  }),
);

treeRouter.delete(
  '/:treeId',
  requireOwnership,
  asyncHandler(async (req, res) => {
    await deleteTree(req.params.treeId as string);
    res.status(204).send();
  }),
);

treeRouter.get(
  '/:treeId/graph',
  requireOwnership,
  asyncHandler(async (req, res) => {
    res.json(await getGraph(req.params.treeId as string));
  }),
);

treeRouter.use('/:treeId/persons', requireOwnership, personRouter);
treeRouter.use('/:treeId/relations', requireOwnership, relationRouter);
treeRouter.use('/:treeId/events', requireOwnership, eventRouter);
treeRouter.use('/:treeId/import', requireOwnership, importRouter);
