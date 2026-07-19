// Conversion des lignes Prisma vers les formes partagées (@shared/types).
// null → undefined pour les optionnels, parsing du JSON `photos`, cast des enums.

import type {
  Person as PrismaPerson,
  Relation as PrismaRelation,
  FamilyEvent as PrismaEvent,
  Tree as PrismaTree,
  User as PrismaUser,
} from '@prisma/client';
import type {
  AuthUser,
  FamilyEvent,
  Gender,
  ParentRelationType,
  Person,
  PhotoItem,
  Relation,
  RelationType,
  Tree,
  UnionStatus,
  EventType,
} from '@shared/types';

const undef = <T>(value: T | null): T | undefined =>
  value === null ? undefined : value;

export const toPerson = (row: PrismaPerson): Person => ({
  id: row.id,
  firstName: row.firstName,
  lastName: row.lastName,
  birthDate: undef(row.birthDate),
  deathDate: undef(row.deathDate),
  birthPlace: undef(row.birthPlace),
  deathPlace: undef(row.deathPlace),
  gender: row.gender as Gender,
  biography: undef(row.biography),
  profession: undef(row.profession),
  photos: (row.photos as unknown as PhotoItem[]) ?? [],
  isPrivate: row.isPrivate,
});

export const toRelation = (row: PrismaRelation): Relation => ({
  id: row.id,
  type: row.type as RelationType,
  from: row.from,
  to: row.to,
  parentRelationType: undef(row.parentRelationType) as
    | ParentRelationType
    | undefined,
  marriageDate: undef(row.marriageDate),
  divorceDate: undef(row.divorceDate),
  unionStatus: undef(row.unionStatus) as UnionStatus | undefined,
});

export const toEvent = (row: PrismaEvent): FamilyEvent => ({
  id: row.id,
  personId: row.personId,
  type: row.type as EventType,
  date: undef(row.date),
  place: undef(row.place),
  description: row.description,
});

export const toTree = (row: PrismaTree): Tree => ({
  id: row.id,
  name: row.name,
  description: undef(row.description),
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

export const toAuthUser = (row: PrismaUser): AuthUser => ({
  id: row.id,
  email: row.email,
  displayName: row.displayName,
  createdAt: row.createdAt.toISOString(),
});
