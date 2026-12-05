import { useState } from 'react';

// URLs permitidas: http(s), mailto e caminhos relativos.
export const safeUrl = (u) => (/^(https?:\/\/|mailto:|\/(?!\/))/i.test((u || '').trim()) ? u.trim() : '');

// Formatação inline segura (sem dangerouslySetInnerHTML): **negrito**, *itálico*, [texto](url)
export function Inline({ text = '' }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((p, i) => {
    let m;
    if ((m = p.match(/^\*\*([^*]+)\*\*$/))) return <strong key={i}>{m[1]}</strong>;
    if ((m = p.match(/^\*([^*]+)\*$/))) return <em key={i}>{m[1]}</em>;
    if ((m = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/))) {
      const href = safeUrl(m[2]);
      return href ? <a key={i} href={href} target="_blank" rel="noopener noreferrer">{m[1]}</a> : m[1];
    }
    return p;
  });
}

const TOKEN = /(\/\/.*|#.*|--.*)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(const|let|var|function|return|if|else|for|while|await|async|import|from|export|default|class|new|try|catch|throw|def|in|of|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE|JOIN|ON|true|false|null|None)\b/g;

function Highlight({ code }) {
  const out = []; let last = 0, m, k = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index));
    out.push(<span key={k++} className={m[1] ? 'cm' : m[2] ? 'str' : 'kw'}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  out.push(code.slice(last));
  return out;
}

function CodeBlock({ block }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(block.code); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignora */ } };
  return (
    <div className="code">
      <header><span>{block.language || 'código'}</span><button onClick={copy}>{copied ? 'Copiado ✓' : 'Copiar ⧉'}</button></header>
      <pre><code><Highlight code={block.code} /></code></pre>
    </div>
  );
}

export default function BlockRenderer({ blocks = [] }) {
  return (
    <div className="prose">
      {blocks.map((b) => {
        switch (b.type) {
          case 'paragraph': return b.text ? b.text.split(/\n{2,}/).map((t, i) => <p key={b.id + i}><Inline text={t} /></p>) : null;
          case 'heading': return b.level === 3 ? <h3 key={b.id}>{b.text}</h3> : <h2 key={b.id}>{b.text}</h2>;
          case 'quote': return <blockquote key={b.id}><Inline text={b.text} />{b.cite && <cite>{b.cite}</cite>}</blockquote>;
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul';
            return <Tag key={b.id}>{b.items.filter(Boolean).map((it, i) => <li key={i}><span><Inline text={it} /></span></li>)}</Tag>;
          }
          case 'image': return b.url ? (
            <figure key={b.id} className={`${b.align || 'center'} w-${b.width === 'full' ? 'full' : b.width || 'full'}`}>
              <img src={b.url} alt={b.alt || ''} loading="lazy" />
              {b.caption && <figcaption>{b.caption}</figcaption>}
            </figure>
          ) : null;
          case 'code': return <CodeBlock key={b.id} block={b} />;
          case 'table': return b.rows?.length ? (
            <div className="table-wrap" key={b.id}>
              <table>
                <thead><tr>{b.rows[0].map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
                <tbody>{b.rows.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          ) : null;
          default: return null;
        }
      })}
      <div style={{ clear: 'both' }} />
    </div>
  );
}
