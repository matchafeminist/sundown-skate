// All clothes: tops, pants, shoes and extras. Every piece is one row, and the code below sews it together.
import * as THREE from 'three';
import { ball, cyl, ring, rbox, pill } from './geo.js';
import { HIPS, HEAD, HANDS, FEET, CHEST, ARMS, LEGS, BODY, CLOAK, C, F } from './parts.js';
import { TAU, PI, clamp, lerp } from '../util.js';

const FRONT = -PI / 2, BACK = PI / 2, bump = (x) => Math.exp(-x * x);
// What cloth is made of, as a number for the drawing code
const MAT = { cotton: 0, knit: 1, cord: 2, fuzz: 3, satin: 4, nylon: 5, denim: 6, leather: 7, argyle: 8 };
// The invented brands
export const BRANDS = { hog: 'Hogball', hommie: 'Slim Hommie', eight: 'Number (E)ight', drama: 'Drama Queen', moln: 'Moln Studios', val: 'Valendiaga', deal: 'Superme', otter: 'GATOR', nie: 'Maison Niemand', curbrat: 'Curb Rat', nitebus: 'Nitebus', costa: 'Costa Lenta', nana: 'Nana Knit Club', sundown: 'Sundown Club' };
// One line about each, for the shop
export const ABOUT = { moln: 'Washed, faded and very quiet', val: 'Huge, black and far too serious', deal: 'A price sticker on everything', otter: 'Camo that looks back at you', nie: 'Nobody knows who made it', curbrat: 'Made for falling down', nitebus: 'For the way home at 3 a.m.', costa: 'Always on holiday', nana: 'Knitted by Nana herself', sundown: 'The home team', hog: 'Never passes. Very blassic', hommie: 'So slim you have to lie down', eight: 'You would not get it', drama: 'Looks thrifted. Was not' };

// ---- tops --------------------------------------------------------------------------------------------------------
// sl = sleeves (0 to 1), w = how wide, hem = how far down (smaller is longer), neck, mat, art = pictures (front, back), as = their size
// The colors and versions of everything from the shop are in versions.js. p = price, b = brand. pat = a pattern it always has
export const TOPS = {
  tee: { n: 'T-shirt', sl: 0.44, w: 1.03 },
  longtee: { n: 'Long sleeve', sl: 0.95, w: 1.02 },
  henley: { n: 'Henley', sl: 0.95, w: 1.02, neck: 'henley' },
  layered: { n: 'Tee over long sleeve', sl: 0.44, w: 1.06, under: 1 },
  polo: { n: 'Polo', sl: 0.44, w: 1.03, neck: 'polo' },
  hoodie: { n: 'Hoodie', sl: 0.95, w: 1.1, hood: 1, rib: 1, pouch: 1 },
  hoodup: { n: 'Hood up', sl: 0.95, w: 1.1, hood: 2, rib: 1, pouch: 1 },
  ziphood: { n: 'Zip hoodie', sl: 0.95, w: 1.1, hood: 1, rib: 1, zip: 1 },
  sweater: { n: 'Sweater', sl: 0.95, w: 1.08, rib: 1, mat: 'knit' },
  flannel: { n: 'Flannel', sl: 0.95, w: 1.07, neck: 'shirt', open: 1 },
  varsity: { n: 'Varsity', sl: 0.95, w: 1.1, rib: 1, two: 1, neck: 'band', snaps: 1, stripe: 1 },
  puffer: { n: 'Puffer', sl: 0.94, w: 1.2, puff: 1, neck: 'puff', zip: 1 },
  tank: { n: 'Tank top', sl: 0, w: 0.98, neck: 'none' },
  jersey: { n: 'Jersey', sl: 0.56, w: 1.12, neck: 'v', trim: 1 },
  vest: { n: 'Vest', sl: 0.44, w: 1.16, puff: 1, two: 1, neck: 'puff', zip: 1 },
  overall: { n: 'Overalls', sl: 0.44, w: 1.02, bib: 1 },
  // from the shop
  suntee: { n: 'Sunset club tee', b: 'sundown', p: 120, sl: 0.46, w: 1.06, art: ['sunset', 'sunback'], as: [0.082, 0.112] },
  sunhood: { n: 'Till sundown hoodie', b: 'sundown', p: 280, sl: 0.95, w: 1.12, hood: 1, rib: 1, pouch: 1, art: ['sunsmall', 'sunback'], as: [0.03, 0.108], at: [0.055, 0.045, -0.02] },
  rattee: { n: 'Rat pack tee', b: 'curbrat', p: 160, sl: 0.5, w: 1.1, art: ['ratword', 'ratbig'], as: [0.075, 0.115], at: [0, 0.03] },
  ratlong: { n: 'Gutter long sleeve', b: 'curbrat', p: 240, sl: 0.96, w: 1.09, art: ['rat', 'cheese'], as: [0.085, 0.105], arms: 1 },
  rathood: { n: 'Cheese hoodie', b: 'curbrat', p: 380, sl: 0.95, w: 1.14, hood: 1, rib: 1, pouch: 1, art: ['cheese', 'ratbig'], as: [0.08, 0.108], at: [0, 0.01, -0.02] },
  molnlong: { n: 'Logo long sleeve', mono: 1, b: 'moln', p: 380, sl: 0.99, w: 1.1, wash: 2, art: ['molnstamp', ''], as: [0.122, 0.05], at: [0, 0.03] },
  pebtee: { n: 'Faded logo tee', mono: 1, b: 'moln', p: 220, sl: 0.52, w: 1.12, wash: 2, art: ['molnsmall', 'molnback'], as: [0.1, 0.1], at: [0, 0.055] },
  pebhen: { n: 'Faded henley', mono: 1, b: 'moln', p: 260, sl: 0.96, w: 1.06, neck: 'henley', wash: 2, art: ['', 'molnsmall'], as: [0.05, 0.05], at: [0, 0, 0.12] },
  pebsweat: { n: 'Cloud patch sweatshirt', b: 'moln', p: 360, sl: 0.96, w: 1.14, rib: 1, wash: 0.5, art: ['patch', ''], as: [0.046, 0.05], at: [0, 0.05] },
  pebknit: { n: 'Striped mohair sweater', b: 'moln', p: 480, sl: 0.98, w: 1.14, rib: 1, mat: 'fuzz', pat: 1 },
  pebdenim: { n: 'Washed denim jacket', b: 'moln', p: 620, sl: 0.95, w: 1.13, neck: 'shirt', mat: 'denim', wash: 1, buttons: 5, chest: 2, hem: 0.03, band: 1, art: ['', 'molnback'], as: [0.05, 0.09] },
  valhood: { n: 'Oversized logo hoodie', mono: 1, b: 'val', p: 680, sl: 1, w: 1.27, hood: 1, rib: 1, pouch: 1, art: ['val', 'valback'], as: [0.105, 0.125], at: [0, -0.022, -0.01] },
  valup: { n: 'Washed hood-up hoodie', mono: 1, b: 'val', p: 720, sl: 1, w: 1.25, hood: 2, rib: 1, pouch: 1, wash: 2, art: ['', 'valback'], as: [0.05, 0.115], at: [0, 0, -0.01] },
  valpuff: { n: 'Off-shoulder puffer', b: 'val', p: 880, sl: 0.97, w: 1.4, puff: 1, neck: 'puff', zip: 1, shine: 0.35 },
  valfc: { n: 'Valendiaga FC jersey', b: 'val', p: 440, sl: 0.6, w: 1.2, neck: 'v', trim: 1, mat: 'satin', pat: 14, art: ['crest', 'valten'], as: [0.036, 0.11], at: [0.06, 0.05, 0.01] },
  dealtee: { n: 'Box logo tee', mono: 1, b: 'deal', p: 260, sl: 0.48, w: 1.08, art: ['deal', ''], as: [0.104, 0.05], at: [0, 0.045] },
  dealhood: { n: 'Box logo hoodie', mono: 1, b: 'deal', p: 560, sl: 0.96, w: 1.15, hood: 1, rib: 1, pouch: 1, art: ['deal', ''], as: [0.1, 0.05], at: [0, -0.022] },
  dealnana: { n: 'Photo tee', mono: 1, b: 'deal', p: 300, sl: 0.48, w: 1.08, art: ['nanaphoto', ''], as: [0.112, 0.05], at: [0, 0.0] },
  dealgame: { n: 'Football jersey', b: 'deal', p: 420, sl: 0.62, w: 1.2, neck: 'v', trim: 1, mat: 'nylon', arms: 1, art: ['dealten', 'dealten'], as: [0.088, 0.105], at: [0, 0.018] },
  dealshell: { n: 'Mountain shell jacket', b: 'deal', p: 640, sl: 0.95, w: 1.2, neck: 'stand', mat: 'nylon', zip: 1, block: 1, chest: 2, art: ['', 'deal'], as: [0.05, 0.075], at: [0, 0, -0.02] },
  deallong: { n: 'Box logo long sleeve', mono: 1, b: 'deal', p: 320, sl: 0.96, w: 1.09, arms: 1, art: ['deal', 'dealback'], as: [0.045, 0.108], at: [0.05, 0.05] },
  otterhood: { n: 'Full zip gator hoodie', b: 'otter', p: 850, sl: 0.96, w: 1.16, hood: 2, face: 'otter', rib: 1, zip: 1, pat: 13, art: ['', ''], as: [0.05, 0.1] },
  ottercol: { n: 'College tee', mono: 1, b: 'otter', p: 260, sl: 0.48, w: 1.1, art: ['ottercol', ''], as: [0.1, 0.05], at: [0, 0.028] },
  niepaint: { n: 'Painted denim jacket', b: 'nie', p: 780, sl: 0.95, w: 1.14, neck: 'shirt', mat: 'denim', wash: 3, buttons: 5, chest: 2, hem: 0.03, band: 1, art: ['', 'blank'], as: [0.05, 0.042], at: [0, 0, 0.13] },
  nieknit: { n: 'Knit crewneck', b: 'nie', p: 460, sl: 0.99, w: 1.12, rib: 1, mat: 'knit', art: ['', 'blank'], as: [0.05, 0.042], at: [0, 0, 0.13] },
  nietee: { n: 'Inside out tee', b: 'nie', p: 240, sl: 0.5, w: 1.08, trim: 1, art: ['', 'blank'], as: [0.05, 0.045], at: [0, 0, 0.12] },
  nieduvet: { n: 'Duvet coat', b: 'nie', p: 900, sl: 0.97, w: 1.36, puff: 1, neck: 'puff', snaps: 1, art: ['', ''], as: [0.05, 0.05] },
  ottertee: { n: 'Gator head tee', mono: 1, b: 'otter', p: 280, sl: 0.48, w: 1.1, art: ['otterword', ''], as: [0.095, 0.05], at: [0, 0.02] },
  ringer: { n: 'Route 9 ringer', b: 'nitebus', p: 180, sl: 0.44, w: 1.04, trim: 1, art: ['nine', ''], as: [0.05, 0.05], at: [0, 0.03] },
  nitelong: { n: 'Timetable long sleeve', b: 'nitebus', p: 260, sl: 0.96, w: 1.08, art: ['nine', 'route'], as: [0.03, 0.108], at: [0.055, 0.045], arms: 1 },
  niteshell: { n: 'Rain shell', b: 'nitebus', p: 540, sl: 0.95, w: 1.16, neck: 'stand', mat: 'nylon', zip: 1, block: 1, art: ['', 'bus'], as: [0.05, 0.08] },
  nitepuff: { n: 'Last bus puffer', b: 'nitebus', p: 720, sl: 0.94, w: 1.27, puff: 1, neck: 'puff', zip: 1, block: 1, shine: 0.3 },
  track: { n: 'Track jacket', b: 'nitebus', p: 360, sl: 0.95, w: 1.07, neck: 'stand', mat: 'satin', zip: 1, rib: 1, stripe: 2, art: ['', 'nine'], as: [0.05, 0.07] },
  resort: { n: 'Sunset resort shirt', b: 'costa', p: 420, sl: 0.52, w: 1.14, neck: 'camp', mat: 'satin', buttons: 4, pat: 11 },
  knitpolo: { n: 'Riviera knit polo', b: 'costa', p: 340, sl: 0.5, w: 1.06, neck: 'polo', mat: 'knit', rib: 1, trim: 1, art: ['sunsmall', ''], as: [0.02, 0.05], at: [0.055, 0.05] },
  rugby: { n: 'Sunday rugby', b: 'costa', p: 320, sl: 0.95, w: 1.12, neck: 'polo', white: 1, pat: 12 },
  cardi: { n: "Nana's cardigan", b: 'nana', p: 460, sl: 0.96, w: 1.14, neck: 'vee', rib: 1, mat: 'knit', open: 1, buttons: 4, art: ['', 'nana'], as: [0.05, 0.06] },
  argyle: { n: 'Argyle vest', b: 'nana', p: 380, sl: 0.94, w: 1.07, two: 2, neck: 'v', rib: 1, mat: 'argyle' },
  work: { n: 'Work jacket', b: 'curbrat', p: 400, sl: 0.95, w: 1.14, neck: 'shirt', zip: 1, chest: 2, band: 1, hem: 0.03, art: ['', 'ratword'], as: [0.05, 0.09] },
  moto: { n: 'Leather jacket', b: 'nitebus', p: 900, sl: 0.95, w: 1.09, neck: 'moto', mat: 'leather', zip: 2, band: 1, hem: 0.05, shine: 0.55 },
  // ballhog: looks normal, but the people who know, know
  hogtee: { n: 'Hogball tee', b: 'hog', p: 220, sl: 0.5, w: 1.1, mono: 1, art: ['hogtee', ''], as: [0.158, 0.05], at: [0, -0.016] },
  blassic: { n: 'Blassic archive tee', b: 'hog', p: 200, sl: 0.5, w: 1.1, mono: 1, wash: 2, art: ['blassic', 'hogback'], as: [0.14, 0.125], at: [0, 0.006] },
  hoghood: { n: 'No pass hoodie', b: 'hog', p: 420, sl: 0.96, w: 1.16, mono: 1, hood: 1, rib: 1, pouch: 1, wash: 0.6, art: ['hogsmall', 'hogback'], as: [0.094, 0.112], at: [0, -0.012, -0.045] },
  hogjersey: { n: 'Retro band jersey', b: 'hog', p: 360, sl: 0.54, w: 1.1, neck: 'v', trim: 1, mat: 'satin', pat: 16, art: ['hogband', 'hogten'], as: [0.15, 0.115], at: [0, -0.019, -0.008] },
  hommiesweat: { n: 'University sweatshirt', b: 'hommie', p: 420, sl: 0.97, w: 1.04, rib: 1, mono: 1, wash: 0.7, art: ['hommie', ''], as: [0.142, 0.05], at: [0, -0.002] },
  grunge: { n: 'Grunge flannel', b: 'hommie', p: 460, sl: 0.97, w: 1.05, neck: 'shirt', open: 1, chest: 2, pat: 2, buttons: 5 },
  teddy: { n: 'Teddy jacket', b: 'hommie', p: 780, sl: 0.95, w: 1.05, rib: 1, two: 1, neck: 'band', snaps: 1, mat: 'fuzz', art: ['', 'hommiestar'], as: [0.05, 0.1] },
  slimmoto: { n: 'Skinny biker jacket', b: 'hommie', p: 900, sl: 0.97, w: 1.0, neck: 'moto', mat: 'leather', zip: 2, band: 1, hem: 0.06, shine: 0.7 },
  moptop: { n: 'Striped portrait long sleeve', b: 'eight', p: 380, sl: 0.97, w: 1.06, pat: 1, art: ['moptop', ''], as: [0.14, 0.05], at: [0, -0.016] },
  deepv: { n: 'Deep V tee', b: 'eight', p: 260, sl: 0.47, w: 1.04, mono: 1, neck: 'vee', deep: 1, wash: 1, art: ['', 'eight'], as: [0.05, 0.1], at: [0, 0, 0.03] },
  skullzip: { n: 'Last tour zip hoodie', b: 'eight', p: 520, sl: 0.97, w: 1.1, mono: 1, hood: 1, rib: 1, zip: 1, wash: 2, art: ['', 'eightskull'], as: [0.05, 0.122], at: [0, 0, -0.02] },
  grungecardi: { n: 'Unplugged cardigan', b: 'eight', p: 560, sl: 0.98, w: 1.14, neck: 'vee', rib: 1, mat: 'fuzz', open: 1, buttons: 4 },
  collage: { n: 'Torn poster tee', b: 'drama', p: 300, sl: 0.5, w: 1.1, mono: 1, art: ['collage', 'drama'], as: [0.14, 0.115], at: [0, -0.018, 0.0] },
  dramahood: { n: 'Cry skate repeat hoodie', b: 'drama', p: 440, sl: 0.97, w: 1.14, mono: 1, hood: 1, rib: 1, pouch: 1, art: ['drama', 'dramaback'], as: [0.104, 0.112], at: [0, -0.034, -0.045] },
};
// Half width and half depth of the body, from the hips (0) to the neck (1)
const TORSO = [[0.14, 0.144, 0.118], [0.3, 0.142, 0.114], [0.46, 0.144, 0.112], [0.6, 0.15, 0.111], [0.72, 0.156, 0.108], [0.81, 0.159, 0.101], [0.88, 0.15, 0.091], [0.935, 0.12, 0.08], [0.98, 0.085, 0.069], [1.015, 0.064, 0.06]];

