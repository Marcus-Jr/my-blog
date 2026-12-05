import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import BlockRenderer from '../../components/BlockRenderer.jsx';
import Cover from '../../components/Cover.jsx';
import { StatusTag } from './Dashboard.jsx';

const uid = () => Math.random().toString(36).slice(2, 10);
const newBlock = (type) => ({
  paragraph: { id: uid(), type: 'paragraph', text: '' },
  h2: { id: uid(), type: 'heading', level: 2, text: '' },
  h3: { id: uid(), type: 'heading', level: 3, text: '' },
  quote: { id: uid(), type: 'quote', text: '', cite: '' },
  ul: { id: uid(), type: 'list', ordered: false, items: [''] },
  ol: { id: uid(), type: 'list', ordered: true, items: [''] },
  image: { id: uid(), type: 'image', url: '', alt: '', caption: '', align: 'center', width: 'full' },
  code: { id: uid(), type: 'code', language: 'javascript', code: '' },
  table: { id: uid(), type: 'table', rows: [['Coluna 1', 'Coluna 2'], ['', '']] },
}[type]);

const TYPE_LABEL = { paragraph: 'Parágrafo', heading: 'Título', quote: 'Citação', list: 'Lista', image: 'Imagem', code: 'Código', table: 'Tabela' };
const empty = { title: '', subtitle: '', excerpt: '', coverUrl: '', coverAlt: '', categoryId: null, tags: [], status: 'draft', publishAt: null, content: [newBlock('paragraph')] };

function Auto({ value, onChange, className = 'ed-text', ...rest }) {
  const ref = useRef(null);
  useEffect(() => { const el = ref.current; if (el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; } }, [value]);
  return <textarea ref={ref} rows={1} className={className} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

function ImageEditor({ b, set, notify }) {
  const [busy, setBusy] = useState(false);
  const pick = async (file) => {
    if (!file) return;
    setBusy(true);
    try { const { url } = await api.upload(file); set({ url }); } catch (e) { notify(e.message, true); } finally { setBusy(false); }
  };
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {b.url ? (
        <figure style={{ margin: 0 }} className={`${b.align} w-${b.width}`}><img src={b.url} alt={b.alt} style={{ width: '100%' }} /></figure>
      ) : (
        <label className="drop">
          <span className="h3">{busy ? 'Enviando…' : '+ Enviar imagem'}</span>
          <span className="mono">JPG, PNG, WEBP ou GIF · até 8 MB</span>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onClick={(e) => { e.target.value = ''; }} onChange={(e) => pick(e.target.files[0])} />
        </label>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <label className="field"><span>Texto alternativo</span><input className="input" value={b.alt || ''} onChange={(e) => set({ alt: e.target.value })} /></label>
        <label className="field"><span>Legenda</span><input className="input" value={b.caption || ''} onChange={(e) => set({ caption: e.target.value })} /></label>
        <label className="field"><span>Alinhamento</span><select className="select" value={b.align} onChange={(e) => set({ align: e.target.value })}><option value="center">Centralizada</option><option value="left">À esquerda (texto ao lado)</option><option value="wide">Larga (sai da coluna)</option></select></label>
        <label className="field"><span>Tamanho</span><select className="select" value={b.width} onChange={(e) => set({ width: e.target.value })}><option value="small">Pequena</option><option value="medium">Média</option><option value="full">Total</option></select></label>
      </div>
      {b.url && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <label className="btn ghost sm" style={{ cursor: 'pointer' }}>{busy ? 'Enviando…' : 'Trocar imagem'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onClick={(e) => { e.target.value = ''; }} onChange={(e) => pick(e.target.files[0])} /></label>
          <button type="button" className="btn dark sm" onClick={() => set({ url: '', alt: '', caption: '' })}>Remover imagem</button>
        </div>
      )}
    </div>
  );
}

function TableEditor({ b, set }) {
  const rows = b.rows;
  const cols = rows[0]?.length || 1;
  const cell = (r, c, v) => set({ rows: rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) });
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <div className="cell-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(120px, 1fr))` }}>
        {rows.map((row, r) => row.map((v, c) => <input key={`${r}-${c}`} value={v} placeholder={r === 0 ? 'Cabeçalho' : ''} style={r === 0 ? { fontWeight: 700 } : undefined} onChange={(e) => cell(r, c, e.target.value)} />))}
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn ghost sm" onClick={() => set({ rows: [...rows, Array(cols).fill('')] })}>+ Linha</button>
        <button className="btn ghost sm" onClick={() => set({ rows: rows.map((r) => [...r, '']) })}>+ Coluna</button>
        <button className="btn ghost sm" disabled={rows.length <= 2} onClick={() => set({ rows: rows.slice(0, -1) })}>− Linha</button>
        <button className="btn ghost sm" disabled={cols <= 1} onClick={() => set({ rows: rows.map((r) => r.slice(0, -1)) })}>− Coluna</button>
      </div>
    </div>
  );
}

