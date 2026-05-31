// ─── Modèle consolidé A+B ──────────────────────────

export type Gender = 'MALE' | 'FEMALE' | 'UNKNOWN';
export type RelationType = 'PARENT_CHILD' | 'SPOUSE';
export type ParentRelationType = 'BIOLOGICAL' | 'ADOPTIVE' | 'STEP' | 'UNKNOWN';
export type UnionStatus = 'MARRIED' | 'PARTNERSHIP' | 'DIVORCED' | 'SEPARATED' | 'UNKNOWN';

export interface PhotoItem {
  id: string;
  url: string;
  altText?: string;
  createdAt: string;
}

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
  photoUrl?: string;
  photos: PhotoItem[];
  isPrivate: boolean;
}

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
  type: 'BIRTH' | 'DEATH' | 'MARRIAGE' | 'DIVORCE' | 'ADOPTION' | 'OTHER';
  date?: string;
  place?: string;
  description: string;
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
