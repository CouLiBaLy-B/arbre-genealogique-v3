// Insertion d'un graphe généalogique dans un arbre, avec remap atomique des
// ids : chaque personne reçoit un nouvel id serveur et les relations/événements
// sont réécrits en conséquence. Réutilisé par l'amorçage d'un nouvel arbre
// (inscription) et par l'import GEDCOM — ce qui corrige le bug des relations
// orphelines (les arêtes restent connectées après import).

import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { ImportPayload } from '@shared/types';

export async function insertGraph(
  tx: Prisma.TransactionClient,
  treeId: string,
  payload: ImportPayload,
): Promise<void> {
  const idMap = new Map<string, string>();
  for (const person of payload.persons) {
    idMap.set(person.id, randomUUID());
  }

  if (payload.persons.length > 0) {
    await tx.person.createMany({
      data: payload.persons.map((p) => ({
        id: idMap.get(p.id) as string,
        treeId,
        firstName: p.firstName,
        lastName: p.lastName,
        birthDate: p.birthDate ?? null,
        deathDate: p.deathDate ?? null,
        birthPlace: p.birthPlace ?? null,
        deathPlace: p.deathPlace ?? null,
        gender: p.gender,
        biography: p.biography ?? null,
        profession: p.profession ?? null,
        isPrivate: p.isPrivate,
        photos: (p.photos ?? []) as unknown as Prisma.InputJsonValue,
      })),
    });
  }

  // On ne garde que les relations dont les deux extrémités ont été importées.
  const relations = payload.relations
    .filter((r) => idMap.has(r.from) && idMap.has(r.to))
    .map((r) => ({
      id: randomUUID(),
      treeId,
      type: r.type,
      from: idMap.get(r.from) as string,
      to: idMap.get(r.to) as string,
      parentRelationType: r.parentRelationType ?? null,
      marriageDate: r.marriageDate ?? null,
      divorceDate: r.divorceDate ?? null,
      unionStatus: r.unionStatus ?? null,
    }));
  if (relations.length > 0) {
    await tx.relation.createMany({ data: relations });
  }

  const events = (payload.events ?? [])
    .filter((e) => idMap.has(e.personId))
    .map((e) => ({
      id: randomUUID(),
      treeId,
      personId: idMap.get(e.personId) as string,
      type: e.type,
      date: e.date ?? null,
      place: e.place ?? null,
      description: e.description,
    }));
  if (events.length > 0) {
    await tx.familyEvent.createMany({ data: events });
  }
}
