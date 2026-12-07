# Plan de test — EasyBooking

| | |
|---|---|
| **Projet** | EasyBooking, application web de réservation de chambres (EFREI M1, module Test logiciel) |
| **Équipe** | Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET |
| **Version du plan** | 1.0, décembre 2026 |
| **Dépôt** | https://github.com/NicoAB21/easybooking |
| **Documents liés** | [Sujet](sujet/sujet-easybooking.docx) · [Spécification](specification.md) · [Documentation API](api.md) · [Fiche de tests](fiche-de-tests.md) · [Rapport qualité](rapport-qualite.md) |

## 1. Objet

Ce plan définit **quoi tester, comment, avec quels outils et selon quels critères** pour valider l'application EasyBooking. Il couvre **5 types de tests** (le sujet en exige au moins 4) avec **au moins 10 cas chacun** :

| Type | Cas | Outil | Ce qu'on vérifie |
|---|---|---|---|
| Unitaires (UT) | 21 | Vitest | Les règles métier isolées : validation, créneaux, chevauchement, limiteur |
| Intégration (IT) | 22 | Vitest + Supertest | L'API complète (routes + base SQLite réelle en mémoire) |
| Sécurité (SEC) | 21 | Vitest + Supertest | Injections, XSS, authentification, sessions, contrôle d'accès, robustesse HTTP |
| Performance (PERF) | 12 | autocannon + Vitest | Temps de réponse et débit sous charge, concurrence, endurance, mémoire |
| Bout en bout (E2E) | 14 | Playwright (Chromium) | Les parcours utilisateur dans un vrai navigateur, avec captures d'écran |
| **Total** | **90** | | |

Chaque cas a un **identifiant unique** (`UT-01`, `SEC-15`…) qui figure dans le nom du test automatisé, dans ce plan, dans la fiche de tests et dans le rapport qualité.

## 2. Périmètre

### 2.1 Fonctionnalités testées (exigences du sujet)

| Réf. | Fonctionnalité | Exigences ([spécification](specification.md)) |
|---|---|---|
| F1 | Créer un compte : nom, e-mail, mot de passe, validation, messages de succès/erreur | FR-001 à FR-005 |
| F2 | Connexion, session maintenue jusqu'à la déconnexion, déconnexion | FR-006 à FR-010 |
| F3 | Liste des chambres (cartes) et filtres capacité / équipement / créneau | FR-011 à FR-013 |
| F4 | Réservation d'une chambre pour un créneau, vérification de disponibilité, confirmation | FR-014 à FR-018 |
| F5 | Mes réservations (à venir / passées) et annulation | FR-019 à FR-021 |
| F6 | Interface claire, affichage sûr des données, API documentée | FR-022 à FR-024 |

### 2.2 Hors périmètre

- Compatibilité multi-navigateurs (seul Chromium est testé) et affichage mobile.
- Accessibilité complète (RGAA) : seuls les libellés de formulaires sont exploités par les sélecteurs Playwright.
- Tests d'utilisabilité avec de vrais utilisateurs.
- Déploiement en production, HTTPS (le cookie `Secure` est testé comme option, SEC-13).
- Fonctions absentes du sujet : paiement, e-mails, réinitialisation de mot de passe, administration des chambres.

## 3. Stratégie de test

### 3.1 Pyramide des tests

```text
              ▲  E2E (14)           lents, proches de l'utilisateur, captures d'écran
             ▲▲▲  Intégration (22)  API + base réelle, un test = une requête HTTP
           ▲▲▲▲▲▲  Unitaires (21)   très rapides (< 100 ms la suite), fonctions pures
   + transverses : Sécurité (21) au niveau API · Performance (12) sur serveur réel
```

Les règles métier sont isolées dans `src/rules.ts` (fonctions pures, sans base ni réseau) pour être testées en unitaire de façon exhaustive ; l'intégration vérifie leur branchement dans l'API ; l'E2E vérifie quelques parcours de bout en bout.

### 3.2 Techniques de conception des cas

