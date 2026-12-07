import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'Motdepasse1';
const shot = (page: Page, id: string, fullPage = true) => page.screenshot({ path: `docs/executions/captures/${id}.png`, fullPage });
let seq = 0;
const email = (p = 'e2e') => `${p}.${Date.now()}.${++seq}@test.fr`;

async function register(page: Page, username: string, mail: string, password = PASSWORD) {
  await page.goto('/register.html');
  await page.getByLabel("Nom d'utilisateur").fill(username);
  await page.getByLabel('Adresse e-mail').fill(mail);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Créer mon compte' }).click();
}

async function login(page: Page, mail: string, password = PASSWORD) {
  await page.goto('/');
  await page.getByLabel('Adresse e-mail').fill(mail);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

async function newUser(page: Page, username = 'Voyageur') {
  const mail = email(username.toLowerCase().replace(/[^a-z]/g, '') || 'user');
  await register(page, username, mail);
  await expect(page.getByRole('alert')).toContainText('Compte créé avec succès');
  await login(page, mail);
  await expect(page).toHaveURL(/rooms\.html/);
  return mail;
}

/** Ouvre la modale de réservation de la chambre `name` et choisit le créneau. */
async function chooseSlot(page: Page, name: string, date: string, start: string, end: string) {
  await page.getByTestId('room-card').filter({ hasText: name }).getByRole('button', { name: 'Réserver' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Date').fill(date);
  await dialog.getByLabel('Heure de début').selectOption({ label: start });
  await dialog.getByLabel('Heure de fin').selectOption({ label: end });
  await dialog.getByRole('button', { name: 'Continuer' }).click();
  return dialog;
}

const inDays = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

test('E2E-01 inscription réussie : message de succès puis redirection vers la connexion', async ({ page }) => {
  await register(page, 'Alice', email('alice'));
  await expect(page.getByRole('alert')).toHaveText('Compte créé avec succès ! Redirection vers la connexion…');
  await shot(page, 'E2E-01-inscription-ok');
  await expect(page).toHaveURL(/\/\?registered=1/);
  await expect(page.getByRole('alert')).toContainText('Vous pouvez vous connecter');
});

test('E2E-02 inscription refusée : e-mail invalide puis mot de passe trop faible', async ({ page }) => {
  await register(page, 'Bob', 'bob-sans-arobase');
  await expect(page.getByRole('alert')).toHaveText("L'adresse e-mail n'est pas valide");
  await register(page, 'Bob', email('bob'), 'court1');
  await expect(page.getByRole('alert')).toHaveText('Le mot de passe doit faire au moins 8 caractères');
  await shot(page, 'E2E-02-inscription-invalide');
});

test('E2E-03 inscription refusée : e-mail déjà utilisé', async ({ page }) => {
  const mail = email('doublon');
  await register(page, 'Premier', mail);
  await expect(page.getByRole('alert')).toContainText('Compte créé');
  await register(page, 'Second', mail);
  await expect(page.getByRole('alert')).toHaveText('Cet e-mail est déjà utilisé');
  await shot(page, 'E2E-03-email-existant');
});

test('E2E-04 connexion refusée avec un mauvais mot de passe', async ({ page }) => {
  const mail = email('carla');
  await register(page, 'Carla', mail);
  await expect(page.getByRole('alert')).toContainText('Compte créé');
  await login(page, mail, 'MauvaisMdp9');
  await expect(page.getByRole('alert')).toHaveText('E-mail ou mot de passe incorrect');
  await expect(page).toHaveURL(/\/(\?registered=1)?$/);
  await shot(page, 'E2E-04-connexion-refusee');
});

test('E2E-05 connexion réussie : session conservée après rechargement de la page', async ({ page }) => {
  await newUser(page, 'David');
  await expect(page.getByTestId('current-user')).toHaveText('David');
  await page.reload();
  await expect(page).toHaveURL(/rooms\.html/);
  await expect(page.getByTestId('current-user')).toHaveText('David');
  await shot(page, 'E2E-05-liste-chambres');
});

test('E2E-06 page protégée sans session : redirection vers la connexion', async ({ page }) => {
  await page.goto('/reservations.html');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('E2E-07 liste et filtres : capacité, équipement, et chambre hors service non réservable', async ({ page }) => {
  await newUser(page, 'Emma');
  await expect(page.getByTestId('room-card')).toHaveCount(10);
  const off = page.getByTestId('room-card').filter({ hasText: 'Chambre Patio' });
  await expect(off.getByText('Hors service')).toBeVisible();
  await expect(off.getByRole('button', { name: 'Réserver' })).toBeDisabled();
  const search = page.getByRole('form', { name: 'Filtrer les chambres' });
  await search.getByLabel('Capacité min.').selectOption('4');
  await search.getByLabel('Équipement').selectOption('vue');
  await search.getByRole('button', { name: 'Rechercher' }).click();
  await expect(page.getByTestId('room-card')).toHaveCount(2);
  await expect(page.locator('#results-title')).toHaveText('2 chambre(s)');
  await shot(page, 'E2E-07-filtres');
});

test('E2E-08 réservation : choix du créneau, récapitulatif, confirmation', async ({ page }) => {
  await newUser(page, 'Farid');
  const dialog = await chooseSlot(page, 'Suite Junior', inDays(2), '10:00', '12:00');
  await expect(dialog.locator('#recap')).toContainText('Suite Junior');
  await expect(dialog.locator('#recap')).toContainText('10:00 – 12:00 (2 h)');
  // Régression : à l'étape récapitulatif, seuls « Modifier » et « Confirmer » doivent être visibles.
  await expect(dialog.getByRole('button', { name: 'Continuer' })).toBeHidden();
  await expect(dialog.getByRole('button', { name: 'Modifier' })).toBeVisible();
  await shot(page, 'E2E-08a-recapitulatif', false);
  await dialog.getByRole('button', { name: 'Confirmer la réservation' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Réservation confirmée : Suite Junior');
  await shot(page, 'E2E-08b-reservation-confirmee');
});

test('E2E-09 annulation au récapitulatif : rien n’est enregistré', async ({ page }) => {
  await newUser(page, 'Gaelle');
  const dialog = await chooseSlot(page, 'Loft Atelier', inDays(3), '14:00', '16:00');
  await dialog.getByRole('button', { name: 'Annuler' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('link', { name: 'Mes réservations' }).click();
  await expect(page.getByText('Aucune réservation à venir.')).toBeVisible();
});

test('E2E-10 conflit : un second utilisateur ne peut pas réserver un créneau déjà pris', async ({ page, browser }) => {
  const date = inDays(4);
  await newUser(page, 'Hugo');
  await (await chooseSlot(page, 'Studio Affaires', date, '09:00', '11:00')).getByRole('button', { name: 'Confirmer la réservation' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Réservation confirmée');

  const other = await (await browser.newContext({ locale: 'fr-FR' })).newPage();
  await newUser(other, 'Ines');
  const dialog = await chooseSlot(other, 'Studio Affaires', date, '10:00', '12:00');
  await dialog.getByRole('button', { name: 'Confirmer la réservation' }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Chambre déjà réservée sur ce créneau');
  await expect(dialog.locator('#b-booked')).toContainText('09:00–11:00');
  await shot(other, 'E2E-10-conflit');
});

test('E2E-11 recherche par créneau : la chambre réservée disparaît des résultats', async ({ page }) => {
  const date = inDays(5);
  await newUser(page, 'Jade');
  await (await chooseSlot(page, 'Chambre Familiale', date, '08:00', '20:00')).getByRole('button', { name: 'Confirmer la réservation' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Réservation confirmée');
  const search = page.getByRole('form', { name: 'Filtrer les chambres' });
  await search.getByLabel('Date').fill(date);
  await search.getByLabel('Début').selectOption({ label: '10:00' });
  await search.getByLabel('Fin').selectOption({ label: '12:00' });
  await search.getByRole('button', { name: 'Rechercher' }).click();
  await expect(page.getByTestId('room-card')).toHaveCount(8);
  await expect(page.getByTestId('room-card').filter({ hasText: 'Chambre Familiale' })).toHaveCount(0);
  await shot(page, 'E2E-11-recherche-creneau');
});

test('E2E-12 mes réservations : affichage puis annulation après confirmation', async ({ page }) => {
  await newUser(page, 'Karim');
  await (await chooseSlot(page, 'Dortoir Groupe', inDays(6), '15:00', '17:00')).getByRole('button', { name: 'Confirmer la réservation' }).click();
  await expect(page.getByRole('alert').first()).toContainText('Réservation confirmée');
  await page.getByRole('link', { name: 'Mes réservations' }).click();
  const item = page.getByTestId('res-upcoming');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('Dortoir Groupe');
  await expect(item).toContainText('15:00 – 17:00');
  await shot(page, 'E2E-12a-mes-reservations');
  page.once('dialog', (d) => d.accept());
  await item.getByRole('button', { name: 'Annuler' }).click();
  await expect(page.getByRole('alert')).toHaveText('Réservation annulée.');
  await expect(page.getByText('Aucune réservation à venir.')).toBeVisible();
  await shot(page, 'E2E-12b-annulation');
});

test('E2E-13 XSS : un nom d’utilisateur contenant du HTML est affiché comme du texte, jamais exécuté', async ({ page }) => {
  let alerted = false;
  page.on('dialog', (d) => {
    alerted = true;
    d.dismiss();
  });
  const payload = '<img src=x onerror=alert(1)>';
  await newUser(page, payload);
  await expect(page.getByTestId('current-user')).toHaveText(payload);
  await expect(page.locator('nav img')).toHaveCount(0);
  expect(alerted).toBe(false);
  await shot(page, 'E2E-13-xss-neutralise');
});

test('E2E-14 déconnexion : retour à la connexion et pages protégées inaccessibles', async ({ page }) => {
  await newUser(page, 'Lina');
  await page.getByRole('button', { name: 'Se déconnecter' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/rooms.html');
  await expect(page).toHaveURL(/\/$/);
  await shot(page, 'E2E-14-deconnexion');
});
