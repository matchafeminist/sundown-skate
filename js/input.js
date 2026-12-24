// Keyboard, mouse, touch and controllers. Turns all of them into the same few buttons.
import { clamp } from './util.js';

const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'ollie', KeyJ: 'flip', KeyZ: 'flip', KeyK: 'grab', KeyX: 'grab', KeyL: 'grind', KeyC: 'grind', ShiftLeft: 'nollie', ShiftRight: 'nollie',
  KeyE: 'boost', KeyF: 'board', KeyT: 'spot', KeyR: 'back', KeyQ: 'replay', KeyM: 'map', KeyV: 'cam', KeyG: 'go', Tab: 'list', Escape: 'pause', KeyP: 'pause', Digit0: 'hide', KeyN: 'mute', KeyB: 'song',
  Digit1: 'e1', Digit2: 'e2', Digit3: 'e3', Digit4: 'e4', Digit5: 'e5',
};
// These keys lie close to J, K, L and Space. Hit one of them by accident in the middle of a trick and nothing happens
const SLIP = new Set(['KeyG', 'KeyM', 'KeyN', 'KeyB', 'KeyV', 'KeyP']), TRICK = new Set(['flip', 'grab', 'grind']), SLIPS = 350;
const SKATE = new Set(['flip', 'grab', 'grind', 'nollie', 'board', 'boost']);                 // these go to the skater
const PAD = { 0: 'ollie', 1: 'grab', 2: 'flip', 3: 'grind', 4: 'nollie', 5: 'boost', 10: 'board', 8: 'map', 9: 'pause', 11: 'cam', 12: 'spot', 13: 'back', 14: 'replay', 15: 'e1' };
export const isTyping = () => { const e = document.activeElement; return !!e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA'); };

export class Input {
  constructor(el) {
    this.el = el; this.on = false; this.held = {}; this.taps = []; this.keys = new Set(); this.fingers = new Map();
    this.lookX = 0; this.lookY = 0; this.lookAge = 9; this.zoom = 0; this.stick = { x: 0, y: 0, far: false }; this.drag = null;
    this.touch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; this.sens = 1; this.invert = false;
    this.pad = null; this.padOld = []; this.lastPad = false; this.mute = {}; this.navD = ''; this.navT = 0; this.inUi = ''; this.onTouch = null; this.onStick = null; this.onPad = null;
    addEventListener('keydown', (e) => this.key(e, true)); addEventListener('keyup', (e) => this.key(e, false)); addEventListener('blur', () => this.letGo());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.letGo(); });
    el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('pointerdown', (e) => this.down(e));
    addEventListener('pointerdown', () => { this.lastPad = false; }, true); addEventListener('pointermove', (e) => this.move(e)); addEventListener('pointerup', (e) => this.up(e)); addEventListener('pointercancel', (e) => this.up(e));
    el.addEventListener('wheel', (e) => { if (!this.on) return; e.preventDefault(); this.zoom += clamp(e.deltaY, -80, 80) * 0.0016; }, { passive: false });
  }
  key(e, down) {
    if (isTyping() || !this.on) { if (!down) this.lift(e.code); return; } const b = KEYS[e.code]; if (!b || e.metaKey || e.ctrlKey || e.altKey) return;
    // In the closet and in a replay, Tab and Space also have to work for the buttons there
    if (this.inUi && (e.code === 'Tab' || (e.code === 'Space' && document.activeElement && document.activeElement.tagName === 'BUTTON'))) return; e.preventDefault(); this.lastPad = false;
    if (!down) { this.lift(e.code); return; } if (this.keys.has(e.code)) return; const now = performance.now(); if (SLIP.has(e.code) && !this.inUi && (this.held.flip || this.held.grab || this.held.grind || now - (this.trickAt || -1e9) < SLIPS)) return;
    if (TRICK.has(b)) this.trickAt = now; this.keys.add(e.code); this.press(b);
  }
  lift(code) { const b = KEYS[code]; if (!b || !this.keys.delete(code)) return; if (![...this.keys].some((k) => KEYS[k] === b)) this.release(b); }
  press(b) { this.held[b] = true; this.taps.push(b); }
  release(b) { this.held[b] = false; }
  // Buttons that are down right now only count again after you let go (so picking "Skate" is not also a jump)
  calm() { this.mute = {}; for (const k in PAD) if (this.padOld[k]) this.mute[k] = true; }
  letGo() { this.held = {}; this.keys.clear(); this.taps = []; this.stick.x = this.stick.y = 0; this.stick.far = false; this.fingers.clear(); this.drag = null; if (this.onStick) this.onStick(null); }

  look(dx, dy, k) { this.lookX += dx * k * this.sens; this.lookY += dy * k * this.sens * (this.invert ? -1 : 1); if (Math.abs(dx) + Math.abs(dy) > 0.5) this.lookAge = 0; }
  down(e) {
    if (!this.on) return;
    if (e.pointerType === 'touch') {
      if (!this.touch) { this.touch = true; if (this.onTouch) this.onTouch(); }
      const left = e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.22 && ![...this.fingers.values()].some((f) => f.stick);
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, stick: left }); if (left && this.onStick) this.onStick({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); return;
    }
    this.drag = { x: e.clientX, y: e.clientY };
  }
  move(e) {
    if (!this.on) return;
    if (e.pointerType === 'touch') {
      const f = this.fingers.get(e.pointerId); if (!f) return;
      if (f.stick) {
        const R = 54; let dx = e.clientX - f.x0, dy = e.clientY - f.y0; const d = Math.hypot(dx, dy); if (d > R) { f.x0 += (dx / d) * (d - R); f.y0 += (dy / d) * (d - R); dx *= R / d; dy *= R / d; }
        this.stick.x = dx / R; this.stick.y = -dy / R; this.stick.far = d > R * 0.92; if (this.onStick) this.onStick({ x: f.x0, y: f.y0, dx, dy });
      } else this.look(e.clientX - f.x, e.clientY - f.y, 0.0064);
      f.x = e.clientX; f.y = e.clientY; return;
    }
    if (this.drag) { this.look(e.clientX - this.drag.x, e.clientY - this.drag.y, 0.005); this.drag.x = e.clientX; this.drag.y = e.clientY; }
  }
  up(e) { if (e.pointerType === 'touch') { const f = this.fingers.get(e.pointerId); if (f && f.stick) { this.stick.x = this.stick.y = 0; this.stick.far = false; if (this.onStick) this.onStick(null); } this.fingers.delete(e.pointerId); return; } this.drag = null; }

  // Controllers have to be asked every time.
  poll(dt) {
    const L = navigator.getGamepads ? navigator.getGamepads() : []; let g = null; for (const q of L) if (q && q.connected && q.mapping === 'standard') { g = q; break; } if (!g) { this.pad = null; return null; } this.pad = g;
    const dead = (v) => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84), now = g.buttons.map((b) => b.pressed || b.value > 0.5), o = { x: dead(g.axes[0] || 0), y: -dead(g.axes[1] || 0), held: {}, taps: [], nav: [], scroll: 0 };
    for (const k in PAD) { const b = PAD[k]; if (!now[k]) { this.mute[k] = false; continue; } if (!this.mute[k]) o.held[b] = true; if (!this.padOld[k]) o.taps.push(b); } if (now[7]) o.held.run = true; if (o.taps.length || Math.abs(o.x) + Math.abs(o.y) > 0.3) { if (!this.lastPad && this.onPad) this.onPad(); this.lastPad = true; }
    const lx = dead(g.axes[2] || 0), ly = dead(g.axes[3] || 0); if (lx || ly) { this.look(lx * dt * 62, ly * dt * 40, 0.045); } this.padOld = now;
    // Walking through menus with the stick or the D-pad. Keep holding to go on
    const ax = Math.abs(o.x), ay = Math.abs(o.y), d = now[12] ? 'spot' : now[13] ? 'back' : now[14] ? 'replay' : now[15] ? 'e1' : this.inUi === 'film' || Math.max(ax, ay) < 0.55 ? '' : ax > ay * 1.25 ? (o.x > 0 ? 'e1' : 'replay') : ay > ax * 1.25 ? (o.y > 0 ? 'spot' : 'back') : this.navD;
    if (d !== this.navD) { this.navD = d; this.navT = 0.36; if (d) o.nav.push(d); } else if (d && (this.navT -= dt) < 0) { this.navT = 0.11; o.nav.push(d); } for (const t of o.taps) if (t === 'ollie' || t === 'grab' || t === 'pause') o.nav.push(t); o.scroll = ly; return o;
  }
  rumble(strong, weak, ms) { const g = this.pad; if (!g || !this.lastPad || !g.vibrationActuator) return; try { g.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: clamp(strong), weakMagnitude: clamp(weak) }).catch(() => {}); } catch { /* not every controller can shake */ } }

  // Read once per picture. taps: for the skater. ui: everything else. nav: a controller in a menu, the closet or a replay.
  read(dt) {
    const h = this.held, p = this.poll(dt); let x = (h.right ? 1 : 0) - (h.left ? 1 : 0) + this.stick.x, y = (h.up ? 1 : 0) - (h.down ? 1 : 0) + this.stick.y; if (p) { x += p.x; y += p.y; } x = clamp(x, -1, 1); y = clamp(y, -1, 1);
    const on = (b) => !!(h[b] || (p && p.held[b])), all = p && !this.inUi ? this.taps.concat(p.taps) : this.taps, nav = p && (this.inUi || !this.on) ? p.nav : [], scroll = p && nav && (this.inUi || !this.on) ? p.scroll : 0; this.lookAge += dt;
    const o = { x, y, ollie: on('ollie'), nollie: on('nollie'), flip: on('flip'), grab: on('grab'), grind: on('grind'), run: on('nollie') || on('run') || this.stick.far, taps: all.filter((k) => SKATE.has(k)), ui: all.filter((k) => !SKATE.has(k) && !['up', 'down', 'left', 'right', 'ollie'].includes(k)), jump: all.includes('ollie'), lookX: this.lookX, lookY: this.lookY, lookAge: this.lookAge, zoom: this.zoom, nav, scroll };
    this.lookX = this.lookY = this.zoom = 0; this.taps = []; return this.on ? o : { ...o, x: 0, y: 0, ollie: false, nollie: false, flip: false, grab: false, grind: false, run: false, taps: [], jump: false, ui: [] };
  }
}
