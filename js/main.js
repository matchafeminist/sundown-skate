// Starts everything and decides what is on the screen: the main menu, skating, the closet or a replay.
import { Stage } from './gfx/stage.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Save } from './save.js';
import { cleanCode } from './net.js';
import { newer, known, refresh } from './fresh.js';
import { Game } from './game/game.js';
import { Replay } from './game/replay.js';
import { Party } from './game/party.js';
import { Crowd } from './game/crowd.js';
import { VIEWS } from './game/camera.js';
import { h, put } from './ui/dom.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';
import { Closet } from './ui/closet.js';
import { Film } from './ui/film.js';
import { mapInfo } from './world/index.js';
import { SONGS, songOf } from './music.js';
import { clamp } from './util.js';

const view = document.getElementById('view'), root = document.getElementById('ui'), box = document.getElementById('load'), EMOTE = { e1: 'wave', e2: 'cheer', e3: 'clap', e4: 'dance', e5: 'sit' };
const later = (ms) => new Promise((y) => setTimeout(y, ms)), loading = (t) => { const p = box && box.querySelector('p'); if (p) p.textContent = t; };

class App {
  constructor() {
    this.save = new Save(); this.sound = new Sound(); this.input = new Input(view); const phone = this.input.touch && Math.min(screen.width, screen.height) < 820; this.stage = new Stage(view, { phone, beat: globalThis.BEAT || 0, saved: this.save.d.gfx }); this.mode = 'title'; this.busy = true; this.quiet = true; this.shot = null; this.last = performance.now(); this.tick = (n) => this.frame(n);
    this.game = new Game(this.stage, this.sound, this.save); this.replay = new Replay(this.game); this.hud = new Hud(this, root); this.closet = new Closet(this, root); this.menu = new Menu(this, root); this.film = new Film(this, root); this.party = new Party(this); this.crowd = new Crowd((n) => this.menu.crowd(n)); this.dark = h('div', 'fade', h('b'), h('span')); root.append(this.dark);
    this.game.on = (k, o) => { this.game.coach.hear(k, o); this.hud.on(k, o); this.party.hear(k, o); this.heard(k, o); }; this.game.busy = () => !!this.party.game; this.sound.onEnd = () => this.nextSong(1, true); this.input.onTouch = () => { this.hud.touch(); }; this.input.onPad = () => { this.hud.tipKey = ''; };
    for (const k of ['pointerdown', 'keydown', 'touchend']) addEventListener(k, () => this.sound.start(), { passive: true }); addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#ui button'); if (b) { this.sound.play('click'); if (e.detail && b.blur && !b.closest('.menu, .side')) b.blur(); } }); addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('.btn, .mrow, .opt, .mapc, .pin')) this.sound.play('hover', { gap: 0.05 }); });
    document.addEventListener('visibilitychange', () => { const c = this.sound.ctx; if (document.hidden) { this.save.put(); if (c) c.suspend(); } else { this.last = performance.now(); if (c) c.resume(); this.look4new(); } }); setInterval(() => this.look4new(), 300000); addEventListener('pagehide', () => this.save.put());
  }
  async begin() {
    loading('Building the ramps...'); await later(30); this.apply(); const id = mapInfo(this.save.d.map).id; this.game.load(id); this.fitSong(true); this.hud.setMap(this.game.map, this.game.pic); const u = new URL(location.href), code = cleanCode(u.searchParams.get('room')); if (u.searchParams.has('room')) { u.searchParams.delete('room'); history.replaceState(null, '', u); }
    const world = u.searchParams.get('go') === 'world'; if (u.searchParams.has('go')) { u.searchParams.delete('go'); history.replaceState(null, '', u); }
    this.busy = false; this.toTitle(); if (code.length === 4) this.menu.open('friends', { code }); else if (world) this.skate('world'); requestAnimationFrame(this.tick); await later(120); if (box) { box.classList.add('gone'); setTimeout(() => box.remove(), 700); }
  }

  // Old and new versions of the game can not meet. Is there a newer one? Then get it, and go on from there. Says true if the page starts over
  async fresh(go) { if (!(await newer()) || (this.party.on && !this.party.open)) return false; this.save.put(); return refresh(go); }
  // Now and then, while you skate: only a small note. The main menu gets the new version
  async look4new() { if (!this.told && !this.quiet && this.mode === 'skate' && (await newer())) { this.told = true; this.hud.toast('A new version is out', { s: 'You get it when you go to the main menu', i: 'board', col: '#8a76d6', ms: 4200 }); } }

