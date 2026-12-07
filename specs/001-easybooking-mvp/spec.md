# Feature Specification: EasyBooking MVP

**Feature Branch**: `001-easybooking-mvp`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Mini-application web EasyBooking (sujet M1-XDMFS-14 / DEV2-2) :
créer un compte, se connecter (session maintenue jusqu'à la déconnexion), voir la liste des
chambres disponibles avec filtres, réserver une chambre pour un créneau horaire précis avec
confirmation, consulter ses réservations passées et à venir et les annuler. DA inspirée de
Booking. L'application sert de support à au moins 4 types de tests (unitaires, intégration,
performance, sécurité), 10 cas minimum par type."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Créer un compte et se connecter (Priority: P1)

Un visiteur crée un compte avec un nom d'utilisateur, une adresse e-mail et un mot de passe,
puis se connecte avec son e-mail et son mot de passe. Il reste connecté (même après
rechargement de la page) jusqu'à ce qu'il clique sur « Se déconnecter ».

**Why this priority**: Toutes les autres fonctions exigent un utilisateur connecté.

**Independent Test**: Inscription, connexion, rechargement de la page (toujours connecté),
déconnexion (retour à l'écran de connexion).

**Acceptance Scenarios**:

1. **Given** un visiteur sur la page d'inscription, **When** il saisit un nom d'utilisateur,
   un e-mail valide et un mot de passe conforme puis valide, **Then** un message de réussite
   s'affiche et il peut se connecter.
2. **Given** un e-mail déjà utilisé, **When** un visiteur tente de s'inscrire avec, **Then**
   l'inscription est refusée avec le message « Cet e-mail est déjà utilisé ».
3. **Given** un e-mail mal formé ou un mot de passe trop faible, **When** le visiteur valide,
   **Then** l'inscription est refusée et le message indique le champ fautif et la règle.
4. **Given** un compte existant, **When** l'utilisateur saisit le bon e-mail et le bon mot de
   passe, **Then** il accède à l'application.
5. **Given** un compte existant, **When** l'utilisateur saisit un mauvais mot de passe ou un
   e-mail inconnu, **Then** l'accès est refusé avec le même message générique « E-mail ou mot
   de passe incorrect » (on ne révèle pas si l'e-mail existe).
6. **Given** un utilisateur connecté, **When** il recharge la page, **Then** il est toujours
   connecté ; **When** il se déconnecte, **Then** les pages protégées ne sont plus accessibles.

---

### User Story 2 - Consulter les chambres disponibles (Priority: P1)

L'utilisateur connecté voit la liste des chambres sous forme de cartes (photo, nom, capacité,
équipements, état). Il peut filtrer par capacité minimale, par équipement et par créneau
(date + heures) pour ne voir que les chambres libres sur ce créneau.

**Why this priority**: On ne peut pas réserver sans voir les chambres.

**Independent Test**: Avec un jeu de chambres de démonstration, vérifier l'affichage complet,
puis chaque filtre seul et combiné.

**Acceptance Scenarios**:

1. **Given** un utilisateur connecté, **When** il ouvre la page des chambres, **Then** chaque
   chambre en service apparaît avec son nom, sa capacité et ses équipements.
2. **Given** la liste affichée, **When** il filtre « capacité ≥ 4 », **Then** seules les
   chambres de capacité 4 ou plus restent.
3. **Given** la liste affichée, **When** il filtre par un équipement (ex. « Wi-Fi »),
   **Then** seules les chambres qui ont cet équipement restent.
4. **Given** une chambre déjà réservée le 15/01 de 10h à 12h, **When** il filtre sur le 15/01
   de 11h à 13h, **Then** cette chambre n'apparaît pas comme disponible.
5. **Given** une chambre marquée « hors service », **When** il consulte la liste, **Then**
   elle n'est pas réservable.

---

### User Story 3 - Réserver une chambre pour un créneau (Priority: P1)

L'utilisateur sélectionne une chambre, choisit une date, une heure de début et une heure de
fin, voit un récapitulatif et confirme. La réservation n'est enregistrée qu'après
confirmation, et le créneau devient indisponible pour les autres.

**Why this priority**: C'est la fonction cœur de l'application.

**Independent Test**: Réserver un créneau libre (succès), puis tenter le même créneau avec un
autre compte (refus).

**Acceptance Scenarios**:

1. **Given** une chambre libre sur le créneau, **When** l'utilisateur choisit le créneau,
   **Then** un récapitulatif (chambre, date, horaires) lui demande de confirmer.
2. **Given** le récapitulatif, **When** il confirme, **Then** la réservation est enregistrée,
   un message de succès s'affiche et le créneau devient indisponible.
3. **Given** le récapitulatif, **When** il annule la confirmation, **Then** rien n'est
   enregistré.
4. **Given** un créneau qui chevauche une réservation existante sur la même chambre,
   **When** il confirme, **Then** la réservation est refusée avec le message « Chambre déjà
   réservée sur ce créneau ».
5. **Given** un créneau dans le passé, une heure de fin ≤ heure de début ou des horaires hors
   plage d'ouverture, **When** il confirme, **Then** la réservation est refusée avec un
   message explicite.

---

### User Story 4 - Consulter et annuler ses réservations (Priority: P2)

L'utilisateur voit la liste de ses réservations à venir et passées (nom de la chambre, date,
créneau) et peut annuler une réservation à venir.

