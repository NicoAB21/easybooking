# Contrat API EasyBooking

Toutes les routes sont sous `/api`, en JSON. Erreurs : `{ "error": "message lisible" }`.
Authentification : cookie `sid` posé par `POST /api/login`. Les routes 🔒 renvoient `401` sans
session valide.

| Méthode | Route | Entrée | Succès | Erreurs |
|---|---|---|---|---|
| POST | `/api/register` | `{ username, email, password }` | `201 { id, username, email }` | `400` validation, `409` e-mail déjà utilisé |
| POST | `/api/login` | `{ email, password }` | `200 { id, username, email }` + cookie | `400`, `401` identifiants, `429` trop de tentatives |
| POST | `/api/logout` 🔒 | — | `204`, cookie effacé | `401` |
| GET | `/api/me` 🔒 | — | `200 { id, username, email }` | `401` |
| GET | `/api/rooms` 🔒 | query `minCapacity`, `equipment`, `date`, `start`, `end` | `200 [{ id, name, capacity, equipment[], image, inService, available }]` | `400` filtre invalide, `401` |
| GET | `/api/rooms/:id` 🔒 | — | `200 { …room, bookedSlots: [{start,end}] }` (query `date`) | `404`, `401` |
| POST | `/api/reservations` 🔒 | `{ roomId, date, start, end }` | `201 { id, roomId, roomName, date, start, end, status }` | `400` créneau invalide, `404` chambre, `409` conflit / hors service, `401` |
| GET | `/api/reservations` 🔒 | — | `200 { upcoming: [...], past: [...] }` | `401` |
| DELETE | `/api/reservations/:id` 🔒 | — | `204` | `404` inexistante ou d'un autre, `409` passée/déjà annulée, `401` |

Notes :
- Sans créneau : toutes les chambres, `available = inService`. Avec `date`+`start`+`end` : seulement les chambres en service et libres sur ce créneau (FR-013).
- `user_id` n'est jamais lu depuis le corps : il vient de la session.
- Corps JSON limité à 10 ko (`413` au-delà).