function BlockEditor({ b, set, notify, onFocus }) {
  switch (b.type) {
    case 'paragraph': return <Auto data-block={b.id} value={b.text} onChange={(text) => set({ text })} placeholder="Escreva aqui… use **negrito**, *itálico* e [link](https://…)" onFocus={onFocus} />;
    case 'heading': return <Auto data-block={b.id} className={`ed-text h${b.level}`} value={b.text} onChange={(text) => set({ text })} placeholder={b.level === 2 ? 'Subtítulo' : 'Subtítulo menor'} onFocus={onFocus} />;
    case 'quote': return (<div style={{ borderLeft: '10px solid var(--lima)', paddingLeft: 20, display: 'grid', gap: 8 }}>
      <Auto data-block={b.id} className="ed-text h3" value={b.text} onChange={(text) => set({ text })} placeholder="Citação" onFocus={onFocus} />
      <input className="input" value={b.cite || ''} onChange={(e) => set({ cite: e.target.value })} placeholder="Autoria (opcional)" /></div>);
    case 'list': return (<div style={{ display: 'grid', gap: 6 }}>
      <Auto value={b.items.join('\n')} onChange={(v) => set({ items: v.split('\n') })} placeholder="Um item por linha" onFocus={onFocus} />
      <label className="mono"><input type="checkbox" checked={b.ordered} onChange={(e) => set({ ordered: e.target.checked })} /> Lista numerada</label></div>);
    case 'image': return <ImageEditor b={b} set={set} notify={notify} />;
    case 'code': return (<div style={{ display: 'grid', gap: 8 }}>
      <input className="input" style={{ maxWidth: 220 }} value={b.language} onChange={(e) => set({ language: e.target.value })} placeholder="Linguagem (ex.: typescript)" />
      <Auto className="ed-text mono" value={b.code} onChange={(code) => set({ code })} placeholder="Cole o código" spellCheck={false} onFocus={onFocus} /></div>);
    case 'table': return <TableEditor b={b} set={set} />;
    default: return null;
  }
}

