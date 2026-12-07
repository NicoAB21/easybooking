import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { PASSWORD, dayOffset, loggedAgent, makeApp, uniqueEmail } from '../helpers.ts';

let ctx: ReturnType<typeof makeApp>;
beforeEach(() => {
  ctx = makeApp();
});

const TOMORROW = dayOffset(1);
const count = (table: string) => (ctx.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

describe('Injections', () => {
  it('SEC-01 injection SQL dans la connexion : refusée, aucune session ouverte', async () => {
    await loggedAgent(ctx.app, 'victime');
    for (const email of ["' OR '1'='1", "' OR 1=1 --", "admin'--", "x' UNION SELECT 1,2,3,4,5 --"]) {
      const res = await request(ctx.app).post('/api/login').send({ email, password: "' OR '1'='1" });
      expect(res.status, email).toBe(401);
      expect(res.headers['set-cookie']).toBeUndefined();
    }
  });

  it('SEC-02 injection SQL dans l’inscription : stockée comme simple texte, tables intactes', async () => {
    const username = "Robert'); DROP TABLE users;--";
    const res = await request(ctx.app).post('/api/register').send({ username, email: uniqueEmail(), password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.username).toBe(username);
    expect(count('users')).toBe(1);
    expect(count('rooms')).toBe(10);
  });

  it('SEC-03 injection SQL dans les filtres et les paramètres d’URL : sans effet', async () => {
    const { agent } = await loggedAgent(ctx.app);
    const res = await agent.get('/api/rooms').query({ equipment: "wifi' OR '1'='1" }).expect(200);
    expect(res.body).toEqual([]);
    await agent.get('/api/rooms').query({ minCapacity: '1 OR 1=1' }).expect(400);
    await agent.get('/api/rooms/1%20OR%201=1').expect(404);
    await agent.delete('/api/reservations/1%20OR%201=1').expect(404);
    expect(count('rooms')).toBe(10);
  });

  it('SEC-04 XSS stockée : le contenu est renvoyé en JSON, et le front n’utilise jamais innerHTML', async () => {
    const username = '<img src=x onerror=alert(1)>';
    const res = await request(ctx.app).post('/api/register').send({ username, email: uniqueEmail(), password: PASSWORD });
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.username).toBe(username); // pas d'altération : l'échappement se fait à l'affichage
    const front = readFileSync('public/app.js', 'utf8');
    expect(front).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(/);
    expect(front).toMatch(/textContent|createTextNode/);
  });

  it('SEC-05 injection d’opérateurs (objets/tableaux au lieu de chaînes) : refusée proprement', async () => {
    await loggedAgent(ctx.app, 'victime');
    const res = await request(ctx.app).post('/api/login').send({ email: { $ne: null }, password: { $ne: null } });
    expect(res.status).toBe(400);
    const reg = await request(ctx.app).post('/api/register').send({ username: ['a', 'b', 'c'], email: uniqueEmail(), password: PASSWORD });
    expect(reg.status).toBe(400);
  });
});

describe('Mots de passe et comptes', () => {
  it('SEC-06 mot de passe stocké haché avec bcrypt (jamais en clair)', async () => {
    const email = uniqueEmail();
    await request(ctx.app).post('/api/register').send({ username: 'hash', email, password: PASSWORD });
    const { password_hash } = ctx.db.prepare('SELECT password_hash FROM users WHERE email = ?').get(email) as { password_hash: string };
    expect(password_hash).not.toContain(PASSWORD);
    expect(password_hash).toMatch(/^\$2[aby]\$10\$.{53}$/);
  });

  it('SEC-07 le mot de passe et son empreinte n’apparaissent dans aucune réponse', async () => {
    const agent = request.agent(ctx.app);
    const email = uniqueEmail();
    const responses = [
      await agent.post('/api/register').send({ username: 'secret', email, password: PASSWORD }),
      await agent.post('/api/login').send({ email, password: PASSWORD }),
      await agent.get('/api/me'),
    ];
    for (const res of responses) {
      expect(res.text).not.toContain(PASSWORD);
      expect(res.text).not.toMatch(/password|\$2[aby]\$/i);
    }
  });

  it('SEC-08 pas d’énumération des comptes : même statut et même message pour e-mail inconnu et mauvais mot de passe', async () => {
    const { email } = await loggedAgent(ctx.app);
    const unknown = await request(ctx.app).post('/api/login').send({ email: 'inconnu@test.fr', password: PASSWORD });
    const wrong = await request(ctx.app).post('/api/login').send({ email, password: 'Mauvais123' });
    expect(unknown.status).toBe(wrong.status);
    expect(unknown.body).toEqual(wrong.body);
  });

  it('SEC-09 force brute : après 10 échecs, le compte est bloqué (429) même avec le bon mot de passe, les autres comptes non', async () => {
    const email = uniqueEmail();
    await request(ctx.app).post('/api/register').send({ username: 'cible', email, password: PASSWORD });
    for (let i = 0; i < 10; i++) {
      await request(ctx.app).post('/api/login').send({ email, password: `Essai${i}xx` }).expect(401);
    }
    const blocked = await request(ctx.app).post('/api/login').send({ email, password: PASSWORD });
    expect(blocked.status).toBe(429);
    expect(blocked.headers['set-cookie']).toBeUndefined();    // Un autre utilisateur derrière la même IP n'est pas pénalisé (régression trouvée par PERF-09 en CI).
    const other = uniqueEmail();
    await request(ctx.app).post('/api/register').send({ username: 'voisin', email: other, password: PASSWORD });
    await request(ctx.app).post('/api/login').send({ email: other, password: PASSWORD }).expect(200);
  });
});

describe('Force brute en parallèle', () => {
  it('SEC-21 rafale de 30 tentatives simultanées : au plus 10 traitées, les autres bloquées (429)', async () => {
    const { email } = await loggedAgent(ctx.app, 'cible');
    const statuses = await Promise.all(
      Array.from({ length: 30 }, (_, i) => request(ctx.app).post('/api/login').send({ email, password: `Rafale${i}xx` }).then((r) => r.status)),
    );
    expect(statuses.filter((s) => s === 401).length).toBeLessThanOrEqual(10);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThanOrEqual(20);
  });
});

describe('Authentification et sessions', () => {
  it('SEC-10 toutes les routes protégées renvoient 401 sans session', async () => {
    const routes: [string, string][] = [
      ['get', '/api/me'], ['post', '/api/logout'], ['get', '/api/rooms'], ['get', '/api/rooms/1'],
      ['post', '/api/reservations'], ['get', '/api/reservations'], ['delete', '/api/reservations/1'],
    ];
    for (const [method, url] of routes) {
      const res = await (request(ctx.app) as unknown as Record<string, (u: string) => request.Test>)[method](url);
      expect(res.status, `${method} ${url}`).toBe(401);
    }
  });

  it('SEC-11 jeton de session falsifié ou expiré : 401', async () => {
    await request(ctx.app).get('/api/me').set('Cookie', 'sid=' + 'a'.repeat(64)).expect(401);
    await request(ctx.app).get('/api/me').set('Cookie', "sid=' OR '1'='1").expect(401);
    // Horloge injectée : 25 h après la connexion, la session (24 h) a expiré.
    let now = Date.now();
    const app = makeApp({ now: () => new Date(now) }).app;
    const { agent } = await loggedAgent(app);
    await agent.get('/api/me').expect(200);
    now += 25 * 60 * 60 * 1000;
    await agent.get('/api/me').expect(401);
  });

  it('SEC-12 la déconnexion révoque la session côté serveur (rejouer l’ancien cookie échoue)', async () => {
    const { agent } = await loggedAgent(ctx.app);
    const sid = (ctx.db.prepare('SELECT token FROM sessions').get() as { token: string }).token;
    await agent.post('/api/logout').expect(204);
    expect(count('sessions')).toBe(0);
    await request(ctx.app).get('/api/me').set('Cookie', `sid=${sid}`).expect(401);
  });

  it('SEC-13 cookie de session : HttpOnly, SameSite=Strict, expiration ; Secure activable', async () => {
    const email = uniqueEmail();
    await request(ctx.app).post('/api/register').send({ username: 'cookie', email, password: PASSWORD });
    const res = await request(ctx.app).post('/api/login').send({ email, password: PASSWORD });
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Max-Age=86400/);
    const secure = makeApp({ secureCookie: true }).app;
    await request(secure).post('/api/register').send({ username: 'cookie', email, password: PASSWORD });
    const res2 = await request(secure).post('/api/login').send({ email, password: PASSWORD });
    expect(res2.headers['set-cookie'][0]).toMatch(/; Secure/);
  });

  it('SEC-14 jetons de session imprévisibles : 256 bits aléatoires, différents à chaque connexion', async () => {
    const email = uniqueEmail();
    await request(ctx.app).post('/api/register').send({ username: 'tokens', email, password: PASSWORD });
    const tokens = new Set<string>();
    for (let i = 0; i < 5; i++) {
      const res = await request(ctx.app).post('/api/login').send({ email, password: PASSWORD });
      tokens.add(res.headers['set-cookie'][0].match(/^sid=([^;]+)/)![1]);
    }
    expect(tokens.size).toBe(5);
    for (const t of tokens) expect(t).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe('Contrôle d’accès aux données', () => {
  it('SEC-15 IDOR : un utilisateur ne peut ni voir ni annuler la réservation d’un autre (404, pas 403)', async () => {
    const alice = await loggedAgent(ctx.app, 'alice');
    const mallory = await loggedAgent(ctx.app, 'mallory');
    const { body } = await alice.agent.post('/api/reservations').send({ roomId: 2, date: TOMORROW, start: 10, end: 12 }).expect(201);
    const res = await mallory.agent.delete(`/api/reservations/${body.id}`);
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Réservation introuvable');
    expect((await mallory.agent.get('/api/reservations')).body).toEqual({ upcoming: [], past: [] });
    expect((await alice.agent.get('/api/reservations')).body.upcoming).toHaveLength(1);
  });

  it('SEC-16 affectation de masse : un userId ou un statut envoyé dans le corps est ignoré', async () => {
    const alice = await loggedAgent(ctx.app, 'alice');
    const mallory = await loggedAgent(ctx.app, 'mallory');
    const res = await mallory.agent.post('/api/reservations')
      .send({ roomId: 2, date: TOMORROW, start: 10, end: 12, userId: alice.user.id, user_id: alice.user.id, status: 'cancelled' })
      .expect(201);
    const row = ctx.db.prepare('SELECT user_id, status FROM reservations WHERE id = ?').get(res.body.id) as { user_id: number; status: string };
    expect(row).toEqual({ user_id: mallory.user.id, status: 'active' });
  });
});

describe('Robustesse HTTP', () => {
  it('SEC-17 en-têtes de sécurité présents et X-Powered-By absent', async () => {
    for (const url of ['/', '/api/rooms']) {
      const res = await request(ctx.app).get(url);
      expect(res.headers['content-security-policy']).toContain("default-src 'self'");
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['x-powered-by']).toBeUndefined();
    }
  });

  it('SEC-18 corps de requête trop volumineux (> 10 ko) : 413', async () => {
    const res = await request(ctx.app).post('/api/register').send({ username: 'x'.repeat(20_000), email: uniqueEmail(), password: PASSWORD });
    expect(res.status).toBe(413);
    expect(count('users')).toBe(0);
  });

  it('SEC-19 JSON malformé : 400 sans fuite de trace technique', async () => {
    const res = await request(ctx.app).post('/api/login').set('Content-Type', 'application/json').send('{"email": "a@b.fr", ');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'JSON invalide' });
    expect(res.text).not.toMatch(/at .*\.(js|ts):\d+|SyntaxError|node_modules/);
  });

  it('SEC-20 traversée de répertoire : impossible de lire des fichiers hors de public/', async () => {
    for (const url of ['/../package.json', '/..%2fpackage.json', '/%2e%2e/src/app.ts', '/../data/easybooking.db']) {
      const res = await request(ctx.app).get(url);
      expect(res.status, url).not.toBe(200);
      expect(res.text).not.toContain('"dependencies"');
    }
  });
});
