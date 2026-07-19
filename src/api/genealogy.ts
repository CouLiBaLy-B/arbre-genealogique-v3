// Appels d'API du domaine généalogique, scopés à un arbre.

import type {
  FamilyEvent,
  GenealogyGraph,
  ImportPayload,
  Person,
  PersonInput,
  Relation,
  RelationInput,
  Tree,
} from '@shared/types';
import { http } from '../lib/http';

const treeBase = (treeId: string) => `/trees/${treeId}`;

export const genealogyApi = {
  listTrees: async (): Promise<Tree[]> => {
    const { data } = await http.get<Tree[]>('/trees');
    return data;
  },
  createTree: async (input: {
    name: string;
    description?: string;
  }): Promise<Tree> => {
    const { data } = await http.post<Tree>('/trees', input);
    return data;
  },
  getGraph: async (treeId: string): Promise<GenealogyGraph> => {
    const { data } = await http.get<GenealogyGraph>(
      `${treeBase(treeId)}/graph`,
    );
    return data;
  },
  createPerson: async (treeId: string, input: PersonInput): Promise<Person> => {
    const { data } = await http.post<Person>(
      `${treeBase(treeId)}/persons`,
      input,
    );
    return data;
  },
  updatePerson: async (
    treeId: string,
    id: string,
    patch: Partial<PersonInput>,
  ): Promise<Person> => {
    const { data } = await http.patch<Person>(
      `${treeBase(treeId)}/persons/${id}`,
      patch,
    );
    return data;
  },
  deletePerson: async (treeId: string, id: string): Promise<void> => {
    await http.delete(`${treeBase(treeId)}/persons/${id}`);
  },
  addPhoto: async (
    treeId: string,
    id: string,
    photo: { url: string; altText?: string },
  ): Promise<Person> => {
    const { data } = await http.post<Person>(
      `${treeBase(treeId)}/persons/${id}/photos`,
      photo,
    );
    return data;
  },
  removePhoto: async (
    treeId: string,
    id: string,
    photoId: string,
  ): Promise<Person> => {
    const { data } = await http.delete<Person>(
      `${treeBase(treeId)}/persons/${id}/photos/${photoId}`,
    );
    return data;
  },
  createRelation: async (
    treeId: string,
    input: RelationInput,
  ): Promise<Relation> => {
    const { data } = await http.post<Relation>(
      `${treeBase(treeId)}/relations`,
      input,
    );
    return data;
  },
  deleteRelation: async (treeId: string, id: string): Promise<void> => {
    await http.delete(`${treeBase(treeId)}/relations/${id}`);
  },
  createEvent: async (
    treeId: string,
    input: Omit<FamilyEvent, 'id'>,
  ): Promise<FamilyEvent> => {
    const { data } = await http.post<FamilyEvent>(
      `${treeBase(treeId)}/events`,
      input,
    );
    return data;
  },
  deleteEvent: async (treeId: string, id: string): Promise<void> => {
    await http.delete(`${treeBase(treeId)}/events/${id}`);
  },
  importGraph: async (
    treeId: string,
    payload: ImportPayload,
  ): Promise<GenealogyGraph> => {
    const { data } = await http.post<GenealogyGraph>(
      `${treeBase(treeId)}/import`,
      payload,
    );
    return data;
  },
};
