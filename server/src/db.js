import pg from 'pg';
import { config } from './config.js';

// Funciona com Postgres local e com o Supabase (use a string do pooler em produção/serverless).
export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
  max: config.isProd ? 5 : 10,
  idleTimeoutMillis: 30_000,
});

export const query = (text, params) => pool.query(text, params);
