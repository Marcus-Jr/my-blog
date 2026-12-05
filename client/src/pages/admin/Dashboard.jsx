import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../../api.js';

export const STATUS = { draft: 'Rascunho', scheduled: 'Agendado', published: 'Publicado' };
export const StatusTag = ({ a }) => (
  <span className={`status ${a.status}`}>
    {a.status === 'published' ? '● ' : a.status === 'scheduled' ? '◷ ' : '○ '}{STATUS[a.status]}
    {a.status === 'scheduled' && a.publish_at ? ` · ${new Date(a.publish_at).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}
  </span>
);

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/api/admin/stats').then(setS).catch((e) => setErr(e.message)); }, []);
  if (err) return <div className="error">{err}</div>;
  if (!s) return <p className="label">Carregando…</p>;
  const max = Math.max(1, ...s.perMonth.map((m) => m.n));

  return (
    <>
      <div className="admin-top">
        <div><span className="label">Bem-vindo de volta</span><h1 className="display d-l">Dashboard</h1></div>
        <Link className="btn" to="/admin/artigos/novo">+ Novo artigo</Link>
      </div>

      <div className="stats">
        <div><strong>{s.published}</strong><span className="label">Publicados</span></div>
        <div><strong>{s.drafts}</strong><span className="label">Rascunhos</span></div>
        <div><strong>{s.scheduled}</strong><span className="label">Agendados</span></div>
        <div><strong>{s.published + s.drafts + s.scheduled}</strong><span className="label">Total</span></div>
      </div>

      <div className="dash-cols">
        <section>
          <div className="section-head" style={{ marginBottom: 12 }}><span className="label">Editados recentemente</span><Link className="label ulink" to="/admin/artigos">Ver todos →</Link></div>
          {s.recent.length === 0 && <p>Nenhum artigo ainda. <Link className="ulink" to="/admin/artigos/novo">Escreva o primeiro.</Link></p>}
          {s.recent.map((a) => (
            <Link key={a.id} to={`/admin/artigos/${a.id}`} className="row-item" style={{ gridTemplateColumns: '1fr auto', textDecoration: 'none' }}>
              <span><span className="h3">{a.title}</span><br /><span className="mono muted">Editado em {fmtDate(a.updated_at)}</span></span>
              <StatusTag a={a} />
            </Link>
          ))}
        </section>
        <aside className="chart">
          <span className="label" style={{ color: 'var(--lima)' }}>Publicações por mês</span>
          {s.perMonth.length === 0 ? <p className="mono">Sem dados ainda.</p> : (
            <div className="bars">
              {s.perMonth.map((m) => (
                <div key={m.month}><i style={{ height: `${(m.n / max) * 100}%` }} title={`${m.n}`} /><span className="mono">{m.month.slice(5)}</span></div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
