# Fiche de tests – EasyBooking

| | |
|---|---|
| Équipe | Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET |
| Version testée | commit `729d98d`, fiche générée le 07/12/2026 13:12:46 par `npm run fiche` |
| Référentiel | [plan de test](plan-de-test.md) : objectif, étapes, données et exigences de chaque cas |

Chaque cas garde le même identifiant dans le nom du test automatisé, le plan de test et le rapport qualité. L'intitulé décrit le comportement attendu, et la colonne « Résultat obtenu » vient de la dernière exécution.

## Synthèse

| Type de test | Cas | Réussis | Export brut | Sortie / preuves |
|---|---|---|---|---|
| Tests unitaires | 21 | 21 | [junit-unit.xml](executions/junit-unit.xml) | [sortie-unit.txt](executions/sortie-unit.txt) |
| Tests d'intégration | 22 | 22 | [junit-integration.xml](executions/junit-integration.xml) | [sortie-integration.txt](executions/sortie-integration.txt) |
| Tests de sécurité | 21 | 21 | [junit-security.xml](executions/junit-security.xml) | [sortie-security.txt](executions/sortie-security.txt) |
| Tests de performance | 12 | 12 | [perf-results.json](executions/perf-results.json) | [perf-results.md](executions/perf-results.md) |
| Tests E2E (bout en bout) | 14 | 14 | [e2e-results.json](executions/e2e-results.json) | [captures/](executions/captures/) |
| Total | 90 | | | |

## Tests unitaires (21 cas)

Outil : Vitest · Code : `tests/unit/` · Exports : [junit-unit.xml](executions/junit-unit.xml), [sortie-unit.txt](executions/sortie-unit.txt) · Date d'exécution : 07/12/2026 11:33:32

| ID | Cas de test (résultat attendu) | Résultat obtenu | Durée |
|---|---|---|---|
| UT-01 | normalizeEmail met en minuscules et retire les espaces | ✅ Réussi | 10 ms |
| UT-02 | normalizeEmail renvoie une chaîne vide pour une valeur non textuelle | ✅ Réussi | 1 ms |
| UT-03 | accepte une inscription valide | ✅ Réussi | 1 ms |
| UT-04 | nom d'utilisateur : bornes 3 et 30 acceptées (valeurs limites) | ✅ Réussi | 1 ms |
| UT-05 | nom d'utilisateur : 2 et 31 caractères, vide ou espaces refusés | ✅ Réussi | 10 ms |
| UT-06 | e-mail : formats invalides refusés | ✅ Réussi | 1 ms |
| UT-07 | mot de passe : 7 caractères refusé, 8 accepté (valeur limite) | ✅ Réussi | 1 ms |
| UT-08 | mot de passe : sans chiffre ou sans lettre refusé | ✅ Réussi | 0 ms |
| UT-09 | mot de passe : plus de 72 caractères refusé (limite bcrypt), 72 accepté | ✅ Réussi | 2 ms |
| UT-10 | mot de passe non textuel refusé | ✅ Réussi | 0 ms |
| UT-11 | accepte un créneau futur valide | ✅ Réussi | 1 ms |
| UT-12 | refuse une date mal formée ou inexistante | ✅ Réussi | 1 ms |
| UT-13 | refuse des heures non entières ou non numériques | ✅ Réussi | 0 ms |
| UT-14 | plage d'ouverture : 8h-20h acceptés, 7h et 21h refusés (valeurs limites) | ✅ Réussi | 0 ms |
| UT-15 | refuse une heure de fin égale ou antérieure au début | ✅ Réussi | 0 ms |
| UT-16 | refuse un créneau passé, y compris déjà commencé | ✅ Réussi | 0 ms |
| UT-17 | détecte les chevauchements (partiel, inclus, identique) | ✅ Réussi | 1 ms |
| UT-18 | les créneaux adjacents ou disjoints ne se chevauchent pas | ✅ Réussi | 0 ms |
| UT-19 | isPast : passée quand l'heure de fin est atteinte | ✅ Réussi | 0 ms |
| UT-20 | bloque après le nombre maximal d’échecs puis débloque après la fenêtre | ✅ Réussi | 2 ms |
| UT-21 | reset efface les échecs (connexion réussie) | ✅ Réussi | 0 ms |

