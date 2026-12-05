import jwt from 'jsonwebtoken';
import { config } from './config.js';

const cookieOptions = () => ({
  httpOnly: true,                              // JavaScript do navegador não lê o cookie
  secure: config.isProd,                       // só HTTPS em produção
  sameSite: 'strict',                          // não é enviado em requisições de outros sites
  path: '/',
  maxAge: config.sessionHours * 60 * 60 * 1000,
});

export function startSession(res, admin) {
  const token = jwt.sign({ sub: admin.id, email: admin.email, name: admin.name }, config.jwtSecret, {
    expiresIn: `${config.sessionHours}h`,
    algorithm: 'HS256',
  });
  res.cookie(config.cookieName, token, cookieOptions());
}

export function endSession(res) {
  res.clearCookie(config.cookieName, { ...cookieOptions(), maxAge: undefined });
}

export function readSession(req) {
  const token = req.cookies?.[config.cookieName];
  if (!token) return null;
  try {
    return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

// Protege todas as rotas /api/admin/*
export function requireAdmin(req, res, next) {
  const session = readSession(req);
  if (!session) return res.status(401).json({ error: 'Não autorizado' });
  req.admin = session;
  next();
}

// Defesa extra contra CSRF: requisições que alteram dados precisam vir do nosso site.
export function sameOriginForWrites(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const marker = req.get('x-requested-with');
  if (marker !== 'blog-client') return res.status(403).json({ error: 'Requisição inválida' });
  if (origin && origin !== config.clientOrigin) return res.status(403).json({ error: 'Origem não permitida' });
  next();
}