**Why this priority**: Utile mais l'application a déjà de la valeur sans annulation.

**Independent Test**: Créer deux réservations (une à venir, une passée via les données de
démo), vérifier les deux sections, annuler celle à venir.

**Acceptance Scenarios**:

1. **Given** un utilisateur avec des réservations, **When** il ouvre « Mes réservations »,
   **Then** il voit deux sections « À venir » et « Passées », chaque ligne indiquant la
   chambre, la date et le créneau.
2. **Given** une réservation à venir, **When** il clique « Annuler » et confirme, **Then** elle
   disparaît des réservations à venir et le créneau redevient disponible.
3. **Given** une réservation passée, **When** il consulte la liste, **Then** aucune option
   d'annulation n'est proposée et le serveur refuse toute tentative.
4. **Given** deux utilisateurs A et B, **When** A consulte ses réservations, **Then** il ne
   voit jamais celles de B, et toute tentative d'annuler une réservation de B est refusée.

---

### Edge Cases

- Deux utilisateurs confirment le même créneau sur la même chambre au même moment : une seule
  réservation est acceptée, l'autre reçoit le message de conflit.
- Créneaux adjacents (10h-11h puis 11h-12h) : autorisés, ce n'est pas un chevauchement.
- E-mail saisi avec majuscules ou espaces autour : normalisé (minuscules, sans espaces) avant
  comparaison, donc « Bob@Mail.com » et « bob@mail.com » sont le même compte.
- Champs contenant du HTML ou du script (`<script>…`) : enregistrés tels quels mais affichés
  comme du texte, jamais exécutés.
- Champs contenant des caractères SQL (`' OR 1=1 --`) : traités comme du texte ordinaire.
- Session expirée ou jeton falsifié : l'utilisateur est renvoyé à la page de connexion.
- Requêtes très nombreuses sur la connexion : les tentatives répétées sont ralenties ou
  bloquées temporairement.
- Aucune chambre ne correspond aux filtres : message « Aucune chambre ne correspond à votre
  recherche ».

## Requirements *(mandatory)*

### Functional Requirements

**Compte et session**

- **FR-001**: Le système DOIT permettre l'inscription avec nom d'utilisateur (3 à 30
  caractères), e-mail et mot de passe.
- **FR-002**: Le système DOIT refuser un e-mail de format invalide.
- **FR-003**: Le système DOIT refuser un mot de passe de moins de 8 caractères ou sans au moins
  une lettre et un chiffre.
- **FR-004**: Le système DOIT refuser un e-mail déjà utilisé (comparaison insensible à la casse).
- **FR-005**: Le système DOIT afficher un message de réussite après inscription et un message
  explicite pour chaque erreur.
- **FR-006**: Le système DOIT authentifier par e-mail + mot de passe et renvoyer un message
  générique en cas d'échec.
- **FR-007**: Le système DOIT maintenir la session jusqu'à la déconnexion explicite (ou
  expiration de sécurité après 24 h) et la conserver au rechargement de la page.
- **FR-008**: Le système DOIT refuser l'accès aux pages et données protégées sans session
  valide.
- **FR-009**: Le système NE DOIT JAMAIS stocker ni renvoyer un mot de passe en clair.
- **FR-010**: Le système DOIT limiter les tentatives de connexion répétées (au plus 10 tentatives
  par minute pour un même compte depuis une même adresse IP).

