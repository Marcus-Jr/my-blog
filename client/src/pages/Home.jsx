import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import Cover from '../components/Cover.jsx';
import { author } from '../content/author.js';

const Meta = ({ a, dark }) => (
  <div className={`meta ${dark ? 'on-dark' : ''}`}>
    {a.category && <span className="tag fill">{a.category}</span>}
    <span className="mono">{fmtDate(a.date)} · {a.reading_minutes} min</span>
  </div>
);

export default function Home() {
  const [items, setItems] = useState(null);
  const [cats, setCats] = useState([]);
  useEffect(() => {
    api.get('/api/articles?limit=8').then((r) => setItems(r.items)).catch(() => setItems([]));
    api.get('/api/categories').then(setCats).catch(() => {});
  }, []);

  if (!items) return <div className="empty-state label">Carregando…</div>;
  const [main, ...rest] = items;
  const latest = rest.slice(0, 4);
  const featured = rest.slice(4, 7);

  return (
    <>
      {main ? (
        <section className="hero">
          <div>
            <Meta a={main} />
            <h1 className="display d-l"><Link to={`/artigos/${main.slug}`}>{main.title}</Link></h1>
            {main.excerpt && <p className="lead" style={{ marginTop: 28 }}>{main.excerpt}</p>}
            <p style={{ marginTop: 28 }}><Link className="btn" to={`/artigos/${main.slug}`}>Ler artigo →</Link></p>
          </div>
          <Link to={`/artigos/${main.slug}`}><Cover src={main.cover_url} alt={main.cover_alt || ''} /></Link>
        </section>
      ) : (
        <section className="section"><h1 className="display d-xl">Ainda sem artigos.</h1><p className="lead">O primeiro texto está a caminho.</p></section>
      )}

      <div className="ticker label" aria-hidden="true"><span>ÚLTIMOS ARTIGOS ✦ CÓDIGO ✦ ESTUDOS ✦ TUTORIAIS ✦ OPINIÃO ✦ ÚLTIMOS ARTIGOS ✦ CÓDIGO ✦ ESTUDOS ✦ TUTORIAIS ✦ OPINIÃO</span></div>

      {latest.length > 0 && (
        <section className="section">
          <div className="section-head"><h2 className="display d-l">Últimos artigos</h2><Link className="label ulink" to="/artigos">Ver todos →</Link></div>
          <div className="latest">
            <Link to={`/artigos/${latest[0].slug}`} className="card big">
              <Cover src={latest[0].cover_url} alt={latest[0].cover_alt || ''} />
              <Meta a={latest[0]} />
              <h3 className="h1">{latest[0].title}</h3>
              {latest[0].excerpt && <p>{latest[0].excerpt}</p>}
            </Link>
            <div>
              {latest.slice(1).map((a, i) => (
                <Link key={a.id} to={`/artigos/${a.slug}`} className="row-item">
                  <span className="n">0{i + 1}</span>
                  <span><span className="label">{a.category}</span><br /><span className="h3">{a.title}</span><br /><span className="mono muted">{fmtDate(a.date)} · {a.reading_minutes} min</span></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="section dark on-dark">
          <div className="section-head"><h2 className="display d-l">Em <span style={{ color: 'var(--lima)' }}>destaque</span></h2></div>
          <div className="stagger">
            {featured.map((a) => (
              <Link key={a.id} to={`/artigos/${a.slug}`} className="card">
                <Cover src={a.cover_url} alt={a.cover_alt || ''} />
                <Meta a={a} dark />
                <h3 className="h2">{a.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head"><h2 className="display d-l">Categorias</h2></div>
        <div className="cats">
          {cats.map((c, i) => (
            <Link key={c.id} to={`/artigos?category=${c.slug}`} className={undefined}>
              <span className="label">0{i + 1}</span>
              <span className="h1">{c.name}</span>
              <span className="label">{c.total} {c.total === 1 ? 'artigo' : 'artigos'}</span>
              <span className="h2 arrow">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="author-block">
        <div className="photo">{author.photo ? <img src={author.photo} alt={author.name} /> : <span className="label">[ foto ]</span>}</div>
        <div style={{ display: 'grid', gap: 24 }}>
          <span className="label">O autor</span>
          <h2 className="display d-l">{author.name}</h2>
          <p className="lead">{author.short}</p>
          <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <a className="btn dark" href={author.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            <a className="btn dark" href={author.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
            <Link className="btn ghost" to="/sobre">Sobre mim</Link>
          </p>
        </div>
      </section>
    </>
  );
}