| Technique | Application | Exemples |
|---|---|---|
| **Classes d'équivalence** | Entrées valides / invalides regroupées par comportement | E-mails invalides (UT-06), dates invalides (UT-12) |
| **Valeurs limites** | Tester juste avant, sur et juste après chaque borne | Nom 2/3/30/31 car. (UT-04/05), mot de passe 7/8 et 72/73 car. (UT-07/09), heures 7/8 et 20/21 (UT-14) |
| **Table de décision** | Combinaison de conditions sur le chevauchement | Partiel, inclus, identique, adjacent, disjoint (UT-17/18) |
| **Transitions d'état** | Cycle de vie session et réservation | Session : connecté → déconnecté / expiré (IT-06, SEC-11/12) ; réservation : active → annulée, pas de retour (IT-18/19) |
| **Tests négatifs** | Chaque erreur prévue par la spec a son cas | 400, 401, 404, 409, 413, 429 |
| **Tests de concurrence** | Requêtes simultanées sur une même ressource | Double réservation (PERF-09), doublon d'inscription (IT-22), force brute en rafale (SEC-21) |
| **Attaques connues (OWASP Top 10)** | Injection, XSS, contrôle d'accès, authentification | SEC-01 à SEC-21 |
| **Tests de mutation** | Vérifier que les tests détectent de vrais bugs | 10 bugs injectés par `scripts/mutation.py` (§ 9) |

### 3.3 Données de test

- **Chambres** : jeu de démonstration fixe de 10 chambres (capacités 1 à 8, équipements variés, 1 hors service), recréé à chaque test.
- **Utilisateurs** : créés par chaque test avec un e-mail unique (`prefixe.<horodatage>.<n>@test.fr`), mot de passe `Motdepasse1`.
- **Dates** : relatives au jour d'exécution (demain, J+3…) pour l'API ; horloge figée (12/01/2026 09:30) pour les tests unitaires ; horloge injectable dans l'application pour tester l'expiration de session.
- **Réservations passées** : insérées directement en base, car l'API refuse (à juste titre) de créer une réservation dans le passé.

### 3.4 Isolation

- UT/IT/SEC : chaque test crée une application neuve sur une **base SQLite en mémoire** (`createApp(openDb(':memory:'))`) → aucun effet de bord entre tests.
- PERF : serveur réel lancé **dans un processus séparé** sur un port libre, avec une base fichier temporaire, pour que le générateur de charge ne fausse pas les mesures.
- E2E : serveur lancé par Playwright avec une base en mémoire neuve à chaque exécution.

## 4. Environnement et outils

| Élément | Choix |
|---|---|
| Application | Node.js 22, Express 5, SQLite (better-sqlite3 12), bcrypt (coût 10) |
| Poste local | Windows 11 + WSL2 Ubuntu, 8 cœurs, 10 Go RAM |
| Intégration continue | GitHub Actions (`.github/workflows/ci.yml`), Ubuntu, à chaque push sur `main` |
| Outils | Vitest 4 (+ couverture v8), Supertest, autocannon, Playwright (Chromium) |

### Commandes

| Commande | Effet |
|---|---|
| `npm test` | Unitaires + intégration + sécurité |
| `npm run test:unit` / `test:integration` / `test:security` / `test:perf` / `test:e2e` | Un type de test |
| `npm run test:coverage` | Couverture de code (rapport HTML dans `docs/executions/coverage/`) |
| `npm run rapports` | Tout exécuter et régénérer les exports + la fiche de tests |
| `python3 scripts/mutation.py` | Campagne de mutation |

## 5. Critères

| Critère | Définition |
|---|---|
| **Entrée** | Le code compile (`npm run typecheck`), l'application démarre, la base de démo est chargée |
| **Sortie (validation)** | 100 % des cas UT, IT, SEC et E2E réussis ; cas PERF réussis en CI ; couverture des lignes ≥ 90 % ; toutes les exigences FR-001 à FR-024 couvertes (§ 7) ; aucune anomalie bloquante ou majeure ouverte |
| **Suspension** | L'application ne démarre pas, ou plus de 20 % des cas d'une suite échouent pour une même cause → on corrige avant de continuer |
| **Reprise** | Correctif livré, suite complète relancée |

