# Documentation de l'API EasyBooking

L'application est un seul serveur Node.js (Express) qui sert à la fois :
- les **pages** du front (`public/` : HTML, CSS, `app.js`) ;
- une **API REST JSON** sous `/api`, appelée par `app.js` avec `fetch`.

```text
Navigateur                                   Serveur Express                    SQLite
┌──────────────────────┐   GET /rooms.html   ┌───────────────────────┐
│ rooms.html + app.js  │ ──────────────────► │ express.static        │
│                      │                     │                       │
│ fetch('/api/rooms')  │ ──── JSON ────────► │ auth (cookie sid)     │ ──► sessions
│  + cookie sid auto   │ ◄─── JSON ───────── │ route /api/rooms      │ ──► rooms, reservations
└──────────────────────┘                     └───────────────────────┘
```

## Conventions

| Élément | Règle |
|---|---|
| Format | Requêtes et réponses en JSON (`Content-Type: application/json`), corps limité à 10 ko |
| Erreurs | Code HTTP + `{ "error": "message lisible en français" }`, jamais de trace technique |
| Session | Cookie `sid` posé par `POST /api/login` : `HttpOnly; SameSite=Strict; Path=/; Max-Age=86400` (+ `Secure` en production) |
| Routes 🔒 | Exigent une session valide, sinon `401` |
| Identité | L'utilisateur vient **toujours** de la session, jamais du corps de la requête |
| Heures | Entiers de 8 à 20 (heures pleines), dates `AAAA-MM-JJ`, fuseau du serveur |

## Comment le front utilise l'API

`public/app.js` contient une seule fonction d'accès réseau :

```js
async function api(method, url, body) {
  const res = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {},
                                 body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  // 401 sur une route protégée → retour à la page de connexion
  // autre erreur → exception avec le message { error } du serveur, affiché dans un bandeau
}
```

| Page | Au chargement | Actions de l'utilisateur |
|---|---|---|
| `index.html` (connexion) | `GET /api/me` : si déjà connecté → `rooms.html` | `POST /api/login` puis redirection |
| `register.html` | — | `POST /api/register`, message de succès, redirection vers la connexion |
| `rooms.html` | `GET /api/me`, `GET /api/rooms` | Filtres → `GET /api/rooms?…` ; « Réserver » → `GET /api/rooms/:id?date=` (créneaux pris) puis, après le récapitulatif, `POST /api/reservations` |
| `reservations.html` | `GET /api/reservations` | « Annuler » + confirmation → `DELETE /api/reservations/:id` puis rechargement de la liste |
| Toutes (connecté) | — | « Se déconnecter » → `POST /api/logout` |

Les données reçues sont insérées dans la page avec `textContent` uniquement : un texte contenant du HTML s'affiche tel quel et n'est jamais exécuté.

## Routes

### `POST /api/register` — créer un compte

```json
{ "username": "nicolas", "email": "nico@efrei.fr", "password": "azerty123" }
```

| Code | Corps | Cas |
|---|---|---|
| 201 | `{ "id": 1, "username": "nicolas", "email": "nico@efrei.fr" }` | Compte créé (e-mail mis en minuscules) |
| 400 | `{ "error": "L'adresse e-mail n'est pas valide" }` | Nom 3-30 car., e-mail valide, mot de passe 8-72 car. avec lettre + chiffre |
| 409 | `{ "error": "Cet e-mail est déjà utilisé" }` | E-mail existant (insensible à la casse) |

### `POST /api/login` — se connecter

```json
{ "email": "nico@efrei.fr", "password": "azerty123" }
```

| Code | Corps | Cas |
|---|---|---|
| 200 | `{ "id": 1, "username": "nicolas", "email": "nico@efrei.fr" }` + `Set-Cookie: sid=…` | Identifiants corrects |
| 400 | `{ "error": "E-mail et mot de passe requis" }` | Champ manquant ou non textuel |
| 401 | `{ "error": "E-mail ou mot de passe incorrect" }` | Même message que l'e-mail existe ou non |
| 429 | `{ "error": "Trop de tentatives, réessayez dans une minute" }` | Plus de 10 tentatives par minute sur le même compte depuis la même IP |

### `POST /api/logout` 🔒 — se déconnecter
`204`, session supprimée en base et cookie effacé (`Max-Age=0`).

### `GET /api/me` 🔒 — utilisateur connecté
`200 { "id", "username", "email" }`.

### `GET /api/rooms` 🔒 — liste et filtres

| Paramètre | Exemple | Effet |
|---|---|---|
| `minCapacity` | `4` | Capacité ≥ 4 (entier ≥ 1, sinon 400) |
| `equipment` | `wifi,vue` | Toutes les valeurs requises (`wifi`, `tv`, `clim`, `bureau`, `baignoire`, `vue`) |
| `date`, `start`, `end` | `2026-12-15`, `10`, `12` | Les trois ensemble : seulement les chambres en service **libres** sur ce créneau |

```json
[{ "id": 6, "name": "Suite Panorama", "capacity": 4, "equipment": ["wifi", "tv", "clim", "vue", "baignoire"],
   "image": "/img/room-6.svg", "inService": true, "available": true }]
```

### `GET /api/rooms/:id?date=AAAA-MM-JJ` 🔒 — détail
`200` : la chambre + `bookedSlots: [{ "start": 10, "end": 12 }]` (créneaux réservés ce jour-là). `404` si inconnue.

### `POST /api/reservations` 🔒 — réserver

```json
{ "roomId": 6, "date": "2026-12-15", "start": 10, "end": 12 }
```

| Code | Corps | Cas |
|---|---|---|
| 201 | `{ "id": 7, "roomId": 6, "roomName": "Suite Panorama", "date": "2026-12-15", "start": 10, "end": 12, "status": "active" }` | Créneau libre |
| 400 | `{ "error": "Impossible de réserver un créneau passé" }` | Date invalide, heures hors 8-20, fin ≤ début, créneau passé ou commencé |
| 404 | `{ "error": "Chambre introuvable" }` | `roomId` inconnu |
| 409 | `{ "error": "Chambre déjà réservée sur ce créneau" }` / `"Cette chambre est hors service"` | Chevauchement (même en cas de requêtes simultanées) ou chambre hors service |

La vérification de disponibilité et l'insertion se font dans une **transaction SQLite `IMMEDIATE`** : deux demandes simultanées pour le même créneau donnent une seule réservation (testé par PERF-09).

### `GET /api/reservations` 🔒 — mes réservations

```json
{ "upcoming": [{ "id": 7, "roomName": "Suite Panorama", "date": "2026-12-15", "start": 10, "end": 12, "status": "active", "roomId": 6 }],
  "past": [] }
```
Seulement les réservations actives de l'utilisateur connecté. `upcoming` trié par date croissante, `past` du plus récent au plus ancien.

### `DELETE /api/reservations/:id` 🔒 — annuler

| Code | Cas |
|---|---|
| 204 | Réservation à venir de l'utilisateur, annulée (le créneau redevient libre) |
| 404 | Inexistante **ou appartenant à un autre utilisateur** (on ne révèle pas son existence) |
| 409 | Déjà annulée ou passée |

## En-têtes de sécurité (toutes les réponses)

`Content-Security-Policy: default-src 'self'; img-src 'self' data:; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`. L'en-tête `X-Powered-By` est supprimé.
