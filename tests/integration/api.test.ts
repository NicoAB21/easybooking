import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { PASSWORD, dayOffset, loggedAgent, makeApp, uniqueEmail } from '../helpers.ts';

// Chaque test part d'une base neuve (10 chambres de démo, aucun utilisateur).
let ctx: ReturnType<typeof makeApp>;
beforeEach(() => {
  ctx = makeApp();
});

const TOMORROW = dayOffset(1);

describe('US1 — Compte et session', () => {
  it('IT-01 inscription valide : 201, compte renvoyé sans mot de passe, e-mail normalisé', async () => {
    const res = await request(ctx.app).post('/api/register').send({ username: ' alice ', email: ' Alice@Test.FR ', password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), username: 'alice', email: 'alice@test.fr' });
  });

  it('IT-02 inscription avec un e-mail déjà utilisé (casse différente) : 409', async () => {
    await request(ctx.app).post('/api/register').send({ username: 'alice', email: 'alice@test.fr', password: PASSWORD }).expect(201);
    const res = await request(ctx.app).post('/api/register').send({ username: 'alice2', email: 'ALICE@test.fr', password: PASSWORD });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Cet e-mail est déjà utilisé');
  });

  it('IT-03 inscription invalide : 400 avec message explicite et aucun compte créé', async () => {
    const res = await request(ctx.app).post('/api/register').send({ username: 'bob', email: 'pas-un-email', password: PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/e-mail/);
    const { n } = ctx.db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
    expect(n).toBe(0);
  });

  it('IT-04 connexion valide : cookie de session posé et /api/me renvoie le compte', async () => {
    const email = uniqueEmail();
    await request(ctx.app).post('/api/register').send({ username: 'carla', email, password: PASSWORD });
    const agent = request.agent(ctx.app);
    const login = await agent.post('/api/login').send({ email: email.toUpperCase(), password: PASSWORD });
    expect(login.status).toBe(200);
    expect(login.headers['set-cookie'][0]).toMatch(/^sid=[a-f0-9]{64};/);
    const me = await agent.get('/api/me').expect(200);
    expect(me.body).toMatchObject({ username: 'carla', email });
  });

  it('IT-05 connexion refusée : mauvais mot de passe ou champs manquants', async () => {
    const email = uniqueEmail();
    await request(ctx.app).post('/api/register').send({ username: 'dan', email, password: PASSWORD });
    const wrong = await request(ctx.app).post('/api/login').send({ email, password: 'Mauvais123' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error).toBe('E-mail ou mot de passe incorrect');
    expect(wrong.headers['set-cookie']).toBeUndefined();
    await request(ctx.app).post('/api/login').send({ email }).expect(400);
  });

  it('IT-06 la session persiste entre les requêtes puis la déconnexion la termine', async () => {
    const { agent } = await loggedAgent(ctx.app);
    await agent.get('/api/me').expect(200);
    await agent.get('/api/rooms').expect(200);
    const out = await agent.post('/api/logout').expect(204);
    expect(out.headers['set-cookie'][0]).toMatch(/sid=;.*Max-Age=0/);
    await agent.get('/api/me').expect(401);
  });
});

describe('US1 — Concurrence', () => {
  it('IT-22 5 inscriptions simultanées avec le même e-mail : 1 compte créé, 4 refus (409)', async () => {
    const email = uniqueEmail('doublon');
    const statuses = await Promise.all(
      Array.from({ length: 5 }, () => request(ctx.app).post('/api/register').send({ username: 'doublon', email, password: PASSWORD }).then((r) => r.status)),
    );
    expect(statuses.sort()).toEqual([201, 409, 409, 409, 409]);
    expect((ctx.db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n).toBe(1);
  });
});

describe('US2 — Chambres et filtres', () => {
  it('IT-07 liste complète : 10 chambres avec nom, capacité, équipements, image, état', async () => {
    const { agent } = await loggedAgent(ctx.app);
    const res = await agent.get('/api/rooms').expect(200);
    expect(res.body).toHaveLength(10);
    expect(res.body[0]).toEqual({
      id: 1, name: 'Chambre Simple Jardin', capacity: 1, equipment: ['wifi', 'bureau'], image: '/img/room-1.svg', inService: true, available: true,
    });
    expect(res.body.filter((r: { inService: boolean }) => !r.inService)).toHaveLength(1);
  });

  it('IT-08 filtre capacité minimale', async () => {
    const { agent } = await loggedAgent(ctx.app);
    const res = await agent.get('/api/rooms?minCapacity=4').expect(200);
    expect(res.body.map((r: { name: string }) => r.name)).toEqual(['Chambre Familiale', 'Suite Panorama', 'Dortoir Groupe', 'Loft Atelier']);
  });

  it('IT-09 filtre équipements (plusieurs = tous requis) combiné à la capacité', async () => {
    const { agent } = await loggedAgent(ctx.app);
    const res = await agent.get('/api/rooms?equipment=vue,baignoire').expect(200);
    expect(res.body.map((r: { name: string }) => r.name)).toEqual(['Suite Panorama']);
    const combo = await agent.get('/api/rooms?equipment=bureau&minCapacity=2').expect(200);
    expect(combo.body.map((r: { name: string }) => r.name)).toEqual(['Studio Affaires', 'Loft Atelier']);
  });

  it('IT-10 filtre créneau : exclut les chambres réservées sur un créneau qui chevauche et les chambres hors service', async () => {
    const { agent } = await loggedAgent(ctx.app);
    await agent.post('/api/reservations').send({ roomId: 3, date: TOMORROW, start: 10, end: 12 }).expect(201);
    const overlap = await agent.get(`/api/rooms?date=${TOMORROW}&start=11&end=13`).expect(200);
    const ids = overlap.body.map((r: { id: number }) => r.id);
    expect(ids).not.toContain(3);
    expect(ids).not.toContain(10); // hors service
    expect(ids).toHaveLength(8);
    const adjacent = await agent.get(`/api/rooms?date=${TOMORROW}&start=12&end=14`).expect(200);
    expect(adjacent.body.map((r: { id: number }) => r.id)).toContain(3);
  });

  it('IT-11 filtres invalides : 400', async () => {
    const { agent } = await loggedAgent(ctx.app);
    await agent.get('/api/rooms?minCapacity=0').expect(400);
    await agent.get('/api/rooms?minCapacity=abc').expect(400);
    await agent.get(`/api/rooms?date=${TOMORROW}`).expect(400); // heures manquantes
    await agent.get('/api/rooms?date=2026-02-30&start=10&end=12').expect(400);
  });

  it('IT-12 détail d’une chambre : créneaux réservés du jour, 404 si inconnue', async () => {
    const { agent } = await loggedAgent(ctx.app);
    await agent.post('/api/reservations').send({ roomId: 2, date: TOMORROW, start: 14, end: 16 }).expect(201);
    const res = await agent.get(`/api/rooms/2?date=${TOMORROW}`).expect(200);
    expect(res.body.bookedSlots).toEqual([{ start: 14, end: 16 }]);
    await agent.get('/api/rooms/999').expect(404);
  });
});

describe('US3 — Réservation', () => {
  it('IT-13 réservation valide : 201 et enregistrée en base au nom de l’utilisateur', async () => {
    const { agent, user } = await loggedAgent(ctx.app);
    const res = await agent.post('/api/reservations').send({ roomId: 5, date: TOMORROW, start: 9, end: 11 });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(Number), roomId: 5, roomName: 'Chambre Familiale', date: TOMORROW, start: 9, end: 11, status: 'active' });
    const row = ctx.db.prepare('SELECT user_id FROM reservations WHERE id = ?').get(res.body.id) as { user_id: number };
    expect(row.user_id).toBe(user.id);
  });

  it('IT-14 conflit : un autre utilisateur ne peut pas réserver un créneau qui chevauche (409)', async () => {
    const a = await loggedAgent(ctx.app, 'alice');
    const b = await loggedAgent(ctx.app, 'bruno');
    await a.agent.post('/api/reservations').send({ roomId: 4, date: TOMORROW, start: 10, end: 13 }).expect(201);
    const res = await b.agent.post('/api/reservations').send({ roomId: 4, date: TOMORROW, start: 12, end: 14 });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Chambre déjà réservée sur ce créneau');
    await b.agent.post('/api/reservations').send({ roomId: 4, date: TOMORROW, start: 13, end: 14 }).expect(201); // adjacent : OK
  });

  it('IT-15 créneau invalide ou passé : 400', async () => {
    const { agent } = await loggedAgent(ctx.app);
    await agent.post('/api/reservations').send({ roomId: 1, date: dayOffset(-1), start: 10, end: 12 }).expect(400);
    await agent.post('/api/reservations').send({ roomId: 1, date: TOMORROW, start: 12, end: 10 }).expect(400);
    await agent.post('/api/reservations').send({ roomId: 1, date: TOMORROW, start: 6, end: 9 }).expect(400);
    await agent.post('/api/reservations').send({ roomId: '1', date: TOMORROW, start: 10, end: 12 }).expect(400);
  });

  it('IT-16 chambre inexistante (404) ou hors service (409)', async () => {
    const { agent } = await loggedAgent(ctx.app);
    await agent.post('/api/reservations').send({ roomId: 999, date: TOMORROW, start: 10, end: 12 }).expect(404);
    const res = await agent.post('/api/reservations').send({ roomId: 10, date: TOMORROW, start: 10, end: 12 });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/hors service/);
  });
});

