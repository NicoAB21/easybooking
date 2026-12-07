import { createApp } from './app.ts';
import { openDb } from './db.ts';

const port = Number(process.env.PORT ?? 3000);
const db = openDb(process.env.DB_FILE ?? 'data/easybooking.db');

createApp(db, { secureCookie: process.env.NODE_ENV === 'production' }).listen(port, () => {
  console.log(`EasyBooking sur http://localhost:${port}`);
});
