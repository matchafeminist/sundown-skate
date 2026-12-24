// One skater on the screen: the little person, the board and the pose they are in.
import { Person } from '../gfx/person.js';
import { Board } from '../gfx/board.js';
import { Pose } from '../skate/pose.js';
import { V } from '../util.js';

const fine = (J) => { let n = 0; for (let i = 0; i < J.length; i++) n += J[i]; return Number.isFinite(n); };
export class Rider {
  constructor(stage, look, board) { this.person = new Person(stage, look); this.board = new Board(stage, board); this.pose = new Pose(); this.roll = 0; this.on = true; this.look = null; }
  wear(look, board) { if (look) this.person.wear(look); if (board) this.board.wear(board); }
  // s = a Skater, or a friend's Ghost
  // One broken number must never stop the whole game: then the pose starts fresh
  update(s, dt) { this.pose.update(s, dt, this.look); if (!fine(this.pose.J)) { this.pose = new Pose(); this.pose.update(s, dt, this.look); if (!fine(this.pose.J)) { this.pose = new Pose(); return; } } if (s.mode === 'ride' || s.mode === 'air') this.roll += V.dot(s.v, s.f) * dt * 30; this.draw(); }
  draw() { const P = this.pose; this.person.set(P.J, P.mood); this.board.set(P.board.p, P.board.q, this.roll); }
  // Show a remembered moment (for replays)
  still(J, b, mood) { this.person.set(J, mood); this.board.set([b[0], b[1], b[2]], [b[3], b[4], b[5], b[6]], b[7]); }
  show(on) { if (on === this.on) return; this.on = on; this.person.show(on); this.board.show(on); }
  // For the lessons: how see-through (0 to 1), and a pose that does not remember the last one
  alpha(a) { this.person.ghost(a); this.board.ghost(a); }
  fresh() { this.pose = new Pose(); this.roll = 0; }
  head() { const J = this.pose.J; return [J[8], J[9], J[10]]; }
  free() { this.person.free(); this.board.free(); }
}
