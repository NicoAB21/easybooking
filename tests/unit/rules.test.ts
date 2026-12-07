import { describe, expect, it } from 'vitest';
import { createRateLimiter, isPast, normalizeEmail, overlaps, validateRegistration, validateSlot } from '../../src/rules.ts';

const valid = { username: 'nicolas', email: 'nico@efrei.fr', password: 'azerty123' };
// Horloge figée : lundi 12 janvier 2026, 09:30 (heure locale).
const NOW = new Date(2026, 0, 12, 9, 30);

describe('Inscription : normalisation et validation', () => {
  it('UT-01 normalizeEmail met en minuscules et retire les espaces', () => {
    expect(normalizeEmail('  Nico@EFREI.fr ')).toBe('nico@efrei.fr');
  });

  it('UT-02 normalizeEmail renvoie une chaîne vide pour une valeur non textuelle', () => {
    expect(normalizeEmail(undefined)).toBe('');
    expect(normalizeEmail(42)).toBe('');
    expect(normalizeEmail({ $ne: null })).toBe('');
  });

  it('UT-03 accepte une inscription valide', () => {
    expect(validateRegistration(valid)).toBeNull();
  });

  it("UT-04 nom d'utilisateur : bornes 3 et 30 acceptées (valeurs limites)", () => {
    expect(validateRegistration({ ...valid, username: 'abc' })).toBeNull();
    expect(validateRegistration({ ...valid, username: 'a'.repeat(30) })).toBeNull();
  });

  it("UT-05 nom d'utilisateur : 2 et 31 caractères, vide ou espaces refusés", () => {
    for (const username of ['ab', 'a'.repeat(31), '', '     ', undefined]) {
      expect(validateRegistration({ ...valid, username })).toMatch(/entre 3 et 30/);
    }
  });

  it('UT-06 e-mail : formats invalides refusés', () => {
    for (const email of ['', 'nico', 'nico@', '@efrei.fr', 'nico@efrei', 'ni co@efrei.fr', 'nico@@efrei.fr', `${'a'.repeat(250)}@x.fr`]) {
      expect(validateRegistration({ ...valid, email }), email).toMatch(/e-mail/);
    }
  });

  it('UT-07 mot de passe : 7 caractères refusé, 8 accepté (valeur limite)', () => {
    expect(validateRegistration({ ...valid, password: 'abcd123' })).toMatch(/au moins 8/);
    expect(validateRegistration({ ...valid, password: 'abcde123' })).toBeNull();
  });

  it('UT-08 mot de passe : sans chiffre ou sans lettre refusé', () => {
    expect(validateRegistration({ ...valid, password: 'abcdefgh' })).toMatch(/lettre et un chiffre/);
    expect(validateRegistration({ ...valid, password: '12345678' })).toMatch(/lettre et un chiffre/);
  });

  it('UT-09 mot de passe : plus de 72 caractères refusé (limite bcrypt), 72 accepté', () => {
    expect(validateRegistration({ ...valid, password: 'a1'.repeat(36) })).toBeNull();
    expect(validateRegistration({ ...valid, password: 'a1'.repeat(36) + 'x' })).toMatch(/au plus 72/);
  });

  it('UT-10 mot de passe non textuel refusé', () => {
    expect(validateRegistration({ ...valid, password: 12345678 })).toMatch(/au moins 8/);
  });
});

