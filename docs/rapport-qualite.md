# Rapport de synthèse qualité – EasyBooking

| | |
|---|---|
| Équipe | Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET |
| Version évaluée | branche `main` du dépôt https://github.com/NicoAB21/easybooking |
| Référentiels | [Plan de test](plan-de-test.md) · [Fiche de tests](fiche-de-tests.md) · [Documentation API](api.md) |
| Date | décembre 2026 |

## 1. Synthèse

L'application est conforme au sujet. Les 90 tests passent. 8 anomalies ont été trouvées, les 7 qui touchaient le produit sont corrigées et testées.

| Indicateur | Valeur | Objectif | Statut |
|---|---|---|---|
| Types de tests | 5 (unitaires, intégration, sécurité, performance, E2E) | ≥ 4 | ✅ |
| Cas par type | 21 / 22 / 21 / 12 / 14 | ≥ 10 | ✅ |
| Cas réussis (unitaires, intégration, sécurité, E2E) | 78 / 78 | 100 % | ✅ |
| Cas réussis (performance, poste au repos et CI) | 12 / 12 | 100 % | ✅ |
| Couverture des lignes de `src/` | 98,2 % (branches 92,5 %, fonctions 100 %) | ≥ 90 % | ✅ |
| Exigences couvertes par au moins un test | 24 / 24 | 100 % | ✅ |
| Score de mutation | 10 bugs injectés sur 10 détectés | 100 % | ✅ |
| Anomalies bloquantes ou majeures ouvertes | 0 | 0 | ✅ |

## 2. Tests réalisés

| Type | Cas | Outil | Durée | Exports |
|---|---|---|---|---|
| Unitaires | 21 | Vitest | < 0,1 s | [junit-unit.xml](executions/junit-unit.xml) |
| Intégration | 22 | Vitest + Supertest | ≈ 15 s | [junit-integration.xml](executions/junit-integration.xml) |
| Sécurité | 21 | Vitest + Supertest | ≈ 8 s | [junit-security.xml](executions/junit-security.xml) |
| Performance | 12 | autocannon + Vitest | ≈ 90 s | [perf-results.md](executions/perf-results.md), [junit-perf.xml](executions/junit-perf.xml) |
| E2E | 14 | Playwright (Chromium) | 1 à 3 min | [e2e-results.json](executions/e2e-results.json), [captures](executions/captures/) |

La CI GitHub Actions lance les 5 suites à chaque push sur `main`.

### Couverture de code

| Fichier | Lignes | Branches | Fonctions | Non couvert |
|---|---|---|---|---|
| `src/rules.ts` (règles métier) | 100 % | 100 % | 100 % | rien |
| `src/app.ts` (API) | 97,6 % | 90,1 % | 100 % | Erreur SQL inattendue ré-émise ; gestionnaire d'erreur 500 |
| `src/db.ts` (base) | 100 % | 60 % | 100 % | Branche « fichier sur disque » (les tests utilisent `:memory:`) |

Les lignes non couvertes sont des erreurs imprévues, qu'on ne peut provoquer qu'en cassant la base.

### Tests de mutation

10 bugs injectés un par un dans le code (`scripts/mutation.py`) :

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

Les 10 sont détectés. Deux ne le sont que par un seul test : c'est là que la suite est la plus mince.

## 3. Performance

Poste au repos (8 cœurs), 5 s par scénario :

| Scénario | Débit | Latence p97,5 | Seuil | Verdict |
|---|---|---|---|---|
| Liste des chambres, 50 connexions (PERF-01) | ≈ 3 060 req/s | 30 ms | < 300 ms | ✅ |
| Recherche avec créneau, 50 connexions (PERF-02) | ≈ 2 860 req/s | 31 ms | < 300 ms | ✅ |
| Consultation, 100 connexions (PERF-03) | ≈ 3 260 req/s | 58 ms | ≥ 100 req/s | ✅ |
| Mes réservations (100 lignes), 50 connexions (PERF-05) | ≈ 640 req/s | 171 ms | < 300 ms | ✅ |
| Connexion avec bcrypt, 10 connexions (PERF-06) | ≈ 46 req/s | 280 ms | < 2 s | ✅ |
| 20 réservations simultanées du même créneau (PERF-09) | - | 22 ms au total | 1 seule acceptée | ✅ 1 acceptée, 19 refusées |
| Charge mixte 15 s (PERF-11) | ≈ 1 520 req/s | 75 ms (p99 93 ms) | p99 < 500 ms | ✅ |
| Mémoire après 2 vagues (PERF-12) | - | - | + < 100 Mo | ✅ 161 → 162 Mo |

Les objectifs (moins de 300 ms à 50 utilisateurs, au moins 100 req/s) sont largement dépassés. La connexion est lente exprès : bcrypt freine la force brute. « Mes réservations » est le plus lent car il n'y a pas de pagination.

