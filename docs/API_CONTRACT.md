# Contrat d'API — Arbre Généalogique

Base URL : `${VITE_API_URL}` (par défaut `http://localhost:4000`).
Toutes les routes sont préfixées par `/api`.
Corps et réponses en JSON UTF-8. Les types référencés (`Person`, `Relation`,
`FamilyEvent`, `AuthUser`, `Tree`, …) proviennent de `@shared/types`.

## Authentification

JWT porté par l'en-tête `Authorization: Bearer <token>`.
Toutes les routes hors `/api/health`, `/api/auth/register` et
`/api/auth/login` exigent un token valide.

| Méthode | Route | Corps | Réponse | Notes |
|--------|-------|-------|---------|-------|
| `POST` | `/api/auth/register` | `{ email, password, displayName }` | `201 AuthResponse` | crée l'utilisateur **et** un premier arbre de démo |
| `POST` | `/api/auth/login` | `{ email, password }` | `200 AuthResponse` | `401` si identifiants invalides |
| `GET` | `/api/auth/me` | — | `200 AuthUser` | utilisateur courant |

`AuthResponse = { token: string; user: AuthUser }`.

## Arbres

Toutes ces routes sont limitées aux arbres **possédés** par l'utilisateur
courant. Accès à un arbre d'autrui ⇒ `404` (on ne divulgue pas l'existence).

| Méthode | Route | Corps | Réponse |
|--------|-------|-------|---------|
| `GET` | `/api/trees` | — | `200 Tree[]` |
| `POST` | `/api/trees` | `{ name, description? }` | `201 Tree` |
| `GET` | `/api/trees/:treeId` | — | `200 Tree` |
| `PATCH` | `/api/trees/:treeId` | `{ name?, description? }` | `200 Tree` |
| `DELETE` | `/api/trees/:treeId` | — | `204` |
| `GET` | `/api/trees/:treeId/graph` | — | `200 GenealogyGraph` (`{ persons, relations, events }`) |

## Personnes (scopées à un arbre)

| Méthode | Route | Corps | Réponse |
|--------|-------|-------|---------|
| `POST` | `/api/trees/:treeId/persons` | `PersonInput` | `201 Person` |
| `PATCH` | `/api/trees/:treeId/persons/:id` | `Partial<PersonInput>` | `200 Person` |
| `DELETE` | `/api/trees/:treeId/persons/:id` | — | `204` (supprime en cascade ses relations et événements) |
| `POST` | `/api/trees/:treeId/persons/:id/photos` | `{ url, altText? }` | `201 Person` |
| `DELETE` | `/api/trees/:treeId/persons/:id/photos/:photoId` | — | `200 Person` |

## Relations (scopées à un arbre)

| Méthode | Route | Corps | Réponse |
|--------|-------|-------|---------|
| `POST` | `/api/trees/:treeId/relations` | `RelationInput` | `201 Relation` — `422` si une règle métier est violée |
| `DELETE` | `/api/trees/:treeId/relations/:id` | — | `204` |

La création de relation exécute `validateRelation` (couche `@shared`) côté
serveur ; en cas d'échec, réponse `422 { error, code: 'RELATION_INVALID' }`.

## Événements (scopés à un arbre)

| Méthode | Route | Corps | Réponse |
|--------|-------|-------|---------|
| `POST` | `/api/trees/:treeId/events` | `EventInput` | `201 FamilyEvent` |
| `DELETE` | `/api/trees/:treeId/events/:id` | — | `204` |

## Import GEDCOM (atomique)

| Méthode | Route | Corps | Réponse |
|--------|-------|-------|---------|
| `POST` | `/api/trees/:treeId/import` | `ImportPayload` (`{ persons, relations, events? }`) | `200 GenealogyGraph` |

L'import **remappe les ids** des personnes fournies vers des ids serveur et
réécrit `from`/`to`/`personId` en conséquence, dans une seule transaction.
Cela corrige le bug d'orphelins : les relations importées restent connectées.

## Format d'erreur

Toutes les erreurs suivent la même forme :

```json
{ "error": "message lisible", "code": "OPTIONAL_CODE" }
```

Codes HTTP : `400` (corps invalide), `401` (non authentifié),
`403` (interdit), `404` (introuvable), `409` (email déjà pris),
`422` (règle métier violée), `500` (erreur serveur).
