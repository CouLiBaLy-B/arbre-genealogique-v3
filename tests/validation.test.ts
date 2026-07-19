import { describe, it, expect } from 'vitest';
import type { Person, Relation } from '@shared/types';
import {
  validateRelation,
  validatePersonForm,
  validatePersonDates,
  validatePhoto,
} from '@shared/validation';

const mkPerson = (overrides: Partial<Person> = {}): Person => ({
  id: 'test-1',
  firstName: 'Test',
  lastName: 'Person',
  gender: 'UNKNOWN',
  isPrivate: false,
  photos: [],
  ...overrides,
});
const mkCtx = (persons: Person[] = [], relations: Relation[] = []) => ({
  persons,
  relations,
});

describe('validateRelation', () => {
  it('rejette auto-relation', () => {
    const p = mkPerson({ id: 'p1' });
    const r = validateRelation(
      { type: 'PARENT_CHILD', from: 'p1', to: 'p1' },
      mkCtx([p]),
    );
    expect(r.valid).toBe(false);
    expect(r.error).toContain('auto-relation');
  });

  it('rejette doublon', () => {
    const a = mkPerson({ id: 'a' });
    const b = mkPerson({ id: 'b' });
    const existing: Relation = { id: 'r1', type: 'SPOUSE', from: 'a', to: 'b' };
    const r = validateRelation(
      { type: 'SPOUSE', from: 'a', to: 'b' },
      mkCtx([a, b], [existing]),
    );
    expect(r.valid).toBe(false);
    expect(r.error).toContain('déjà');
  });

  it('rejette cycle parent-enfant', () => {
    const parent = mkPerson({
      id: 'gp',
      firstName: 'GP',
      birthDate: '1920-01-01',
    });
    const child = mkPerson({
      id: 'c',
      firstName: 'C',
      birthDate: '1950-01-01',
    });
    const ex: Relation = {
      id: 'r1',
      type: 'PARENT_CHILD',
      from: 'gp',
      to: 'c',
    };
    const r = validateRelation(
      { type: 'PARENT_CHILD', from: 'c', to: 'gp' },
      mkCtx([parent, child], [ex]),
    );
    expect(r.valid).toBe(false);
    expect(r.error?.toLowerCase()).toContain('cycle');
  });

  it('rejette >2 parents', () => {
    const p1 = mkPerson({ id: 'p1', firstName: 'P1' });
    const p2 = mkPerson({ id: 'p2', firstName: 'P2' });
    const p3 = mkPerson({ id: 'p3', firstName: 'P3' });
    const c = mkPerson({ id: 'c', firstName: 'C', birthDate: '2000-01-01' });
    const ex: Relation[] = [
      { id: 'r1', type: 'PARENT_CHILD', from: 'p1', to: 'c' },
      { id: 'r2', type: 'PARENT_CHILD', from: 'p2', to: 'c' },
    ];
    const r = validateRelation(
      { type: 'PARENT_CHILD', from: 'p3', to: 'c' },
      mkCtx([p1, p2, p3, c], ex),
    );
    expect(r.valid).toBe(false);
    expect(r.error).toContain('deux parents');
  });

  it('rejette écart âge < 12', () => {
    const p = mkPerson({ id: 'p', firstName: 'P', birthDate: '2000-01-01' });
    const c = mkPerson({ id: 'c', firstName: 'C', birthDate: '2010-01-01' });
    const r = validateRelation(
      { type: 'PARENT_CHILD', from: 'p', to: 'c' },
      mkCtx([p, c]),
    );
    expect(r.valid).toBe(false);
    expect(r.error).toContain('10 ans');
  });

  it('accepte filiation valide', () => {
    const p = mkPerson({ id: 'p', firstName: 'P', birthDate: '1980-01-01' });
    const c = mkPerson({ id: 'c', firstName: 'C', birthDate: '2010-01-01' });
    const r = validateRelation(
      { type: 'PARENT_CHILD', from: 'p', to: 'c' },
      mkCtx([p, c]),
    );
    expect(r.valid).toBe(true);
  });

  it('rejette union consanguine', () => {
    const p = mkPerson({ id: 'p', firstName: 'Parent' });
    const s1 = mkPerson({ id: 's1', firstName: 'S1', birthDate: '1990-01-01' });
    const s2 = mkPerson({ id: 's2', firstName: 'S2', birthDate: '1992-01-01' });
    const ex: Relation[] = [
      { id: 'r1', type: 'PARENT_CHILD', from: 'p', to: 's1' },
      { id: 'r2', type: 'PARENT_CHILD', from: 'p', to: 's2' },
    ];
    const r = validateRelation(
      { type: 'SPOUSE', from: 's1', to: 's2' },
      mkCtx([p, s1, s2], ex),
    );
    expect(r.valid).toBe(false);
    expect(r.error).toContain('consanguin');
  });

  it('accepte union valide', () => {
    const a = mkPerson({ id: 'a', firstName: 'A', birthDate: '1990-01-01' });
    const b = mkPerson({ id: 'b', firstName: 'B', birthDate: '1992-01-01' });
    const r = validateRelation(
      { type: 'SPOUSE', from: 'a', to: 'b' },
      mkCtx([a, b]),
    );
    expect(r.valid).toBe(true);
  });
});

describe('validatePersonForm', () => {
  it('rejette prénom vide', () => {
    const e = validatePersonForm({ firstName: '', lastName: 'X' });
    expect(e).toHaveLength(1);
    expect(e[0].field).toBe('firstName');
  });
  it('rejette nom vide', () => {
    const e = validatePersonForm({ firstName: 'X', lastName: '' });
    expect(e).toHaveLength(1);
    expect(e[0].field).toBe('lastName');
  });
  it('accepte données valides', () => {
    const e = validatePersonForm({ firstName: 'Jean', lastName: 'Dupont' });
    expect(e).toHaveLength(0);
  });
  it('rejette décès < naissance', () => {
    const e = validatePersonForm({
      firstName: 'X',
      lastName: 'Y',
      birthDate: '2000-01-01',
      deathDate: '1999-01-01',
    });
    expect(e.some((x) => x.field === 'deathDate')).toBe(true);
  });
});

describe('validatePersonDates', () => {
  it('valide dates normales', () => {
    expect(validatePersonDates('1900-01-01', '1980-01-01').valid).toBe(true);
  });
  it('rejette décès avant naissance', () => {
    expect(validatePersonDates('1980-01-01', '1900-01-01').valid).toBe(false);
  });
  it('rejette >122 ans', () => {
    expect(validatePersonDates('1800-01-01', '2025-01-01').valid).toBe(false);
  });
});

describe('validatePhoto', () => {
  it('rejette >10Mo', () => {
    const f = new File([''], 'big.jpg', { type: 'image/jpeg' });
    Object.defineProperty(f, 'size', { value: 11 * 1024 * 1024 });
    expect(validatePhoto(f)).not.toBeNull();
  });
  it('rejette pdf', () =>
    expect(
      validatePhoto(new File([''], 'a.pdf', { type: 'application/pdf' })),
    ).not.toBeNull());
  it('accepte jpeg', () =>
    expect(
      validatePhoto(new File([''], 'a.jpg', { type: 'image/jpeg' })),
    ).toBeNull());
});