**Chambres**

- **FR-011**: Le système DOIT stocker les chambres avec nom, capacité, équipements, photo et
  état (en service / hors service), et fournir un jeu de démonstration d'au moins 8 chambres.
- **FR-012**: Le système DOIT afficher les chambres sous forme de cartes.
- **FR-013**: Le système DOIT permettre de filtrer par capacité minimale, par équipement et par
  créneau ; les filtres se combinent.

**Réservations**

- **FR-014**: Le système DOIT permettre de réserver une chambre pour une date, une heure de
  début et une heure de fin (heures pleines, entre 08:00 et 20:00, donc durée de 1 h à 12 h).
- **FR-015**: Le système DOIT refuser un créneau passé, une fin ≤ début, ou des horaires hors
  plage.
- **FR-016**: Le système DOIT refuser toute réservation qui chevauche une réservation active
  sur la même chambre, y compris en cas de requêtes simultanées.
- **FR-017**: Le système DOIT demander une confirmation explicite avant d'enregistrer une
  réservation.
- **FR-018**: Le système DOIT refuser la réservation d'une chambre hors service ou inexistante.

**Mes réservations**

- **FR-019**: Le système DOIT lister les réservations de l'utilisateur connecté en deux
  groupes, à venir et passées, avec nom de chambre, date et créneau.
- **FR-020**: Le système DOIT permettre d'annuler une réservation à venir, après confirmation,
  ce qui libère le créneau.
- **FR-021**: Le système DOIT refuser l'annulation d'une réservation passée ou appartenant à
  un autre utilisateur, sans révéler l'existence de cette dernière.

**Interface et API**

- **FR-022**: L'interface DOIT reprendre l'esprit visuel de Booking (bandeau bleu nuit,
  boutons bleus, accents jaunes, cartes) sans en reprendre le nom ni le logo.
- **FR-023**: L'interface DOIT afficher tout contenu saisi par un utilisateur comme du texte.
- **FR-024**: L'API DOIT être documentée (chaque route, entrée, sortie et code d'erreur) pour
  expliquer comment l'interface récupère et envoie les données.

### Key Entities

- **Utilisateur** : nom d'utilisateur, e-mail (unique), empreinte du mot de passe, date de
  création. Possède des réservations.
- **Chambre** : nom, capacité, liste d'équipements, photo, état (en service / hors service).
- **Réservation** : utilisateur, chambre, date, heure de début, heure de fin, statut (active /
  annulée), date de création. Deux réservations actives d'une même chambre ne se chevauchent
  jamais.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un nouvel utilisateur crée son compte et effectue sa première réservation en
  moins de 2 minutes.
- **SC-002**: La liste des chambres répond en moins de 300 ms pour 95 % des requêtes avec 50
  utilisateurs simultanés.
- **SC-003**: Sur 20 demandes simultanées pour le même créneau de la même chambre, exactement
  une est acceptée (zéro double réservation).
- **SC-004**: Le système supporte 100 requêtes par seconde sur la connexion et la consultation
  sans erreur serveur.
- **SC-005**: Aucun des tests de sécurité (injection, script, accès sans session, accès aux
  données d'autrui, mot de passe en clair) ne réussit à contourner les règles.
- **SC-006**: Au moins 4 types de tests, chacun avec au moins 10 cas, passent tous sur la
  version rendue.
- **SC-007**: Chaque exigence FR-001 à FR-024 est reliée à au moins un cas de test dans le plan
  de test.

## Assumptions

- Une « chambre » est réservée à l'heure (créneau horaire), comme le demande le sujet, et non
  à la nuitée.
- L'« état de disponibilité » d'une chambre combine son état de service et ses créneaux déjà
  réservés : confirmer une réservation rend le créneau indisponible.
- Pas de gestion des chambres par un administrateur : elles sont chargées par un jeu de
  données de démonstration.
- Pas de paiement, d'e-mail de confirmation ni de réinitialisation de mot de passe (hors
  sujet).
- Les horaires sont exprimés dans le fuseau du serveur (Europe/Paris).
- Une application en français, utilisée sur ordinateur ; un affichage mobile correct est
  souhaité mais n'est pas testé.
- Application lancée en local pour la démonstration ; pas de mise en production exigée.
