// The console: a window for trying things out. It puts things, vehicles and the dead into the world, takes him anywhere, and sets the clock, the weather and his health.
// Everything in it can be clicked or typed. On a server only the owner has it.
import { ITEMS, WEAPONS, LUGS } from './sim.js';
import * as THREE from 'three';
import { CARS } from './street.js';
import { CALLED } from './cars.js';
import { SPEC } from './drive.js';
import { KINDS } from './corpse.js';
import { SKILLS } from './skills.js';
import { CYCLES, PAINTS, DECKS, isRoll } from './cycles.js';
import { spare, FITS } from './spares.js';
import { ROLLS } from './tuning.js';
import { ICON } from './icons.js';
import { SKIES } from './skies.js';
import { seasonOf, SEASONS } from './season.js';
const lin = c => new THREE.Color(c).toArray(), { sin, cos, PI, max, min, round, floor, hypot, random } = Math, cap = w => w[0].toUpperCase() + w.slice(1), esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const plain = s => fold(s).replace(/[^a-z0-9]/g, '');
const fold = s => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const COLS = { white: '#e2dfd6', silver: '#a3a7aa', black: '#1d1c1c', red: '#94261e', blue: '#27456b', green: '#4a5a4a', yellow: '#d9a411', orange: '#b5501a', brown: '#5d2a26' };
const GROUPS = { all: 'All', food: 'Food', aid: 'Medicine', weapon: 'Weapons', ammo: 'Ammunition', tool: 'Tools', part: 'Parts', raw: 'Materials', wear: 'Clothes', lug: 'Big things', w: 'Wheels', x: 'Vehicle parts' };
// wheels and radiators come in sizes, and wheels in makes. The first of each is what the plain word brings
const SIZED = () => { const o = [], put = (id, n, g, t) => o.push({ id, n, g, t: { ...t, e: 1 } }), C = ['car', 'big', 'lorry']; for (const c of C) put(c === 'car' ? 'wheel' : 'wheel.' + c, `Plain wheel, ${FITS[c]}`, 'w', { k: 'wheel', c }); for (const [q, R] of Object.entries(ROLLS)) for (const c of C) if (R.on.includes(c)) put(`wheel.${q}.${c}`, `${cap(R.n)}, ${FITS[c]}`, 'w', { k: 'wheel', c, q });
  for (const c of ['alpx', 'vtwin']) for (const f of [1, 0]) put(c === 'alpx' && f ? 'mwheel' : `mwheel.${c}.${f ? 'front' : 'rear'}`, `Motorcycle ${f ? 'front' : 'rear'} wheel, ${FITS[c]}`, 'w', { k: 'mwheel', c, ...(f ? { f } : 0) }); for (const c of C) put(c === 'car' ? 'rad' : 'rad.' + c, `Radiator, ${FITS[c]}`, 'x', { k: 'rad', c }); return o; };
