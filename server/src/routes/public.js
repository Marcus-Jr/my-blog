import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

// Artigo visível ao público: publicado, ou agendado cuja data já passou.
const VISIBLE = `(a.status = 'published' or (a.status = 'scheduled' and a.publish_at <= now()))`;
const DATE = `coalesce(a.published_at, a.publish_at, a.created_at)`;

const CARD = `
  a.id, a.title, a.slug, a.subtitle, a.excerpt, a.cover_url, a.cover_alt, a.reading_minutes,
  ${DATE} as date,
  c.name as category, c.slug as category_slug,
  coalesce((select json_agg(t.name order by t.name) from article_tags at join tags t on t.id = at.tag_id
            where at.article_id = a.id), '[]') as tags`;

router.get('/categories', async (req, res, next) => {
  try {
    const { rows } = await query(`
      select c.id, c.name, c.slug, c.description, count(a.id)::int as total
      from categories c
      left join articles a on a.category_id = c.id and ${VISIBLE}
      group by c.id order by c.id`);
    res.json(rows);
  } catch (e) { next(e); }
});

router.get('/articles', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const sort = req.query.sort === 'oldest' ? 'asc' : 'desc';
    const params = [];
    const where = [VISIBLE];

    if (req.query.category) { params.push(String(req.query.category)); where.push(`c.slug = $${params.length}`); }
    if (req.query.q) { params.push(String(req.query.q).slice(0, 200)); where.push(`a.search @@ websearch_to_tsquery('portuguese', $${params.length})`); }
    if (req.query.tag) { params.push(String(req.query.tag)); where.push(`exists (select 1 from article_tags at join tags t on t.id = at.tag_id where at.article_id = a.id and t.slug = $${params.length})`); }

    const base = `from articles a left join categories c on c.id = a.category_id where ${where.join(' and ')}`;
    const total = (await query(`select count(*)::int as n ${base}`, params)).rows[0].n;
    params.push(limit, (page - 1) * limit);
    const { rows } = await query(
      `select ${CARD} ${base} order by ${DATE} ${sort} limit $${params.length - 1} offset $${params.length}`, params);
    res.json({ items: rows, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
});

router.get('/articles/:slug', async (req, res, next) => {
  try {
    const { rows } = await query(
      `select ${CARD}, a.content, u.name as author
       from articles a
       left join categories c on c.id = a.category_id
       left join admins u on u.id = a.author_id
       where a.slug = $1 and ${VISIBLE}`, [req.params.slug]);
    if (!rows[0]) return res.status(404).json({ error: 'Artigo não encontrado' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

router.get('/articles/:slug/related', async (req, res, next) => {
  try {
    const { rows } = await query(
      `select ${CARD} from articles a
       left join categories c on c.id = a.category_id
       where ${VISIBLE} and a.slug <> $1
       order by (a.category_id = (select category_id from articles where slug = $1)) desc nulls last, ${DATE} desc
       limit 3`, [req.params.slug]);
    res.json(rows);
  } catch (e) { next(e); }
});

export default router;