**Gravité des anomalies** : *bloquante* (fonction principale inutilisable ou faille de sécurité exploitable), *majeure* (fonction dégradée, contournement possible), *mineure* (défaut visuel ou de confort).

## 6. Risques et priorités

| Risque produit | Impact | Probabilité | Priorité | Couvert par |
|---|---|---|---|---|
| Double réservation d'un même créneau | Fort | Moyenne | **P1** | UT-17/18, IT-10/14, PERF-09, E2E-10 |
| Accès aux réservations d'un autre utilisateur | Fort | Moyenne | **P1** | SEC-15/16 |
| Vol de compte (force brute, session, injection) | Fort | Moyenne | **P1** | SEC-01, SEC-05, SEC-08 à SEC-14, SEC-21 |
| Mot de passe exposé | Fort | Faible | **P1** | SEC-06/07 |
| Injection de script (XSS) | Fort | Moyenne | **P1** | SEC-04, E2E-13 |
| Réservation dans le passé ou hors horaires | Moyen | Moyenne | P2 | UT-11 à UT-16, IT-15 |
| Lenteur sous charge | Moyen | Moyenne | P2 | PERF-01 à PERF-12 |
| Filtres incorrects | Moyen | Faible | P3 | IT-08 à IT-11, E2E-07/11 |
| Défaut d'affichage | Faible | Moyenne | P3 | E2E-01 à E2E-14 (captures) |

| Risque projet | Mesure |
|---|---|
| Mesures de performance faussées par un poste chargé | Exécution de référence en CI sur une machine dédiée ; seuils avec marge |
| Tests instables (dates, concurrence) | Horloge injectable, dates relatives, base neuve par test |
| Tests qui passent sans rien vérifier | Campagne de mutation (§ 9) |

## 7. Matrice de traçabilité exigences → tests

| Exigence | Description courte | UT | IT | SEC | PERF | E2E |
|---|---|---|---|---|---|---|
| FR-001 | Inscription nom / e-mail / mot de passe | 03, 04, 05 | 01 | 02 | 07 | 01 |
| FR-002 | E-mail au bon format | 06 | 03 | | | 02 |
| FR-003 | Mot de passe ≥ 8, lettre + chiffre | 07, 08, 09, 10 | | | | 02 |
| FR-004 | E-mail unique (casse ignorée) | 01, 02 | 02, 22 | | | 03 |
| FR-005 | Messages de succès / d'erreur | | 01, 02, 03 | | | 01, 02, 03 |
| FR-006 | Authentification, message générique | | 04, 05 | 01, 05, 08 | 06 | 04, 05 |
| FR-007 | Session jusqu'à la déconnexion (24 h max) | | 06 | 11, 12, 13, 14 | 04 | 05, 14 |
| FR-008 | Accès refusé sans session | | 20 | 10, 11 | | 06, 14 |
| FR-009 | Mot de passe jamais en clair | | 01 | 06, 07 | | |
| FR-010 | Limitation des tentatives | 20, 21 | | 09, 21 | | |
| FR-011 | Chambres : données + jeu de démo | | 07 | | 01 | 07 |
| FR-012 | Affichage en cartes | | | | 08 | 05, 07 |
| FR-013 | Filtres capacité / équipement / créneau | | 08, 09, 10, 11 | 03 | 02 | 07, 11 |
| FR-014 | Réserver date + heures (8h-20h) | 11, 13, 14 | 13 | | 10 | 08 |
| FR-015 | Refus créneau passé / incohérent | 12, 15, 16 | 15 | | | |
| FR-016 | Pas de chevauchement, même en simultané | 17, 18 | 10, 14 | | 09 | 10, 11 |
| FR-017 | Confirmation avant enregistrement | | | | | 08, 09 |
| FR-018 | Chambre hors service / inexistante | | 16 | | | 07 |
| FR-019 | Mes réservations à venir / passées | 19 | 17 | | 05 | 12 |
| FR-020 | Annulation d'une réservation à venir | | 18, 20 | | | 12 |
| FR-021 | Pas d'annulation passée ni d'autrui | 19 | 19 | 15, 16 | | |
| FR-022 | Interface style Booking | | 21 | | | toutes (captures) |
| FR-023 | Contenu affiché comme du texte | | | 04 | | 13 |
| FR-024 | API documentée | | 21 | 17, 19 | | |

