// Cliente HTTP. O cookie de sessão é httpOnly: o JavaScript nunca vê o token.
async function request(method, url, body, isForm = false) {
  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers: {
      'X-Requested-With': 'blog-client',
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Algo deu errado. Tente novamente.');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (u) => request('GET', u),
  post: (u, b) => request('POST', u, b ?? {}),
  put: (u, b) => request('PUT', u, b),
  del: (u) => request('DELETE', u),
  upload: (file) => {
    const f = new FormData();
    f.append('file', file);
    return request('POST', '/api/admin/upload', f, true);
  },
};

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '') : '';
