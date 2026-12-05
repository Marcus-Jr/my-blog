// Aplica database/schema.sql e database/seed.sql no banco apontado por DATABASE_URL.
import 'dotenv/config';
import fs from 'node:fs/promises';
import { pool } from '../src/db.js';

for (const f of ['schema.sql', 'seed.sql']) {
  const sql = await fs.readFile(new URL(`../../database/${f}`, import.meta.url), 'utf8');
  await pool.query(sql);
  console.log(`✓ ${f}`);
}
await pool.end();
