// ─────────────────────────────────────────────────────────────
// Fonctions pures de navigation dans le graphe généalogique.
// Aucune dépendance UI : réutilisable côté frontend ET backend.
// ─────────────────────────────────────────────────────────────

import type {
  Person,
  Relation,
  TreeStats,
  ParentRelationType,
  UnionStatus,
} from './types';

// ─── Formatage ────────────────────────────────────────────────

export const fullName = (p: Person): string => `${p.firstName} ${p.lastName}`;

export const initials = (p: Person): string =>
  `${p.firstName?.[0] ?? ''}${p.lastName?.[0] ?? ''}`.toUpperCase();

export const primaryPhotoUrl = (p: Person): string | undefined =>
  p.photos[0]?.url;

/** Année (nombre) extraite d'une date ISO, ou `null` si absente/invalide. */
export const year = (date?: string): number | null => {
  if (!date) return null;
  const y = new Date(date).getFullYear();
  return Number.isNaN(y) ? null : y;
};

export const lifespan = (p: Person): string => {
  const b = year(p.birthDate);
  const d = year(p.deathDate);
  if (b && d) return `${b} – ${d}`;
  if (b) return `${b} –`;
  if (d) return `† ${d}`;
  return '';
};

/** Âge en années (au décès si décédé, sinon aujourd'hui). */
export const age = (p: Person): number | null => {
  if (!p.birthDate) return null;
  const birth = new Date(p.birthDate);
  if (Number.isNaN(birth.getTime())) return null;
  const end = p.deathDate ? new Date(p.deathDate) : new Date();
  let a = end.getFullYear() - birth.getFullYear();
  const m = end.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && end.getDate() < birth.getDate())) a--;
  return a;
};

export const isAlive = (p: Person): boolean => !p.deathDate;

/** Clé symétrique stable pour identifier un couple, quel que soit l'ordre. */
export const pairKey = (a: string, b: string): string =>
  [a, b].sort().join('__');

// ─── Traversées du graphe ─────────────────────────────────────

export const getChildren = (relations: Relation[], id: string): string[] =>
  relations
    .filter((r) => r.type === 'PARENT_CHILD' && r.from === id)
    .map((r) => r.to);

export const getParents = (relations: Relation[], id: string): string[] =>
  relations
    .filter((r) => r.type === 'PARENT_CHILD' && r.to === id)
    .map((r) => r.from);

export const getSpouses = (relations: Relation[], id: string): string[] =>
  relations
    .filter((r) => r.type === 'SPOUSE' && (r.from === id || r.to === id))
    .map((r) => (r.from === id ? r.to : r.from));

export const getSpouseRelation = (
  relations: Relation[],
  id: string,
): Relation | undefined =>
  relations.find(
    (r) => r.type === 'SPOUSE' && (r.from === id || r.to === id),
  );

export const getSiblings = (relations: Relation[], id: string): string[] => {
  const parents = getParents(relations, id);
  if (parents.length === 0) return [];
  const siblings = new Set<string>();
  for (const parentId of parents) {
    for (const childId of getChildren(relations, parentId)) {
      if (childId !== id) siblings.add(childId);
    }
  }
  return [...siblings];
};

/** Tous les ascendants (itératif, protégé contre les cycles). */
export const getAncestorIds = (
  relations: Relation[],
  id: string,
): Set<string> => {
  const result = new Set<string>();
  const stack = [...getParents(relations, id)];
  while (stack.length) {
    const cur = stack.pop() as string;
    if (result.has(cur)) continue;
    result.add(cur);
    stack.push(...getParents(relations, cur));
  }
  return result;
};

/** Tous les descendants (itératif, protégé contre les cycles). */
export const getDescendantIds = (
  relations: Relation[],
  id: string,
): Set<string> => {
  const result = new Set<string>();
  const stack = [...getChildren(relations, id)];
  while (stack.length) {
    const cur = stack.pop() as string;
    if (result.has(cur)) continue;
    result.add(cur);
    stack.push(...getChildren(relations, cur));
  }
  return result;
};

// ─── Libellés lisibles ────────────────────────────────────────

export const parentRelationShortLabel = (
  type?: ParentRelationType,
): string => {
  switch (type) {
    case 'ADOPTIVE':
      return 'Adoptif';
    case 'STEP':
      return 'Recomposé';
    case 'UNKNOWN':
      return 'À confirmer';
    case 'BIOLOGICAL':
    default:
      return 'Biologique';
  }
};

export const unionStatusLabel = (status?: UnionStatus): string => {
  switch (status) {
    case 'MARRIED':
      return 'Mariage';
    case 'PARTNERSHIP':
      return 'Union libre';
    case 'DIVORCED':
      return 'Divorce';
    case 'SEPARATED':
      return 'Séparation';
    case 'UNKNOWN':
    default:
      return 'Union';
  }
};

// ─── Statistiques ─────────────────────────────────────────────

/**
 * Profondeur générationnelle d'une personne (nombre d'ancêtres en ligne
 * directe la plus longue). Mémoïsée et protégée contre les cycles pour
 * rester linéaire même sur des arbres « en diamant ».
 */
const buildDepthResolver = (relations: Relation[]) => {
  const memo = new Map<string, number>();
  const resolve = (id: string, visiting: Set<string>): number => {
    const cached = memo.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0; // cycle : on stoppe la remontée
    visiting.add(id);
    const parents = getParents(relations, id);
    const depth = parents.length
      ? 1 + Math.max(...parents.map((pid) => resolve(pid, visiting)))
      : 0;
    visiting.delete(id);
    memo.set(id, depth);
    return depth;
  };
  return (id: string) => resolve(id, new Set());
};

export const computeStats = (
  persons: Person[],
  relations: Relation[],
): TreeStats => {
  const living = persons.filter(isAlive).length;
  const deceased = persons.length - living;

  const deceasedAges = persons
    .filter((p) => p.deathDate)
    .map(age)
    .filter((a): a is number => a !== null);
  const avgLifespan = deceasedAges.length
    ? Math.round(deceasedAges.reduce((s, a) => s + a, 0) / deceasedAges.length)
    : null;

  const depthOf = buildDepthResolver(relations);
  const generations = persons.length
    ? Math.max(...persons.map((p) => depthOf(p.id))) + 1
    : 0;

  const genderDistribution = {
    male: persons.filter((p) => p.gender === 'MALE').length,
    female: persons.filter((p) => p.gender === 'FEMALE').length,
    unknown: persons.filter((p) => p.gender === 'UNKNOWN').length,
  };

  const placeMap = new Map<string, number>();
  for (const p of persons) {
    if (p.birthPlace) {
      placeMap.set(p.birthPlace, (placeMap.get(p.birthPlace) ?? 0) + 1);
    }
  }
  const places = [...placeMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Personnes le/la plus âgé·e et le/la plus jeune, parmi celles dont
  // l'âge est connu uniquement (les âges inconnus ne sont pas classés).
  const withAge = persons
    .map((p) => ({ p, a: age(p) }))
    .filter((x): x is { p: Person; a: number } => x.a !== null)
    .sort((a, b) => b.a - a.a);

  return {
    total: persons.length,
    living,
    deceased,
    generations,
    avgLifespan,
    genderDistribution,
    oldestPerson: withAge[0]?.p ?? null,
    youngestPerson: withAge[withAge.length - 1]?.p ?? null,
    places,
  };
};