function sleeve(b, i, T, pal, sl, q, { flag = F.sleeve, thick = 0, cuff = null } = {}) {
  const L = ARMS[i], k = (r) => r * q + thick, long = sl > 0.8, open = long ? 1 : 1 + 0.1 * Math.max(0, T.w - 1);
  const P = long ? [[-0.145, 0.002], [-0.135, 0.022], [-0.105, 0.04], [-0.06, 0.053], [0, 0.0605], [0.08, 0.064], [0.18, 0.064], [0.34, 0.06], [0.5, 0.0585], [0.66, 0.057], [0.78, 0.058], [0.86, 0.058], [0.895, T.rib || T.band ? 0.047 : 0.053], [sl, T.rib || T.band ? 0.045 : 0.051], [sl + 0.004, 0.043], [sl - 0.03, 0.036]]
    : [[-0.145, 0.002], [-0.135, 0.022], [-0.105, 0.04], [-0.06, 0.053], [0, 0.061], [0.08, 0.0655], [0.17, 0.0665], [sl * 0.7, 0.0675 * open], [sl - 0.012, 0.0705 * open], [sl, 0.0695 * open], [sl - 0.004, 0.064 * open], [sl - 0.06, 0.048]];
  // little folds in the crook of the arm and above the cuff
  const fold = T.puff && flag === F.puff ? (a, t) => 1 + 0.085 * Math.abs(Math.sin(t * 15)) - 0.03 : long ? (a, t) => 1 + 0.022 * Math.sin(t * 62 + Math.sin(a) * 1.4) * (bump((t - 0.5) / 0.13) + 1.3 * bump((t - 0.83) / 0.07)) : null;
  const fine = T.puff && flag === F.puff ? P.flatMap((p, j) => (j > 3 && j < P.length - 3 ? [p, [(p[0] + P[j + 1][0]) / 2, (p[1] + P[j + 1][1]) / 2]] : [p])) : P; b.limb(L, fine.map(([t, r]) => [t, k(r)]), pal, { len: 0.4, seg: 18, flag, f: fold, shine: T.shine || 0 });
  if (cuff !== null) b.limb(L, [[0.868, 0.036], [0.872, 0.05 * q], [0.915, 0.0505 * q], [0.955, 0.048 * q], [0.962, 0.045 * q], [0.95, 0.032]], cuff, { len: 0.4, seg: 18, flag: F.knit, over: true });
}
const flap = (b, s, P, pal, flag) => b.grid(CHEST, 6, 6, (u, v) => { const e = u < 0.01 || u > 0.99 || v < 0.01 || v > 0.99, a = P(u, v); return [s * a[0], a[1], a[2] + (e ? -0.004 : 0.003)]; }, { pal, flag, both: true, out: [0, -0.03, -0.05] });

