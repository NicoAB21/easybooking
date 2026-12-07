# Rapport de synthèse qualité — EasyBooking

| | |
|---|---|
| **Équipe** | Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET |
| **Version évaluée** | branche `main` du dépôt https://github.com/NicoAB21/easybooking |
| **Référentiels** | [Plan de test](plan-de-test.md) · [Fiche de tests](fiche-de-tests.md) · [Documentation API](api.md) |
| **Date** | décembre 2026 |

## 1. Synthèse

**Verdict : l'application est conforme au sujet et peut être livrée.** Les 5 fonctions demandées sont implémentées. **90 cas de test automatisés** répartis sur 5 types passent. 8 anomalies ont été trouvées pendant la campagne, et les 7 qui concernaient le produit sont corrigées et couvertes par un test de non-régression.

| Indicateur | Valeur | Objectif | Statut |
|---|---|---|---|
| Types de tests | 5 (unitaires, intégration, sécurité, performance, E2E) | ≥ 4 | ✅ |
| Cas par type | 21 / 22 / 21 / 12 / 14 | ≥ 10 | ✅ |
| Cas réussis — unitaires, intégration, sécurité, E2E | 78 / 78 | 100 % | ✅ |
| Cas réussis — performance (poste au repos et CI) | 12 / 12 | 100 % | ✅ |
| Couverture des lignes de `src/` | 98,2 % (branches 92,5 %, fonctions 100 %) | ≥ 90 % | ✅ |
| Exigences couvertes par au moins un test | 24 / 24 | 100 % | ✅ |
| Score de mutation | 10 / 10 bugs injectés détectés | 100 % | ✅ |
| Anomalies bloquantes ou majeures ouvertes | 0 | 0 | ✅ |

## 2. Ce qui a été testé

| Type | Cas | Outil | Durée d'exécution (indicative) | Exports |
|---|---|---|---|---|
| Unitaires | 21 | Vitest | < 0,1 s | [junit-unit.xml](executions/junit-unit.xml) |
| Intégration | 22 | Vitest + Supertest | ≈ 15 s | [junit-integration.xml](executions/junit-integration.xml) |
| Sécurité | 21 | Vitest + Supertest | ≈ 8 s | [junit-security.xml](executions/junit-security.xml) |
| Performance | 12 | autocannon + Vitest | ≈ 90 s | [perf-results.md](executions/perf-results.md), [junit-perf.xml](executions/junit-perf.xml) |
| E2E | 14 | Playwright (Chromium) | 1 à 3 min | [e2e-results.json](executions/e2e-results.json), [captures](executions/captures/) |

L'intégration continue (GitHub Actions, `.github/workflows/ci.yml`) lance les 5 suites à chaque push sur `main`, en publiant la couverture, les résultats de perf et les captures E2E comme artefacts.

### Couverture de code

| Fichier | Lignes | Branches | Fonctions | Non couvert |
|---|---|---|---|---|
| `src/rules.ts` (règles métier) | 100 % | 100 % | 100 % | — |
| `src/app.ts` (API) | 97,6 % | 90,1 % | 100 % | Erreur SQL inattendue ré-émise ; gestionnaire d'erreur 500 |
| `src/db.ts` (base) | 100 % | 60 % | 100 % | Branche « fichier sur disque » (les tests utilisent `:memory:`) |

Les lignes non couvertes sont des chemins d'erreur imprévue, qu'on ne peut déclencher qu'en cassant la base. Rapport détaillé : [executions/coverage/index.html](executions/coverage/index.html).

### Efficacité des tests : mutation

Une bonne couverture prouve que le code est **exécuté**, pas qu'il est **vérifié**. Nous avons donc injecté 10 bugs réalistes, un à la fois (`scripts/mutation.py`) :

| Bug injecté | Détecté par |
|---|---|
| Créneaux adjacents considérés comme chevauchants | UT-18, IT-10, IT-14 |
| Mot de passe minimal à 6 caractères | UT-07 |
| E-mail non mis en minuscules | UT-01, IT-01, IT-02, IT-04 |
| Réservation en cours considérée comme passée | UT-19 |
| Plus de vérification de disponibilité | IT-14 |
| Annulation de la réservation d'un autre (IDOR) | IT-19, SEC-15 |
| Session expirée ou jeton inconnu acceptés | SEC-11, SEC-15, SEC-16 |
| Filtre d'équipements en OU au lieu de ET | IT-09 |
| Limitation des connexions supprimée | SEC-09, SEC-21 |
| En-tête anti-clickjacking supprimé | SEC-17 |

