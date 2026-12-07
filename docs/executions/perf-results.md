# Résultats de performance (07/12/2026 11:22:26, Node v22.9.0)

| ID | Scénario | Conn. | Requêtes | Req/s | Moy. (ms) | p97,5 (ms) | p99 (ms) | Erreurs / non-2xx | Note |
|---|---|---|---|---|---|---|---|---|---|
| PERF-01 | GET /api/rooms | 50 | 7060 | 1412 | 34.8 | 77 | 101 | 0 / 0 |  |
| PERF-02 | GET /api/rooms (filtres + créneau) | 50 | 5980 | 1196 | 41.15 | 83 | 104 | 0 / 0 |  |
| PERF-03 | GET /api/rooms (débit) | 100 | 7683 | 1537 | 64.31 | 142 | 202 | 0 / 0 |  |
| PERF-04 | GET /api/me | 50 | 12305 | 2462 | 19.8 | 36 | 48 | 0 / 0 |  |
| PERF-05 | GET /api/reservations (100 lignes) | 50 | 2860 | 572 | 85.99 | 144 | 163 | 0 / 0 |  |
| PERF-06 | POST /api/login (bcrypt) | 10 | 207 | 41 | 236.43 | 312 | 318 | 0 / 0 |  |
| PERF-07 | POST /api/register | 5 | 123 | 41 | 118.05 | 218 | 260 | 0 / 0 |  |
| PERF-08 | GET /rooms.html | 100 | 6535 | 1307 | 75.35 | 115 | 129 | 0 / 0 |  |
| PERF-09 | 20 réservations simultanées, même créneau | 20 | 20 | - | - | - | - | 0 / 0 | 1 acceptée(s), 19 conflit(s) en 28 ms |
| PERF-10 | 50 réservations simultanées, créneaux distincts | 50 | 50 | - | - | - | - | 0 / 0 | 50/50 acceptées en 54 ms |
| PERF-11 | Mixte : chambres + session + réservations | 50 | 12860 | 857 | 57.52 | 151 | 217 | 0 / 0 |  |
| PERF-12a | Vague 1 /api/rooms | 50 | 2691 | 538 | 92.26 | 242 | 419 | 0 / 0 |  |
| PERF-12b | Vague 2 /api/rooms | 50 | 1980 | 396 | 123.67 | 545 | 766 | 0 / 0 |  |
| PERF-12 | Stabilité mémoire | - | - | - | - | - | - | 0 / 0 | RSS 158 → 157 Mo ; p97,5 242 → 545 ms |
