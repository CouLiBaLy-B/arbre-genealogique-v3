// Store généalogique (Zustand) adossé à l'API backend.
// Conserve la surface publique attendue par les composants ; les mutations
// sont asynchrones et passent par le serveur (source de vérité).

import { create } from 'zustand';
import type {
  FamilyEvent,
  Person,
  PersonInput,
  Relation,
  Tree,
  TreeDisplayMode,
  TreeStats,
  ViewMode,
} from '@shared/types';
import {
  computeStats,
  getChildren,
  getParents,
  getSiblings,
  getSpouseRelation,
  getSpouses,
} from '@shared/genealogy';
import {
  validatePersonForm,
  validateRelation,
  type ValidationError,
} from '@shared/validation';
import { genealogyApi } from './api/genealogy';
import { importGEDCOM } from './utils/gedcom';

interface RelationResult {
  valid: boolean;
  error?: string;
}

interface GenealogyState {
  trees: Tree[];
  currentTreeId: string | null;
  persons: Person[];
  relations: Relation[];
  events: FamilyEvent[];
  loading: boolean;
  error: string | null;

  isPersonModalOpen: boolean;
  editingPerson: Person | null;
  modalMode: 'create' | 'edit';
  viewMode: ViewMode;
  treeDisplayMode: TreeDisplayMode;
  searchQuery: string;
  focusedPersonId: string | null;
  detailPersonId: string | null;
  showPrivate: boolean;
  validationErrors: ValidationError[];

  loadData: () => Promise<void>;
  reload: () => Promise<void>;
  savePerson: (data: Partial<Person>) => Promise<boolean>;
  removePerson: (id: string) => Promise<void>;
  addRelation: (data: Omit<Relation, 'id'>) => Promise<RelationResult>;
  deleteRelation: (id: string) => Promise<void>;
  addPhoto: (personId: string, url: string, altText?: string) => Promise<void>;
  removePhoto: (personId: string, photoId: string) => Promise<void>;
  importGedcom: (text: string) => Promise<number>;

  openCreate: () => void;
  openEdit: (person: Person) => void;
  closeModal: () => void;
  setViewMode: (m: ViewMode) => void;
  setTreeDisplayMode: (m: TreeDisplayMode) => void;
  setSearchQuery: (q: string) => void;
  focusPerson: (id: string | null) => void;
  selectDetailPerson: (id: string | null) => void;
  toggleShowPrivate: () => void;

  getPersonById: (id: string) => Person | undefined;
  getChildrenOf: (id: string) => Person[];
  getParentsOf: (id: string) => Person[];
  getSpouseOf: (id: string) => Person | undefined;
  getSpouseRelationOf: (id: string) => Relation | undefined;
  getSiblingsOf: (id: string) => Person[];
  getEventsOf: (id: string) => FamilyEvent[];
  getFilteredPersons: () => Person[];
  getVisiblePersons: () => Person[];
  getStats: () => TreeStats;
}

const byId = (persons: Person[], ids: string[]): Person[] =>
  ids
    .map((id) => persons.find((p) => p.id === id))
    .filter((p): p is Person => Boolean(p));

