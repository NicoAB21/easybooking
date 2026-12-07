// Règles métier pures (sans I/O) : testées en unitaire.

export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 20;
export const MAX_DURATION = 12;

export function normalizeEmail(email: unknown): string {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

// Volontairement simple : une partie locale, un @, un domaine avec au moins un point.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration(input: { username?: unknown; email?: unknown; password?: unknown }): string | null {
  const username = typeof input.username === 'string' ? input.username.trim() : '';
  if (username.length < 3 || username.length > 30) return "Le nom d'utilisateur doit faire entre 3 et 30 caractères";
  const email = normalizeEmail(input.email);
  if (email.length > 254 || !EMAIL_RE.test(email)) return "L'adresse e-mail n'est pas valide";
  const password = typeof input.password === 'string' ? input.password : '';
  if (password.length < 8) return 'Le mot de passe doit faire au moins 8 caractères';
  if (password.length > 72) return 'Le mot de passe doit faire au plus 72 caractères'; // limite bcrypt
  if (!/[a-zA-Z]/.test(password) || !/\d/.test(password)) return 'Le mot de passe doit contenir au moins une lettre et un chiffre';
  return null;
}

export type Slot = { date: string; start: number; end: number };

function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** Date locale (heure du serveur) du début/fin d'un créneau. */
export function slotDate(date: string, hour: number): Date {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, hour);
}

/** Valide un créneau ; `now` injectable pour les tests. Renvoie un message d'erreur ou null. */
export function validateSlot(slot: { date?: unknown; start?: unknown; end?: unknown }, now = new Date()): string | null {
  const { date, start, end } = slot;
  if (typeof date !== 'string' || !isRealDate(date)) return 'Date invalide (format AAAA-MM-JJ)';
  if (!Number.isInteger(start) || !Number.isInteger(end)) return 'Les heures doivent être des heures pleines';
  const s = start as number, e = end as number;
  if (s < OPEN_HOUR || e > CLOSE_HOUR) return `Les réservations sont possibles entre ${OPEN_HOUR}h et ${CLOSE_HOUR}h`;
  if (e <= s) return "L'heure de fin doit être après l'heure de début";
  if (e - s > MAX_DURATION) return `Durée maximale : ${MAX_DURATION} h`;
  if (slotDate(date, s) <= now) return 'Impossible de réserver un créneau passé';
  return null;
}

/** Deux créneaux du même jour se chevauchent-ils ? Les créneaux adjacents ne se chevauchent pas. */
export function overlaps(a: { start: number; end: number }, b: { start: number; end: number }): boolean {
  return a.start < b.end && b.start < a.end;
}

export function isPast(slot: Slot, now = new Date()): boolean {
  return slotDate(slot.date, slot.end) <= now;
}

/** Compte les échecs par clé sur une fenêtre glissante. */
// ponytail: compteur en mémoire, perdu au redémarrage et non partagé entre instances ; Redis si multi-instance.
export function createRateLimiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  const recent = (key: string, now: number) => (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  return {
    isBlocked(key: string, now = Date.now()) {
      return recent(key, now).length >= max;
    },
    fail(key: string, now = Date.now()) {
      hits.set(key, [...recent(key, now), now]);
    },
    reset(key: string) {
      hits.delete(key);
    },
  };
}
