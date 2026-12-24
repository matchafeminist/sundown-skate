// Every trick is a row of numbers here. To add a trick, add a row.
// Directions: '' none, l r u d, and corners ul ur dl dr.

// ---- flips ------------------------------------------------------------------------------------------
// roll: how many times the board rolls over (+ kickflip way, - heelflip way)
// yaw: half turns it spins flat, compared to your body (+ backside, - frontside)
// wrap: goes around a foot like a baton (impossible). t: seconds. p: points. up: what a second press turns it into
export const FLIPS = {
  kickflip: { n: 'Kickflip', roll: 1, yaw: 0, t: 0.42, p: 100, up: 'dblkick' },
  heelflip: { n: 'Heelflip', roll: -1, yaw: 0, t: 0.42, p: 100, up: 'dblheel' },
  shuvit: { n: 'Pop Shuvit', roll: 0, yaw: 1, t: 0.38, p: 80, up: 'shuv360' },
  impossible: { n: 'Impossible', roll: 0, yaw: 0, wrap: 1, t: 0.52, p: 280, up: 'frontfoot' },
  hardflip: { n: 'Hardflip', roll: 1, yaw: -1, t: 0.5, p: 260, up: 'hard360' },
  inward: { n: 'Inward Heelflip', roll: -1, yaw: 1, t: 0.5, p: 260, up: 'inward360' },
  varialkick: { n: 'Varial Kickflip', roll: 1, yaw: 1, t: 0.46, p: 180, up: 'tre' },
  varialheel: { n: 'Varial Heelflip', roll: -1, yaw: -1, t: 0.46, p: 180, up: 'laser' },
  dblkick: { n: 'Double Kickflip', roll: 2, yaw: 0, t: 0.58, p: 300, up: 'triplekick' },
  dblheel: { n: 'Double Heelflip', roll: -2, yaw: 0, t: 0.58, p: 300, up: 'tripleheel' },
  shuv360: { n: '360 Shuvit', roll: 0, yaw: 2, t: 0.52, p: 220, up: 'shuv540' },
  frontfoot: { n: 'Front Foot Impossible', roll: 0, yaw: 0, wrap: -1, t: 0.6, p: 450 },
  hard360: { n: '360 Hardflip', roll: 1, yaw: -2, t: 0.62, p: 520 },
  inward360: { n: '360 Inward Heelflip', roll: -1, yaw: 2, t: 0.62, p: 520 },
  tre: { n: '360 Flip', roll: 1, yaw: 2, t: 0.56, p: 380, up: 'nightmare' },
  laser: { n: 'Laser Flip', roll: -1, yaw: -2, t: 0.6, p: 450 },
  triplekick: { n: 'Triple Kickflip', roll: 3, yaw: 0, t: 0.8, p: 700 },
  tripleheel: { n: 'Triple Heelflip', roll: -3, yaw: 0, t: 0.8, p: 700 },
  shuv540: { n: '540 Shuvit', roll: 0, yaw: 3, t: 0.7, p: 480 },
  nightmare: { n: 'Nightmare Flip', roll: 2, yaw: 2, t: 0.76, p: 800 },
};
export const FLIP_KEYS = { '': 'kickflip', l: 'kickflip', r: 'heelflip', u: 'impossible', d: 'shuvit', ul: 'hardflip', ur: 'inward', dl: 'varialkick', dr: 'varialheel' };

