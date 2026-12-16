import fs from 'node:fs';
import path from 'node:path';

const DATA_PATH = 'data/db.json';
const REPO = process.env.GITHUB_REPO || 'zeyadhamdyf/zeyad-hamdy-site';
const BRANCH = process.env.GITHUB_BRANCH || 'main';

const EMPTY = { testimonials: [], students: [], exams: [], attempts: [] };

function ghHeaders(token) {
  return {
    authorization: 'Bearer ' + token,
    accept: 'application/vnd.github+json',
    'content-type': 'application/json',
    'user-agent': 'zeyad-site-store',
  };
}

function clone(x) {
  return JSON.parse(JSON.stringify(x));
}

// Local dev: a JSON file on disk. Production: the same JSON file committed to
// the site repo, so everything stays free and there is no server disk to lose.
// When a real database is connected, only this file changes.
export async function readDb() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    try {
      const raw = fs.readFileSync(path.join(process.cwd(), DATA_PATH), 'utf8');
      return { ...clone(EMPTY), ...JSON.parse(raw) };
    } catch {
      return clone(EMPTY);
    }
  }
  const res = await fetch('https://api.github.com/repos/' + REPO + '/contents/' + DATA_PATH + '?ref=' + BRANCH, {
    headers: ghHeaders(token),
    cache: 'no-store',
  });
  if (!res.ok) return clone(EMPTY);
  const j = await res.json().catch(() => null);
  if (!j || !j.content) return clone(EMPTY);
  try {
    const txt = Buffer.from(j.content, 'base64').toString('utf8');
    return { ...clone(EMPTY), ...JSON.parse(txt) };
  } catch {
    return clone(EMPTY);
  }
}

export async function writeDb(db, message) {
  const src = JSON.stringify(db, null, 2) + '\n';
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    const p = path.join(process.cwd(), DATA_PATH);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, src, 'utf8');
    return { ok: true };
  }
  const api = 'https://api.github.com/repos/' + REPO + '/contents/' + DATA_PATH;
  const body = { message: message || 'تحديث بيانات الموقع', content: Buffer.from(src, 'utf8').toString('base64'), branch: BRANCH };
  const cur = await fetch(api + '?ref=' + BRANCH, { headers: ghHeaders(token), cache: 'no-store' });
  if (cur.ok) {
    const info = await cur.json().catch(() => null);
    if (info && info.sha) body.sha = info.sha;
  }
  const put = await fetch(api, { method: 'PUT', headers: ghHeaders(token), body: JSON.stringify(body) });
  if (!put.ok) {
    const t = await put.text().catch(() => '');
    return { error: 'GitHub رفض حفظ البيانات (' + put.status + '): ' + String(t).slice(0, 120) };
  }
  return { ok: true };
}

export async function mutate(fn, message) {
  const db = await readDb();
  const out = await fn(db);
  const saved = await writeDb(db, message);
  return { db, out, saved };
}

// Real numbers only: what actually exists. There is no server disk on Vercel,
// so "space" means the site repo and the data file, or the database once one
// is connected. Nothing here is invented.
export async function storageStats() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    let uploads = 0;
    let files = 0;
    const dir = path.join(process.cwd(), 'public', 'uploads');
    try {
      for (const f of fs.readdirSync(dir)) {
        try {
          uploads += fs.statSync(path.join(dir, f)).size;
          files += 1;
        } catch {}
      }
    } catch {}
    let data = 0;
    try {
      data = fs.statSync(path.join(process.cwd(), DATA_PATH)).size;
    } catch {}
    return { driver: 'local', repoBytes: uploads + data, uploadsBytes: uploads, uploadsCount: files, dataBytes: data };
  }
  let repoBytes = null;
  let uploadsBytes = 0;
  let uploadsCount = 0;
  try {
    const r = await fetch('https://api.github.com/repos/' + REPO + '/git/trees/' + BRANCH + '?recursive=1', {
      headers: ghHeaders(token),
      cache: 'no-store',
    });
    if (r.ok) {
      const j = await r.json();
      if (Array.isArray(j.tree)) repoBytes = j.tree.reduce((n, f) => n + (Number(f.size) || 0), 0);
    }
  } catch {}
  if (!repoBytes) {
    try {
      const r = await fetch('https://api.github.com/repos/' + REPO, { headers: ghHeaders(token), cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        if (typeof j.size === 'number' && j.size > 0) repoBytes = j.size * 1024;
      }
    } catch {}
  }
  try {
    const r = await fetch('https://api.github.com/repos/' + REPO + '/contents/public/uploads?ref=' + BRANCH, {
      headers: ghHeaders(token),
      cache: 'no-store',
    });
    if (r.ok) {
      const list = await r.json();
      if (Array.isArray(list)) {
        uploadsCount = list.length;
        uploadsBytes = list.reduce((n, f) => n + (Number(f.size) || 0), 0);
      }
    }
  } catch {}
  let dataBytes = 0;
  try {
    const r = await fetch('https://api.github.com/repos/' + REPO + '/contents/' + DATA_PATH + '?ref=' + BRANCH, {
      headers: ghHeaders(token),
      cache: 'no-store',
    });
    if (r.ok) {
      const j = await r.json();
      if (j && j.size) dataBytes = Number(j.size);
    }
  } catch {}
  return { driver: 'github', repoBytes, uploadsBytes, uploadsCount, dataBytes };
}
