# 🌳 Arbre Généalogique — Version C (Consolidée)

Application web interactive de généalogie familiale, fusionnant le meilleur des versions A et B.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-61dafb)](https://react.dev/)
[![Ant Design](https://img.shields.io/badge/Ant_Design-6-0170fe)](https://ant.design/)
[![Tests](https://img.shields.io/badge/tests-42%20passed-success)](./tests)
[![Docker](https://img.shields.io/badge/Docker-ready-2496ed)](./docker-compose.yml)

---

## 🚀 Démarrage rapide

```bash
npm install
npm run dev        # → http://localhost:5173
```

## 🐳 Docker

```bash
docker compose up --build   # → http://localhost:8080
```

## 🧪 Tests

```bash
npm test            # 42 tests ✅
```

## 📊 Stack technique

| Couche | Technologie |
|--------|------------|
| **Frontend** | React 19 + TypeScript + Vite 7 |
| **UI** | Ant Design 6 + Tailwind CSS 4 |
| **Graphe** | React Flow (@xyflow/react) |
| **État** | Zustand + localStorage |
| **Validation** | 13 règles métier + formulaire |
| **GEDCOM** | Import/Export 5.5.1 complet |
| **Backend** | Express 5 + Prisma + PostgreSQL |
| **Tests** | Vitest (42 tests) |

## 🧬 Architecture

```
src/
├── types.ts              ← Modèle Person/Relation/FamilyEvent
├── data/demoData.ts      ← 21 personnes, 5 générations
├── api/client.ts         ← CRUD localStorage
├── store.ts              ← Zustand consolidé
├── utils/
│   ├── validation.ts     ← 13 règles (A) + formulaire (B)
│   ├── genealogy.ts      ← Navigation N-parents
│   └── gedcom.ts         ← GEDCOM 5.5.1 complet
├── hooks/useTreeLayout.ts ← Layout B + N-parents
└── components/
    ├── TreeView.tsx       ← 3 modes (complet/ancêtres/descendants)
    ├── PersonNode.tsx     ← Nœud personne
    ├── FamilyNode.tsx     ← Nœud union
    ├── PersonDetail.tsx   ← Drawer fiche
    ├── PersonModal.tsx    ← Formulaire création
    ├── RelationModal.tsx  ← Ajout relation
    └── StatsPanel.tsx     ← Statistiques
```

## 🎯 Fonctionnalités

- 🌳 Visualisation interactive (zoom, pan, mini-map)
- 👨‍👩‍👧‍👦 4 vues : Arbre, Liste, Stats, Chronologie
- 🔍 3 modes arbre : Complet, Ancêtres, Descendants
- ✅ 13 règles de validation (cycles, consanguinité, âges…)
- 📁 Import/Export GEDCOM 5.5.1
- 🔒 Confidentialité RGPD (personnes privées)
- 📸 Galerie photos par personne
- 💾 Persistance localStorage
- 🐳 Docker Compose (frontend + backend + PostgreSQL)

## 📋 Étude comparative

Voir [`docs/ETUDE_COMPARATIVE.md`](docs/ETUDE_COMPARATIVE.md) pour l'analyse détaillée des versions A et B et le plan de consolidation.

---

*Généré le 31 Mai 2026 — Arena.ai Agent Mode*
