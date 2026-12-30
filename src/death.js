// Dying and getting up again: the choice of a bed, the wait in it, and a bed of his own to come back to.
import { TAKEN, REST, wardBy } from './ward.js';
import { up, toLocal as local } from './inside.js';
const { hypot, max, floor, ceil, PI, atan2, abs } = Math, esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), far = d => d < 995 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1)} km`, cap = t => t[0].toUpperCase() + t.slice(1);
export class Death {
  constructor(a) {
    Object.assign(this, { a, el: document.getElementById('over'), html: '', busy: 0, full: [], sure: '' });
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (b && !b.disabled) this.pick(b.dataset.o); });
  }
  // where he lies, or is about to: { at, home, n, left }. Alone it is kept in his own save, together with the others the server has it
  get bed() { const { net, sim } = this.a; return net.on ? net.bed : sim.s.gone?.at ? sim.s.gone : null; }
  // where he fell
  get from() { return this.a.sim.s.lost || [this.a.me.p.x, this.a.me.p.z]; }
  // ---------- the bed he has made his own ----------
  // still there, and where it stands now
  own() {
    const { sim, net } = this.a, s = sim.s, B = s.bed; if (!B || !Array.isArray(B.at)) return null; if (B.k === 'cot') return net.guest ? B : null; if (B.k === 'fit') return s.room?.[B.id]?.['x' + B.i] ? null : B;
    const t = s.things.find(t => t.id === B.id); if (!t) return null; const dx = t.x - B.at[0], dz = t.z - B.at[2], a = B.at; return abs(dx) + abs(dz) < .02 ? B : { ...B, at: [t.x, a[1], t.z, t.a, a[4] + dx, a[5] + dz, a[6]] };
  }
  is(k, id, i) { const B = this.a.sim.s.bed; return !!B && B.k === k && (k === 'cot' || B.id === id && B.i === i); }
  // the line for a bed in the menu. st: where he goes to stand; at(): [x, y, z, which way] of whoever lies in it
  offer(add, o) {
    const { a } = this, mine = this.is(o.k, o.id, o.i); if (mine) return add('This is his base bed', () => { delete a.sim.s.bed; a.toast('Not his bed any more. Without one he comes round in a hospital.'); a.save(); }, { sub: 'Choose it to give it up' });
    add('Set as base bed', () => a.go(o.st(), () => { const { me } = a, [x, y, z, w] = o.at(), r = v => Math.round(v * 1000) / 1000; a.free(); a.sim.s.bed = { k: o.k, ...(o.id !== undefined ? { id: o.id } : 0), ...(o.i !== undefined ? { i: o.i } : 0), n: o.n, at: [x, y, z, w, me.p.x, me.p.z, atan2(x - me.p.x, z - me.p.z)].map(r) }; o.then?.(); a.snd.play('done', .7); a.toast('This is his bed now. If he dies he can come round here.'); a.draw(); a.save(); }), { sub: 'Where he comes round if he dies' });
  }
  // ---------- the beds of a hospital ----------
  // [x, y, z, which way, where he stands beside it x, z, which way]. In the clinics they are worked out from the plan: on the ground floor, and only those with a way to them from the door
  async beds(W) {
    if (W.beds) return W.beds; const { city, rooms } = this.a; await city.ready(W.x, W.z); let s = null; for (const c of city.ch.values()) for (const t of c.shops || []) if (t.k === 'clinic' && hypot(t.x - W.x, t.z - W.z) < 12) s = t; if (!s) return []; const t = up(s, 0), G = rooms.grid(t), L = []; let k = rooms.cell(t, G, s.u, .5); if (k < 0) k = rooms.cell(t, G, s.u, .5, 1.2); if (k < 0) return []; rooms.flood(G, k);
    for (const kind of ['sickbed', 'exam']) for (const f of t.fit) {
      if (f.t !== kind) continue; const F = rooms.frame(t, f), [x, z] = F.at(0, 0); let best = null, bd = 1e8; for (const [p, o] of [[0, F.d / 2 + .38], [0, -F.d / 2 - .38], [F.w / 2 + .38, 0], [-F.w / 2 - .38, 0], [.5, F.d / 2 + .38], [-.5, F.d / 2 + .38], [.5, -F.d / 2 - .38], [-.5, -F.d / 2 - .38]]) { const [X, Z] = F.at(p, o), [u, v] = local(t, X, Z), i = floor((u + t.w / 2) / G.C), j = floor(v / G.C); if (i < 0 || j < 0 || i >= G.nu || j >= G.nv || G.b[j * G.nu + i]) continue; const d = G.f[j * G.nu + i]; if (d < bd) { bd = d; best = [X, Z]; } }
      if (best && bd < 1e8) L.push([x, t.y + (kind === 'exam' ? .69 : .47), z, F.yaw + PI / 2, ...best, atan2(x - best[0], z - best[1])].map(v => Math.round(v * 1000) / 1000));
    } return L;
  }
  taken(b) { const near = q => q && hypot(q[0] - b[0], q[2] - b[2]) < .7 && abs(q[1] - b[1]) < 1; return this.full.some(near) || this.a.net.on && [...this.a.net.who.values()].some(p => p.dead && near(p.bed?.at)); }
  // ---------- choosing ----------
  async pick(o) {
    const { a } = this, { net, sim } = a; if (o === 'watch') { const L = net.mates, i = L.findIndex(p => p.id === net.watch); net.watch = L[i + 1]?.id || 0; return this.draw(); } if (o === 'back') { const d = a.dawn(); if (d) { a.adopt(d); a.toast(`Day ${a.sim.s.day}, again.`); } return; }
    if (o === 'new') { if (this.sure !== 'new') { this.sure = 'new'; return this.draw(); } return a.anew(); } if (this.busy || this.bed) return; this.busy = 1; this.sure = ''; this.draw(); let at, n; const home = o === 'home', from = this.from;
    if (home) { const B = this.own(); if (B) { at = B.at; n = B.n; } } else { const W = wardBy(...from), L = await this.beds(W).catch(() => []); let b = L.find(b => !this.taken(b)); n = W.n; if (!b) { const K = wardBy(-24, 0); b = K.beds.find(b => !this.taken(b)) || K.beds[0]; n = K.n; } at = b.slice(0, 7); }
    if (!at || !a.me.dead) { this.busy = 0; return this.draw(); } this.home = home; if (net.on) { this.asked = at; net.send({ k: 'bed', at, home: home ? 1 : 0, n }); setTimeout(() => { this.busy = 0; }, 2500); return; } this.busy = 0; sim.s.gone = { at, home: home ? 1 : 0, n, left: REST[home ? 'home' : 'ward'] }; a.save(); this.draw();
  }
  // somebody else was put there first
  refused() { this.full.push(this.asked); this.busy = 0; if (this.home) { this.a.toast('Somebody lies in that bed already.', 1); this.draw(); } else this.pick('ward'); }
  // ---------- each frame, for as long as he is down ----------
  update(dt) {
    const { a } = this, { me, net } = a, A = me.act ??= { t: 0 }, B = this.bed; A.t += dt; if (!net.on) a.pass(dt * a.PACE / 60); if (B && !(A.t < TAKEN && !me.ward && A.t < .5)) {
      a.bedded(B); B.left = max(0, B.left - dt); if (!net.on && B.left <= 0) return this.wake(); const w = net.on ? net.watching = net.mates.find(p => p.id === net.watch) || null : null; if (w?.at) { const X = w.x ?? w.at[0], Z = w.z ?? w.at[1]; me.p.set(X, w.y ?? a.city.floor(X, Z, 1e9), Z); } else me.p.set(me.ward[0], me.ward[1] - .5, me.ward[2]);
    }
    this.el.hidden = !B && A.t < TAKEN - .6; if (!this.el.hidden) this.draw();
  }
  wake(by) { const { a } = this, { sim } = a; delete sim.s.gone; this.hide(); this.full = []; a.fresh_(); return a.reborn(by).then(() => { a.keep(); a.save(); }); }
  hide() { this.el.hidden = true; this.html = ''; this.busy = 0; this.sure = ''; }
  draw() {
    const { a, el } = this, { net, sim } = a, B = this.bed, s = sim.s; let h; if (B) {
      const L = net.on ? net.mates : [], near = L.map(p => [hypot(p.at[0] - B.at[0], p.at[1] - B.at[2]), p.name]).sort((p, q) => p[0] - q[0])[0], w = net.on && net.watching; h = `<h2>${B.home ? 'In his own bed' : esc(B.n)}</h2><p>He gets up by himself in <b data-t></b>.${near ? ` A friend at the bed can get him up sooner. ${near[0] < 30 ? `${esc(near[1])} is close by.` : `${esc(near[1])} is ${far(near[0])} away.`}${a.coarse ? '' : ' Enter lets you talk to them.'}` : ''}</p><p>His things are on his body, and that is on its feet by now or soon will be.${w ? ` Watching ${esc(w.name)}.` : ''}</p>${L.length ? `<button data-o="watch">${w && L.indexOf(w) === L.length - 1 ? 'Back to his bed' : w ? 'Watch somebody else' : `Watch ${esc(L[0].name)}`}</button>` : ''}`;
    } else {
      const n = s.day - s.born, f = this.from, W = wardBy(...f), own = this.own(), was = s.bed && !own; h = `<h1>You died</h1><p>${n ? `${n} day${n > 1 ? 's' : ''}` : 'Less than a day'} survived, ${s.z.kills} of the dead put down. In about a minute his body gets up again, with everything he had on it. Put it down to get his things back.</p><h3>Where does he come round?</h3><div class="two"><button data-o="home" ${own && !this.busy ? '' : 'disabled'}>In his own bed<small>${own ? `${esc(cap(own.n))}, ${far(hypot(own.at[0] - f[0], own.at[2] - f[1]))} from here. 1 minute` : was ? 'The bed he had is gone' : 'He has none. Right click a bed, "Set as base bed"'}</small></button><button data-o="ward" ${this.busy ? 'disabled' : ''}>In the nearest hospital<small>${esc(W.n)}, ${far(hypot(W.x - f[0], W.z - f[1]))} from here. 2 minutes${net.on ? ', or until a friend gets him up' : ''}</small></button></div>${net.on ? '' : `<div class="less">${a.dawn() ? '<button data-o="back">Back to this morning</button>' : ''}<button data-o="new">${this.sure === 'new' ? 'Really start over? Click again' : 'Start over'}</button></div>`}`;
    }
    el.classList.toggle('bed', !!B); if (this.html !== h) { this.html = h; el.innerHTML = h; } const t = el.querySelector('[data-t]'); if (t) { const n = ceil(B.left), x = `${floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; if (t.textContent !== x) t.textContent = x; }
  }
}
