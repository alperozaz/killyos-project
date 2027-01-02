// Keeps the picture going. A frame that fails is written down and drawn all the same; when they go on failing he is taken out of whatever he was at, and only then asked to load the page again.
// What went wrong is kept in this browser and goes along with the next note to the developer. Nothing is sent by itself.
const KEY = 'dead-idle-faults', { max, round } = Math;
export class Guard {
  constructor(app, { draw, loose, save, hush, busy }) {
    Object.assign(this, { a: app, draw, loose, save, hush, busy, bad: 0, last: 0, beat: 0, dark: 0, lost: 0, n: 0 }); try { this.list = JSON.parse(localStorage.getItem(KEY)) || []; } catch { this.list = []; } if (!Array.isArray(this.list)) this.list = [];
    addEventListener('error', e => e.error && this.write(e.error)); addEventListener('unhandledrejection', e => e.reason instanceof Error && this.write(e.reason)); setInterval(() => this.watch(), 1000);
  }
  where() { const { a } = this, { me } = a; try { return `day ${a.sim.s.day}, ${me.mode}${me.act?.key ? ` ${me.act.key}` : ''}${a.eyes.on ? ', first person' : ''}${a.drive.at ? `, ${a.drive.at.k}` : ''}, x ${round(me.p.x)} z ${round(me.p.z)}`; } catch { return ''; } }
  // the same thing again only counts up
  write(e, at = this.where()) {
    const t = (e?.stack ? `${e.message} @ ${[...String(e.stack).matchAll(/([\w.-]+\.js)[^:\s]*:(\d+):(\d+)/g)].slice(0, 5).map(m => `${m[1]}:${m[2]}:${m[3]}`).join(' < ')}` : String(e)).slice(0, 420), had = this.list.find(o => o.t === t);
    if (had) { had.n++; if (had.n > 3 && had.n % 200) return; had.at = at; } else { this.list.push({ t, n: 1, at, on: new Date().toISOString().slice(0, 16) }); this.list = this.list.slice(-12); console[e?.stack ? 'error' : 'warn'](e); } try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch { }
  }
  // for a note: short, and once only
  take() { const L = this.list.filter(o => !o.up).slice(-4); L.forEach(o => { o.up = 1; }); try { localStorage.setItem(KEY, JSON.stringify(this.list)); } catch { } return L.map(o => `${o.t} (${o.n} times, ${o.at}, ${o.on})`).join('\n').slice(0, 1500); }
  frame(dt, tick) {
    const now = performance.now(), gap = now - this.last; if (this.last && gap > 3000 && now - this.beat > 2500 && !document.hidden) this.write(`Stood still for a while at once: ${this.was}`); this.last = now; if (this.dark) { this.dark = 0; this.hush(0); } if (this.n++ % 30 === 0) this.was = this.where();
    try { tick(dt); this.bad = max(0, this.bad - .25); } catch (e) { this.trip(e); }
  }
  trip(e) {
    this.bad++; this.write(e); try { this.draw(); } catch (q) { if (q !== e) this.write(q); } if (this.bad === 8 || this.bad === 60) { try { this.loose(this.bad > 8); } catch (q) { this.write(q); } try { this.save(); this.a.toast('Something got stuck, so he has let go of it. Write a note about what you were doing and it can be put right.', 1); } catch { } } if (this.bad > 120) { this.bad = 9; this.stop('Something in the game has got stuck. Load the page again to go on. Your game is saved.'); }
  }
  // the page is alive, yet no frames come, or the graphics card does not come back
  watch() {
    const now = performance.now(), { a } = this; this.beat = now; if (!this.busy()) return; if (this.last && now - this.last > 2500 && !this.dark) { this.dark = 1; this.hush(1); try { this.save(); } catch { } if (!document.hidden) this.write('No frames from the browser', this.was); }
    if (!a.gfx.lost) this.lost = 0; else if (++this.lost === 1) this.write('The graphics card was lost'); else if (this.lost === 5) this.stop('The graphics card has stopped, so the picture stands still. Load the page again to go on. Your game is saved.');
  }
  stop(text) { document.getElementById('gone')?.remove(); const d = document.createElement('div'), b = document.createElement('button'); d.id = 'gone'; d.textContent = text; b.textContent = 'Load again'; b.addEventListener('click', () => location.reload()); for (const k of ['pointerdown', 'click']) d.addEventListener(k, e => e.stopPropagation()); d.append(document.createElement('br'), b); document.body.append(d); try { this.a.eyes.let_go(); } catch { } }
}
