# Implementation Plan: EasyBooking MVP

**Branch**: `001-easybooking-mvp` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

## Summary

Mini-application de réservation de chambres à l'heure : API REST Express + SQLite, front
HTML/CSS/JS servi par le même serveur, DA inspirée de Booking. L'effort principal porte sur 5
suites de tests automatisés (unitaires, intégration, sécurité, performance, E2E), chacune ≥ 10
cas, dont les exports alimentent la fiche de tests et le rapport qualité.

## Technical Context

**Language/Version**: TypeScript 5 sur Node.js 22 (exécuté par `tsx`, pas d'étape de build)
**Primary Dependencies**: Express 5, better-sqlite3, bcryptjs
**Storage**: SQLite (fichier `data/easybooking.db` en dev, `:memory:` en test)
**Testing**: Vitest (+ coverage v8), Supertest, autocannon, Playwright (Chromium)
**Target Platform**: Serveur Node local, navigateur desktop récent
**Project Type**: Application web monolithique (API + fichiers statiques)
**Performance Goals**: p95 < 300 ms sur `GET /api/rooms` à 50 connexions ; ≥ 100 req/s sans erreur
**Constraints**: zéro double réservation sous concurrence ; `npm test` sans service externe
**Scale/Scope**: démo, ~10 chambres, quelques dizaines d'utilisateurs

## Constitution Check

| Principe | Vérification | Statut |
|---|---|---|
| I. Tests = livrable | 5 suites, ≥ 10 cas chacune, IDs `UT/IT/SEC/PERF/E2E-xx` dans les noms de tests | ✅ |
| II. Traçabilité | Matrice FR → cas de test dans `docs/plan-de-test.md` | ✅ |
| III. Simplicité | 1 seul serveur, pas de framework front, logique pure dans `src/rules.ts` | ✅ |
| IV. Sécurité | bcrypt, SQL paramétré, `textContent` côté front, CSP, sessions serveur révocables, contrôle propriétaire | ✅ |
| V. Reproductible | `createApp(db)` injecte une base `:memory:` ; scripts npm par type de test | ✅ |

Re-vérifié après la phase 1 : aucun écart.

## Project Structure

### Documentation (this feature)

```text
specs/001-easybooking-mvp/
├── plan.md  research.md  data-model.md  quickstart.md
├── contracts/api.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── rules.ts      # fonctions pures : validation, créneaux, chevauchement
├── db.ts         # ouverture SQLite, schéma, jeu de démo
├── app.ts        # createApp(db) : routes Express, auth, sécurité
└── server.ts     # point d'entrée (port 3000)
public/           # index.html, rooms.html, reservations.html, register.html, app.js, style.css
tests/
├── unit/         # UT-xx  (Vitest, rules.ts)
├── integration/  # IT-xx  (Vitest + Supertest)
├── security/     # SEC-xx (Vitest + Supertest)
├── perf/         # PERF-xx (Vitest + autocannon, serveur réel)
└── e2e/          # E2E-xx (Playwright, captures dans docs/executions/captures)
docs/             # plan-de-test, fiche-de-tests, rapport-qualite, api, executions/
```

**Structure Decision**: un seul paquet npm ; `app.ts` regroupe les routes (≈ 200 lignes) car
découper en contrôleurs/services n'apporterait rien aux tests.

## Complexity Tracking

Aucune violation à justifier.
