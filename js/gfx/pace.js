// Picks the graphics quality by itself.
// A slow picture can mean two things: the computer can't keep up, or the browser is holding back on purpose (many draw
// only 30 pictures a second to save battery). An uglier picture only helps with the first one. So every step down has
// to prove that it helps, and when everything is smooth again, the quality climbs back up.
const LOOK = 1200, SETTLE = 500; // how long to watch before deciding, and how long to ignore the stutter after a change
export const SMOOTH = 24;        // milliseconds per picture that still feel smooth

// The usual time per picture, without the odd hiccup.
const usual = (f) => { const s = f.slice().sort((a, b) => a - b), n = Math.max(1, Math.ceil(s.length * 0.9)); let t = 0; for (let i = 0; i < n; i++) t += s[i]; return t / n; };

export class Pace {
  constructor(levels, best = 1) {
    this.last = levels - 1; // the plainest level
    this.best = best;       // never go prettier than this by itself
    this.q = best;
    this.ok = SMOOTH;
    this.f = []; this.t = 0; this.skip = SETTLE; this.probe = null;
    this.slow = 0; this.good = 0; this.wait = 5; // wait = how many good looks before trying a prettier picture
  }
  // Start where the last visit ended. "beat" is how often this browser draws an empty page.
  start(best, old, beat = 0) {
    this.best = best; this.q = best; this.ok = Math.max(SMOOTH, beat * 1.3);
    if (old && Number.isInteger(old.q) && old.q > best) { this.q = Math.min(old.q, this.last); this.wait = 25; }
    if (old && old.ok > this.ok && old.ok < 200) this.ok = old.ok;
    this.rest(1500);
  }
  // Something big just happened (a new island): don't count the hiccup.
  rest(ms) { this.f.length = 0; this.t = 0; this.skip = Math.max(this.skip, ms); }
  to(q) { this.q = Math.max(0, Math.min(this.last, q)); this.rest(SETTLE); return true; }

  // ms = time since the last picture. calm = a good moment to try things. Says true when the quality changed.
  tick(ms, calm = true) {
    if (ms > 1000) { this.rest(SETTLE); return false; } // the page was away
    if (this.skip > 0) { this.skip -= ms; return false; }
    this.f.push(ms); this.t += ms;
    if (this.t < LOOK) return false;
    const now = usual(this.f), p = this.probe; this.f.length = 0; this.t = 0;
    if (now < 20) this.ok = SMOOTH; // quick again, so nothing is holding back

    if (p && p.up) { // tried a prettier picture
      this.probe = null;
      if (now <= this.ok) { this.wait = 5; return false; }
      this.wait = this.wait < 25 ? 25 : Math.min(400, this.wait * 3); return this.to(p.from); // too much: ask less and less often
    }
    if (p) { // tried a plainer picture
      if (now < p.was * 0.9) { this.probe = null; return false; }
      if (this.q < this.last) return this.to(this.q + 1);
      this.probe = null; this.ok = p.was * 1.3; return this.to(p.from); // it never helped, so it was not the graphics
    }
    if (now > this.ok) {
      this.good = 0;
      if (++this.slow < 2 || this.q >= this.last) return false;
      this.slow = 0; this.probe = { from: this.q, was: now };
      return this.to(this.q + (now > 42 ? 2 : 1));
    }
    this.slow = 0;
    if (this.q <= this.best || !calm || now > this.ok * 0.9) return false;
    if (++this.good < this.wait) return false;
    this.good = 0; this.probe = { from: this.q, up: 1 };
    return this.to(this.q - 1);
  }
}
