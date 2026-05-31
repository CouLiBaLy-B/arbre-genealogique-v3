import { create } from 'zustand';
import { Person, Relation, FamilyEvent, ViewMode, TreeDisplayMode } from './types';
import { api } from './api/client';
import { getChildren, getParents, getSpouses, getSiblings, getSpouseRelation, computeStats } from './utils/genealogy';
import { validateRelation, validatePersonForm, ValidationError } from './utils/validation';

interface GenealogyState {
  persons: Person[]; relations: Relation[]; events: FamilyEvent[];
  isPersonModalOpen: boolean; editingPerson: Person | null; modalMode: 'create' | 'edit';
  viewMode: ViewMode; treeDisplayMode: TreeDisplayMode;
  searchQuery: string; focusedPersonId: string | null; detailPersonId: string | null;
  showPrivate: boolean; validationErrors: ValidationError[];
  loadData: () => void;
  savePerson: (data: Partial<Person>) => boolean;
  removePerson: (id: string) => void;
  addRelation: (data: Omit<Relation, 'id'>) => { valid: boolean; error?: string };
  deleteRelation: (id: string) => void;
  addPhoto: (personId: string, url: string, altText?: string) => void;
  removePhoto: (personId: string, photoId: string) => void;
  openCreate: () => void; openEdit: (person: Person) => void; closeModal: () => void;
  setViewMode: (m: ViewMode) => void; setTreeDisplayMode: (m: TreeDisplayMode) => void;
  setSearchQuery: (q: string) => void; focusPerson: (id: string | null) => void;
  selectDetailPerson: (id: string | null) => void;
  toggleShowPrivate: () => void; resetDemo: () => void;
  getPersonById: (id: string) => Person | undefined;
  getChildrenOf: (id: string) => Person[]; getParentsOf: (id: string) => Person[];
  getSpouseOf: (id: string) => Person | undefined;
  getSpouseRelationOf: (id: string) => Relation | undefined;
  getSiblingsOf: (id: string) => Person[];
  getEventsOf: (id: string) => FamilyEvent[];
  getFilteredPersons: () => Person[]; getVisiblePersons: () => Person[];
  getStats: () => ReturnType<typeof computeStats>;
}

export const useStore = create<GenealogyState>((set, get) => ({
  persons: [], relations: [], events: [],
  isPersonModalOpen: false, editingPerson: null, modalMode: 'create',
  viewMode: 'tree', treeDisplayMode: 'full', searchQuery: '',
  focusedPersonId: null, detailPersonId: null, showPrivate: false, validationErrors: [],

  loadData: () => set({ persons: api.getPersons(), relations: api.getRelations(), events: api.getEvents() }),

  savePerson: (data) => {
    const errors = validatePersonForm(data, get().persons);
    if (errors.length > 0) { set({ validationErrors: errors }); return false; }
    const { modalMode, editingPerson } = get();
    if (modalMode === 'edit' && editingPerson?.id) api.updatePerson(editingPerson.id, data);
    else api.createPerson({ firstName: data.firstName || '', lastName: data.lastName || '', gender: data.gender as Person['gender'] || 'UNKNOWN', birthDate: data.birthDate, deathDate: data.deathDate, birthPlace: data.birthPlace, deathPlace: data.deathPlace, profession: data.profession, biography: data.biography, isPrivate: data.isPrivate || false, photos: [] });
    set({ persons: api.getPersons(), relations: api.getRelations(), events: api.getEvents(), isPersonModalOpen: false, editingPerson: null, validationErrors: [] });
    return true;
  },

  removePerson: (id) => { api.deletePerson(id); set({ persons: api.getPersons(), relations: api.getRelations(), events: api.getEvents(), detailPersonId: get().detailPersonId === id ? null : get().detailPersonId }); },

  addRelation: (data) => {
    const r = validateRelation(data, { persons: get().persons, relations: get().relations });
    if (!r.valid) return r;
    api.addRelation(data); set({ relations: api.getRelations() }); return { valid: true };
  },

  deleteRelation: (id) => { api.deleteRelation(id); set({ relations: api.getRelations() }); },
  addPhoto: (pid, url, alt) => { api.addPhoto(pid, url, alt); set({ persons: api.getPersons() }); },
  removePhoto: (pid, phId) => { api.removePhoto(pid, phId); set({ persons: api.getPersons() }); },

  openCreate: () => set({ isPersonModalOpen: true, modalMode: 'create', editingPerson: null, validationErrors: [] }),
  openEdit: (p) => set({ isPersonModalOpen: true, modalMode: 'edit', editingPerson: p, validationErrors: [] }),
  closeModal: () => set({ isPersonModalOpen: false, editingPerson: null, validationErrors: [] }),
  setViewMode: (m) => set({ viewMode: m }),
  setTreeDisplayMode: (m) => set({ treeDisplayMode: m }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  focusPerson: (id) => set({ focusedPersonId: id }),
  selectDetailPerson: (id) => set({ detailPersonId: id }),
  toggleShowPrivate: () => set(s => ({ showPrivate: !s.showPrivate })),
  resetDemo: () => { api.reset(); set({ persons: api.getPersons(), relations: api.getRelations(), events: api.getEvents() }); },

  getPersonById: (id) => get().persons.find(p => p.id === id),
  getChildrenOf: (id) => { const cids = getChildren(get().relations, id); return cids.map(cid => get().persons.find(p => p.id === cid)).filter(Boolean) as Person[]; },
  getParentsOf: (id) => { const pids = getParents(get().relations, id); return pids.map(pid => get().persons.find(p => p.id === pid)).filter(Boolean) as Person[]; },
  getSpouseOf: (id) => { const sids = getSpouses(get().relations, id); return sids.length ? get().persons.find(p => p.id === sids[0]) : undefined; },
  getSpouseRelationOf: (id) => getSpouseRelation(get().relations, id),
  getSiblingsOf: (id) => { const sids = getSiblings(get().relations, id); return sids.map(sid => get().persons.find(p => p.id === sid)).filter(Boolean) as Person[]; },
  getEventsOf: (id) => get().events.filter(e => e.personId === id).sort((a, b) => { if (!a.date) return 1; if (!b.date) return -1; return a.date.localeCompare(b.date); }),
  getFilteredPersons: () => { const { persons, searchQuery, showPrivate } = get(); let f = persons; if (!showPrivate) f = f.filter(p => !p.isPrivate); if (searchQuery.trim()) { const q = searchQuery.toLowerCase(); f = f.filter(p => p.firstName.toLowerCase().includes(q) || p.lastName.toLowerCase().includes(q) || (p.birthPlace?.toLowerCase().includes(q)) || (p.profession?.toLowerCase().includes(q))); } return f; },
  getVisiblePersons: () => { const { persons, showPrivate } = get(); return showPrivate ? persons : persons.filter(p => !p.isPrivate); },
  getStats: () => computeStats(get().persons, get().relations),
}));