  // ---- where are we?
  menuChanged() {
    const m = this.menu.on, c = this.closet.on, r = this.replay.on, skate = this.mode === 'skate'; this.input.on = c || r || (skate && !m); if (!this.input.on || c || r) this.input.letGo(); this.input.inUi = c ? 'closet' : r ? 'film' : ''; this.input.calm(); this.quiet = !skate || m || c || r; this.game.hold = this.quiet; if (m && skate) this.hud.hide(false); this.menu.root.hidden = c || r; document.body.classList.toggle('playing', !this.quiet);
  }
  toTitle() { if (this.party.open) this.party.leave(true); if (known() && !this.party.on && this.mode === 'skate') { this.save.put(); refresh(); } if (this.party.on && this.mode === 'skate') { this.menu.start('title'); this.mode = 'title'; this.menuChanged(); return; } this.game.endRace(); this.mode = 'title'; this.pose(); this.menu.start('title'); }
  // Stand in front of the camera of the main menu
  pose() { this.posed = true; this.game.go(this.game.hero); }
  // The three ways to skate: 'world' = the big session with everybody, 'party' = with your friends, 'solo' = alone
  skate(k) { const P = this.party; if (k === 'world') { P.world(); this.fresh({ go: 'world' }); } else if (P.open) P.leave(true); else P.cancel(); this.play(); }
  play() { if (this.replay.on) this.closeReplay(); if (this.closet.on) this.closet.close(); if (this.mode !== 'skate') { this.mode = 'skate'; this.game.tape.clear(); if (this.posed || !this.party.on) { this.posed = false; if (this.party.on && !this.party.open) this.party.row(); else this.toStart(); } this.hud.setZone(null, true); this.game.zone = null; this.welcome(); } this.menu.close(); this.menuChanged(); }
  // Where you start. In the big session everybody starts there, so not all on the same spot (more to the left there is a pole in the way)
  toStart() { const s = this.game.map.start, o = this.party.open ? Math.random() * 4.6 - 1.2 : 0; this.game.go({ ...s, x: s.x + Math.cos(s.yaw) * o, z: s.z - Math.sin(s.yaw) * o }); }
  // Somebody who has never played before: say hello, then the lessons start
  welcome() { const C = this.game.coach; if (!this.save.d.learn || C.left.length < C.all) return; C.hello = 2.4; this.hud.toast('Welcome to Sundown!', { s: 'A few short lessons first. The small × stops them', i: 'board', col: '#ff7299', ms: 3000 }); }
  pause() { if (this.mode === 'skate') this.menu.start('pause'); }
  openCloset(tab) { this.closet.open(tab); this.menu.aim(); }
  // Go to the basketball courts
  goCourt(i = 0) { const g = this.game, C = g.hoops.V[i]; if (!C) return; g.endRace(); this.play(); const o = C.C.o, d = C.C.d, x = o[0] + d[0] * 8.6 + d[1] * 5.6, z = o[2] + d[1] * 8.6 - d[0] * 5.6; g.go({ x, y: o[1] + 0.1, z, yaw: Math.atan2(o[0] - x, o[2] - z) }); g.sk.stepOff(); }
  // Go to the shop on the map
  goShop() { const s = this.game.map.shop; this.game.endRace(); this.play(); this.game.go({ x: s.x - Math.sin(s.yaw), y: s.y + 0.1, z: s.z - Math.cos(s.yaw), yaw: s.yaw }); }
  openReplay() { if (this.replay.on || this.mode !== 'skate') return; if (this.game.race || !this.replay.open()) { this.hud.toast(this.game.race ? 'Finish the race first' : 'Skate a little first', { i: 'film', col: '#ff8fab' }); return; } this.menu.close(); this.sound.play('rewind'); this.menuChanged(); this.film.open(); this.menu.aim(); }
  closeReplay() { this.film.close(); this.replay.close(); this.menuChanged(); this.game.cam.reset({ p: this.game.sk.p, yaw: this.game.cam.yaw }); }
  goPark(id) { if (this.game.hoops.playing) this.game.hoops.quit(); this.game.endRace(); this.play(); this.game.go(this.game.spawn(id)); }
  goRace(r) { if (this.party.game || this.game.hoops.playing) { this.hud.toast('Finish this game first', { i: 'people', col: '#8a76d6' }); return; } if (this.party.on && !this.party.open && this.party.host && this.party.P.size > 1) { this.party.start('race', r.id); return; } this.play(); this.game.startRace(r); }
  // Change the map. Everybody in your session comes along
  async pickMap(id, go) { if (this.busy || this.game.map.id === id) return; if (this.party.on && !this.party.open && !this.party.host) { this.hud.toast('The host picks the map', { i: 'people', col: '#8a76d6' }); return; } await this.setMap(id); if (go) { this.mode = 'title'; this.play(); if (this.party.on && !this.party.open) this.party.row(); else this.toStart(); } }
  async setMap(id) {
    const m = mapInfo(id), title = this.mode === 'title'; put(this.dark.firstChild, m.name); put(this.dark.lastChild, m.sub); this.dark.classList.add('on'); this.busy = true; await later(330); if (this.replay.on) { this.film.close(); this.replay.close(); } if (this.closet.on) this.closet.close(); this.game.endRace(true); try { this.game.load(id); this.hud.setMap(this.game.map, this.game.pic); this.fitSong(); this.party.mapChanged(); if (title) this.pose(); } finally { this.busy = false; } if (title) { if (this.menu.at) this.menu.draw(); } else this.menu.close(); this.menuChanged(); this.last = performance.now(); requestAnimationFrame(this.tick); await later(200); this.dark.classList.remove('on');
  }

