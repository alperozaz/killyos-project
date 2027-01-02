// What can be set to taste in Options: picture, sound, controls, keys and the game itself. Everything here is kept in this browser only, apart from the save.
// Each setting is one line in ROWS; apply() hands the values on, and the keys are swapped before anybody else hears of them, so the rest of the game knows only its own.
import { RULES } from './sim.js';
const { min, max, round } = Math, esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), pct = v => `${round(v * 100)}%`, YES = [[1, 'On'], [0, 'Off']];
export const NORMAL = { lines: 540, mute: false, dead: 1, light: 1, shadow: 2, fps: 0, meter: 0, fov: 0, shake: 1, all: 1, fx: 1, amb: 1, eng: 1, mus: 1, hush: 1, mouse: 1, flip: 0, turn: 1, wheel: 1, run: 0, binds: {}, named: {}, hud: 1, hints: 1, street: 1, buttons: 1, needs: 1, harm: 1, day: 1 };
// [key, name, choices] or [key, name, lowest, highest, step, how it reads, what it does]
const ROWS = {
  picture: [
    ['lines', 'Sharpness', [[240, 'PSX (240 lines)'], [360, 'Rough (360 lines)'], [540, 'PS2 (540 lines)'], [0, 'Clean (full)']]], ['light', 'Brightness', .6, 1.8, .05, pct],
    ['shadow', 'Shadows', [[2, 'Sharp'], [1, 'Soft'], [0, 'Off']]], '@beams', ['fov', 'Field of view in first person', -14, 20, 2, v => `${v > 0 ? '+' : ''}${v}°`], ['shake', 'Camera shake', [[1, 'Normal'], [.4, 'A little'], [0, 'Off']]],
    ['fps', 'Most frames in a second', [[30, '30'], [60, '60'], [0, 'No limit']]], ['meter', 'Show frames per second', YES]],
  sound: [['all', 'Everything', 0, 1.5, .05, pct], ['fx', 'Steps, blows, doors, voices', 0, 1.5, .05, pct], ['eng', 'Engines', 0, 1.5, .05, pct], ['amb', 'Weather and surroundings', 0, 1.5, .05, pct], ['mus', 'Guitar and radio', 0, 1.5, .05, pct], ['hush', 'Silent while another window is in front', YES]],
  controls: [['mouse', 'Mouse speed in first person', .2, 3, .05, pct], ['flip', 'Mouse up and down', [[0, 'Normal'], [1, 'Inverted']]], ['turn', 'Camera speed when dragged', .3, 2.5, .05, pct], ['wheel', 'Zoom speed', .3, 2.5, .05, pct], ['run', 'Running, and the high gears', [[0, 'Hold the key'], [1, 'Tap the key']]]],
  screen: [['hud', 'Size of what is on the screen', [[.85, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.25, 'Largest']]], ['hints', 'Key hints', YES], ['street', 'Street sign and compass', YES], ['buttons', 'Buttons on the left', YES]],
  game: [['harm', 'How badly he gets hurt', [[.5, 'Lightly'], [1, 'Normal'], [1.6, 'Badly']]], ['needs', 'Hunger, thirst and tiredness', [[.5, 'Slow'], [1, 'Normal'], [1.6, 'Fast']]], ['day', 'Length of a day', [[.5, 'Twice as long'], [1, 'Normal'], [2, 'Half as long']]]],
};
// what can lie on another key: [the key it has from the start, what it does]
const KEYS = [['Moving', [['KeyW', 'Forward, throttle'], ['KeyS', 'Back, brake'], ['KeyA', 'Left'], ['KeyD', 'Right'], ['ShiftLeft', 'Run, high gears'], ['KeyC', 'Sneak, hold to lie down'], ['Space', 'Jump, start the engine'], ['KeyQ', 'Turn or lean left'], ['KeyE', 'Turn or lean right'], ['KeyT', 'First person']]],
  ['Hands', [['KeyF', 'Use, hold for choices'], ['Tab', 'Hold the weapon ready'], ['KeyR', 'Reload, or turn a piece'], ['KeyV', 'Shove'], ['KeyG', 'Throw, or put down'], ['KeyX', 'Put the weapon away'], ['KeyY', 'Horn, or shout'], ['KeyZ', 'Gesture, hold to choose'], ['KeyL', 'Lights'], ['KeyU', 'Lock the vehicle']]],
  ['Screens', [['KeyI', 'Bag'], ['KeyK', 'Weapons'], ['KeyH', 'Health, again to bandage'], ['KeyJ', 'Skills'], ['KeyB', 'Build'], ['KeyM', 'Map'], ['KeyN', 'Note'], ['KeyO', 'Options']]]];