Toutes les exigences ont au moins un cas de test ; les exigences P1 (FR-004, 006 à 010, 016, 021, 023) en ont dans au moins deux types.

## 8. Catalogue des cas de test

Légende des techniques : **EQ** classes d'équivalence, **VL** valeurs limites, **TD** table de décision, **ET** transitions d'état, **NEG** test négatif, **CC** concurrence, **ATK** attaque.

### 8.1 Tests unitaires — `tests/unit/rules.test.ts`

| ID | Objectif | Tech. | Données | Résultat attendu |
|---|---|---|---|---|
| UT-01 | Normaliser l'e-mail | EQ | `"  Nico@EFREI.fr "` | `"nico@efrei.fr"` |
| UT-02 | Normaliser une valeur non textuelle | NEG | `undefined`, `42`, `{ $ne: null }` | Chaîne vide |
| UT-03 | Accepter une inscription valide | EQ | nom `nicolas`, e-mail valide, `azerty123` | Aucune erreur |
| UT-04 | Nom aux bornes acceptées | VL | 3 et 30 caractères | Aucune erreur |
| UT-05 | Nom hors bornes | VL, NEG | 2 et 31 car., vide, espaces, absent | « entre 3 et 30 caractères » |
| UT-06 | E-mails invalides | EQ, NEG | `nico`, `nico@`, `@efrei.fr`, `nico@efrei`, espace, double @, > 254 car. | « e-mail n'est pas valide » |
| UT-07 | Longueur minimale du mot de passe | VL | 7 puis 8 caractères | Refus puis acceptation |
| UT-08 | Composition du mot de passe | EQ | `abcdefgh`, `12345678` | « une lettre et un chiffre » |
| UT-09 | Longueur maximale (limite bcrypt) | VL | 72 puis 73 caractères | Acceptation puis refus |
| UT-10 | Mot de passe non textuel | NEG | `12345678` (nombre) | Refus |
| UT-11 | Créneau futur valide | EQ | 13/01 10h-12h, il est 12/01 9h30 | Aucune erreur |
| UT-12 | Dates invalides | EQ, NEG | `13/01/2026`, `2026-1-13`, `2026-02-30`, `2026-13-01`, vide, nombre | « Date invalide » |
| UT-13 | Heures non entières | NEG | `10.5`, `"10"`, `null` | « heures pleines » |
| UT-14 | Plage d'ouverture | VL | 8h-20h ; 7h-9h ; 18h-21h | Accepté ; refusé ; refusé |
| UT-15 | Fin ≤ début | VL, NEG | 12h-12h, 14h-10h | « fin doit être après » |
| UT-16 | Créneau passé ou déjà commencé | VL | veille ; aujourd'hui 9h (il est 9h30) ; aujourd'hui 10h | Refusé ; refusé ; accepté |
| UT-17 | Chevauchements | TD | partiel, inclus, identique, inversé | `true` |
| UT-18 | Non-chevauchements | TD, VL | adjacents 10-11/11-12, disjoints | `false` |
| UT-19 | Réservation passée | VL | finie à 9h ; en cours ; veille | passée ; à venir ; passée |
| UT-20 | Limiteur : blocage puis fenêtre | VL, ET | 3 tentatives max / 60 s | Bloqué à la 3e, autre IP libre, débloqué après 60 s |
| UT-21 | Limiteur : remise à zéro | ET | 2 échecs puis succès | Débloqué |

### 8.2 Tests d'intégration — `tests/integration/api.test.ts`