function neck(b, T, w, pal2) {
  const N = T.neck || (T.hood ? 'hood' : 'crew'), A = (a, r, y, d = 0.93) => [Math.sin(a) * r, y, Math.cos(a) * r * d + 0.003];
  const loop = (R, pal, flag, dip = 0) => b.grid(CHEST, 30, R.length - 1, (u, v) => { const a = u * TAU, [r, y] = R[Math.round(v * (R.length - 1))], f = Math.max(0, Math.cos(a)); return A(a, r + f * dip * 0.25, y - f * f * f * dip); }, { wrap: true, pal, flag, out: [0, -0.02, 0] });
  const crew = (pal, dip = 0.012) => loop([[0.055, -0.006], [0.062, 0.01], [0.069, 0.014], [0.077, 0.006], [0.083, -0.012], [0.082, -0.022]], pal, F.knit, dip);
  if (N === 'crew' || N === 'henley') crew(T.mat === 'fuzz' || T.mat === 'knit' ? C.top : pal2);
  if (N === 'band') loop([[0.054, 0.0], [0.06, 0.026], [0.068, 0.031], [0.079, 0.022], [0.087, -0.01], [0.086, -0.024]], C.top2, F.knit, 0.006);
  if (N === 'stand') loop([[0.054, 0.0], [0.063, 0.043], [0.069, 0.047], [0.076, 0.042], [0.083, 0.008], [0.09, -0.022]], C.top, F.cloth, 0.004);
  if (N === 'puff') { const p = T.two ? C.top2 : C.top; loop([[0.056, 0.0], [0.062, 0.04], [0.074, 0.05], [0.09, 0.043], [0.096, 0.026], [0.09, 0.012], [0.101, 0.002], [0.108, -0.016], [0.1, -0.034]], p, F.puff, 0); }
  if (N === 'v' || N === 'vee') { const d = N === 'vee' ? 0.17 : 0.062, t = 0.0105; for (const s of [-1, 1]) b.rope(CHEST, [[0, 0.017, -0.066], [s * 0.045, 0.016, -0.05], [s * 0.071, 0.008, -0.002], [s * 0.056, -0.012, 0.055], [s * 0.026, -0.012 - d * 0.6, 0.083 * w + d * 0.12], [0, -0.016 - d, 0.095 * w + d * 0.08]], t, T.mono ? C.top : C.top2, { n: 18, seg: 7, flat: 0.55, flag: T.deep ? F.cloth : F.knit, mid: [0, -0.05, 0] }); }
  if (N === 'shirt' || N === 'polo' || N === 'camp' || N === 'moto') {
    const p = T.white ? C.white : N === 'polo' && T.trim ? C.top2 : C.top, wide = N === 'camp' ? 1.25 : N === 'moto' ? 1.3 : 1, fl = N === 'polo' && T.mat !== 'knit' ? F.cloth : T.mat === 'knit' ? F.knit : F.cloth;
    b.grid(CHEST, 26, 8, (u, v) => { const a = (u - 0.5) * 2 * 2.72 + PI, q = Math.abs(u - 0.5) * 2, k = v < 0.4 ? v / 0.4 : 1, m = v > 0.4 ? (v - 0.4) / 0.6 : 0, tip = q ** 5, r = 0.057 + 0.011 * k + m * (0.032 + 0.022 * tip) * wide, y = -0.002 + 0.034 * k * (1 - tip * 0.35) - m * (0.034 + 0.034 * tip * wide); return [Math.sin(a) * r * (1 + 0.1 * m), y - q * q * 0.012, Math.cos(a) * r * 0.95 + 0.002 + m * tip * 0.016]; }, { pal: p, flag: fl, shine: T.shine || 0, both: true, out: [0, -0.02, 0] });
    if (N === 'moto') for (const s of [-1, 1]) flap(b, s, (u, v) => [0.022 + u * 0.062 * (1 - v * 0.75), -0.028 - v * 0.088, 0.083 * w + v * 0.022 - u * 0.012], C.top, F.cloth);
  }
}
// The hood when it hangs down: a thick collar that gets big behind the neck
const hoodDown = (b) => b.grid(CHEST, 30, 14, (u, v) => { const a = u * TAU, k = (1 - Math.cos(a)) / 2, w = v * TAU, m = k ** 1.4, r = 0.079 + 0.026 * m, t = 0.021 + 0.026 * m, c = Math.cos(w), s = Math.sin(w), low = s < 0 ? 1 + 1.35 * m * m : 1; return [Math.sin(a) * (r + c * t) * 1.06, -0.004 + 0.012 * m + s * t * low * 0.95 - (1 - k) ** 6 * 0.022, Math.cos(a) * (r + c * t) - 0.006 - m * 0.006]; }, { wrap: true, pal: C.top, flag: F.cloth });
const hoodUp = (b) => {
  // the outside, and the lining on the inside: without it you could look through the hood next to the face
  const shell = (r, e0) => (u, v) => { const a = u * TAU, e = e0 + v * (PI - e0), x = Math.sin(a), y = Math.cos(a), s = Math.sin(e) * r, back = clamp((e - 1.6) / 1.5), k = 1 - 0.1 * clamp(-y) * Math.sin(e), q = y * Math.min(1, Math.sin(e) * 2.5); return [x * s * k, y * s * 1.03 + 0.012 + back * 0.012 * (1 + q), Math.cos(e) * r * 1.05 - 0.004 - back * 0.02 * (1 + q * 0.6)]; };
  b.grid(HEAD, 40, 20, shell(0.236, 0.86), { wrap: true, pal: C.top, flag: F.cloth, out: [0, 0, 0] }); b.grid(HEAD, 40, 14, shell(0.2295, 0.84), { wrap: true, pal: C.top, flag: F.lining, out: [0, 0, 0], flip: true });
  b.grid(HEAD, 40, 8, (u, v) => { const a = u * TAU, w = v * TAU, r = 0.176 + 0.0115 * Math.cos(w); return [Math.sin(a) * r, Math.cos(a) * r * 1.03 + 0.012, 0.158 + 0.014 * Math.sin(w) - 0.02 * Math.abs(Math.cos(a)) ** 3]; }, { wrap: true, pal: C.top, flag: F.cloth });
  b.grid(CHEST, 30, 5, (u, v) => { const a = u * TAU, r = 0.066 + 0.036 * v; return [Math.sin(a) * r * 1.08, 0.048 - 0.066 * v, Math.cos(a) * r - 0.002]; }, { wrap: true, pal: C.top, flag: F.cloth, out: [0, 0, 0] });
};

// A gator on top of the hood. Your face looks out of its mouth: the snout is a small roof over it, with teeth
const hoodFace = (b) => {
  const at = (a, e, up = 0) => { const r = 0.243 + up, s = Math.sin(e) * r; return [Math.sin(a) * s, Math.cos(e) * r + 0.012, Math.cos(a) * s]; }, put = (p, s, pal, x = {}) => b.put(ball(1, 18, 12), HEAD, pal, { at: p, s, ...x }), H = { flag: F.cloth };
  // the snout: wide at the back, round in front, a little up at the tip
  b.grid(HEAD, 28, 14, (u, v) => { const a = u * TAU, k = Math.sin(v * PI) ** 0.6, z = 0.135 + 0.158 * (0.5 - 0.5 * Math.cos(v * PI)), w = (0.112 - 0.03 * v) * k, h = (0.026 + 0.006 * Math.sin(v * PI * 2)) * k; return [Math.cos(a) * w, 0.2 - (z - 0.135) * 0.34 + 0.02 * v * v + Math.sin(a) * h * (Math.sin(a) < 0 ? 0.7 : 1), z]; }, { wrap: true, pal: C.top, ...H, out: [0, 0.18, 0.2] });
  for (const q of [-1, 1]) {
    // eyes that stand up, like a gator that is looking out of the water
    const e = [q * 0.088, 0.232, 0.092]; put(e, [0.047, 0.05, 0.05], C.top, H); put([e[0] + q * 0.004, e[1] + 0.006, e[2] + 0.018], [0.036, 0.036, 0.036], C.white, { shine: 0.5 }); put([e[0] + q * 0.006, e[1] + 0.008, e[2] + 0.047], [0.0075, 0.026, 0.011], C.eye, { shine: 0.8 });
    put([q * 0.03, 0.176, 0.268], [0.018, 0.014, 0.018], C.top, H); put([q * 0.032, 0.184, 0.28], [0.0065, 0.0055, 0.006], C.eye);
    for (const [x, y, z, s] of [[0.024, 0.142, 0.276, 0.8], [0.058, 0.15, 0.255, 1.1], [0.086, 0.155, 0.222, 0.9], [0.104, 0.16, 0.188, 0.75]]) b.put(cyl(0.0105 * s, 0.0008, 0.03 * s, 8), HEAD, C.white, { at: [q * x, y, z], r: [0.1, 0, q * 0.08], shine: 0.3 });
  }
  // the ridge down its back
  for (let i = 0; i < 6; i++) { const e = 0.12 + i * 0.3, p = at(PI, e, 0.004 + 0.024 * Math.min(1, e)), k = 1 - Math.abs(i - 2) * 0.11; put(p, [0.013 * k, 0.034 * k, 0.03 * k], C.top2, { r: [-e, 0, 0] }); }
};

