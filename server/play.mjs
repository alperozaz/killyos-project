// "Start Game" runs this: first the newest version of the game, then the game itself (host.mjs).
// It leans on update.mjs alone, so that a version that does not start can still be put right by the next one.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join as path, dirname } from 'node:path';
import { update, place, running } from './update.mjs';
const HERE = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), say = s => console.log(s ? '  ' + s : '');
let fresh = false;
// never under the feet of a game that is on: friends would get half of one version and half of the other
if (!args.includes('--no-update') && !await running(place())) try { fresh = await update(path(HERE, '..'), { say, world: place() }); } catch (e) { say(`The newer version could not be put in: ${e.message}`); say('You play the one you have. It is tried again at the next start.'); }
if (!fresh) await import('./host.mjs');
else {
  const kid = spawn(process.execPath, [fileURLToPath(import.meta.url), '--no-update', ...args], { stdio: 'inherit' });
  for (const g of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) try { process.on(g, () => kid.kill(g)); } catch { }
  kid.on('error', e => { say(e.message); process.exit(1); }); kid.on('exit', c => process.exit(c ?? 1));
}
