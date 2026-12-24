// Watching a replay: play, slow motion, camera angles, save a picture or a clip.
import { h, add, put, cls, glyph } from './dom.js';
import { icon } from './icons.js';
import { SHOTS } from '../game/replay.js';

const say = (t) => { const m = Math.floor(t); return `0:${m < 10 ? '0' : ''}${m}`; };
export class Film {
  constructor(app, root) { this.app = app; this.root = root; this.R = app.replay; this.R.onShot = () => this.mark(); }
  open() {
    const R = this.R, seg = (list, get, set) => { const s = h('div', 'seg'); for (const [id, n] of list) { const b = h('button', { onclick: () => { set(id); this.mark(); } }, n); b.v = id; b.get = get; s.append(b); } return s; };
    this.playB = h('button', { class: 'round', 'aria-label': 'Play or pause', onclick: () => { R.play = !R.play; this.mark(); } }); this.bar = h('input', { type: 'range', min: 0, max: R.len, step: 0.01, 'aria-label': 'Time', oninput: () => { R.seek(+this.bar.value); R.play = false; this.mark(); } }); this.time = h('span', 't'); this.speed = seg([[0.2, 'Slow'], [0.5, 'Half'], [1, 'Normal']], () => R.speed, (v) => { R.speed = v; R.play = true; }); this.shots = seg(SHOTS.map((s) => [s.id, s.n]), () => R.shot, (v) => { R.shot = v; R.c = null; R.stand = null; });
    this.a = h('button', { class: 'btn small', title: 'The clip starts here', onclick: () => { R.a = Math.min(R.t, R.b - 0.5); this.mark(); } }, 'Start'); this.b = h('button', { class: 'btn small', title: 'The clip ends here', onclick: () => { R.b = Math.max(R.t, R.a + 0.5); this.mark(); } }, 'End'); this.cut = h('span', 't'); this.pic = h('button', { class: 'btn small', onclick: () => this.picture() }, icon('cam'), 'Picture'); this.clip = h('button', { class: 'btn small pink', onclick: () => this.record() }, icon('film'), 'Save clip'); if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) this.clip.hidden = true;
    this.el = h('div', { class: 'rep', onpointerup: () => setTimeout(() => { const a = document.activeElement; if (a && a !== document.body) a.blur(); }) }, h('div', 'badge', h('i'), 'Replay'), h('button', { class: 'round x', 'aria-label': 'Close the replay', onclick: () => this.app.closeReplay() }, glyph('close')), h('div', 'ctl', h('div', 'rowx', this.playB, this.bar, this.time), h('div', 'rowx', this.speed, this.shots, h('div', 'sp'), this.a, this.b, this.pic, this.clip))); add(this.root, this.el); this.mark();
  }
  close() { if (this.rec) { this.rec.quiet = true; this.rec.stop(); this.rec = null; } if (this.el) this.el.remove(); this.el = null; }
  mark() { const R = this.R; if (!this.el) return; this.playB.replaceChildren(R.play ? glyph('pause') : icon('play')); for (const s of [this.speed, this.shots]) for (const b of s.children) b.classList.toggle('on', b.get() === b.v); const p = (t) => ((t / R.len) * 100).toFixed(1) + '%'; this.bar.style.background = `linear-gradient(90deg, transparent ${p(R.a)}, rgba(255,114,153,.45) ${p(R.a)}, rgba(255,114,153,.45) ${p(R.b)}, transparent ${p(R.b)}) center/100% 8px no-repeat`; cls(this.a, 'green', R.a > 0.05); cls(this.b, 'green', R.b < R.len - 0.05); }
  update() { if (!this.el) return; const R = this.R; if (document.activeElement !== this.bar || R.play) this.bar.value = R.t; put(this.time, say(R.t)); if (this.rec) { put(this.clip.lastChild, `${Math.max(0, Math.ceil((R.b - R.t) / R.speed))} s left`); if (this.rec.go && R.t < this.rec.last - 0.05) this.done(); else this.rec.last = R.t; } }
  // The picture has to be taken right after it was drawn
  picture() { this.app.shoot((b) => this.save(b, 'png')); this.app.sound.play('shutter'); }
  save(b, ext) { const u = URL.createObjectURL(b), a = h('a', { href: u, download: `sundown-skate-${Date.now().toString(36)}.${ext}` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); this.app.hud.toast(ext === 'png' ? 'Picture saved' : 'Clip saved', { s: 'Look in your downloads', i: ext === 'png' ? 'cam' : 'film', col: '#4fc387' }); }
  record() {
    if (this.rec) return this.done(); const R = this.R, cv = this.app.stage.r.domElement, st = cv.captureStream(60), au = this.app.sound.tap(); if (au) for (const t of au.getAudioTracks()) st.addTrack(t); const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 14e6 }), parts = []; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.onstop = () => { for (const t of st.getTracks()) t.stop(); if (!rec.quiet) this.save(new Blob(parts, { type }), type.includes('mp4') ? 'mp4' : 'webm'); put(this.clip.lastChild, 'Save clip'); }; R.seek(R.a); R.play = true; this.mark(); rec.last = R.a; rec.go = true; this.rec = rec; rec.start(500); return undefined;
  }
  done() { const r = this.rec; this.rec = null; if (r && r.state !== 'inactive') r.stop(); }
}
