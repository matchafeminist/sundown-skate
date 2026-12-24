// Nana runs the shop. She stands behind the counter, looks at you and waves when you come by.
import { Person } from '../gfx/person.js';
import { Pose } from '../skate/pose.js';
import { Ghost } from '../skate/ghost.js';

const NANA = { hair: 'curly', hairC: '#d9d2dc', skin: '#e8b48f', hat: 'none', hatC: '#c9473d', hat2C: '#f7efe2', face: 'round', faceC: '#c9473d', top: 'cardi', topC: '#d94f70', top2C: '#f7efe2', pat: 0, pic: 0, pants: 'straight', pantsC: '#5a4a7a', pants2C: '#5a4a7a', shoes: 'slip', shoeC: '#3a3740', soleC: '#f7efe2', extra: 'none', extraC: '#f7efe2', size: 1 };
const FAR = 42, HELLO = 7;

export class Keeper {
  constructor(stage) { this.st = stage; this.at = null; this.wait = 0; }
  map(m) { this.at = m.shop || null; this.wait = 0; if (this.at) { const k = this.at.keeper, g = this.g = new Ghost(); g.mode = 'foot'; g.p = [k.x, k.y, k.z]; g.foot = { yaw: k.yaw, ph: 0, spd: 0, vis: k.y, dip: 0, on: true, climb: null, ladder: null, lp: 0, roll: -1 }; this.pose = new Pose(); } this.show(false); }
  show(on) { if (on && !this.who) this.who = new Person(this.st, NANA); if (this.who && this.on !== on) this.who.show(on); this.on = on; }
  update(dt, s) {
    if (!this.at) return; const p = this.g.p, dx = s.p[0] - p[0], dy = s.p[1] + 0.2 - p[1], dz = s.p[2] - p[2], d = Math.hypot(dx, dy, dz) || 1; this.show(d < FAR); if (!this.on) return;
    // say hello once, and again when you come back later
    const g = this.g; this.wait -= dt; if (d < HELLO && this.wait <= 0) g.emote = { id: 'wave', t: 0 }; if (d < HELLO) this.wait = 14; if (g.emote && (g.emote.t += dt) > 2.4) g.emote = null; this.pose.update(g, dt, d < 14 ? [dx / d, dy / d, dz / d] : null); this.who.set(this.pose.J, this.pose.mood);
  }
}
