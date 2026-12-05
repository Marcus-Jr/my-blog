# Blog Pessoal

Uma plataforma de publicação de artigos voltada à tecnologia, programação, desenvolvimento de software e inovação. O projeto foi desenvolvido com uma arquitetura separando frontend e backend, utilizando React, Node.js, Express e PostgreSQL.

**Acesse:** [marcusjr-blog.vercel.app](https://marcusjr-blog.vercel.app/)

## Sobre o projeto

O objetivo do projeto é construir um espaço para compartilhar conhecimentos, experiências e conteúdos relacionados à tecnologia, além de aplicar conceitos de desenvolvimento web, integração com banco de dados, autenticação e arquitetura de aplicações.

A plataforma conta com uma área pública para leitura dos artigos e um painel administrativo para gerenciamento dos conteúdos.

## Funcionalidades

### Área pública
- Visualização de artigos publicados.
- Navegação entre categorias.
- Exibição de informações sobre os artigos.
- Acesso aos conteúdos completos.
- Interface responsiva.

### Painel administrativo
- Autenticação de administrador.
- Gerenciamento de artigos.
- Criação, edição e publicação de conteúdos.
- Organização de artigos por categorias.
- Upload de imagens.
- Gerenciamento de conteúdo por meio de uma interface administrativa.

## Tecnologias utilizadas

### Frontend
- **React** — construção da interface.
- **Vite** — ferramenta de desenvolvimento e build.
- **React Router** — gerenciamento de rotas.
- **JavaScript** — lógica e interatividade.

### Backend
- **Node.js** — ambiente de execução.
- **Express** — estruturação da API REST.
- **PostgreSQL** — banco de dados relacional.
- **JWT** — autenticação baseada em tokens.
- **bcryptjs** — proteção de senhas.
- **Multer** — processamento de uploads.
- **Zod** — validação de dados.

### Infraestrutura
- **Supabase** — banco de dados PostgreSQL e armazenamento de arquivos.
- **Vercel** — hospedagem e deploy da aplicação.
- **Git e GitHub** — versionamento e gerenciamento do código.

## Arquitetura do projeto

A aplicação possui frontend e backend organizados separadamente.

```text
blog/
├── api/
│   └── index.js
│
├── client/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── scripts/
│   │   └── create-admin.js
│   └── src/
│       ├── routes/
│       ├── config.js
│       └── index.js
│
├── database/
│   ├── schema.sql
│   └── seed.sql
│
├── .env.example
├── .gitignore
├── package.json
└── vercel.json
```

## Executando localmente

### Pré-requisitos

Antes de começar, você precisará ter instalado:

- Node.js 18 ou superior.
- npm.
- Git.
- Uma conta no Supabase.

### 1. Clone o repositório

```bash
git clone https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
```

Entre na pasta:

```bash
cd SEU_REPOSITORIO
```

### 2. Instale as dependências

Instale as dependências do backend e da raiz:

```bash
npm install
```

Instale as dependências do frontend:

```bash
npm --prefix client install
```

### 3. Configure as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```bash
cp .env.example .env
```

Preencha as variáveis de acordo com as configurações do seu ambiente.

```env
NODE_ENV=development

PORT=3000

CLIENT_ORIGIN=http://localhost:5173

JWT_SECRET=sua_chave_secreta_com_pelo_menos_32_caracteres

DATABASE_URL=sua_connection_string_postgresql

DATABASE_SSL=true

SUPABASE_URL=https://seu-projeto.supabase.co

SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key

SUPABASE_BUCKET=media

ADMIN_NAME=Administrador

ADMIN_EMAIL=admin@exemplo.com

ADMIN_PASSWORD=sua_senha_segura
```

**Importante:** os valores acima são exemplos. Utilize as credenciais do seu próprio projeto Supabase. Nunca compartilhe ou envie o arquivo `.env` para o GitHub.

A chave `SUPABASE_SERVICE_ROLE_KEY` deve permanecer exclusivamente no backend.

### 4. Configure o banco de dados

No painel do Supabase, configure o banco PostgreSQL e execute os scripts SQL disponíveis na pasta `database`, caso ainda não tenham sido aplicados.

Em seguida, execute as migrações:

```bash
npm run db:migrate
```

### 5. Crie o administrador

Para criar o usuário administrador, execute:

```bash
npm run create-admin
```

O script utiliza as informações administrativas configuradas no arquivo `.env`.

### 6. Inicie a aplicação

Execute:

```bash
npm run dev
```

Esse comando inicia simultaneamente o servidor backend e o ambiente de desenvolvimento do frontend.

O frontend estará disponível no endereço:

```text
http://localhost:5173
```

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Inicia frontend e backend simultaneamente. |
| `npm run dev:server` | Inicia o backend em modo de desenvolvimento. |
| `npm run dev:client` | Inicia o frontend com Vite. |
| `npm run build` | Instala as dependências do frontend e gera a versão de produção. |
| `npm start` | Inicia o servidor backend. |
| `npm run db:migrate` | Executa as migrações do banco de dados. |
| `npm run create-admin` | Cria o usuário administrador. |

## Banco de dados e armazenamento

O projeto utiliza o Supabase como infraestrutura de dados.

- PostgreSQL para persistência das informações.
- Supabase Storage para armazenamento de imagens.
- Variáveis de ambiente para gerenciamento das credenciais de conexão.

## Deploy

A aplicação está preparada para publicação na Vercel.

O arquivo `vercel.json
