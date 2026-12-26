// files.json: what belongs to the game, with a checksum for each file. The starter on people's computers goes by it. Run it before every release:
//   node tools/manifest.mjs "What is new, in one plain line"
// A push to main that carries the new list is the release: everybody has it at their next start.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const NEWS = process.argv.slice(2).join(' ').trim(), SHIP = /^(index\.html|style\.css|package\.json|README\.md|MULTIPLAYER\.md|READ ME FIRST\.txt|Start Game\.(bat|command)|(src|map|sfx|vendor|server|icon)\/.+)$/;
let old = {}; try { old = JSON.parse(readFileSync('files.json', 'utf8')); } catch { } const built = Math.floor(Date.now() / 1000), files = {};
for (const f of execFileSync('git', ['ls-files', '-z', '-co', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter(f => SHIP.test(f) && existsSync(f)).sort()) files[f] = createHash('sha256').update(readFileSync(f)).digest('hex');
const news = [...NEWS ? [[built, NEWS]] : [], ...old.news || []].slice(0, 12); writeFileSync('files.json', JSON.stringify({ built, news, files }, null, 1) + '\n'); console.log(`${Object.keys(files).length} files, built ${built}`);