| ID | Objectif | Tech. | Étapes | Résultat attendu |
|---|---|---|---|---|
| IT-01 | Inscription valide | EQ | `POST /api/register` (espaces, majuscules) | 201, compte normalisé, pas de mot de passe dans la réponse |
| IT-02 | E-mail déjà utilisé | NEG | 2 inscriptions, casse différente | 409 « Cet e-mail est déjà utilisé » |
| IT-03 | Inscription invalide | NEG | e-mail `pas-un-email` | 400, message explicite, aucun compte en base |
| IT-04 | Connexion valide | EQ | inscription puis login (e-mail en majuscules), `GET /api/me` | 200, cookie `sid` de 64 car. hex, `/me` renvoie le compte |
| IT-05 | Connexion refusée | NEG | mauvais mot de passe ; mot de passe absent | 401 générique sans cookie ; 400 |
| IT-06 | Cycle de session | ET | login → `/me` → `/rooms` → logout → `/me` | 200, 200, 204 (cookie effacé), 401 |
| IT-07 | Liste des chambres | EQ | `GET /api/rooms` | 10 chambres, format exact, 1 hors service |
| IT-08 | Filtre capacité | EQ | `minCapacity=4` | 4 chambres attendues, dans l'ordre |
| IT-09 | Filtre équipements | TD | `vue,baignoire` ; `bureau` + capacité 2 | Suite Panorama ; Studio Affaires + Loft Atelier |
| IT-10 | Filtre créneau | TD, VL | réservation 10h-12h puis recherche 11h-13h et 12h-14h | Chambre exclue puis présente (adjacent) ; hors service toujours exclue |
| IT-11 | Filtres invalides | NEG | capacité 0 / `abc`, date sans heures, 30 février | 400 |
| IT-12 | Détail d'une chambre | EQ, NEG | réservation 14h-16h puis `GET /api/rooms/2?date=` ; id 999 | `bookedSlots` = [14-16] ; 404 |
| IT-13 | Réservation valide | EQ | `POST /api/reservations` | 201, enregistrée au nom de l'utilisateur de la session |
| IT-14 | Conflit entre utilisateurs | TD | A réserve 10h-13h, B tente 12h-14h puis 13h-14h | 409 puis 201 (adjacent) |
| IT-15 | Créneau invalide | NEG | hier, fin < début, 6h, `roomId` texte | 400 |
| IT-16 | Chambre inexistante / hors service | NEG | id 999 ; id 10 | 404 ; 409 « hors service » |
| IT-17 | Mes réservations | EQ | 2 futures, 1 passée, 1 annulée | `upcoming` triées (2), `past` (1), annulée absente |
| IT-18 | Annulation | ET | A réserve puis annule, B réserve le même créneau | 204, liste vide, B obtient 201 |
| IT-19 | Annulations refusées | ET, NEG | passée ; deux fois ; id inconnu | 409 ; 204 puis 409 ; 404 |
| IT-20 | Parcours complet par l'API | — | inscription → login → recherche → réservation → liste → annulation → logout | Chaque étape au bon code, 401 après logout |
| IT-21 | Pages et route inconnue | EQ | pages HTML/CSS/JS ; `/api/inconnue` | 200 ; 404 JSON |
| IT-22 | Inscriptions simultanées identiques | CC | 5 inscriptions en parallèle, même e-mail | 1 × 201, 4 × 409, 1 seul compte |

### 8.3 Tests de sécurité — `tests/security/security.test.ts`