export const useStore = create<GenealogyState>((set, get) => ({
  trees: [],
  currentTreeId: null,
  persons: [],
  relations: [],
  events: [],
  loading: false,
  error: null,

  isPersonModalOpen: false,
  editingPerson: null,
  modalMode: 'create',
  viewMode: 'tree',
  treeDisplayMode: 'full',
  searchQuery: '',
  focusedPersonId: null,
  detailPersonId: null,
  showPrivate: false,
  validationErrors: [],

  loadData: async () => {
    set({ loading: true, error: null });
    try {
      let trees = await genealogyApi.listTrees();
      if (trees.length === 0) {
        const created = await genealogyApi.createTree({ name: 'Ma famille' });
        trees = [created];
      }
      const currentTreeId = get().currentTreeId ?? trees[0].id;
      const graph = await genealogyApi.getGraph(currentTreeId);
      set({
        trees,
        currentTreeId,
        persons: graph.persons,
        relations: graph.relations,
        events: graph.events,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: (err as Error).message });
    }
  },

  reload: async () => {
    const treeId = get().currentTreeId;
    if (!treeId) return;
    const graph = await genealogyApi.getGraph(treeId);
    set({
      persons: graph.persons,
      relations: graph.relations,
      events: graph.events,
    });
  },

  savePerson: async (data) => {
    const errors = validatePersonForm(data);
    if (errors.length > 0) {
      set({ validationErrors: errors });
      return false;
    }
    const treeId = get().currentTreeId;
    if (!treeId) return false;

    const input: PersonInput = {
      firstName: data.firstName ?? '',
      lastName: data.lastName ?? '',
      gender: data.gender ?? 'UNKNOWN',
      birthDate: data.birthDate,
      deathDate: data.deathDate,
      birthPlace: data.birthPlace,
      deathPlace: data.deathPlace,
      profession: data.profession,
      biography: data.biography,
      isPrivate: data.isPrivate ?? false,
    };

    try {
      const { modalMode, editingPerson } = get();
      if (modalMode === 'edit' && editingPerson) {
        const updated = await genealogyApi.updatePerson(
          treeId,
          editingPerson.id,
          input,
        );
        set((s) => ({
          persons: s.persons.map((p) => (p.id === updated.id ? updated : p)),
        }));
      } else {
        const created = await genealogyApi.createPerson(treeId, input);
        set((s) => ({ persons: [...s.persons, created] }));
      }
      set({
        isPersonModalOpen: false,
        editingPerson: null,
        validationErrors: [],
      });
      return true;
    } catch (err) {
      set({
        validationErrors: [{ field: 'form', message: (err as Error).message }],
      });
      return false;
    }
  },

  removePerson: async (id) => {
    const treeId = get().currentTreeId;
    if (!treeId) return;
    await genealogyApi.deletePerson(treeId, id);
    // Relations et événements liés sont supprimés en cascade côté serveur.
    await get().reload();
    if (get().detailPersonId === id) set({ detailPersonId: null });
  },

  addRelation: async (data) => {
    const pre = validateRelation(data, {
      persons: get().persons,
      relations: get().relations,
    });
    if (!pre.valid) return pre;

    const treeId = get().currentTreeId;
    if (!treeId) return { valid: false, error: 'Aucun arbre sélectionné.' };

    try {
      const relation = await genealogyApi.createRelation(treeId, data);
      set((s) => ({ relations: [...s.relations, relation] }));
      return { valid: true };
    } catch (err) {
      return { valid: false, error: (err as Error).message };
    }
  },

  deleteRelation: async (id) => {
    const treeId = get().currentTreeId;
    if (!treeId) return;
    await genealogyApi.deleteRelation(treeId, id);
    set((s) => ({ relations: s.relations.filter((r) => r.id !== id) }));
  },

  addPhoto: async (personId, url, altText) => {
    const treeId = get().currentTreeId;
    if (!treeId) return;
    const updated = await genealogyApi.addPhoto(treeId, personId, {
      url,
      altText,
    });
    set((s) => ({
      persons: s.persons.map((p) => (p.id === updated.id ? updated : p)),
    }));
  },

  removePhoto: async (personId, photoId) => {
    const treeId = get().currentTreeId;
    if (!treeId) return;
    const updated = await genealogyApi.removePhoto(treeId, personId, photoId);
    set((s) => ({
      persons: s.persons.map((p) => (p.id === updated.id ? updated : p)),
    }));
  },

  importGedcom: async (text) => {
    const treeId = get().currentTreeId;
    if (!treeId) return 0;
    const parsed = importGEDCOM(text);
    const graph = await genealogyApi.importGraph(treeId, parsed);
    set({
      persons: graph.persons,
      relations: graph.relations,
      events: graph.events,
    });
    return parsed.persons.length;
  },

  openCreate: () =>
    set({
      isPersonModalOpen: true,
      modalMode: 'create',
      editingPerson: null,
      validationErrors: [],
    }),
  openEdit: (p) =>
    set({
      isPersonModalOpen: true,
      modalMode: 'edit',
      editingPerson: p,
      validationErrors: [],
    }),
  closeModal: () =>
    set({
      isPersonModalOpen: false,
      editingPerson: null,
      validationErrors: [],
    }),
  setViewMode: (m) => set({ viewMode: m }),
  setTreeDisplayMode: (m) => set({ treeDisplayMode: m }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  focusPerson: (id) => set({ focusedPersonId: id }),
  selectDetailPerson: (id) => set({ detailPersonId: id }),
  toggleShowPrivate: () => set((s) => ({ showPrivate: !s.showPrivate })),

  getPersonById: (id) => get().persons.find((p) => p.id === id),
  getChildrenOf: (id) => byId(get().persons, getChildren(get().relations, id)),
  getParentsOf: (id) => byId(get().persons, getParents(get().relations, id)),
  getSpouseOf: (id) => {
    const ids = getSpouses(get().relations, id);
    return ids.length ? get().persons.find((p) => p.id === ids[0]) : undefined;
  },
  getSpouseRelationOf: (id) => getSpouseRelation(get().relations, id),
  getSiblingsOf: (id) => byId(get().persons, getSiblings(get().relations, id)),
  getEventsOf: (id) =>
    get()
      .events.filter((e) => e.personId === id)
      .sort((a, b) => {
        if (!a.date) return 1;
        if (!b.date) return -1;
        return a.date.localeCompare(b.date);
      }),
  getFilteredPersons: () => {
    const { persons, searchQuery, showPrivate } = get();
    let filtered = showPrivate ? persons : persons.filter((p) => !p.isPrivate);
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (p) =>
          p.firstName.toLowerCase().includes(q) ||
          p.lastName.toLowerCase().includes(q) ||
          p.birthPlace?.toLowerCase().includes(q) ||
          p.profession?.toLowerCase().includes(q),
      );
    }
    return filtered;
  },
  getVisiblePersons: () => {
    const { persons, showPrivate } = get();
    return showPrivate ? persons : persons.filter((p) => !p.isPrivate);
  },
  getStats: () => computeStats(get().persons, get().relations),
}));