export function sewTop(b, T, o) {
  const two = T.mono ? C.top : C.top2, w = T.w, hem = T.hem ?? (T.puff ? 0.05 : T.bib ? 0.2 : T.rib ? 0.0 : -0.045), rib = T.rib || T.band, flare = T.bib ? 0.88 : T.rib || T.puff || T.band ? 1 : 1.05, mid = (t) => { let i = 0; while (i < TORSO.length - 2 && TORSO[i + 1][0] < t) i++; const p = TORSO[i], q = TORSO[i + 1], k = clamp((t - p[0]) / (q[0] - p[0])); return [lerp(p[1], q[1], k), lerp(p[2], q[2], k)]; };
  const [hx, hy] = mid(hem), P = [[hem + 0.05, hx * w * 0.86, hy * w * 0.86], [hem + 0.002, hx * w * flare * 0.985, hy * w * flare * 0.985], [hem, hx * w * flare, hy * w * flare], [hem + 0.012, hx * w * (flare + 0.005), hy * w * (flare + 0.005)]]; for (let t = hem + 0.045; t < 0.6; t += T.puff ? 0.028 : 0.05) { const [x, y] = mid(t), k = lerp(flare, 1, clamp((t - hem) / 0.22)); P.push([t, x * w * k, y * w * k]); } for (const [t, x, y] of TORSO) if (t >= 0.6) P.push([t, x * w, y * w]);
  if (T.puff) for (let i = P.length - 1; i > 5; i--) if (P[i][0] > 0.6 && P[i][0] < 0.94) P.splice(i, 0, P[i].map((q, k) => (q + P[i - 1][k]) / 2));
  const cloth = T.puff ? (a, t) => 1 + 0.06 * Math.abs(Math.sin(t * 15.5)) * clamp((0.97 - t) / 0.1) - 0.02 : (a, t) => 1 + 0.012 * Math.sin(t * 40 + Math.sin(a * 2) * 2) * bump((t - 0.2) / 0.16) * (rib ? 1.7 : 0.7);
  b.limb(BODY, P, C.top, { seg: 36, flag: T.puff ? F.puff : F.top, len: 0.47, f: cloth, shine: T.shine || 0 }); const surf = b.surf[BODY];
  if (rib) { const [x, y] = mid(hem), pal = T.band ? C.top : two; b.limb(BODY, [[hem + 0.01, x * w * 0.85, y * w * 0.85], [hem - 0.025, x * w * 0.955, y * w * 0.955], [hem - 0.032, x * w * 0.985, y * w * 0.985], [hem + 0.012, x * w * 1.03, y * w * 1.03], [hem + 0.048, x * w * 1.035, y * w * 1.035], [hem + 0.056, x * w * 0.98, y * w * 0.98]], pal, { seg: 36, flag: T.band ? F.cloth : F.knit, len: 0.47 }); b.surf[BODY] = surf; }
  const on = (w0, w1, t0, t1, pal, x = {}) => b.patch(BODY, w0, w1, t0, t1, pal, { len: 0.47, flag: F.cloth, ...x });
  if (T.pouch) on(FRONT - 0.66, FRONT + 0.66, hem + 0.075, 0.36, C.top, { lift: 0.0085, nu: 12, nv: 7, shape: (a, v) => 1 - 0.42 * clamp((v - 0.25) / 0.6) });
  if (T.hood === 1) hoodDown(b); if (T.hood === 2) { hoodUp(b); if (T.face) hoodFace(b); }
  if (T.hood) for (const s of [-1, 1]) { on(FRONT + s * 0.3 - 0.026, FRONT + s * 0.3 + 0.026, s > 0 ? 0.66 : 0.62, 0.95, two, { lift: 0.0075, nu: 2, nv: 8, flag: 0 }); on(FRONT + s * 0.3 - 0.034, FRONT + s * 0.3 + 0.034, (s > 0 ? 0.66 : 0.62) - 0.02, s > 0 ? 0.665 : 0.625, C.steel, { lift: 0.0095, nu: 2, nv: 2, flag: 0, shine: 0.6 }); }
  if (T.zip === 1) { on(FRONT - 0.05, FRONT + 0.05, hem - (rib ? 0.028 : 0), 0.975, C.dark, { lift: T.puff ? 0.007 : 0.003, nu: 2, nv: 16, flag: 0 }); on(FRONT - 0.021, FRONT + 0.021, hem - (rib ? 0.026 : 0), 0.972, C.steel, { lift: T.puff ? 0.0095 : 0.0055, nu: 2, nv: 16, flag: 0, shine: 0.6 }); on(FRONT - 0.045, FRONT + 0.045, 0.86, 0.905, C.steel, { lift: 0.011, nu: 2, nv: 2, flag: 0, shine: 0.8 }); }
  if (T.zip === 2) { b.grid(BODY, 2, 14, (u, v) => { const t = lerp(hem - 0.01, 0.82, v), a = FRONT + lerp(0.05, 0.62, v) + (u - 0.5) * 0.075; return b.skin(BODY, a, t, u > 0.1 && u < 0.9 ? 0.008 : 0.002); }, { pal: C.steel, len: 0.47, shine: 0.7, out: [0, 0, 0.4] }); for (const s of [-1, 1]) on(FRONT + s * 0.72 - 0.16, FRONT + s * 0.72 + 0.16, 0.23, 0.255, C.steel, { lift: 0.007, nu: 4, nv: 2, flag: 0, shine: 0.7 }); }
  if (T.buttons || T.snaps) { const n = T.buttons || 5, top = T.neck === 'vee' ? 0.56 : 0.9, bot = hem + 0.05; if (!T.open) on(FRONT - 0.085, FRONT + 0.085, hem + 0.004, 0.955, C.top, { lift: 0.0045, nu: 3, nv: 14 }); for (let i = 0; i < n; i++) { const q = b.skin(BODY, FRONT + (T.open ? 0.33 : 0), lerp(bot, top, i / (n - 1)), T.puff ? 0.012 : 0.007); b.grid(BODY, 10, 3, (u, v) => { const a = u * TAU, r = 0.0085 * Math.sin((v * PI) / 2 + 0.01); return [q[0] + Math.sin(a) * r, q[1] - 0.0045 * Math.cos((v * PI) / 2), q[2] + (Math.cos(a) * r) / 0.47]; }, { wrap: true, len: 0.47, pal: T.snaps ? C.top2 : T.mat === 'denim' ? C.gold : C.white, shine: 0.4, out: [q[0], q[1] + 0.02, q[2]] }); } }
  if (T.neck === 'henley' || T.neck === 'polo') { const p = T.neck === 'polo' && (T.trim || T.white) ? (T.white ? C.white : C.top2) : C.top; on(FRONT - 0.1, FRONT + 0.1, 0.7, 0.965, p, { lift: 0.0045, nu: 3, nv: 6 }); for (let i = 0; i < 3; i++) { const q = b.skin(BODY, FRONT, 0.735 + i * 0.083, 0.0065); b.grid(BODY, 9, 2, (u, v) => { const a = u * TAU, r = 0.0068 * v; return [q[0] + Math.sin(a) * r, q[1] - 0.003 * (1 - v * v), q[2] + (Math.cos(a) * r) / 0.47]; }, { wrap: true, len: 0.47, pal: C.white, out: [q[0], q[1] + 0.02, q[2]] }); } }
  if (T.chest) for (const s of T.chest === 2 ? [-1, 1] : [1]) { on(FRONT + s * 0.55 - 0.25, FRONT + s * 0.55 + 0.25, 0.5, 0.69, C.top, { lift: 0.0055 }); on(FRONT + s * 0.55 - 0.27, FRONT + s * 0.55 + 0.27, 0.66, 0.71, T.block ? C.top2 : C.top, { lift: 0.009, nv: 3 }); }
  if (T.block) on(-PI + 0.02, 3 * PI / 2 - PI / 2 - 0.02 + 0, 0.7, 0.93, C.top2, { lift: T.puff ? 0.011 : 0.0042, nu: 34, nv: T.puff ? 10 : 6, flag: T.puff ? F.puff : F.cloth });
  if (T.bib) {
    b.limb(BODY, [[0.05, 0.12, 0.1], [0.0, 0.142, 0.117], [0.004, 0.15, 0.125], [0.1, 0.1535, 0.127], [0.24, 0.152, 0.125], [0.3, 0.1505, 0.123], [0.305, 0.14, 0.112]], C.pants, { seg: 36, flag: F.denim, len: 0.47 }); b.surf[BODY] = surf;
    on(FRONT - 0.6, FRONT + 0.6, 0.26, 0.7, C.pants, { lift: 0.0085, nu: 12, nv: 8, flag: F.denim, shape: (a, v) => 1 - 0.14 * v }); on(FRONT - 0.32, FRONT + 0.32, 0.44, 0.61, C.pants, { lift: 0.0125, nu: 6, flag: F.denim }); on(BACK - 0.5, BACK + 0.5, 0.26, 0.5, C.pants, { lift: 0.0085, nu: 10, nv: 6, flag: F.denim, shape: (a, v) => 1 - 0.35 * v });
    for (const s of [-1, 1]) { on(FRONT + s * 0.46 - 0.095, FRONT + s * 0.46 + 0.095, 0.64, 0.99, C.pants, { lift: 0.0115, nu: 3, nv: 10, flag: F.denim }); on(FRONT + s * 0.46 - 0.075, FRONT + s * 0.46 + 0.075, 0.635, 0.675, C.gold, { lift: 0.0165, nu: 2, nv: 2, flag: 0, shine: 0.8 }); b.grid(BODY, 3, 12, (u, v) => { const t = lerp(0.42, 0.99, v); return b.skin(BODY, BACK - s * lerp(0.16, 0.46, v) + (u - 0.5) * 0.19, t, u > 0.1 && u < 0.9 ? 0.0115 : 0.003); }, { pal: C.pants, flag: F.denim, len: 0.47, out: [0, 0, 0.7] }); }
  }
  if (T.deep) on(FRONT - 0.74, FRONT + 0.74, 0.605, 1.012, C.skin, { lift: 0.0035, nu: 12, nv: 12, flag: 0, shape: (a, v) => 0.03 + 0.6 * v + 0.12 * v ** 6 });
  neck(b, T, w, two);
  // arms and hands
  const q = 1 + (w - 1) * 0.75, cut = T.two ? C.top2 : C.top; for (const i of [0, 1]) {
    const L = ARMS[i], out = i ? BACK : FRONT; if (T.sl < 0.9 && !T.under) b.limb(L, [[-0.13, 0.002], [-0.11, 0.024], [-0.05, 0.042], [0.02, 0.0465], [0.15, 0.0455], [0.3, 0.042], [0.5, 0.0385], [0.62, 0.0385], [0.8, 0.036], [0.92, 0.0325], [1.02, 0.03]], C.skin, { len: 0.4, seg: 16 });
    if (T.under) sleeve(b, i, { w: 1 }, C.top2, 0.95, 0.9, { flag: 0 });
    if (T.sl > 0) { sleeve(b, i, T, cut, T.sl, q, { flag: T.puff && !T.two ? F.puff : T.two ? (T.two === 2 ? F.cloth : 0) : F.sleeve, cuff: T.sl < 0.8 ? null : T.rib ? (T.two === 1 ? C.top : two) : T.band ? C.top : null }); if (T.trim) b.limb(L, [[T.sl - 0.05, 0.05 * q], [T.sl - 0.045, 0.0712 * q], [T.sl + 0.003, 0.0735 * q], [T.sl + 0.006, 0.07 * q], [T.sl - 0.02, 0.05]], C.top2, { len: 0.4, seg: 18, flag: F.cloth, over: true }); if (T.stripe === 2) b.patch(L, out - 0.22, out + 0.22, 0.02, 0.86, C.top2, { len: 0.4, lift: 0.003, nu: 3, nv: 12, flag: F.cloth }); }
    const H = HANDS[i], sg = i ? -1 : 1, glove = o.gloves ? C.extra : C.skin; b.put(ball(1, 14, 11), H, glove, { at: [0, -0.02, 0.004], s: [0.034, 0.05, 0.044] }); b.put(pill(0.0155, 0.026, 4, 8), H, glove, { at: [sg * -0.012, -0.012, 0.045], r: [0.75, 0, 0] });
  }
}