const TABS = [['items', 'Items'], ['cars', 'Vehicles'], ['dead', 'The dead'], ['places', 'Places'], ['sky', 'Time and weather'], ['him', 'Him']];
const HELP = [['give beans 5', 'put things in his bag, or beside him when they are too big'], ['car van', 'a vehicle in front of him: ' + Object.keys(SPEC).join(', ')], ['bring vtwin', 'fetch a motorcycle, or a friend by name'], ['zombie 5', 'some of the dead round him. zombie 1 soldier for a certain kind'], ['clear', 'every one of the dead nearby is gone'], ['bandits', 'their places on the map. bandits here fetches a band from the road, bandits friends or enemies sets what they think of him, bandits raid sends a few to the garage'], ['people come', 'somebody walks up to the noticeboard nearby. people come stay skips the asking, people fill fills the open chests, people back fetches those who are out'], ['tp 300 -80', 'go there. Also tp garage, tp pin, tp map, tp and a name'], ['time 21:30', 'set the clock. time +3 lets three hours pass'], ['day 25', 'set the day. season winter goes to the next first day of winter'], ['weather storm', Object.keys(SKIES).join(', ') + ', or auto'], ['heal', 'wounds, needs and health'], ['god', 'nothing hurts him and he needs nothing. Again to stop'], ['skills max', 'an expert at everything. skills 0 forgets it all'], ['fix', 'mend and fill the vehicle he is in, or the nearest'], ['empty', 'throw away what is in his bag'], ['die', 'dead at once, to try out what comes after it'], ['wake', 'up from the bed he came round in, without the wait']];
export class Console {
  constructor(app) {
    this.a = app; this.on = false; this.god = 0; this.tab = 'items'; this.g = 'all'; this.n = 1; this.q = ''; this.armed = 0; this.log = []; this.old = []; this.at = 0; this.t = 0;
    const E = this.el = document.createElement('div'); E.id = 'con'; E.hidden = true; document.body.append(E); E.innerHTML = '<header><h2>Console</h2><button data-c="close">Close</button></header><div class="tabs"></div><div class="body"></div><div class="log"></div><form><input type="text" placeholder="Type a command, or help" aria-label="Command" autocomplete="off" autocapitalize="off" spellcheck="false"></form>';
    [this.tabs, this.body, this.out, this.form] = ['.tabs', '.body', '.log', 'form'].map(q => E.querySelector(q)); this.line = this.form.querySelector('input');
    for (const k of ['pointerdown', 'wheel', 'contextmenu']) E.addEventListener(k, e => e.stopPropagation(), { passive: true });
    E.addEventListener('keydown', e => { const typing = e.target.tagName === 'INPUT'; if (e.code === 'Escape' || e.code === 'Backquote') { e.preventDefault(); e.stopPropagation(); return this.close(); } if (!typing) return; e.stopPropagation(); if (e.target === this.line && /Arrow(Up|Down)/.test(e.code)) { e.preventDefault(); this.at = max(0, min(this.old.length, this.at + (e.code === 'ArrowUp' ? 1 : -1))); this.line.value = this.at ? this.old[this.old.length - this.at] : ''; } if (e.target !== this.line && e.code === 'Enter') this.body.querySelector('.hits [data-c]')?.click(); });
    this.form.addEventListener('submit', e => { e.preventDefault(); const t = this.line.value.trim(); if (!t) return; this.line.value = ''; this.at = 0; if (this.old.at(-1) !== t) this.old.push(t); this.say('> ' + t, 'q'); this.run(t); });
    E.addEventListener('input', e => { if (e.target.dataset.q !== undefined) { this.q = e.target.value; this.hits(); } });
    E.addEventListener('click', e => { const t = e.target.closest('[data-c]'); if (!t) return; const { c, v } = t.dataset; app.snd.play('ui'); if (e.detail) t.blur(); if (c === 'close') return this.close(); if (c === 'tab') { this.tab = v; this.q = ''; return this.draw(1); } if (c === 'g') { this.g = v; return this.draw(); } if (c === 'n') { this.n = +v; return this.draw(); } if (c === 'run') { this.run(v); return this.tab === 'sky' || this.tab === 'him' ? this.draw() : 0; } });
  }
  // may he. Alone always, with friends only whoever runs the server
  get may() { return !this.a.net.on || !!this.a.net.owner; }
  toggle() { this.on ? this.close() : this.open(); }
  open() { const { a } = this; if (this.on || !a.playing) return; if (!this.may) return a.toast('Only the owner of the server has the console.', 1); if (a.panel) a.closePanel(); a.quiet(); a.eyes.let_go(); this.on = true; this.el.hidden = false; this.draw(1); if (!a.coarse) this.line.focus(); }
  close() { if (!this.on) return; this.on = false; this.el.hidden = true; if (this.el.contains(document.activeElement)) document.activeElement.blur(); this.a.quiet(); }
  say(t, k = '') { this.log.push([t, k]); if (this.log.length > 60) this.log.shift(); this.out.innerHTML = this.log.map(([t, k]) => `<p class="${k}">${esc(t)}</p>`).join(''); this.out.scrollTop = 1e9; return t; }
  no(t) { this.say(t, 'no'); }
  // every frame, for what has to go on
  update(dt) { const { sim, me } = this.a; if (this.god && !this.may) this.god = 0; sim.god = this.god; if (this.god && !me.dead) this.heal(1); if (this.on && (this.t -= dt) < 0) { this.t = .5; const w = this.body.querySelector('[data-now]'); if (w) w.textContent = this.now(); } }
  // ---------- the window ----------
  now() { const s = this.a.sim.s, S = seasonOf(s.day), m = floor(s.min); return `Day ${s.day}, ${String(floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}. Day ${S.d} of ${S.n}.`; }
  draw(top) {
    const { a, tab } = this, B = (v, n, on) => `<button data-c="run" data-v="${esc(v)}" class="${on ? 'on' : ''}">${esc(n)}</button>`, chips = L => `<div class="chips">${L.join('')}</div>`, pick = (c, L, now) => chips(L.map(([v, n]) => `<button data-c="${c}" data-v="${v}" class="${String(now) === String(v) ? 'on' : ''}">${n}</button>`)), find = t => `<input type="text" data-q value="${esc(this.q)}" placeholder="${t}" aria-label="${t}" autocomplete="off" spellcheck="false">`; let h = '';
    this.tabs.innerHTML = TABS.map(([v, n]) => `<button data-c="tab" data-v="${v}" class="${tab === v ? 'on' : ''}">${n}</button>`).join('');
    if (tab === 'items') h = find('Search every item') + pick('g', Object.entries(GROUPS), this.g) + `<h3>How many</h3>${pick('n', [1, 5, 20, 100].map(n => [n, n]), this.n)}<div class="hits"></div>`;
    if (tab === 'cars') { h = `<h3>New, in front of him</h3><p>Sound, with a full tank and the key in it. A colour can be typed after it: car van red.</p>${chips(Object.keys(SPEC).map(k => B('car ' + k, { sedan: 'Saloon', hatch: 'Hatchback' }[k] || cap(CALLED[k]))))}<h3>Bicycles and boards</h3>${chips([...Object.keys(CYCLES).map(k => B('give ' + k, cap(CYCLES[k].n))), B('give skate', 'Skateboard')])}<h3>Motorcycles, brought to him</h3>${chips(a.bs.map((q, i) => B('bring #' + (i + 1), q.n.replace(/^the /, '').replace(/^./, c => c.toUpperCase()))))}<h3>The one he is in, or the nearest</h3>${chips([B('fix', 'Mend it and fill it up')])}`; }
    if (tab === 'dead') h = `<h3>Put some round him</h3>${chips([1, 3, 6, 12, 24].map(n => B('zombie ' + n, n)))}<h3>One of a kind</h3>${chips(KINDS.map(k => B('zombie 1 ' + k.id, k.id === 'road' ? 'Road worker' : cap(k.id))))}<h3>Crawling</h3>${chips([1, 5].map(n => B(`zombie ${n} crawl`, n)))}<h3>Enough of them</h3>${chips([B('clear', 'All gone from here')])}`;
    if (tab === 'places') { const m = a.net.on ? [...a.net.who.values()] : []; h = chips([B('tp map', 'Click on the map'), a.map.pin && B('tp pin', `The pin: ${a.map.pin.n}`), B('tp garage', 'Garage'), B('tp hospital', 'Hospital'), B('tp boat', 'Rowing boat')].filter(Boolean)) + (m.length ? `<h3>Friends</h3>${chips(m.flatMap(p => [B('tp @' + p.name, 'Go to ' + p.name), B('bring @' + p.name, 'Bring ' + p.name)]))}` : '') + `<h3>A place by name</h3>${find('Shop, beach, village, petrol')}<div class="hits"></div>`; }
    if (tab === 'sky') { const f = a.sim.s.air_?.k || 'auto', S = seasonOf(a.sim.s.day); h = `<p data-now>${this.now()}</p><h3>Time</h3>${chips([['06:30', 'Early'], ['09:00', 'Morning'], ['12:00', 'Noon'], ['16:00', 'Afternoon'], ['19:00', 'Evening'], ['23:00', 'Night']].map(([v, n]) => B('time ' + v, n)))}${chips([1, 3, 8, 24].map(n => B('time +' + n, `${n} hour${n > 1 ? 's' : ''} on`)))}<h3>Season</h3>${chips(SEASONS.map((n, i) => B('season ' + n, cap(n), S.i === i)))}<h3>Weather</h3>${chips([...Object.entries(SKIES).map(([k, [n]]) => B('weather ' + k, n, f === k)), B('weather auto', 'As it comes', f === 'auto')])}`; }
    if (tab === 'him') h = chips([B('heal', 'Heal him'), B('god', this.god ? 'Nothing hurts him: on' : 'Nothing hurts him: off', this.god), B('skills max', 'Expert at everything'), B('skills 0', 'Forget all skills'), B('empty', 'Empty his bag'), B('give bandage 5', '5 bandages'), B('die', 'Kill him')]) + `<h3>What he needs</h3>${chips([['hunger', 'Hungry'], ['thirst', 'Thirsty'], ['tired', 'Tired'], ['stress', 'Stressed'], ['boredom', 'Bored'], ['sad', 'Sad']].map(([k, n]) => B(`need ${k} .8`, n)))}<h3>Hurt him</h3>${chips([['scratch', 'Scratch'], ['cut', 'Deep cut'], ['bite', 'Bite']].map(([k, n]) => B('wound ' + k, n)))}`;
    const sc = top ? 0 : this.body.scrollTop, had = !top && document.activeElement?.dataset?.q !== undefined; this.body.innerHTML = h; this.body.scrollTop = sc; if (had) this.body.querySelector('[data-q]')?.focus(); this.hits();
  }
  // what the search box leaves
  hits() {
    const H = this.body.querySelector('.hits'); if (!H) return; const q = fold(this.q.trim()), L = []; if (this.tab === 'items') { for (const o of this.all()) if ((this.g === 'all' || o.g === this.g) && (o.g !== 'wear' || q || this.g === 'wear') && (!q || o.f.includes(q))) L.push([`give ${o.id} ${this.n}`, o.n]); } else if (q) { const seen = new Set(), { p } = this.a.me; for (const o of this.a.map.names.filter(o => (o.f.includes(q) || o.w.includes(q)) && this.a.city.inside(o.x, o.z)).sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))) { if (seen.has(o.n + o.k)) continue; seen.add(o.n + o.k); L.push([`tp ${round(o.x)} ${round(o.z)} ${o.n}`, o.i ? `${o.n} (${ICON[o.i][3].toLowerCase()})` : o.n]); } }
    H.innerHTML = L.slice(0, 400).map(([v, n]) => `<button data-c="run" data-v="${esc(v)}">${esc(n)}</button>`).join('') + (L.length > 400 ? `<p>${L.length - 400} more. Type a few letters to find one.</p>` : !L.length ? `<p>${this.tab === 'places' && !q ? 'Type a few letters, in English or Turkish.' : 'Nothing goes by that name.'}</p>` : '');
  }
  all() { return this.list_ ??= [...Object.keys(ITEMS).map(id => ({ id, n: ITEMS[id][0], g: ITEMS[id][1] })), { id: 'wrench', n: WEAPONS.wrench.name, g: 'weapon' }, ...Object.keys(CYCLES).map(id => ({ id, n: cap(CYCLES[id].n), g: 'lug' })), ...Object.keys(LUGS).filter(k => !['cycle', 'wheel', 'mwheel', 'rad'].includes(k)).map(id => ({ id, n: LUGS[id].n, g: id.startsWith('x_') || id === 'batt' ? 'x' : 'lug' })), ...SIZED()].map(o => ({ ...o, f: fold(o.n) + ' ' + o.id.toLowerCase() })); }
  // the thing a word means: its short name, or the start of its long one, or a part of it
  item(w) { const q = fold(w), A = this.all(), len = o => o.n.split(',')[0].length, by = f => A.filter(f).sort((a, b) => len(a) - len(b))[0], W = q.split(/\s+/).map(v => v.replace(/(?<=..)s$/, '')); return A.find(o => o.id.toLowerCase() === q) || by(o => fold(o.n) === q) || by(o => fold(o.n) + 's' === q) || by(o => fold(o.n).startsWith(q)) || by(o => o.f.includes(q)) || by(o => plain(o.n).includes(plain(w) || '?')) || by(o => W.every(v => o.f.includes(v))); }
  // ---------- what can be said ----------
  run(text) {
    const [w0, ...r] = text.trim().split(/\s+/), w = w0.toLowerCase().replace(/^\//, ''), rest = r.join(' '), f = { give: 'give', item: 'give', spawn: 'spawn', car: 'car', vehicle: 'car', bring: 'bring', zombie: 'zombie', zombies: 'zombie', bandit: 'bandits', bandits: 'bandits', dead: 'zombie', people: 'people', survivors: 'people', survivor: 'people', clear: 'clear', tp: 'tp', teleport: 'tp', goto: 'tp', go: 'tp', time: 'time', day: 'day', season: 'season', weather: 'weather', heal: 'healed', god: 'godly', skills: 'skills', skill: 'skills', fix: 'fix', repair: 'fix', fill: 'fix', empty: 'empty', die: 'die', kill: 'die', wake: 'wake', need: 'need', wound: 'wound', help: 'help', '?': 'help' }[w];
    if (!this.may) return this.no('Only the owner of the server can do that.'); if (!f) return this.no(`No command called ${w}. Type help to see them.`); if (this.a.me.dead && !['help', 'wake', 'time', 'weather'].includes(f)) return this.no('Not while he is dead. Try: wake'); return this[f](r, rest);
  }
  people(r) { const t = this.a.settlers.test(r.map(w => w.toLowerCase())); if (t[0] === '!') return this.no(t.slice(1)); this.say(t); this.a.save(); }
  bandits([k = 'map']) { const t = this.a.bandits.test(k.toLowerCase()); if (t[0] === '!') return this.no(t.slice(1)); this.say(t); this.a.save(); }
  // for trying it out: dead at once, and out of bed at once
  die() { const { a } = this; this.close(); a.sim.s.hp = 0; a.die(); }
  wake() { const { a } = this, B = a.death.bed; if (!a.me.dead) return this.no('He is up already.'); if (!B) return this.no('Choose a bed for him first.'); if (a.net.on) a.net.send({ k: 'up' }); else B.left = 0; this.close(); }
  help() { for (const [c, t] of HELP) this.say(`${c}: ${t}`); }
  spawn(r, t) { const k = r[0]?.toLowerCase(); if (SPEC[k] || Object.values(CALLED).includes(t.toLowerCase())) return this.car(r, t); if (/^zombie/.test(k)) return this.zombie(r.slice(1)); return this.give(r, t); }
  give(r, t) {
    const { a } = this, { sim, carry } = a; let n = 1, w = t; const m = /^(\d+)\s+(.+)$|^(.+?)\s+x?(\d+)$/.exec(t); if (m && !ITEMS[t]) { n = +(m[1] || m[4]); w = m[2] || m[3]; } n = max(1, min(500, n)); if (!w) return this.no('Give what? Try: give beans 5'); const o = this.item(w); if (!o) return this.no(`Nothing goes by the name ${w}.`);
    if (!['lug', 'x', 'w'].includes(o.g)) { if (o.g === 'weapon') n = min(n, 6); sim.give({ [o.id]: n }); a.redraw(); return this.say(`${n > 1 ? n + ' × ' : ''}${o.n}.${sim.load > sim.cap - .5 && o.g !== 'weapon' ? ' The bag is full; the rest is beside him.' : ''}`); }
    n = min(n, 8); for (let i = 0; i < n; i++) { const s = a.me.yaw + (i % 2 ? 1 : -1) * (.5 + (i >> 1) * .55), k = 1.15 + (i >> 2) * .8, at = this.near(k, s) || [a.me.p.x, a.me.p.z]; const T = o.t ? { ...o.t } : o.id.startsWith('x_') ? { k: o.id } : CYCLES[o.id] ? { k: 'cycle', c: o.id, p: random() * PAINTS.length | 0 } : o.id === 'skate' ? { k: 'skate', p: random() * DECKS.length | 0 } : o.id === 'batt' ? { ...spare(o.id), e: 1 } : LUGS[o.id].max ? { k: o.id, l: LUGS[o.id].max } : { k: o.id }; carry.add({ ...T, x: at[0], z: at[1], y: a.city.floor(at[0], at[1], a.me.p.y + .3), a: a.me.yaw + (isRoll(T) ? PI / 2 : 0) }); }
    this.say(`${n > 1 ? n + ' × ' : ''}${o.n}, on the ground beside him.`); a.save();
  }
  // nothing of the garage, the yard or the street in the way there
  clear_(x, z, r) { const { city, world } = this.a, q = { x, z, y: this.a.me.p.y }; if (!city.free(x, z, r, 1)) return false; world.collide(q, r); return hypot(q.x - x, q.z - z) < .02; }
  // free ground so far away from him in that direction, or close to it
  near(d, yaw, r = .35) { const { me, city } = this.a; for (let i = 0; i < 40; i++) { const s = yaw + (i % 2 ? 1 : -1) * (i >> 1) * .33, k = d + (i > 18 ? (i - 18) * .3 : 0), x = me.p.x + sin(s) * k, z = me.p.z + cos(s) * k; if (this.clear_(x, z, r) && Math.abs(city.floor(x, z, me.p.y + 1) - me.p.y) < 2.5 && !this.a.drive.circles().some(q => hypot(q[0] - x, q[1] - z) < q[2] + r)) return [x, z]; } return null; }
  car(r, t) {
    const { a } = this, { drive, me, city, sim } = a, s = sim.s, col = r.find(w => COLS[w.toLowerCase()])?.toLowerCase(), w = r.filter(w => w.toLowerCase() !== col).join(' ').toLowerCase() || 'sedan', k = SPEC[w] ? w : Object.keys(SPEC).find(k => CALLED[k].toLowerCase() === w); if (!k) return this.no(`No vehicle called ${w}. There are: ${Object.keys(SPEC).join(', ')}.`);
    const [R, zs] = CARS[k], yaw = me.yaw + PI / 2, fits = (x, z) => zs.every(o => { const q = x + sin(yaw) * o, w = z + cos(yaw) * o; return this.clear_(q, w, R) && !a.inside({ x: q, z: w }) && !drive.circles().some(c => hypot(c[0] - q, c[1] - w) < c[2] + R) && hypot(q - me.p.x, w - me.p.z) > R + .5 && !a.bs.some(b => hypot(b.x - q, b.z - w) < R + 1); }); let at = null;
    for (let d = R + 1.6; d < 26 && !at; d += .8) for (let i = 0; i < 16 && !at; i++) { const q = me.yaw + (i % 2 ? 1 : -1) * (i + 1 >> 1) * PI / 8, x = me.p.x + sin(q) * d, z = me.p.z + cos(q) * d; if (fits(x, z)) at = [x, z]; } if (!at) return this.no('No room for it here. Try it out on a road.');
    const id = 'n' + Date.now().toString(36) + (random() * 1296 | 0).toString(36), y = city.floor(at[0], at[1], me.p.y + 1), c0 = lin(COLS[col] || (k === 'taxi' ? '#d9a411' : Object.values(COLS)[random() * 9 | 0])), rec = s.autos[id] = { k, x: +at[0].toFixed(2), z: +at[1].toFixed(2), y, yaw: +yaw.toFixed(3), len: zs.at(-1) + R, col: c0.map(v => +v.toFixed(3)), c: { battery: 1, engine: 1, tyres: 1, radiator: 1 }, key: 1, hp: 1 };
    city.taken.add(id); const c = drive.car(id, rec); drive.list.push(c); a.cars.rec(c)[0] |= 5; a.cars.rec(c)[2] = drive.tank(c); drive.rest(c, 1); this.say(`${cap(CALLED[k])}. The key is in it and the tank is full.`); a.save();
  }
  // a motorcycle by its name or number, or a friend
  bring(r, t) {
    const { a } = this, { me, net } = a, who = this.friend(t); if (who) { net.to(who.id, { t: 'fetch', x: +me.p.x.toFixed(1), z: +me.p.z.toFixed(1), y: +me.p.y.toFixed(1) }); return this.say(`${who.name} is on the way.`); } if (!t) return this.no('Bring what? A motorcycle or a friend by name.');
    const i = /^#\d+$/.test(t) ? t.slice(1) - 1 : a.bs.findIndex(q => plain(q.n).includes(plain(t))), q = a.bs[i]; if (!q) return this.no(`Nothing to bring by the name ${t}.`); if (q.by || a.riding === q) return this.no('Somebody is on it.'); const at = this.near(1.7, me.yaw, .5); if (!at) return this.no('No room for it here.');
    Object.assign(q, { x: at[0], z: at[1], y: a.city.floor(at[0], at[1], me.p.y + 1), yaw: me.yaw + PI / 2, v: 0, on: 0, rpm: 0 }); a.sim.s.bikes[i].seen = 1; this.say(`${cap(q.n.replace(/^the /, ''))}, beside him.`); a.save();
  }
  friend(t) { const { net } = this.a; if (!net.on || !t) return null; const q = fold(t.replace(/^@/, '')); return [...net.who.values()].find(p => fold(p.name) === q) || (t[0] === '@' ? null : [...net.who.values()].find(p => fold(p.name).startsWith(q))) || null; }
  zombie(r) {
    const { a } = this, { horde, me, opts } = a; if (!opts.dead) return this.no('The dead are switched off. Options, "The dead", brings them back.'); const n = max(1, min(40, +r.find(w => /^\d+$/.test(w)) || 1)), w = r.find(w => !/^\d+$/.test(w) && w !== 'crawl'), k = w ? KINDS.findIndex(q => q.id === w.toLowerCase()) : undefined, crawl = r.includes('crawl') ? 1 : 0; if (k === -1) return this.no(`No kind called ${w}. There are: ${KINDS.map(k => k.id).join(', ')}.`); let m = 0;
    for (let i = 0; i < n; i++) { const at = this.near(n > 1 ? 5 + random() * 6 + n * .15 : 4.5, me.yaw + (n > 1 ? (i / n - .5) * PI * 1.7 : 0)); if (at) { const q = horde.add(at[0], at[1], { ...(k !== undefined ? { k } : 0), crawl, came: 1 }); q.yaw = random() * 6.3; m++; } } if (!m) return this.no('No room for them here.'); this.say(`${m} of them${crawl ? ', crawling' : ''}.`);
  }
  clear() { const { horde } = this.a, L = [...horde.list]; for (const q of L) horde.lose(q); horde.din = null; horde.spawnT = 45; for (const p of this.a.net.on ? this.a.net.who.values() : []) this.a.net.to(p.id, { t: 'gone' }); this.say(L.length ? `${L.length} gone.` : 'There were none.'); }
  tp(r, t) {
    const { a } = this, w = t.toLowerCase(), go = (x, z, n, y) => { this.say(`To ${n}.`); return a.jump(x, z, y); }; if (!t) return this.no('Where to? Try: tp garage, tp map, tp 300 -80');
    if (w === 'map') { this.close(); this.armed = 1; a.openMap(); return a.map.paint(); } if (w === 'pin') return a.map.pin ? go(a.map.pin.x, a.map.pin.z, a.map.pin.n) : this.no('There is no pin on the map.'); if (w === 'garage' || w === 'home') return go(-1.6, 6.5, 'the garage'); if (w === 'hospital') return go(...a.ward, 'the hospital'); if (w === 'boat') { const b = a.sim.s.boat; return go(b[0], b[1], 'the boat'); }
    const m = /^(-?[\d.]+)[,\s]+(-?[\d.]+)(?:\s+(.+))?$/.exec(t); if (m) return a.city.inside(+m[1], +m[2]) ? go(+m[1], +m[2], m[3] || `${m[1]}, ${m[2]}`) : this.no('That is off the map.'); const p = this.friend(t); if (p) return p.at ? go(p.at[0] + .8, p.at[1] + .8, p.name, p.y) : this.no(`${p.name} is not in the world yet.`);
    const q = fold(t), L = a.map.names.filter(o => (o.f.includes(q) || o.w.includes(q)) && a.city.inside(o.x, o.z)), P = a.me.p, o = L.sort((u, v) => (v.f === q) - (u.f === q) || hypot(u.x - P.x, u.z - P.z) - hypot(v.x - P.x, v.z - P.z))[0]; return o ? go(o.x, o.z, o.n) : this.no(`No place called ${t}.`);
  }
  // clicked on the map while it waits for a place
  landed(x, z, n) { this.armed = 0; this.a.map.close(); this.say(`To ${n}.`); return this.a.jump(x, z); }
  // ---------- the clock and the sky ----------
  clock(day, m) { const { a } = this, s = a.sim.s; day += floor(m / 1440); m = ((m % 1440) + 1440) % 1440; day = max(1, min(9999, day)); if (a.net.on) a.net.send({ k: 'time', day, min: m }); s.day = day; s.min = m; if (a.net.on) a.net.t = a.net.srv = day * 1440 + m; this.say(this.now()); a.save(); }
  time(r, t) {
    const s = this.a.sim.s, d = /^\+(\d+(?:\.\d+)?)$/.exec(t), m = /^(\d{1,2})(?:[:.](\d{2}))?$/.exec(t); if (d) { const h = min(240, +d[1]); for (let k = h; k > 0; k -= .5) { this.a.yard.tick(min(k, .5)); this.a.rooms.tick(min(k, .5)); } return this.clock(s.day, s.min + h * 60); }
    if (!m || m[1] > 24 || m[2] > 59) return this.no('Like this: time 21:30, or time +3 for three hours on.'); this.clock(s.day, m[1] * 60 + (+m[2] || 0));
  }
  day(r) { const n = parseInt(r[0]); if (!(n > 0)) return this.no('Like this: day 25'); this.clock(n, this.a.sim.s.min); }
  season(r) { const i = SEASONS.indexOf({ fall: 'autumn' }[r[0]?.toLowerCase()] || r[0]?.toLowerCase()), s = this.a.sim.s; if (i < 0) return this.no(`One of: ${SEASONS.join(', ')}.`); if (seasonOf(s.day).i === i) return this.say(`It is ${SEASONS[i]} already.`); let d = s.day; while (seasonOf(d).i !== i) d++; this.clock(d, s.min); }
  weather(r) { const k = r[0]?.toLowerCase(), { a } = this; if (/^(auto|normal|real|off)$/.test(k)) { delete a.sim.s.air_; a.weather.last = undefined; a.save(); return this.say('The weather comes as it comes.'); } const S = SKIES[k]; if (!S) return this.no(`One of: ${Object.keys(SKIES).join(', ')}, auto.`); a.sim.s.air_ = { k }; a.save(); this.say(`${S[0]}, until it is changed.`); }
  // ---------- him ----------
  heal(quiet) { const s = this.a.sim.s; s.hp = 1; s.wounds.length = 0; for (const k in s.needs) s.needs[k] = 0; s.chill = s.heat = 0; if (!quiet) s.wet = 0; }
  healed() { this.heal(); this.a.redraw(); this.say('As good as new.'); }
  godly(r) { this.god = r[0] ? /^(on|1|yes)$/i.test(r[0]) ? 1 : 0 : this.god ? 0 : 1; this.say(this.god ? 'Nothing hurts him now, and he needs nothing.' : 'He can be hurt again.'); }
  skills(r) { const s = this.a.sim.s, v = r[0]?.toLowerCase(), k = v === 'max' ? 1 : +v; if (!(k >= 0 && k <= 1)) return this.no('Like this: skills max, or skills 0'); s.skills = {}; if (k) for (const i in SKILLS) s.skills[i] = round(SKILLS[i].full * k ** (1 / .62)); this.a.redraw(); this.say(k === 1 ? 'An expert at everything.' : k ? 'Set.' : 'All forgotten.'); }
  need([k, v]) { const N = this.a.sim.s.needs; if (!(k in N)) return this.no(`One of: ${Object.keys(N).join(', ')}.`); N[k] = max(0, min(1, Number.isFinite(+v) ? +v : .8)); this.say(`${cap(k)}: ${round(N[k] * 100)} of 100.`); }
  wound([k = 'scratch']) { if (this.god) return this.no('Nothing hurts him at the moment.'); if (!/^(scratch|cut|bite)$/.test(k)) return this.no('One of: scratch, cut, bite.'); this.a.sim.wound(k, 'left forearm'); this.a.redraw(); this.say(`A ${k === 'cut' ? 'deep cut' : k}.`); }
  empty() { const s = this.a.sim.s; for (const k in s.bag) delete s.bag[k]; this.a.redraw(); this.say('His bag is empty.'); }
  cars_(r) { const L = []; this.a.cars.near(r, c => { if (c.wreck === undefined && !L.includes(c)) L.push(c); }); return L; }
  fix() {
    const { a } = this, { me, drive, cars, sim } = a, p = me.p, V = [...a.bs.map((q, i) => ({ q, i, d: a.riding === q ? -1 : hypot(q.x - p.x, q.z - p.z) })), ...this.cars_(12).map(q => ({ q, d: drive.at === q ? -1 : hypot(q.x - p.x, q.z - p.z) }))].sort((u, v) => u.d - v.d)[0]; if (!V || V.d > 12) return this.no('No vehicle near him.'); if (V.i !== undefined) { const r = sim.s.bikes[V.i]; for (const k in r.cond) r.cond[k] = 1; r.fuel = 11; a.syncCond(); return this.say(`${cap(V.q.n.replace(/^the /, ''))}: sound, and full.`); }
    const c = V.q.auto ? V.q : drive.take(V.q); for (const k in c.auto.c) c.auto.c[k] = 1; c.auto.hp = 1; delete c.auto.dry; delete c.auto.w; c.auto.key = 1; cars.rec(c)[2] = drive.tank(c); cars.rec(c)[0] |= 4; this.say(`${cap(drive.name(c))}: sound, full, and the key is in it.`); a.save();
  }
}