**10/10 détectés.** Deux bugs n'ont été attrapés que par un seul test (vérification de disponibilité, filtre d'équipements) : ce sont les points où la suite est la plus fine. PERF-09 et E2E-10 détecteraient aussi le premier, mais ils ne font pas partie de la campagne rapide.

## 3. Résultats de performance

Mesures du [dernier export](executions/perf-results.md) sur machine au repos (8 cœurs, WSL2), 5 s par scénario :

| Scénario | Débit | Latence p97,5 | Seuil | Verdict |
|---|---|---|---|---|
| Liste des chambres, 50 connexions (PERF-01) | ≈ 3 060 req/s | 30 ms | < 300 ms | ✅ |
| Recherche avec créneau, 50 connexions (PERF-02) | ≈ 2 860 req/s | 31 ms | < 300 ms | ✅ |
| Consultation, 100 connexions (PERF-03) | ≈ 3 260 req/s | 58 ms | ≥ 100 req/s | ✅ |
| Mes réservations (100 lignes), 50 connexions (PERF-05) | ≈ 640 req/s | 171 ms | < 300 ms | ✅ |
| Connexion avec bcrypt, 10 connexions (PERF-06) | ≈ 46 req/s | 280 ms | < 2 s | ✅ |
| 20 réservations simultanées du même créneau (PERF-09) | — | 22 ms au total | 1 seule acceptée | ✅ 1 acceptée, 19 refusées |
| Charge mixte 15 s (PERF-11) | ≈ 1 520 req/s | 75 ms (p99 93 ms) | p99 < 500 ms | ✅ |
| Mémoire après 2 vagues (PERF-12) | — | — | + < 100 Mo | ✅ 161 → 162 Mo |

**Lecture** : les objectifs de la spec (SC-002 : < 300 ms à 50 utilisateurs ; SC-004 : ≥ 100 req/s) sont dépassés d'un facteur 6 à 20. La connexion est volontairement lente : un hachage bcrypt coûte environ 100 ms de calcul, ce qui freine aussi les attaques par force brute. Le point le plus lent est « Mes réservations », car toutes les réservations de l'utilisateur sont renvoyées sans pagination (voir § 6).

**Limite de mesure** : le poste de développement était partagé avec un autre calcul intensif pendant une partie de la campagne. Sous cette charge, les mêmes scénarios tombaient à environ 270 req/s et certains seuils étaient dépassés. Les chiffres ci-dessus viennent d'une exécution sur poste au repos (12/12 réussis, 07/12/2026 11:55). La CI GitHub Actions, sur machine dédiée, sert de référence de contrôle à chaque push.

## 4. Anomalies détectées

