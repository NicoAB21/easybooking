# Data Model: EasyBooking MVP

## users
| Champ | Type | Règles |
|---|---|---|
| id | INTEGER PK | auto |
| username | TEXT | 3-30 caractères (FR-001) |
| email | TEXT UNIQUE | format valide, stocké en minuscules sans espaces (FR-002, FR-004) |
| password_hash | TEXT | bcrypt, jamais renvoyé (FR-009) |
| created_at | TEXT | ISO 8601 |

## sessions
| Champ | Type | Règles |
|---|---|---|
| token | TEXT PK | 64 caractères hex aléatoires |
| user_id | INTEGER FK → users | |
| expires_at | INTEGER | epoch ms, création + 24 h (FR-007) |

## rooms
| Champ | Type | Règles |
|---|---|---|
| id | INTEGER PK | |
| name | TEXT | |
| capacity | INTEGER | ≥ 1 |
| equipment | TEXT | liste séparée par des virgules (`wifi,tv,clim,bureau,baignoire,vue`) |
| image | TEXT | chemin d'une illustration locale |
| in_service | INTEGER | 1 = en service, 0 = hors service (FR-018) |

Jeu de démo : 10 chambres, capacités 1 à 8, une hors service.

## reservations
| Champ | Type | Règles |
|---|---|---|
| id | INTEGER PK | |
| user_id | INTEGER FK → users | |
| room_id | INTEGER FK → rooms | |
| date | TEXT | `YYYY-MM-DD` |
| start_hour | INTEGER | 8-19 |
| end_hour | INTEGER | 9-20, > start_hour, durée ≤ 12 (FR-014) |
| status | TEXT | `active` \| `cancelled` |
| created_at | TEXT | ISO 8601 |

**Invariant** : pour une même `room_id` et `date`, deux réservations `active` vérifient
`a.end_hour <= b.start_hour OR b.end_hour <= a.start_hour` (FR-016).

**Transitions** : `active` → `cancelled` (seulement si à venir et propriétaire, FR-020/021).
Pas de retour arrière.

**Passée / à venir** : une réservation est passée si `date + end_hour` ≤ maintenant.
