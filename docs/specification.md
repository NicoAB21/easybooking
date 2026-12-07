# Spécification fonctionnelle — EasyBooking

**Équipe** : Nicolas ARCHAMBAULT--BONNET, Kelyan KARAOUNI, Ismaël GENET
**Source** : [sujet du projet](sujet/sujet-easybooking.docx) (M1-XDMFS-14 / DEV2-2)

Ce document traduit le sujet en parcours utilisateur, exigences testables (FR-xxx) et critères de réussite
mesurables (SC-xxx), référencés par le [plan de test](plan-de-test.md).

## Parcours utilisateur

### Parcours 1 — Créer un compte et se connecter (priorité P1)

Un visiteur crée un compte avec un nom d'utilisateur, une adresse e-mail et un mot de passe,
puis se connecte avec son e-mail et son mot de passe. Il reste connecté (même après
rechargement de la page) jusqu'à ce qu'il clique sur « Se déconnecter ».

**Pourquoi cette priorité**: Toutes les autres fonctions exigent un utilisateur connecté.

**Test indépendant**: Inscription, connexion, rechargement de la page (toujours connecté),
déconnexion (retour à l'écran de connexion).

**Scénarios d'acceptation**:

1. **Étant donné** un visiteur sur la page d'inscription, **quand** il saisit un nom d'utilisateur,
   un e-mail valide et un mot de passe conforme puis valide, **alors** un message de réussite
   s'affiche et il peut se connecter.
2. **Étant donné** un e-mail déjà utilisé, **quand** un visiteur tente de s'inscrire avec, **alors**
   l'inscription est refusée avec le message « Cet e-mail est déjà utilisé ».
3. **Étant donné** un e-mail mal formé ou un mot de passe trop faible, **quand** le visiteur valide,
   **alors** l'inscription est refusée et le message indique le champ fautif et la règle.
4. **Étant donné** un compte existant, **quand** l'utilisateur saisit le bon e-mail et le bon mot de
   passe, **alors** il accède à l'application.
5. **Étant donné** un compte existant, **quand** l'utilisateur saisit un mauvais mot de passe ou un
   e-mail inconnu, **alors** l'accès est refusé avec le même message générique « E-mail ou mot
   de passe incorrect » (on ne révèle pas si l'e-mail existe).
6. **Étant donné** un utilisateur connecté, **quand** il recharge la page, **alors** il est toujours
   connecté ; **quand** il se déconnecte, **alors** les pages protégées ne sont plus accessibles.

---

### Parcours 2 — Consulter les chambres disponibles (priorité P1)

L'utilisateur connecté voit la liste des chambres sous forme de cartes (photo, nom, capacité,
équipements, état). Il peut filtrer par capacité minimale, par équipement et par créneau
(date + heures) pour ne voir que les chambres libres sur ce créneau.

**Pourquoi cette priorité**: On ne peut pas réserver sans voir les chambres.

**Test indépendant**: Avec un jeu de chambres de démonstration, vérifier l'affichage complet,
puis chaque filtre seul et combiné.

**Scénarios d'acceptation**:

1. **Étant donné** un utilisateur connecté, **quand** il ouvre la page des chambres, **alors** chaque
   chambre en service apparaît avec son nom, sa capacité et ses équipements.
2. **Étant donné** la liste affichée, **quand** il filtre « capacité ≥ 4 », **alors** seules les
   chambres de capacité 4 ou plus restent.
3. **Étant donné** la liste affichée, **quand** il filtre par un équipement (ex. « Wi-Fi »),
   **alors** seules les chambres qui ont cet équipement restent.
4. **Étant donné** une chambre déjà réservée le 15/01 de 10h à 12h, **quand** il filtre sur le 15/01
   de 11h à 13h, **alors** cette chambre n'apparaît pas comme disponible.
5. **Étant donné** une chambre marquée « hors service », **quand** il consulte la liste, **alors**
   elle n'est pas réservable.

---

### Parcours 3 — Réserver une chambre pour un créneau (priorité P1)

L'utilisateur sélectionne une chambre, choisit une date, une heure de début et une heure de
fin, voit un récapitulatif et confirme. La réservation n'est enregistrée qu'après
confirmation, et le créneau devient indisponible pour les autres.

**Pourquoi cette priorité**: C'est la fonction cœur de l'application.

**Test indépendant**: Réserver un créneau libre (succès), puis tenter le même créneau avec un
autre compte (refus).

**Scénarios d'acceptation**:

1. **Étant donné** une chambre libre sur le créneau, **quand** l'utilisateur choisit le créneau,
   **alors** un récapitulatif (chambre, date, horaires) lui demande de confirmer.
2. **Étant donné** le récapitulatif, **quand** il confirme, **alors** la réservation est enregistrée,
   un message de succès s'affiche et le créneau devient indisponible.
3. **Étant donné** le récapitulatif, **quand** il annule la confirmation, **alors** rien n'est
   enregistré.
4. **Étant donné** un créneau qui chevauche une réservation existante sur la même chambre,
   **quand** il confirme, **alors** la réservation est refusée avec le message « Chambre déjà
   réservée sur ce créneau ».
5. **Étant donné** un créneau dans le passé, une heure de fin ≤ heure de début ou des horaires hors
   plage d'ouverture, **quand** il confirme, **alors** la réservation est refusée avec un
   message explicite.

---

### Parcours 4 — Consulter et annuler ses réservations (priorité P2)

L'utilisateur voit la liste de ses réservations à venir et passées (nom de la chambre, date,
créneau) et peut annuler une réservation à venir.

**Pourquoi cette priorité**: Utile mais l'application a déjà de la valeur sans annulation.

**Test indépendant**: Créer deux réservations (une à venir, une passée via les données de
démo), vérifier les deux sections, annuler celle à venir.

**Scénarios d'acceptation**:

1. **Étant donné** un utilisateur avec des réservations, **quand** il ouvre « Mes réservations »,
   **alors** il voit deux sections « À venir » et « Passées », chaque ligne indiquant la
   chambre, la date et le créneau.
2. **Étant donné** une réservation à venir, **quand** il clique « Annuler » et confirme, **alors** elle
   disparaît des réservations à venir et le créneau redevient disponible.
3. **Étant donné** une réservation passée, **quand** il consulte la liste, **alors** aucune option
   d'annulation n'est proposée et le serveur refuse toute tentative.
4. **Étant donné** deux utilisateurs A et B, **quand** A consulte ses réservations, **alors** il ne
   voit jamais celles de B, et toute tentative d'annuler une réservation de B est refusée.

---

### Cas limites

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

## Exigences

### Exigences fonctionnelles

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

### Entités

- **Utilisateur** : nom d'utilisateur, e-mail (unique), empreinte du mot de passe, date de
  création. Possède des réservations.
- **Chambre** : nom, capacité, liste d'équipements, photo, état (en service / hors service).
- **Réservation** : utilisateur, chambre, date, heure de début, heure de fin, statut (active /
  annulée), date de création. Deux réservations actives d'une même chambre ne se chevauchent
  jamais.

## Critères de réussite

### Résultats mesurables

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

## Hypothèses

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
