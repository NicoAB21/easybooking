import express, { type NextFunction, type Request, type Response } from 'express';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import type { DB } from './db.ts';
import { createRateLimiter, isPast, normalizeEmail, overlaps, validateRegistration, validateSlot } from './rules.ts';

const SESSION_MS = 24 * 60 * 60 * 1000;
const BCRYPT_COST = 10;
// Hash factice : on compare quand même si l'e-mail est inconnu, pour ne pas révéler son existence par le temps de réponse.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-1', BCRYPT_COST);
// bcrypt natif en asynchrone : le hachage (~100-300 ms) tourne dans le pool de threads libuv et ne bloque pas
// les autres requêtes. La version synchrone (bcryptjs) faisait chuter tout le serveur à 2 req/s (PERF-06/07/08).

type User = { id: number; username: string; email: string };
type Room = { id: number; name: string; capacity: number; equipment: string; image: string; in_service: number };
type Reservation = { id: number; room_id: number; room_name: string; date: string; start_hour: number; end_hour: number; status: string };
type AuthedRequest = Request & { user: User; sid: string };

export type AppOptions = {
  /** Horloge injectable (tests de réservations passées). */
  now?: () => Date;
  loginMaxFailures?: number;
  /** Ajoute `Secure` au cookie (à activer derrière HTTPS). */
  secureCookie?: boolean;
};

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

const toRoom = (r: Room, available = r.in_service === 1) => ({
  id: r.id,
  name: r.name,
  capacity: r.capacity,
  equipment: r.equipment ? r.equipment.split(',') : [],
  image: r.image,
  inService: r.in_service === 1,
  available,
});

const toReservation = (r: Reservation) => ({
  id: r.id,
  roomId: r.room_id,
  roomName: r.room_name,
  date: r.date,
  start: r.start_hour,
  end: r.end_hour,
  status: r.status,
});

