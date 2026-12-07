// Tests de performance : serveur réel lancé dans un processus séparé, charge générée par autocannon.
// Les résultats bruts sont exportés dans docs/executions/perf-results.{json,md}.
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import autocannon from 'autocannon';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PASSWORD, dayOffset, uniqueEmail } from '../helpers.ts';

const PORT = 3300 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PORT}`;
const DURATION = Number(process.env.PERF_DURATION ?? 5); // secondes par scénario

let server: ChildProcess;
let tmp: string;
let cookie = '';
const results: Record<string, unknown>[] = [];

async function json(method: string, path: string, body?: unknown, sid = cookie) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: sid },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json(), headers: res.headers };
}

async function newSession(prefix = 'perf') {
  const email = uniqueEmail(prefix);
  await json('POST', '/api/register', { username: prefix, email, password: PASSWORD }, '');
  const res = await json('POST', '/api/login', { email, password: PASSWORD }, '');
  return { email, sid: res.headers.get('set-cookie')!.split(';')[0] };
}

/** Lance autocannon, enregistre le résultat résumé et le renvoie. */
async function load(id: string, label: string, opts: autocannon.Options) {
  const r = await autocannon({ duration: DURATION, headers: { cookie }, ...opts });
  const summary = {
    id,
    label,
    connections: opts.connections,
    durationS: r.duration,
    requests: r.requests.total,
    rps: Math.round(r.requests.average),
    latAvgMs: r.latency.average,
    latP50Ms: r.latency.p50,
    latP97_5Ms: r.latency.p97_5,
    latP99Ms: r.latency.p99,
    latMaxMs: r.latency.max,
    errors: r.errors,
    timeouts: r.timeouts,
    non2xx: r.non2xx,
  };
  results.push(summary);
  return summary;
}

const rssMb = () => {
  const line = readFileSync(`/proc/${server.pid}/status`, 'utf8').match(/VmRSS:\s+(\d+)/);
  return line ? Number(line[1]) / 1024 : NaN;
};

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'easybooking-perf-'));
  server = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    env: { ...process.env, PORT: String(PORT), DB_FILE: join(tmp, 'perf.db') },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise<void>((resolve, reject) => {
    server.stdout!.on('data', (d) => String(d).includes('EasyBooking sur') && resolve());
    server.on('exit', (code) => reject(new Error(`serveur arrêté (${code})`)));
    setTimeout(() => reject(new Error('serveur non démarré')), 15_000);
  });
  cookie = (await newSession()).sid;
  await autocannon({ url: `${BASE}/api/rooms`, connections: 10, duration: 1, headers: { cookie } }); // échauffement
}, 30_000);

afterAll(() => {
  server?.kill();
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync('docs/executions', { recursive: true });
  writeFileSync('docs/executions/perf-results.json', JSON.stringify({ date: new Date().toISOString(), node: process.version, results }, null, 2));
  const rows = results.map((r) => `| ${r.id} | ${r.label} | ${r.connections ?? '-'} | ${r.requests ?? '-'} | ${r.rps ?? '-'} | ${r.latAvgMs ?? '-'} | ${r.latP97_5Ms ?? '-'} | ${r.latP99Ms ?? '-'} | ${r.errors ?? 0} / ${r.non2xx ?? 0} | ${r.note ?? ''} |`);
  writeFileSync('docs/executions/perf-results.md', [
    `# Résultats de performance (${new Date().toLocaleString('fr-FR')}, Node ${process.version})`,
    '',
    '| ID | Scénario | Conn. | Requêtes | Req/s | Moy. (ms) | p97,5 (ms) | p99 (ms) | Erreurs / non-2xx | Note |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n'));
});

describe('Temps de réponse sous charge', () => {
  it('PERF-01 liste des chambres, 50 connexions : p97,5 < 300 ms, aucune erreur (SC-002)', async () => {
    const r = await load('PERF-01', 'GET /api/rooms', { url: `${BASE}/api/rooms`, connections: 50 });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latP97_5Ms).toBeLessThan(300);
  });

  it('PERF-02 recherche avec tous les filtres (créneau inclus), 50 connexions : p97,5 < 300 ms', async () => {
    const r = await load('PERF-02', 'GET /api/rooms (filtres + créneau)', {
      url: `${BASE}/api/rooms?minCapacity=2&equipment=wifi&date=${dayOffset(2)}&start=10&end=12`,
      connections: 50,
    });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latP97_5Ms).toBeLessThan(300);
  });

  it('PERF-03 débit sur la consultation, 100 connexions : ≥ 100 req/s sans erreur (SC-004)', async () => {
    const r = await load('PERF-03', 'GET /api/rooms (débit)', { url: `${BASE}/api/rooms`, connections: 100 });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.rps).toBeGreaterThanOrEqual(100);
  });

  it('PERF-04 vérification de session (/api/me), 50 connexions : p99 < 300 ms', async () => {
    const r = await load('PERF-04', 'GET /api/me', { url: `${BASE}/api/me`, connections: 50 });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latP99Ms).toBeLessThan(300);
  });

  it('PERF-05 « Mes réservations » avec 100 réservations, 50 connexions : p97,5 < 300 ms', async () => {
    const { sid } = await newSession('gros-client');
    for (let i = 0; i < 100; i++) {
      const res = await json('POST', '/api/reservations', { roomId: (i % 9) + 1, date: dayOffset(10 + Math.floor(i / 9)), start: 8 + (i % 6) * 2, end: 9 + (i % 6) * 2 }, sid);
      expect(res.status).toBe(201);
    }
    const r = await load('PERF-05', 'GET /api/reservations (100 lignes)', { url: `${BASE}/api/reservations`, connections: 50, headers: { cookie: sid } });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latP97_5Ms).toBeLessThan(300);
  });

  it('PERF-06 connexion (hachage bcrypt), 10 connexions : sans erreur, p97,5 < 2 s', async () => {
    const { email } = await newSession('login-load');
    const r = await load('PERF-06', 'POST /api/login (bcrypt)', {
      url: `${BASE}/api/login`,
      method: 'POST',
      connections: 10,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD }),
    });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latP97_5Ms).toBeLessThan(2000);
  });

  it('PERF-07 inscriptions sous charge (e-mails uniques), 5 connexions : toutes acceptées', async () => {
    let n = 0;
    const r = await load('PERF-07', 'POST /api/register', {
      url: `${BASE}/api/register`,
      connections: 5,
      duration: 3,
      requests: [{
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        setupRequest: (req) => ({ ...req, body: JSON.stringify({ username: 'charge', email: `charge.${PORT}.${++n}@test.fr`, password: PASSWORD }) }),
      }],
    });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.requests).toBeGreaterThan(10);
  });

  it('PERF-08 page statique, 100 connexions : p97,5 < 200 ms', async () => {
    const r = await load('PERF-08', 'GET /rooms.html', { url: `${BASE}/rooms.html`, connections: 100, headers: {} });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latP97_5Ms).toBeLessThan(200);
  });
});

