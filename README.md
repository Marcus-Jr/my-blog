# Blog Marcus Everton

Plataforma editorial com **Node.js + Express** (API), **React + Vite** (site e painel) e **PostgreSQL** (pronto para **Supabase**).
Paleta: verde-lima `#00DD00`, branco e preto.

## Como funciona o acesso

| Endereço | Quem acessa |
|---|---|
| `/`, `/artigos`, `/artigos/:slug`, `/sobre` | Qualquer pessoa, **sem login** |
| `/admin/login` | Rota separada de login (não há link para ela no site público) |
| `/admin`, `/admin/artigos`, `/admin/artigos/novo`, `/admin/artigos/:id` | Só administrador logado |

Não existe cadastro público. O administrador é criado por linha de comando (passo 4).

## Estrutura

```
api/index.js          entrada serverless do Vercel (usa o app Express)
server/src            API: auth, rotas públicas, admin, upload, validação
server/scripts        create-admin.js, migrate.js
database/schema.sql   tabelas, índices, busca, RLS e bucket do Supabase
database/seed.sql     as 7 categorias iniciais
client/src            site React (páginas, componentes, editor)
client/src/content/author.js   textos da página "Sobre" (edite aqui)
```

## Tabelas (PostgreSQL)

`admins`, `categories`, `tags`, `articles` (conteúdo em JSONB + busca `tsvector`), `article_tags`, `media`.
O conteúdo do artigo é uma lista de blocos (parágrafo, título, citação, lista, imagem, código, tabela), então dá para colocar imagens em qualquer posição.

## 1. Rodar localmente

```bash
npm install
npm --prefix client install
cp .env.example .env        # preencha o .env (veja abaixo)
npm run db:migrate          # cria tabelas e categorias
npm run create-admin        # cria o administrador (usa ADMIN_* do .env)
npm run dev                 # API em :3001 e site em http://localhost:5173
```

Painel: http://localhost:5173/admin/login

Sem Supabase configurado, em desenvolvimento as imagens são salvas na pasta `uploads/`.

## 2. Configurar o Supabase

1. Crie um projeto em supabase.com.
2. **Banco:** em *Project Settings → Database*, copie a *Connection string* (use o **Transaction pooler**, porta 6543, no Vercel) e coloque em `DATABASE_URL`.
3. Rode o esquema: `npm run db:migrate` (ou cole `database/schema.sql` e depois `seed.sql` no *SQL Editor*).
   O esquema já ativa RLS (só conteúdo publicado é legível pela chave pública) e cria o bucket público `media`.
4. **Imagens:** em *Project Settings → API*, copie a URL e a **service_role key** para `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`.
   A service role key fica **só no servidor**, nunca no frontend.
5. Rode `npm run create-admin` e depois **apague `ADMIN_PASSWORD` do `.env`**.

O plano gratuito do Supabase não faz backup automático: exporte o banco de vez em quando.

## 3. Deploy no Vercel

1. Suba o projeto no GitHub e importe no Vercel (o `vercel.json` já está pronto).
2. Em *Settings → Environment Variables* cadastre: `NODE_ENV=production`, `CLIENT_ORIGIN` (ex.: `https://seu-site.vercel.app`), `JWT_SECRET`, `DATABASE_URL`, `DATABASE_SSL=true`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET=media`.
3. Faça o deploy. Site e API ficam no mesmo domínio, então o cookie de login funciona sem configuração extra.

O plano Hobby do Vercel é para uso pessoal e não comercial.

## Segurança do login de administrador

- Senha com **bcrypt (custo 12)**; o criador de admin exige 12+ caracteres com maiúscula, minúscula e número.
- Sessão em **cookie httpOnly + SameSite=Strict + Secure** (o JavaScript do navegador não lê o token), expira em 8 h.
- **Limite de tentativas** por IP (10 a cada 15 min) e **bloqueio da conta por 15 min** após 5 erros.
- Mensagem de erro genérica e tempo de resposta igualado (não revela se o e-mail existe).
- **Proteção contra CSRF:** toda escrita exige o cabeçalho `X-Requested-With` e a origem do site.
- Todas as rotas `/api/admin/*` exigem sessão válida; o frontend também protege `/admin/*`.
- Entrada validada com **zod**; conteúdo renderizado pelo React (sem HTML cru), links só `http(s)`/`mailto`.
- Upload: só JPG/PNG/WEBP/GIF, verificados pelos bytes do arquivo, até 8 MB; SVG é bloqueado.
- `helmet` (CSP e cabeçalhos de segurança); erros internos nunca vazam detalhes.
- A página de login tem `noindex` para não aparecer em buscadores.

## Uso do editor

Em `/admin/artigos/novo`: escreva o título, adicione blocos pela barra (parágrafo, título, lista, citação, **imagem**, código, tabela) e mova ou exclua cada bloco passando o mouse. Negrito, itálico e link funcionam no texto selecionado. Rascunhos são salvos automaticamente a cada 20 s. Use **Visualizar** (desktop, tablet, mobile), depois **Publicar** ou **Agendar**.

## O que ainda é seu para preencher

- Textos, foto e links em `client/src/content/author.js`.
- Foto: coloque o arquivo em `client/public/` e informe o caminho em `photo`.
