// Killyo's Project for up to 19 people. It hands out the game, keeps the shared world, and passes on what each player does.
//   node server/server.mjs
// The first start makes server/data with the passwords in config.json. Everything it knows is kept in that folder.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, readdirSync, unlinkSync, statSync } from 'node:fs';
import { randomBytes, createHash, scryptSync, timingSafeEqual } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { join as path, dirname, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { upgrade } from './ws.mjs';
import { PLACE, COUNTS, REST, NEAR, isBed, patch, fine, noteText } from '../src/share.js';
import { PACE } from '../src/season.js';
import { ofWorld } from '../src/plans.js';
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = path(HERE, '..'), DAY = 1440, { hypot, floor, max, min, round } = Math;
const SERVED = /^(index\.html|style\.css|(src|vendor|map|sfx|icon)\/[\w./-]+)$/, MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
const hash = s => createHash('sha256').update(String(s)).digest('hex'), same = (a, b) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
const WORDS = 'gull harbour anchor pine lantern petrol olive kettle ferry castle garlic rope lighthouse copper mussel diesel sesame bramble cinder oar plum spanner thunder walnut'.split(' '), secret = () => [0, 0, 0].map(() => WORDS[randomBytes(1)[0] % WORDS.length]).join('-') + '-' + (100 + randomBytes(2).readUInt16BE() % 900);
// nothing a player sends reaches another player's page as anything but plain values
const clean = (v, d = 0) => { if (typeof v === 'string') return v.replace(/[<>]/g, '').slice(0, 80); if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'boolean' || v === null) return v; if (d > 7 || typeof v !== 'object') return null; if (Array.isArray(v)) return v.slice(0, 600).map(q => clean(q, d + 1)); const o = {}; let n = 0; for (const k in v) if (fine(k) && !/[<>]/.test(k) && n++ < 900) o[k] = clean(v[k], d + 1); return o; };
// a person's own word. It is kept only in a form that cannot be read back
const wordOf = s => String(s || '').normalize('NFC').replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr').slice(0, 60), seal = (w, salt = randomBytes(12).toString('hex')) => salt + ':' + scryptSync(w, salt, 32).toString('hex'), fits = (w, kept) => timingSafeEqual(Buffer.from(seal(w, kept.split(':')[0])), Buffer.from(kept));
const nameOf = s => String(s || '').normalize('NFC').replace(/[\p{C}<>&"'`\\]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18);

export function start(over = {}) {
  const dir = over.dir || process.env.DEAD_IDLE_DATA || path(HERE, 'data'), CF = path(dir, 'config.json'), WF = path(dir, 'world.json'), log = over.log || (over.quiet ? () => { } : (...a) => console.log(new Date().toISOString().slice(0, 19).replace('T', ' '), ...a)); mkdirSync(path(dir, 'backup'), { recursive: true });
  let made = 0; if (!existsSync(CF)) { made = 1; writeFileSync(CF, JSON.stringify({ name: 'Kilyos', port: 8080, password: secret(), owner: secret(), players: 19, wake: 'morning' }, null, 2) + '\n', { mode: 0o600 }); } const conf = { name: 'Kilyos', port: 8080, players: 19, wake: 'morning', ...JSON.parse(readFileSync(CF, 'utf8')), ...over }; conf.port = +(process.env.PORT || conf.port); conf.host = process.env.DEAD_IDLE_HOST || conf.host;
  if (!conf.password || !conf.owner || conf.password === conf.owner) throw new Error(`${CF} needs two different passwords: "password" for friends and "owner" for you.`);
  // ---------- what is kept ----------
  let S = { v: 1, world: null, clock: null, people: {} }; if (existsSync(WF)) { S = JSON.parse(readFileSync(WF, 'utf8')); for (const c of PLACE) if (S.world) S.world[c] ??= {}; for (const q of Object.values(S.people)) if (typeof q.bed !== 'object') q.bed = null; } let dirty = 0;
  // which buildings keep the rooms they had: written down once, when a world from before is first opened (src/plans.js)
  if (S.world && !S.plans) { S.plans = ofWorld(S.world, S.people); dirty = 1; }
  const NF = path(dir, 'notes.json'), notes = () => { try { const L = JSON.parse(readFileSync(NF, 'utf8')); return Array.isArray(L) ? L : []; } catch { return []; } };
  const save = () => { if (!dirty) return; dirty = 0; const t = JSON.stringify(S); writeFileSync(WF + '.new', t, { mode: 0o600 }); renameSync(WF + '.new', WF); const B = path(dir, 'backup'), day = path(B, `world-${new Date().toISOString().slice(0, 10)}.json`); if (!existsSync(day)) { writeFileSync(day, t, { mode: 0o600 }); for (const f of readdirSync(B).filter(f => /^world-[\d-]+\.json$/.test(f)).sort().slice(0, -7)) unlinkSync(path(B, f)); } };
  // ---------- who is here ----------
  const on = new Map(), holds = new Map(), dead = new Map(), fails = new Map(); let ids = 0, rate = PACE, keeper = 0, link = '', stats = { in: 0, out: 0, msgs: 0 };
  const T = () => S.clock.day * DAY + S.clock.min, rest = home => conf.wake === 'now' ? .5 : REST[home ? 'home' : 'ward'], bed = q => q.dead && q.bed ? { ...q.bed, left: max(0, round((q.up - Date.now()) / 100) / 10) } : null;
  const all = (o, not) => { const t = JSON.stringify(o); for (const p of on.values()) if (p !== not && p.in) p.s.text(t); }, card = p => ({ id: p.id, name: p.name, owner: p.owner, guest: p.owner || !!p.me.guest, dead: !!p.me.dead, bed: bed(p.me), x: round(p.x), z: round(p.z), ...p.pub }), shown = p => p.in && !p.me.dead;
  const roster = () => ({ k: 'people', l: Object.entries(S.people).map(([pid, q]) => ({ pid, name: q.name, on: [...on.values()].find(p => p.me === q)?.id || 0, guest: !!q.guest, owner: !!q.owner, shut: !!q.shut })) }), told = () => { for (const p of on.values()) if (p.in && p.owner) p.s.json(roster()); };
  // one of the games looks after what grows, burns and runs dry, so that it happens once and not nineteen times
  const choose = () => { const q = [...on.values()].filter(p => p.in && !p.away)[0] || [...on.values()].find(p => p.in), n = q?.id || 0; if (n !== keeper) { keeper = n; all({ k: 'keeper', id: n }); } };
  const spread = (P, not) => { if (P.length) all({ k: 'w', p: P }, not); };
  // the dead that somebody was looking after: whoever is close enough takes them, else they are forgotten until the place is seen again
  function orphan(p) { const give = new Map(), lost = []; for (const [id, q] of dead) { if (q.by !== p.id) continue; let best = null, bd = 95; for (const o of on.values()) if (o !== p && shown(o)) { const d = hypot(o.x - q.x, o.z - q.z); if (d < bd) { bd = d; best = o; } } if (best) { q.by = best.id; if (!give.has(best)) give.set(best, []); give.get(best).push(q.rec); } else { dead.delete(id); delete S.world.bod[id]; lost.push(id); } } for (const [o, l] of give) o.s.bin(Buffer.concat([Buffer.from([3]), ...l])); if (lost.length) all({ k: 'zg', z: lost }, p); }
  function left(p, why) {
    if (!on.has(p.id)) return; on.delete(p.id); if (!p.in) return; for (const [k, h] of holds) if (h === p.id) holds.delete(k); orphan(p); const P = []; for (const c of ['bikes', 'autos']) for (const k in S.world[c]) { const r = S.world[c][k]; if (r.kb === p.id) { r.on = 0; delete r.kb; P.push([c, k, '*', { on: 0, kb: null }]); } } spread(P, p); p.me.last = Date.now(); dirty = 1; all({ k: 'out', id: p.id, why }); choose(); told(); log(`${p.name} left${why ? ` (${why})` : ''}. ${on.size} here.`); if (!on.size) save();
  }
  // ---------- what a player may ask for ----------
  const DO = {
    // a name belongs to whoever used it first here. Their browser shows it is them by its key, and any other browser by their own word
    join(p, m) {
      if (p.in) return; const ip = p.ip, f = fails.get(ip); const no = (why, code) => { p.s.json({ k: 'no', why, code }); setTimeout(() => p.s.end(1000), 300).unref(); }; if (f && f.n >= 8 && Date.now() - f.t < 3e5) return no('Too many wrong passwords from here. Wait five minutes.', 'wait');
      const owner = same(m.pw || '', conf.owner); if (!owner && !same(m.pw || '', conf.password)) { fails.set(ip, { n: (f && Date.now() - f.t < 3e5 ? f.n : 0) + 1, t: Date.now() }); return no('That is not the password.', 'pw'); } fails.delete(ip);
      const name = nameOf(m.name); if (name.length < 2) return no('Choose a name with at least two letters.', 'name'); if (typeof m.key !== 'string' || m.key.length < 16) return no('Reload the page and try again.', 'key'); const key = hash(m.key), low = name.toLocaleLowerCase('tr');
      let [pid, me] = Object.entries(S.people).find(([, q]) => q.name.toLocaleLowerCase('tr') === low) || []; const word = wordOf(m.word), keys = me ? me.keys || (me.key ? [me.key] : []) : [], known = keys.includes(key), short = [...word].length < 4;
      if (me && !known && !(owner && me.owner)) {
        if (me.owner) return no('That name is the owner\'s. Join with the owner\'s password.', 'name'); const w = 'word ' + low, t = fails.get(w); if (me.word) { if (!word) return no('That name is used here already. If it is you, type your own word too.', 'word'); if (t && t.n >= 6 && Date.now() - t.t < 3e5) return no('Too many wrong words for that name. Wait five minutes.', 'wait'); if (!fits(word, me.word)) { fails.set(w, { n: (t && Date.now() - t.t < 3e5 ? t.n : 0) + 1, t: Date.now() }); return no('That is not the word for this name. If you are new here, choose another name.', 'word'); } fails.delete(w); }
        else if (keys.length) return no('Somebody else already uses that name here. If it is you on another browser, ask the owner to free it.', 'name');
      }
      if (!owner && !me?.word && short) return no(word ? 'Your own word needs at least four letters.' : 'Choose a word of your own, with at least four letters. It brings you back as the same survivor.', 'word');
      if (me?.shut) return no('The owner has shut you out.', 'shut'); if (!owner && !S.world) return no('The owner has not started this world yet.', 'new'); const old = me && [...on.values()].find(q => q.me === me && q !== p); if (old) { left(old, 'came back'); old.s.json({ k: 'no', why: 'You joined from another window.', code: 'twice' }); old.s.end(1000); } if ([...on.values()].filter(q => q.in).length >= conf.players) return no(`All ${conf.players} places are taken.`, 'full');
      if (!me) { pid = randomBytes(6).toString('hex'); me = { name, person: null, look: null, pos: null }; } delete me.key; me.keys = [key, ...keys.filter(k => k !== key)].slice(0, 6); if (!me.word && !short) me.word = seal(word); me.name = name; if (owner) me.owner = 1; p.me = me; p.pid = pid; p.name = name; p.owner = !!me.owner; p.s.most = 1 << 20; if (!S.world) { p.s.most = 24 << 20; p.starts = 1; return p.s.json({ k: 'start' }); } S.people[pid] = me; enter(p);
    },
    // the owner's first visit: the world begins as the garage they bring along, or as a new one
    start(p, m) { if (!p.starts || S.world) return; const W = m.world, C = m.clock; if (!W || !C || !Number.isFinite(C.day) || !Number.isFinite(C.min) || PLACE.some(c => !W[c] || typeof W[c] !== 'object')) return p.s.json({ k: 'no', why: 'That save could not be read.', code: 'save' }); S.world = Object.fromEntries(PLACE.map(c => [c, Object.fromEntries(Object.entries(W[c]).filter(([k]) => fine(k)).map(([k, v]) => [k, clean(v)]))])); S.clock = { day: floor(C.day), min: C.min, sky: +C.sky || 37 }; S.plans = m.plans ? clean(m.plans) : ofWorld(S.world, { a: { pos: m.pos, person: m.person } }); if (m.person) Object.assign(p.me, { person: clean(m.person), look: clean(m.look), pos: clean(m.pos) }); S.people[p.pid] = p.me; p.starts = 0; dirty = 1; save(); log(`${p.name} started the world on day ${S.clock.day}.`); enter(p); },
    // patches to the world, in the order they come. The sender hears which one it was, and what turned out to be gone already
    w(p, m) {
      const out = [], low = [], at = {}, back = []; if (!Array.isArray(m.p)) return; for (const q of m.p.slice(0, 5000)) { if (!Array.isArray(q) || !PLACE.includes(q[0]) || (q[0] === 'inv' || q[0] === 'rack') && !(p.owner || p.me.guest)) continue; const r = patch(S.world, [q[0], String(q[1]), q[2], clean(q[3])]); if (!r) { if (q[2] === '-' && S.world[q[0]][q[1]]) back.push([q[0], String(q[1]), '!', S.world[q[0]][q[1]]]); continue; } if (r[4]) low.push([r[0], r[1], r[4]]); if (!r[3] && r[2] !== '-') continue; if (r[2] === '+') { const t = (at[r[0]] ??= {})[r[1]] ??= {}, n = S.world[r[0]][r[1]][COUNTS[r[0]]]; for (const i in r[3]) t[i] = n[i] || 0; } out.push(r.slice(0, 4)); if (r[0] === 'bod' && S.world.bod[r[1]]) S.world.bod[r[1]].t = Date.now(); } if (out.length) dirty = 1; spread(out, p); p.s.json({ k: 'a', n: m.n, at, ...(low.length ? { low } : 0) }); if (back.length) p.s.json({ k: 'w', p: back });
    },
    // one thing only one of them can have
    grab(p, m) { const C = S.world[m.c]; const ok = !!C && ['things', 'rack'].includes(m.c) && fine(m.id) && m.id in C && !(m.c === 'rack' && !(p.owner || p.me.guest)); if (ok) { delete C[m.id]; dirty = 1; spread([[m.c, m.id, '-']], p); } p.s.json({ k: 'r', q: m.q, ok }); },
    hold(p, m) { const k = String(m.key).slice(0, 90), h = holds.get(k), free = !h || h === p.id || !on.has(h); if (free) holds.set(k, p.id); p.s.json({ k: 'r', q: m.q, ok: free, by: free ? 0 : h }); },
    drop(p, m) { const k = String(m.key).slice(0, 90); if (holds.get(k) === p.id) holds.delete(k); },
    // who was shut in with the goods: the first to come near is told, and from then on they are out in the world
    crowd(p, m) { if (!fine(m.id)) return; const C = S.world.crowd, n = C[m.id]?.n; C[m.id] = { n: 0 }; dirty = 1; p.s.json({ k: 'r', q: m.q, ok: true, n: n ?? null }); },
    pen(p, m) { if (fine(m.id) && Number.isFinite(m.n)) { S.world.crowd[m.id] = { n: max(0, min(9, m.n | 0)) }; dirty = 1; } },
    // how they look, what they carry, which seat they are in
    me(p, m) { const o = clean(m.o); if (!o || typeof o !== 'object') return; delete o.id; delete o.name; delete o.owner; delete o.guest; delete o.dead; Object.assign(p.pub, o); if ('away' in o) { p.away = !!o.away; choose(); } if ('zz' in o) p.zz = !!o.zz; all({ k: 'me', id: p.id, o }, p); },
    mine(p, m) { if (p.me.dead) return; p.me.person = clean(m.person); p.me.look = clean(m.look); if (Array.isArray(m.pos) && m.pos.length === 4 && m.pos.every(Number.isFinite)) p.me.pos = clean(m.pos); dirty = 1; },
    say(p, m) { const t = String(m.t || '').replace(/[\p{C}]/gu, '').trim().slice(0, 200); if (!t) return; const now = Date.now(); p.said = (p.said || []).filter(q => now - q < 1e4); if (p.said.length > 7) return; p.said.push(now); all({ k: 'say', id: p.id, t }); },
    // things that happen once: a shot, a noise, a blow. To one of them, or to everyone close by
    ev(p, m) { const o = clean(m.o), t = JSON.stringify({ k: 'ev', id: p.id, o }); if (m.to) { const q = on.get(m.to); if (q?.in) q.s.text(t); return; } const r = min(400, +m.r || 60); for (const q of on.values()) if (q !== p && q.in && hypot(q.x - m.x, q.z - m.z) < r) q.s.text(t); },
    // a blow to one of the dead goes to whoever is looking after it
    hit(p, m) { const q = dead.get(m.z), o = q && on.get(q.by); if (o && o !== p) o.s.json({ k: 'hit', id: p.id, z: m.z, o: clean(m.o) }); },
    give(p, m) { const o = on.get(m.to), ok = []; for (const z of Array.isArray(m.z) ? m.z.slice(0, 60) : []) { const q = dead.get(z.id); if (q && q.by === p.id && o && shown(o)) { q.by = o.id; ok.push(clean(z)); } } if (ok.length) o.s.json({ k: 'give', z: ok }); },
    zg(p, m) { const l = []; for (const id of Array.isArray(m.z) ? m.z.slice(0, 200) : []) { const q = dead.get(id); if (!q || q.by !== p.id) continue; dead.delete(id); delete S.world.bod[id]; l.push(id); } if (l.length) all({ k: 'zg', z: l }, p); },
    // they lie where they fell until they have chosen a bed. What they had learnt is kept for them
    died(p, m) { if (p.me.dead) return; p.me.dead = T(); p.me.bed = null; p.me.person = null; p.me.kept = m.kept && typeof m.kept === 'object' ? clean(m.kept) : null; dirty = 1; orphan(p); for (const [k, h] of holds) if (h === p.id) holds.delete(k); all({ k: 'dead', id: p.id }, p); log(`${p.name} died.`); },
    // a bed of their own, or one in a hospital that nobody lies in
    bed(p, m) {
      if (!p.me.dead || p.me.bed || !isBed(m.at)) return; if (Object.values(S.people).some(q => q !== p.me && q.dead && q.bed && hypot(q.bed.at[0] - m.at[0], q.bed.at[2] - m.at[2]) < .7 && Math.abs(q.bed.at[1] - m.at[1]) < 1)) return p.s.json({ k: 'full' });
      p.me.bed = { at: m.at.map(v => round(v * 1000) / 1000), home: m.home ? 1 : 0, n: String(m.n || '').replace(/[\p{C}<>&]/gu, '').slice(0, 60) }; p.me.up = Date.now() + rest(m.home) * 1000; [p.x, , p.z] = p.me.bed.at; dirty = 1; all({ k: 'bed', id: p.id, bed: bed(p.me) });
    },
    // the owner's console: no more waiting
    up(p) { if (p.owner && p.me.dead && p.me.bed) rise(p); },
    // a friend got them out of bed. They have to be in the building for that
    lift(p, m) { const q = on.get(m.id); if (p.me.dead || !q?.in || !q.me.dead || !q.me.bed || hypot(p.x - q.me.bed.at[0], p.z - q.me.bed.at[2]) > NEAR) return; rise(q, p); log(`${p.name} got ${q.name} up.`); },
    // the clock, set from the owner's console
    time(p, m) { if (!p.owner || !Number.isFinite(m.day) || !Number.isFinite(m.min)) return; S.clock.day = max(1, min(99999, floor(m.day))); S.clock.min = max(0, min(DAY - .01, m.min)); beat = 0; dirty = 1; log(`${p.name} set the clock to day ${S.clock.day}.`); },
    guest(p, m) { const q = S.people[m.pid]; if (!p.owner || !q || q.owner) return; q.guest = m.on ? 1 : 0; dirty = 1; const o = [...on.values()].find(r => r.me === q); if (o) all({ k: 'guest', id: o.id, on: !!m.on }); told(); },
    shut(p, m) { const q = S.people[m.pid]; if (!p.owner || !q || q.owner) return; q.shut = m.on ? 1 : 0; dirty = 1; const o = m.on && [...on.values()].find(r => r.me === q); if (o) { o.s.json({ k: 'no', why: 'The owner has shut you out.', code: 'shut' }); left(o, 'shut out'); o.s.end(1000); } told(); },
    free(p, m) { const q = S.people[m.pid]; if (p.owner && q && ![...on.values()].some(r => r.me === q)) { delete q.key; delete q.keys; delete q.word; dirty = 1; told(); } },
    // notes for whoever makes the game: kept beside the world, once as they came and once to read
    note(p, m) { const o = clean(m.o), text = String(m.o?.text || '').trim().slice(0, 1200); if (!o || typeof o !== 'object' || !text) return; const now = Date.now(); if (now - (p.noted || 0) < 1500 || JSON.stringify(o).length > 4000) return; p.noted = now; const L = notes(); L.push({ ...o, text, by: p.name }); writeFileSync(NF, JSON.stringify(L.slice(-2000), null, 1)); writeFileSync(path(dir, 'notes.txt'), noteText(L)); log(`${p.name} left a note.`); },
    notes(p, m) { p.s.json({ k: 'r', q: m.q, ok: true, l: notes().slice(-300) }); },
    ping(p, m) { p.s.json({ k: 'pong', t: m.t }); },
  };
  function enter(p) { const { me } = p; p.in = true; p.s.most = 2 << 20; p.pub = { look: me.look || undefined }; [p.x, p.z] = me.pos || [300, -80]; if (!keeper || !on.has(keeper)) keeper = p.id; p.s.json({ k: 'hi', id: p.id, name: p.name, word: !!me.word || p.owner, link: p.owner ? link : '', owner: p.owner, guest: p.owner || !!me.guest, server: conf.name, notes: notes().length, most: conf.players, world: S.world, plans: S.plans, clock: S.clock, rate, person: me.dead ? null : me.person, look: me.look, pos: me.dead ? null : me.pos, dead: me.dead ? 1 : 0, bed: bed(me), kept: me.dead ? me.kept : null, keeper, players: [...on.values()].filter(q => q.in && q !== p).map(card) }); all({ k: 'in', p: card(p) }, p); told(); log(`${p.name} joined. ${on.size} here.`); }
  // ---------- movement ----------
  // record: length, who, then the bytes as they came. Close friends get every one, those further off some of them
  function moved(p, b) { if (b.length < 20 || b.length > 420) return; const x = b.readFloatLE(4), z = b.readFloatLE(12); if (!Number.isFinite(x + z) || Math.abs(x) > 2e4 || Math.abs(z) > 2e4) return; p.x = x; p.z = z; p.beat = (p.beat || 0) + 1; if (p.me.dead) return; let r = null; for (const o of on.values()) { if (o === p || !o.in) continue; const d = hypot(o.x - x, o.z - z); if (d > 330 || d > 140 && p.beat % 4 || o.s.waiting > 6e5) continue; if (!r) { r = Buffer.alloc(b.length + 2); r.writeUInt16LE(b.length - 1, 0); r[2] = p.id; b.copy(r, 3, 1); } o.box.push(r); } }
  const Z = 28;
  function shamble(p, b) { const n = (b.length - 1) / Z; if (n !== floor(n) || n > 200 || p.me.dead) return; for (let i = 0; i < n; i++) { const rec = b.subarray(1 + i * Z, 1 + (i + 1) * Z), id = rec.readUInt32LE(0), x = rec.readFloatLE(4), z = rec.readFloatLE(8); if (!Number.isFinite(x + z)) continue; const q = dead.get(id); if (q && q.by !== p.id) continue; dead.set(id, { by: p.id, x, z, rec, t: Date.now() }); for (const o of on.values()) if (o !== p && o.in && hypot(o.x - x, o.z - z) < 110 && o.s.waiting < 6e5) o.zed.push(rec); } }
  const flush = () => { for (const p of on.values()) { if (p.box.length) { p.s.bin(Buffer.concat([Buffer.from([1]), ...p.box])); p.box = []; } if (p.zed.length) { p.s.bin(Buffer.concat([Buffer.from([2]), ...p.zed])); p.zed = []; } } };
  // ---------- time ----------
  // it passes while somebody is here. The night is skipped when everyone who is alive is asleep
  let was = Date.now(), beat = 0; const clock = () => ({ k: 'clock', day: S.clock.day, min: round(S.clock.min * 100) / 100, rate, at: [...on.values()].filter(shown).map(p => [p.id, round(p.x), round(p.z)]) });
  // up again. by: who came for them
  const rise = (p, by) => { [p.x, , p.z] = p.me.bed.at; p.me.dead = 0; p.me.bed = null; p.me.kept = null; delete p.me.up; dirty = 1; p.s.json({ k: 'wake', by: by?.id || 0 }); all({ k: 'back', id: p.id, by: by?.id || 0 }, p); };
  function tick() {
    const now = Date.now(), dt = min(.5, (now - was) / 1000); was = now; const here = [...on.values()].filter(p => p.in); if (!S.world || !here.length) return; const up = here.filter(p => !p.me.dead && !p.away), r = up.length ? up.some(p => !p.zz) ? PACE : 90 : here.some(p => p.zz && !p.me.dead) ? 90 : PACE, t0 = T(); S.clock.min += dt * r; while (S.clock.min >= DAY) { S.clock.min -= DAY; S.clock.day++; } dirty = 1;
    // rested long enough: up, whether a friend came or not
    for (const p of here) if (p.me.dead && p.me.bed && now >= (p.me.up || 0)) rise(p); if (r !== rate || now - beat > 1000 || floor(t0 / DAY * 4) !== floor(T() / DAY * 4)) { rate = r; beat = now; const t = JSON.stringify(clock()); for (const p of here) p.s.text(t); }
  }
  let slow = 0; function often() { const now = Date.now(); for (const p of on.values()) { if (now - p.s.heard > 45000) { left(p, 'line went dead'); p.s.kill(); } else if (now - p.s.heard > 12000) p.s.ping(); else if (!p.in && now - p.born > 6e5) p.s.end(1000); p.count = 0; } if (++slow % 12 || !S.world) return; save(); const W = S.world; for (const k in W.bod) if (now - (W.bod[k].t || 0) > 15e5) delete W.bod[k]; for (const k in W.fell) if (T() - W.fell[k].v?.[2] > 5760) delete W.fell[k]; for (const [id, q] of dead) if (now - q.t > 3e4) { dead.delete(id); } for (const [k, f] of fails) if (now - f.t > 3e5) fails.delete(k); }
  // everyone who comes through a tunnel or a web server on this machine looks like this machine, so ask who they really are
  const whence = q => { const at = String(q.socket.remoteAddress).replace(/^::ffff:/, ''); return (at === '127.0.0.1' || at === '::1') && (over.tunnel && q.headers['cf-connecting-ip'] || q.headers['x-forwarded-for']?.split(',').pop().trim()) || at; };
  // the way in for friends, once there is one. The owner's page shows it
  const door = url => { link = url; for (const p of on.values()) if (p.in && p.owner) p.s.json({ k: 'link', link }); };
  // ---------- the pages ----------
  const files = new Map(), page = rel => { const f = path(ROOT, rel), st = statSync(f), tag = `"${st.size.toString(36)}-${round(st.mtimeMs).toString(36)}"`, had = files.get(rel); if (had?.tag === tag) return had; let body = readFileSync(f); if (rel === 'index.html') body = Buffer.from(body.toString('utf8').replace('</title>', `</title>\n<meta name="dead-idle-server" content="${nameOf(conf.name)}">`)); const o = { tag: rel === 'index.html' ? tag.replace('"', '"s') : tag, body, gz: /html|css|js|json|svg/.test(MIME[extname(f)] || '') || /\.bin$/.test(rel) ? gzipSync(body) : null, type: MIME[extname(f)] || 'application/octet-stream' }; files.set(rel, o); return o; };
  const http = createServer((q, a) => {
    const end = (c, t = '') => { a.writeHead(c, { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff' }); a.end(t); }; if (q.method !== 'GET' && q.method !== 'HEAD') return end(405); let u; try { u = decodeURIComponent(q.url.split('?')[0]); } catch { return end(400); } if (u === '/api/hello') { a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return a.end(JSON.stringify({ name: conf.name, here: [...on.values()].filter(p => p.in).length, most: conf.players, started: !!S.world })); }
    const rel = u === '/' ? 'index.html' : normalize(u).split(sep).join('/').replace(/^\/+/, ''); if (!SERVED.test(rel) || rel.includes('..')) return end(404, 'Not here.'); let f; try { f = page(rel); } catch { return end(404, 'Not here.'); } const h = { etag: f.tag, 'cache-control': 'no-cache', 'content-type': f.type, 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', vary: 'accept-encoding' }; if (q.headers['if-none-match'] === f.tag) { a.writeHead(304, h); return a.end(); }
    const gz = f.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || ''), body = gz ? f.gz : f.body; if (gz) h['content-encoding'] = 'gzip'; h['content-length'] = body.length; a.writeHead(200, h); a.end(q.method === 'HEAD' ? undefined : body);
  });
  http.on('upgrade', (q, sock, head) => {
    if (on.size > conf.players + 30) return sock.destroy(); const s = upgrade(q, sock, head); if (!s) return; do ids = ids % 250 + 1; while (on.has(ids)); const p = { id: ids, s, ip: whence(q), born: Date.now(), box: [], zed: [], pub: {}, x: 0, z: 0, in: false, count: 0 }; on.set(p.id, p);
    s.onmessage = (d, text) => { stats.msgs++; if (++p.count > 3000) return s.end(1008); if (!text) { if (!p.in) return; return d[0] === 1 ? moved(p, d) : d[0] === 2 ? shamble(p, d) : 0; } let m; try { m = JSON.parse(d); } catch { return s.end(1007); } const f = m && Object.hasOwn(DO, m.k) && DO[m.k]; if (!f || !p.in && m.k !== 'join' && m.k !== 'start') return; try { f(p, m); } catch (e) { log(`Could not do "${m.k}" for ${p.name}: ${e.stack}`); } }; s.onclose = () => left(p);
  });
  const timers = [setInterval(flush, 40), setInterval(tick, 100), setInterval(often, 5000)]; let ending = null;
  // each game sends its survivor now and then only, so before the end everyone is asked for the latest
  const stop = why => ending ??= (async () => { const here = [...on.values()].filter(p => p.in); for (const p of here) p.s.json({ k: 'last' }); if (here.length) await new Promise(r => setTimeout(r, 900)); for (const t of timers) clearInterval(t); for (const p of on.values()) { p.s.json({ k: 'bye', why }); p.s.end(1001); } dirty = S.world ? 1 : 0; save(); http.close(); })();
  return new Promise((ok, no) => { http.once('error', no); http.listen(conf.port, conf.host, () => { const port = http.address().port; if (!over.quiet) { console.log(`Killyo's Project is running: http://localhost:${port}`); if (made) console.log(`\nFriends join with this password:   ${conf.password}\nYou join with this one:            ${conf.owner}\nBoth are in ${CF}. Change them there and start again.\n`); if (!S.world) console.log('The world begins when you join for the first time with your own password.'); } ok({ port, conf, stop, save, door, stats, on, get S() { return S; }, dead, holds }); }); });
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { const s = await start().catch(e => { console.error(e.code === 'EADDRINUSE' ? 'That port is in use already. Is the game server running?' : e.message); process.exit(1); }); for (const g of ['SIGINT', 'SIGTERM']) process.on(g, async () => { await s.stop('The server is restarting.'); setTimeout(() => process.exit(0), 600); }); }