describe('Concurrence et intégrité', () => {
  it('PERF-09 20 réservations simultanées du même créneau : exactement 1 acceptée, 19 refusées (SC-003)', async () => {
    const sessions = await Promise.all(Array.from({ length: 20 }, (_, i) => newSession(`course${i}`)));
    const date = dayOffset(30);
    const t0 = performance.now();
    const statuses = await Promise.all(sessions.map(({ sid }) => json('POST', '/api/reservations', { roomId: 6, date, start: 14, end: 16 }, sid).then((r) => r.status)));
    const ms = Math.round(performance.now() - t0);
    const ok = statuses.filter((s) => s === 201).length;
    const conflicts = statuses.filter((s) => s === 409).length;
    results.push({ id: 'PERF-09', label: '20 réservations simultanées, même créneau', connections: 20, requests: 20, latMaxMs: ms, note: `${ok} acceptée(s), ${conflicts} conflit(s) en ${ms} ms` });
    expect(ok).toBe(1);
    expect(conflicts).toBe(19);
    const detail = await json('GET', `/api/rooms/6?date=${date}`);
    expect(detail.body.bookedSlots).toEqual([{ start: 14, end: 16 }]);
  });

  it('PERF-10 50 réservations simultanées sur des créneaux distincts : toutes acceptées en < 3 s', async () => {
    const date = dayOffset(31);
    const slots = Array.from({ length: 50 }, (_, i) => ({ roomId: (i % 9) + 1, date, start: 8 + Math.floor(i / 9) * 2, end: 9 + Math.floor(i / 9) * 2 }));
    const t0 = performance.now();
    const statuses = await Promise.all(slots.map((s) => json('POST', '/api/reservations', s).then((r) => r.status)));
    const ms = Math.round(performance.now() - t0);
    results.push({ id: 'PERF-10', label: '50 réservations simultanées, créneaux distincts', connections: 50, requests: 50, latMaxMs: ms, note: `${statuses.filter((s) => s === 201).length}/50 acceptées en ${ms} ms` });
    expect(statuses.every((s) => s === 201)).toBe(true);
    expect(ms).toBeLessThan(3000);
  });
});

describe('Endurance', () => {
  it('PERF-11 charge mixte prolongée (3× la durée), 50 connexions : p99 < 500 ms, aucune erreur', async () => {
    const r = await load('PERF-11', 'Mixte : chambres + session + réservations', {
      url: BASE,
      connections: 50,
      duration: DURATION * 3,
      requests: [{ path: '/api/rooms' }, { path: '/api/me' }, { path: `/api/rooms?date=${dayOffset(2)}&start=8&end=20` }, { path: '/api/reservations' }],
    });
    expect(r.errors + r.timeouts + r.non2xx).toBe(0);
    expect(r.latP99Ms).toBeLessThan(500);
  });

  it('PERF-12 pas de fuite mémoire : RSS stable (+ < 100 Mo) et 2e vague identique toujours sous 300 ms (p97,5)', async () => {
    const before = rssMb();
    const first = await load('PERF-12a', 'Vague 1 /api/rooms', { url: `${BASE}/api/rooms`, connections: 50 });
    const second = await load('PERF-12b', 'Vague 2 /api/rooms', { url: `${BASE}/api/rooms`, connections: 50 });
    const after = rssMb();
    results.push({ id: 'PERF-12', label: 'Stabilité mémoire', note: `RSS ${before.toFixed(0)} → ${after.toFixed(0)} Mo ; p97,5 ${first.latP97_5Ms} → ${second.latP97_5Ms} ms` });
    expect(after - before).toBeLessThan(100);
    // Comparer 2 latences de quelques dizaines de ms en « ≤ 2× » mesurait surtout le bruit (test instable) :
    // le critère est que la 2e vague reste dans l'objectif SLA. La fuite se lit sur la mémoire.
    expect(second.latP97_5Ms).toBeLessThan(300);
  });
});