describe('Créneaux de réservation', () => {
  it('UT-11 accepte un créneau futur valide', () => {
    expect(validateSlot({ date: '2026-01-13', start: 10, end: 12 }, NOW)).toBeNull();
  });

  it('UT-12 refuse une date mal formée ou inexistante', () => {
    for (const date of ['13/01/2026', '2026-1-13', '2026-02-30', '2026-13-01', '', undefined, 20260113]) {
      expect(validateSlot({ date, start: 10, end: 12 }, NOW), String(date)).toMatch(/Date invalide/);
    }
  });

  it('UT-13 refuse des heures non entières ou non numériques', () => {
    expect(validateSlot({ date: '2026-01-13', start: 10.5, end: 12 }, NOW)).toMatch(/heures pleines/);
    expect(validateSlot({ date: '2026-01-13', start: '10', end: 12 }, NOW)).toMatch(/heures pleines/);
    expect(validateSlot({ date: '2026-01-13', start: 10, end: null }, NOW)).toMatch(/heures pleines/);
  });

  it("UT-14 plage d'ouverture : 8h-20h acceptés, 7h et 21h refusés (valeurs limites)", () => {
    expect(validateSlot({ date: '2026-01-13', start: 8, end: 20 }, NOW)).toBeNull();
    expect(validateSlot({ date: '2026-01-13', start: 7, end: 9 }, NOW)).toMatch(/entre 8h et 20h/);
    expect(validateSlot({ date: '2026-01-13', start: 18, end: 21 }, NOW)).toMatch(/entre 8h et 20h/);
  });

  it('UT-15 refuse une heure de fin égale ou antérieure au début', () => {
    expect(validateSlot({ date: '2026-01-13', start: 12, end: 12 }, NOW)).toMatch(/fin doit être après/);
    expect(validateSlot({ date: '2026-01-13', start: 14, end: 10 }, NOW)).toMatch(/fin doit être après/);
  });

  it('UT-16 refuse un créneau passé, y compris déjà commencé', () => {
    expect(validateSlot({ date: '2026-01-11', start: 10, end: 12 }, NOW)).toMatch(/passé/);
    expect(validateSlot({ date: '2026-01-12', start: 9, end: 11 }, NOW)).toMatch(/passé/); // commencé à 9h, il est 9h30
    expect(validateSlot({ date: '2026-01-12', start: 10, end: 11 }, NOW)).toBeNull();
  });
});

describe('Chevauchement et réservations passées', () => {
  it('UT-17 détecte les chevauchements (partiel, inclus, identique)', () => {
    expect(overlaps({ start: 10, end: 12 }, { start: 11, end: 13 })).toBe(true);
    expect(overlaps({ start: 10, end: 14 }, { start: 11, end: 12 })).toBe(true);
    expect(overlaps({ start: 10, end: 12 }, { start: 10, end: 12 })).toBe(true);
    expect(overlaps({ start: 11, end: 13 }, { start: 10, end: 12 })).toBe(true);
  });

  it('UT-18 les créneaux adjacents ou disjoints ne se chevauchent pas', () => {
    expect(overlaps({ start: 10, end: 11 }, { start: 11, end: 12 })).toBe(false);
    expect(overlaps({ start: 11, end: 12 }, { start: 10, end: 11 })).toBe(false);
    expect(overlaps({ start: 8, end: 9 }, { start: 15, end: 18 })).toBe(false);
  });

  it("UT-19 isPast : passée quand l'heure de fin est atteinte", () => {
    expect(isPast({ date: '2026-01-12', start: 8, end: 9 }, NOW)).toBe(true);
    expect(isPast({ date: '2026-01-12', start: 9, end: 10 }, NOW)).toBe(false); // en cours
    expect(isPast({ date: '2026-01-11', start: 18, end: 20 }, NOW)).toBe(true);
  });
});

describe('Limitation des tentatives de connexion', () => {
  it('UT-20 bloque après le nombre maximal d’échecs puis débloque après la fenêtre', () => {
    const limiter = createRateLimiter(3, 60_000);
    const t = 1_000_000;
    limiter.fail('ip', t);
    limiter.fail('ip', t + 1);
    expect(limiter.isBlocked('ip', t + 2)).toBe(false);
    limiter.fail('ip', t + 2);
    expect(limiter.isBlocked('ip', t + 3)).toBe(true);
    expect(limiter.isBlocked('autre-ip', t + 3)).toBe(false);
    expect(limiter.isBlocked('ip', t + 60_003)).toBe(false);
  });

  it('UT-21 reset efface les échecs (connexion réussie)', () => {
    const limiter = createRateLimiter(2, 60_000);
    limiter.fail('ip');
    limiter.fail('ip');
    expect(limiter.isBlocked('ip')).toBe(true);
    limiter.reset('ip');
    expect(limiter.isBlocked('ip')).toBe(false);
  });
});
