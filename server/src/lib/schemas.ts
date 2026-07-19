// Schémas de validation zod pour les corps de requête.

import { z } from 'zod';

export const genderSchema = z.enum(['MALE', 'FEMALE', 'UNKNOWN']);
export const relationTypeSchema = z.enum(['PARENT_CHILD', 'SPOUSE']);
export const parentRelationTypeSchema = z.enum([
  'BIOLOGICAL',
  'ADOPTIVE',
  'STEP',
  'UNKNOWN',
]);
export const unionStatusSchema = z.enum([
  'MARRIED',
  'PARTNERSHIP',
  'DIVORCED',
  'SEPARATED',
  'UNKNOWN',
]);
export const eventTypeSchema = z.enum([
  'BIRTH',
  'DEATH',
  'MARRIAGE',
  'DIVORCE',
  'ADOPTION',
  'OTHER',
]);

export const photoItemSchema = z.object({
  id: z.string(),
  url: z.string().min(1),
  altText: z.string().optional(),
  createdAt: z.string(),
});

export const personInputSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  gender: genderSchema.default('UNKNOWN'),
  birthDate: z.string().optional(),
  deathDate: z.string().optional(),
  birthPlace: z.string().optional(),
  deathPlace: z.string().optional(),
  biography: z.string().optional(),
  profession: z.string().optional(),
  isPrivate: z.boolean().default(false),
  photos: z.array(photoItemSchema).optional(),
});

export const personPatchSchema = personInputSchema.partial();

export const relationInputSchema = z.object({
  type: relationTypeSchema,
  from: z.string().min(1),
  to: z.string().min(1),
  parentRelationType: parentRelationTypeSchema.optional(),
  marriageDate: z.string().optional(),
  divorceDate: z.string().optional(),
  unionStatus: unionStatusSchema.optional(),
});

export const eventInputSchema = z.object({
  personId: z.string().min(1),
  type: eventTypeSchema,
  date: z.string().optional(),
  place: z.string().optional(),
  description: z.string().min(1),
});

export const photoInputSchema = z.object({
  url: z.string().min(1),
  altText: z.string().optional(),
});

export const treeInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().optional(),
});

export const treePatchSchema = treeInputSchema.partial();

// Import : les entités portent un id temporaire (remappé côté serveur).
const importPersonSchema = personInputSchema.extend({
  id: z.string().min(1),
  photos: z.array(photoItemSchema).default([]),
});
const importRelationSchema = relationInputSchema.extend({
  id: z.string().min(1),
});
const importEventSchema = eventInputSchema.extend({ id: z.string().min(1) });

export const importPayloadSchema = z.object({
  persons: z.array(importPersonSchema),
  relations: z.array(importRelationSchema),
  events: z.array(importEventSchema).optional(),
});
