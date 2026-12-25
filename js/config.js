// Almost every number and word you might want to change lives here.
export const VERSION = '1.13.1';
// Make this one higher every time you put new files online. Pages that are still open see it and get the new files (js/fresh.js)
export const BUILD = 10;
export const MAX_PLAYERS = 8;   // in a party
export const MAX_SESSION = 12;  // in one room of the big session
// The address of your own server for the big session and parties, like 'wss://sundown-skate.YOUR-NAME.workers.dev'.
// README.md shows how to get one for free. With it nobody can see another player's internet address.
// Empty = the browsers connect straight to each other. This is no secret, and there is no password in this file.
export const SERVER = 'wss://sundown-skate.matchafeminist.workers.dev';

// ---- how skating feels ----------------------------------------------------------------------
export const SKATE = {
  gravity: 9.8,
  push: 1.75,          // speed one push adds (meters per second)
  pushTime: 0.92,      // seconds per push
  topPush: 7.4,        // pushing can not make you faster than this (about 27 km/h)
  drag: 0.0062,        // air. Higher = slower downhill
  brake: 4.2,
  skid: 9.5,           // sliding to a stop: speed you lose every second
  turn: 1.75,          // smallest circle you can ride, in meters
  carve: 10.5,         // how hard you can lean at speed
  pump: 2.7,           // speed you gain by pumping ramps
  topPump: 9.6,
  ollieMin: 2.7, ollieMax: 3.85, // a tap is about 37 cm high, a full crouch about 75 cm
  charge: 0.42,        // seconds to crouch all the way
  spin: 6.6, spinUp: 26, // how fast you can turn in the air
  slam: 10.2,          // landing harder than this always hurts
  sketchy: 7.8,
  cleanAngle: 26, okAngle: 52, // landing sideways: degrees that are clean / just about fine
  railReach: 0.62,     // how close you must be to catch a rail
  balance: 1,          // 1 = normal. Lower makes grinds and manuals easier
  boosts: 2,           // how many boosts you can save up
  boost: 4.7,          // speed one boost adds (meters per second)
  boostFill: 14,       // seconds until an empty boost is full again
  boostPoints: 4500,   // or this many trick points
  boostRest: 1.6,      // seconds until you can use the next one
  boostBack: 4,        // a line this good gives you a boost back at once (3 = Wild, 4 = Insane, see js/skate/combo.js)
};

