// Cria (ou atualiza a senha de) um administrador.
// Uso: defina ADMIN_EMAIL, ADMIN_PASSWORD e ADMIN_NAME no .env e rode `npm run create-admin`.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';

const email = (process.env.ADMIN_EMAIL || '').toLowerCase().trim();
const password = process.env.ADMIN_PASSWORD || '';
const name = process.env.ADMIN_NAME || 'Administrador';

if (!email || !password) { console.error('Defina ADMIN_EMAIL e ADMIN_PASSWORD no .env'); process.exit(1); }
const strong = password.length >= 12 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password);
if (!strong) { console.error('Senha fraca: use 12+ caracteres com maiúscula, minúscula e número.'); process.exit(1); }

const hash = await bcrypt.hash(password, 12);
await pool.query(
  `insert into admins (name, email, password_hash) values ($1,$2,$3)
   on conflict (email) do update set password_hash = excluded.password_hash, name = excluded.name,
     failed_attempts = 0, locked_until = null`, [name, email, hash]);
console.log(`Administrador pronto: ${email}`);
console.log('Remova ADMIN_PASSWORD do .env depois de criar o usuário.');
await pool.end();
