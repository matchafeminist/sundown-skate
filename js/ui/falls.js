// What the game says when you fall. Add your own lines: the list name is the reason you fell.
const LINES = {
  // you rode or flew into something
  wall: ['The wall did not move', 'Knock knock. It\'s a wall', 'That wall has been there all day', 'Walls: still solid', 'You found the wall!', 'Parked it', 'Wall 1, you 0', 'Shortcut denied'],
  // the board was still flipping when you came down
  flip: ['The board had other plans', 'Almost caught it. Almost', 'Flip first, land second', 'The board was not done yet', 'Your ankles want a word', 'Board landed. You did not'],
  // you came down from too high
  hard: ['That was higher than it looked', 'Knees not included', 'The stairs were right there', 'Flat landing, flat skater', 'What goes up...', 'Next time, bring a pillow'],
  // the board was not level with the ground
  tilt: ['Wheels go on the bottom', 'You and the ramp disagreed', 'So close to being the right way up', 'Interesting angle'],
  // you landed sideways
  sideways: ['Wheels only roll two ways', 'Sideways is not a direction', 'A little more spin. Or a little less', 'Drifting is for cars'],
  // you were still holding the board
  grab: ['You can let go now', 'Too attached to your board', 'Hands off before landing'],
  // a small edge stopped the wheels
  trip: ['Tiny curb, big drama', 'That curb came out of nowhere', 'Tripped over the level design', 'Mind the step', 'Jump next time. It\'s the big key'],
  // you lost your balance on a rail or a ledge
  balance: ['Wobble, wobble, floor', 'Balance is a team sport', 'The dot left. So did you', 'Gravity picked a side', 'Rail says no'],
  water: ['Skateboards can\'t swim', 'Free bath!', 'The fish are confused', 'Wrong kind of board', 'Splash zone', 'Your shoes will need a week'],
  rail: ['Over the rail, not through it', 'Right in the shins', 'The rail won that one', 'Grind it, don\'t hug it'],
  // fits every fall
  any: ['The ground says hi', 'Gravity 1, you 0', 'New trick: the Pancake', 'Smooth. Like gravel', 'That was a warm-up', 'The floor needed a hug', 'Nobody saw that. Probably', 'Have you tried not falling?', 'That will buff right out', 'Very brave. Very flat', 'Your knees filed a complaint', 'Just checking the ground. It\'s there', 'And that is why helmets exist', 'Nap time', '10 out of 10 for the flop', 'The pigeons are laughing'],
  // you were going really fast
  fast: ['At least you were fast', 'Fast is fun. Stopping is harder', 'You arrived before your board did', 'Brakes? Never heard of them'],
  // a big line is gone
  lost: ['Let\'s pretend that one counted', 'And it was going so well', 'We don\'t talk about that line', 'So close it hurts. Literally', 'That one would have been a story'],
  // the third fall in a short time
  again: ['Again? Bold', 'The ground knows your name now', 'Ground club: gold member', 'Practice makes... ouch', 'Best friends with the floor'],
};

const bag = {}; let last = '';
// Goes through a whole list before anything comes back
function draw(k) {
  let b = bag[k]; if (!b || !b.length) { b = bag[k] = LINES[k].slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b[b.length - 1] === last) b.reverse(); }
  return (last = b.pop());
}
// o: { why, v = how fast you were, lost = points that are gone, again = falls in the last half minute }
export function fallLine(o) {
  const r = Math.random(); if (o.why === 'water') return draw('water'); if (o.lost >= 2000 && r < 0.75) return draw('lost'); if (o.again >= 3 && r < 0.5) return draw('again'); if (o.v > 10 && r < 0.35) return draw('fast'); return draw(LINES[o.why] && r < 0.72 ? o.why : 'any');
}
export const FALLS = LINES;