Sur poste chargé par un autre programme, les mêmes scénarios tombaient à environ 270 req/s. La CI refait la mesure à chaque push sur une machine dédiée.

## 4. Anomalies

| # | Anomalie | Gravité | Détectée par | Correction | Non-régression |
|---|---|---|---|---|---|
| A1 | Le hachage bcrypt synchrone (bcryptjs) bloquait tout le serveur : connexion à 2 req/s, aucune inscription traitée en 3 s, page statique à 5 s de latence | Majeure | PERF-06, 07, 08 | bcrypt natif asynchrone (calcul dans le pool de threads). À charge égale : connexion 2 → 18 req/s, inscriptions 0 → 17 req/s, page statique 18 → 370 req/s | PERF-06, 07, 08 |
| A2 | Après A1, une rafale de connexions en parallèle contournait la limitation : 30 tentatives sur 30 traitées au lieu de 10 | Bloquante (sécurité) | Revue de code, prouvée par un nouveau test | Tentative comptée avant l'attente du hachage | SEC-21 (échoue sur l'ancien code) |
| A3 | Après A1, deux inscriptions simultanées avec le même e-mail auraient produit une erreur 500 (contrainte UNIQUE) | Majeure | Revue de code | Conflit converti en 409 « e-mail déjà utilisé » | IT-22 |
| A4 | Au récapitulatif de réservation, les boutons « Continuer » et « Annuler » restaient affichés à côté de « Confirmer » (le CSS `.btn` écrasait l'attribut `hidden`) | Mineure | Revue de la capture E2E-08a | Règle `[hidden] { display: none !important }` | E2E-08 (échoue sans le correctif) |
| A5 | La limitation par IP (A2) bloquait des utilisateurs légitimes derrière une même IP : sur 20 personnes qui se connectent en même temps, 10 étaient refusées | Majeure | PERF-09 en CI | Limitation par IP et par compte visé | SEC-09 (un autre compte se connecte) |
| A6 | Les fichiers statiques étaient cherchés sur le disque avant chaque appel d'API | Mineure (perf) | Lecture du code pendant l'enquête sur A1 | Fichiers statiques servis après les routes API | PERF-01 |
| A7 | better-sqlite3 v13 provoque une erreur de segmentation sur Node 22.9 | Majeure (environnement) | Démarrage de l'application | Version 12 figée | Tous les tests (démarrage) |
| A8 | La règle « durée maximale 12 h » ne pouvait jamais se déclencher (la plage 8h-20h l'impose déjà) | Mineure (code mort) | Conception des cas aux valeurs limites | Règle supprimée | UT-14 |

A1 n'apparaissait que sous charge. Plusieurs correctifs ont créé de nouveaux problèmes (A1 a amené A2 et A3, A2 a amené A5), repérés à chaque fois par un autre type de test. A4 a été vue sur une capture alors que les tests E2E passaient.

Défauts corrigés dans les tests eux-mêmes : 3 sélecteurs Playwright ambigus, un faux positif dans SEC-04, des délais trop courts, un critère instable dans PERF-12.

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

## 6. Risques restants

| Risque | Niveau | Recommandation |
|---|---|---|
| Password spraying : un attaquant qui essaie un mot de passe courant sur beaucoup de comptes différents n'est pas freiné, puisque la limite est par compte | Moyen | Ajouter une limite plus large par IP (par exemple 100 tentatives par minute) en plus de la limite par compte |
| Le compteur de tentatives est en mémoire : il repart à zéro au redémarrage et n'est pas partagé entre plusieurs serveurs | Faible (1 seul serveur) | Stockage partagé (Redis) si l'application passe sur plusieurs serveurs |
| Les sessions expirées restent en base (elles sont refusées mais jamais supprimées) | Faible | Purge périodique des sessions expirées |
| La protection CSRF repose seulement sur `SameSite=Strict` | Faible | Jeton anti-CSRF si l'application doit tourner dans une iframe ou depuis un autre domaine |
| Pas de HTTPS en local (cookie `Secure` désactivé) | Faible en démo | Lancer avec `NODE_ENV=production` derrière HTTPS (option testée par SEC-13) |
| « Mes réservations » renvoie tout l'historique, sans pagination | Faible | Paginer au-delà de quelques centaines de réservations |
| Un seul navigateur testé (Chromium), pas de test mobile ni d'audit d'accessibilité complet | Moyen | Ajouter Firefox et WebKit dans Playwright, et un audit d'accessibilité (axe-core) |
| Les mesures de performance locales dépendent de la charge du poste | - | Se fier à l'exécution en CI et garder des seuils avec de la marge |

## 7. Conclusion

Les 24 exigences sont validées par 90 tests automatisés (`npm run rapports`). Couverture de 98 %, 10 bugs injectés sur 10 détectés. 7 défauts réels ont été trouvés et corrigés, dont une faille de sécurité. La prochaine amélioration serait la protection contre le password spraying.
