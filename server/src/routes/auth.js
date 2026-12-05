import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../db.js';
import { startSession, endSession, readSession } from '../auth.js';

const router = Router();

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
// Hash falso para gastar o mesmo tempo quando o e-mail não existe (evita descobrir e-mails válidos).
const DUMMY_HASH = bcrypt.hashSync('senha-falsa-para-igualar-tempo', 12);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Tente novamente em alguns minutos.' },
});

const loginSchema = z.object({
  email: z.string().email().max(200).transform((v) => v.toLowerCase().trim()),
  password: z.string().min(1).max(200),
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    const generic = { error: 'E-mail ou senha incorretos.' };
    if (!parsed.success) return res.status(401).json(generic);
    const { email, password } = parsed.data;

    const { rows } = await query('select * from admins where email = $1', [email]);
    const admin = rows[0];

    if (admin?.locked_until && new Date(admin.locked_until) > new Date()) {
      await bcrypt.compare(password, DUMMY_HASH);
      return res.status(429).json({ error: 'Conta bloqueada temporariamente. Tente novamente mais tarde.' });
    }

    const ok = await bcrypt.compare(password, admin?.password_hash || DUMMY_HASH);
    if (!admin || !ok) {
      if (admin) {
        const attempts = admin.failed_attempts + 1;
        const lock = attempts >= MAX_ATTEMPTS ? `now() + interval '${LOCK_MINUTES} minutes'` : 'null';
        await query(`update admins set failed_attempts = $1, locked_until = ${lock} where id = $2`, [
          attempts >= MAX_ATTEMPTS ? 0 : attempts,
          admin.id,
        ]);
      }
      return res.status(401).json(generic);
    }

    await query('update admins set failed_attempts = 0, locked_until = null, last_login_at = now() where id = $1', [admin.id]);
    startSession(res, admin);
    res.json({ admin: { id: admin.id, name: admin.name, email: admin.email } });
  } catch (err) { next(err); }
});

router.post('/logout', (req, res) => {
  endSession(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  const s = readSession(req);
  if (!s) return res.status(401).json({ error: 'Não autorizado' });
  res.json({ admin: { id: s.sub, name: s.name, email: s.email } });
});

export default router;
