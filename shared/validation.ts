// ─────────────────────────────────────────────────────────────
// Règles métier de validation, partagées entre le frontend (retour
// immédiat à l'utilisateur) et le backend (validation faisant autorité).
// Les traversées de graphe sont importées de `genealogy` — pas de copie.
// ─────────────────────────────────────────────────────────────

import type { Person, Relation, RelationInput } from './types';
import { getAncestorIds, getParents, getSpouses, year } from './genealogy';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

/** Âge maximal plausible pour un être humain (record documenté : 122 ans). */
export const MAX_HUMAN_LIFESPAN = 122;
/** Écart d'âge minimal plausible entre un parent et son enfant. */
export const MIN_PARENT_CHILD_GAP = 12;

const displayName = (persons: Person[], id: string): string => {
  const p = persons.find((x) => x.id === id);
  return p ? `${p.firstName} ${p.lastName}` : id;
};

/** Deux personnes partagent-elles un lien de sang (ascendance commune) ? */
function areBloodRelated(a: string, b: string, relations: Relation[]): boolean {
  if (a === b) return true;
  const aAnc = getAncestorIds(relations, a);
  const bAnc = getAncestorIds(relations, b);
  if (aAnc.has(b) || bAnc.has(a)) return true;
  for (const anc of aAnc) {
    if (bAnc.has(anc)) return true;
  }
  const aParents = new Set(getParents(relations, a));
  return getParents(relations, b).some((p) => aParents.has(p));
}

/**
 * Valide une relation candidate au regard des 13 règles métier :
 * personnes existantes, pas d'auto-relation, pas de doublon, pas de cycle,
 * au plus 2 parents, cohérence des âges/dates, pas de consanguinité, etc.
 */
export function validateRelation(
  candidate: RelationInput,
  ctx: { persons: Person[]; relations: Relation[] },
): ValidationResult {
  const { persons, relations } = ctx;
  const { type, from, to } = candidate;

  const fromPerson = persons.find((p) => p.id === from);
  const toPerson = persons.find((p) => p.id === to);
  if (!fromPerson || !toPerson) {
    return { valid: false, error: 'Personne introuvable.' };
  }
  if (from === to) {
    return { valid: false, error: "Pas d'auto-relation." };
  }

  const duplicate = relations.find(
    (r) =>
      r.type === type &&
      ((r.from === from && r.to === to) ||
        (type === 'SPOUSE' && r.from === to && r.to === from)),
  );
  if (duplicate) {
    return { valid: false, error: 'Relation déjà existante.' };
  }

  if (type === 'PARENT_CHILD') {
    if (getAncestorIds(relations, from).has(to)) {
      return {
        valid: false,
        error: `Cycle : ${toPerson.firstName} est ancêtre de ${fromPerson.firstName}.`,
      };
    }
    if (
      relations.find(
        (r) => r.type === 'PARENT_CHILD' && r.from === to && r.to === from,
      )
    ) {
      return {
        valid: false,
        error: `${toPerson.firstName} est déjà parent de ${fromPerson.firstName}.`,
      };
    }
    const existingParents = getParents(relations, to);
    if (existingParents.length >= 2 && !existingParents.includes(from)) {
      const names = existingParents
        .map((id) => displayName(persons, id))
        .join(', ');
      return {
        valid: false,
        error: `${toPerson.firstName} a déjà deux parents (${names}).`,
      };
    }
    if (getSpouses(relations, to).includes(from)) {
      return {
        valid: false,
        error: 'Un parent ne peut pas être conjoint de son enfant.',
      };
    }
    const parentBirth = year(fromPerson.birthDate);
    const childBirth = year(toPerson.birthDate);
    if (parentBirth !== null && childBirth !== null) {
      if (parentBirth >= childBirth) {
        return {
          valid: false,
          error: "Le parent doit être né avant l'enfant.",
        };
      }
      if (childBirth - parentBirth < MIN_PARENT_CHILD_GAP) {
        return {
          valid: false,
          error: `Écart d'âge trop faible (${childBirth - parentBirth} ans).`,
        };
      }
    }
    const parentDeath = year(fromPerson.deathDate);
    if (
      parentDeath !== null &&
      childBirth !== null &&
      parentDeath < childBirth - 1
    ) {
      return { valid: false, error: 'Parent décédé avant la naissance.' };
    }
  }

  if (type === 'SPOUSE') {
    const openUnions = relations.filter(
      (r) =>
        r.type === 'SPOUSE' &&
        (r.from === from || r.to === from || r.from === to || r.to === to),
    );
    if (openUnions.find((r) => !r.divorceDate)) {
      return { valid: false, error: 'Union déjà engagée non clôturée.' };
    }
    if (areBloodRelated(from, to, relations)) {
      const label =
        getAncestorIds(relations, from).has(to) ||
        getAncestorIds(relations, to).has(from)
          ? 'ascendant/descendant'
          : 'consanguins';
      return { valid: false, error: `Mariage impossible : ${label}.` };
    }
    const fromBirth = year(fromPerson.birthDate);
    const toDeath = year(toPerson.deathDate);
    const toBirth = year(toPerson.birthDate);
    const fromDeath = year(fromPerson.deathDate);
    if (fromBirth !== null && toDeath !== null && fromBirth > toDeath) {
      return { valid: false, error: 'Conjoint décédé avant la naissance.' };
    }
    if (toBirth !== null && fromDeath !== null && toBirth > fromDeath) {
      return { valid: false, error: 'Conjoint décédé avant la naissance.' };
    }
  }

  return { valid: true };
}

