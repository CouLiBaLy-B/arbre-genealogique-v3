// Routes des événements familiaux, scopées à un arbre.

import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { notFound, unprocessable } from '../../lib/http-error.js';
import { prisma } from '../../lib/prisma.js';
import { toEvent } from '../../lib/mappers.js';
import { eventInputSchema } from '../../lib/schemas.js';

export const eventRouter = Router({ mergeParams: true });

eventRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const treeId = req.params.treeId as string;
    const input = eventInputSchema.parse(req.body);

    // L'événement doit référencer une personne du même arbre.
    const person = await prisma.person.findFirst({
      where: { id: input.personId, treeId },
    });
    if (!person) {
      throw unprocessable(
        'La personne référencée est introuvable dans cet arbre.',
        'PERSON_NOT_FOUND',
      );
    }

    const event = await prisma.familyEvent.create({
      data: {
        treeId,
        personId: input.personId,
        type: input.type,
        date: input.date ?? null,
        place: input.place ?? null,
        description: input.description,
      },
    });
    res.status(201).json(toEvent(event));
  }),
);

eventRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const event = await prisma.familyEvent.findFirst({
      where: {
        id: req.params.id as string,
        treeId: req.params.treeId as string,
      },
    });
    if (!event) {
      throw notFound('Événement introuvable.', 'EVENT_NOT_FOUND');
    }
    await prisma.familyEvent.delete({ where: { id: event.id } });
    res.status(204).send();
  }),
);
