// real pages against a real server. mp.cjs exports helpers
const GAME = process.env.GAME || '/home/user/killyos-project';   // the copy under test
const { chromium } = require('playwright'); const { spawn } = require('child_process'); const fs = require('fs');
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
// LAG=120: a slow line in front of the server, that many milliseconds each way and up to half as much again, in order
const LAG = +process.env.LAG || 0; const slow = (from, to) => { const net = require('net'); const v = net.createServer(c => { const o = net.connect(to, '127.0.0.1'); for (const [a, b] of [[c, o], [o, c]]) { let last = 0; const Q = [], drain = () => { while (Q.length && Q[0][0] <= Date.now()) { const d = Q.shift()[1]; if (b.writable) b.write(d); } if (Q.length) setTimeout(drain, Math.max(1, Q[0][0] - Date.now())); }; a.on('data', d => { last = Math.max(last, Date.now() + LAG + Math.random() * LAG / 2); Q.push([last, d]); if (Q.length === 1) setTimeout(drain, last - Date.now()); }); a.on('error', () => { }); a.on('close', () => setTimeout(() => b.destroy(), LAG * 2)); } }); v.listen(from); v.unref(); };
exports.boot = async (port, dir, { keep, env } = {}) => {
  if (LAG) { slow(port, port + 1000); port += 1000; }
  if (!keep) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); } fs.writeFileSync(dir + '/config.json', JSON.stringify({ name: 'Kilyos', port, password: 'friends-pw', owner: 'owner-pw', players: 19, wake: 'morning' }), { mode: 0o600 });
  if (env?.inproc) { const { start } = await import(GAME+'/server/server.mjs'); const v = await start({ dir, port, quiet: 1 }); return { v, log: '', stop: async () => v.stop('done') }; }
  const s = spawn('node', [GAME+'/server/server.mjs'], { env: { ...process.env, DEAD_IDLE_DATA: dir, PORT: port, ...env } }); process.on('exit', () => s.kill()); let log = ''; s.stdout.on('data', d => log += d); s.stderr.on('data', d => { log += d; console.log('SRV', String(d).slice(0, 500)); }); for (let i = 0; i < 50 && !/running/.test(log); i++) await new Promise(r => setTimeout(r, 100)); return { s, get log() { return log; }, stop: () => new Promise(r => { s.on('exit', r); s.kill('SIGTERM'); }) };
};
let B; exports.browser = async () => B ??= await chromium.launch({ args: ARGS });
exports.page = async (port, name, pw, { W = 640, H = 400, q = '?test', ctx, start, touch } = {}) => {
  const b = await exports.browser(), c = ctx || await b.newContext({ viewport: { width: W, height: H }, hasTouch: !!touch, isMobile: !!touch }), p = await c.newPage(); p.c = c; p.errs = []; p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|fonts|ERR_|Failed to load/.test(m.text()) && (p.errs.push(m.text()), console.log(name, m.type(), m.text().slice(0, 500)))); p.on('pageerror', e => { p.errs.push(e.stack); console.log(name, 'PAGEERR', e.stack.slice(0, 900)); });
  await p.goto(`http://localhost:${port}/${q}`); if (pw) { await p.waitForSelector('#join'); await p.fill('[name=name]', name); await p.fill('[name=pw]', pw); if (await p.isVisible('[name=word]')) await p.fill('[name=word]', 'word of ' + name); await p.click('form#join button'); if (start) { await p.waitForSelector('div#join'); if (start.save) await p.fill('#join textarea', start.save); await p.click(`#join [data-n=${start.save ? 'bring' : 'new'}]`); } await Promise.race([p.waitForFunction('window.ready', null, { timeout: 50000 }), new Promise((_, no) => p.on('pageerror', () => no(new Error('page error'))))]); }
  // steps the game with the clock of the wall, so that messages arrive in between
  p.run = (s, o = 0) => p.evaluate(async ([s, o]) => { const t0 = performance.now(); let l = t0; while (performance.now() - t0 < s * 1000) { await new Promise(r => setTimeout(r, 12)); const n = performance.now(); D.tick(Math.min(.066, (n - l) / 1000), !!o); l = n; } }, [s, o]); p.x = (f, ...a) => p.evaluate(f, ...a); return p;
};
exports.done = async () => { await B?.close(); };
exports.both = (s, ...ps) => Promise.all(ps.map(p => p.run(s)));
