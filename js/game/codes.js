// Codes you can type in the shop or the settings. They give coins, or a piece of clothing. Every code works once.
// Everybody can read this file, so the codes themselves are not in it, only their fingerprints (SHA-256).
// A new code: type this in a terminal and put the long number in the list, with the coins it gives.
// For clothes: { k: kind, v: name in the code, i: which colorway }
//   printf '%s' 'sundown:YOURCODE' | shasum -a 256
import { good } from './shop.js';

const CODES = {
  'a9ba6ba108dc421ebb6d21db2cee874a9ff464673a200323747b3e3e68542f60': 1000,
  '16e3365f8721c665b0eda4cbfe2acd6601c5062d1c67e38fcede4ba379dc8dcc': 10000,
  'e8a6883d9cb6790e12257d85fd7d659ccce77ec37e936b5cf3513c9de4b9c5e8': { k: 'top', v: 'blassic', i: 0 }, // the free tee from the Christmas video. Small letters work too
};
const print = async (t) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sundown:' + t))), (b) => b.toString(16).padStart(2, '0')).join('');

// Try a code. Coin codes: capital letters count. Gives { n: coins }, { gift: thing } or { bad: why not }
export async function redeem(text, save, shop) {
  const t = String(text || '').trim(); if (!t) return { bad: 'Type a code first.' }; if (!globalThis.crypto || !crypto.subtle) return { bad: 'Codes only work on the real website.' };
  let k = await print(t), n = Object.hasOwn(CODES, k) ? CODES[k] : 0; const used = save.d.used;
  if (!n) { const k2 = await print(t.toUpperCase().replace(/[\s-]+/g, '')); if (Object.hasOwn(CODES, k2) && typeof CODES[k2] === 'object') { k = k2; n = CODES[k2]; } }
  if (!n) return { bad: 'That code does not work. Check the spelling and the capital letters.' };
  if (used[k]) return { bad: 'You already used this code.' };
  if (typeof n === 'object') { if (shop.has(n.k, n.v, n.i)) return { bad: 'You already have this one.' }; used[k] = 1; shop.give(n.k, n.v, n.i); return { gift: { ...n, n: good(n.k, n.v).n } }; }
  used[k] = 1; shop.earn(n); save.put(); return { n };
}
