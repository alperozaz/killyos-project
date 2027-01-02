// The note box: what the players write here is for whoever makes the game. Where he stood when it was written goes along with it.
// The page on claude.ai keeps them in its own store, where Claude reads them. A server of one's own keeps them in its data folder. Anywhere else they stay in the browser, to be copied out.
import { root } from './inside.js';
import { noteText } from './share.js';
import { ICON } from './icons.js';
export const BUILD = '2026-12-25';
const KEY = 'dead-idle-notes', { hypot, round } = Math, r1 = v => round(v * 10) / 10, MOST = 1200;
export class Notes {
  constructor(app) {
    this.a = app; this.on = false; this.db = undefined; try { this.list = JSON.parse(localStorage.getItem(KEY)) || []; } catch { this.list = []; } if (!Array.isArray(this.list)) this.list = []; const E = this.el = document.createElement('div'); E.id = 'note'; E.hidden = true;
    E.innerHTML = '<form><h2>Note to the developer</h2><p>Write what to fix or what to add. The place goes along with it, so there is no need to say where you are.</p><small id="nwhere"></small><textarea id="ntext" rows="4" maxlength="1200" aria-label="Your note" placeholder="What should change here?"></textarea><div class="chips"><button type="submit">Save the note</button><button type="button" data-n="copy"></button><button type="button" data-n="close">Close</button></div><textarea id="nall" rows="6" readonly hidden aria-label="All notes"></textarea></form>'; document.body.append(E); this.text = E.querySelector('#ntext');
    E.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === E) this.close(); }); E.querySelector('form').addEventListener('submit', e => { e.preventDefault(); this.save(); }); E.addEventListener('click', e => { const n = e.target.dataset?.n; if (n === 'close') this.close(); if (n === 'copy') this.copy(); });
    for (const k of ['keydown', 'keyup']) E.addEventListener(k, e => { e.stopPropagation(); if (k === 'keyup') return; if (e.code === 'Escape') { e.preventDefault(); this.close(); } if (/^(Numpad)?Enter$/.test(e.code) && !e.shiftKey && e.target === this.text && !e.isComposing) { e.preventDefault(); this.save(); } });
  }
  // the page's own store, if there is one that lets this person write. It may take its time to answer
  store() { return this.asked ??= (async () => { if (this.a.net.on || !window.claude?.use) return this.db = null; try { this.db = await window.claude.use('db'); } catch { this.db = null; } if (this.db) this.flush(); return this.db; })(); }
  // ---------- where he is and what he is at ----------
  here() {
    const { a } = this, { me, sim, net, city, map } = a, p = me.p, s = city.room(p.x, p.z, 0, p.y), b = s && root(s), t = id => document.getElementById(id).textContent, near = [], seen = new Set([b?.n]); let by = ''; a.map.hud(1, a.view.yaw);
    for (const o of map.names.filter(o => o.i || o.k?.[0] === '@').map(o => [hypot(o.x - p.x, o.z - p.z), o]).filter(q => q[0] < 260).sort((q, w) => q[0] - w[0])) { if (seen.has(o[1].n)) continue; seen.add(o[1].n); const w = o[1].i ? ICON[o[1].i]?.[3] : ''; if (!near.length && o[0] < 22) by = o[1].n; near.push(`${o[1].n}${w ? ` (${w.toLowerCase()})` : ''} ${round(o[0])} m`); if (near.length > 3) break; }
    const V = me.mode === 'ride' ? 'riding a motorcycle' : me.mode === 'drive' ? `driving a ${a.drive.name(a.drive.at)}` : me.mode === 'pass' ? 'riding along' : me.mode === 'row' ? 'rowing' : me.mode === 'roll' ? `on a ${a.roll.name(a.roll.it)}` : me.dead ? 'dead' : me.swim ? 'swimming' : me.act?.bar ? me.act.bar.toLowerCase() : 'on foot', road = map.near(p.x, p.z)?.n;
    return { at: new Date().toISOString(), by: net.on ? net.name : '', day: sim.s.day, time: `${String(sim.s.min / 60 | 0).padStart(2, '0')}:${String(sim.s.min % 60 | 0).padStart(2, '0')}`, x: r1(p.x), y: r1(p.y), z: r1(p.z), place: b ? `Inside ${b.n}${s.lv < 0 ? `, ${-s.lv} below ground` : b.nf > 1 ? `, floor ${(s.lv || 0) + 1} of ${b.nf}` : ''}` : by ? `By ${by}` : t('sname'), sign: t('sname'), road: road && road !== t('sname') ? road : '', area: t('sarea'), near, doing: V, sees: a.seen_(), eyes: a.eyes.on ? 1 : 0, build: BUILD };
  }
  // ---------- the box ----------
  show() {
    if (this.on || !this.a.playing) return; this.on = true; this.a.quiet(); this.a.eyes.let_go(); this.at = this.here(); this.store(); const o = this.at; this.el.querySelector('#nwhere').textContent = `${o.place}${o.road ? `, ${o.road}` : ''}. ${o.near.length ? `Near: ${o.near.slice(0, 2).join(', ')}. ` : ''}${o.sees ? `Looking at: ${o.sees}.` : ''}`; this.el.querySelector('#nall').hidden = true; this.count(); this.el.hidden = false; this.a.snd.play('ui'); setTimeout(() => this.on && this.text.focus(), 0);
  }
  close() { if (!this.on) return; this.on = false; this.el.hidden = true; this.text.blur(); this.a.quiet(); }
  count() { const n = this.a.net.on ? Math.max(this.a.net.notes || 0, this.list.length) : this.list.length, b = this.el.querySelector('[data-n=copy]'); b.hidden = !n; b.textContent = n > 1 ? `Copy all ${n} notes` : 'Copy the note'; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.list.slice(-300))); } catch { } }
  save() {
    const text = this.text.value.trim().slice(0, MOST); if (!text) return this.text.focus(); const { a } = this, o = { text, ...this.at }, errs = a.guard.take(); if (errs) o.errs = errs; this.text.value = ''; this.close(); a.snd.play('done', .7);
    if (a.net.on) { a.net.send({ k: 'note', o }); a.net.notes = (a.net.notes || 0) + 1; return a.toast('Noted. The server keeps it with the place you wrote it at.'); }
    this.list.push(o); this.keep(); if (this.db === null) return a.toast('Noted, and kept in this browser. "Copy all notes" in the box puts them on the clipboard to send on.'); a.toast('Noted, with the place you wrote it at.'); this.store().then(() => this.flush());
  }
  // whatever the store does not have yet
  async flush() { if (!this.db || this.busy) return; this.busy = 1; for (const o of this.list) if (!o.up) { try { const { up, ...d } = o; await this.db.doc(`notes/${Date.parse(o.at).toString(36)}-${Math.random().toString(36).slice(2, 7)}`).set(d); o.up = 1; } catch (e) { this.why = String(e?.message || e); this.a.toast('That note could not be sent, so it stays in this browser. "Copy all notes" in the box puts it on the clipboard.', 1); this.db = null; break; } } this.busy = 0; this.keep(); }
  async copy() {
    const { net, toast } = this.a, L = net.on ? await new Promise(r => { net.ask({ k: 'notes' }, m => r(m.l || [])); setTimeout(() => r([]), 4000); }) : this.list, t = noteText(L), all = this.el.querySelector('#nall'); if (!L.length) return toast('No notes yet.'); try { await navigator.clipboard.writeText(t); toast(`${L.length === 1 ? 'One note' : `${L.length} notes`} copied. Paste ${L.length === 1 ? 'it' : 'them'} into the chat with Claude.`); } catch { all.value = t; all.hidden = false; all.focus(); all.select(); toast('Copy the text in the box.'); }
  }
}
