// Little helpers for building the menus.
export function h(tag, p, ...kids) {
  const e = document.createElement(tag);
  if (typeof p === 'string') e.className = p;
  else if (p) {
    for (const k in p) {
      const v = p[k];
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
  }
  add(e, kids);
  return e;
}
// Text always goes in as plain text, so a friend's name can never turn into code.
export function add(e, ...kids) { for (const c of kids.flat(9)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c))); return e; }
export const put = (e, v) => { v = String(v); if (e._t !== v) { e._t = v; e.textContent = v; } };
export const sty = (e, k, v) => { const c = e._s || (e._s = {}); if (c[k] !== v) { c[k] = v; e.style.setProperty(k, v); } };
export const cls = (e, k, on) => { on = !!on; const c = e._c || (e._c = {}); if (c[k] !== on) { c[k] = on; e.classList.toggle(k, on); } };

const G = {
  gear: 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6Zm9 5.5v-3.4l-2.6-.5a6.7 6.7 0 0 0-.7-1.7l1.5-2.2-2.4-2.4-2.2 1.5a6.7 6.7 0 0 0-1.7-.7L12.4 1.7H9.6l-.5 2.6a6.7 6.7 0 0 0-1.7.7L5.2 3.5 2.8 5.9l1.5 2.2c-.3.5-.5 1.1-.7 1.7L1 10.3v3.4l2.6.5c.2.6.4 1.2.7 1.7l-1.5 2.2 2.4 2.4L7.4 19c.5.3 1.1.5 1.7.7l.5 2.6h2.8l.5-2.6c.6-.2 1.2-.4 1.7-.7l2.2 1.5 2.4-2.4-1.5-2.2c.3-.5.5-1.1.7-1.7Z',
  back: 'M14.5 4.5 7 12l7.5 7.5', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5l4.5 4.5L19 7.5', pause: 'M8 5v14M16 5v14',
  copy: 'M9 9h10v11H9zM5 15V4h10', chat: 'M4 5h16v11H11l-5 4v-4H4z', people: 'M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 11a3 3 0 1 0-1-5.800M17 14c3 .300 5 2.200 5 6',
  ask: 'M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .500-1.500 1-1.500 2.300M12 18.500v.200', next: 'M9.500 4.500 17 12l-7.500 7.500', up: 'M12 19V6M6 11l6-6 6 6', down: 'M12 5v13M6 13l6 6 6-6', dice: 'M5 5h14v14H5zM9 9v.100M15 15v.100M12 12v.100',
};
const FILL = new Set(['gear']);
export function glyph(k) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'gl'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', G[k] || G.ask); p.setAttribute('fill', FILL.has(k) ? 'currentColor' : 'none'); p.setAttribute('fill-rule', 'evenodd');
  if (!FILL.has(k)) { p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2.6'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); }
  s.append(p); return s;
}
