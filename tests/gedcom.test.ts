import { describe, it, expect } from 'vitest';
import { exportGEDCOM, importGEDCOM } from '../src/utils/gedcom';
import type { Person, Relation } from '@shared/types';

const tp: Person[] = [
  {
    id: 'p1',
    firstName: 'Henri',
    lastName: 'Durand',
    gender: 'MALE',
    birthDate: '1920-03-15',
    deathDate: '1998-11-02',
    birthPlace: 'Lyon',
    isPrivate: false,
    photos: [],
  },
  {
    id: 'p2',
    firstName: 'Marguerite',
    lastName: 'Moreau',
    gender: 'FEMALE',
    birthDate: '1924-07-22',
    isPrivate: false,
    photos: [],
  },
  {
    id: 'p3',
    firstName: 'Jean',
    lastName: 'Durand',
    gender: 'MALE',
    birthDate: '1948-01-10',
    profession: 'Ingénieur',
    isPrivate: false,
    photos: [],
  },
];
const tr: Relation[] = [
  {
    id: 'r-s1',
    type: 'SPOUSE',
    from: 'p1',
    to: 'p2',
    marriageDate: '1946-06-12',
    unionStatus: 'MARRIED',
  },
  {
    id: 'r-p1',
    type: 'PARENT_CHILD',
    from: 'p1',
    to: 'p3',
    parentRelationType: 'BIOLOGICAL',
  },
  {
    id: 'r-p2',
    type: 'PARENT_CHILD',
    from: 'p2',
    to: 'p3',
    parentRelationType: 'BIOLOGICAL',
  },
];

describe('GEDCOM', () => {
  it('header valide', () => {
    const g = exportGEDCOM(tp, tr, []);
    expect(g).toContain('0 HEAD');
    expect(g).toContain('0 TRLR');
  });
  it('contient INDI', () => {
    const g = exportGEDCOM(tp, tr, []);
    expect(g).toContain('@Ip1@ INDI');
    expect(g).toContain('@Ip2@ INDI');
  });
  it('contient FAM', () => {
    const g = exportGEDCOM(tp, tr, []);
    expect(g).toContain('@Fr-s1@ FAM');
    expect(g).toContain('1 HUSB @Ip1@');
  });
  it('contient noms', () => {
    expect(exportGEDCOM(tp, tr, [])).toContain('1 NAME Henri /Durand/');
  });
  it('contient dates', () => {
    expect(exportGEDCOM(tp, tr, [])).toContain('15 MAR 1920');
  });
  it('contient CHIL', () => {
    expect(exportGEDCOM(tp, tr, [])).toContain('1 CHIL @Ip3@');
  });
  it('roundtrip personnes', () => {
    const r = importGEDCOM(exportGEDCOM(tp, tr, []));
    expect(r.persons.length).toBeGreaterThanOrEqual(3);
  });
  it('roundtrip relations', () => {
    const r = importGEDCOM(exportGEDCOM(tp, tr, []));
    expect(
      r.relations.filter((x) => x.type === 'SPOUSE').length,
    ).toBeGreaterThanOrEqual(1);
  });
  it('import minimal', () => {
    const r = importGEDCOM(
      '0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Alice /Martin/\n1 SEX F\n0 TRLR',
    );
    expect(r.persons).toHaveLength(1);
    expect(r.persons[0].firstName).toBe('Alice');
    expect(r.persons[0].gender).toBe('FEMALE');
  });
});
