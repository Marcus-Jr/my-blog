import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db.js';
import { blocksSchema, extractText, readingMinutes, slugify } from '../blocks.js';
import { safeUrl } from '../blocks.js';

const router = Router();

const articleSchema = z.object({
  title: z.string().trim().min(1, 'Informe o título').max(200),
  subtitle: z.string().max(400).nullish(),
  excerpt: z.string().max(600).nullish(),
  coverUrl: z.string().max(2000).nullish().refine((v) => !v || safeUrl(v), 'URL da capa inválida'),
  coverAlt: z.string().max(300).nullish(),
  categoryId: z.number().int().positive().nullish(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  status: z.enum(['draft', 'scheduled', 'published']),
  publishAt: z.string().datetime({ offset: true }).nullish(),
  content: blocksSchema.default([]),
});

const ROW = `a.id, a.title, a.slug, a.subtitle, a.excerpt, a.cover_url, a.cover_alt, a.status, a.reading_minutes,
  a.category_id, c.name as category, a.publish_at, a.published_at, a.created_at, a.updated_at,
  coalesce((select json_agg(t.name order by t.name) from article_tags at join tags t on t.id = at.tag_id
            where at.article_id = a.id), '[]') as tags`;

router.get('/stats', async (req, res, next) => {
  try {
    const counts = await query(`select status, count(*)::int as n from articles group by status`);
    const by = Object.fromEntries(counts.rows.map((r) => [r.status, r.n]));
    const recent = await query(`select ${ROW} from articles a left join categories c on c.id = a.category_id order by a.updated_at desc limit 6`);
    const perMonth = await query(`
      select to_char(date_trunc('month', coalesce(published_at, created_at)), 'YYYY-MM') as month, count(*)::int as n
      from articles where status = 'published' and coalesce(published_at, created_at) > now() - interval '6 months'
      group by 1 order by 1`);
    res.json({
      published: by.published || 0, drafts: by.draft || 0, scheduled: by.scheduled || 0,
      recent: recent.rows, perMonth: perMonth.rows,
    });
  } catch (e) { next(e); }
});

router.get('/articles', async (req, res, next) => {
  try {
    const params = [];
    let where = '';
    if (['draft', 'scheduled', 'published'].includes(req.query.status)) { params.push(req.query.status); where = 'where a.status = $1'; }
    const { rows } = await query(
      `select ${ROW} from articles a left join categories c on c.id = a.category_id ${where} order by a.updated_at desc limit 200`, params);
    res.json(rows);
  } catch (e) { next(e); }
});

router.get('/articles/:id', async (req, res, next) => {
  try {
    const { rows } = await query(`select ${ROW}, a.content from articles a left join categories c on c.id = a.category_id where a.id = $1`, [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Artigo não encontrado' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

async function uniqueSlug(client, title, ignoreId) {
  const base = slugify(title);
  let slug = base, i = 2;
  for (;;) {
    const { rows } = await client.query('select id from articles where slug = $1 and ($2::uuid is null or id <> $2)', [slug, ignoreId || null]);
    if (!rows[0]) return slug;
    slug = `${base}-${i++}`;
  }
}

async function saveTags(client, articleId, tags) {
  await client.query('delete from article_tags where article_id = $1', [articleId]);
  for (const name of [...new Set(tags)]) {
    const { rows } = await client.query(
      `insert into tags (name, slug) values ($1, $2)
       on conflict (slug) do update set name = excluded.name returning id`, [name, slugify(name)]);
    await client.query('insert into article_tags (article_id, tag_id) values ($1, $2) on conflict do nothing', [articleId, rows[0].id]);
  }
}

async function persist(req, res, next, id) {
  const parsed = articleSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos', issues: parsed.error.issues });
  const d = parsed.data;
  if (d.status === 'scheduled' && !d.publishAt) return res.status(400).json({ error: 'Escolha a data de publicação' });
  if (d.status === 'scheduled' && new Date(d.publishAt) <= new Date()) return res.status(400).json({ error: 'A data de agendamento precisa estar no futuro' });

  const text = extractText(d.content);
  const minutes = readingMinutes(text);
  const client = await pool.connect();
  try {
    await client.query('begin');
    const slug = await uniqueSlug(client, d.title, id);
    const values = [d.title, slug, d.subtitle || null, d.excerpt || null, d.coverUrl || null, d.coverAlt || null,
      JSON.stringify(d.content), text, minutes, d.status, d.categoryId || null,
      d.status === 'scheduled' ? d.publishAt : null];
    let row;
    if (id) {
      // Mantém o slug existente se o título não mudou (URLs não quebram).
      const cur = (await client.query('select slug, title, published_at from articles where id = $1', [id])).rows[0];
      if (!cur) { await client.query('rollback'); return res.status(404).json({ error: 'Artigo não encontrado' }); }
      if (cur.title === d.title) values[1] = cur.slug;
      row = (await client.query(
        `update articles set title=$1, slug=$2, subtitle=$3, excerpt=$4, cover_url=$5, cover_alt=$6, content=$7::jsonb,
           content_text=$8, reading_minutes=$9, status=$10::article_status, category_id=$11, publish_at=$12,
           published_at = case when $10::article_status = 'published' then coalesce(published_at, now())
                               when $10::article_status = 'draft' then null else published_at end
         where id = $13 returning id`, [...values, id])).rows[0];
    } else {
      row = (await client.query(
        `insert into articles (title, slug, subtitle, excerpt, cover_url, cover_alt, content, content_text, reading_minutes,
           status, category_id, publish_at, author_id, published_at)
         values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10::article_status,$11,$12,$13,
           case when $10::article_status = 'published' then now() end) returning id`,
        [...values, req.admin.sub])).rows[0];
    }
    await saveTags(client, row.id, d.tags);
    await client.query('commit');
    const out = await query(`select ${ROW}, a.content from articles a left join categories c on c.id = a.category_id where a.id = $1`, [row.id]);
    res.status(id ? 200 : 201).json(out.rows[0]);
  } catch (e) {
    await client.query('rollback').catch(() => {});
    next(e);
  } finally { client.release(); }
}

router.post('/articles', (req, res, next) => persist(req, res, next, null));
router.put('/articles/:id', (req, res, next) => {
  if (!z.string().uuid().safeParse(req.params.id).success) return res.status(400).json({ error: 'ID inválido' });
  persist(req, res, next, req.params.id);
});

router.delete('/articles/:id', async (req, res, next) => {
  try {
    if (!z.string().uuid().safeParse(req.params.id).success) return res.status(400).json({ error: 'ID inválido' });
    await query('delete from articles where id = $1', [req.params.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.get('/categories', async (req, res, next) => {
  try { res.json((await query('select id, name, slug from categories order by id')).rows); } catch (e) { next(e); }
});

router.get('/tags', async (req, res, next) => {
  try { res.json((await query('select id, name, slug from tags order by name')).rows); } catch (e) { next(e); }
});

export default router;