| ID | Menace (OWASP) | Tech. | Attaque simulée | Résultat attendu |
|---|---|---|---|---|
| SEC-01 | Injection SQL (A03) | ATK | `' OR '1'='1`, `admin'--`, `UNION SELECT` à la connexion | 401, aucun cookie |
| SEC-02 | Injection SQL (A03) | ATK | nom `Robert'); DROP TABLE users;--` | Stocké comme texte, tables intactes |
| SEC-03 | Injection SQL (A03) | ATK | filtres et identifiants d'URL piégés | Aucun résultat / 400 / 404, tables intactes |
| SEC-04 | XSS stockée (A03) | ATK | nom `<img src=x onerror=alert(1)>` + analyse du front | Réponse JSON ; aucun `innerHTML`/`eval` dans `app.js` |
| SEC-05 | Injection d'opérateurs | ATK | `{ "$ne": null }`, tableaux | 400 |
| SEC-06 | Stockage des mots de passe (A02) | — | lecture directe en base | Empreinte bcrypt `$2b$10$…`, jamais le clair |
| SEC-07 | Fuite de données (A02) | — | réponses register / login / me | Ni mot de passe ni empreinte |
| SEC-08 | Énumération de comptes (A07) | ATK | e-mail inconnu vs mauvais mot de passe | Même code, même message |
| SEC-09 | Force brute (A07) | ATK | 10 échecs puis bon mot de passe ; puis un autre compte depuis la même IP | 429, pas de session ; l'autre compte se connecte (200) |
| SEC-10 | Contrôle d'accès (A01) | NEG | 7 routes protégées sans cookie | 401 partout |
| SEC-11 | Session (A07) | ATK, ET | jeton inventé, jeton injecté SQL, session de plus de 24 h | 401 |
| SEC-12 | Session (A07) | ET | rejouer le cookie après déconnexion | 401, session supprimée en base |
| SEC-13 | Cookie (A05) | — | attributs du `Set-Cookie` | `HttpOnly`, `SameSite=Strict`, `Max-Age=86400`, `Secure` en option |
| SEC-14 | Prédictibilité des jetons (A02) | — | 5 connexions | 5 jetons différents de 256 bits |
| SEC-15 | IDOR (A01) | ATK | Mallory annule la réservation d'Alice | 404 (pas 403), rien de visible |
| SEC-16 | Affectation de masse (A01) | ATK | `userId`, `user_id`, `status` dans le corps | Ignorés : réservation à Mallory, active |
| SEC-17 | Configuration (A05) | — | en-têtes HTTP | CSP, nosniff, DENY, no-referrer ; pas de `X-Powered-By` |
| SEC-18 | Déni de service applicatif | ATK | corps de 20 ko | 413, rien enregistré |
| SEC-19 | Fuite d'information (A05) | ATK | JSON malformé | 400 `JSON invalide`, aucune trace technique |
| SEC-20 | Traversée de répertoire (A01) | ATK | `/../package.json`, variantes encodées | Jamais 200 |
| SEC-21 | Force brute en rafale (A07) | ATK, CC | 30 tentatives simultanées | ≤ 10 traitées, ≥ 20 bloquées (429) |

### 8.4 Tests de performance — `tests/perf/perf.test.ts`

Durée par scénario : 5 s (variable `PERF_DURATION`). autocannon ne donne pas le p95 ; on utilise le **p97,5**, plus exigeant.

| ID | Scénario | Charge | Seuil d'acceptation | Exigence |
|---|---|---|---|---|
| PERF-01 | Liste des chambres | 50 connexions | p97,5 < 300 ms, 0 erreur | SC-002 |
| PERF-02 | Recherche tous filtres + créneau | 50 connexions | p97,5 < 300 ms | SC-002 |
| PERF-03 | Débit consultation | 100 connexions | ≥ 100 req/s, 0 erreur | SC-004 |
| PERF-04 | Vérification de session `/api/me` | 50 connexions | p99 < 300 ms | FR-007 |
| PERF-05 | Mes réservations (100 lignes) | 50 connexions | p97,5 < 300 ms | FR-019 |
| PERF-06 | Connexion (hachage bcrypt) | 10 connexions | 0 erreur, p97,5 < 2 s | FR-006 |
| PERF-07 | Inscriptions (e-mails uniques) | 5 connexions, 3 s | toutes 201, > 10 traitées | FR-001 |
| PERF-08 | Page statique | 100 connexions | p97,5 < 200 ms | FR-012 |
| PERF-09 | Même créneau demandé 20 fois simultanément | 20 requêtes parallèles | exactement 1 × 201 et 19 × 409 | SC-003 |
| PERF-10 | 50 réservations simultanées distinctes | 50 requêtes parallèles | toutes 201 en < 3 s | FR-016 |
| PERF-11 | Endurance, charge mixte | 50 connexions, 15 s | p99 < 500 ms, 0 erreur | SC-004 |
| PERF-12 | Fuite mémoire | 2 vagues identiques | RSS + < 100 Mo, 2e vague p97,5 < 300 ms | — |

