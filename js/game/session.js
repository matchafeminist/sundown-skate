// The big session: one open world for each map, for everybody who is online.
// With your own server (SERVER in config.js) the server looks after every room.
// Without one, the first skater in a room does, like the host of a party. When that one
// leaves, the skater who was there the longest takes over and the others follow. You hardly notice it.
// This file only finds the room. Skating together happens in party.js, the same way as in a party.
import { VERSION, MAX_SESSION, SERVER } from '../config.js';
import { num } from '../util.js';

export const ROOMS = 9;
// Every version of the game has its own rooms, so everybody in a room has the same tricks and maps
export const roomOf = (map, n) => `sundown-session-${VERSION.replace(/\W+/g, '-')}-${map}-${n}`;
const nap = (ms) => new Promise((y) => setTimeout(y, ms));

export class Session {
  constructor(party) { this.P = party; this.run = 0; this.stop(); this.told = {}; this.asleep = false; this.hidden = 0; this.rest = 45000; this.short = 0; this.avoid = 0; this.inAt = -1e9; this.movedAt = -1e9; }
  addr(n) { return roomOf(this.P.app.game.map.id, n); }
  // state: '' = not in it, 'look' = looking for a room, 'in', 'offline' = no internet, 'shut' = something blocks the way, 'full'
  stop() { this.run++; this.room = 0; this.state = ''; this.askT = 0; this.asking = false; this.asked = 0; this.next = 0; this.knocks = new Set(); this.heard = false; }

  // Find a room. You can already skate, all of this happens in the background.
  // first = the room to try first, wait = milliseconds to wait before, hurry = the last host did not say goodbye
  async enter(first = 1, wait = 0, hurry = false) {
    this.stop(); const run = this.run, on = () => run === this.run, order = [first]; for (let n = 1; n <= ROOMS; n++) if (n !== first) order.push(n); if (this.avoid) order.push(...order.splice(order.indexOf(this.avoid), 1)); this.state = 'look'; if (wait) await nap(wait);
    for (let turn = 1; on(); turn++) {
      let r = '', shut = false; this.state = 'look';
      for (const n of order) {
        r = await this.knock(n, on, hurry && n === first ? 3500 : 8000); if (!on()) return; if (r === 'shut') shut = true; if (r === 'offline') break;
        if (r === 'in') { this.room = n; this.state = 'in'; this.askT = 2.5; this.inAt = performance.now(); this.tell(shut && this.P.host ? 'shut' : 'in'); return; }
      }
      // nothing worked: skate alone, and try again a bit later
      this.state = r === 'offline' ? 'offline' : shut ? 'shut' : 'full'; this.tell(this.state); await nap(Math.min(60000, turn * 12000) + Math.random() * 4000);
    }
  }
  // One room: 'in', 'full', 'shut' (somebody has it, but there is no way to reach them) or 'offline'
  async knock(n, on, ms) {
    const N = this.P.net, id = this.addr(n);
    if (SERVER) {
      try { await N.link(id, ms); if (!on()) return ''; await this.P.hello(5000); return on() ? 'in' : ''; } catch (e) { return !on() ? '' : e.type === 'full' ? 'full' : e.type === 'network' ? 'offline' : 'shut'; }
    }
    for (let k = 0; k < 4; k++) {
      // Nobody there? Then this room is mine
      try { await N.claim(id); if (!on()) return ''; this.P.begin(); return 'in'; } catch (e) { if (!on()) return ''; if (e.type !== 'unavailable-id') return 'offline'; }
      try { await N.link(id, ms); if (!on()) return ''; await this.P.hello(5000); return on() ? 'in' : ''; } catch (e) {
        if (!on()) return ''; if (e.type === 'full') return 'full'; if (e.type === 'network') return 'offline'; if (e.type !== 'peer-unavailable' && e.type !== 'gone') return 'shut';
        // they left at this very moment: once more
        await nap(250 + Math.random() * 700); if (!on()) return '';
      }
    }
    return 'shut';
  }

  // The one who looked after this room is gone. clean = they said goodbye, so the room is free right away.
  // The list is in the order people came in: the first one tries first
  lost(clean) {
    this.kicked(); const P = this.P, A = [...P.P.values()], k = Math.max(0, A.filter((p) => !p.host).findIndex((p) => p.id === P.me)), n = this.room || 1; for (const p of A) if (p.host) { P.P.delete(p.id); P.forget(p.id); }
    P.away(); /* the server is there for everybody at once: do not all knock at the same moment */ if (SERVER) this.enter(n, 200 + Math.random() * 1500, true); else this.enter(n, (clean ? 600 : 100) + k * 350 + Math.random() * 60, !clean);
  }
  // Everybody in this room goes to another one
  move(n, wait) { const now = performance.now(); if (!this.P.host && now - this.movedAt < 15000) return; this.movedAt = now; this.P.away(); this.enter(n, wait); }
  // Thrown out again and again, right after coming in? Something is wrong with that room: try it last from now on
  kicked() { this.short = performance.now() - this.inAt < 5000 ? this.short + 1 : 0; if (this.short > 2) { this.avoid = this.room; this.short = 0; } }
  // Two different skaters tried to come in and could not reach this browser. Then somebody else should have the room
  deaf(peer) {
    if (this.state !== 'in' || !this.P.host || this.heard) return; this.knocks.add(peer); if (this.knocks.size < 2) return; const ms = this.rest; this.rest = Math.min(300000, ms * 2); this.P.quit(); this.tell('shut'); this.enter(1, ms); this.state = 'shut';
  }
  // The internet was gone for a moment, and somebody else has this room now
  trouble(type) { if (type !== 'unavailable-id' || this.state !== 'in' || !this.P.host) return; this.leadTo(this.room); }
  leadTo(n) { this.P.net.all({ k: 'move', n }); this.move(n, 400); }

