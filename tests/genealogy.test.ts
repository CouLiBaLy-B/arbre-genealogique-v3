import { describe, it, expect } from 'vitest';
import {
  fullName,
  initials,
  year,
  lifespan,
  age,
  isAlive,
  pairKey,
  getChildren,
  getParents,
  getSpouses,
  getSiblings,
  getAncestorIds,
  getDescendantIds,
  parentRelationShortLabel,
  unionStatusLabel,
  computeStats,
} from '@shared/genealogy';
import { demoPersons, demoRelations } from '@shared/demoData';

describe('genealogy', () => {
  it('fullName', () => {
    expect(fullName(demoPersons[0])).toBe('Henri Durand');
  });
  it('initials', () => {
    expect(initials(demoPersons[0])).toBe('HD');
  });
  it('year', () => {
    expect(year('1920-03-15')).toBe(1920);
    expect(year()).toBeNull();
  });
  it('lifespan', () => {
    expect(lifespan(demoPersons[0])).toBe('1920 – 1998');
  });
  it('age', () => {
    expect(age(demoPersons[0])).toBe(78);
  });
  it('isAlive', () => {
    expect(isAlive(demoPersons[0])).toBe(false);
    expect(isAlive(demoPersons[2])).toBe(true);
  });
  it('pairKey', () => {
    expect(pairKey('a', 'b')).toBe('a__b');
    expect(pairKey('b', 'a')).toBe('a__b');
  });
  it('getChildren', () => {
    const ch = getChildren(demoRelations, 'p1');
    expect(ch).toContain('p3');
    expect(ch).toContain('p5');
    expect(ch).toContain('p6');
  });
  it('getParents', () => {
    const pa = getParents(demoRelations, 'p3');
    expect(pa).toContain('p1');
    expect(pa).toContain('p2');
  });
  it('getSpouses', () => {
    expect(getSpouses(demoRelations, 'p1')).toContain('p2');
  });
  it('getSiblings', () => {
    expect(getSiblings(demoRelations, 'p3')).toContain('p5');
  });
  it('getAncestorIds', () => {
    const a = getAncestorIds(demoRelations, 'p11');
    expect(a.has('p1')).toBe(true);
    expect(a.has('p3')).toBe(true);
    expect(a.has('p7')).toBe(true);
  });
  it('getDescendantIds', () => {
    expect(getDescendantIds(demoRelations, 'p1').has('p16')).toBe(true);
  });
  it('labels', () => {
    expect(parentRelationShortLabel('ADOPTIVE')).toBe('Adoptif');
    expect(unionStatusLabel('MARRIED')).toBe('Mariage');
  });
  it('computeStats', () => {
    const s = computeStats(demoPersons, demoRelations);
    expect(s.total).toBe(21);
    expect(s.generations).toBeGreaterThanOrEqual(5);
  });
});
