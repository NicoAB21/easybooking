# Tasks: EasyBooking MVP

**Input**: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md), [contracts/api.md](contracts/api.md)

## Phase 1: Setup
- [ ] T001 Initialiser npm, TypeScript, scripts par type de test dans `package.json`
- [ ] T002 Configs Vitest (`vitest.config.ts`) et Playwright (`playwright.config.ts`)
- [ ] T003 [P] CI GitHub Actions `.github/workflows/ci.yml`

## Phase 2: Foundational
- [ ] T004 `src/rules.ts` : validation (username, email, mot de passe), créneaux, chevauchement, rate limiter
- [ ] T005 `src/db.ts` : schéma + jeu de démo (10 chambres)
- [ ] T006 `src/app.ts` : `createApp(db)`, JSON 10 ko, en-têtes de sécurité, middleware session
- [ ] T007 [P] `public/style.css` + `public/app.js` (DA Booking, fetch, garde de session)

## Phase 3: US1 Compte et session (P1)
- [ ] T008 Routes register / login / logout / me
- [ ] T009 [P] Pages `index.html` (connexion) et `register.html`

## Phase 4: US2 Chambres (P1)
- [ ] T010 Routes `GET /api/rooms` (filtres) et `GET /api/rooms/:id`
- [ ] T011 [P] Page `rooms.html` (cartes + filtres) + illustrations SVG

## Phase 5: US3 Réservation (P1)
- [ ] T012 Route `POST /api/reservations` (transaction, conflit 409)
- [ ] T013 Modale de choix du créneau + confirmation dans `rooms.html`

## Phase 6: US4 Mes réservations (P2)
- [ ] T014 Routes `GET /api/reservations`, `DELETE /api/reservations/:id`
- [ ] T015 [P] Page `reservations.html` (à venir / passées, annulation)

## Phase 7: Tests (≥ 10 cas par type)
- [ ] T016 [P] `tests/unit/rules.test.ts` — UT-01…
- [ ] T017 [P] `tests/integration/*.test.ts` — IT-01…
- [ ] T018 [P] `tests/security/security.test.ts` — SEC-01…
- [ ] T019 [P] `tests/perf/perf.test.ts` — PERF-01…
- [ ] T020 [P] `tests/e2e/*.spec.ts` — E2E-01… + captures

## Phase 8: Livrables
- [ ] T021 `docs/api.md` (documentation API, FR-024)
- [ ] T022 `docs/plan-de-test.md` (stratégie, matrice FR → tests, critères)
- [ ] T023 Exécutions : exports JUnit/JSON, couverture, captures dans `docs/executions/`
- [ ] T024 `docs/fiche-de-tests.md` (tableau de tous les cas avec résultat)
- [ ] T025 `docs/rapport-qualite.md` (synthèse, métriques, anomalies, recommandations)
- [ ] T026 README final ; retrait de spec-kit avant rendu (sur accord de l'équipe)
