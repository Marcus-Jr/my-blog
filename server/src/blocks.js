import { z } from 'zod';

// URLs aceitas: http(s), mailto, caminhos relativos. Bloqueia javascript: e afins.
export function safeUrl(url) {
  if (typeof url !== 'string') return '';
  const u = url.trim();
  if (/^(https?:\/\/|mailto:|\/(?!\/))/i.test(u)) return u;
  return '';
}

const text = (max = 20000) => z.string().max(max);
const url = z.string().max(2000).refine((v) => v === '' || safeUrl(v) !== '', 'URL inválida');

export const blockSchema = z.discriminatedUnion('type', [
  z.object({ id: z.string().max(40), type: z.literal('paragraph'), text: text() }),
  z.object({ id: z.string().max(40), type: z.literal('heading'), level: z.union([z.literal(2), z.literal(3)]), text: text(300) }),
  z.object({ id: z.string().max(40), type: z.literal('quote'), text: text(2000), cite: text(200).optional() }),
  z.object({ id: z.string().max(40), type: z.literal('list'), ordered: z.boolean(), items: z.array(text(1000)).max(100) }),
  z.object({
    id: z.string().max(40), type: z.literal('image'), url,
    alt: text(300).optional(), caption: text(500).optional(),
    align: z.enum(['left', 'center', 'wide']).default('center'),
    width: z.enum(['small', 'medium', 'full']).default('full'),
  }),
  z.object({ id: z.string().max(40), type: z.literal('code'), language: text(30), code: text(50000) }),
  z.object({ id: z.string().max(40), type: z.literal('table'), rows: z.array(z.array(text(500)).max(12)).max(60) }),
]);

export const blocksSchema = z.array(blockSchema).max(400);

// Texto puro dos blocos (usado na busca e no tempo de leitura).
export function extractText(blocks) {
  const strip = (s) => s.replace(/\*\*|\*|\[([^\]]+)\]\([^)]*\)/g, '$1');
  const parts = [];
  for (const b of blocks) {
    if (b.type === 'paragraph' || b.type === 'heading') parts.push(strip(b.text));
    else if (b.type === 'quote') parts.push(strip(b.text));
    else if (b.type === 'list') parts.push(...b.items.map(strip));
    else if (b.type === 'image') parts.push(b.caption || '', b.alt || '');
    else if (b.type === 'table') parts.push(...b.rows.flat());
    else if (b.type === 'code') parts.push(b.code);
  }
  return parts.join('\n').trim();
}

export function readingMinutes(textContent) {
  const words = textContent.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function slugify(str) {
  return str
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'artigo';
}
