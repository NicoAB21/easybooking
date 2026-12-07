# Résultats de performance (07/12/2026 10:51:36, Node v22.9.0)

| ID | Scénario | Conn. | Requêtes | Req/s | Moy. (ms) | p97,5 (ms) | p99 (ms) | Erreurs / non-2xx | Note |
|---|---|---|---|---|---|---|---|---|---|
| PERF-01 | GET /api/rooms | 50 | 1492 | 298 | 166.6 | 362 | 550 | 0 / 0 |  |
| PERF-02 | GET /api/rooms (filtres + créneau) | 50 | 980 | 196 | 235.86 | 1366 | 3566 | 0 / 0 |  |
| PERF-03 | GET /api/rooms (débit) | 100 | 1077 | 215 | 547.22 | 3078 | 4672 | 0 / 0 |  |
| PERF-04 | GET /api/me | 50 | 1115 | 372 | 274.07 | 2515 | 2619 | 0 / 0 |  |
| PERF-05 | GET /api/reservations (100 lignes) | 50 | 1093 | 219 | 222.6 | 545 | 3250 | 0 / 0 |  |
| PERF-06 | POST /api/login (bcrypt) | 10 | 91 | 18 | 523.49 | 841 | 895 | 0 / 0 |  |
| PERF-07 | POST /api/register | 5 | 52 | 17 | 265.43 | 443 | 594 | 0 / 0 |  |
| PERF-08 | GET /rooms.html | 100 | 1851 | 370 | 267.84 | 491 | 1162 | 0 / 0 |  |
| PERF-09 | 20 réservations simultanées, même créneau | 20 | 20 | - | - | - | - | 0 / 0 | 1 acceptée(s), 19 conflit(s) en 80 ms |
| PERF-10 | 50 réservations simultanées, créneaux distincts | 50 | 50 | - | - | - | - | 0 / 0 | 50/50 acceptées en 291 ms |
| PERF-11 | Mixte : chambres + session + réservations | 50 | 8450 | 563 | 88.64 | 197 | 234 | 0 / 0 |  |
| PERF-12a | Vague 1 /api/rooms | 50 | 4271 | 854 | 57.91 | 155 | 191 | 0 / 0 |  |
| PERF-12b | Vague 2 /api/rooms | 50 | 3525 | 705 | 76.25 | 187 | 1451 | 0 / 0 |  |
| PERF-12 | Stabilité mémoire | - | - | - | - | - | - | 0 / 0 | RSS 147 → 150 Mo ; p97,5 155 → 187 ms |
