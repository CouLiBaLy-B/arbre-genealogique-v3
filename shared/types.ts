// ─────────────────────────────────────────────────────────────
// Modèle de domaine partagé entre le frontend et le backend.
// Source unique de vérité : aucun de ces types n'est redéfini ailleurs.
// ─────────────────────────────────────────────────────────────

export type Gender = 'MALE' | 'FEMALE' | 'UNKNOWN';
export type RelationType = 'PARENT_CHILD' | 'SPOUSE';
export type ParentRelationType = 'BIOLOGICAL' | 'ADOPTIVE' | 'STEP' | 'UNKNOWN';
export type UnionStatus =
  | 'MARRIED'
  | 'PARTNERSHIP'
  | 'DIVORCED'
  | 'SEPARATED'
  | 'UNKNOWN';
export type EventType =
  | 'BIRTH'
  | 'DEATH'
  | 'MARRIAGE'
  | 'DIVORCE'
  | 'ADOPTION'
  | 'OTHER';

export interface PhotoItem {
  id: string;
  url: string;
  altText?: string;
  createdAt: string;
}

/**
 * Une personne de l'arbre. Les dates sont au format ISO `YYYY-MM-DD`.
 * La photo principale n'est pas stockée séparément : elle est dérivée de
 * `photos[0]` via `primaryPhotoUrl()` pour éviter toute désynchronisation.
 */
export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  deathDate?: string;
  birthPlace?: string;
  deathPlace?: string;
  gender: Gender;
  biography?: string;
  profession?: string;
  photos: PhotoItem[];
  isPrivate: boolean;
}

/**
 * Arête du graphe généalogique.
 * - `PARENT_CHILD` : `from` est le parent, `to` est l'enfant (orienté).
 * - `SPOUSE` : union non orientée entre `from` et `to`.
 */
export interface Relation {
  id: string;
  type: RelationType;
  from: string;
  to: string;
  parentRelationType?: ParentRelationType;
  marriageDate?: string;
  divorceDate?: string;
  unionStatus?: UnionStatus;
}

export interface FamilyEvent {
  id: string;
  personId: string;
  type: EventType;
  date?: string;
  place?: string;
  description: string;
}

/** Graphe complet d'un arbre, tel que renvoyé par l'API. */
export interface GenealogyGraph {
  persons: Person[];
  relations: Relation[];
  events: FamilyEvent[];
}

export interface TreeStats {
  total: number;
  living: number;
  deceased: number;
  generations: number;
  avgLifespan: number | null;
  genderDistribution: { male: number; female: number; unknown: number };
  oldestPerson: Person | null;
  youngestPerson: Person | null;
  places: { name: string; count: number }[];
}

export type ViewMode = 'tree' | 'list' | 'stats' | 'timeline';
export type TreeDisplayMode = 'full' | 'ancestors' | 'descendants';

// ─── Entités liées à l'authentification et au multi-arbres ────

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface Tree {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── DTO d'entrée d'API (données validées côté serveur) ───────

export type PersonInput = Omit<Person, 'id' | 'photos'> & {
  photos?: PhotoItem[];
};
export type RelationInput = Omit<Relation, 'id'>;
export type EventInput = Omit<FamilyEvent, 'id'>;

/** Charge utile d'un import GEDCOM : ids internes remappés atomiquement. */
export interface ImportPayload {
  persons: Person[];
  relations: Relation[];
  events?: FamilyEvent[];
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}
