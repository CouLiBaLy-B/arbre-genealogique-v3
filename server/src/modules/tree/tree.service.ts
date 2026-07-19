// Service des arbres : contrôle de propriété et récupération du graphe.

import type { GenealogyGraph, Tree } from '@shared/types';
import type { Tree as PrismaTree } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import { notFound } from '../../lib/http-error.js';
import { toEvent, toPerson, toRelation, toTree } from '../../lib/mappers.js';

/**
 * Renvoie l'arbre s'il appartient à l'utilisateur, sinon lève un 404.
 * On ne distingue pas « inexistant » de « appartient à autrui » afin de ne
 * pas divulguer l'existence d'arbres d'autres utilisateurs.
 */
export async function assertOwnedTree(
  userId: string,
  treeId: string,
): Promise<PrismaTree> {
  const tree = await prisma.tree.findFirst({
    where: { id: treeId, ownerId: userId },
  });
  if (!tree) {
    throw notFound('Arbre introuvable.', 'TREE_NOT_FOUND');
  }
  return tree;
}

export async function listTrees(userId: string): Promise<Tree[]> {
  const trees = await prisma.tree.findMany({
    where: { ownerId: userId },
    orderBy: { createdAt: 'asc' },
  });
  return trees.map(toTree);
}

export async function createTree(
  userId: string,
  data: { name: string; description?: string },
): Promise<Tree> {
  const tree = await prisma.tree.create({
    data: { name: data.name, description: data.description, ownerId: userId },
  });
  return toTree(tree);
}

export async function updateTree(
  treeId: string,
  data: { name?: string; description?: string },
): Promise<Tree> {
  const tree = await prisma.tree.update({ where: { id: treeId }, data });
  return toTree(tree);
}

export async function deleteTree(treeId: string): Promise<void> {
  await prisma.tree.delete({ where: { id: treeId } });
}

export async function getGraph(treeId: string): Promise<GenealogyGraph> {
  const [persons, relations, events] = await Promise.all([
    prisma.person.findMany({
      where: { treeId },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.relation.findMany({ where: { treeId } }),
    prisma.familyEvent.findMany({ where: { treeId } }),
  ]);
  return {
    persons: persons.map(toPerson),
    relations: relations.map(toRelation),
    events: events.map(toEvent),
  };
}