  // ---- which song plays. At the end of a song the next one starts, unless you want to hear it again
  pickSong(id, quiet) { const s = this.save.d.set; s.song = songOf(id).id; this.save.soon(); if (!quiet) { const off = s.music <= 0 || this.sound.muted; this.hud.toast(off ? 'The music is off' : songOf(id).n, { s: off ? 'Turn it on in Settings' : '', i: 'note', col: '#8a76d6', ms: 1500 }); } this.menu.fresh('set', 'pause'); }
  nextSong(d = 1, quiet = false) { const i = SONGS.findIndex((q) => q.id === this.save.d.set.song); this.pickSong(SONGS[(i + d + SONGS.length) % SONGS.length].id, quiet); }
  // A new map starts with a song that fits. A new visit starts with another song than last time
  fitSong(first) { const s = this.save.d.set, mood = mapInfo(this.game.map.id).music, L = SONGS.filter((q) => q.m === mood), i = L.findIndex((q) => q.id === s.song); if (s.again && s.song) return; if (first ? true : i < 0) s.song = L[first ? (i + 1) % L.length : Math.floor(Math.random() * L.length)].id; this.save.soon(); }

  // ---- settings
  apply() { const s = this.save.d.set, g = this.game; this.sound.set({ music: s.music, sound: s.sound }); this.sound.again = !!s.again; this.input.sens = s.sens; this.input.invert = s.invert; g.cam.view = clamp(s.cam | 0, 0, VIEWS.length - 1); if (g.sk) g.sk.help = s.help ? 1 : 0; if (this.q !== s.quality) { this.q = s.quality; this.stage.setQuality({ high: 0, mid: 2, low: 4 }[s.quality] ?? null); } }
  look() { const was = this.game.sk.goofy; this.game.wear(); this.party.dress(); this.save.soon(); if (was !== this.game.sk.goofy && this.mode === 'title' && !this.party.on) this.pose(); }
  wipe() { this.save.reset(); this.game.goals.save = this.save; this.game.props.setGold(this.game.map.gold, this.game.goals.found()); this.hud.fill(); this.menu.draw(); }

  // ---- buttons that are not about skating
  ui(k) {
    const g = this.game; if (this.replay.on) { if (k === 'pause' || k === 'replay') this.closeReplay(); return; } if (this.closet.on) { if (k === 'pause') this.closet.close(); return; } if (this.mode !== 'skate' || this.menu.on) return;
    if (k === 'pause') this.pause(); else if (k === 'map') this.menu.start('map'); else if (k === 'spot') g.setSpot(); else if (k === 'back') g.back(); else if (k === 'replay') this.openReplay(); else if (k === 'list') this.hud.toggle(); else if (k === 'hide') this.hud.hide(); else if (k === 'song') this.nextSong(); else if (k === 'mute') { const m = this.sound.mute(); this.hud.toast(m ? 'Sound off' : 'Sound on', { i: 'sound', col: '#a99bb0', ms: 900 }); } else if (k === 'cam') { const s = this.save.d.set; s.cam = (s.cam + 1) % VIEWS.length; this.apply(); this.save.soon(); this.hud.toast(VIEWS[s.cam].n, { i: 'cam', col: '#5fb0e0', ms: 900 }); } else if (k === 'go' || (k === 'e1' && (g.near || (this.input.lastPad && g.hoops.near >= 0)))) { if (g.hoops.near >= 0 && !g.near) g.hoops.next(); else if (g.near && g.near.shop) this.openCloset('shop'); else if (g.near && !this.party.game) this.goRace(g.near); } else if (EMOTE[k]) g.emote(EMOTE[k]);
  }
  heard(k, o) {
    const S = this.sound, I = this.input; if (k === 'coins') S.play('coin', { v: 0.5 }); else if (k === 'trick') S.play('trick', { n: this.game.line.list.length - 1 }); else if (k === 'rank') { S.play('rank', { n: o.k }); if (o.k > 2) I.rumble(0.25 + o.k * 0.12, 0.5, 120 + o.k * 25); } else if (k === 'empty') S.play('off', { v: 0.6 }); else if (k === 'bank') { if (o.total >= 2000) S.play('big'); else if (o.total >= 60) S.play('bank', { n: o.n }); } else if (k === 'bail') { if (o.lost && o.lost.total > 200) S.play('lost'); I.rumble(1, 0.6, 260); } else if (k === 'gap') S.play('gap'); else if (k === 'goal') S.play(o.gift ? 'unlock' : 'goal'); else if (k === 'gold') S.play(o.gift ? 'unlock' : 'gold'); else if (k === 'raced') S.play(o.medal ? 'win' : 'goal'); else if (k === 'land') I.rumble(clamp(o.v / 12), 0.3, 90); else if (k === 'spot') S.play('gate');
  }
  shoot(f) { this.shot = f; }