## Tests d'intégration (22 cas)

Outil : Vitest + Supertest · Code : `tests/integration/` · Exports : [junit-integration.xml](executions/junit-integration.xml), [sortie-integration.txt](executions/sortie-integration.txt) · Date d'exécution : 07/12/2026 11:33:50

| ID | Cas de test (résultat attendu) | Résultat obtenu | Durée |
|---|---|---|---|
| IT-01 | inscription valide : 201, compte renvoyé sans mot de passe, e-mail normalisé | ✅ Réussi | 435 ms |
| IT-02 | inscription avec un e-mail déjà utilisé (casse différente) : 409 | ✅ Réussi | 256 ms |
| IT-03 | inscription invalide : 400 avec message explicite et aucun compte créé | ✅ Réussi | 32 ms |
| IT-04 | connexion valide : cookie de session posé et /api/me renvoie le compte | ✅ Réussi | 417 ms |
| IT-05 | connexion refusée : mauvais mot de passe ou champs manquants | ✅ Réussi | 261 ms |
| IT-06 | la session persiste entre les requêtes puis la déconnexion la termine | ✅ Réussi | 720 ms |
| IT-22 | 5 inscriptions simultanées avec le même e-mail : 1 compte créé, 4 refus (409) | ✅ Réussi | 776 ms |
| IT-07 | liste complète : 10 chambres avec nom, capacité, équipements, image, état | ✅ Réussi | 668 ms |
| IT-08 | filtre capacité minimale | ✅ Réussi | 483 ms |
| IT-09 | filtre équipements (plusieurs = tous requis) combiné à la capacité | ✅ Réussi | 437 ms |
| IT-10 | filtre créneau : exclut les chambres réservées sur un créneau qui chevauche et les chambres hors service | ✅ Réussi | 560 ms |
| IT-11 | filtres invalides : 400 | ✅ Réussi | 519 ms |
| IT-12 | détail d’une chambre : créneaux réservés du jour, 404 si inconnue | ✅ Réussi | 424 ms |
| IT-13 | réservation valide : 201 et enregistrée en base au nom de l’utilisateur | ✅ Réussi | 483 ms |
| IT-14 | conflit : un autre utilisateur ne peut pas réserver un créneau qui chevauche (409) | ✅ Réussi | 875 ms |
| IT-15 | créneau invalide ou passé : 400 | ✅ Réussi | 547 ms |
| IT-16 | chambre inexistante (404) ou hors service (409) | ✅ Réussi | 643 ms |
| IT-17 | liste séparée en « à venir » et « passées », triée, sans les annulées | ✅ Réussi | 783 ms |
| IT-18 | annulation d’une réservation à venir : 204 et le créneau redevient réservable | ✅ Réussi | 1518 ms |
| IT-19 | annulation refusée : réservation passée ou déjà annulée (409), inexistante (404) | ✅ Réussi | 731 ms |
| IT-20 | parcours complet : inscription → connexion → recherche → réservation → liste → annulation → déconnexion | ✅ Réussi | 548 ms |
| IT-21 | pages du front servies et route API inconnue en 404 JSON | ✅ Réussi | 258 ms |

## Tests de sécurité (21 cas)

Outil : Vitest + Supertest · Code : `tests/security/` · Exports : [junit-security.xml](executions/junit-security.xml), [sortie-security.txt](executions/sortie-security.txt) · Date d'exécution : 07/12/2026 11:34:22