// ---- pants ---------------------------------------------------------------------------------------------------------
// w = how wide, l = how long, hem = how wide at the bottom, stack = folds above the shoe
export const PANTS = {
  baggy: { n: 'Baggy', w: 1, l: 1, stack: 1, mat: 'denim' }, straight: { n: 'Straight', w: 0.85, l: 1 }, wide: { n: 'Extra wide', w: 1.22, l: 1, hem: 1.12 }, jogger: { n: 'Joggers', w: 0.94, l: 0.96, cuff: 1 }, cargo: { n: 'Cargo', w: 1.03, l: 1, pocket: 1, stack: 1 }, shorts: { n: 'Shorts', w: 1.06, l: 0.56 }, long: { n: 'Long shorts', w: 1.14, l: 0.72 }, jorts: { n: 'Big jorts', w: 1.24, l: 0.68, mat: 'denim', turn: 1 }, stripe: { n: 'Side stripe', w: 0.95, l: 1, side: 1 },
  washed: { n: 'Loose fit jeans', b: 'moln', p: 420, w: 1.12, l: 1, stack: 1, mat: 'denim', wash: 1, hem: 1.05 },
  ripped: { n: 'Ripped jeans', b: 'moln', p: 380, w: 0.98, l: 1, stack: 1, mat: 'denim', wash: 0.6, rip: 1 },
  mud: { n: 'Super baggy jeans', b: 'moln', p: 520, w: 1.2, l: 1, stack: 1, mat: 'denim', wash: 1, hem: 1.16 },
  valsweat: { n: 'Baggy sweatpants', b: 'val', p: 420, w: 1.2, l: 1, stack: 1, wash: 0.4, hem: 1.12 },
  otterpant: { n: 'Gator camo shorts', b: 'otter', p: 340, w: 1.14, l: 0.64, mat: 'otter' },
  splat: { n: 'Paint splatter jeans', b: 'nie', p: 560, w: 1.02, l: 1, stack: 1, mat: 'paint' },
  knees: { n: 'Double knee pants', b: 'curbrat', p: 300, w: 1.05, l: 1, knee: 1, loop: 1 },
  cords: { n: 'Wide cords', b: 'curbrat', p: 320, w: 1.14, l: 1, mat: 'cord', stack: 1 },
  camo: { n: 'Camo cargos', b: 'curbrat', p: 340, w: 1.1, l: 1, pocket: 1, mat: 'camo', stack: 1 },
  strap: { n: 'Strap cargos', b: 'nitebus', p: 520, w: 1.08, l: 0.98, pocket: 1, straps: 1, mat: 'nylon', cuff: 2 },
  snaps: { n: 'Snap track pants', b: 'nitebus', p: 300, w: 1.08, l: 1, side: 1, snaps: 1, mat: 'nylon', hem: 1.08 },
  resort: { n: 'Resort shorts', b: 'costa', p: 220, w: 1.08, l: 0.52, mat: 'resort' },
  linen: { n: 'Linen pants', b: 'costa', p: 260, w: 1.16, l: 1, hem: 1.12, wash: 0.3 },
  plaid: { n: 'Flannel pajama pants', b: 'nana', p: 240, w: 1.1, l: 1, mat: 'plaid', stack: 1 },
  leather: { n: 'Leather pants', b: 'nitebus', p: 640, w: 0.94, l: 1, mat: 'leather', stack: 1 },
  // ballhog. slim = tight down to the shoe. sewn = patches, word = a word down one leg
  mudslim: { n: 'Slim mud wash jeans', b: 'hommie', p: 560, w: 0.68, l: 1, stack: 1, slim: 1, hem: 0.92, mat: 'denim', wash: 1 },
  waxed: { n: 'Waxed skinny jeans', b: 'hommie', p: 620, w: 0.64, l: 1, stack: 1, slim: 1, hem: 0.96, mat: 'leather' },
  patched: { n: 'Hand patched jeans', b: 'eight', p: 680, w: 0.92, l: 1, stack: 1, hem: 1.02, mat: 'denim', wash: 1, sewn: 1 },
  wordleg: { n: 'Word down the leg jeans', b: 'drama', p: 480, w: 0.76, l: 1, stack: 1, slim: 1, hem: 0.92, mat: 'denim', wash: 1, word: 'dramaleg' },
  blown: { n: 'Blown out jeans', b: 'hog', p: 400, w: 0.78, l: 1, stack: 1, slim: 1, hem: 0.92, mat: 'denim', wash: 1, rip: 1 },
};
const PMAT = { cotton: 0, denim: 1, cord: 2, nylon: 3, plaid: 4, camo: 5, leather: 6, resort: 7, otter: 8, paint: 9 };
export const legsOf = (o) => PANTS[o.pants] || PANTS.baggy;
export const hidesShoe = (P) => P.l > 0.9 && !P.cuff;

export function sewPants(b, P, T, S = {}) {
  b.put(ball(1, 22, 14), HIPS, C.pants, { at: [0, -0.012, 0], s: [0.142 * Math.min(1.08, P.w), 0.1, 0.112], flag: F.denim });
  for (const i of [0, 1]) {
    const L = LEGS[i], k = P.w, e = P.l, sg = i ? -1 : 1, out = i ? PI : 0, sh = P.mat === 'leather' ? 0.5 : P.mat === 'nylon' ? 0.22 : 0; if (e < 0.9) { b.limb(L, [[0.3, 0.05], [0.42, 0.052], [0.5, 0.0525], [0.6, 0.049], [0.7, 0.05], [0.8, 0.047], [0.9, 0.041], [1.02, 0.037]], C.skin, { len: 0.53, seg: 16 }); b.limb(L, [[0.79, 0.04], [0.795, 0.0525], [0.83, 0.0535], [0.9, 0.049], [1.03, 0.044]], S.sock || S.split ? C.shoe : C.white, { len: 0.53, seg: 18, flag: F.knit }); }
    const hm = P.hem || 1, end = P.cuff ? 0.057 : 0.094 * hm, Q = e > 0.9 ? [[-0.05, 0.03], [-0.03, 0.05], [0, 0.063], [0.06, 0.074], [0.12, 0.082], [0.21, 0.094], [0.32, 0.0945], [0.43, 0.093], [0.5, 0.0925], [0.58, 0.091], [0.68, 0.0895], [0.76, 0.089], [0.82, 0.09], [0.86, 0.09], [0.9, P.cuff ? 0.081 : 0.0915 * hm], [0.935, P.cuff ? 0.07 : 0.093 * hm], [e - 0.012, end], [e, end - 0.002], [e - 0.002, end - 0.008], [e - 0.07, 0.05]] : [[-0.05, 0.03], [-0.03, 0.05], [0, 0.063], [0.06, 0.074], [0.12, 0.082], [0.21, 0.0955], [e * 0.62, 0.0995], [e * 0.85, 0.103], [e - 0.014, 0.1055], [e, 0.105], [e - 0.002, 0.099], [e - 0.06, 0.066]];
    const fit = (t, r) => r * (k > 1 ? 1 + (k - 1) * clamp((t - 0.1) / 0.25) : lerp(1, k, clamp((t - 0.05) / 0.2))), fold = (a, t) => 1 + 0.02 * Math.sin(t * 58 + Math.sin(a) * 1.3) * (bump((t - 0.5) / 0.09) * 0.8 + (e > 0.9 ? bump((t - 0.9) / 0.085) * (P.stack ? 2.6 : P.cuff ? 1.8 : 0.7) : 0));
    const Z = []; Q.forEach((q, j) => { Z.push(q); const n = Q[j + 1]; if (P.stack && n && q[0] >= 0.76 && n[0] > q[0] + 0.02) Z.push([(q[0] + n[0]) / 2, (q[1] + n[1]) / 2]); }); b.limb(L, Z.map(([t, r]) => [t, fit(t, r), fit(t, r), -sg * 0.014 * Math.max(0, 1 - Math.max(0, t) / 0.21)]), C.pants, { len: 0.53, seg: 22, flag: F.denim, f: fold, shine: sh });
    const on = (w0, w1, t0, t1, pal, x = {}) => b.patch(L, w0, w1, t0, t1, pal, { len: 0.53, flag: F.denim, shine: sh, ...x });
    if (P.cuff === 1) b.limb(L, [[e - 0.058, 0.044], [e - 0.055, 0.0595], [e - 0.02, 0.0605], [e + 0.012, 0.058], [e + 0.018, 0.054], [e, 0.04]], C.pants2, { len: 0.53, seg: 20, flag: F.knit, over: true });
    if (P.turn) b.limb(L, [[e - 0.045, 0.09 * k], [e - 0.042, 0.11 * k], [e + 0.002, 0.1115 * k], [e + 0.004, 0.106 * k], [e - 0.02, 0.09]], C.pants2, { len: 0.53, seg: 22, over: true });
    if (P.pocket) { on(out - 0.5, out + 0.5, 0.34, 0.53, C.pants, { lift: 0.0165, nu: 8, nv: 6 }); on(out - 0.54, out + 0.54, 0.325, 0.385, C.pants, { lift: 0.021, nu: 8, nv: 3 }); for (const s of [-0.34, 0.34]) on(out + s - 0.05, out + s + 0.05, 0.362, 0.376, C.dark, { lift: 0.0235, nu: 2, nv: 2, flag: 0, shine: 0.5 }); }
    if (P.straps) { for (const t of [0.31, 0.6]) b.limb(L, [[t, 0.085 * k], [t + 0.002, 0.0985 * k + 0.002], [t + 0.02, 0.0985 * k + 0.002], [t + 0.022, 0.085 * k]], C.dark, { len: 0.53, seg: 22, over: true }); on(out + sg * 0.55 - 0.05, out + sg * 0.55 + 0.05, 0.6, 0.86, C.pants2, { lift: 0.009, nu: 2, nv: 6, flag: 0 }); on(PI / 2 - 0.13, PI / 2 + 0.13, 0.303, 0.34, C.steel, { lift: 0.0115, nu: 2, nv: 2, flag: 0, shine: 0.7 }); }
    if (P.knee) { on(PI / 2 - 0.92, PI / 2 + 0.92, 0.33, 0.72, C.pants2, { lift: 0.0042, nu: 12, nv: 10 }); if (i === 0) on(out - 0.1, out + 0.06, 0.24, 0.42, C.pants2, { lift: 0.012, nu: 2, nv: 4 }); }
    // little pieces of other jeans, sewn on by hand
    if (P.sewn) for (const [w, t, dw, dt, pal] of i ? [[1.25, 0.44, 0.62, 0.085, C.pants2], [2.0, 0.24, 0.4, 0.05, C.dark], [0.6, 0.72, 0.45, 0.055, C.pants2]] : [[1.75, 0.5, 0.6, 0.07, C.dark], [1.1, 0.3, 0.5, 0.06, C.pants2], [2.1, 0.7, 0.42, 0.06, C.pants2]]) on(w - dw, w + dw, t - dt, t + dt, pal, { lift: 0.0045, nu: 8, nv: 5 });
    if (P.snaps) for (let n = 0; n < 7; n++) on(out - 0.035, out + 0.035, 0.14 + n * 0.122, 0.151 + n * 0.122, C.steel, { lift: 0.0065, nu: 2, nv: 2, flag: 0, shine: 0.7 });
  }
  void T;
}

