# EasyBooking Constitution

## Core Principles

### I. Les tests sont le livrable (NON NÉGOCIABLE)
L'application sert de support : la note porte sur les tests. Chaque fonctionnalité DOIT être
couverte par au moins 4 types de tests (unitaires, intégration, performance, sécurité ; E2E en
bonus), avec **au moins 10 cas par type**. Chaque cas de test automatisé DOIT porter un
identifiant stable (ex. `UT-01`, `IT-07`, `PERF-03`, `SEC-10`, `E2E-02`) repris à l'identique
dans le plan de test, la fiche de tests et le rapport qualité.

### II. Traçabilité exigence → test
Chaque exigence fonctionnelle du sujet (inscription, connexion/session, liste et filtres des
chambres, réservation d'un créneau, mes réservations et annulation) DOIT être reliée à au moins
un cas de test. Une exigence sans test est considérée comme non livrée.

### III. Simplicité
L'application est la plus petite qui couvre le sujet : pas de dépendance, de couche ou
d'abstraction qui ne sert ni une exigence ni un test. Le code métier pur (validation, détection
de chevauchement de créneaux) est isolé dans des fonctions sans I/O pour être testable en
unitaire.

### IV. Sécurité par défaut
Mots de passe hashés (bcrypt), requêtes SQL paramétrées, échappement des sorties côté front,
routes protégées par authentification, un utilisateur ne voit et n'annule QUE ses propres
réservations. Chacune de ces règles DOIT avoir au moins un test de sécurité qui échoue si elle
est retirée.

### V. Exécution reproductible
`npm install` puis `npm test` DOIT suffire à lancer toute la suite sur une machine vierge, sans
Docker ni service externe (base SQLite en mémoire ou fichier temporaire pour les tests). Chaque
type de test a son script npm dédié et produit un export exploitable dans la fiche de tests
(rapport texte/HTML, captures Playwright).

## Stack et direction artistique

- **Back** : Node.js 22, Express, TypeScript, SQLite. API REST JSON documentée (OpenAPI).
- **Front** : HTML/CSS/JS servi par Express, sans framework.
- **Tests** : Vitest (unitaires), Vitest + Supertest (intégration, sécurité), autocannon
  (performance), Playwright (E2E et captures d'écran).
- **DA** : inspirée de Booking.com. Bandeau bleu nuit `#003580`, boutons bleus `#006ce4`,
  accents jaunes `#febb02`, fond clair, cartes de chambres avec photo, capacité et équipements,
  police système sans-serif. Inspiration seulement : pas de logo ni de nom Booking.

## Workflow d'équipe

- Équipe : Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET.
- Dépôt Git unique, branche `main` protégée par la règle : la suite de tests DOIT passer avant
  chaque merge.
- Commits conventionnels (`feat:`, `test:`, `docs:`, `fix:`, `chore:`).
- Livrables rangés dans `docs/` : `plan-de-test.md`, `fiche-de-tests.md`, `executions/`,
  `rapport-qualite.md`.
- Les fichiers spec-kit (`.specify/`, `.claude/`, `specs/`) sont des outils de travail et seront
  retirés avant le rendu.

## Governance

Cette constitution prime sur les autres pratiques du projet. Toute modification passe par une
mise à jour de ce fichier avec incrément de version (MAJOR : principe retiré ou redéfini ;
MINOR : principe ou section ajouté ; PATCH : reformulation). Chaque plan (`/speckit-plan`) DOIT
vérifier sa conformité aux principes I à V.

**Version**: 1.0.0 | **Ratified**: 2026-12-07 | **Last Amended**: 2026-12-07
