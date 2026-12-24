// Names. A new skater gets a funny one, and rude ones from strangers never reach your screen.
const A = 'Sunny Mellow Rusty Lucky Fuzzy Salty Jumpy Cosmic Turbo Breezy Snappy Sleepy Wobbly Neon Dizzy Cozy Zippy Golden Crispy Funky'.split(' ');
const B = 'Ollie Wheel Ramp Deck Curb Kicker Pigeon Otter Taco Waffle Cactus Gecko Panda Pickle Noodle Muffin Donut Falcon Turtle Rocket'.split(' ');
const pick = (L) => L[Math.floor(Math.random() * L.length)];
export const nick = () => `${pick(A)} ${pick(B)}`;

// Rude words, with every letter moved 13 places so that nobody has to read them here.
// The first list counts anywhere in a word, the second one only as a whole word
const ANY = 'shpx fuvg ovgpu phag avttre avttn snttbg ergneq juber cbea uvgyre anmv crqbcuvyr cravf intvan nffubyr qvyqb encvfg zbyrfg onfgneq zbgureshpx jrgonpx puvax tbbx'.split(' ');
const WORD = 'nff nefr frk frkl encr snt snttl phz qvpx pbpx chffl gvg gvggl obbo obbovr nahf fyhg fyhggl crqb xlf xxx cvff jnax jnaxre gjng abapr ubeal ahqr ahqrf nany fcvp xvxr genaal qlxr'.split(' ');
const back = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97));
// Every letter may be repeated ("fuuun" is "fun"), but double letters in the list have to be at least double
const rule = (w) => back(w).replace(/(.)\1*/g, (run) => run + '+');
const anyR = new RegExp(ANY.map(rule).join('|')), wordR = new RegExp(`^(?:${WORD.map(rule).join('|')})s*$`);
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };
const plain = (s) => s.normalize('NFKD').toLowerCase().replace(/[013457 8@$!|]/g, (c) => LEET[c] || c).replace(/[^a-z]/g, '').replace(FINE, '');
// Fine words with a rude one inside
const FINE = /shiitake|scunthorpe|cocktail|peacock|hancock|dickens/g;
export function rude(name) {
  const parts = String(name).split(/[\s._\-*]+/).filter(Boolean), L = parts.map(plain).filter(Boolean); if (L.length > 1 && L.every((p) => p.length < 3)) L.push(L.join('')); if (L.length > 1 && L.some((p) => p.length === 1)) L.push(L.join(''));
  return L.some((p) => anyR.test(p) || wordR.test(p));
}
// Names come from other people: keep them short and plain.
export const cleanName = (s) => Array.from(String(s || '').slice(0, 200).normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 14).join('').trim();
export const tame = (name) => (name && !rude(name) ? name : 'Skater');
