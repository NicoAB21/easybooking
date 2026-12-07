# EasyBooking

[![CI](https://github.com/NicoAB21/easybooking/actions/workflows/ci.yml/badge.svg)](https://github.com/NicoAB21/easybooking/actions/workflows/ci.yml)

Mini-application web de réservation de chambres à l'heure, support du projet **Test logiciel** (EFREI M1, M1-XDMFS-14 / DEV2-2).

**Équipe** : Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET

## Livrables

| Livrable | Emplacement |
|---|---|
| Plan de test complet | [docs/plan-de-test.md](docs/plan-de-test.md) · [PDF](docs/pdf/plan-de-test.pdf) |
| Fiche de tests + exports d'exécution + captures | [docs/fiche-de-tests.md](docs/fiche-de-tests.md) · [PDF](docs/pdf/fiche-de-tests.pdf), [docs/executions/](docs/executions/) |
| Code des tests automatisés | [tests/](tests/) : `unit/`, `integration/`, `security/`, `perf/`, `e2e/` |
| Rapport de synthèse qualité | [docs/rapport-qualite.md](docs/rapport-qualite.md) · [PDF](docs/pdf/rapport-qualite.pdf) |
| Spécification fonctionnelle | [docs/specification.md](docs/specification.md) |
| Documentation de l'API | [docs/api.md](docs/api.md) |
| Lien Git | https://github.com/NicoAB21/easybooking |

**90 cas de test** : 21 unitaires, 22 intégration, 21 sécurité, 12 performance, 14 E2E (le sujet exige au moins 4 types de 10 cas chacun).

## Fonctionnalités

- Créer un compte (validation de l'e-mail et du mot de passe), se connecter, rester connecté jusqu'à la déconnexion
- Voir les chambres en cartes, filtrer par capacité, équipement et créneau libre
- Réserver une chambre pour un créneau (date + heures, 8h-20h) avec récapitulatif et confirmation
- Consulter ses réservations à venir et passées, annuler une réservation à venir

## Lancer l'application

Prérequis : Node.js 22.

```bash
npm install
npm run dev          # http://localhost:3000
```

## Lancer les tests

```bash
npx playwright install chromium   # une fois, pour les tests E2E

npm test                  # unitaires + intégration + sécurité
npm run test:unit         # UT-01…21
npm run test:integration  # IT-01…22
npm run test:security     # SEC-01…21
npm run test:perf         # PERF-01…12 (≈ 90 s, serveur réel + autocannon)
npm run test:e2e          # E2E-01…14 (Playwright, captures dans docs/executions/captures/)
npm run test:coverage     # couverture (docs/executions/coverage/index.html)
npm run rapports          # tout exécuter, régénérer les exports, la fiche de tests et les PDF
npm run pdf               # régénérer seulement les PDF (docs/pdf/)
python3 scripts/mutation.py   # campagne de mutation (10 bugs injectés)
```

## Architecture

```text
public/              front HTML/CSS/JS sans framework (style inspiré de Booking)
src/rules.ts         règles métier pures : validation, créneaux, chevauchement, limiteur
src/db.ts            schéma SQLite + 10 chambres de démonstration
src/app.ts           API REST Express (sessions par cookie HttpOnly, sécurité, routes)
src/server.ts        point d'entrée
tests/               une suite par type de test
scripts/             génération de la fiche de tests, campagne de mutation
docs/                livrables
```

Stack : Node.js 22, Express 5, SQLite (better-sqlite3), bcrypt · Tests : Vitest, Supertest, autocannon, Playwright · CI : GitHub Actions.
