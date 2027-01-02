// What he plays on the guitar, and how well. Four pieces of his own, each a handful of chords, a way of picking them and a tune on top;
// how much of it comes out, how evenly and how clean, is up to his skill. Every string is a loop of noise that wears itself smooth (Karplus and Strong).
const { min, max, abs, floor, random, exp, round, PI, sin } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const OPEN = [40, 45, 50, 55, 59, 64];
// the frets from the lowest string to the highest, x for one that is left out, and how far down the neck the hand is
const CH = { Am: 'x02210', Em: '022000', F: '133211', C: 'x32010', Dm: 'xx0231', E: '022100', G: '320003', D: 'xx0232', E7: '020100', A7: 'x02020', B7: 'x21202', Dd: 'xx0230', Bm: 'x24432' }, NECK = { F: .1, B7: .2, C: .25, Bm: .5, G: .3, D: .15, Dm: .15, Dd: .15, Am: 0, E: 0, E7: 0, Em: 0, A7: .1 };
const notes = k => [...CH[k]].map((c, i) => c === 'x' ? 0 : OPEN[i] + +c);
// step: seconds from one to the next. n: steps in a bar. tap: the steps his foot goes down on. pat: what the right hand does on each of them. b: the lowest string of the chord, 2 and 5: the two above it, 0 to 5 otherwise with s in front,
// D and U: across all of them, down and up, d: only the low ones, p: two low strings at once, creeping up and back (the boogie). tune: a note for each step over every bar, - to let it ring
const P = s => s.trim().split(/\s+/), BAR = s => s.split('|').map(P);
export const TUNES = [
  { n: 'Night Watch', step: .235, n_: 8, tap: [0, 4], pat: P('b s3 s4 s5 s4 s3 s4 s3'), bars: P('Am Em F C Dm Am E E Am Em F C Dm E Am Am'),
    tune: BAR('76 - - - 74 - 72 - | 71 - - - - - 67 - | 69 - - 72 - - 77 - | 76 - - - 72 - - - | 74 - - 77 - - 76 74 | 72 - - - 76 - - - | 71 - - - 68 - 71 - | 76 - - - - - - - | 81 - - - 79 - 76 - | 79 - - - 71 - - - | 77 - - 76 - - 72 - | 76 - - - 79 - 76 - | 77 - 76 - 74 - 72 - | 71 - - 74 - - 68 - | 69 - - - - - 64 - | 69 - - - - - - -') },
  { n: 'Coast Road', step: .168, n_: 8, tap: [0, 2, 4, 6], pat: P('D - D U - U D U'), bars: P('G D Em C G D C C Em C G D Em C D G'),
    tune: BAR('- - - - 74 - 76 - | 78 - 76 - 74 - - - | 71 - - - 74 - 71 - | 72 - 76 - - - - - | 79 - - - 78 - 76 - | 74 - - - 69 - 74 - | 76 - - 74 - - 72 - | - - 72 74 76 - - - | 79 - - 79 - 78 76 - | 76 - - - 72 - - - | 74 - - 74 - 76 74 - | 69 - - - - - - - | 79 - - 78 - 76 74 - | 76 - 79 - 76 - 72 - | 74 - 72 - 69 - 66 - | 67 - - - - - - -') },
  // seven to the bar, two, two and three, as they dance along this coast
  { n: 'Poyraz', step: .142, n_: 7, tap: [0, 2, 4], pat: P('d - U - d U -'), bars: P('Em Em D Em Em D Bm Em G D Em Em G D Bm Em'),
    tune: BAR('76 - 79 - 78 76 - | 76 78 79 - 78 76 74 | 74 - 78 - 76 74 - | 76 - 71 - 71 - - | 76 - 79 - 81 79 78 | 78 - 76 - 74 76 78 | 74 - 73 - 71 73 74 | 76 - 76 - - - - | 83 - 83 - 81 79 - | 81 - 78 - 74 - - | 79 - 79 - 78 76 - | 76 78 79 81 79 - - | 83 - 81 - 79 81 79 | 78 - 76 - 74 - - | 74 73 71 - 73 74 78 | 76 - 76 - 76 - -') },
  { n: 'Empty Tank Blues', step: .172, n_: 12, tap: [0, 3, 6, 9], pat: P('p - p p - p p - p p - p'), bars: P('E7 A7 E7 E7 A7 A7 E7 E7 B7 A7 E7 B7'),
    tune: BAR('- - - - - - - - 67 68 - 71 | - - 69 - - 67 - - 64 - - - | - - - 74 - 71 68 - 71 - - - | - - - - - 64 67 - 68 71 - 74 | 76 - - 76 - 74 73 - 69 - - - | - - - - - 69 72 - 69 67 - 64 | 68 - - - - - 71 - 74 76 - - | - - 76 74 - 71 68 - 67 64 - - | 75 - - 74 - 71 69 - 66 - - - | 73 - - 72 - 69 67 - 64 - - - | 76 - 74 - 73 - 72 - 71 - - - | 71 - - - 63 - 66 - 69 - - -') },
];
// ---------- one note ----------
const bank = new Map();
function pluck(c, m, how) {
  const key = m + how; let e = bank.get(key); if (e) return e; const R = c.sampleRate, f = 440 * 2 ** ((m - 69) / 12), a = lerp(.5, .2, clamp((m - 48) / 34)), N = max(8, round(R / f + a)), dead = how === 'x', dur = dead ? .16 : lerp(2.1, 1.1, clamp((m - 40) / 45)), B = c.createBuffer(1, dur * R | 0, R), d = B.getChannelData(0), L = new Float32Array(N), soft = how === 'f' ? .30 : .55;
  let s = 0, t = 0; for (let i = 0; i < N; i++) { s += soft * (random() * 2 - 1 - s); L[i] = s; } for (let i = 0; i < N; i++) t += L[i]; t /= N;
  // plucked a fifth of the way along: that is what takes the buzz out of it
  const at = max(1, round(N * .2)), E = L.map((v, i) => v - t - .8 * (L[(i - at + N) % N] - t)), keep = (dead ? .90 : lerp(.9988, .9962, clamp((m - 40) / 45))); for (let i = 0, j = 0; i < d.length; i++) { const k = j + 1 === N ? 0 : j + 1, v = E[j]; d[i] = v; E[j] = keep * ((1 - a) * v + a * E[k]); j = k; }
  // the box: three places where the wood answers
  for (const [h, q, g] of [[104, 9, .55], [212, 11, .40], [430, 9, .22]]) { const w = 2 * PI * h / R, r = 1 - w / (2 * q), b1 = 2 * r * Math.cos(w), b2 = -r * r, k = (1 - r) * g * 2.2; let y1 = 0, y2 = 0; for (let i = 0; i < d.length; i++) { const y = k * d[i] + b1 * y1 + b2 * y2; y2 = y1; y1 = y; d[i] += y; } }
  let p = 0; for (const v of d) p = max(p, abs(v)); const n = .05 * R | 0; for (let i = 0; i < d.length; i++) d[i] *= (i > d.length - n ? (d.length - i) / n : 1) * min(1, i / 20) / (p || 1); e = { b: B, hz: f * (N - a) / R }; bank.set(key, e); return e;
}
// played by audio.js, wherever the sound is: '^' and the note, how it is struck (n, f softly with the thumb, x deadened) and how many thousandths of a second from now
export function string(s, k) {
  const { c } = s, [m, how, ms] = k.split(','), v = s.k ?? 1; if (!c || v < .01) return; const e = pluck(c, +m, how), t = c.currentTime + ms / 1000, b = c.createBufferSource(), a = c.createGain(); b.buffer = e.b; b.playbackRate.value = e.hz; a.gain.value = .095 * v; let o = a; if (v < .2) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400 + 9000 * v; a.connect(f); o = f; } b.connect(a); o.connect(s.to); b.start(t);
}
// ---------- somebody playing ----------
// say(note, how, loudness, seconds from now). l: how good he is, 0 to 1
export class Player {
  constructor(n, l, say) { Object.assign(this, { n, l, say, t: 0, due: .25, i: 0, bar: 0, round: 0, st: 0, go: 0, neck: 0, tap: 0, beat: 0, count: 0 }); }
  get T() { return TUNES[this.n]; }
  // on to another one, after a breath
  turn(n = (this.n + 1) % TUNES.length) { this.n = n; this.i = this.bar = this.round = 0; this.due = this.t + .45; }
  tick(dt) {
    this.t += dt; let k = 0; while (this.due < this.t + .07 && k++ < 6) this.next(); if (this.due < this.t - .3) this.due = this.t; this.st += (this.go - this.st) * (1 - exp(-dt * 16)); this.neck += ((NECK[this.T.bars[this.bar]] ?? 0) - this.neck) * (1 - exp(-dt * 9)); this.tap = max(0, this.tap - dt * 4.5);
  }
  // one step of the piece. What he cannot do yet comes out late, dull, wrong or not at all
  next() {
    const { T, l } = this, e = 1 - l, C = notes(T.bars[this.bar]), low = C.findIndex(n => n), p = T.pat[this.i], wait = max(0, this.due - this.t), step = T.step * (1 + .34 * e), on = T.tap.includes(this.i), say = (m, how, v, d = 0) => this.say(random() < .11 * e * e + .02 * e ? m + (random() < .5 ? 1 : -1) : m, random() < .17 * e ? 'x' : how, v * (1 - .45 * e * random()), wait + max(0, d + (random() - .5) * .05 * e));
    // a beginner has to look for the next chord, and sometimes begins again
    if (!this.i && this.seen !== this.count) { this.seen = this.count; if (this.count && random() < .5 * e * e) { this.due += .12 + random() * .4 * e; if (this.fix !== this.bar && e > .45 && random() < .3) { this.fix = this.bar; this.bar = max(0, this.bar - 1); } return; } }
    this.play(C, low, p, on, say, step);
  }
  play(C, low, p, on, say, step) {
    const { T, l } = this, e = 1 - l, top = l > .3 ? T.tune[this.bar][this.i] : '-', lead = top !== '-' && (l > .55 || on || this.i % 2 === 0), v = (on ? .62 : .46) * (lead ? .72 : 1); if (on) { this.tap = 1; this.beat = this.t; }
    const across = (L, up, g) => { const S = up ? [...L].reverse() : L; S.forEach((m, j) => { if (m && random() > .16 * e) say(m, 'n', g * (1 - .05 * j) * .62, j * lerp(.022, .009, l)); }); this.go = up ? 1 : -1; };
    if (p === 'D') across(C, 0, v); else if (p === 'U') across(C.slice(2), 1, v * .75); else if (p === 'd') across(C.slice(low, low + 3), 0, v * 1.1);
    else if (p === 'b') { say(C[low], 'f', v * 1.25); this.go = -.5; } else if (p[0] === 's') { const m = C[+p[1]]; if (m) say(m, 'f', v * .9); this.go = .25 * (+p[1] - 3); }
    else if (p === 'p') { const r = C[low], q = this.i / 3 | 0; say(r, 'n', v * .62); say(r + (l < .2 ? 7 : [7, 9, 10, 9][q]), 'n', v * .47, .006); this.go = this.i % 3 ? .8 : -.8; }
    // the tune on top, and once he is good the little slides and answers that make it his
    if (lead) { const m = +top; if (l > .7 && random() < .22) { say(m - (T.n_ === 7 ? 1 : 2), 'n', .42); say(m, 'n', .74, .055); } else say(m, 'n', lerp(.58, .78, l)); if (l > .8 && on && random() < .3) say(m - 12, 'f', .36, .004); }
    else if (l > .75 && p === '-' && random() < .10) say(C[low] + (random() < .5 ? 2 : -1), 'f', .30);
    this.due += step * (1 + (random() - .5) * .16 * e); if (++this.i >= T.n_) { this.i = 0; this.count++; if (++this.bar >= T.bars.length) { this.bar = 0; this.fix = -1; if (++this.round > 1) this.turn(); } }
  }
}