// ---- grabs ------------------------------------------------------------------------------------------------
// hand: f front, b back, a both. x: where along the board (-0.5 tail, 0.5 nose). side: 1 toe side, -1 heel side
// The rest shapes the body: tuck (knees), twist, tilt and pitch of the board, off: feet that leave the board
export const GRABS = {
  indy: { n: 'Indy', hand: 'b', x: 0, side: 1, tuck: 1, p: 120, up: 'stiffy' },
  melon: { n: 'Melon', hand: 'f', x: 0, side: -1, tuck: 1, p: 120, up: 'method' },
  nosegrab: { n: 'Nosegrab', hand: 'f', x: 0.46, side: 0, tuck: 0.8, pitch: -0.35, p: 130, up: 'rocket' },
  tailgrab: { n: 'Tailgrab', hand: 'b', x: -0.46, side: 0, tuck: 0.8, pitch: 0.35, p: 130, up: 'stalefish' },
  japan: { n: 'Japan Air', hand: 'f', x: 0.12, side: 1, tuck: 0.9, tilt: 0.7, arch: 0.6, p: 180, up: 'mute' },
  madonna: { n: 'Madonna', hand: 'f', x: 0.4, side: -1, tuck: 0.8, off: 'f', kick: -0.5, p: 260, up: 'judo' },
  benihana: { n: 'Benihana', hand: 'b', x: -0.46, side: 0, tuck: 0.8, off: 'b', kick: -0.6, p: 260, up: 'superman' },
  airwalk: { n: 'Airwalk', hand: 'f', x: 0.46, side: 0, tuck: 0.5, off: 'w', p: 340, up: 'christ' },
  stiffy: { n: 'Stiffy', hand: 'b', x: 0, side: 1, tuck: 0.05, tilt: 0.55, fold: 0.9, p: 220 },
  method: { n: 'Method', hand: 'f', x: 0, side: -1, tuck: 0.9, tilt: -0.95, arch: 1, p: 260 },
  rocket: { n: 'Rocket Air', hand: 'a', x: 0.46, side: 0, tuck: 0.6, pitch: 0.5, feet: 'tail', p: 260 },
  stalefish: { n: 'Stalefish', hand: 'b', x: -0.05, side: -1, tuck: 0.9, tilt: -0.35, p: 240 },
  mute: { n: 'Mute', hand: 'f', x: 0.05, side: 1, tuck: 1, twist: 0.4, p: 160 },
  judo: { n: 'Judo', hand: 'f', x: 0, side: -1, tuck: 0.8, off: 'f', kick: 0.7, p: 340 },
  superman: { n: 'Superman', hand: 'a', x: 0.1, side: 0, tuck: 0, off: 's', p: 600 },
  christ: { n: 'Christ Air', hand: 'f', x: 0, side: 1, tuck: 0, off: 'c', p: 700 },
};
export const GRAB_KEYS = { '': 'indy', l: 'melon', r: 'indy', u: 'nosegrab', d: 'tailgrab', ul: 'japan', ur: 'madonna', dl: 'benihana', dr: 'airwalk' };

// ---- grinds and slides ----------------------------------------------------------------------------------------
// yaw, pitch, roll: how the board sits (yaw 90 is a slide. flip = 1 means the angle follows the side you came from)
// at: what touches. 0 both trucks or the middle, 1 front truck, -1 back truck, 2 nose, -2 tail
// h: 't' trucks on the rail, 'd' the wood on the rail. bal: how hard it is to balance
export const GRINDS = {
  fifty: { n: '50-50', yaw: 0, pitch: 0, roll: 0, at: 0, h: 't', p: 60, bal: 0.75, up: 'darkslide' },
  five0: { n: '5-0', yaw: 0, pitch: 13, roll: 0, at: -1, h: 't', p: 90, bal: 1, up: 'suski' },
  nosegrind: { n: 'Nosegrind', yaw: 0, pitch: -13, roll: 0, at: 1, h: 't', p: 110, bal: 1.1, up: 'crail' },
  noseslide: { n: 'Noseslide', yaw: 90, pitch: 0, roll: 0, at: 2, h: 'd', p: 90, bal: 0.8, up: 'noseblunt' },
  tailslide: { n: 'Tailslide', yaw: -90, pitch: 0, roll: 0, at: -2, h: 'd', p: 130, bal: 0.95, up: 'bluntslide' },
  crooked: { n: 'Crooked Grind', yaw: 24, pitch: -12, roll: 0, at: 1, h: 't', p: 140, bal: 1.1, up: 'willy' },
  overcrook: { n: 'Overcrook', yaw: -24, pitch: -12, roll: 0, at: 1, h: 't', p: 160, bal: 1.15, up: 'overwilly' },
  smith: { n: 'Smith Grind', yaw: -14, pitch: -9, roll: 14, at: -1, h: 't', p: 150, bal: 1.1, up: 'suski' },
  feeble: { n: 'Feeble Grind', yaw: 14, pitch: -7, roll: -10, at: -1, h: 't', p: 140, bal: 1.05, up: 'salad' },
  boardslide: { n: 'Boardslide', yaw: 90, pitch: 0, roll: 0, at: 0, h: 'd', p: 90, bal: 0.8 },
  lipslide: { n: 'Lipslide', yaw: -90, pitch: 0, roll: 0, at: 0, h: 'd', p: 130, bal: 0.9 },
  darkslide: { n: 'Darkslide', yaw: 90, pitch: 0, roll: 180, at: 0, h: 'd', p: 500, bal: 1.5 },
  suski: { n: 'Suski Grind', yaw: -13, pitch: 10, roll: 0, at: -1, h: 't', p: 170, bal: 1.2 },
  salad: { n: 'Salad Grind', yaw: 15, pitch: 10, roll: 0, at: -1, h: 't', p: 180, bal: 1.2 },
  willy: { n: 'Willy Grind', yaw: 13, pitch: 8, roll: 8, at: 1, h: 't', p: 190, bal: 1.25 },
  overwilly: { n: 'Overwilly', yaw: -13, pitch: 8, roll: -8, at: 1, h: 't', p: 200, bal: 1.3 },
  crail: { n: 'Crail Slide', yaw: -90, pitch: 0, roll: 0, at: -2, h: 'd', p: 320, bal: 1.2, hand: 'nose' },
  bluntslide: { n: 'Bluntslide', yaw: -90, pitch: 42, roll: 0, at: -2, h: 'd', p: 300, bal: 1.3 },
  noseblunt: { n: 'Noseblunt Slide', yaw: 90, pitch: -42, roll: 0, at: 2, h: 'd', p: 380, bal: 1.4 },
};
export const GRIND_KEYS = { '': 'fifty', l: 'noseslide', r: 'tailslide', u: 'nosegrind', d: 'five0', ul: 'overcrook', ur: 'crooked', dl: 'feeble', dr: 'smith' };

