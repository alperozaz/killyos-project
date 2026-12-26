// The newest version of the game, from its place on GitHub (package.json, "repository"). files.json lists every file with its checksum and when it was built.
// Nothing changes unless all of it has arrived and is right. What is replaced is kept until the last file is in, so that a start cut off half way is taken back.
import http from 'node:http';
import https from 'node:https';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, rmSync, chmodSync, copyFileSync, readdirSync } from 'node:fs';
import { join as path, dirname } from 'node:path';
const { env } = process, json = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } }, sum = b => createHash('sha256').update(b).digest('hex');
// one file from the web, following it to where it has moved. step: told how much of it is here, from 0 to 1
export const get = (u, ms, step, hops = 5) => new Promise((ok, no) => {
  const q = (u.startsWith('https:') ? https : http).get(u, { headers: { 'user-agent': 'game-starter' } }, r => { const { statusCode: c, headers: h } = r; if (c >= 300 && c < 400 && h.location && hops) { r.resume(); return ok(get(new URL(h.location, u).href, ms, step, hops - 1)); } if (c !== 200) { r.resume(); return no(new Error(`The download was refused (${c}).`)); } const parts = []; let n = 0; r.on('data', b => { parts.push(b); n += b.length; if (+h['content-length']) step?.(n / h['content-length']); }); r.on('end', () => r.complete ? ok(Buffer.concat(parts)) : no(new Error('The download broke off.'))); r.on('error', no); });
  q.setTimeout(ms, () => q.destroy(new Error('No answer came.'))); q.on('error', no);
});
// where the world is kept: in the home folder, away from the game, so that no update ever touches it
export const place = () => { const old = path(homedir(), 'Dead Idle World'); return env.DEAD_IDLE_DATA || (existsSync(old) ? old : path(homedir(), 'Killyos Project World')); };
export const hello = async p => { try { const r = JSON.parse(await get(`http://127.0.0.1:${p}/api/hello`, 2000)); return 'most' in r && r; } catch { return null; } };
export const running = async dir => { const at = json(path(dir, 'running.json'))?.port; return at && await hello(at) ? at : 0; };

// ---------- where from ----------
const test = /^http:\/\/127\.0\.0\.1:\d+$/.test(env.KP_FROM || '') && env.KP_FROM;
const source = root => { const m = /^(?:github:|https:\/\/github\.com\/)([\w-]+\/[\w.-]+?)(?:\.git)?$/.exec(json(path(root, 'package.json'))?.repository || ''); return m && { list: `${test || 'https://raw.githubusercontent.com'}/${m[1]}/main/files.json`, all: `${test || 'https://codeload.github.com'}/${m[1]}/tar.gz/refs/heads/main` }; };
// the list of the newest version if it is newer than this one. A copy that git looks after is left alone
export async function newer(root) {
  const S = !existsSync(path(root, '.git')) && source(root); if (!S) return null; const next = JSON.parse(await Promise.race([get(S.list, 5000), new Promise((_, no) => setTimeout(no, 8000, new Error('No answer came.')).unref())]));
  return next.built > (json(path(root, 'files.json'))?.built || 0) ? next : null;
}

