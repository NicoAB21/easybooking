# Quickstart: EasyBooking MVP

## Prérequis
Node.js 22, npm. Pour l'E2E : `npx playwright install chromium`.

## Lancer
```bash
npm install
npm run dev        # http://localhost:3000
```

## Valider
| Commande | Attendu |
|---|---|
| `npm run test:unit` | UT-01… tous verts |
| `npm run test:integration` | IT-01… tous verts |
| `npm run test:security` | SEC-01… tous verts |
| `npm run test:perf` | PERF-01… seuils respectés |
| `npm run test:e2e` | E2E-01… verts, captures dans `docs/executions/captures/` |
| `npm test` | les 4 suites Vitest |

## Scénario manuel
1. S'inscrire sur `/register.html`, se connecter.
2. Filtrer « capacité ≥ 4 » + date de demain 10h-12h, réserver une chambre, confirmer.
3. Ouvrir « Mes réservations » : la réservation est dans « À venir » ; l'annuler.

Détails : [contracts/api.md](contracts/api.md), [data-model.md](data-model.md).