// ---- standing on top of a ramp ------------------------------------------------------------------------------------
// out: you roll back in forwards (1) or backwards (-1)
export const LIPS = {
  axle: { n: 'Axle Stall', yaw: 90, pitch: 0, at: 0, p: 80, out: 1 },
  rock: { n: 'Rock to Fakie', yaw: 0, pitch: 0, at: 0.5, p: 60, out: -1 },
  tail: { n: 'Tail Stall', yaw: 180, pitch: 20, at: -2, p: 90, out: 1 },
  nose: { n: 'Nose Stall', yaw: 0, pitch: -20, at: 2, p: 110, out: -1 },
  smithst: { n: 'Smith Stall', yaw: 100, pitch: -8, at: -1, p: 150, out: 1 },
  feeblest: { n: 'Feeble Stall', yaw: 75, pitch: 0, at: -1, p: 140, out: 1 },
  disaster: { n: 'Disaster', yaw: 180, pitch: 0, at: 0, p: 200, out: 1 },
  blunt: { n: 'Blunt to Fakie', yaw: 0, pitch: 55, at: -2, p: 250, out: -1 },
  noseblunt: { n: 'Noseblunt Stall', yaw: 180, pitch: -55, at: 2, p: 320, out: 1 },
  invert: { n: 'Handplant', plant: 1, p: 350, out: -1 },
  eggplant: { n: 'Eggplant', plant: 1, front: 1, p: 420, out: 1 },
};
export const LIP_KEYS = { '': 'axle', u: 'rock', d: 'tail', l: 'smithst', r: 'feeblest', ul: 'nose', ur: 'disaster', dl: 'blunt', dr: 'noseblunt' };

// ---- the rest ---------------------------------------------------------------------------------------------------------
export const MORE = {
  ollie: { n: 'Ollie', p: 20 }, nollie: { n: 'Nollie', p: 40 }, manual: { n: 'Manual', p: 50 }, nosemanual: { n: 'Nose Manual', p: 80 }, revert: { n: 'Revert', p: 40 }, dropin: { n: 'Drop In', p: 40 }, wallride: { n: 'Wallride', p: 150 }, wallie: { n: 'Wallie', p: 90 },
  boneless: { n: 'Boneless', p: 120 }, nocomply: { n: 'No Comply', p: 140 }, hippy: { n: 'Hippy Jump', p: 160 }, fastplant: { n: 'Fastplant', p: 150 },
};
export const PLANT_KEYS = { '': 'boneless', d: 'nocomply', u: 'hippy', l: 'boneless', r: 'boneless', ul: 'fastplant', ur: 'fastplant', dl: 'nocomply', dr: 'nocomply' };

