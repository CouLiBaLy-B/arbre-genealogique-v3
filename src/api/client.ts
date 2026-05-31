import { Person, Relation, FamilyEvent, PhotoItem } from '../types';
import { demoPersons, demoRelations, demoEvents } from '../data/demoData';

const KEYS = { persons: 'genealogy-persons', relations: 'genealogy-relations', events: 'genealogy-events' };
const uid = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
const photoUid = () => `ph-${Math.random().toString(36).slice(2, 10)}`;

const load = <T>(key: string, fallback: T): T => {
  try { const raw = localStorage.getItem(key); if (raw) return JSON.parse(raw) as T; } catch {}
  localStorage.setItem(key, JSON.stringify(fallback)); return fallback;
};
const save = <T>(key: string, data: T) => localStorage.setItem(key, JSON.stringify(data));

export const api = {
  getPersons: (): Person[] => load(KEYS.persons, demoPersons),
  getPerson: (id: string): Person | undefined => load<Person[]>(KEYS.persons, demoPersons).find(p => p.id === id),
  createPerson: (data: Omit<Person, 'id'>): Person => {
    const persons = load<Person[]>(KEYS.persons, demoPersons);
    const person: Person = { ...data, id: uid('p'), photos: data.photos || [] };
    persons.push(person); save(KEYS.persons, persons); return person;
  },
  updatePerson: (id: string, data: Partial<Person>): Person | undefined => {
    const persons = load<Person[]>(KEYS.persons, demoPersons);
    const idx = persons.findIndex(p => p.id === id);
    if (idx === -1) return undefined;
    persons[idx] = { ...persons[idx], ...data, id }; save(KEYS.persons, persons); return persons[idx];
  },
  deletePerson: (id: string): void => {
    let persons = load<Person[]>(KEYS.persons, demoPersons);
    let relations = load<Relation[]>(KEYS.relations, demoRelations);
    let events = load<FamilyEvent[]>(KEYS.events, demoEvents);
    persons = persons.filter(p => p.id !== id);
    relations = relations.filter(r => r.from !== id && r.to !== id);
    events = events.filter(e => e.personId !== id);
    save(KEYS.persons, persons); save(KEYS.relations, relations); save(KEYS.events, events);
  },
  getRelations: (): Relation[] => load(KEYS.relations, demoRelations),
  addRelation: (data: Omit<Relation, 'id'>): Relation => {
    const relations = load<Relation[]>(KEYS.relations, demoRelations);
    const relation: Relation = { ...data, id: uid('rel') };
    relations.push(relation); save(KEYS.relations, relations); return relation;
  },
  deleteRelation: (id: string): void => {
    let relations = load<Relation[]>(KEYS.relations, demoRelations);
    relations = relations.filter(r => r.id !== id); save(KEYS.relations, relations);
  },
  getEvents: (): FamilyEvent[] => load(KEYS.events, demoEvents),
  addEvent: (data: Omit<FamilyEvent, 'id'>): FamilyEvent => {
    const events = load<FamilyEvent[]>(KEYS.events, demoEvents);
    const event: FamilyEvent = { ...data, id: uid('evt') };
    events.push(event); save(KEYS.events, events); return event;
  },
  addPhoto: (personId: string, url: string, altText?: string): Person | undefined => {
    const persons = load<Person[]>(KEYS.persons, demoPersons);
    const idx = persons.findIndex(p => p.id === personId);
    if (idx === -1) return undefined;
    const photo: PhotoItem = { id: photoUid(), url, altText: altText || '', createdAt: new Date().toISOString() };
    persons[idx].photos = [...(persons[idx].photos || []), photo];
    if (!persons[idx].photoUrl) persons[idx].photoUrl = url;
    save(KEYS.persons, persons); return persons[idx];
  },
  removePhoto: (personId: string, photoId: string): Person | undefined => {
    const persons = load<Person[]>(KEYS.persons, demoPersons);
    const idx = persons.findIndex(p => p.id === personId);
    if (idx === -1) return undefined;
    persons[idx].photos = (persons[idx].photos || []).filter(ph => ph.id !== photoId);
    if (persons[idx].photoUrl && !persons[idx].photos.find(ph => ph.url === persons[idx].photoUrl))
      persons[idx].photoUrl = persons[idx].photos[0]?.url;
    save(KEYS.persons, persons); return persons[idx];
  },
  reset: (): void => {
    save(KEYS.persons, demoPersons); save(KEYS.relations, demoRelations); save(KEYS.events, demoEvents);
  },
};
