import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './components/PublicLayout.jsx';
import RequireAdmin from './components/RequireAdmin.jsx';
import AdminLayout from './components/AdminLayout.jsx';
import Home from './pages/Home.jsx';
import Articles from './pages/Articles.jsx';
import Article from './pages/Article.jsx';
import About from './pages/About.jsx';
import AdminLogin from './pages/admin/Login.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import ArticleList from './pages/admin/ArticleList.jsx';
import Editor from './pages/admin/Editor.jsx';

export default function App() {
  return (
    <Routes>
      {/* Site público: sem login */}
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="artigos" element={<Articles />} />
        <Route path="artigos/:slug" element={<Article />} />
        <Route path="sobre" element={<About />} />
      </Route>

      {/* Área administrativa: rota separada, sem link no site público */}
      <Route path="admin/login" element={<AdminLogin />} />
      <Route path="admin" element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
        <Route index element={<Dashboard />} />
        <Route path="artigos" element={<ArticleList />} />
        <Route path="artigos/novo" element={<Editor />} />
        <Route path="artigos/:id" element={<Editor />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
