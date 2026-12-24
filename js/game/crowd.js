// How many people are in the big session right now? The main menu shows it.
// It asks the rooms of both maps now and then, and only while you look at the main menu.
import { Net } from '../net.js';
import { SERVER } from '../config.js';
import { MAPS } from '../world/index.js';
import { roomOf, ROOMS } from './session.js';

const EVERY = 30; // seconds
export class Crowd {
  constructor(show) { this.n = null; this.t = 0; this.busy = false; this.miss = 0; this.show = show; }
  // dt = seconds since the last time. Only called while the main menu shows
  update(dt) { if (!SERVER || this.busy || (this.t -= dt) > 0) return; this.busy = true; this.look().then((n) => { this.busy = false; this.t = EVERY; if (n === null && ++this.miss < 3 && this.n !== null) return; if (n !== null) this.miss = 0; this.n = n; this.show(n); }); }
  // null = no answer, so the number is not shown. Rooms fill up from the first one, so it stops at an empty one
  async look() {
    const net = new Net(); try {
      await net.make(null); const L = await Promise.all(MAPS.map(async (m) => { let all = 0; for (let i = 1; i <= ROOMS; i++) { const a = await net.ask(roomOf(m.id, i), {}, 6000); if (!a) return i === 1 ? null : all; all += a.n; if (!a.n && i > 1) break; } return all; }));
      return L.includes(null) ? null : L.reduce((a, b) => a + b, 0);
    } catch { return null; } finally { net.close(); }
  }
}
