// Routes des personnes, scopées à un arbre (montées sous
// /trees/:treeId/persons). L'appartenance de l'arbre est déjà vérifiée en amont.

import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import type { PhotoItem } from '@shared/types';
import { asyncHandler } from '../../lib/async-handler.js';
import { notFound } from '../../lib/http-error.js';
import { prisma } from '../../lib/prisma.js';
import { toPerson } from '../../lib/mappers.js';
import {
  personInputSchema,
  personPatchSchema,
  photoInputSchema,
} from '../../lib/schemas.js';

export const personRouter = Router({ mergeParams: true });

/** Récupère une personne appartenant à l'arbre, ou lève un 404. */
async function ownedPerson(treeId: string, personId: string) {
  const person = await prisma.person.findFirst({
    where: { id: personId, treeId },
  });
  if (!person) {
    throw notFound('Personne introuvable.', 'PERSON_NOT_FOUND');
  }
  return person;
}

personRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const input = personInputSchema.parse(req.body);
    const person = await prisma.person.create({
      data: {
        treeId: req.params.treeId as string,
        firstName: input.firstName,
        lastName: input.lastName,
        gender: input.gender,
        birthDate: input.birthDate ?? null,
        deathDate: input.deathDate ?? null,
        birthPlace: input.birthPlace ?? null,
        deathPlace: input.deathPlace ?? null,
        biography: input.biography ?? null,
        profession: input.profession ?? null,
        isPrivate: input.isPrivate,
        photos: (input.photos ?? []) as Prisma.InputJsonValue,
      },
    });
    res.status(201).json(toPerson(person));
  }),
);

personRouter.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const treeId = req.params.treeId as string;
    await ownedPerson(treeId, req.params.id as string);
    const input = personPatchSchema.parse(req.body);
    const data: Prisma.PersonUpdateInput = {};
    if (input.firstName !== undefined) data.firstName = input.firstName;
    if (input.lastName !== undefined) data.lastName = input.lastName;
    if (input.gender !== undefined) data.gender = input.gender;
    if (input.birthDate !== undefined) data.birthDate = input.birthDate || null;
    if (input.deathDate !== undefined) data.deathDate = input.deathDate || null;
    if (input.birthPlace !== undefined)
      data.birthPlace = input.birthPlace || null;
    if (input.deathPlace !== undefined)
      data.deathPlace = input.deathPlace || null;
    if (input.biography !== undefined) data.biography = input.biography || null;
    if (input.profession !== undefined)
      data.profession = input.profession || null;
    if (input.isPrivate !== undefined) data.isPrivate = input.isPrivate;
    if (input.photos !== undefined)
      data.photos = input.photos as Prisma.InputJsonValue;

    const person = await prisma.person.update({
      where: { id: req.params.id as string },
      data,
    });
    res.json(toPerson(person));
  }),
);

personRouter.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await ownedPerson(req.params.treeId as string, req.params.id as string);
    // Les relations et événements liés sont supprimés en cascade (Prisma).
    await prisma.person.delete({ where: { id: req.params.id as string } });
    res.status(204).send();
  }),
);

personRouter.post(
  '/:id/photos',
  asyncHandler(async (req, res) => {
    const person = await ownedPerson(
      req.params.treeId as string,
      req.params.id as string,
    );
    const input = photoInputSchema.parse(req.body);
    const photo: PhotoItem = {
      id: `ph-${randomUUID()}`,
      url: input.url,
      altText: input.altText,
      createdAt: new Date().toISOString(),
    };
    const photos = [...(person.photos as unknown as PhotoItem[]), photo];
    const updated = await prisma.person.update({
      where: { id: person.id },
      data: { photos: photos as unknown as Prisma.InputJsonValue },
    });
    res.status(201).json(toPerson(updated));
  }),
);

personRouter.delete(
  '/:id/photos/:photoId',
  asyncHandler(async (req, res) => {
    const person = await ownedPerson(
      req.params.treeId as string,
      req.params.id as string,
    );
    const photos = (person.photos as unknown as PhotoItem[]).filter(
      (p) => p.id !== req.params.photoId,
    );
    const updated = await prisma.person.update({
      where: { id: person.id },
      data: { photos: photos as unknown as Prisma.InputJsonValue },
    });
    res.json(toPerson(updated));
  }),
);
