import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { prisma } from './lib/prisma.js';

const app = buildApp();

async function resetDb() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE "FamilyEvent","Relation","Person","Tree","User" RESTART IDENTITY CASCADE',
  );
}

beforeEach(resetDb);
afterAll(async () => {
  await prisma.$disconnect();
});

interface Auth {
  token: string;
  user: { id: string; email: string; displayName: string };
}

async function registerUser(email = 'alice@example.com'): Promise<Auth> {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'password123', displayName: 'Alice' });
  expect(res.status).toBe(201);
  return res.body as Auth;
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

async function firstTreeId(token: string): Promise<string> {
  const res = await request(app).get('/api/trees').set(auth(token));
  return res.body[0].id as string;
}

describe('Authentification', () => {
  it('inscrit un utilisateur, renvoie un token et amorce un arbre de démo', async () => {
    const { token, user } = await registerUser();
    expect(token).toBeTruthy();
    expect(user.email).toBe('alice@example.com');

    const trees = await request(app).get('/api/trees').set(auth(token));
    expect(trees.status).toBe(200);
    expect(trees.body).toHaveLength(1);

    const graph = await request(app)
      .get(`/api/trees/${trees.body[0].id}/graph`)
      .set(auth(token));
    expect(graph.status).toBe(200);
    expect(graph.body.persons).toHaveLength(21);
    expect(graph.body.relations.length).toBeGreaterThan(0);
  });

  it('rejette un e-mail déjà utilisé (409)', async () => {
    await registerUser();
    const res = await request(app).post('/api/auth/register').send({
      email: 'alice@example.com',
      password: 'password123',
      displayName: 'A',
    });
    expect(res.status).toBe(409);
  });

  it('connecte avec les bons identifiants et refuse les mauvais', async () => {
    await registerUser();
    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();

    const ko = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong' });
    expect(ko.status).toBe(401);
  });

  it('protège /me et les routes arbres sans token (401)', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/trees')).status).toBe(401);
  });
});

describe('Isolation par propriétaire', () => {
  it("empêche un utilisateur d'accéder à l'arbre d'un autre (404)", async () => {
    const alice = await registerUser('alice@example.com');
    const bob = await registerUser('bob@example.com');
    const aliceTree = await firstTreeId(alice.token);

    const tree = await request(app)
      .get(`/api/trees/${aliceTree}`)
      .set(auth(bob.token));
    expect(tree.status).toBe(404);

    const graph = await request(app)
      .get(`/api/trees/${aliceTree}/graph`)
      .set(auth(bob.token));
    expect(graph.status).toBe(404);
  });
});

describe('CRUD personnes', () => {
  it('crée, modifie et supprime une personne', async () => {
    const { token } = await registerUser();
    const treeId = await firstTreeId(token);

    const created = await request(app)
      .post(`/api/trees/${treeId}/persons`)
      .set(auth(token))
      .send({ firstName: 'Zoé', lastName: 'Martin', gender: 'FEMALE' });
    expect(created.status).toBe(201);
    const id = created.body.id;

    const patched = await request(app)
      .patch(`/api/trees/${treeId}/persons/${id}`)
      .set(auth(token))
      .send({ profession: 'Ingénieure' });
    expect(patched.status).toBe(200);
    expect(patched.body.profession).toBe('Ingénieure');

    const removed = await request(app)
      .delete(`/api/trees/${treeId}/persons/${id}`)
      .set(auth(token));
    expect(removed.status).toBe(204);
  });
});

describe('Validation des relations', () => {
  it('refuse une auto-relation (422) et accepte une filiation valide (201)', async () => {
    const { token } = await registerUser();
    // Arbre neuf pour maîtriser les données.
    const treeRes = await request(app)
      .post('/api/trees')
      .set(auth(token))
      .send({ name: 'Test' });
    const treeId = treeRes.body.id;

    const parent = await request(app)
      .post(`/api/trees/${treeId}/persons`)
      .set(auth(token))
      .send({
        firstName: 'Paul',
        lastName: 'A',
        gender: 'MALE',
        birthDate: '1950-01-01',
      });
    const child = await request(app)
      .post(`/api/trees/${treeId}/persons`)
      .set(auth(token))
      .send({
        firstName: 'Léa',
        lastName: 'A',
        gender: 'FEMALE',
        birthDate: '1980-01-01',
      });

    const self = await request(app)
      .post(`/api/trees/${treeId}/relations`)
      .set(auth(token))
      .send({ type: 'SPOUSE', from: parent.body.id, to: parent.body.id });
    expect(self.status).toBe(422);
    expect(self.body.code).toBe('RELATION_INVALID');

    const ok = await request(app)
      .post(`/api/trees/${treeId}/relations`)
      .set(auth(token))
      .send({ type: 'PARENT_CHILD', from: parent.body.id, to: child.body.id });
    expect(ok.status).toBe(201);
  });
});

describe('Import atomique', () => {
  it('remappe les ids et garde les relations connectées', async () => {
    const { token } = await registerUser();
    const treeRes = await request(app)
      .post('/api/trees')
      .set(auth(token))
      .send({ name: 'Import' });
    const treeId = treeRes.body.id;

    const payload = {
      persons: [
        {
          id: 'x',
          firstName: 'Anna',
          lastName: 'B',
          gender: 'FEMALE',
          isPrivate: false,
          photos: [],
        },
        {
          id: 'y',
          firstName: 'Marc',
          lastName: 'B',
          gender: 'MALE',
          isPrivate: false,
          photos: [],
        },
      ],
      relations: [{ id: 'r1', type: 'SPOUSE', from: 'x', to: 'y' }],
    };

    const res = await request(app)
      .post(`/api/trees/${treeId}/import`)
      .set(auth(token))
      .send(payload);
    expect(res.status).toBe(200);
    expect(res.body.persons).toHaveLength(2);
    expect(res.body.relations).toHaveLength(1);

    const ids = res.body.persons.map((p: { id: string }) => p.id);
    const rel = res.body.relations[0];
    // Ids remappés (plus 'x'/'y') mais toujours connectés à de vraies personnes.
    expect(ids).toContain(rel.from);
    expect(ids).toContain(rel.to);
    expect(['x', 'y']).not.toContain(rel.from);
  });
});
