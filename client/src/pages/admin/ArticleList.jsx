import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../../api.js';
import { StatusTag } from './Dashboard.jsx';

const TABS = [['', 'Todos'], ['published', 'Publicados'], ['draft', 'Rascunhos'], ['scheduled', 'Agendados']];

export default function ArticleList() {
  const [tab, setTab] = useState('');
  const [items, setItems] = useState(null);
  const [del, setDel] = useState(null);
  const [toast, setToast] = useState('');
  const [err, setErr] = useState('');

  const load = () => api.get(`/api/admin/articles${tab ? `?status=${tab}` : ''}`).then(setItems).catch((e) => setErr(e.message));
  useEffect(() => { setItems(null); load(); }, [tab]); // eslint-disable-line

  const confirmDelete = async () => {
    try { await api.del(`/api/admin/articles/${del.id}`); setToast('Artigo excluído'); setDel(null); load(); setTimeout(() => setToast(''), 2200); }
    catch (e) { setErr(e.message); setDel(null); }
  };

  return (
    <>
      <div className="admin-top">
        <div><span className="label">Gerenciar publicações</span><h1 className="display d-l">Artigos</h1></div>
        <Link className="btn" to="/admin/artigos/novo">+ Novo artigo</Link>
      </div>
      {err && <div className="error" style={{ marginBottom: 16 }}>{err}</div>}
      <div className="tabs" role="tablist">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>

      <div className="trow head"><span>Título</span><span>Categoria</span><span>Status</span><span>Atualizado</span><span style={{ textAlign: 'right' }}>Ações</span></div>
      {!items && <p className="label" style={{ marginTop: 20 }}>Carregando…</p>}
      {items?.length === 0 && <p style={{ marginTop: 24 }}>Nenhum artigo aqui. <Link className="ulink" to="/admin/artigos/novo">Criar um artigo.</Link></p>}
      {items?.map((a) => (
        <div key={a.id} className="trow">
          <Link to={`/admin/artigos/${a.id}`} className="h3" style={{ textDecoration: 'none' }}>{a.title}</Link>
          <span className="mono">{a.category || '—'}</span>
          <StatusTag a={a} />
          <span className="mono">{fmtDate(a.updated_at)}</span>
          <span className="actions">
            <Link to={`/admin/artigos/${a.id}`}>Editar</Link>
            {a.status === 'published' && <a href={`/artigos/${a.slug}`} target="_blank" rel="noopener noreferrer">Ver</a>}
            <button onClick={() => setDel(a)}>Excluir</button>
          </span>
        </div>
      ))}

      {del && (
        <div className="modal-bg" onClick={() => setDel(null)}>
          <div className="modal" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <span className="label">Ação irreversível</span>
            <h2 className="display d-l" style={{ fontSize: 38 }}>Excluir este artigo?</h2>
            <p>“{del.title}” será removido definitivamente. Se quiser só tirar do ar, volte o artigo para rascunho.</p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button className="btn ghost" onClick={() => setDel(null)}>Cancelar</button>
              <button className="btn dark" onClick={confirmDelete}>Excluir definitivamente</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" role="status">✓ {toast}</div>}
    </>
  );
}