  // ---- one picture
  frame(now) {
    if (this.busy) return; requestAnimationFrame(this.tick); const ms = now - this.last; this.last = now; const dt = clamp(ms / 1000, 0, 0.05), i = this.input.read(dt), g = this.game, st = this.stage, R = this.replay, solo = !this.party.on, still = solo && this.mode === 'skate' && this.menu.on && !this.closet.on;
    if (this.mode !== 'title') g.me.look = null; for (const k of i.ui) this.ui(k); if (i.nav.length) this.menu.pad(i.nav, () => (R.on ? this.closeReplay() : this.closet.on ? this.closet.close() : this.menu.back())); if (i.scroll) { const s = document.querySelector(this.closet.on ? '.closet .scroll' : '.menu .scroll'); if (s) s.scrollTop += i.scroll * dt * 1300; } if (this.padOn !== this.input.lastPad) { this.padOn = this.input.lastPad; document.body.classList.toggle('padon', this.padOn); }
    if (R.on) { g.coach.hide(); st.fx.begin(R.play ? dt * R.speed : 0); if (i.jump) { R.play = !R.play; this.film.mark(); } if (!solo) g.step(dt, i); R.update(dt, i); this.film.update(); this.party.update(dt); this.hud.update(dt); st.render(dt, R.head || g.sk.p); } else {
      const t = still ? 0 : dt; st.fx.begin(t); if (!still) g.step(dt, i); g.draw(t, i, { keepCam: this.closet.on || this.mode === 'title', quiet: still }); if (this.closet.on) this.closet.update(dt, i); else if (this.mode === 'title') { this.titleCam(dt); if (this.menu.at === 'title' && !this.party.on) this.crowd.update(dt); } this.party.update(dt); this.hud.update(dt); st.render(t, this.closet.on ? this.closet.p : g.sk.p);
    }
    if (this.shot) { const f = this.shot; this.shot = null; st.r.domElement.toBlob(f, 'image/png'); } this.sound.music(this.save.d.set.song); if (st.tick(ms, this.quiet || g.sk.mode === 'ride')) this.save.d.gfx = { q: st.pace.q, ok: st.pace.ok }; this.save.tick(dt);
  }
  // The main menu: a slow look at your skater and the town behind
  titleCam(dt) { const g = this.game, H = g.hero, p = g.sk.p; this.tt = (this.tt || 0) + dt; const a = H.yaw + (H.turn ?? 0.5) + Math.sin(this.tt * 0.09) * 0.16, W = innerWidth / innerHeight, low = innerWidth < 760 && W < 1, k = low ? 0 : Math.min(1.1, W * 0.46), d = (H.d ?? 3.3) * (low ? 1.2 : 1), e = [p[0] + Math.sin(a) * d, p[1] + (H.h ?? 0.75) + Math.sin(this.tt * 0.13) * 0.06, p[2] + Math.cos(a) * d]; g.cam.put(e, [p[0] - Math.cos(a) * k, p[1] + (H.look ?? 1.0) + (low ? -0.62 : 0), p[2] + Math.sin(a) * k], 46); const h = g.me.head(), l = e.map((v, n) => v - h[n]), n = Math.hypot(...l) || 1; g.me.look = l.map((v) => v / n); }
}

const app = new App(); if (/^(localhost|127\.|\[::1\])/.test(location.host)) window.__app = app;
await app.begin();
