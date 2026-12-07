import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export type DB = Database.Database;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS rooms (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity >= 1),
  equipment TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  in_service INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  room_id INTEGER NOT NULL REFERENCES rooms(id),
  date TEXT NOT NULL,
  start_hour INTEGER NOT NULL,
  end_hour INTEGER NOT NULL CHECK (end_hour > start_hour),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_res_room_date ON reservations(room_id, date, status);
CREATE INDEX IF NOT EXISTS idx_res_user ON reservations(user_id);
`;

export const DEMO_ROOMS: [string, number, string, number][] = [
  ['Chambre Simple Jardin', 1, 'wifi,bureau', 1],
  ['Chambre Double Classique', 2, 'wifi,tv', 1],
  ['Chambre Double Vue Mer', 2, 'wifi,tv,vue,clim', 1],
  ['Suite Junior', 3, 'wifi,tv,clim,baignoire', 1],
  ['Chambre Familiale', 4, 'wifi,tv,clim', 1],
  ['Suite Panorama', 4, 'wifi,tv,clim,vue,baignoire', 1],
  ['Studio Affaires', 2, 'wifi,bureau,clim', 1],
  ['Dortoir Groupe', 8, 'wifi', 1],
  ['Loft Atelier', 6, 'wifi,tv,bureau,vue', 1],
  ['Chambre Patio (travaux)', 2, 'wifi', 0],
];

export function openDb(file = ':memory:'): DB {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM rooms').get() as { n: number };
  if (n === 0) {
    const insert = db.prepare('INSERT INTO rooms (name, capacity, equipment, image, in_service) VALUES (?, ?, ?, ?, ?)');
    DEMO_ROOMS.forEach(([name, cap, eq, ok], i) => insert.run(name, cap, eq, `/img/room-${i + 1}.svg`, ok));
  }
  return db;
}