export const dirOf = (x, y) => { const h = x < -0.42 ? 'l' : x > 0.42 ? 'r' : '', v = y > 0.42 ? 'u' : y < -0.42 ? 'd' : ''; return v + h; };

// ---- naming ------------------------------------------------------------------------------------------------------------------
const SPIN_PTS = { 180: 60, 360: 220, 540: 520, 720: 1000, 900: 2500, 1080: 5000, 1260: 9000 };
// Special names for a flip together with a body turn in the same direction as the board.
const BIG = { 'shuvit180': 'Bigspin', 'shuv360180': 'Biggerspin', 'varialkick180': 'Big Flip', 'varialheel180': 'Big Heelflip', 'tre180': 'Bigger Flip', 'shuvit360': 'Gazelle Spin', 'varialkick360': 'Gazelle Flip' };
// a: { flips: [{id, late}], grabs: [{id, t}], spin (degrees), fs (true frontside), stance, h (height above the lip, for ramps), plant, vert }
export function nameAir(a) {
  const turn = Math.round(Math.abs(a.spin) / 180) * 180, side = a.fs ? 'Frontside' : 'Backside', flips = a.flips || [], grabs = (a.grabs || []).slice(), first = flips[0]; let words = [], pts = 0, done = false;
  if (a.plant) { words.push(MORE[a.plant].n); pts += MORE[a.plant].p; }
  for (const f of flips) pts += FLIPS[f.id].p * (f.late ? 1.4 : 1);
  for (const g of grabs) pts += GRABS[g.id].p * (0.6 + Math.min(1.6, g.t * 1.1));
  if (turn && !(a.vert && turn === 180)) pts += SPIN_PTS[Math.min(1260, turn)] || 0;
  if (a.vert) { // on ramps every normal air turns you around, so only bigger spins count
    if (turn >= 360) words.push(turn === 900 ? 'The 900' : `${side} ${turn}`); if (turn === 540 && grabs[0] && grabs[0].id === 'mute') { words = ['McTwist']; pts += 200; grabs.shift(); }
    done = true; flips.forEach((f) => words.push((f.late ? 'Late ' : '') + FLIPS[f.id].n)); if (turn === 0 && (flips.length || grabs.length)) a = { ...a, tail: ' to Fakie' };
  } else if (first && turn && !a.fs && BIG[first.id + turn]) { words.push(BIG[first.id + turn]); done = true; pts += 60; } else if (first && turn === 180 && (first.id === 'kickflip' || first.id === 'heelflip')) { words.push(`${side} ${first.id === 'kickflip' ? 'Flip' : 'Heelflip'}`); done = true; }
  if (turn && !done) {
    if (a.stance === 'Fakie' && turn === 180 && !first && !grabs.length) { words.push(`Half Cab`); a = { ...a, stance: '' }; } else if (a.stance === 'Fakie' && turn === 360 && !first && !grabs.length) { words.push('Caballerial'); a = { ...a, stance: '' }; } else if (turn === 900) words.push('The 900'); else words.push(`${side} ${turn}`);
  }
  if (!a.vert) flips.forEach((f, i) => { if (i === 0 && done) return; words.push((f.late ? 'Late ' : '') + FLIPS[f.id].n); });
  for (const g of grabs) words.push(GRABS[g.id].n);
  if (!words.length) { if (a.vert) { words.push(turn ? `${side} Air` : 'Air to Fakie'); pts += 40; } else { words.push(a.stance === 'Nollie' ? 'Nollie' : 'Ollie'); pts += 20; a = { ...a, stance: a.stance === 'Nollie' ? '' : a.stance }; } }
  if (a.h > 0.4) pts += Math.round(a.h * 90);
  const k = { Nollie: 1.2, Fakie: 1.1, Switch: 1.3 }[a.stance] || 1;
  return { n: (a.stance ? a.stance + ' ' : '') + words.join(' ') + (a.tail || ''), p: Math.round((pts * k) / 5) * 5 };
}