// ---- shoes ------------------------------------------------------------------------------------------------------------
// so = how thick the sole is, fat = how big, top = how high, toe = cap in front, cut = how it is colored
export const SHOES = {
  low: { n: 'Low tops', stripe: 1 }, high: { n: 'High tops', top: 0.074, toe: 1 }, chunky: { n: 'Chunky', fat: 1.16, so: 0.037, stripe: 1, puffy: 0.35 }, slip: { n: 'Slip-ons', slip: 1, check: 1 },
  canvas: { n: 'Canvas', toe: 1, line: 1 },
  slides: { n: 'Slides and socks', b: 'val', p: 140, slide: 1, so: 0.03, fat: 1.08 },
  fur: { n: 'Fur slides', b: 'val', p: 340, slide: 1, fur: 1, logo: 'valfur', so: 0.032, fat: 1.16 },
  foam: { n: 'Foam clogs', b: 'val', p: 240, clog: 1, fat: 1.2, so: 0.034, puffy: 0.6 },
  puffs: { n: 'Marshmallows', b: 'val', p: 380, fat: 1.27, so: 0.034, puffy: 1, laces: 'fat', stripe: 1 },
  slabs: { n: 'Double slabs', b: 'val', p: 460, top: 0.05, so: 0.056, fat: 1.12, toe: 1, line: 1 },
  gum: { n: 'Gum soles', b: 'curbrat', p: 220, stripe: 2 },
  ratmid: { n: 'Rat mids', b: 'curbrat', p: 300, top: 0.05, two: 1, stripe: 2, puffy: 0.3 },
  sock: { n: 'Sock runners', b: 'val', p: 600, top: 0.09, so: 0.036, fat: 1.04, sock: 1, run: 1 },
  triple: { n: 'Triple stacks', b: 'val', p: 820, fat: 1.3, so: 0.058, two: 1, run: 1, stripe: 2, puffy: 0.45, laces: 'fat', stack: 1 },
  split: { n: 'Tabi boots', b: 'nie', p: 860, top: 0.1, so: 0.026, split: 1, heel: 1, shine: 0.35 },
  surplus: { n: 'GATs', b: 'nie', p: 520, so: 0.024, two: 1, stripe: 1 },
  splash: { n: 'Splash lows', b: 'otter', p: 480, fat: 1.05, so: 0.03, two: 1, wave: 1, shine: 0.6 },
  runner: { n: 'Studio runners', b: 'moln', p: 460, fat: 1.1, so: 0.044, two: 1, run: 1, puffy: 0.25 },
  suede: { n: 'Suede mocs', b: 'moln', p: 360, top: 0.03, so: 0.034, fat: 1.06, moc: 1 },
  boots: { n: 'Rain boots', b: 'nitebus', p: 480, top: 0.074, so: 0.044, fat: 1.1, run: 1, two: 1 },
  glow: { n: 'Night riders', b: 'nitebus', p: 640, fat: 1.12, so: 0.046, glow: 1, two: 1, stripe: 2 },
  loafer: { n: 'Riviera loafers', b: 'costa', p: 300, loafer: 1, so: 0.022, shine: 0.45 },
  // ballhog. wing = wings at the heels, loose = laces that nobody ever tied, strap = a strap with a ring
  hogs: { n: 'Ball hogs', b: 'hog', p: 480, fat: 1.2, so: 0.038, two: 1, stripe: 1, puffy: 0.55, laces: 'fat', run: 1 },
  winged: { n: 'Winged highs', b: 'drama', p: 620, top: 0.06, so: 0.03, fat: 1.06, stripe: 2, wing: 1, puffy: 0.3 },
  eighty: { n: 'Beat up 85s', b: 'eight', p: 540, top: 0.058, so: 0.03, fat: 1.05, two: 1, stripe: 2, puffy: 0.2 },
  loose: { n: 'Loose lace canvas', b: 'eight', p: 420, top: 0.06, so: 0.034, toe: 1, line: 1, loose: 1, laces: 'fat' },
  harness: { n: 'Harness boots', b: 'hommie', p: 760, top: 0.1, so: 0.022, heel: 1, strap: 1, shine: 0.45 },
};
export function sewShoes(b, S, P, pantsHide) {
  for (const i of [0, 1]) {
    const B = FEET[i], sg = i ? -1 : 1, fat = S.fat || 1, so = S.so || 0.028, y0 = -0.064, W0 = 0.0515 * fat, L0 = 0.1175 * (0.45 + 0.55 * fat), zc = 0.03, puffy = S.puffy || 0, tall = Math.max(0.018, pantsHide ? Math.min(S.top || 0.018, 0.026) : S.top || 0.018), sh = S.shine || 0;
    // the outline of the foot seen from above: narrow heel, wide in front, a little turned in
    const line = (a, k = 1) => { const c = Math.cos(a), s = Math.sin(a), z = Math.sign(s) * Math.abs(s) ** 0.86 * L0 * (S.split && s > 0 ? 1 - 0.27 * bump((a - PI / 2 - sg * 0.2) / 0.085) : 1), q = (z / L0 + 1) / 2, wide = 0.8 + 0.2 * Math.sin(clamp(q * 1.15 - 0.1) * PI * 0.75) ** 1.2; return [Math.sign(c) * Math.abs(c) ** 0.78 * W0 * wide * k - sg * 0.006 * clamp(q - 0.45) * 1.6, z * (k * 0.35 + 0.65) + zc]; };
    const R = [[0.5, 0], [0.93, 0], [0.985, 0.12], [1.0, 0.4], [0.995, 0.72], [0.975, 0.95], [0.93, 1], [0.8, 1]]; b.grid(B, S.split ? 90 : 32, R.length - 1, (u, v) => { const [k, h] = R[Math.round(v * (R.length - 1))], a = u * TAU, [x, z] = line(a, k), up = Math.max(0, Math.sin(a)) ** 6 * 0.012 * k + (S.run ? Math.max(0, -Math.sin(a)) ** 4 * 0.012 * h : 0); return [x * 1.04, y0 + h * so + up * (S.run ? 1.3 : 0.6), z * 1.02 - 0.0006]; }, { wrap: true, zone: (n, j) => ((S.line && j === 3) || (S.run && j === 4) ? C.shoe2 : S.glow ? C.sole : C.sole), flag: S.glow ? F.lens : 0, shine: S.glow ? 0.9 : 0.05, out: [0, y0 + so / 2, zc] });
    if (S.stack) for (const h of [0.34, 0.68]) b.grid(B, 32, 2, (u, v) => { const [x, z] = line(u * TAU, 1.012 - 0.01 * Math.abs(v - 0.5)); return [x * 1.045, y0 + (h + (v - 0.5) * 0.07) * so, z * 1.022 - 0.0006]; }, { wrap: true, pal: C.shoe2, out: [0, y0 + so / 2, zc] });
    const base = y0 + so * 0.92; if (S.slide) { b.grid(B, 18, 12, (u, v) => { const a = u * TAU, [x, z] = line(a, 0.8), q = Math.sin((v * PI) / 2) ** 0.8, h = clamp((Math.sin(a) + 0.75) / 1.25), e = h * h * (3 - 2 * h); return [lerp(x, Math.cos(a) * 0.026, v ** 3), base + q * lerp(0.08, 0.038, e), lerp(z, -0.016, v ** (2.2 - e))]; }, { wrap: true, pal: C.white, flag: F.knit, out: [0, base, zc] }); if (S.fur) {
      // long soft fur: a thick strap and a ring around the foot, both a bit messy
      const mess = (a, w, k) => k * (Math.sin(a * 23 + w * 3) * Math.sin(w * 7 + a * 5) + 0.6 * Math.sin(a * 41 + w * 11)), fz = { pal: C.shoe, flag: F.fuzz };
      b.grid(B, 44, 26, (u, v) => { const a = (u - 0.5) * PI * 1.1, w = v * TAU, t = 0.0125 + mess(a, w, 0.0022), z = 0.066 + Math.cos(w) * (0.043 + t * 0.35); return [Math.sin(a) * (W0 * 1.04 + 0.006 + t * Math.sin(w)), base - 0.006 + Math.cos(a) * (0.058 + t * Math.sin(w) - (z - 0.066) * 0.22), z]; }, { ...fz, out: [0, base, 0.066] });
      b.grid(B, 60, 12, (u, v) => { const a = u * TAU, w = v * TAU, t = 0.0088 + mess(a, w, 0.0016), [x, z] = line(a, 0.97), l = Math.hypot(x, z - zc) || 1; return [x + (x / l) * t * Math.cos(w), base + 0.002 + t * Math.sin(w), z + ((z - zc) / l) * t * Math.cos(w)]; }, { ...fz, wrap: true });
      continue;
    } b.grid(B, 16, 10, (u, v) => { const a = (u - 0.5) * PI * 1.04, w = v * TAU, z = 0.07 + Math.cos(w) * 0.036; return [Math.sin(a) * (W0 * 1.02 + 0.004 * Math.sin(w)), base - 0.006 + Math.cos(a) * (0.052 + 0.0045 * Math.sin(w) - (z - 0.07) * 0.2), z]; }, { pal: C.shoe, out: [0, base, 0.07] }); continue; }
    // the upper: up from the sole and in to the ankle
    const toeH = (0.036 + 0.008 * puffy) * (S.loafer ? 0.86 : 1) * (fat * 0.4 + 0.6), topY = S.clog ? 0.004 : S.loafer ? 0.006 : tall, oz = -0.016, or = S.clog ? 0.047 : 0.0435, U = (a, v) => {
      const s = Math.sin(a), f = Math.max(0, s) ** 0.75, [x, z] = line(a, 1 + puffy * 0.045 * Math.sin(v * PI)), ox = Math.cos(a) * or, ozz = oz + s * or * (S.loafer || S.clog ? 1.5 : 1.12), H = topY - base;
      const sy = H * v, sk = v ** 3.2, fy = v < 0.32 ? toeH * Math.sin((v / 0.32) * PI * 0.5) : lerp(toeH, H, ((v - 0.32) / 0.68) ** 1.12), fk = v < 0.32 ? 0.16 * (v / 0.32) ** 3 : lerp(0.16, 1, ((v - 0.32) / 0.68) ** 0.9), k = lerp(sk, fk, f); return [lerp(x, ox, k), base + lerp(sy, fy, f), lerp(z, ozz, k)];
    };
    const n = S.split ? 90 : 34, m = 14, ang = (j) => ((j + 0.5) / n) * TAU, zone = (j, q) => { const s = Math.sin(ang(j)), c = Math.abs(Math.cos(ang(j))); if (S.toe && s > 0.55 && q < 4) return C.white; if (S.two && (s < -0.72 ? q > 1 : q < 3 && s > -0.75)) return C.shoe2; if (S.moc && s > 0.35 && q >= 5) return C.shoe2; if (S.stripe === 2 && c > 0.72 && s > -0.3 && s < 0.45 && q > 2 && q < 8) return C.shoe2; void c; return C.shoe; };
    b.grid(B, n, m, (u, v) => U(u * TAU, v), { wrap: true, zone, flag: S.check ? F.shoe : S.sock ? F.knit : 0, shine: sh, out: [0, base + 0.01, zc] });
    // rolled edge at the ankle, tongue and laces
    b.grid(B, 22, 7, (u, v) => { const a = u * TAU, w = v * TAU, t = 0.0062 + 0.004 * puffy, p = U(a, 1); return [p[0] * (1 + Math.cos(w) * t * 18), p[1] + Math.sin(w) * t, (p[2] - oz) * (1 + Math.cos(w) * t * 18) + oz]; }, { wrap: true, pal: S.two ? C.shoe2 : C.shoe, shine: sh });
    if (P.l < 0.9 || P.cuff) b.put(cyl(0.039, 0.041, 0.05, 18, true), B, S.sock || S.split ? C.shoe : C.white, { at: [0, topY + 0.004, oz], flag: F.knit });
    if (S.wave) for (const q of [-1, 1]) { const P0 = [[-0.62, 0.3], [-0.3, 0.62], [0.06, 0.34], [0.42, 0.58], [0.8, 0.42], [1.02, 0.5]].map(([d, v]) => { const p = U(q > 0 ? d : PI - d, v); return [p[0] + q * 0.0012, p[1], p[2]]; }); b.rope(B, P0, (k) => 0.0105 * (1 - 0.72 * k), C.shoe2, { n: 26, seg: 6, flat: 0.45, mid: [0, -0.02, 0.02], shine: sh }); }
    if (S.heel) b.put(cyl(0.026, 0.03, 0.02, 16), B, C.sole, { at: [0, y0 + 0.0102, zc - L0 + 0.034] });
    if (S.split) { for (let r = 0; r < 4; r++) { const p = U(PI, 0.5 + r * 0.14), q = U(0, 0.5 + r * 0.14), h = i ? q : p; b.put(rbox(0.003, 0.004, 0.013, 0.001), B, C.steel, { at: [h[0] + Math.sign(h[0]) * 0.002, h[1], h[2]], shine: 0.7 }); } }
    if (S.strap) { b.rope(B, [0.1, 0.6, 1.1, PI / 2, 2.04, 2.54, 3.04].map((a) => U(a, 0.5)), 0.0095, C.shoe2, { n: 18, seg: 6, flat: 0.45, mid: [0, -0.02, 0], shine: sh }); b.rope(B, [U(-0.05, 0.5), U(-0.7, 0.42), U(-PI / 2, 0.4), U(PI + 0.7, 0.42), U(PI + 0.05, 0.5)], 0.0095, C.shoe2, { n: 14, seg: 6, flat: 0.45, mid: [0, -0.02, 0], shine: sh }); const r = U(i ? PI : 0, 0.5); b.put(ring(0.0125, 0.0032, 18), B, C.steel, { at: [r[0] + Math.sign(r[0]) * 0.007, r[1], r[2]], r: [0, PI / 2, 0], shine: 0.9 }); }
    // two soft wings, growing out of the heel
    if (S.wing) for (const q of [-1, 1]) for (let r = 0; r < 4; r++) { const k = 1 - r * 0.17, x = q * W0 * 0.92, y = base + 0.05 - r * 0.0135, z = zc - L0 * 0.42; b.rope(B, [[x, y, z], [x + q * 0.026 * k, y + 0.016 * k, z - 0.038 * k], [x + q * 0.042 * k, y + 0.03 * k, z - 0.094 * k]], (s) => 0.0125 * (0.75 + 0.45 * Math.sin(s * PI)) * (s > 0.75 ? Math.sqrt(Math.max(0, 1 - ((s - 0.75) / 0.255) ** 2)) : 1), C.shoe2, { n: 9, seg: 7, flat: 0.4, mid: [x - q * 0.05, y, z] }); }
    if (S.sock || S.split || S.strap) continue;
    if (S.stripe === 1) for (const q of [-1, 1]) for (const d of [-0.16, 0.16]) { const a0 = q > 0 ? d - 0.05 : PI - d + 0.05, P0 = [0.12, 0.35, 0.6].map((v, h) => { const p = U(a0 + (q > 0 ? 1 : -1) * h * 0.13, v); return [p[0] + q * 0.0008, p[1], p[2]]; }); b.rope(B, P0, 0.0052, C.shoe2, { n: 6, seg: 6, flat: 0.5, mid: [0, -0.02, 0.02] }); }
    if (S.loafer) { b.rope(B, [U(0.75, 0.55), U(PI / 2, 0.6), U(PI - 0.75, 0.55)], 0.0085, C.shoe, { n: 8, seg: 6, flat: 0.5, shine: sh }); const p = U(PI / 2, 0.6); b.put(rbox(0.026, 0.006, 0.01, 0.0025), B, C.shoe2, { at: [p[0], p[1] + 0.007, p[2] + 0.002], r: [0.5, 0, 0], shine: 0.9 }); continue; }
    if (S.clog) { for (let r = 0; r < 2; r++) for (let q = -1; q <= 1; q++) { const p = U(PI / 2 + q * 0.42, 0.42 + r * 0.17); b.put(ball(1, 8, 6), B, C.dark, { at: [p[0], p[1] + 0.001, p[2]], s: [0.0055, 0.0025, 0.0055], r: [0.5, 0, 0] }); } b.rope(B, [U(0.35, 0.86), [0.05 * fat, topY + 0.004, -0.06], [0, topY - 0.012, -0.1 * (0.5 + fat / 2)], [-0.05 * fat, topY + 0.004, -0.06], U(PI - 0.35, 0.86)], 0.0095, C.shoe, { n: 16, seg: 7, flat: 0.5 }); continue; }
    if (S.slip) continue;
    const p1 = U(PI / 2, 1), p0 = U(PI / 2, 0.66); b.rope(B, [[p0[0], p0[1] + 0.001, p0[2]], [p1[0], p1[1] + 0.001, p1[2] + 0.004], [p1[0], p1[1] + 0.024, p1[2] + 0.011]], (s) => 0.019 * (s > 0.85 ? 0.86 : 1), S.two ? C.shoe : C.shoe, { n: 8, seg: 8, flat: 0.32, shine: sh }); const rows = S.top && !pantsHide ? 5 : 3, lw = S.laces === 'fat' ? 0.0072 : 0.0046; for (let r = 0; r < rows; r++) { const v = 0.44 + (r / (rows - 1)) * 0.46, d = 0.3 + 0.25 * v; b.rope(B, [-1, -0.4, 0.4, 1].map((q) => { const p = U(PI / 2 - q * d * (S.loose ? 1.25 : 1), v), z = (0.0035 + 0.0045 * (1 - q * q)) * (S.loose ? 1.7 + 0.5 * Math.sin(r * 2.4 + q * 2) : 1); return [p[0], p[1] + z, p[2] + z * 0.7]; }), lw, C.white, { n: 6, seg: 5, flat: 0.7, mid: [0, -0.05, 0] }); }
    if (S.loose) for (const q of [-1, 1]) b.rope(B, [U(PI / 2 - q * 0.42, 0.9), [q * 0.052, topY - 0.004, 0.05], [q * 0.074, base + 0.026, 0.066], [q * 0.07, base + 0.004, 0.098]], 0.0046, C.white, { n: 12, seg: 5, flat: 0.8, mid: [0, -0.05, 0] });
  }
}

