import { useState, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { author } from '../content/author.js';

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const { pathname } = useLocation();
  const nav = useNavigate();

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);

  // Menu mobile aberto: trava a rolagem da página e fecha com Esc
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  // Se a tela crescer com o menu aberto, fecha
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 901px)');
    const onChange = (e) => { if (e.matches) setOpen(false); };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) nav(`/artigos?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <header className="site-header">
        <Link to="/" className="logo"><i />MARCUS/EVERTON</Link>
        <nav id="menu" className={`nav ${open ? 'open' : ''}`} aria-label="Principal">
          <button className="burger close" onClick={() => setOpen(false)} aria-label="Fechar menu">✕</button>
          <NavLink to="/" end>Início</NavLink>
          <NavLink to="/artigos">Artigos</NavLink>
          <NavLink to="/sobre">Sobre</NavLink>
        </nav>
        <form className="search" onSubmit={submit} role="search">
          <label className="sr" htmlFor="q">Buscar artigos</label>
          <input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar artigos…" />
          <button aria-label="Buscar">⌕</button>
        </form>
        <button className="burger" onClick={() => setOpen(true)} aria-label="Abrir menu" aria-expanded={open} aria-controls="menu">☰</button>
      </header>

      <Outlet />

      <footer className="site-footer">
        <div className="cols">
          <div>
            <div className="display d-l footer-brand">MARCUS/EVERTON</div>
            <p style={{ maxWidth: '34ch' }}>Publicação editorial independente sobre tecnologia.</p>
          </div>
          <div><h4>Navegação</h4><Link to="/">Início</Link><Link to="/artigos">Artigos</Link><Link to="/sobre">Sobre</Link></div>
          <div><h4>Categorias</h4><Link to="/artigos?category=desenvolvimento-de-software">Software</Link><Link to="/artigos?category=banco-de-dados">Banco de Dados</Link><Link to="/artigos?category=inteligencia-artificial">IA</Link><Link to="/artigos?category=ciberseguranca">Cibersegurança</Link></div>
          <div><h4>Contato</h4><a href={author.github} target="_blank" rel="noopener noreferrer">GitHub</a><a href={author.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a></div>
        </div>
        <div className="base mono"><span>© {new Date().getFullYear()} {author.name}</span><a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0 }); }}>Voltar ao topo ↑</a></div>
      </footer>
    </>
  );
}