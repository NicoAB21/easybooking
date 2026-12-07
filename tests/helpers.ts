import request from 'supertest';
import { createApp, type AppOptions } from '../src/app.ts';
import { openDb } from '../src/db.ts';

export const PASSWORD = 'Motdepasse1';

let seq = 0;
/** E-mail unique à chaque appel. */
export const uniqueEmail = (prefix = 'user') => `${prefix}.${Date.now()}.${++seq}@test.fr`;

/** Date locale AAAA-MM-JJ dans `days` jours. */
export function dayOffset(days: number, from = new Date()) {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Application neuve sur une base SQLite en mémoire. */
export function makeApp(opts: AppOptions = {}) {
  const db = openDb(':memory:');
  const app = createApp(db, opts);
  return { db, app };
}

/** Crée un compte, se connecte et renvoie un agent qui garde le cookie de session. */
export async function loggedAgent(app: ReturnType<typeof createApp>, username = 'testeur') {
  const agent = request.agent(app);
  const email = uniqueEmail(username);
  await agent.post('/api/register').send({ username, email, password: PASSWORD }).expect(201);
  const login = await agent.post('/api/login').send({ email, password: PASSWORD }).expect(200);
  return { agent, email, user: login.body as { id: number; username: string; email: string } };
}
