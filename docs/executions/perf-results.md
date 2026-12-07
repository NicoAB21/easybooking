# Résultats de performance (07/12/2026 11:55:58, Node v22.9.0)

| ID | Scénario | Conn. | Requêtes | Req/s | Moy. (ms) | p97,5 (ms) | p99 (ms) | Erreurs / non-2xx | Note |
|---|---|---|---|---|---|---|---|---|---|
| PERF-01 | GET /api/rooms | 50 | 15315 | 3063 | 15.81 | 30 | 37 | 0 / 0 |  |
| PERF-02 | GET /api/rooms (filtres + créneau) | 50 | 14293 | 2859 | 16.98 | 31 | 38 | 0 / 0 |  |
| PERF-03 | GET /api/rooms (débit) | 100 | 16323 | 3265 | 30.08 | 58 | 70 | 0 / 0 |  |
| PERF-04 | GET /api/me | 50 | 20063 | 4013 | 11.94 | 22 | 26 | 0 / 0 |  |
| PERF-05 | GET /api/reservations (100 lignes) | 50 | 3214 | 643 | 76.66 | 171 | 193 | 0 / 0 |  |
| PERF-06 | POST /api/login (bcrypt) | 10 | 232 | 46 | 210.22 | 280 | 285 | 0 / 0 |  |
| PERF-07 | POST /api/register | 5 | 119 | 40 | 122.66 | 249 | 254 | 0 / 0 |  |
| PERF-08 | GET /rooms.html | 100 | 9107 | 1822 | 54.3 | 84 | 105 | 0 / 0 |  |
| PERF-09 | 20 réservations simultanées, même créneau | 20 | 20 | - | - | - | - | 0 / 0 | 1 acceptée(s), 19 conflit(s) en 22 ms |
| PERF-10 | 50 réservations simultanées, créneaux distincts | 50 | 50 | - | - | - | - | 0 / 0 | 50/50 acceptées en 41 ms |
| PERF-11 | Mixte : chambres + session + réservations | 50 | 22845 | 1523 | 32.29 | 75 | 93 | 0 / 0 |  |
| PERF-12a | Vague 1 /api/rooms | 50 | 10570 | 2114 | 23.11 | 40 | 51 | 0 / 0 |  |
| PERF-12b | Vague 2 /api/rooms | 50 | 11482 | 2297 | 21.23 | 43 | 49 | 0 / 0 |  |
| PERF-12 | Stabilité mémoire | - | - | - | - | - | - | 0 / 0 | RSS 161 → 162 Mo ; p97,5 40 → 43 ms |