// ---------- taking it in ----------
// the files in a .tar.gz, without the folder that all of them are in
export function unpack(gz) {
  const b = gunzipSync(gz), out = new Map(), text = (i, n) => { const e = b.indexOf(0, i); return b.toString('utf8', i, e < 0 || e > i + n ? i + n : e); }; let long = '';
  for (let i = 0; i + 512 <= b.length && b[i];) {
    const n = parseInt(text(i + 124, 12), 8) || 0, kind = String.fromCharCode(b[i + 156] || 48), at = i + 512, pre = text(i + 345, 155), name = long || (pre ? pre + '/' : '') + text(i, 100); if (at + n > b.length) throw new Error('The download arrived damaged.');
    if (kind === 'x') long = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(b.toString('utf8', at, at + n))?.[1] || ''; else { if (kind === '0') out.set(name.slice(name.indexOf('/') + 1), b.subarray(at, at + n)); if (kind !== 'g') long = ''; } i = at + Math.ceil(n / 512) * 512;
  } return out;
}
// only plain names below the game's folder: nothing hidden, nothing above it, and not a world kept in an old place
const safe = p => /^[\w-][\w .-]*(\/[\w-][\w .-]*)*$/.test(p) && !/[ .](\/|$)/.test(p) && !/^server\/data(\/|$)/i.test(p);
// a virus scanner may hold a file for a moment
const move = (a, b) => { mkdirSync(dirname(b), { recursive: true }); for (let i = 0; ; i++) try { return renameSync(a, b); } catch (e) { if (i > 19 || !/EPERM|EBUSY|EACCES/.test(e.code)) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); } };
const tidy = root => { for (const d of ['.old', '.new']) try { rmSync(path(root, d), { recursive: true, force: true, maxRetries: 5 }); } catch { } };
// takes back an update that did not reach its end
export function undo(root) {
  const O = path(root, '.old'), L = json(path(O, 'undo.json')); if (!L) return tidy(root), false;
  // the new files first, since one may stand in the way of an old one. What cannot be brought back now stays in .old for the next start
  for (const [p, had] of L) if (!had) try { rmSync(path(root, p), { force: true }); } catch { } let left = 0; for (const [p] of L) if (existsSync(path(O, p))) try { move(path(O, p), path(root, p)); } catch { left++; }
  if (!left) { rmSync(path(O, 'undo.json')); tidy(root); } return true;
}
// true: a newer version is in place now, and has to be started afresh
export async function update(root, { say = () => { }, world } = {}) {
  undo(root); let next; try { next = await newer(root); } catch { say('Whether there is a newer version could not be checked. You play the one you have.'); return false; } if (!next) return false;
  say('There is a newer version of the game. Fetching it.'); const bag = unpack(await get(source(root).all, 20000)), have = json(path(root, 'files.json')) || { built: 0, files: {} }; try { next = JSON.parse(bag.get('files.json')); } catch { throw new Error('its list of files is missing.'); } if (!(next.built > have.built)) return false;
  const O = path(root, '.old'), N = path(root, '.new'), put = [], here = p => { try { return sum(readFileSync(path(root, p))); } catch { return ''; } };
  for (const [p, s] of Object.entries(next.files)) { if (!safe(p)) throw new Error(`a file has a name that is not allowed (${p}).`); const b = bag.get(p); if (!b || sum(b) !== s) throw new Error('it arrived damaged.'); if (here(p) !== s) put.push(p); }
  for (const p of ['server/play.mjs', 'server/update.mjs', 'package.json', 'index.html']) if (!next.files[p]) throw new Error('it is not complete.'); const gone = Object.keys(have.files).filter(p => !(p in next.files) && safe(p) && existsSync(path(root, p))); put.push('files.json');
  // the world as it was, should the new version have a fault
  if (world && existsSync(path(world, 'world.json'))) { const B = path(world, 'backup'); mkdirSync(B, { recursive: true }); copyFileSync(path(world, 'world.json'), path(B, `before-${next.built}.json`)); for (const f of readdirSync(B).filter(f => /^before-\d+\.json$/.test(f)).sort().slice(0, -5)) rmSync(path(B, f), { force: true }); }
  for (const p of put) { const f = path(N, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, bag.get(p)); if (p.endsWith('.command')) chmodSync(f, 0o755); }
  mkdirSync(O, { recursive: true }); writeFileSync(path(O, 'undo.json'), JSON.stringify([...put, ...gone].map(p => [p, existsSync(path(root, p))])));
  // the file that was double-clicked may be held for as long as the game is on. The old one starts the new version just as well
  try { for (const p of [...gone, ...put]) { const f = path(root, p); try { if (existsSync(f)) move(f, path(O, p)); } catch (e) { if (p.startsWith('Start Game')) continue; throw e; } if (put.includes(p)) move(path(N, p), f); } } catch (e) { undo(root); throw new Error(/ENOSPC/.test(e.code) ? 'the disk is full.' : `${e.code || e.message}. Is the folder open somewhere, or not allowed to be written to?`); }
  rmSync(path(O, 'undo.json')); tidy(root); const L = (next.news || []).filter(n => n[0] > have.built).slice(0, 6); say(`The newest version is in${L.length ? '. What is new:' : '.'}`); for (const n of L) say(`- ${n[1]}`); return true;
}
