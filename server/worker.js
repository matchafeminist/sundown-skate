// The server of Sundown Skate, made for Cloudflare (Workers + Durable Objects, both have a free plan).
// README.md shows how to turn it on. There is no password or key in here, and it does not need one.
import { DurableObject } from 'cloudflare:workers';
import { Room, Knocks, kindOf, mayUse } from './room.js';

const say = (text, status = 200) => new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' } });
const roomIn = (url) => { const m = /^\/r\/([\w-]{8,60})$/.exec(new URL(url).pathname); return m && kindOf(m[1]) ? m[1] : ''; };

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname === '/') return say('The Sundown Skate server is running.');
    const id = roomIn(req.url); if (!id) return say('Not found', 404);
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return say('This address is only for the game.', 426);
    if (!mayUse(req.headers.get('Origin'), env.PAGES)) return say('This page may not use the server.', 403);
    const ip = req.headers.get('CF-Connecting-IP') || 'none'; if (!(await env.GUARD.get(env.GUARD.idFromName(ip)).pass())) return say('Too many tries. Wait a minute.', 429);
    return env.ROOMS.get(env.ROOMS.idFromName(id)).fetch(req);
  },
};

export class RoomObject extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.room = null; }
  // After a nap the connections are still there, and each of them remembers who it is
  get(id) {
    if (this.room) return this.room; const quietly = (f) => { try { f(); } catch { /* that connection is gone */ } };
    this.room = new Room(id, { send: (ws, t) => quietly(() => ws.send(t)), close: (ws) => quietly(() => ws.close(1000, 'bye')), keep: (ws, k) => quietly(() => ws.serializeAttachment({ ...k, room: id })) });
    for (const ws of this.ctx.getWebSockets()) { const k = ws.deserializeAttachment(); if (k) this.room.wake(ws, k); } return this.room;
  }
  async fetch(req) {
    const room = this.get(roomIn(req.url)), pair = new WebSocketPair(), [client, server] = Object.values(pair); this.ctx.acceptWebSocket(server);
    room.open(server, new URL(req.url).searchParams.get('as') === 'host' ? 'host' : 'guest', req.headers.get('CF-Connecting-IP') || 'none'); return new Response(null, { status: 101, webSocket: client });
  }
  of(ws) { const k = this.room ? null : ws.deserializeAttachment(); return this.room || (k ? this.get(k.room) : null); }
  async webSocketMessage(ws, text) { const r = this.of(ws); if (r) r.hear(ws, text); else ws.close(1000, 'bye'); }
  async webSocketClose(ws) { const r = this.of(ws); if (r) r.shut(ws); try { ws.close(1000, 'bye'); } catch { /* closed already */ } }
  async webSocketError(ws) { const r = this.of(ws); if (r) r.shut(ws); }
}

export class Guard extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.knocks = new Knocks(); }
  async pass() { return this.knocks.pass(); }
}