export default function Editor() {
  const { id: routeId } = useParams();
  const nav = useNavigate();
  const [id, setId] = useState(routeId || null);
  const [f, setF] = useState(empty);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(!!routeId);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [toast, setToast] = useState(null);
  const [preview, setPreview] = useState(false);
  const [device, setDevice] = useState(1100);
  const [selected, setSelected] = useState(null);
  const [tagText, setTagText] = useState('');
  const [sched, setSched] = useState(false);
  const [when, setWhen] = useState('');
  const [coverBusy, setCoverBusy] = useState(false);
  const fRef = useRef(f); fRef.current = f;

  const notify = useCallback((msg, bad) => { setToast({ msg, bad }); setTimeout(() => setToast(null), 2600); }, []);
  const change = (patch) => { setF((p) => ({ ...p, ...patch })); setDirty(true); };

  useEffect(() => { api.get('/api/admin/categories').then(setCats).catch(() => {}); }, []);
  useEffect(() => {
    if (!routeId) return;
    api.get(`/api/admin/articles/${routeId}`).then((a) => {
      setF({ title: a.title, subtitle: a.subtitle || '', excerpt: a.excerpt || '', coverUrl: a.cover_url || '', coverAlt: a.cover_alt || '', categoryId: a.category_id, tags: a.tags || [], status: a.status, publishAt: a.publish_at, content: a.content?.length ? a.content : [newBlock('paragraph')] });
      setSavedAt(new Date(a.updated_at)); setLoading(false);
    }).catch((e) => { notify(e.message, true); setLoading(false); });
  }, [routeId, notify]);

  const setBlock = (bid, patch) => change({ content: f.content.map((b) => (b.id === bid ? { ...b, ...patch } : b)) });
  const addBlock = (type) => {
    const nb = newBlock(type);
    const idx = f.content.findIndex((b) => b.id === selected);
    const content = [...f.content]; content.splice(idx >= 0 ? idx + 1 : content.length, 0, nb);
    change({ content }); setSelected(nb.id);
  };
  const move = (bid, d) => { const c = [...f.content]; const i = c.findIndex((b) => b.id === bid); const j = i + d; if (j < 0 || j >= c.length) return; [c[i], c[j]] = [c[j], c[i]]; change({ content: c }); };
  const remove = (bid) => change({ content: f.content.filter((b) => b.id !== bid) });

  // Formatação inline: envolve o trecho selecionado no campo ativo
  const format = (kind) => {
    const el = document.activeElement;
    const bid = el?.dataset?.block;
    if (!bid || el.tagName !== 'TEXTAREA') return notify('Clique dentro de um parágrafo primeiro', true);
    const { selectionStart: s, selectionEnd: e, value } = el;
    const sel = value.slice(s, e) || 'texto';
    let rep = sel;
    if (kind === 'b') rep = `**${sel}**`;
    if (kind === 'i') rep = `*${sel}*`;
    if (kind === 'link') { const url = window.prompt('Endereço do link (https://…)'); if (!url) return; rep = `[${sel}](${url})`; }
    setBlock(bid, { text: value.slice(0, s) + rep + value.slice(e) });
  };

  const save = async (status, publishAt = null, silent = false) => {
    const cur = fRef.current;
    if (!cur.title.trim()) return silent ? null : notify('Informe o título antes de salvar', true);
    setSaving(true);
    const body = { title: cur.title, subtitle: cur.subtitle || null, excerpt: cur.excerpt || null, coverUrl: cur.coverUrl || null, coverAlt: cur.coverAlt || null, categoryId: cur.categoryId || null, tags: cur.tags, status, publishAt, content: cur.content };
    try {
      const saved = id ? await api.put(`/api/admin/articles/${id}`, body) : await api.post('/api/admin/articles', body);
      setF((p) => ({ ...p, status: saved.status, publishAt: saved.publish_at })); setDirty(false); setSavedAt(new Date());
      if (!id) { setId(saved.id); nav(`/admin/artigos/${saved.id}`, { replace: true }); }
      if (!silent) notify({ draft: 'Rascunho salvo', scheduled: 'Publicação agendada', published: 'Publicado' }[status]);
      return saved;
    } catch (e) { notify(e.message, true); } finally { setSaving(false); }
  };

  // Salvamento automático: só rascunhos (nunca altera um artigo que já está no ar)
  useEffect(() => {
    const t = setInterval(() => { if (dirty && fRef.current.status === 'draft' && fRef.current.title.trim()) save('draft', null, true); }, 20000);
    return () => clearInterval(t);
  }); // eslint-disable-line

  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const uploadCover = async (file) => {
    if (!file) return;
    setCoverBusy(true);
    try { const { url } = await api.upload(file); change({ coverUrl: url }); } catch (e) { notify(e.message, true); } finally { setCoverBusy(false); }
  };
  const addTag = () => { const t = tagText.trim().replace(/,$/, ''); if (t && !f.tags.includes(t) && f.tags.length < 12) change({ tags: [...f.tags, t] }); setTagText(''); };

  const removeArticle = async () => {
    if (!window.confirm('Excluir este artigo definitivamente? Esta ação não pode ser desfeita.')) return;
    try { await api.del(`/api/admin/articles/${id}`); setDirty(false); nav('/admin/artigos', { replace: true }); }
    catch (err) { notify(err.message, true); }
  };

  if (loading) return <p className="label">Carregando…</p>;
  const isPub = f.status === 'published';
  const savedLabel = saving ? 'Salvando…' : dirty ? 'Alterações não salvas' : savedAt ? `Salvo às ${savedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Novo artigo';

  if (preview) return (
    <div style={{ margin: '-40px calc(-1 * var(--pad))' }}>
      <div className="preview-bar">
        <span className="label" style={{ flex: 1 }}>● Modo visualização — assim o artigo aparecerá para os leitores</span>
        {[['Desktop', 1100], ['Tablet', 768], ['Mobile', 390]].map(([l, w]) => <button key={l} className={`btn sm ${device === w ? 'dark' : 'ghost'}`} onClick={() => setDevice(w)}>{l}</button>)}
        <button className="btn sm ghost" onClick={() => setPreview(false)}>← Voltar ao editor</button>
        <button className="btn sm dark" disabled={saving} onClick={async () => { const r = await save('published'); if (r) setPreview(false); }}>Publicar →</button>
      </div>
      <div className="preview-frame" style={{ maxWidth: device }}>
        <header className="article-head" style={{ padding: '40px 28px 20px' }}>
          <div className="meta">{f.categoryId && <span className="tag fill">{cats.find((c) => c.id === f.categoryId)?.name}</span>}<span className="mono">Pré-visualização</span></div>
          <h1 className="display d-l">{f.title || 'Sem título'}</h1>
          {f.subtitle && <p className="lead">{f.subtitle}</p>}
        </header>
        {f.coverUrl && <div className="article-cover" style={{ padding: '0 28px 32px' }}><Cover src={f.coverUrl} alt={f.coverAlt} /></div>}
        <div style={{ padding: '0 28px 64px' }}><BlockRenderer blocks={f.content} /></div>
      </div>
    </div>
  );

  return (
    <div style={{ margin: '-40px calc(-1 * var(--pad))' }}>
      <div className="ed-bar">
        <Link className="label ulink" to="/admin/artigos" onClick={(e) => { if (dirty && !window.confirm('Há alterações não salvas. Sair mesmo assim?')) e.preventDefault(); }}>← Artigos</Link>
        <span className={`saved ${dirty ? 'dirty' : ''} ${saving ? 'busy' : ''}`}><i />{savedLabel}</span>
        {id && <StatusTag a={{ status: f.status, publish_at: f.publishAt }} />}
        <button className="btn ghost sm" onClick={() => setPreview(true)}>Visualizar</button>
        <button className="btn ghost sm" disabled={saving} onClick={() => save('draft')}>{isPub ? 'Voltar a rascunho' : 'Salvar rascunho'}</button>
        <button className="btn sm" disabled={saving} onClick={() => save('published')}>{isPub ? 'Atualizar' : 'Publicar →'}</button>
      </div>

      <div className="ed-grid">
        <div className="ed-main">
          <div className="ed-col">
            <Auto className="ed-title" value={f.title} onChange={(title) => change({ title })} placeholder="Título do artigo" aria-label="Título" />
            <Auto className="ed-sub" value={f.subtitle} onChange={(subtitle) => change({ subtitle })} placeholder="Subtítulo ou descrição" aria-label="Subtítulo" />
          </div>

          <div className="toolbar-ed" role="toolbar" aria-label="Ferramentas do editor" onMouseDown={(e) => e.preventDefault()}>
            <button onClick={() => format('b')} title="Negrito"><b>B</b></button>
            <button onClick={() => format('i')} title="Itálico"><i>I</i></button>
            <button onClick={() => format('link')} title="Link">↗</button>
            {[['h2', 'H2'], ['h3', 'H3'], ['paragraph', '¶'], ['ul', '• Lista'], ['ol', '1. Lista'], ['quote', '❝'], ['image', '▣ Imagem'], ['code', '‹/› Código'], ['table', '▦ Tabela']].map(([t, l]) => <button key={t} onClick={() => addBlock(t)}>{l}</button>)}
          </div>

          <div className="ed-col">
            {f.content.map((b) => (
              <div key={b.id} className={`block ${selected === b.id ? 'selected' : ''}`} onClick={() => setSelected(b.id)} onFocus={() => setSelected(b.id)}>
                <span className="type">{TYPE_LABEL[b.type]}</span>
                <div className="block-tools">
                  <button onClick={() => move(b.id, -1)} aria-label="Mover para cima">↑</button>
                  <button onClick={() => move(b.id, 1)} aria-label="Mover para baixo">↓</button>
                  <button onClick={() => remove(b.id)} aria-label="Excluir bloco">✕</button>
                </div>
                <BlockEditor b={b} set={(patch) => setBlock(b.id, patch)} notify={notify} onFocus={() => setSelected(b.id)} />
              </div>
            ))}
          </div>

          <div className="add-menu">
            <span className="label" style={{ width: '100%' }}>Adicionar bloco</span>
            {[['paragraph', 'Parágrafo'], ['h2', 'Título'], ['image', 'Imagem'], ['ul', 'Lista'], ['quote', 'Citação'], ['code', 'Código'], ['table', 'Tabela']].map(([t, l]) => <button key={t} className="btn ghost sm" onClick={() => addBlock(t)}>+ {l}</button>)}
          </div>
        </div>

        <aside className="ed-side" aria-label="Configurações do artigo">
          <section>
            <h4>Publicação</h4>
            <div>{id ? <StatusTag a={{ status: f.status, publish_at: f.publishAt }} /> : <span className="status">Novo · ainda não salvo</span>}</div>
            <p className="side-help">
              {f.status === 'published' && 'No ar. Para publicar alterações, use “Atualizar” no topo da tela.'}
              {f.status === 'scheduled' && `Será publicado em ${f.publishAt ? new Date(f.publishAt).toLocaleString('pt-BR') : '—'}.`}
              {f.status === 'draft' && 'Só você vê este artigo. Rascunhos são salvos sozinhos a cada 20 segundos.'}
            </p>
            <button className="btn ghost sm side-wide" disabled={saving} onClick={() => { setWhen(''); setSched(true); }}>◷ Agendar publicação</button>
            {f.status === 'scheduled' && <button className="btn ghost sm side-wide" disabled={saving} onClick={() => save('draft')}>Cancelar agendamento</button>}
          </section>

          <section>
            <h4>Organização</h4>
            <label className="field"><span>Categoria</span>
              <select className="select" value={f.categoryId || ''} onChange={(e) => change({ categoryId: e.target.value ? Number(e.target.value) : null })}>
                <option value="">Sem categoria</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <div className="field"><span>Tags</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {f.tags.map((t) => <button key={t} type="button" className="tag fill" style={{ cursor: 'pointer' }} onClick={() => change({ tags: f.tags.filter((x) => x !== t) })} title="Clique para remover">{t} ✕</button>)}
              </div>
              <input className="input" value={tagText} onChange={(e) => setTagText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }} onBlur={addTag} placeholder="Digite e tecle Enter" />
            </div>
          </section>

          <section>
            <h4>Capa e resumo</h4>
            {f.coverUrl ? <Cover src={f.coverUrl} alt={f.coverAlt} /> : (
              <label className="drop"><span className="h3">{coverBusy ? 'Enviando…' : '+ Enviar capa'}</span><span className="mono">Padrão 16:9 · 1600×900 px</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onClick={(e) => { e.target.value = ''; }} onChange={(e) => uploadCover(e.target.files[0])} /></label>
            )}
            {f.coverUrl && (
              <>
                <input className="input" value={f.coverAlt} onChange={(e) => change({ coverAlt: e.target.value })} placeholder="Texto alternativo da capa" />
                <button type="button" className="btn ghost sm side-wide" onClick={() => change({ coverUrl: '', coverAlt: '' })}>Remover capa</button>
              </>
            )}
            <label className="field"><span>Resumo (aparece nas listas)</span>
              <textarea className="textarea" maxLength={600} value={f.excerpt} onChange={(e) => change({ excerpt: e.target.value })} />
            </label>
          </section>

          {id && (
            <section className="side-danger">
              <h4>Zona de risco</h4>
              <p className="side-help">Excluir remove o artigo definitivamente.</p>
              <button className="btn ghost sm side-wide" disabled={saving} onClick={removeArticle}>Excluir artigo</button>
            </section>
          )}
        </aside>
      </div>

      {sched && (
        <div className="modal-bg" onClick={() => setSched(false)}>
          <div className="modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <span className="label">Agendar publicação</span>
            <h2 className="display d-l" style={{ fontSize: 38 }}>Quando publicar?</h2>
            <label className="field"><span>Data e hora</span><input className="input" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button className="btn ghost" onClick={() => setSched(false)}>Cancelar</button>
              <button className="btn" disabled={!when} onClick={async () => { const r = await save('scheduled', new Date(when).toISOString()); if (r) setSched(false); }}>Agendar →</button>
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast" role="status" style={toast.bad ? { background: 'var(--black)', color: 'var(--white)' } : undefined}>{toast.bad ? '✕ ' : '✓ '}{toast.msg}</div>}
    </div>
  );
}