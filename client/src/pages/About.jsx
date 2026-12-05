import { Link } from 'react-router-dom';
import { author } from '../content/author.js';

export default function About() {
  return (
    <>
      <section className="hero" style={{ gridTemplateColumns: '400px 1fr' }}>
        <div className="photo">{author.photo ? <img src={author.photo} alt={author.name} /> : <span className="label">[ foto ]</span>}</div>
        <div style={{ display: 'grid', gap: 24 }}>
          <span className="label">Sobre o autor</span>
          <h1 className="display d-l">{author.name}</h1>
          {author.bio.map((p, i) => <p key={i} className="lead" style={{ margin: 0 }}>{p}</p>)}
          <p style={{ display: 'flex', gap: 12, flexWrap: 'wrap', margin: 0 }}>
            <a className="btn" href={author.github} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            <a className="btn dark" href={author.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
          </p>
        </div>
      </section>

      <section className="section" style={{ display: 'grid', gridTemplateColumns: 'minmax(0,420px) 1fr', gap: 72, borderTop: 'var(--line)' }}>
        <div><h2 className="display d-l">Atuação</h2><p className="lead" style={{ marginTop: 20 }}>{author.area}</p></div>
        <div>
          <span className="label">Interesses profissionais</span>
          {author.interests.map(([t, d]) => (
            <div key={t} className="row-item" style={{ gridTemplateColumns: '1fr' }}><span><span className="h2">{t}</span><br /><span className="mono muted">{d}</span></span></div>
          ))}
        </div>
      </section>

      <section className="section dark on-dark">
        <h2 className="display d-l" style={{ marginBottom: 40 }}>Tecnologias e <span style={{ color: 'var(--lima)' }}>especialidades</span></h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32 }}>
          {Object.entries(author.stack).map(([g, items]) => (
            <div key={g}>
              <h3 className="label" style={{ color: 'var(--lima)', borderBottom: '3px solid var(--lima)', paddingBottom: 10 }}>{g}</h3>
              {items.map((i) => <div key={i} className="h3" style={{ padding: '10px 0' }}>{i}</div>)}
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
        <h2 className="display d-xl">Vamos conversar?</h2>
        <Link className="btn" to="/artigos">Ler os artigos →</Link>
      </section>
    </>
  );
}