| ID | Cas de test (résultat attendu) | Résultat obtenu | Durée |
|---|---|---|---|
| SEC-01 | injection SQL dans la connexion : refusée, aucune session ouverte | ✅ Réussi | 1429 ms |
| SEC-02 | injection SQL dans l’inscription : stockée comme simple texte, tables intactes | ✅ Réussi | 220 ms |
| SEC-03 | injection SQL dans les filtres et les paramètres d’URL : sans effet | ✅ Réussi | 400 ms |
| SEC-04 | XSS stockée : le contenu est renvoyé en JSON, et le front n’utilise jamais innerHTML | ✅ Réussi | 140 ms |
| SEC-05 | injection d’opérateurs (objets/tableaux au lieu de chaînes) : refusée proprement | ✅ Réussi | 1022 ms |
| SEC-06 | mot de passe stocké haché avec bcrypt (jamais en clair) | ✅ Réussi | 334 ms |
| SEC-07 | le mot de passe et son empreinte n’apparaissent dans aucune réponse | ✅ Réussi | 989 ms |
| SEC-08 | pas d’énumération des comptes : même statut et même message pour e-mail inconnu et mauvais mot de passe | ✅ Réussi | 1066 ms |
| SEC-09 | force brute : après 10 échecs, le compte est bloqué (429) même avec le bon mot de passe, les autres comptes non | ✅ Réussi | 2881 ms |
| SEC-21 | rafale de 30 tentatives simultanées : au plus 10 traitées, les autres bloquées (429) | ✅ Réussi | 5157 ms |
| SEC-10 | toutes les routes protégées renvoient 401 sans session | ✅ Réussi | 760 ms |
| SEC-11 | jeton de session falsifié ou expiré : 401 | ✅ Réussi | 1227 ms |
| SEC-12 | la déconnexion révoque la session côté serveur (rejouer l’ancien cookie échoue) | ✅ Réussi | 2195 ms |
| SEC-13 | cookie de session : HttpOnly, SameSite=Strict, expiration ; Secure activable | ✅ Réussi | 1901 ms |
| SEC-14 | jetons de session imprévisibles : 256 bits aléatoires, différents à chaque connexion | ✅ Réussi | 2405 ms |
| SEC-15 | IDOR : un utilisateur ne peut ni voir ni annuler la réservation d’un autre (404, pas 403) | ✅ Réussi | 2531 ms |
| SEC-16 | affectation de masse : un userId ou un statut envoyé dans le corps est ignoré | ✅ Réussi | 1708 ms |
| SEC-17 | en-têtes de sécurité présents et X-Powered-By absent | ✅ Réussi | 418 ms |
| SEC-18 | corps de requête trop volumineux (> 10 ko) : 413 | ✅ Réussi | 134 ms |
| SEC-19 | JSON malformé : 400 sans fuite de trace technique | ✅ Réussi | 189 ms |
| SEC-20 | traversée de répertoire : impossible de lire des fichiers hors de public/ | ✅ Réussi | 315 ms |

## Tests de performance (12 cas)

Outil : autocannon piloté par Vitest, serveur réel dans un processus séparé · Code : `tests/perf/` · Exports : [perf-results.json](executions/perf-results.json), [perf-results.md](executions/perf-results.md) · Date d'exécution : 07/12/2026 11:55:58 (Node v22.9.0)

Seuils vérifiés par cas : voir l'intitulé de chaque test dans le [plan de test](plan-de-test.md#tests-de-performance). Statut issu de [junit-perf.xml](executions/junit-perf.xml).

| ID | Scénario | Résultat | Conn. | Requêtes | Req/s | Moy. (ms) | p97,5 (ms) | p99 (ms) | Erreurs / non-2xx | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| PERF-01 | GET /api/rooms | ✅ Réussi | 50 | 15315 | 3063 | 15.81 | 30 | 37 | 0 / 0 |  |
| PERF-02 | GET /api/rooms (filtres + créneau) | ✅ Réussi | 50 | 14293 | 2859 | 16.98 | 31 | 38 | 0 / 0 |  |
| PERF-03 | GET /api/rooms (débit) | ✅ Réussi | 100 | 16323 | 3265 | 30.08 | 58 | 70 | 0 / 0 |  |
| PERF-04 | GET /api/me | ✅ Réussi | 50 | 20063 | 4013 | 11.94 | 22 | 26 | 0 / 0 |  |
| PERF-05 | GET /api/reservations (100 lignes) | ✅ Réussi | 50 | 3214 | 643 | 76.66 | 171 | 193 | 0 / 0 |  |
| PERF-06 | POST /api/login (bcrypt) | ✅ Réussi | 10 | 232 | 46 | 210.22 | 280 | 285 | 0 / 0 |  |
| PERF-07 | POST /api/register | ✅ Réussi | 5 | 119 | 40 | 122.66 | 249 | 254 | 0 / 0 |  |
| PERF-08 | GET /rooms.html | ✅ Réussi | 100 | 9107 | 1822 | 54.3 | 84 | 105 | 0 / 0 |  |
| PERF-09 | 20 réservations simultanées, même créneau | ✅ Réussi | 20 | 20 | - | - | - | - | 0 / 0 | 1 acceptée(s), 19 conflit(s) en 22 ms |
| PERF-10 | 50 réservations simultanées, créneaux distincts | ✅ Réussi | 50 | 50 | - | - | - | - | 0 / 0 | 50/50 acceptées en 41 ms |
| PERF-11 | Mixte : chambres + session + réservations | ✅ Réussi | 50 | 22845 | 1523 | 32.29 | 75 | 93 | 0 / 0 |  |
| PERF-12a | Vague 1 /api/rooms | ✅ Réussi | 50 | 10570 | 2114 | 23.11 | 40 | 51 | 0 / 0 |  |
| PERF-12b | Vague 2 /api/rooms | ✅ Réussi | 50 | 11482 | 2297 | 21.23 | 43 | 49 | 0 / 0 |  |
| PERF-12 | Stabilité mémoire | ✅ Réussi | - | - | - | - | - | - | 0 / 0 | RSS 161 → 162 Mo ; p97,5 40 → 43 ms |

