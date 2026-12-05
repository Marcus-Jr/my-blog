import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';
import { query } from '../db.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });

// Confere o conteúdo real do arquivo (não confia só na extensão ou no Content-Type).
function detect(buf) {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', ext: 'png' };
  if (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return { mime: 'image/webp', ext: 'webp' };
  if (buf.subarray(0, 4).toString() === 'GIF8') return { mime: 'image/gif', ext: 'gif' };
  return null; // SVG e outros formatos ficam de fora de propósito (risco de scripts embutidos)
}

const supabase = config.supabaseUrl && config.supabaseServiceKey
  ? createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false } })
  : null;

router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Envie um arquivo de imagem' });
    const kind = detect(req.file.buffer);
    if (!kind) return res.status(400).json({ error: 'Formato não suportado. Use JPG, PNG, WEBP ou GIF.' });

    const now = new Date();
    const key = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${crypto.randomUUID()}.${kind.ext}`;
    let url;

    if (supabase) {
      const { error } = await supabase.storage.from(config.supabaseBucket).upload(key, req.file.buffer, {
        contentType: kind.mime, cacheControl: '31536000', upsert: false,
      });
      if (error) throw error;
      url = supabase.storage.from(config.supabaseBucket).getPublicUrl(key).data.publicUrl;
    } else if (!config.isProd) {
      // Desenvolvimento sem Supabase: salva em ./uploads e serve em /uploads
      const file = path.resolve('uploads', key);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, req.file.buffer);
      url = `/uploads/${key}`;
    } else {
      return res.status(500).json({ error: 'Armazenamento não configurado (Supabase Storage).' });
    }

    await query('insert into media (url, path, mime_type, size_bytes, uploaded_by) values ($1,$2,$3,$4,$5)',
      [url, key, kind.mime, req.file.size, req.admin.sub]);
    res.status(201).json({ url });
  } catch (e) { next(e); }
});

export default router;
