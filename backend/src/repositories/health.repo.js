import { sql } from '../db.js';

export async function pingDb() {
  const [{ now }] = await sql`SELECT NOW() as now`;
  return now;
}