describe('US4 — Mes réservations et annulation', () => {
  it('IT-17 liste séparée en « à venir » et « passées », triée, sans les annulées', async () => {
    const { agent, user } = await loggedAgent(ctx.app);
    await agent.post('/api/reservations').send({ roomId: 2, date: dayOffset(3), start: 10, end: 11 }).expect(201);
    await agent.post('/api/reservations').send({ roomId: 1, date: TOMORROW, start: 15, end: 16 }).expect(201);
    // Réservation passée insérée directement (l'API refuse de créer dans le passé).
    ctx.db.prepare('INSERT INTO reservations (user_id, room_id, date, start_hour, end_hour) VALUES (?, 3, ?, 10, 12)').run(user.id, dayOffset(-2));
    ctx.db.prepare("INSERT INTO reservations (user_id, room_id, date, start_hour, end_hour, status) VALUES (?, 3, ?, 10, 12, 'cancelled')").run(user.id, dayOffset(5));
    const res = await agent.get('/api/reservations').expect(200);
    expect(res.body.upcoming.map((r: { date: string }) => r.date)).toEqual([TOMORROW, dayOffset(3)]);
    expect(res.body.past).toHaveLength(1);
    expect(res.body.past[0]).toMatchObject({ roomName: 'Chambre Double Vue Mer', date: dayOffset(-2), start: 10, end: 12 });
  });

  it('IT-18 annulation d’une réservation à venir : 204 et le créneau redevient réservable', async () => {
    const a = await loggedAgent(ctx.app, 'alice');
    const b = await loggedAgent(ctx.app, 'bruno');
    const { body } = await a.agent.post('/api/reservations').send({ roomId: 6, date: TOMORROW, start: 10, end: 12 }).expect(201);
    await a.agent.delete(`/api/reservations/${body.id}`).expect(204);
    expect((await a.agent.get('/api/reservations')).body.upcoming).toHaveLength(0);
    await b.agent.post('/api/reservations').send({ roomId: 6, date: TOMORROW, start: 10, end: 12 }).expect(201);
  });

  it('IT-19 annulation refusée : réservation passée ou déjà annulée (409), inexistante (404)', async () => {
    const { agent, user } = await loggedAgent(ctx.app);
    const past = ctx.db.prepare('INSERT INTO reservations (user_id, room_id, date, start_hour, end_hour) VALUES (?, 1, ?, 10, 12)').run(user.id, dayOffset(-1));
    const pastRes = await agent.delete(`/api/reservations/${past.lastInsertRowid}`);
    expect(pastRes.status).toBe(409);
    expect(pastRes.body.error).toMatch(/passée/);
    const { body } = await agent.post('/api/reservations').send({ roomId: 1, date: TOMORROW, start: 10, end: 12 });
    await agent.delete(`/api/reservations/${body.id}`).expect(204);
    await agent.delete(`/api/reservations/${body.id}`).expect(409);
    await agent.delete('/api/reservations/99999').expect(404);
  });

  it('IT-20 parcours complet : inscription → connexion → recherche → réservation → liste → annulation → déconnexion', async () => {
    const agent = request.agent(ctx.app);
    const email = uniqueEmail('parcours');
    await agent.post('/api/register').send({ username: 'parcours', email, password: PASSWORD }).expect(201);
    await agent.post('/api/login').send({ email, password: PASSWORD }).expect(200);
    const rooms = await agent.get(`/api/rooms?minCapacity=6&date=${TOMORROW}&start=9&end=17`).expect(200);
    expect(rooms.body.map((r: { name: string }) => r.name)).toEqual(['Dortoir Groupe', 'Loft Atelier']);
    const booked = await agent.post('/api/reservations').send({ roomId: rooms.body[1].id, date: TOMORROW, start: 9, end: 17 }).expect(201);
    expect((await agent.get('/api/reservations')).body.upcoming[0].id).toBe(booked.body.id);
    await agent.delete(`/api/reservations/${booked.body.id}`).expect(204);
    await agent.post('/api/logout').expect(204);
    await agent.get('/api/reservations').expect(401);
  });

  it('IT-21 pages du front servies et route API inconnue en 404 JSON', async () => {
    for (const page of ['/', '/register.html', '/rooms.html', '/reservations.html', '/app.js', '/style.css']) {
      await request(ctx.app).get(page).expect(200);
    }
    const res = await request(ctx.app).get('/api/inconnue').expect(404);
    expect(res.body).toEqual({ error: 'Route inconnue' });
  });
});
