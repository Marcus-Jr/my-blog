import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../api.js';

export default function AdminLogin() {
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Acesso restrito';
    const meta = document.createElement('meta');
    meta.name = 'robots'; meta.content = 'noindex,nofollow';
    document.head.appendChild(meta);
    api.get('/api/auth/me').then(() => nav('/admin', { replace: true })).catch(() => {});
    return () => meta.remove();
  }, [nav]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try { await api.post('/api/auth/login', { email, password }); nav('/admin', { replace: true }); }
    catch (err) { setError(err.message); setPassword(''); }
    finally { setBusy(false); }
  };

  return (
    <div className="login">
      <div className="left">
        <Link to="/" className="logo"><i />MARCUS/EVERTON</Link>
        <div>
          <h1 className="display d-xl">Painel<br /><span style={{ color: 'var(--lima)' }}>editorial.</span></h1>
          <p className="lead">Escreva, edite e publique.</p>
        </div>
      </div>
      <form onSubmit={submit} noValidate>
        <span className="label">Acesso restrito</span>
        <h2 className="display d-l">Entrar</h2>
        {error && <div className="error" role="alert">{error}</div>}
        <label className="field"><span>E-mail</span><input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="field"><span>Senha</span><input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <button className="btn" disabled={busy || !email || !password}>{busy ? 'Entrando…' : 'Entrar →'}</button>
      </form>
    </div>
  );
}
