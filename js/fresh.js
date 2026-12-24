// Is there a newer version of the game online? A page that stays open keeps running its old files,
// and old and new versions can not meet each other. So the game looks before it goes online, and gets the new files by itself.
import { VERSION, BUILD, SERVER } from './config.js';

const MARK = 'sundown-fresh', HERE = import.meta.url, mine = [VERSION, BUILD, SERVER].join('|');
const read = (t) => { const f = (k) => (new RegExp(`export const ${k} = '?([^';]*)`).exec(t) || [])[1] || ''; return f('VERSION') ? [f('VERSION'), f('BUILD'), f('SERVER')].join('|') : ''; };
let found = '', at = -1e9, asking = null;

// '' = you have the newest one, or there is no internet
export const known = () => found;
export function newer(ms = 3000) {
  if (found || performance.now() - at < 15000) return Promise.resolve(found); if (asking) return asking;
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), ms);
  asking = fetch(new URL('config.js', HERE), { cache: 'no-store', signal: stop.signal }).then((r) => (r.ok ? r.text() : '')).then((s) => { const now = read(s); if (now && now !== mine) found = now; return found; }).catch(() => '').finally(() => { clearTimeout(t); at = performance.now(); asking = null; });
  return asking;
}

// Gets every file of the game again, past the browser's memory, and starts over. go = what to do after that: { room: 'ABCD' } or { go: 'world' }
// Only once for each version: if the old files still come back, you just play with what you have
export async function refresh(go = {}) {
  try { if (!found || sessionStorage.getItem(MARK) === found) return false; sessionStorage.setItem(MARK, found); } catch { return false; }
  const seen = new Set(), get = async (u) => {
    if (seen.has(u)) return; seen.add(u); const r = await fetch(u, { cache: 'reload' }); if (!r.ok) throw new Error(u); if (!u.endsWith('.js')) return;
    const t = await r.text(); await Promise.all([...t.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+\.js)'/g)].map((m) => get(new URL(m[1], u).href)));
  };
  const page = new URL(location.href); page.search = page.hash = '';
  try { await Promise.race([Promise.all([page.href, new URL('boot.js', HERE).href, ...[...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href)].map(get)), new Promise((_, no) => { setTimeout(() => no(new Error('slow')), 15000); })]); } catch { try { sessionStorage.removeItem(MARK); } catch { /* fine */ } return false; }
  for (const k in go) if (go[k]) page.searchParams.set(k, go[k]); location.replace(page); return new Promise(() => { /* the page is on its way out */ });
}
