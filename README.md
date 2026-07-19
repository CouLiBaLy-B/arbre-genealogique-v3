# 🌳 Arbre Généalogique

Application web full-stack de généalogie familiale : visualisation interactive
d'un arbre, gestion des personnes/relations/événements, validation métier,
import/export GEDCOM, comptes utilisateurs et persistance PostgreSQL.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb)](https://react.dev/)
[![Express](https://img.shields.io/badge/Express-5-000000)](https://expressjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2d3748)](https://www.prisma.io/)
[![Tests](https://img.shields.io/badge/tests-50%20passés-success)](#-tests)

> Projet consolidé à partir des versions A et B (dépôt `arbre-genealogique`),
> restructuré en une base propre : logique partagée dédoublonnée, backend réel
> sécurisé, outillage de qualité (ESLint/Prettier/CI) et tests automatisés.

---

## 🧱 Architecture

Monodépôt à trois couches, la logique métier étant **partagée** entre le
frontend et le backend (source unique de vérité) :

```
.
├── shared/            # Types du domaine + logique pure (généalogie, validation)
│   ├── types.ts       #   ↳ importés côté front ET back via l'alias @shared
│   ├── genealogy.ts   #   ↳ traversées de graphe, statistiques (mémoïsées)
│   ├── validation.ts  #   ↳ 13 règles métier (cycles, consanguinité, âges…)
│   └── demoData.ts    #   ↳ famille Durand (5 générations) pour l'amorçage
│
├── src/               # Frontend — React 19 + Vite + Ant Design + React Flow
│   ├── lib/http.ts    #   ↳ client axios (JWT, gestion d'erreurs)
│   ├── api/           #   ↳ appels REST (auth, généalogie)
│   ├── authStore.ts   #   ↳ état d'authentification (Zustand)
│   ├── store.ts       #   ↳ état généalogique async adossé à l'API
│   ├── pages/         #   ↳ Login, Register, Genealogy
│   ├── components/    #   ↳ arbre, nœuds, fiches, modales, stats
│   └── hooks/         #   ↳ moteur de layout de l'arbre
│
└── server/            # Backend — Express 5 + Prisma + PostgreSQL
    ├── prisma/        #   ↳ schéma, migrations, seed
    └── src/
        ├── app.ts         # fabrique de l'app Express (testable)
        ├── config/env.ts  # variables d'env validées (zod)
        ├── middleware/     # auth JWT, propriété, gestion d'erreurs
        └── modules/        # auth · tree · person · relation · event · import
```

Le contrat d'API complet est documenté dans
[`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

### Modèle de données

`User → Tree → { Person, Relation, FamilyEvent }`. Chaque arbre appartient à un
utilisateur ; toutes les routes vérifient la **propriété** (accès à l'arbre
d'autrui ⇒ `404`). Les relations forment un graphe normalisé (`PARENT_CHILD`
orienté, `SPOUSE` non orienté) autorisant deux parents et les remariages.

## 🚀 Démarrage rapide (développement)

Prérequis : Node ≥ 20 et un PostgreSQL accessible.

```bash
# 1. Dépendances
npm install
npm install --prefix server

# 2. Configuration
cp .env.example .env                 # VITE_API_URL=http://localhost:4000
cp server/.env.example server/.env   # DATABASE_URL, JWT_SECRET, CORS_ORIGIN…

# 3. Base de données
npm run db:migrate                   # applique les migrations Prisma
npm run db:seed                      # (optionnel) compte démo : demo@example.com / demodemo

# 4. Lancer front + back ensemble
npm run dev:all                      # web → http://localhost:5173  ·  api → http://localhost:4000
```

Créez ensuite un compte via l'écran d'inscription : un arbre de démonstration
pré-rempli est automatiquement associé au nouvel utilisateur.

## 🐳 Docker

```bash
docker compose up --build
# frontend → http://localhost:8080   (nginx, proxy /api → backend)
# backend  → http://localhost:4000
# postgres → localhost:5432
```

Le service backend applique les migrations au démarrage.

## 🧪 Tests

```bash
npm test            # frontend + logique partagée (Vitest)         → 42 tests
npm run test:server # backend (Vitest + Supertest, base réelle)    → 8 tests
```

Les tests backend nécessitent une base PostgreSQL de test :

```bash
export DATABASE_URL='postgresql://genealogy:genealogy@localhost:5432/genealogy_test'
npm run db:deploy --prefix server   # migre la base de test
npm run test:server
```

## 🧰 Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` / `dev:server` / `dev:all` | Lancer le front / le back / les deux |
| `npm run build` | Build de production du frontend |
| `npm test` / `test:server` | Tests frontend / backend |
| `npm run typecheck` / `typecheck:server` | Vérification de types (front+shared / back) |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run verify` | Suite complète : format + lint + typecheck + tests |
| `npm run db:migrate` / `db:seed` / `db:generate` | Prisma (proxys vers `server/`) |

## 🎯 Fonctionnalités

- 🔐 Authentification (inscription / connexion JWT, mots de passe hachés bcrypt)
- 👪 Multi-arbres par utilisateur, isolés par propriétaire
- 🌳 Visualisation interactive (zoom, pan, mini-carte, alignement des couples)
- 👀 4 vues : Arbre, Liste, Statistiques, Chronologie
- 🔍 3 modes d'arbre : Complet, Ancêtres, Descendants
- ✅ 13 règles de validation appliquées **côté serveur** (source de vérité)
- 📁 Import / export GEDCOM 5.5.1 (import **atomique** avec remap d'ids)
- 🔒 Confidentialité (personnes privées masquables)
- 📸 Galerie photos par personne

## 📐 Conventions de codage

- **TypeScript strict** partout (`strict`, `noUnusedLocals`, `noUnusedParameters`…).
- **ESLint** (config plate) + **Prettier** (guillemets simples, points-virgules,
  virgules finales, 80 colonnes) — voir `eslint.config.js` et `.prettierrc.json`.
- **EditorConfig** pour une mise en forme homogène entre éditeurs.
- Logique métier **pure et partagée** dans `shared/` : aucune duplication entre
  front et back.
- **CI GitHub Actions** : format, lint, typecheck et tests (dont tests backend
  sur un PostgreSQL de service) à chaque push / PR.

---

*Généalogie propre, testée et documentée — prête à évoluer.*
