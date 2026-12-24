// Codes you can type in the settings to get coins. Every code works once.
// Everybody can read this file, so the codes themselves are not in it, only their fingerprints (SHA-256).
// A new code: type this in a terminal and put the long number in the list, with the coins it gives.
//   printf '%s' 'sundown:YOURCODE' | shasum -a 256
const CODES = {
  'a9ba6ba108dc421ebb6d21db2cee874a9ff464673a200323747b3e3e68542f60': 1000,
  '16e3365f8721c665b0eda4cbfe2acd6601c5062d1c67e38fcede4ba379dc8dcc': 10000,
};
const print = async (t) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sundown:' + t))), (b) => b.toString(16).padStart(2, '0')).join('');

// Try a code. Capital letters count. Gives { n: coins } or { bad: why not }
export async function redeem(text, save, shop) {
  const t = String(text || '').trim(); if (!t) return { bad: 'Type a code first.' }; if (!globalThis.crypto || !crypto.subtle) return { bad: 'Codes only work on the real website.' };
  const k = await print(t), n = Object.hasOwn(CODES, k) ? CODES[k] : 0, used = save.d.used; if (!n) return { bad: 'That code does not work. Capital letters count.' };
  if (used[k]) return { bad: 'You already used this code.' }; used[k] = 1; shop.earn(n); save.put(); return { n };
}
