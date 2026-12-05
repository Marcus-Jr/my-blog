import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import Cover from '../components/Cover.jsx';

export default function Articles() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const page = Number(params.get('page') || 1);

  const [data, setData] = useState(null);
  const [cats, setCats] = useState([]);
  const [text, setText] = useState(q);

  useEffect(() => { api.get('/api/categories').then(setCats).catch(() => {}); }, []);
  useEffect(() => { setText(q); }, [q]);
  useEffect(() => {
    setData(null);
    const qs = new URLSearchParams({ limit: 8, page, sort });
    if (q) qs.set('q', q);
    if (category) qs.set('category', category);
    api.get(`/api/articles?${qs}`).then(setData).catch(() => setData({ items: [], total: 0, pages: 0 }));
  }, [q, category, sort, page]);

  const set = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: 1, ...patch }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next);
  };
  const total = cats.reduce((s, c) => s + c.total, 0);

  return (
    <>
      <div className="page-title">
        <h1 className="display d-xl">Artigos</h1>
        <div style={{ textAlign: 'right' }}><div className="display d-l">{data ? data.total : '…'}</div><span className="mono">publicações</span></div>
      </div>

      <form className="toolbar" onSubmit={(e) => { e.preventDefault(); set({ q: text.trim() }); }} role="search">
        <label className="sr" htmlFor="busca">Buscar por título ou conteúdo</label>
        <input id="busca" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por título ou conteúdo…" />
        <label className="sr" htmlFor="ord">Ordenar</label>
        <select id="ord" className="select" value={sort} onChange={(e) => set({ sort: e.target.value })}>
          <option value="newest">Ordenar: mais recentes</option>
          <option value="oldest">Ordenar: mais antigos</option>
        </select>
      </form>

      <div className="chips">
        <button className={`chip ${!category ? 'on' : ''}`} onClick={() => set({ category: '' })}>Todos · {total}</button>
        {cats.map((c) => <button key={c.id} className={`chip ${category === c.slug ? 'on' : ''}`} onClick={() => set({ category: c.slug })}>{c.name} · {c.total}</button>)}
      </div>

      <div className="list" aria-live="polite">
        {!data && <p className="label">Carregando…</p>}
        {data && data.items.length === 0 && (
          <div className="empty-state" style={{ padding: 0 }}>
            <h2 className="h1">Nada por aqui.</h2>
            <p>Nenhum artigo encontrado. Tente outra palavra ou limpe os filtros.</p>
            <button className="btn" onClick={() => setParams({})}>Limpar filtros</button>
          </div>
        )}
        {data?.items.map((a) => {
          const d = new Date(a.date);
          return (
            <Link key={a.id} to={`/artigos/${a.slug}`} className="list-row">
              <div><div className="day">{String(d.getDate()).padStart(2, '0')}</div><span className="mono">{d.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '')}</span></div>
              <Cover src={a.cover_url} alt={a.cover_alt || ''} />
              <div style={{ display: 'grid', gap: 10 }}>
                {a.category && <span className="tag" style={{ justifySelf: 'start' }}>{a.category}</span>}
                <h2 className="h1">{a.title}</h2>
                {a.excerpt && <p style={{ margin: 0 }}>{a.excerpt}</p>}
              </div>
              <span className="label">{a.reading_minutes} min →</span>
            </Link>
          );
        })}
      </div>

      {data && data.pages > 1 && (
        <nav className="pager" aria-label="Paginação">
          <button className="btn ghost sm" disabled={page <= 1} onClick={() => set({ page: page - 1 })}>← Anterior</button>
          {Array.from({ length: data.pages }, (_, i) => i + 1).map((n) => (
            <button key={n} className={`btn sm ${n === page ? '' : 'ghost'}`} aria-current={n === page ? 'page' : undefined} onClick={() => set({ page: n })}>{n}</button>
          ))}
          <button className="btn ghost sm" disabled={page >= data.pages} onClick={() => set({ page: page + 1 })}>Próxima →</button>
        </nav>
      )}
    </>
  );
}