## Tests E2E dans le navigateur (14 cas)

Outil : Playwright (Chromium) · Code : `tests/e2e/` · Exports : [e2e-results.json](executions/e2e-results.json), captures d'écran dans [executions/captures/](executions/captures/) · Date d'exécution : 07/12/2026 11:35:13

| ID | Cas de test (résultat attendu) | Résultat obtenu | Durée | Preuve |
|---|---|---|---|---|
| E2E-01 | inscription réussie : message de succès puis redirection vers la connexion | ✅ Réussi | 4904 ms | [E2E-01-inscription-ok](executions/captures/E2E-01-inscription-ok.png) |
| E2E-02 | inscription refusée : e-mail invalide puis mot de passe trop faible | ✅ Réussi | 3255 ms | [E2E-02-inscription-invalide](executions/captures/E2E-02-inscription-invalide.png) |
| E2E-03 | inscription refusée : e-mail déjà utilisé | ✅ Réussi | 6733 ms | [E2E-03-email-existant](executions/captures/E2E-03-email-existant.png) |
| E2E-04 | connexion refusée avec un mauvais mot de passe | ✅ Réussi | 4365 ms | [E2E-04-connexion-refusee](executions/captures/E2E-04-connexion-refusee.png) |
| E2E-05 | connexion réussie : session conservée après rechargement de la page | ✅ Réussi | 6028 ms | [E2E-05-liste-chambres](executions/captures/E2E-05-liste-chambres.png) |
| E2E-06 | page protégée sans session : redirection vers la connexion | ✅ Réussi | 1338 ms | - |
| E2E-07 | liste et filtres : capacité, équipement, et chambre hors service non réservable | ✅ Réussi | 5841 ms | [E2E-07-filtres](executions/captures/E2E-07-filtres.png) |
| E2E-08 | réservation : choix du créneau, récapitulatif, confirmation | ✅ Réussi | 6780 ms | - |
| E2E-09 | annulation au récapitulatif : rien n’est enregistré | ✅ Réussi | 7158 ms | - |
| E2E-10 | conflit : un second utilisateur ne peut pas réserver un créneau déjà pris | ✅ Réussi | 10895 ms | [E2E-10-conflit](executions/captures/E2E-10-conflit.png) |
| E2E-11 | recherche par créneau : la chambre réservée disparaît des résultats | ✅ Réussi | 7715 ms | [E2E-11-recherche-creneau](executions/captures/E2E-11-recherche-creneau.png) |
| E2E-12 | mes réservations : affichage puis annulation après confirmation | ✅ Réussi | 8343 ms | - |
| E2E-13 | XSS : un nom d’utilisateur contenant du HTML est affiché comme du texte, jamais exécuté | ✅ Réussi | 4769 ms | [E2E-13-xss-neutralise](executions/captures/E2E-13-xss-neutralise.png) |
| E2E-14 | déconnexion : retour à la connexion et pages protégées inaccessibles | ✅ Réussi | 5068 ms | [E2E-14-deconnexion](executions/captures/E2E-14-deconnexion.png) |