// ---- ready-made outfits -----------------------------------------------------------------------
const base = { skin: '#e8b48f', hair: 'short', hairC: '#4a2f27', hat: 'none', hatC: '#e99e54', hat2C: '#f6e6c8', face: 'none', top: 'hoodie', topC: '#e99e54', top2C: '#f7e7cf', pat: 0, pic: 0, pants: 'baggy', pantsC: '#2a3050', pants2C: '#1a1f38', shoes: 'low', shoeC: '#c9473d', soleC: '#f7efe2', extra: 'none', extraC: '#46101f', size: 1, topV: 0, pantsV: 0, shoeV: 0, hatV: 0, faceV: 0, extraV: 0 };
export const LOOKS = [
  { ...base, n: 'Golden Hour' },
  { ...base, n: 'Cherry Beanie', hair: 'long', hairC: '#2a1c22', hat: 'beanie', hatC: '#46101f', hat2C: '#7a2337', top: 'tee', topC: '#f2e3c9', top2C: '#c9473d', pic: 1, pants: 'wide', pantsC: '#6f7f5a', skin: '#c98a62' },
  { ...base, n: 'Beach Day', hair: 'afro', hairC: '#1f1618', top: 'longtee', topC: '#2f7f8c', top2C: '#f6e2b8', pat: 1, pants: 'shorts', pantsC: '#d8b98a', skin: '#8a5638', shoes: 'high', shoeC: '#f3c23c', face: 'round', extraC: '#2a2330' },
  { ...base, n: 'Lumberjack', hat: 'capback', hatC: '#28324f', hat2C: '#e8553d', top: 'flannel', topC: '#b8433a', top2C: '#2a1f2f', pat: 2, pants: 'straight', pantsC: '#3a3740', hair: 'mullet', hairC: '#c9965a' },
  { ...base, n: 'Marshmallow', hat: 'bucket', hatC: '#8fb58a', hat2C: '#f6e6c8', top: 'puffer', topC: '#d94f70', pants: 'jogger', pantsC: '#e8dcc8', pants2C: '#cdbfa8', hair: 'dreads', hairC: '#3a2320', skin: '#a56a45' },
  { ...base, n: 'First Team', hair: 'buns', hairC: '#e06a8c', top: 'varsity', topC: '#3a5a8c', top2C: '#f4e8d2', pic: 3, pants: 'cargo', pantsC: '#7a6f5a', skin: '#f4cdb0', face: 'plaster', extraC: '#f2b13c' },
  { ...base, n: 'Safety First', hat: 'helmet', hatC: '#4aa3a2', hat2C: '#f6e6c8', top: 'overall', topC: '#f0c65a', pants: 'baggy', pantsC: '#4a6a8c', hair: 'pony', hairC: '#7a3f22' },
  { ...base, n: 'Night Owl', top: 'hoodup', topC: '#5a4a7a', top2C: '#e9d8f0', hair: 'none', face: 'shades', pants: 'wide', pantsC: '#22202a', extraC: '#2a2330' },
  { ...base, n: 'Old School', hair: 'mohawk', hairC: '#6fd0a8', top: 'vest', topC: '#2f2a36', top2C: '#f2e3c9', pants: 'stripe', pantsC: '#c9473d', pants2C: '#f7e7cf', shoes: 'high', shoeC: '#22202a', skin: '#f0c4a0', face: 'shades', extraC: '#c9473d' },
  { ...base, n: 'Grandma Knit', hair: 'curly', hairC: '#d9d2dc', top: 'sweater', topC: '#7fa08a', top2C: '#f6e6c8', pat: 4, pants: 'straight', pantsC: '#8a6f7c', shoes: 'chunky', shoeC: '#f6e6c8', face: 'round', extraC: '#8a4a4a', skin: '#f2cbb0' },
  { ...base, n: 'Summer Jersey', hat: 'band', hatC: '#f7efe2', hair: 'messy', hairC: '#1f1618', top: 'jersey', topC: '#e8553d', top2C: '#f7efe2', pants: 'long', pantsC: '#2a3050', shoes: 'chunky', shoeC: '#f7efe2', skin: '#b97a52' },
  { ...base, n: 'Rainy Tuesday', hat: 'pompom', hatC: '#f2b13c', hat2C: '#f7efe2', hair: 'bob', hairC: '#6a3a2a', top: 'puffer', topC: '#3f6f8c', top2C: '#f2b13c', pants: 'baggy', pantsC: '#5a4a3f', shoes: 'slip', shoeC: '#3a3740', extra: 'scarf', extraC: '#c9473d' },
];
// Colors you can pick in the closet.
export const COLORS = { skin: ['#fbe0cc', '#f4cdb0', '#e8b48f', '#d39c72', '#c98a62', '#a56a45', '#8a5638', '#5f3a28', '#9fd0a0', '#a7b4f0'], hair: ['#1f1618', '#3a2320', '#4a2f27', '#7a3f22', '#c9965a', '#ecd08a', '#d9d2dc', '#c9473d', '#e06a8c', '#5a6fd0', '#6fd0a8', '#8a5ab0'], cloth: ['#f7efe2', '#d8b98a', '#e99e54', '#f2b13c', '#e8553d', '#c9473d', '#46101f', '#d94f70', '#f0a8b8', '#8a5a9a', '#5a4a7a', '#28324f', '#3a5a8c', '#7fb0d0', '#2f7f8c', '#8fb58a', '#5f7a4a', '#7a6f5a', '#6a4a3a', '#8a8492', '#3a3740', '#17141c'] };
