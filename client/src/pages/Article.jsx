import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import Cover from '../components/Cover.jsx';
import BlockRenderer from '../components/BlockRenderer.jsx';

export default function Article() {
  const { slug } = useParams();
  const [a, setA] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setA(null); setError('');
    api.get(`/api/articles/${slug}`).then((r) => { setA(r); document.title = `${r.title} — Marcus Everton`; }).catch((e) => setError(e.message));
    api.get(`/api/articles/${slug}/related`).then(setRelated).catch(() => {});
    return () => { document.title = 'Marcus Everton — Tecnologia, código e engenharia'; };
  }, [slug]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? Math.min(100, (h.scrollTop / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [a]);

  if (error) return <div className="empty-state"><h1 className="display d-l">Artigo não encontrado.</h1><p><Link className="btn" to="/artigos">Ver todos os artigos</Link></p></div>;
  if (!a) return <div className="empty-state label">Carregando…</div>;

  const url = typeof window !== 'undefined' ? window.location.href : '';
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* ignora */ } };

  return (
    <article>
      <div className="progress" style={{ width: `${progress}%` }} role="progressbar" aria-label="Progresso de leitura" aria-valuenow={Math.round(progress)} />
      <header className="article-head">
        <div className="meta">
          {a.category && <Link className="tag fill" to={`/artigos?category=${a.category_slug}`}>{a.category}</Link>}
          <span className="mono">{fmtDate(a.date)} · {a.reading_minutes} min de leitura</span>
        </div>
        <h1 className="display d-xl">{a.title}</h1>
        {a.subtitle && <p className="lead">{a.subtitle}</p>}
        <div className="byline"><i /><div><strong className="h3" style={{ fontSize: 17 }}>{a.author || 'Marcus Everton De França Junior'}</strong><br /><span className="mono muted">Autor</span></div></div>
      </header>

      {a.cover_url && <div className="article-cover"><Cover src={a.cover_url} alt={a.cover_alt || ''} /></div>}

      <div className="article-body">
        <div className="share" aria-label="Compartilhar">
          <span className="label">Compartilhar</span>
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">in</a>
          <a href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(a.title)}`} target="_blank" rel="noopener noreferrer" aria-label="X">X</a>
          <button onClick={copy} aria-label="Copiar link">{copied ? '✓' : '⧉'}</button>
        </div>
        <BlockRenderer blocks={a.content} />
        <div />
      </div>

      {related.length > 0 && (
        <section className="related on-dark">
          <h2 className="display d-l" style={{ marginBottom: 40 }}>Continue <span style={{ color: 'var(--lima)' }}>lendo</span></h2>
          <div className="stagger">
            {related.map((r) => (
              <Link key={r.id} to={`/artigos/${r.slug}`} className="card">
                <Cover src={r.cover_url} alt={r.cover_alt || ''} />
                {r.category && <span className="tag" style={{ justifySelf: 'start' }}>{r.category}</span>}
                <h3 className="h2">{r.title}</h3>
                <span className="mono">{fmtDate(r.date)} · {r.reading_minutes} min</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