// ---- extras ------------------------------------------------------------------------------------------------------------
const pearl = (b, n, r, R, pal, sh) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, f = (1 + Math.cos(a)) / 2; b.put(ball(r, 9, 7), CHEST, pal, { at: [Math.sin(a) * R * 1.02, -0.002 - 0.052 * f * f, Math.cos(a) * R * 0.92 + 0.004 + 0.03 * f * f], shine: sh }); } };
export const EXTRAS = {
  none: { n: 'Nothing' },
  pack: { n: 'Backpack', f: (b, T) => { const d = T.puff ? 0.03 : T.hood === 1 ? 0.02 : 0.004; b.put(rbox(0.2, 0.25, 0.1, 0.042), CHEST, C.extra, { at: [0, -0.19, -0.158 - d] }); b.put(rbox(0.15, 0.1, 0.045, 0.02), CHEST, C.extra, { at: [0, -0.245, -0.212 - d] }); b.put(rbox(0.13, 0.008, 0.05, 0.003), CHEST, C.steel, { at: [0, -0.2, -0.214 - d], shine: 0.5 }); b.rope(CHEST, [[-0.025, -0.07, -0.15 - d], [0, -0.052, -0.15 - d], [0.025, -0.07, -0.15 - d]], 0.006, C.dark, { n: 6, seg: 6 }); straps(b, C.extra, T.puff ? 0.013 : 0.007); } },
  scarf: { n: 'Scarf', f: (b) => { b.grid(CHEST, 28, 10, (u, v) => { const a = u * TAU, w = v * TAU, k = 0.026 + 0.004 * Math.sin(a * 3 + 1); return [Math.sin(a) * (0.082 + Math.cos(w) * k), 0.012 + Math.sin(w) * k * 0.95 + 0.006 * Math.sin(a * 2), Math.cos(a) * (0.08 + Math.cos(w) * k) + 0.004]; }, { wrap: true, pal: C.extra, flag: F.knit }); tailOf(b, 0.05, -0.02, 0.2, 0.05); } },
  chain: { n: 'Chain', f: (b) => { pearl(b, 38, 0.0062, 0.09, C.extra, 0.9); b.put(cyl(0.02, 0.02, 0.007, 20), CHEST, C.extra, { at: [0, -0.078, 0.121], r: [PI / 2, 0, 0], shine: 0.9 }); } },
  wings: { n: 'Wings', f: (b) => { for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.3, l = (0.24 - i * 0.02) * (r ? 0.62 : 1), x = 0.05 + i * 0.012, y = -0.08 + i * 0.008; b.rope(CHEST, [[s * x, y, -0.13 - r * 0.012], [s * (x + Math.cos(a - 0.5) * l * 0.5), y + Math.sin(a - 0.5) * l * 0.5, -0.158 - r * 0.012], [s * (x + Math.cos(a - 0.9) * l), y + Math.sin(a - 0.9) * l, -0.15 - r * 0.012]], (q) => 0.03 * (0.5 + 0.6 * Math.sin(Math.min(1, q * 1.1) * PI * 0.62)) * (q > 0.8 ? Math.sqrt(Math.max(0, 1 - ((q - 0.8) / 0.21) ** 2)) : 1), r ? C.extra : C.white, { n: 9, seg: 7, flat: 0.28, mid: [s * x, y, 0.4] }); } } },
  cape: { n: 'Cape', f: (b, T) => { const d = T.puff ? 0.03 : T.hood === 1 ? 0.03 : 0.012; for (const k of [1, -1]) b.grid(CLOAK, 18, 12, (u, v) => { const x = (u - 0.5) * 2, w = lerp(0.1, 0.225, v ** 0.8), z = -0.082 - d - 0.05 * Math.min(1, v / 0.1) ** 0.7 - 0.05 * v + x * x * lerp(0.05, 0.04, v) + 0.014 * Math.cos(x * 10) * v * v; return [x * w, -0.012 - v * 0.52 + x * x * 0.012, z + (k > 0 ? 0 : 0.004)]; }, { pal: k > 0 ? C.extra : C.hat2, out: [0, -0.3, 0], flip: k < 0 }); b.grid(CHEST, 24, 6, (u, v) => { const a = u * TAU, w = v * TAU, r = 0.09 + 0.01 * Math.cos(w); return [Math.sin(a) * r * 1.1, -0.004 + 0.014 * Math.sin(w), Math.cos(a) * r - 0.004]; }, { wrap: true, pal: C.extra }); b.put(ball(0.013, 10, 8), CHEST, C.gold, { at: [0, -0.012, 0.099], shine: 0.9 }); } },
  long: { n: 'Long mohair scarf', b: 'moln', p: 340, f: (b) => { b.grid(CHEST, 28, 10, (u, v) => { const a = u * TAU, w = v * TAU, k = 0.031 + 0.005 * Math.sin(a * 3 + 1); return [Math.sin(a) * (0.086 + Math.cos(w) * k), 0.012 + Math.sin(w) * k * 0.95 + 0.008 * Math.sin(a * 2), Math.cos(a) * (0.084 + Math.cos(w) * k) + 0.004]; }, { wrap: true, pal: C.extra, flag: F.fuzz }); tailOf(b, 0.055, -0.02, 0.33, 0.075, 1, F.fuzz); tailOf(b, -0.05, -0.02, 0.26, 0.075, 1, F.fuzz); } },
  check: { n: 'Checked wool scarf', b: 'moln', p: 520, f: (b) => { b.grid(CHEST, 30, 10, (u, v) => { const a = u * TAU, w = v * TAU, k = 0.036 + 0.005 * Math.sin(a * 3 + 1); return [Math.sin(a) * (0.092 + Math.cos(w) * k), 0.014 + Math.sin(w) * k * 0.95 + 0.008 * Math.sin(a * 2), Math.cos(a) * (0.09 + Math.cos(w) * k) + 0.004]; }, { wrap: true, pal: C.extra, flag: F.check }); tailOf(b, 0.06, -0.02, 0.36, 0.1, 1, F.check); tailOf(b, -0.055, -0.02, 0.29, 0.1, 1, F.check); } },
  moon: { n: 'Studded shoulder bag', b: 'val', p: 740, f: (b, T) => { const u = T.puff ? 0.016 : 0.008; b.grid(BODY, 3, 40, (p, v) => { const a = v * TAU, t = 0.46 + 0.4 * Math.cos(a - BACK - 0.75); return b.skin(BODY, a, t + (p - 0.5) * 0.034, p > 0.1 && p < 0.9 ? u : u - 0.006); }, { pal: C.extra, len: 0.47, shine: 0.5, out: [0, 0, 0.5] }); const q = b.skin(BODY, FRONT + 0.75, 0.13, 0.02 + u), o = { r: [0, 0.72, 0.12] }, at = [q[0], (q[2] - 1) * 0.47, -q[1]]; b.put(ball(1, 20, 14), CHEST, C.extra, { at: [at[0], at[1] - 0.012, at[2]], s: [0.098, 0.058, 0.03], shine: 0.6, ...o }); b.put(rbox(0.186, 0.036, 0.046, 0.016), CHEST, C.extra, { at: [at[0], at[1] + 0.024, at[2]], shine: 0.6, ...o }); b.put(rbox(0.15, 0.007, 0.05, 0.003), CHEST, C.steel, { at: [at[0], at[1] + 0.012, at[2]], shine: 0.9, ...o }); for (const k of [-1, 0, 1]) b.put(ball(0.0075, 8, 6), CHEST, C.steel, { at: [at[0] + k * 0.032, at[1] - 0.022, at[2] + 0.031 - k * 0.024], shine: 0.9 }); } },
  crisps: { n: 'Chip bag clutch', b: 'val', p: 700, f: (b) => { const H = HANDS[1], c = [-0.012, -0.135, 0.012]; b.grid(H, 26, 16, (u, v) => { const a = u * TAU, e = 1 - Math.abs(v * 2 - 1) ** 1.7, w = 0.07 - 0.008 * e + 0.0025 * Math.sin(v * 40), x = Math.cos(a), z = Math.sin(a); return [c[0] + z * 0.04 * e, c[1] + (0.5 - v) * 0.2 + (v < 0.02 || v > 0.98 ? 0.002 * Math.sin(a * 20) : 0), c[2] + x * w]; }, { wrap: true, pal: C.extra, shine: 0.75, zone: (i, j) => (j === 0 || j === 15 ? C.steel : j > 9 && j < 13 ? C.white : C.extra), out: c }); for (const q of [-1, 1]) b.put(ball(1, 12, 9), H, C.gold, { at: [c[0] + q * 0.03, c[1] + 0.028, c[2]], s: [0.006, 0.026, 0.032] }); } },
  pearls: { n: 'Beads', b: 'costa', p: 200, f: (b) => pearl(b, 24, 0.0115, 0.093, C.extra, 0.5) },
  sling: { n: 'Side bag', b: 'nitebus', p: 260, f: (b, T) => { const u = T.puff ? 0.016 : 0.008; b.grid(BODY, 3, 40, (p, v) => { const a = v * TAU, t = 0.52 - 0.33 * Math.cos(a - FRONT + 0.55); return b.skin(BODY, a, t + (p - 0.5) * 0.045, p > 0.1 && p < 0.9 ? u : u - 0.006); }, { pal: C.extra, len: 0.47, out: [0, 0, 0.5] }); const q = b.skin(BODY, FRONT - 0.35, 0.47, 0.012 + u); b.put(rbox(0.13, 0.082, 0.05, 0.02), CHEST, C.extra, { at: [q[0], (q[2] - 1) * 0.47, -q[1]], r: [0, -0.33, 0.18] }); b.put(rbox(0.1, 0.007, 0.052, 0.003), CHEST, C.steel, { at: [q[0], (q[2] - 1) * 0.47 + 0.018, -q[1] + 0.001], r: [0, -0.33, 0.18], shine: 0.6 }); } },
  skinny: { n: 'Skinny silk scarf', b: 'hommie', p: 260, f: (b) => { b.grid(CHEST, 28, 8, (u, v) => { const a = u * TAU, w = v * TAU, k = 0.0125 + 0.002 * Math.sin(a * 5 + 1); return [Math.sin(a) * (0.079 + Math.cos(w) * k), 0.008 + Math.sin(w) * k * 1.3 - 0.012 * Math.max(0, Math.cos(a)), Math.cos(a) * (0.078 + Math.cos(w) * k) + 0.006]; }, { wrap: true, pal: C.extra, flag: F.dots }); b.put(ball(0.019, 12, 9), CHEST, C.extra, { at: [0.012, -0.018, 0.094], s: [1, 1.1, 0.8], flag: F.dots }); tailOf(b, 0.03, -0.02, 0.36, 0.034, 0, F.dots); tailOf(b, -0.012, -0.02, 0.29, 0.034, 0, F.dots); } },
  chains: { n: 'Too many chains', b: 'eight', p: 420, f: (b, T) => { const d = T.puff ? 0.03 : 0.006; for (const [n, r, l, w] of [[40, 0.0052, 0.06, 0.082], [54, 0.0044, 0.115, 0.09], [66, 0.006, 0.175, 0.1]]) { const at = (a) => { const f = (1 + Math.cos(a)) / 2; return [Math.sin(a) * w * (1 - 0.18 * f * f), 0.004 - l * f * f, Math.cos(a) * 0.082 + 0.01 + d + 0.034 * f * f + l * 0.06 * f]; }; for (let i = 0; i < n; i++) b.put(ball(r, 7, 5), CHEST, C.extra, { at: at((i / n) * TAU), shine: 0.95 }); const e = at(0); if (l > 0.1) { b.put(ring(0.0105, 0.0036, 18), CHEST, C.extra, { at: [e[0], e[1] - 0.014, e[2] + 0.003], shine: 0.95 }); if (l > 0.15) b.put(ring(0.0132, 0.0042, 20), CHEST, C.extra, { at: [e[0], e[1] - 0.0375, e[2] + 0.003], shine: 0.95 }); } } } },
  wallet: { n: 'Wallet chain', b: 'curbrat', p: 160, f: (b) => { for (const [d, n] of [[0.1, 15], [0.065, 12]]) for (let i = 0; i <= n; i++) { const k = i / n, a = lerp(0.55, -0.95, k); b.put(ball(0.0062, 8, 6), HIPS, C.extra, { at: [Math.cos(a) * 0.165, -0.065 - d * Math.sin(k * PI), Math.sin(a) * 0.142], shine: 0.9 }); } } },
  bear: { n: 'Bear backpack', b: 'nana', p: 640, f: (b, T) => { const z = -0.17 - (T.puff ? 0.03 : T.hood === 1 ? 0.02 : 0.004), P = (at, s, pal = C.extra, flag = F.fuzz) => b.put(ball(1, 18, 13), CHEST, pal, { at: [at[0], at[1], at[2] + z], s, flag }); P([0, -0.22, 0], [0.088, 0.095, 0.066]); P([0, -0.085, -0.006], [0.078, 0.07, 0.064]); for (const s of [-1, 1]) { P([s * 0.058, -0.028, -0.004], [0.028, 0.028, 0.017]); P([s * 0.09, -0.185, -0.012], [0.03, 0.052, 0.03]); P([s * 0.058, -0.302, -0.022], [0.036, 0.03, 0.042]); b.put(ball(0.008, 9, 7), CHEST, C.dark, { at: [s * 0.028, -0.074, z - 0.068], shine: 0.8 }); } P([0, -0.1, -0.058], [0.032, 0.025, 0.02], C.white); b.put(ball(1, 9, 7), CHEST, C.dark, { at: [0, -0.09, z - 0.077], s: [0.01, 0.007, 0.006], shine: 0.6 }); straps(b, C.extra, T.puff ? 0.013 : 0.007); } },
};
function straps(b, pal, up) { for (const s of [-1, 1]) for (const [c, t0, t1] of [[FRONT, 0.36, 0.985], [BACK, 0.8, 0.985]]) b.grid(BODY, 3, 12, (u, v) => { const t = lerp(t0, t1, v), a = c + s * (c < 0 ? 1 : -1) * lerp(c < 0 ? 0.78 : 0.4, 0.62, v) + (u - 0.5) * 0.2; return b.skin(BODY, a, t, u > 0.1 && u < 0.9 ? up : up - 0.007); }, { pal, len: 0.47, out: [0, 0, 0.6] }); }
function tailOf(b, x, y, l, w, fringe = 0, flag = F.knit) { const a0 = FRONT + x * 6.2; b.grid(BODY, 5, 12, (u, v) => { const t = 0.955 - (v * l) / 0.47; return b.skin(BODY, a0 + (u - 0.5) * (w / 0.15), t, u > 0.05 && u < 0.95 ? 0.021 : 0.01); }, { pal: C.extra, flag, len: 0.47, both: true, out: [0, 0, 0.6] }); if (fringe) for (let i = 0; i < 6; i++) { const t = 0.955 - l / 0.47, a = a0 + ((i + 0.5) / 6 - 0.5) * (w / 0.15); b.grid(BODY, 2, 3, (u, v) => b.skin(BODY, a + (u - 0.5) * 0.05, t - v * 0.055, 0.017), { pal: C.extra, len: 0.47, both: true, out: [0, 0, 0.6] }); } void y; }
export const matOf = (T) => MAT[T.mat] || 0, pmatOf = (P) => PMAT[P.mat] || 0;
export { THREE, ring };
