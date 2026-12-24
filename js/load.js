// The loading screen: a line of text and a bar that shows how far it is.
const box = document.getElementById('load'), text = box && box.querySelector('p'), bar = box && box.querySelector('.bar'), fill = bar && bar.querySelector('i');
const FILES = 78; // about how many files the game has: the bar counts them as they come in
let at = 0;
export const say = (t) => { if (text) text.textContent = t; };
// k = how much is done, from 0 to 1. sec = how long the bar takes to get there. It never goes back
export function upTo(k, sec = 0.35) { if (!fill || k <= at) return; at = Math.min(1, k); fill.style.transition = `transform ${sec}s ${sec > 1 ? 'cubic-bezier(.1, .6, .3, 1)' : 'ease-out'}`; fill.style.transform = `scaleX(${at})`; bar.setAttribute('aria-valuenow', Math.round(at * 100)); }
// Moves the bar from one place to another while the files of the game come in. Gives back a function that stops it
export function count(from, to) {
  let n = 0; if (typeof PerformanceObserver !== 'function') { upTo(to, 3); return () => {}; }
  const o = new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name.startsWith(location.origin) && e.name.includes('/js/')) n++; upTo(from + (to - from) * Math.min(1, n / FILES)); });
  try { o.observe({ type: 'resource' }); } catch { upTo(to, 3); } return () => o.disconnect();
}
export function fail(t) { say(t); if (box) box.classList.add('bad'); }
export function done() { if (!box) return; upTo(1, 0.25); setTimeout(() => { box.classList.add('gone'); setTimeout(() => box.remove(), 700); }, 260); }