| # | Anomalie | Gravité | Détectée par | Correction | Non-régression |
|---|---|---|---|---|---|
| A1 | Le hachage bcrypt **synchrone** (bcryptjs) bloquait tout le serveur : connexion à 2 req/s, 0 inscription traitée en 3 s, page statique à 5 s de latence | Majeure | PERF-06, 07, 08 | bcrypt natif **asynchrone** (calcul dans le pool de threads). À charge égale : connexion 2 → 18 req/s, inscriptions 0 → 17 req/s, page statique 18 → 370 req/s | PERF-06, 07, 08 |
| A2 | Après A1, une **rafale de connexions en parallèle contournait la limitation** : 30 tentatives sur 30 traitées au lieu de 10 | Bloquante (sécurité) | Revue de code, prouvée par un nouveau test | Tentative comptée **avant** l'attente du hachage | SEC-21 (échoue sur l'ancien code) |
| A3 | Après A1, deux inscriptions simultanées avec le même e-mail auraient produit une **erreur 500** (contrainte UNIQUE) | Majeure | Revue de code | Conflit converti en 409 « e-mail déjà utilisé » | IT-22 |
| A4 | Au récapitulatif de réservation, les boutons **« Continuer » et « Annuler » restaient affichés** à côté de « Confirmer » (le CSS `.btn` écrasait l'attribut `hidden`) | Mineure | Revue de la capture E2E-08a | Règle `[hidden] { display: none !important }` | E2E-08 (échoue sans le correctif) |
| A5 | La limitation par IP (A2) **bloquait des utilisateurs légitimes** derrière une même IP : 20 personnes qui se connectent en même temps, 10 refusées | Majeure | PERF-09 en CI | Limitation par **IP + compte visé** | SEC-09 (un autre compte se connecte) |
| A6 | Les fichiers statiques étaient cherchés sur le disque avant chaque appel d'API | Mineure (perf) | Analyse du code pendant l'enquête sur A1 | Fichiers statiques servis après les routes API | PERF-01 |
| A7 | better-sqlite3 v13 provoque une **erreur de segmentation** sur Node 22.9 | Majeure (environnement) | Démarrage de l'application | Version 12 figée | Tous les tests (démarrage) |
| A8 | Règle « durée maximale 12 h » **impossible à déclencher** (la plage 8h-20h l'impose déjà) | Mineure (code mort) | Conception des cas aux valeurs limites | Règle supprimée | UT-14 |

**Enseignements** :
- **Les tests de performance ont trouvé un vrai défaut de conception (A1)**, invisible en test fonctionnel : chaque requête prise isolément était correcte.
- **Chaque correctif a introduit un nouveau risque** (A1 → A2 et A3, A2 → A5), et c'est un autre type de test qui l'a révélé. C'est la justification concrète d'une stratégie multi-types et de la non-régression automatique en CI.
- **La revue visuelle des captures (A4) reste nécessaire** : tous les tests E2E passaient alors que l'écran était faux. Nous avons ajouté l'assertion manquante.

Défauts dans les **tests eux-mêmes**, corrigés pendant la campagne : 3 sélecteurs Playwright ambigus (E2E-07, 11, 13), 1 faux positif dans SEC-04 (un commentaire contenait le mot cherché), des délais trop courts pour les tests d'API sur machine chargée (5 s → 20 s), et un critère instable dans PERF-12 (comparaison de deux latences de quelques dizaines de millisecondes).

## 5. Conformité au sujet

| Exigence du sujet | Statut | Preuve |
|---|---|---|
| Inscription (nom, e-mail, mot de passe), validation, messages | ✅ | IT-01 à 03, E2E-01 à 03 |
| Connexion, session jusqu'à la déconnexion | ✅ | IT-04 à 06, E2E-05, E2E-14 |
| Base de chambres (nom, capacité, disponibilité), cartes, filtres | ✅ | IT-07 à 12, E2E-07, E2E-11 |
| Réservation d'un créneau, vérification de disponibilité, confirmation | ✅ | IT-13 à 16, PERF-09, E2E-08 à 10 |
| Historique passé / à venir, détails, annulation | ✅ | IT-17 à 19, E2E-12 |
| Interface simple, navigation claire | ✅ | Captures E2E (style inspiré de Booking) |
| Documentation de l'API | ✅ | [api.md](api.md) |

## 6. Risques résiduels et recommandations

| Risque résiduel | Niveau | Recommandation |
|---|---|---|
| **Password spraying** : un attaquant qui essaie un mot de passe courant sur *beaucoup de comptes différents* n'est pas freiné (limitation par compte) | Moyen | Ajouter une limite globale plus large par IP (ex. 100 tentatives/min) en plus de la limite par compte |
| Limitation des tentatives en mémoire : remise à zéro au redémarrage, non partagée entre plusieurs serveurs | Faible (1 seul serveur) | Stockage partagé (Redis) en cas de montée en charge horizontale |
| Les sessions expirées restent en base (elles sont refusées, mais jamais supprimées) | Faible | Purge périodique des sessions expirées |
| Protection CSRF assurée uniquement par `SameSite=Strict` | Faible | Jeton anti-CSRF si l'application doit fonctionner dans une iframe ou depuis un autre domaine |
| Pas de HTTPS en local (cookie `Secure` désactivé) | Faible en démo | Activer `NODE_ENV=production` derrière HTTPS (option testée par SEC-13) |
| « Mes réservations » renvoie tout l'historique, sans pagination | Faible | Pagination au-delà de quelques centaines de réservations |
| Un seul navigateur testé (Chromium), pas de test mobile ni d'accessibilité complète | Moyen | Ajouter Firefox et WebKit dans Playwright, plus un audit d'accessibilité (axe-core) |
| Mesures de performance locales sensibles à la charge du poste | — | Toujours se fier à l'exécution en CI ; conserver les seuils avec marge |

## 7. Conclusion

La campagne valide les 24 exigences fonctionnelles avec 90 cas automatisés et rejouables (`npm run rapports`). Les mesures indirectes confirment la qualité de la suite : 98 % de couverture et 100 % des mutants détectés. Surtout, la campagne a joué son rôle de **filet de sécurité** : elle a révélé 7 défauts réels dans le produit ou son environnement, dont une faille de sécurité introduite par un correctif de performance. Tous sont corrigés et verrouillés par un test de non-régression exécuté en CI.

Le risque résiduel principal est le *password spraying* (§ 6). Il est hors du périmètre du sujet, mais c'est la prochaine amélioration recommandée.
