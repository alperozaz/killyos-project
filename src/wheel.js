// G held down: a ring of everything on him that can be thrown. Whatever is nearest the cursor is the one he takes when the key comes up.
import { ITEMS } from './sim.js';
import { picture } from './wares.js';
const { min, max, hypot, sin, cos, PI } = Math, HOLD = .22, INNER = 10;
export class Wheel {
  constructor(app) {
    this.a = app; this.on = 0; this.t = -1; this.i = -1; this.L = []; const el = this.el = document.getElementById('wheel'), eat = e => { e.preventDefault(); e.stopPropagation(); };
    // while it is open the mouse belongs to it: a click takes, the right button leaves things as they were
    addEventListener('pointermove', e => { if (this.on && document.pointerLockElement === null && e.pointerType !== 'touch') this.at(e.clientX, e.clientY); }, true);
    for (const n of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'contextmenu']) addEventListener(n, e => {
      if (this.on && (e.pointerType !== 'touch' || el.contains(e.target)) && n === 'pointerdown') { eat(e); this.late = performance.now(); if (e.button === 2) return this.off(); if (e.pointerType === 'touch') { if (hypot(e.clientX - this.x0, e.clientY - this.y0) < this.R * .42) return this.off(); this.at(e.clientX, e.clientY); } return this.take(); }
      // what is left of the click that closed it does nothing else
      if (this.late && n !== 'pointerdown') { eat(e); if (n === 'click' || n === 'contextmenu') this.late = 0; } else if (n === 'pointerdown') this.late = 0;
    }, true); addEventListener('blur', () => this.off());
  }
  // everything he could throw now. A stone can always be picked up outside
  list() { const { toss } = this.a, L = toss.list(); if (!L.includes('stone') && toss.outside) L.push('stone'); if (!L.includes('stick') && toss.wood) L.push('stick'); return L; }
  get able() { const { a } = this, { me } = a; return me.mode === 'free' && !me.dead && !me.swim && !a.carry.lug && !a.busy(); }
  // pressed: just now. held: still down. A tap does what it always did, once the key is up again
  update(dt, pressed, held) {
    const { a } = this; if (pressed && a.carry.lug) return a.carry.lay(); if (this.on) { if (!this.able) return this.off(); if (!held && !this.stay) this.take(); return; }
    if (pressed) this.t = 0; if (this.t < 0) return; if (!held) { this.t = -1; return a.toss.toggle(); } if ((this.t += dt) > HOLD) { this.t = -1; this.open(); }
  }
  open() {
    const { a } = this; if (!this.able) return; const L = this.L = this.list(); if (!L.length) return a.toast(this.none()); a.choose.close(); a.lower();
    const W = innerWidth, H = innerHeight, two = L.length > INNER + 2, n0 = two ? INNER : L.length, k = this.k = min(1, (min(W, H) - 24) / (two ? 600 : 420)), R = this.R = 146 * k; this.x0 = W / 2; this.y0 = a.touch && H > W ? H * .36 : H / 2 - (H > 600 ? 20 : 0); this.stay = a.touch ? 1 : 0;
    // one ring, and a second one round it when he carries a great deal
    this.P = L.map((_, i) => { const out = i >= n0, m = out ? L.length - n0 : n0, j = out ? i - n0 : i, w = -PI / 2 + (j + (out ? .5 : 0)) / m * PI * 2, r = out ? R * 1.68 : R; return [this.x0 + cos(w) * r, this.y0 + sin(w) * r]; });
    this.el.innerHTML = `<i style="left:${this.x0}px;top:${this.y0}px;width:${R * 1.3}px;height:${R * 1.3}px"></i>${L.map((k, i) => `<div data-i="${i}" style="left:${this.P[i][0]}px;top:${this.P[i][1]}px;--k:${this.k}">${this.face(k)}${this.count(k)}</div>`).join('')}<p style="left:${this.x0}px;top:${this.y0}px;width:${R * 1.16}px"></p>`; this.el.classList.toggle('tap', !!this.stay); this.el.hidden = false; this.on = 1; this.i = -1; a.snd.play('ui', .5);
    // through his own eyes there is no cursor: it starts in the middle, on the thing he threw last
    if (a.eyes.on || this.stay) { this.x = this.x0; this.y = this.y0; this.mark(max(0, this.first)); } else this.at(...a.cursor());
  }
  none() { return 'Nothing to throw. Empty bottles and cans will do, and outside there are stones.'; }
  get first() { const { toss } = this.a; return this.L.indexOf(toss.on ? toss.k : toss.last); }
  face(k) { return `<img src="${this.pic(k)}" alt="">`; }
  // what stands in the middle: the name, and a line below
  info(k) { const { toss } = this.a; return [ITEMS[k][0], toss.has(k) ? toss.say(k) : 'Pick one up off the ground']; }
  count(k) { const n = this.a.sim.n(k); return this.a.toss.arm(k) ? '' : n ? n > 1 ? `<b>${n}</b>` : '' : '<b>+</b>'; }
  pic(k) { const { a } = this; return a.toss.arm(k) ? a.arms.icon(k) : picture(a.gfx.r, k); }
  // the cursor is there
  at(x, y) { this.x = x; this.y = y; let n = 0, d = 1e9; this.P.forEach((p, i) => { const e = hypot(p[0] - x, p[1] - y); if (e < d) { d = e; n = i; } }); this.mark(n); }
  // through his own eyes the mouse only pushes
  nudge(mx, my) { let x = this.x + mx - this.x0, y = this.y + my - this.y0; const l = hypot(x, y), m = this.R * (this.L.length > INNER + 2 ? 1.7 : 1); if (l > m) { x *= m / l; y *= m / l; } if (l > 14) this.at(this.x0 + x, this.y0 + y); else { this.x = this.x0 + x; this.y = this.y0 + y; } }
  mark(n) {
    if (n === this.i) return; const { a } = this, k = this.L[this.i = n]; for (const e of this.el.querySelectorAll('[data-i]')) e.classList.toggle('on', +e.dataset.i === n); const [n_, s_] = this.info(k);
    this.el.querySelector('p').innerHTML = `<b>${n_}</b><small>${s_}</small>${this.stay ? '<small>Tap here to close</small>' : ''}`; a.snd.play('ui', .25);
  }
  take() { const k = this.L[this.i], { toss } = this.a; this.off(); if (!k) return; if (toss.has(k)) { if (!toss.on || toss.k !== k) toss.ready(k); } else { toss.off(1); toss.gather(() => toss.ready(k), k); } }
  off() { this.t = -1; if (!this.on) return; this.on = 0; this.stay = 0; this.el.hidden = true; }
}