/** Valide la cohérence des dates de naissance/décès d'une personne. */
export function validatePersonDates(
  birthDate?: string,
  deathDate?: string,
): ValidationResult {
  const b = year(birthDate);
  const d = year(deathDate);
  const currentYear = new Date().getFullYear();
  if (b !== null && b > currentYear) {
    return { valid: false, error: 'Naissance future.' };
  }
  if (d !== null && d > currentYear) {
    return { valid: false, error: 'Décès futur.' };
  }
  if (b !== null && d !== null && d < b) {
    return { valid: false, error: 'Décès avant naissance.' };
  }
  if (b !== null && d !== null && d - b > MAX_HUMAN_LIFESPAN) {
    return {
      valid: false,
      error: `Durée de vie excessive (> ${MAX_HUMAN_LIFESPAN} ans).`,
    };
  }
  return { valid: true };
}

/** Valide les champs d'un formulaire personne (création/édition). */
export function validatePersonForm(
  subject: Partial<Person>,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const now = new Date();

  if (!subject.firstName?.trim()) {
    errors.push({ field: 'firstName', message: 'Prénom obligatoire.' });
  } else if (subject.firstName.length > 100) {
    errors.push({ field: 'firstName', message: 'Max 100 caractères.' });
  }

  if (!subject.lastName?.trim()) {
    errors.push({ field: 'lastName', message: 'Nom obligatoire.' });
  } else if (subject.lastName.length > 100) {
    errors.push({ field: 'lastName', message: 'Max 100 caractères.' });
  }

  const dates = validatePersonDates(subject.birthDate, subject.deathDate);
  if (!dates.valid) {
    const field =
      dates.error === 'Naissance future.' ? 'birthDate' : 'deathDate';
    errors.push({ field, message: dates.error as string });
  }

  if (subject.birthDate && new Date(subject.birthDate) > now) {
    if (!errors.some((e) => e.field === 'birthDate')) {
      errors.push({ field: 'birthDate', message: 'Date future impossible.' });
    }
  }

  return errors;
}

const ACCEPTED_PHOTO_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

export function validatePhoto(file: File): ValidationError | null {
  if (file.size > MAX_PHOTO_BYTES) {
    return { field: 'photo', message: 'Max 10 Mo.' };
  }
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
    return { field: 'photo', message: 'Format non supporté.' };
  }
  return null;
}