const FIXED = [['Swing or fire', 'Click'], ['Everything he can do with what glows', 'Right click'], ['Turn the camera', 'Drag'], ['Zoom', 'Mouse wheel'], ['Shoulders and sides', '1 to 4'], ['Heal quickly', '5'], ['Close, or Options', 'Esc']];
const NAMES = { ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', CapsLock: 'Caps Lock' }, NEVER = /^(Escape|Enter|NumpadEnter|Backquote|Digit\d|Control\w*|Meta\w*|Alt\w*|F\d+|ContextMenu|PrintScreen|Unidentified|)$/, TAKES = /^(Tab|Space|Arrow\w+|Quote|Slash|Backspace)$/;
export class Settings {
  // gfx, limits (coarse: a phone) and what main.js lends: save, draw (the panel again), size (the picture again)
  constructor(a, o) {
    Object.assign(this, { a, tab: 'picture', wait: '', n: 0, t: 0, due: 0, still: 0 }, o); const p = a.opts; for (const k in NORMAL) p[k] ??= typeof NORMAL[k] === 'object' ? {} : NORMAL[k];
    this.el = document.createElement('div'); this.el.id = 'fps'; this.el.hidden = true; document.getElementById('hud').append(this.el);
    addEventListener('keydown', e => this.key(e, 1), true); addEventListener('keyup', e => this.key(e, 0), true); addEventListener('pointerdown', e => { if (this.wait && !e.target.closest?.('[data-a=bind]')) { this.wait = ''; this.draw(); } }, true);
    for (const [n, f] of [['blur', 1], ['focus', 0]]) addEventListener(n, () => { this.away = f; this.sound(); });
    const P = document.getElementById('panel'); P.addEventListener('input', e => { const k = e.target.dataset.o; if (!k) return; p[k] = +e.target.value; const r = this.row(k), b = P.querySelector(`[data-r="${k}"]`); if (b) b.textContent = r[5](p[k]); this.apply(k); }); P.addEventListener('change', e => { if (!e.target.dataset.o) return; this.save(); e.target.blur(); if (/^(fx|all)$/.test(e.target.dataset.o)) a.snd.play('ui'); });
  }
  row(k) { for (const g in ROWS) for (const r of ROWS[g]) if (r[0] === k) return r; }
  // ---------- handing the values on ----------
  sound() { const { opts: o, snd } = this.a; snd.level({ all: this.away && o.hush ? 0 : o.all, fx: o.fx, amb: o.amb, eng: o.eng, mus: o.mus }); }
  apply(k) {
    const { a, gfx } = this, o = a.opts, is = (...l) => !k || l.includes(k), B = document.body.classList;
    if (is('lines')) { gfx.lines = o.lines; if (k) this.size(); } if (is('light')) gfx.comp.uniforms.expo.value = 1.15 * o.light; if (is('mute')) a.snd.mute(o.mute); this.sound();
    if (is('shadow')) { const s = a.world.sun, n = o.shadow > 1 && !a.coarse ? 2048 : 1024; s.castShadow = o.shadow > 0; a.world.lamp.castShadow = o.shadow > 0 && !a.coarse; if (s.shadow.mapSize.x !== n) { s.shadow.mapSize.set(n, n); s.shadow.map?.dispose(); s.shadow.map = null; } }
    if (is('meter')) this.el.hidden = !o.meter; if (is('hud')) { document.documentElement.style.setProperty('--hud', o.hud); B.toggle('bighud', o.hud > 1); } if (is('hints')) B.toggle('nohints', !o.hints); if (is('street')) B.toggle('nostreet', !o.street); if (is('buttons')) B.toggle('nobuttons', !o.buttons);
    // together everybody plays by the same rules
    const alone = !a.net?.on; RULES.needs = alone ? o.needs : 1; RULES.harm = alone ? o.harm : 1;
  }
  get day() { return this.a.net?.on ? 1 : this.a.opts.day; }
  // whether this picture is one too many, and how many there were
  skip(now) { const { opts: o } = this.a; if (o.fps) { const d = 1000 / o.fps; if (now < this.due - 1.5) return 1; this.due = max(this.due + d, now - d); } if (o.meter) { this.n++; if (now - this.t > 500) { this.el.textContent = `${round(this.n * 1000 / (now - this.t))} FPS`; this.n = 0; this.t = now; } } return 0; }
  // ---------- keys ----------
  real(c) { return this.a.opts.binds[c] ?? c; }
  // the key on the keyboard that does this now
  at(l) { const B = this.a.opts.binds; for (const c in B) if (B[c] === l) return c; return l; }
  name(c) { return NAMES[c] || (/^Key[A-Z]$/.test(c) ? this.a.opts.named[c] || c[3] : this.a.opts.named[c] || c.replace(/^(Numpad|Digit)/, (_, w) => w === 'Digit' ? '' : 'Num ')); }
  // words that name keys, put right once a key has moved: 'Hold F', 'A D', 'WASD'
  show(t) { if (!Object.keys(this.a.opts.binds).length) return t; const n = k => this.name(this.at(k === 'Shift' ? 'ShiftLeft' : /^.$/.test(k) ? 'Key' + k : k)); return t.replace(/\b(WASD|Shift|Space|Tab|[A-Z])\b/g, k => { if (k !== 'WASD') return n(k); const L = [...k].map(n); return L.join(L.every(c => c.length === 1) ? '' : ' '); }); }
  // the same inside a sentence, where a lone letter need not be a key
  say(t) { return typeof t !== 'string' ? t : t.replace(/\b([Hh]old|[Tt]ap|[Pp]ress) (Tab|Shift|Space|[A-Z])\b/g, (_, w, k) => `${w} ${this.show(k)}`).replace(/, ([A-Z]) (to|for)\b/g, (_, k, w) => `, ${this.show(k)} ${w}`).replace(/\b([A-Z]) opens\b/g, (_, k) => `${this.show(k)} opens`); }
  bind(l, c, named) { const o = this.a.opts, B = o.binds, was = this.at(l), other = this.real(c); B[c] = l; if (was !== c) B[was] = other; for (const k in B) if (B[k] === k) delete B[k]; if (named && named.length === 1 && named.trim()) o.named[c] = named.toLocaleUpperCase(); return was !== c && KEYS.some(g => g[1].some(r => r[0] === other)) ? other : ''; }
  key(e, dn) {
    const { a } = this, { keys } = a, c = e.code;
    if (this.wait) { if (!dn) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const l = this.wait, N = k => KEYS.flatMap(g => g[1]).find(r => r[0] === k)[1]; if (c === 'Escape') { this.wait = ''; this.note = ''; } else if (NEVER.test(c)) this.note = 'That key is taken by the game or the browser. Press another, or Esc to leave it.'; else { const o = this.bind(l, c, e.key); this.wait = ''; this.note = o ? `“${N(o)}” is now on ${this.name(this.at(o))}.` : ''; this.save(); } return this.draw(); }
    const typing = /^(INPUT|TEXTAREA)$/.test(e.target?.tagName || ''); if (dn && c === 'Escape' && !a.playing && this.open?.()) return this.shut(); if (typing && dn) return; const l = this.real(c); if (l !== c) { Object.defineProperty(e, 'code', { value: l, configurable: true }); if (dn && a.playing && TAKES.test(c)) e.preventDefault(); }
    // a tap is enough to run, and another ends it
    if (a.opts.run && /^Shift/.test(l) && a.playing && !typing) { const on = keys.ShiftLeft || keys.ShiftRight; if (dn && on && !e.repeat) keys.ShiftLeft = keys.ShiftRight = 0; if (!dn || on) e.stopImmediatePropagation(); }
  }
  // he stands still: the next step is a walk again
  update(dt) { const { a } = this, { keys } = a; if (!a.opts.run || !(keys.ShiftLeft || keys.ShiftRight)) return void (this.still = 0); this.still = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight || a.coarse ? 0 : this.still + dt; if (this.still > .5) keys.ShiftLeft = keys.ShiftRight = this.still = 0; }
  // ---------- the page ----------
  line(r) { const o = this.a.opts, [k, n, lo, hi, st, f] = r; return Array.isArray(lo) ? `<h3>${n}</h3><div class="chips">${lo.map(([v, t]) => `<button data-a="opt" data-k="${k}" data-v="${v}" class="${o[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div>` : `<label class="slide"><span>${n}</span><b data-r="${k}">${f(o[k])}</b><input type="range" data-o="${k}" min="${lo}" max="${hi}" step="${st}" value="${o[k]}"></label>`; }
  get tabs() { return [['picture', 'Picture'], ['sound', 'Sound'], ['controls', 'Controls'], ['keys', 'Keys'], ['game', 'Game']]; }
  // x: what main.js and others put in: full screen, the beams of light, the dead, the console and the save
  page(tab, x) {
    this.tab = tab; if (tab !== 'keys') this.wait = this.note = ''; const o = this.a.opts, L = g => ROWS[g].map(r => r === '@beams' ? x.beams : this.line(r)).join(''), back = `<h3>Start again</h3><div class="chips"><button data-a="normal" data-v="${tab}">Put this page back to normal</button></div>`, kv = (n, k) => `<div class="kv"><span>${n}</span><span>${k}</span></div>`; let h = '';
    if (tab === 'picture') h = x.full + L('picture') + back;
    if (tab === 'sound') h = `<h3>Sound</h3><div class="chips"><button data-a="mute">${o.mute ? 'Turn sound on' : 'Mute'}</button></div>${L('sound')}${back}`;
    if (tab === 'controls') h = L('controls') + L('screen') + back;
    if (tab === 'keys') h = `<p>Click a key, then press the one you want there. If it is in use, the two change places.</p>${this.note ? `<p class="told" role="status">${esc(this.note)}</p>` : ''}${KEYS.map(([n, l]) => `<h3>${n}</h3>${l.map(([k, t]) => kv(t, `<button data-a="bind" data-k="${k}" class="${this.wait === k ? 'on' : ''}" aria-label="${t}: ${esc(this.name(this.at(k)))}">${this.wait === k ? 'Press a key' : esc(this.name(this.at(k)))}</button>`)).join('')}`).join('')}<h3>Always the same</h3>${kv('Hold the weapon ready', x.ready)}${FIXED.map(r => kv(...r)).join('')}${x.talk ? kv('Talk', 'Enter') : ''}${back}`;
    if (tab === 'game') h = (x.alone ? L('game') : '<p>Together, hurt, hunger and the length of a day are the same for everybody.</p>') + x.game + (x.alone ? back : '') + x.save;
    return `<div class="body sets">${h}</div>`;
  }
  click(a, k, v) {
    const o = this.a.opts; if (a === 'opt') { o[k] = +v; this.apply(k); } else if (a === 'bind') { this.wait = this.wait === k ? '' : k; this.note = ''; document.activeElement?.blur(); } else if (a === 'normal') { this.wait = this.note = ''; const L = v === 'keys' ? ['binds', 'named'] : [...ROWS[v], ...(v === 'controls' ? ROWS.screen : [])].map(r => r[0]); if (v === 'picture') delete o.beams; if (v === 'sound') L.push('mute'); if (v === 'game') L.push('dead'); for (const q of L) if (q in NORMAL) { o[q] = typeof NORMAL[q] === 'object' ? {} : NORMAL[q]; this.apply(q); } } else return 0;
    this.save(); this.draw(); return 1;
  }
}
