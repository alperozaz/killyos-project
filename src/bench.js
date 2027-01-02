// Making things: what he knows how to make, what is missing for it, and the work. The recipes are in sim.js and crude.js.
import { RECIPES, ITEMS, WEAPONS, listed, weapon } from './sim.js';
import { SKILLS, GRADES, grade } from './skills.js';
import { wants } from './bows.js';
const name = r => r.name.toLowerCase();
export class Bench {
  constructor(a) { this.a = a; }
  // a bench within reach: his own in the garage, one in a workshop, or one he built
  get here() { const { a } = this; return !!(a.sim.home || a.rooms.place); }
  // keys to cut first, then everything else
  get all() { return [...this.a.keys_.recipes(), ...RECIPES]; }
  // why he does not know how yet, in words
  learn(r) { const { sim } = this.a, k = wants(sim, r); return k ? `Learnt with ${Object.entries(k).map(([s, l]) => `${SKILLS[s].n.toLowerCase()} (${GRADES[grade(l)].toLowerCase()})`).join(' or ')}` : ''; }
  blade() { const { sim } = this.a; return !!(sim.can('cut') || sim.can('chop') || sim.tooled || this.here); }
  // why it cannot be made just now, or nothing
  no(r) { const { sim } = this.a; return this.learn(r) || (!r.any && !this.here ? 'Only at a workbench' : r.arm && !sim.worn(r.arm) ? `Needs a ${WEAPONS[r.arm].name.toLowerCase()} on him or stored here` : r.cut && !this.blade() ? 'Needs a knife or a saw' : sim.has(r.need) ? '' : `Needs ${listed(Object.fromEntries(Object.entries(r.need).filter(([k, n]) => sim.n(k) < n)))}`); }
  // no more of it than his skill allows: a beginner's bow is not the best of bows
  make(r) {
    const { a } = this, { sim, toast } = a, no = this.no(r); if (no) return toast(`${no}.`, 1); const end = () => {
      if (this.no(r)) { a.free(); return a.draw(); } sim.take(r.need); if (r.arm) { const n = sim.lose(sim.worn(r.arm)); if (n === sim.s.at) a.me.weapon = 0; a.arms.stale = 1; } if (WEAPONS[r.id] && r.fresh) { const i = weapon(r.id, Math.min(1, r.fresh + .30 * sim.skill('craft') + Math.random() * .06), 0); if (sim.hang(i) < 0) if (sim.pack(i)) sim.packed?.(i); else sim.spill(i); a.arms.stale = 1; } else sim.give({ [r.id]: r.n || 1 }); if (r.back) sim.keep(r.back, 1);
      sim.did('craft', 3); a.snd.play('done'); toast(`Made: ${name(r)}.${a.arms.left()}`); a.free(); a.draw(); a.save();
    }, o = { dur: r.t / sim.rate('craft'), skill: 'craft', kind: 'work', bar: `${r.tool}: ${r.name}`, end };
    if (this.here) { const place = a.rooms.place || (a.sim.home && a.world.spots.find(s => s.id === 'bench').stand); return a.go(place, () => a.perform('craft', o)); }
    if (a.panel) a.closePanel(); if ((a.me.mode === 'free' || a.me.sat) && !a.me.swim) a.perform(r.cut ? 'whet' : 'rip', o);
  }
  page() {
    const { sim } = this.a, all = this.all, row = r => { const l = this.learn(r), no = this.no(r); return `<div class="row${l ? ' none' : ''}" style="border:1px solid var(--line)${l ? ';opacity:.62' : ''}"><b>${r.name}</b><button data-a="craft" data-v="${all.indexOf(r)}" ${no ? 'disabled' : ''}>Make</button><small>${r.note}. ${r.tool}. Needs ${[...(r.arm ? [`1 × ${WEAPONS[r.arm].name} (${sim.worn(r.arm) ? 'on him' : 'none on him'})`] : []), ...Object.entries(r.need).map(([k, n]) => `${n} × ${ITEMS[k][0]} (have ${sim.n(k)})`)].join(', ')}${r.any ? '. Can be made anywhere, from the bag' : ''}</small>${l ? `<small class="no">${l}</small>` : ''}</div>`; }, own = r => /^(string|stick|sling|spear|bow|arrow|xbow|bolt|pipegun|bomb|bat)/.test(r.id);
    return `<div class="body">${all.filter(r => !own(r)).map(row).join('')}<h3>To fight with</h3>${RECIPES.filter(own).map(row).join('')}</div>`;
  }
}
