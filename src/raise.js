// Build mode: choosing, placing, and the queue of jobs that follows.
import * as THREE from 'three';
import { BUILD, nameOfPiece } from './build.js';
import { maxHp } from './base.js';
import { ITEMS } from './sim.js';
const { max, min, ceil, floor, hypot } = Math;
export const costText = (c, inv) => Object.entries(c).map(([k, n]) => `<span class="${(inv[k] || 0) < n ? 'no' : ''}">${n} × ${ITEMS[k][0]}</span>`).join(', ');
// what a job on a finished piece costs, or gives back
export const mendCost = s => { const gap = 1 - s.hp / maxHp(s), o = {}; if (gap < .04) return null; for (const [k, n] of Object.entries(BUILD[s.t].lv[(s.lv || 1) - 1].cost)) { const q = ceil(n * gap * .7 - .05); if (q > 0) o[k] = q; } return o; };
export const raiseCost = s => BUILD[s.t].lv[s.lv]?.cost || null;
export const refund = s => { const o = {}; if (s.t === 'shutter') return o; for (let i = 0; i < s.lv; i++) for (const [k, n] of Object.entries(BUILD[s.t].lv[i].cost)) o[k] = (o[k] || 0) + (s.p !== undefined ? floor(n * (1 - s.p) + .5) : floor(n * .5 * (.4 + .6 * s.hp / maxHp(s)) + .5)); return o; };
const TOOL = { fix: ['Mend', 'Choose something damaged'], up: ['Reinforce', 'Choose a wall, gate or fence panel'], down: ['Take down', 'Half the materials come back'] };
export class Builder {
  constructor(a) { this.a = a; this.on = null; this.r = 0; this.jobs = []; this.at = null; this.rc = new THREE.Raycaster(); this.v = new THREE.Vector2(); this.el = document.getElementById('place'); this.key = ''; this.el.addEventListener('click', e => { const k = e.target.dataset.p; if (!k) return; a.snd.play('ui'); if (k === 'turn') this.turn(); if (k === 'put') this.put(); if (k === 'list') { this.stop(); a.open('build'); } if (k === 'end') this.stop(); }); }
  start(t) { const { a } = this; if (a.me.wheels) return a.toast(a.me.mode === 'drive' ? 'Get out first.' : 'Get off the bike first.', 1); a.closePanel(); this.on = TOOL[t] ? { tool: t } : { t }; this.key = ''; a.view.hg = max(a.view.hg, 8.6); if (a.coarse || !this.at) { const f = a.me; this.pos = [f.p.x + Math.sin(f.yaw) * 1.8, f.p.z + Math.cos(f.yaw) * 1.8]; } document.body.classList.add('placing'); document.getElementById('toast').classList.remove('on'); }
  stop() { if (!this.on) return; this.on = null; this.a.base.ghost(null); this.a.base.mark(null); this.el.hidden = true; document.body.classList.remove('placing'); }
  turn() { this.r = (this.r + 1) % 4; this.key = ''; }
  aim(x, y) { this.at = [x, y]; this.pos = null; }
  ground() { if (this.pos) return this.pos; if (!this.at) return null; const { a } = this; this.v.set(this.at[0] / innerWidth * 2 - 1, 1 - this.at[1] / innerHeight * 2); this.rc.setFromCamera(this.v, a.cam); const { origin: o, direction: d } = this.rc.ray, t = (a.me.p.y - o.y) / d.y; return [o.x + d.x * t, o.z + d.z * t]; }
  pick() { if (!this.at) return null; const { a } = this; this.v.set(this.at[0] / innerWidth * 2 - 1, 1 - this.at[1] / innerHeight * 2); this.rc.setFromCamera(this.v, a.cam); return a.base.ray(this.rc.ray.origin, this.rc.ray.direction, this.on.tool === 'fix'); }
  update() {
    const { a, on } = this; if (!on) return; const inv = a.sim.stock; let k, h;
    if (on.t) { const g = this.ground(), B = BUILD[on.t]; if (!g) return a.base.ghost(null); const [x, z] = a.base.snap(on.t, g[0], g[1], this.r), why = a.base.blocked(on.t, x, z, this.r, [...a.bikeCircles(), ...a.carry.circles()]), can = a.sim.has(B.lv[0].cost); Object.assign(on, { x, z, why: why || (can ? null : 'Not enough materials') }); a.base.ghost(on.t, x, z, this.r, !on.why); k = on.t + on.why + JSON.stringify(B.lv[0].cost) + Object.keys(B.lv[0].cost).map(q => inv[q]) + this.jobs.length; h = () => `<div><b>${B.name}</b><small>${on.why ? `<span class="no">${on.why}</span>` : costText(B.lv[0].cost, inv)}</small></div><button data-p="turn">Rotate${a.coarse ? '' : ' (R)'}</button>${a.coarse ? `<button class="go" data-p="put" ${on.why ? 'disabled' : ''}>Place</button>` : ''}<button data-p="list">List</button><button data-p="end">Done</button>`; }
    else { const s = this.pick(), [why, c] = s ? this.check(s) : []; on.s = s; on.why = why; a.base.mark(s, on.tool === 'down' || !!why); k = on.tool + (s ? a.base.list.indexOf(s) + '|' + s.hp + s.lv : '') + why + Object.values(inv).join(); h = () => `<div><b>${TOOL[on.tool][0]}${s ? ': ' + nameOfPiece(s).toLowerCase() : ''}</b><small>${s ? why ? `<span class="no">${why}</span>` : on.tool === 'down' ? `Gives back ${Object.keys(c).length ? costText(c, c) : 'nothing'}` : costText(c, inv) : TOOL[on.tool][1]}</small></div><button data-p="list">List</button><button data-p="end">Done</button>`; }
    if (k !== this.key) { this.key = k; this.el.innerHTML = h(); this.el.hidden = false; }
  }
  check(s) { const t = this.on.tool, i = this.a.sim; if (t === 'down') return [null, refund(s)]; if (s.p !== undefined) return ['Not finished yet']; const c = t === 'fix' ? mendCost(s) : raiseCost(s); if (!c) return [t === 'fix' ? `Sound, ${Math.round(s.hp / maxHp(s) * 100)}%` : 'Cannot be made any stronger']; if (t === 'up' && mendCost(s)) return ['Mend it first']; return [i.has(c) ? null : 'Needs ' + Object.entries(c).map(([k, n]) => `${n} × ${ITEMS[k][0]}`).join(', '), c]; }
  // a click or a tap on the yard
  click(x, y, touch) { const { a, on } = this; if (touch || on.tool) this.aim(x, y); if (on.t) { if (!touch) this.put(); return; } this.update(); if (!on.s) return; if (on.why) return a.toast(on.why, 1); this.order(on.tool, on.s); }
  put() { const { a, on } = this; this.update(); if (!on?.t) return; if (on.why) return a.toast(on.why, 1); a.sim.take(BUILD[on.t].lv[0].cost); const s = a.base.add({ t: on.t, x: on.x, z: on.z, r: this.r, p: 0 }); a.snd.play('ui'); this.order('build', s); this.pos = a.coarse ? [on.x + (this.r % 2 ? 0 : 2), on.z + (this.r % 2 ? 2 : 0)] : null; a.save(); }
  order(k, s) { if (this.jobs.some(j => j.s === s)) return; if (k === 'down' && s.p === 0) { this.a.sim.give(refund(s)); this.a.base.mark(null); this.a.base.remove(s); return; } this.jobs.push({ k, s }); if (this.jobs.length > 1 || this.a.me.mode !== 'free') this.a.toast(`${this.jobs.length === 1 ? 'One job' : this.jobs.length + ' jobs'} lined up.`); }
  halt() { this.jobs.length = 0; }
  // called while the hero is standing idle
  next() { while (this.jobs.length) { const j = this.jobs.shift(); if (j.s.gone) continue; return this.work(j); } }
  work({ k, s }) {
    const { a } = this, { sim, base } = a, B = BUILD[s.t], name = nameOfPiece(s).toLowerCase(); let cost; if (k === 'build' && s.p === undefined) return; if (k === 'fix' || k === 'up') { if (s.up === undefined) { cost = k === 'fix' ? mendCost(s) : raiseCost(s); if (!cost) return; if (!sim.has(cost)) return a.toast('Missing: ' + Object.keys(cost).filter(q => sim.n(q) < cost[q]).map(q => ITEMS[q][0]).join(', '), 1); } }
    a.go(base.standBy(s, a.me.p), () => {
      if (s.gone) return a.free(); const h0 = s.hp, p0 = k === 'build' ? s.p : k === 'up' ? s.up || 0 : 0, T = k === 'build' ? B.lv[0].t : k === 'up' ? B.lv[s.lv].t : k === 'fix' ? 2 + 5 * (1 - s.hp / maxHp(s)) : B.lv[0].t * .4; if (cost) sim.take(cost); if (k === 'up') s.up = p0;
      a.perform(s.t === 'bed' || B.flat || s.t === 'cans' ? 'kneel' : 'nail', { kind: 'work', build: 1, dur: T * (1 - p0) / sim.rate('build'), skill: 'build', bar: `${{ build: 'Building', fix: 'Mending', up: 'Reinforcing', down: 'Taking down' }[k]}: ${k === 'up' ? B.lv[s.lv].name.toLowerCase() : name}`,
        tick: u => { if (s.gone) { a.free(); return; } if (k === 'build') { const was = s.p; s.p = p0 + (1 - p0) * u; if (was < .3 && s.p >= .3) base.rebuild(); base.refresh(s); } else if (k === 'up') { s.up = p0 + (1 - p0) * u; base.refresh(s); } else if (k === 'fix') { s.hp = min(maxHp(s), max(s.hp, h0 + (maxHp(s) - h0) * u)); base.refresh(s); } },
        end: () => { if (k !== 'down') s.q = max(s.q || 0, Math.round(sim.skill('build') * 40) / 100); if (k === 'build') { delete s.p; s.hp = maxHp(s); } if (k === 'up') { delete s.up; s.lv++; s.hp = maxHp(s); } if (k === 'fix') s.hp = maxHp(s); if (k === 'down') { sim.give(refund(s)); base.mark(null); base.remove(s); } else { s.sig = ''; base.refresh(s); base.rebuild(); } sim.did('build', 1.5); sim.add('boredom', -.04); sim.add('sad', -.015); a.snd.play(k === 'down' ? 'crash' : 'done', k === 'down' ? .5 : .8); a.free(); a.save(); } });
    }, { path: 1 });
  }
}
