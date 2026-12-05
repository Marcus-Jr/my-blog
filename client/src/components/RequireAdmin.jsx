import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api.js';

// Guarda das rotas /admin/*: confere a sessão no servidor (o cookie é httpOnly).
export default function RequireAdmin({ children }) {
  const [state, setState] = useState('loading');
  useEffect(() => {
    api.get('/api/auth/me').then(() => setState('ok')).catch(() => setState('no'));
  }, []);
  if (state === 'loading') return <div className="empty-state label">Verificando acesso…</div>;
  if (state === 'no') return <Navigate to="/admin/login" replace />;
  return children;
}
