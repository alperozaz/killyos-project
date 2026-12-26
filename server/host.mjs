// Killyo's Project from your own computer, for nothing: the server, a free Cloudflare tunnel to it, and the link for friends in one window.
// "Start Game" in the folder above runs play.mjs, which brings the game up to date and comes here. The world is kept in your home folder, so a newer copy of the game finds it again.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { createHash } from 'node:crypto';
import { networkInterfaces } from 'node:os';
import { readFileSync, writeFileSync, mkdirSync, existsSync, cpSync, renameSync, rmSync, chmodSync } from 'node:fs';
import { join as path, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { start } from './server.mjs';
import { desktop } from './desktop.mjs';
import { get, newer, place, running } from './update.mjs';
const { env, platform, arch, stdin, stdout } = process, HERE = dirname(fileURLToPath(import.meta.url)), ROOT = path(HERE, '..'), DIR = place(), TOOLS = path(DIR, 'tools'), MARK = path(DIR, 'running.json'), OPEN = !process.argv.includes('--no-open'), wait = ms => new Promise(r => setTimeout(r, ms));
// Cloudflare's own program, one exact version. A file that differs by a single byte is not used
const V = '2026.12.2', FROM = `https://github.com/cloudflare/cloudflared/releases/download/${V}/`, FILES = {
  'win32-x64': ['cloudflared-windows-amd64.exe', '6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264'], 'win32-arm64': ['cloudflared-windows-amd64.exe', '6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264'],
  'darwin-x64': ['cloudflared-darwin-amd64.tgz', 'f64432dc7b116f78f70853900cc2bb2fd8bc2d9b38acd704b23dcdce2cacfa97'], 'darwin-arm64': ['cloudflared-darwin-arm64.tgz', '9a01239dc2fbdb1af4b7ea7230db612069ae2e6a2ca4466ee70e18b04b7156e3'],
  'linux-x64': ['cloudflared-linux-amd64', '758796d8fdea3c095a6899865e50a7a80b99d12d63a6e0e881ac14dcb1da51c2'], 'linux-arm64': ['cloudflared-linux-arm64', '4dcab96c353485a9b7f3919c2762f2875560553469460c821a696b6f16e2d947'],
};
const tty = stdout.isTTY, bold = s => tty ? `\x1b[1m${s}\x1b[0m` : s, dim = s => tty ? `\x1b[2m${s}\x1b[0m` : s, now = () => new Date().toTimeString().slice(0, 5), line = (s = '') => console.log(s ? '  ' + s : ''), news = s => line(`${dim(now())}  ${s}`);
let sv = null, kid = null, link = '', over = false, tries = 0;

// ---------- the tunnel ----------
async function program() {
  const own = spawnSync('cloudflared', ['--version'], { windowsHide: true }); if (!own.error && own.status === 0) return 'cloudflared';
  const [name, sum] = FILES[`${platform}-${arch}`] || []; if (!name) throw new Error('Cloudflare has no tunnel program for this kind of computer.'); const file = path(TOOLS, `cloudflared-${V}${platform === 'win32' ? '.exe' : ''}`); if (existsSync(file)) return file;
  news('Fetching Cloudflare\'s free tunnel program (up to 55 MB, only this once).'); let told = 0; const body = await get(FROM + name, 20000, p => { p = Math.floor(p * 20) * 5; if (tty && p > told) { told = p; stdout.write(`\r  ${p}% `); } }); if (tty) stdout.write('\r       \r');
  if (createHash('sha256').update(body).digest('hex') !== sum) throw new Error('The download arrived damaged.'); mkdirSync(TOOLS, { recursive: true }); const part = file + '.part';
  if (name.endsWith('.tgz')) { const tgz = path(TOOLS, name); writeFileSync(tgz, body); const t = spawnSync('tar', ['-xzf', tgz, '-C', TOOLS, 'cloudflared']); rmSync(tgz, { force: true }); if (t.status !== 0) throw new Error('The download could not be unpacked.'); renameSync(path(TOOLS, 'cloudflared'), part); } else writeFileSync(part, body);
  chmodSync(part, 0o755); renameSync(part, file); return file;
}
// runs it for as long as this window is open. When it stops by itself it is started again, and then the link is a new one
async function tunnel(port) {
  let prog; while (!over && !prog) { try { prog = await program(); } catch (e) { news(`No link for friends yet: ${e.code === 'ENOTFOUND' || e.code === 'EAI_AGAIN' ? 'the internet cannot be reached.' : e.message}`); news('Trying again in a minute. You, and anyone on the same Wi-Fi, can play meanwhile.'); await wait(60000); } }
  // an empty settings file of our own, because the free tunnels refuse to start beside somebody's settings for a paid one
  const none = path(TOOLS, 'none.yml'); mkdirSync(TOOLS, { recursive: true }); writeFileSync(none, '');
  while (!over) {
    const t0 = Date.now(); await new Promise(done => {
      let url = '', up = false, tail = '', why = ''; const k = kid = spawn(prog, ['--config', none, 'tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${port}`], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      const read = d => {
        tail += d; const L = tail.split('\n'); tail = L.pop(); for (const l of L) {
          const m = l.match(/https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com/); if (m) url = m[0]; if (/Registered tunnel connection/.test(l)) up = true; if (/\bERR\b|failed|error/i.test(l) && !/was empty/.test(l)) why = l.replace(/^\S+Z\s+\w+\s+/, '').trim().slice(0, 160);
          // the other end has forgotten this link, and would go on refusing it for ever
          if (/Tunnel not found/i.test(l)) k.kill('SIGKILL');
        } if (url && up && link !== url) { link = url; tries = 0; sv.door(way(link)); show(); }
      }; k.stdout.setEncoding('utf8'); k.stderr.setEncoding('utf8'); k.stdout.on('data', read); k.stderr.on('data', read); let ended = 0; const end = e => { if (ended++) return; kid = null; if (!over) { news(link ? 'The link has stopped working. Making a new one.' : /no such host|dial |timeout|network is/i.test(why) ? 'Cloudflare could not be reached. Is the internet working?' : /1015|429|too many/i.test(why) ? 'Cloudflare is giving out no new links just now.' : `Cloudflare gave no link. ${e?.code || why}`); link = ''; sv.door(''); } done(); }; k.on('error', end); k.on('close', () => end());
    });
    if (over) return; if (Date.now() - t0 > 3e5) tries = 0; const s = [3, 10, 30, 60, 120][Math.min(tries++, 4)]; if (s > 3) news(`Trying again in ${s} seconds.`); await wait(s * 1000);
  }
}

// ---------- the window ----------
const way = u => `${u}/#${encodeURIComponent(sv.conf.password)}`, near = () => { for (const l of Object.values(networkInterfaces())) for (const a of l) if (a.family === 'IPv4' && !a.internal && /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./.test(a.address)) return a.address; return ''; }, mine = () => `http://localhost:${sv.port}/`;
const invitation = () => `Killyo's Project is on: ${way(link)}\nPick a name and a word of your own. With the same name and word next time, you are the same survivor.`;
function show() {
  line(); line(bold('Send this link to your friends. The password is in it.')); line(); line(bold(way(link))); line(); line('It works while this window is open. Next time the link is a new one, and everyone keeps their survivor.'); line(stdin.isTTY ? `Press ${bold('C')} to copy an invitation, ${bold('G')} to open the game, ${bold('I')} for the desktop icon, ${bold('Q')} to save and stop.` : 'Stop with Ctrl+C.'); line();
}
const run = (c, a, o = {}) => { try { const k = spawn(c, a, { stdio: ['ignore', 'ignore', 'ignore'], ...o }); k.on('error', () => { }); k.unref(); return k; } catch { } };
const open = u => platform === 'win32' ? run('rundll32', ['url.dll,FileProtocolHandler', u]) : run(platform === 'darwin' ? 'open' : 'xdg-open', [u], { detached: true });
function copy(t) { for (const [c, ...a] of platform === 'win32' ? [['clip']] : platform === 'darwin' ? [['pbcopy']] : [['wl-copy'], ['xclip', '-selection', 'clipboard'], ['xsel', '-b', '-i']]) { const r = spawnSync(c, a, { input: t, stdio: ['pipe', 'ignore', 'ignore'], timeout: 3000, windowsHide: true }); if (!r.error && r.status === 0) return true; } return false; }
async function quit(why) { if (over) return; over = true; if (why) news(why); await sv.stop('The owner has closed the game. Your survivor is kept.'); rmSync(MARK, { force: true }); news('Saved. You can close this window.'); setTimeout(() => kid?.kill(), 400); setTimeout(() => process.exit(0), 700); }
const fail = async t => { line(); for (const l of [].concat(t)) line(l); line(); process.exit(1); };

// ---------- the start ----------
const free = p => new Promise(r => { const t = createServer(); t.once('error', () => r(false)); t.listen(p, env.DEAD_IDLE_HOST, () => t.close(() => r(true))); });
let when = ''; try { when = new Date(JSON.parse(readFileSync(path(ROOT, 'files.json'), 'utf8')).built * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { }
line(); line(bold('KILLYO\'S PROJECT, from your own computer')); if (when) line(`Version of ${when}`); line();
try {
  mkdirSync(DIR, { recursive: true }); const old = path(HERE, 'data'); if (!env.DEAD_IDLE_DATA && !existsSync(path(DIR, 'config.json')) && existsSync(path(old, 'config.json'))) { cpSync(old, DIR, { recursive: true }); line('Your world from before has been copied over.'); }
  const at = await running(DIR); if (at) { if (OPEN) open(`http://localhost:${at}/`); await fail(['Killyo\'s Project is running already, in another window. The link for friends is there.']); }
  let port = 8080; try { port = JSON.parse(readFileSync(path(DIR, 'config.json'), 'utf8')).port || port; } catch { } port = +env.PORT || port; let n = 0; while (!await free(port)) { if (++n > 20) throw new Error('No free port was found on this computer.'); port++; } delete env.PORT;
  sv = await start({ dir: DIR, port, quiet: true, tunnel: true, log: (...a) => news(a.join(' ')) }); writeFileSync(MARK, JSON.stringify({ port, pid: process.pid }));
} catch (e) { await fail(['It could not start.', e.message]); }
const lan = near(); line(`You play here:        ${bold(mine())}`); line(`Your own password:    ${sv.conf.owner}`); if (lan) line(`On the same Wi-Fi:    ${way(`http://${lan}:${sv.port}`)}`); line(`The world is kept in: ${DIR}`); line(); if (!sv.S.world) line('The world begins when you join. Friends can come in after that.'); if (OPEN) open(`${mine()}#${encodeURIComponent(sv.conf.owner)}`); news('Asking Cloudflare for a link for your friends.');
const icon = again => { const m = desktop(DIR, ROOT, { again }); if (m) news(m); }; if (OPEN) icon();
for (const g of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) try { process.on(g, () => quit('Saving and stopping.')); } catch { } process.on('exit', () => kid?.kill('SIGKILL'));
if (stdin.isTTY) { stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8'); stdin.on('data', d => { for (const k of d.toLowerCase()) if (k === 'q' || k === '\x03') quit('Saving and stopping.'); else if (k === 'g') open(mine()); else if (k === 'i') icon(true); else if (k === 'c') news(!link ? 'There is no link yet.' : copy(invitation()) ? 'The invitation is copied. Paste it to your friends.' : 'It could not be copied. Select the link above instead.'); }); }
tunnel(sv.port);
// a game that stays on for days: said once, and put in at the next start
const look = setInterval(async () => { try { if (await newer(ROOT)) { clearInterval(look); news('A newer version of the game is out. It comes in by itself the next time you start.'); } } catch { } }, 18e5); look.unref();
