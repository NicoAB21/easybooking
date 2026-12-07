# Research: EasyBooking MVP

## Base de données : better-sqlite3
- **Decision**: SQLite via better-sqlite3 **v12** (API synchrone). La v13 provoque une erreur de segmentation sur Node 22.9 (constaté à l’installation), d’où la version figée.
- **Rationale**: aucun serveur à lancer ; l'API synchrone rend la vérification de
  chevauchement + insertion atomique dans le processus Node (pas d'entrelacement possible entre
  deux requêtes), ce qui garantit SC-003 sans verrou applicatif. Une transaction `IMMEDIATE`
  protège en plus contre plusieurs processus.
- **Alternatives**: `node:sqlite` (encore expérimental sur Node 22.9, drapeau requis),
  PostgreSQL/MongoDB (Docker nécessaire, contraire au principe V).

## Sessions : jeton aléatoire stocké en base + cookie HttpOnly
- **Decision**: à la connexion, `crypto.randomBytes(32)` → table `sessions` (expiration 24 h),
  envoyé dans un cookie `sid` `HttpOnly; SameSite=Strict; Path=/`.
- **Rationale**: déconnexion réellement effective (ligne supprimée), jeton inaccessible au JS
  (limite l'impact d'un XSS), SameSite=Strict bloque le CSRF basique. Aucune dépendance.
- **Alternatives**: JWT en localStorage (non révocable, lisible par un script injecté),
  express-session (dépendance inutile).

## Hash des mots de passe : bcryptjs, coût 10
- **Decision**: bcryptjs (pur JS, pas de compilation).
- **Rationale**: standard reconnu, sel intégré. Coût 10 ≈ 60-80 ms par hash : acceptable et
  mesuré dans les tests de performance de la connexion.
- **Alternatives**: `crypto.scrypt` (stdlib, valable, mais bcrypt est plus attendu en cours),
  bcrypt natif (compilation).

## Limitation des tentatives de connexion
- **Decision**: compteur en mémoire par IP (10 échecs / 60 s → 429).
- **Rationale**: quelques lignes, testable en unitaire et en sécurité.
- **Alternatives**: express-rate-limit (dépendance pour 15 lignes).
  Limite connue : compteur perdu au redémarrage, non partagé entre instances.

## En-têtes de sécurité
- **Decision**: middleware maison : `Content-Security-Policy: default-src 'self'`,
  `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`,
  suppression de `X-Powered-By`.
- **Alternatives**: helmet (dépendance, plus d'en-têtes que nécessaire).

## Front sans framework
- **Decision**: pages HTML statiques + un `app.js` commun utilisant `fetch` et `textContent`.
- **Rationale**: le sujet ne note pas le front ; `textContent` est une défense XSS simple à
  démontrer.

## Tests de performance : autocannon piloté par Vitest
- **Decision**: chaque cas PERF lance autocannon contre un serveur réel démarré sur un port
  libre, puis vérifie des seuils (p95/p99, erreurs, débit).
- **Rationale**: un seul lanceur (Vitest), résultats exportables en JSON/JUnit.
- **Alternatives**: k6 (binaire externe à installer), JMeter (lourd).

## Photos des chambres
- **Decision**: illustrations SVG locales générées (dégradé + pictogramme), pas d'images
  distantes.
- **Rationale**: CSP `default-src 'self'` et tests E2E hors ligne.
