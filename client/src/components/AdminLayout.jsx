import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

export default function AdminLayout() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const logout = async () => { await api.post('/api/auth/logout').catch(() => {}); nav('/admin/login', { replace: true }); };

  // "Artigos" fica ativo na lista e ao editar um artigo; "Novo artigo" só na tela de criação.
  const isNew = pathname === '/admin/artigos/novo';
  const isArticles = pathname.startsWith('/admin/artigos') && !isNew;

  return (
    <div className="admin">
      <aside className="on-dark" aria-label="Menu do painel">
        <Link to="/admin" className="logo"><i />ADMIN</Link>

        <nav className="side-nav">
          <NavLink className="item" to="/admin" end>
            <b>Dashboard</b><small>Visão geral</small>
          </NavLink>
          <Link className={`item ${isArticles ? 'active' : ''}`} to="/admin/artigos" aria-current={isArticles ? 'page' : undefined}>
            <b>Artigos</b><small>Lista, filtros e exclusão</small>
          </Link>
          <Link className={`item ${isNew ? 'active' : ''}`} to="/admin/artigos/novo" aria-current={isNew ? 'page' : undefined}>
            <b>Novo artigo</b><small>Escrever e publicar</small>
          </Link>
        </nav>

        <div className="me">
          <a className="item" href="/" target="_blank" rel="noopener noreferrer"><b>Ver o site ↗</b><small>Abre em nova aba</small></a>
          <button className="btn sm" onClick={logout}>Sair da conta</button>
        </div>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}