## Contrôle de l'efficacité des tests : mutation manuelle (10/10 mutants tués)

Script : `scripts/mutation.py` · Export : [mutation-results.json](executions/mutation-results.json). Un bug est injecté à la fois dans le code ; il est « tué » si au moins un test échoue.

| Mutant | Bug injecté | Tué ? | Tests qui l'ont détecté |
|---|---|---|---|
| M01 | Créneaux adjacents considérés comme chevauchants | ✅ oui | UT-18, IT-10, IT-14 |
| M02 | Longueur minimale du mot de passe abaissée à 6 | ✅ oui | UT-07 |
| M03 | E-mail non normalisé en minuscules | ✅ oui | UT-01, IT-01, IT-02, IT-04 |
| M04 | Réservation en cours considérée comme passée | ✅ oui | UT-19 |
| M05 | Plus de contrôle de disponibilité à la réservation | ✅ oui | IT-14 |
| M06 | Annulation possible de la réservation d'un autre (IDOR) | ✅ oui | IT-19, SEC-15 |
| M07 | Session expirée ou jeton inconnu acceptés | ✅ oui | SEC-11, SEC-15, SEC-16 |
| M08 | Filtre équipements en OU au lieu de ET | ✅ oui | IT-09 |
| M09 | Limitation des tentatives de connexion supprimée | ✅ oui | SEC-09, SEC-21 |
| M10 | En-tête anti-clickjacking supprimé | ✅ oui | SEC-17 |

## Annexe : captures d'écran des tests E2E

### E2E-01-inscription-ok

E2E-01 : inscription réussie : message de succès puis redirection vers la connexion

![E2E-01-inscription-ok](executions/captures/E2E-01-inscription-ok.png)

### E2E-02-inscription-invalide

E2E-02 : inscription refusée : e-mail invalide puis mot de passe trop faible

![E2E-02-inscription-invalide](executions/captures/E2E-02-inscription-invalide.png)

### E2E-03-email-existant

E2E-03 : inscription refusée : e-mail déjà utilisé

![E2E-03-email-existant](executions/captures/E2E-03-email-existant.png)

### E2E-04-connexion-refusee

E2E-04 : connexion refusée avec un mauvais mot de passe

![E2E-04-connexion-refusee](executions/captures/E2E-04-connexion-refusee.png)

### E2E-05-liste-chambres

E2E-05 : connexion réussie : session conservée après rechargement de la page

![E2E-05-liste-chambres](executions/captures/E2E-05-liste-chambres.png)

### E2E-07-filtres

E2E-07 : liste et filtres : capacité, équipement, et chambre hors service non réservable

![E2E-07-filtres](executions/captures/E2E-07-filtres.png)

### E2E-08a-recapitulatif

E2E-08a :  (étape a)

![E2E-08a-recapitulatif](executions/captures/E2E-08a-recapitulatif.png)

### E2E-08b-reservation-confirmee

E2E-08b :  (étape b)

![E2E-08b-reservation-confirmee](executions/captures/E2E-08b-reservation-confirmee.png)

### E2E-10-conflit

E2E-10 : conflit : un second utilisateur ne peut pas réserver un créneau déjà pris

![E2E-10-conflit](executions/captures/E2E-10-conflit.png)

### E2E-11-recherche-creneau

E2E-11 : recherche par créneau : la chambre réservée disparaît des résultats

![E2E-11-recherche-creneau](executions/captures/E2E-11-recherche-creneau.png)

### E2E-12a-mes-reservations

E2E-12a :  (étape a)

![E2E-12a-mes-reservations](executions/captures/E2E-12a-mes-reservations.png)

### E2E-12b-annulation

E2E-12b :  (étape b)

![E2E-12b-annulation](executions/captures/E2E-12b-annulation.png)

### E2E-13-xss-neutralise

E2E-13 : XSS : un nom d’utilisateur contenant du HTML est affiché comme du texte, jamais exécuté

![E2E-13-xss-neutralise](executions/captures/E2E-13-xss-neutralise.png)

### E2E-14-deconnexion

E2E-14 : déconnexion : retour à la connexion et pages protégées inaccessibles

![E2E-14-deconnexion](executions/captures/E2E-14-deconnexion.png)
