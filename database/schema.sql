-- =====================================================================
-- Blog Marcus Everton · Esquema PostgreSQL (compatível com Supabase)
-- Execute no SQL Editor do Supabase ou com:  npm run db:migrate
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Tipos ----------
do $$ begin
  create type article_status as enum ('draft', 'scheduled', 'published');
exception when duplicate_object then null; end $$;

-- ---------- Função utilitária: atualizar updated_at ----------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end $$ language plpgsql;

-- ---------- Administradores (login restrito) ----------
-- Não existe cadastro público: o admin é criado com `npm run create-admin`.
create table if not exists admins (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  email           text not null unique,
  password_hash   text not null,
  failed_attempts integer not null default 0,
  locked_until    timestamptz,
  last_login_at   timestamptz,
  created_at      timestamptz not null default now()
);

-- ---------- Categorias ----------
create table if not exists categories (
  id          serial primary key,
  name        text not null unique,
  slug        text not null unique,
  description text,
  created_at  timestamptz not null default now()
);

-- ---------- Tags ----------
create table if not exists tags (
  id   serial primary key,
  name text not null unique,
  slug text not null unique
);

-- ---------- Artigos ----------
-- `content` guarda os blocos do editor (parágrafos, imagens, código, tabelas...)
-- em JSONB. `content_text` é o texto puro, usado na busca.
create table if not exists articles (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  slug             text not null unique,
  subtitle         text,
  excerpt          text,
  cover_url        text,
  cover_alt        text,
  content          jsonb not null default '[]'::jsonb,
  content_text     text not null default '',
  reading_minutes  integer not null default 1 check (reading_minutes > 0),
  status           article_status not null default 'draft',
  category_id      integer references categories(id) on delete set null,
  author_id        uuid references admins(id) on delete set null,
  publish_at       timestamptz,          -- agendamento
  published_at     timestamptz,          -- publicação efetiva
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  search           tsvector generated always as (
    to_tsvector('portuguese'::regconfig,
      coalesce(title, '') || ' ' || coalesce(subtitle, '') || ' ' ||
      coalesce(excerpt, '') || ' ' || coalesce(content_text, ''))
  ) stored,
  constraint scheduled_needs_date check (status <> 'scheduled' or publish_at is not null)
);

create index if not exists articles_search_idx   on articles using gin (search);
create index if not exists articles_status_idx   on articles (status, published_at desc);
create index if not exists articles_category_idx on articles (category_id);

drop trigger if exists articles_updated_at on articles;
create trigger articles_updated_at before update on articles
  for each row execute function set_updated_at();

-- ---------- Artigos x Tags ----------
create table if not exists article_tags (
  article_id uuid    not null references articles(id) on delete cascade,
  tag_id     integer not null references tags(id)     on delete cascade,
  primary key (article_id, tag_id)
);
create index if not exists article_tags_tag_idx on article_tags (tag_id);

-- ---------- Mídia (imagens enviadas pelo editor) ----------
create table if not exists media (
  id          uuid primary key default gen_random_uuid(),
  url         text not null,
  path        text not null,
  alt         text,
  mime_type   text not null,
  size_bytes  integer not null,
  uploaded_by uuid references admins(id) on delete set null,
  created_at  timestamptz not null default now()
);

-- =====================================================================
-- Segurança em nível de linha (RLS) — pronto para o Supabase
-- O servidor Node conecta com o papel dono do banco / service role, que
-- ignora RLS. As políticas abaixo valem para quem usar a chave pública
-- (anon) do Supabase: só enxerga conteúdo já publicado. Escrita: ninguém.
-- =====================================================================
alter table admins       enable row level security;   -- sem políticas = acesso negado
alter table media        enable row level security;   -- sem políticas = acesso negado
alter table categories   enable row level security;
alter table tags         enable row level security;
alter table articles     enable row level security;
alter table article_tags enable row level security;

drop policy if exists "categorias públicas" on categories;
create policy "categorias públicas" on categories for select using (true);

drop policy if exists "tags públicas" on tags;
create policy "tags públicas" on tags for select using (true);

drop policy if exists "artigos publicados" on articles;
create policy "artigos publicados" on articles for select using (
  status = 'published' or (status = 'scheduled' and publish_at <= now())
);

drop policy if exists "tags de artigos publicados" on article_tags;
create policy "tags de artigos publicados" on article_tags for select using (
  exists (
    select 1 from articles a
    where a.id = article_id
      and (a.status = 'published' or (a.status = 'scheduled' and a.publish_at <= now()))
  )
);

-- ---------- Supabase Storage: bucket público para as imagens ----------
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public)
    values ('media', 'media', true)
    on conflict (id) do nothing;
  end if;
end $$;
