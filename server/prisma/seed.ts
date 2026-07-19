// Seed : crée un utilisateur de démonstration avec un arbre pré-rempli.
// Idempotent — ne fait rien si l'utilisateur existe déjà.

import bcrypt from 'bcryptjs';
import { demoGraph } from '@shared/demoData';
import { prisma } from '../src/lib/prisma.js';
import { insertGraph } from '../src/lib/graph-insert.js';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'demodemo';

async function main() {
  const existing = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
  });
  if (existing) {
    console.log(`Utilisateur de démo déjà présent (${DEMO_EMAIL}).`);
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: DEMO_EMAIL,
        passwordHash,
        displayName: 'Utilisateur Démo',
      },
    });
    const tree = await tx.tree.create({
      data: {
        name: 'Famille Durand',
        description: 'Arbre de démonstration',
        ownerId: user.id,
      },
    });
    await insertGraph(tx, tree.id, demoGraph);
  });

  console.log(
    `Seed terminé. Connexion démo : ${DEMO_EMAIL} / ${DEMO_PASSWORD}`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