export function createApp(db: DB, opts: AppOptions = {}) {
  const now = opts.now ?? (() => new Date());
  const limiter = createRateLimiter(opts.loginMaxFailures ?? 10, 60_000);
  const cookieFlags = `HttpOnly; SameSite=Strict; Path=/${opts.secureCookie ? '; Secure' : ''}`;

  const q = {
    userByEmail: db.prepare('SELECT * FROM users WHERE email = ?'),
    insertUser: db.prepare('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)'),
    insertSession: db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)'),
    session: db.prepare('SELECT u.id, u.username, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?'),
    deleteSession: db.prepare('DELETE FROM sessions WHERE token = ?'),
    rooms: db.prepare('SELECT * FROM rooms ORDER BY id'),
    room: db.prepare('SELECT * FROM rooms WHERE id = ?'),
    dayBookings: db.prepare("SELECT start_hour AS start, end_hour AS end FROM reservations WHERE room_id = ? AND date = ? AND status = 'active'"),
    insertReservation: db.prepare('INSERT INTO reservations (user_id, room_id, date, start_hour, end_hour) VALUES (?, ?, ?, ?, ?)'),
    reservation: db.prepare('SELECT r.*, rm.name AS room_name FROM reservations r JOIN rooms rm ON rm.id = r.room_id WHERE r.id = ?'),
    userReservations: db.prepare("SELECT r.*, rm.name AS room_name FROM reservations r JOIN rooms rm ON rm.id = r.room_id WHERE r.user_id = ? AND r.status = 'active' ORDER BY r.date, r.start_hour"),
    ownReservation: db.prepare('SELECT * FROM reservations WHERE id = ? AND user_id = ?'),
    cancel: db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?"),
  };

  const isFree = (roomId: number, slot: { date: string; start: number; end: number }) =>
    !(q.dayBookings.all(roomId, slot.date) as { start: number; end: number }[]).some((b) => overlaps(b, slot));

  // Vérification + insertion dans une transaction IMMEDIATE : pas de double réservation (FR-016).
  const book = db.transaction((userId: number, roomId: number, slot: { date: string; start: number; end: number }) => {
    if (!isFree(roomId, slot)) throw new HttpError(409, 'Chambre déjà réservée sur ce créneau');
    return q.insertReservation.run(userId, roomId, slot.date, slot.start, slot.end).lastInsertRowid;
  });

  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });
  app.use(express.json({ limit: '10kb' }));

  function auth(req: Request, _res: Response, next: NextFunction) {
    const sid = parseCookies(req.headers.cookie).sid;
    const user = sid ? (q.session.get(sid, now().getTime()) as User | undefined) : undefined;
    if (!user) throw new HttpError(401, 'Authentification requise');
    Object.assign(req, { user, sid });
    next();
  }

  // --- Compte et session ---

  app.post('/api/register', async (req, res) => {
    const body = req.body ?? {};
    const error = validateRegistration(body);
    if (error) throw new HttpError(400, error);
    const email = normalizeEmail(body.email);
    if (q.userByEmail.get(email)) throw new HttpError(409, 'Cet e-mail est déjà utilisé');
    const username = String(body.username).trim();
    const hash = await bcrypt.hash(body.password, BCRYPT_COST);
    // Re-vérifié après l'await : deux inscriptions simultanées avec le même e-mail (la contrainte UNIQUE tranche).
    let lastInsertRowid: number | bigint;
    try {
      ({ lastInsertRowid } = q.insertUser.run(username, email, hash));
    } catch (e) {
      if ((e as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') throw new HttpError(409, 'Cet e-mail est déjà utilisé');
      throw e;
    }
    res.status(201).json({ id: Number(lastInsertRowid), username, email });
  });

  app.post('/api/login', async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
      throw new HttpError(400, 'E-mail et mot de passe requis');
    }
    // Clé = IP + compte visé : la force brute sur un compte est bloquée, sans pénaliser plusieurs utilisateurs
    // derrière la même IP (NAT, réseau d'entreprise) — c'est ce que PERF-09 a révélé en CI.
    const key = `${req.ip ?? 'unknown'}|${normalizeEmail(email)}`;
    if (limiter.isBlocked(key)) throw new HttpError(429, 'Trop de tentatives, réessayez dans une minute');
    // Tentative comptée AVANT l'await : sinon une rafale de requêtes parallèles passerait toute le contrôle (SEC-21).
    limiter.fail(key);
    const row = q.userByEmail.get(normalizeEmail(email)) as (User & { password_hash: string }) | undefined;
    const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
    if (!row || !ok) throw new HttpError(401, 'E-mail ou mot de passe incorrect');
    limiter.reset(key);
    const token = randomBytes(32).toString('hex');
    q.insertSession.run(token, row.id, now().getTime() + SESSION_MS);
    res.set('Set-Cookie', `sid=${token}; Max-Age=${SESSION_MS / 1000}; ${cookieFlags}`);
    res.json({ id: row.id, username: row.username, email: row.email });
  });

  app.post('/api/logout', auth, (req, res) => {
    q.deleteSession.run((req as AuthedRequest).sid);
    res.set('Set-Cookie', `sid=; Max-Age=0; ${cookieFlags}`);
    res.status(204).end();
  });

  app.get('/api/me', auth, (req, res) => {
    res.json((req as AuthedRequest).user);
  });

  // --- Chambres ---

  app.get('/api/rooms', auth, (req, res) => {
    const { minCapacity, equipment, date, start, end } = req.query as Record<string, string | undefined>;
    let rooms = q.rooms.all() as Room[];

    if (minCapacity !== undefined) {
      const min = Number(minCapacity);
      if (!Number.isInteger(min) || min < 1) throw new HttpError(400, 'Capacité minimale invalide');
      rooms = rooms.filter((r) => r.capacity >= min);
    }
    if (equipment) {
      const wanted = equipment.split(',').map((e) => e.trim()).filter(Boolean);
      rooms = rooms.filter((r) => wanted.every((w) => r.equipment.split(',').includes(w)));
    }
    if (date !== undefined || start !== undefined || end !== undefined) {
      const slot = { date, start: Number(start), end: Number(end) };
      // new Date(0) : on accepte un créneau passé pour la consultation, seule la réservation l'interdit.
      const error = validateSlot(slot, new Date(0));
      if (error) throw new HttpError(400, error);
      const s = slot as { date: string; start: number; end: number };
      return res.json(rooms.filter((r) => r.in_service === 1 && isFree(r.id, s)).map((r) => toRoom(r, true)));
    }
    res.json(rooms.map((r) => toRoom(r)));
  });

  app.get('/api/rooms/:id', auth, (req, res) => {
    const room = q.room.get(Number(req.params.id)) as Room | undefined;
    if (!room) throw new HttpError(404, 'Chambre introuvable');
    const date = typeof req.query.date === 'string' ? req.query.date : null;
    res.json({ ...toRoom(room), bookedSlots: date ? q.dayBookings.all(room.id, date) : [] });
  });

  // --- Réservations ---

  app.post('/api/reservations', auth, (req, res) => {
    const { user } = req as AuthedRequest;
    const { roomId, date, start, end } = req.body ?? {};
    if (!Number.isInteger(roomId)) throw new HttpError(400, 'Chambre invalide');
    const room = q.room.get(roomId) as Room | undefined;
    if (!room) throw new HttpError(404, 'Chambre introuvable');
    if (!room.in_service) throw new HttpError(409, 'Cette chambre est hors service');
    const error = validateSlot({ date, start, end }, now());
    if (error) throw new HttpError(400, error);
    const id = book.immediate(user.id, roomId, { date, start, end });
    res.status(201).json(toReservation(q.reservation.get(id) as Reservation));
  });

  app.get('/api/reservations', auth, (req, res) => {
    const rows = q.userReservations.all((req as AuthedRequest).user.id) as Reservation[];
    const t = now();
    const all = rows.map(toReservation);
    res.json({
      upcoming: all.filter((r) => !isPast(r, t)),
      past: all.filter((r) => isPast(r, t)).reverse(),
    });
  });

  app.delete('/api/reservations/:id', auth, (req, res) => {
    const row = q.ownReservation.get(Number(req.params.id), (req as AuthedRequest).user.id) as
      | { id: number; date: string; start_hour: number; end_hour: number; status: string }
      | undefined;
    // 404 aussi pour la réservation d'un autre : on ne révèle pas qu'elle existe (FR-021).
    if (!row) throw new HttpError(404, 'Réservation introuvable');
    if (row.status !== 'active') throw new HttpError(409, 'Réservation déjà annulée');
    if (isPast({ date: row.date, start: row.start_hour, end: row.end_hour }, now())) {
      throw new HttpError(409, "Impossible d'annuler une réservation passée");
    }
    q.cancel.run(row.id);
    res.status(204).end();
  });

  app.use('/api', () => {
    throw new HttpError(404, 'Route inconnue');
  });

  // Après les routes API : un appel /api/* ne déclenche plus de recherche de fichier sur le disque.
  app.use(express.static(join(import.meta.dirname, '..', 'public')));

  // Gestionnaire d'erreurs unique : jamais de trace technique renvoyée au client.
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Requête trop volumineuse' });
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON invalide' });
    console.error(err);
    res.status(500).json({ error: 'Erreur interne' });
  });

  return app;
}