### 8.5 Tests de bout en bout — `tests/e2e/easybooking.spec.ts`

| ID | Parcours | Étapes principales | Résultat attendu | Capture |
|---|---|---|---|---|
| E2E-01 | Inscription réussie | remplir le formulaire, valider | message de succès, redirection vers la connexion | ✔ |
| E2E-02 | Inscription invalide | e-mail sans @, puis mot de passe trop court | message d'erreur adapté à chaque fois | ✔ |
| E2E-03 | E-mail déjà utilisé | 2 inscriptions avec le même e-mail | « Cet e-mail est déjà utilisé » | ✔ |
| E2E-04 | Connexion refusée | mauvais mot de passe | message générique, reste sur la page | ✔ |
| E2E-05 | Connexion + session | se connecter, recharger la page | toujours connecté, nom affiché | ✔ |
| E2E-06 | Page protégée sans session | ouvrir `/reservations.html` | redirection vers la connexion | |
| E2E-07 | Liste et filtres | 10 cartes ; chambre hors service ; capacité 4 + vue | bouton désactivé ; 2 résultats | ✔ |
| E2E-08 | Réservation | choisir chambre + créneau, récapitulatif, confirmer | récap correct (seuls Annuler/Modifier/Confirmer visibles), message de confirmation | ✔ ✔ |
| E2E-09 | Abandon au récapitulatif | ouvrir, choisir, « Annuler » | rien dans « Mes réservations » | |
| E2E-10 | Conflit entre deux utilisateurs | 2 navigateurs, même chambre, créneaux qui se chevauchent | erreur dans la modale + créneau occupé affiché | ✔ |
| E2E-11 | Recherche par créneau | réserver 8h-20h, rechercher 10h-12h ce jour-là | 8 chambres, la réservée absente | ✔ |
| E2E-12 | Mes réservations + annulation | réserver, ouvrir la liste, annuler, confirmer | détails affichés puis liste vide | ✔ ✔ |
| E2E-13 | XSS dans le navigateur | nom `<img src=x onerror=alert(1)>` | affiché en texte, aucune image injectée, aucune alerte | ✔ |
| E2E-14 | Déconnexion | « Se déconnecter » puis ouvrir `/rooms.html` | retour à la connexion | ✔ |

## 9. Contrôle de la qualité des tests

1. **Couverture de code** (`npm run test:coverage`) : objectif ≥ 90 % des lignes de `src/`.
2. **Tests de mutation** (`python3 scripts/mutation.py`) : 10 bugs réalistes injectés un par un (chevauchement, IDOR, session, limiteur, en-tête…). Chaque bug doit faire échouer au moins un test. Résultat dans la [fiche de tests](fiche-de-tests.md#contrôle-de-lefficacité-des-tests--mutation-manuelle-1010-mutants-tués).
3. **Revue des captures d'écran** E2E : contrôle visuel de la conformité au style Booking (a permis de trouver l'anomalie A4, voir rapport).

## 10. Organisation

| Activité | Responsable | Relecture |
|---|---|---|
| Plan de test, matrice de traçabilité | Nicolas | Kelyan, Ismaël |
| Tests unitaires et d'intégration | Kelyan | Nicolas |
| Tests de sécurité | Ismaël | Kelyan |
| Tests de performance | Nicolas | Ismaël |
| Tests E2E et captures | Kelyan | Ismaël |
| Fiche de tests, rapport qualité | Ismaël | Nicolas |

*(Répartition indicative à ajuster par l'équipe.)*

## 11. Livrables

| Livrable | Emplacement |
|---|---|
| Plan de test | ce document |
| Fiche de tests + exports d'exécution + captures | [fiche-de-tests.md](fiche-de-tests.md), [executions/](executions/) |
| Code des tests automatisés | [`tests/`](../tests/) (dépôt Git) |
| Rapport de synthèse qualité | [rapport-qualite.md](rapport-qualite.md) |
| Documentation API | [api.md](api.md) |
