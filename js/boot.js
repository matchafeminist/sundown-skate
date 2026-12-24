// Loads the two outside libraries (3D graphics and friend connections), then the game.
import { SERVER } from './config.js';
import { newer, refresh } from './fresh.js';

const CDN = [
  { three: 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', peer: 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js' },
  { three: 'https://unpkg.com/three@0.170.0/build/three.module.min.js', peer: 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js' },
];
// Fingerprints of these two files. If somebody ever changes them on those servers, the browser refuses to run them.
// New versions need new fingerprints, and the list of allowed things at the top of index.html has to match
const THREE_IS = 'sha384-IDC7sAMAIMB/TZ6dgKKPPAKZ2bXXXP8+FBMBC8cU319eBhKITx+PaalhfDkDNH28', PEER_IS = 'sha384-nlUQ8ZqCbvStErob+biJNzSgltf6urV3VGqhfIfzhmg9RXmpeRm76ELw0pYnKlTR';
const box = document.getElementById('load'), say = (t) => { const p = box && box.querySelector('p'); if (p) p.textContent = t; };
const fail = (t) => { say(t); if (box) box.classList.add('bad'); };
const ok = async (u) => { try { const r = await fetch(u, { method: 'HEAD', mode: 'cors' }); return r.ok; } catch { return false; } };
const script = (u) => new Promise((y) => { const s = document.createElement('script'); s.src = u; s.integrity = PEER_IS; s.crossOrigin = 'anonymous'; s.onload = () => y(true); s.onerror = () => y(false); document.head.append(s); });

// How often does this browser draw when nothing heavy is going on? Many go down to 30 times a second to save battery.
const beat = new Promise((y) => {
  const f = []; let l = 0; setTimeout(() => y(0), 900);
  const k = (n) => { if (l) f.push(n - l); l = n; if (f.length < 9) requestAnimationFrame(k); else y(f.sort((a, b) => a - b)[2]); };
  requestAnimationFrame(k);
});

// The browser may still have an old copy of the game: then get the new one before anything starts
const old = newer(2500);

(async () => {
  if (location.protocol === 'file:') return fail('Open this page from a website (or a local server), not by double clicking the file.');
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return fail('This browser has 3D graphics turned off. Try Chrome, Edge, Firefox or Safari.');
  const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  let set = CDN[0]; if (!(await ok(CDN[0].three))) { set = CDN[1]; if (!(await ok(CDN[1].three))) return fail('Could not load the 3D library. Check your internet and refresh.'); }
  const m = document.createElement('script'); m.type = 'importmap'; m.textContent = JSON.stringify({ imports: { three: set.three }, integrity: { [set.three]: THREE_IS } }); document.head.append(m);
  // Friends can wait: solo works without this one. And with your own server nobody needs it.
  if (!SERVER) script(set.peer).then((y) => { if (!y) script(CDN[set === CDN[0] ? 1 : 0].peer); });
  globalThis.BEAT = await beat; if (await old) { const u = new URL(location.href); say('Getting the newest version...'); await refresh({ room: u.searchParams.get('room'), go: u.searchParams.get('go') }); }
  try { await import('./main.js'); } catch (e) { console.error(e); fail('Something broke while loading. Refresh the page to try again.'); }
})();