  // About 20 times a second, also when nobody looks at the page
  tick(dt) {
    const P = this.P;
    // Nobody looks at the page: leave quietly, and come back when you do
    if (globalThis.document && document.hidden) { this.hidden += dt; if (this.hidden > 45 && !this.asleep) { this.asleep = true; P.quit(); } } else { this.hidden = 0; if (this.asleep) { this.asleep = false; this.enter(); } }
    if (SERVER) { this.down(dt); return; }
    if (this.asleep || this.state !== 'in' || !P.on || !P.host || this.asking || (this.askT -= dt) > 0) return;
    // Two small rooms should become one: ask the other rooms how many are there. The room with more skaters stays,
    // the others go there. A new room looks around first, later on only the rooms with higher numbers ask the lower ones
    const n = P.P.size, near = []; for (let k = 1; k <= Math.min(ROOMS, this.asked < 3 ? Math.max(3, this.room + 1) : this.room - 1); k++) if (k !== this.room) near.push(k);
    if (n > MAX_SESSION / 2 || (!near.length && !this.next)) { this.askT = 15; return; } const m = this.next || near[this.asked % near.length], run = this.run; this.next = 0; this.asked++; this.asking = true;
    P.net.ask(this.addr(m), { n, r: this.room }, 6000).then((a) => {
      if (run !== this.run) return; this.asking = false; this.askT = this.asked < 3 ? 0.5 : Math.min(60, 8 * (this.asked - 2)); const k = P.P.size; if (a && a.n && P.host && a.n + k <= MAX_SESSION && (a.n > k || (a.n === k && m < this.room))) this.leadTo(m);
    });
  }
  // On the server: only a few skaters in a room with a higher number? Go to a lower one as soon as there is somebody and enough place
  down(dt) {
    const P = this.P, n = P.P.size; if (this.asleep || this.state !== 'in' || !P.on || this.asking || this.room < 2 || n > MAX_SESSION / 3 || (this.askT -= dt) > 0) return; const m = 1 + (this.asked++ % (this.room - 1)), run = this.run; this.asking = true;
    P.net.ask(this.addr(m), {}, 6000).then((a) => { if (run !== this.run) return; this.asking = false; this.askT = (m === this.room - 1 ? 40 : 4) + Math.random() * 12; if (a && a.n && a.n + n <= MAX_SESSION) this.move(m, 0); });
  }
  // Another room asked, and there are more skaters than here: have a look at it soon
  hint(r, n) { if (this.state !== 'in' || r < 1 || r > ROOMS || r === this.room || n < this.P.P.size) return; this.next = r; this.askT = Math.min(this.askT, 1); }

  // ---- what you see of it: one small note, and a line under the map
  tell(k) {
    if (this.told[k] || (k !== 'in' && this.told.bad)) return; this.told[k] = true; if (k !== 'in') this.told.bad = true; const n = this.P.P.size - 1;
    /* somebody who is learning does not need that now, the line under the map says it too */ if (k === 'in' && this.P.app.save.d.learn) return; if (k === 'in') this.P.toast('The big session', { s: n > 1 ? `${n} other skaters are here` : n ? 'One other skater is here' : 'You are the first one here. Others can drop in any time', i: 'people', col: '#4fc387', ms: 3400 });
    else this.P.toast(k === 'full' ? 'The big session is full' : 'Could not reach the others', { s: k === 'offline' ? 'You skate alone for now. It keeps trying' : k === 'full' ? 'You skate alone until there is room' : 'A VPN or school wifi can block it. You skate alone for now', i: 'people', col: '#f0705a', ms: 4600 });
  }
  // The best line since they came in. Everybody tries to beat it
  get king() { let k = null; for (const p of this.P.P.values()) if (p.top >= 300 && !this.P.hidden.has(p.id) && (!k || p.top > k.top)) k = p; return this.P.P.size > 1 ? k : null; }
  view() {
    // when the host changes, the others are still on your screen: do not count them out
    const P = this.P, back = performance.now() < P.grace, n = back ? Math.max(P.P.size, P.app.game.friends.size + 1) : P.P.size, k = this.king, f = () => P.app.menu.start('friends');
    if (this.state !== 'in' && !(back && n > 1)) return { rows: [{ n: this.state === 'look' ? 'Finding skaters' : 'Skating alone', col: this.state === 'look' ? '#ffb84d' : '#a99bb0', c: this.state === 'look' ? 'wait' : '', f }] };
    return { rows: [{ n: n > 1 ? `${n} skating` : 'Just you so far', col: '#4fc387', f }, k ? { n: k.id === P.me ? 'You' : k.name, i: 'crown', v: num(k.top), f } : null].filter(Boolean) };
  }
}
