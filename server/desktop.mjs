// An icon on the desktop that starts everything. The starter (play.mjs) makes it the first time, and points it at a newer copy of the game when that one is started.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { join as path } from 'node:path';
import { homedir } from 'node:os';
export const NAME = 'Killyo\'s Project';
// Windows. The paths come in as variables, so no name can be taken for a command. A path with letters the shortcut maker does not know (ğ, ş, ı) goes in by its short name.
// Leaves with 3 when only an existing icon was to be changed and there is none
export const PS = `$ErrorActionPreference = 'Stop'
$fso = New-Object -ComObject Scripting.FileSystemObject
function Plain($p) { if ($p -notmatch '[^\\x20-\\x7e]') { return $p }; if (Test-Path -LiteralPath $p -PathType Container) { $q = $fso.GetFolder($p).ShortPath } else { $q = $fso.GetFile($p).ShortPath }; if ($q) { return $q }; return $p }
$desk = [Environment]::GetFolderPath('Desktop')
$file = Join-Path $desk ($env:KP_NAME + '.lnk')
if ($env:KP_ONLY -and -not (Test-Path -LiteralPath $file)) { exit 3 }
$s = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path (Plain $desk) ($env:KP_NAME + '.lnk')))
$s.TargetPath = $env:ComSpec
$s.Arguments = '/c ""' + (Plain $env:KP_START) + '""'
$s.WorkingDirectory = Plain $env:KP_HOME
$s.IconLocation = (Plain $env:KP_ICON) + ',0'
$s.Description = 'Starts the game and the server for your friends'
$s.Save()
if (-not (Test-Path -LiteralPath $file)) { exit 1 }`;
// Mac: a small app that opens the starter in a Terminal window
function app(desk, start, icon) {
  const A = path(desk, NAME + '.app'), C = path(A, 'Contents'), sh = s => `'${s.replace(/'/g, '\'\\\'\'')}'`; for (const d of ['MacOS', 'Resources']) mkdirSync(path(C, d), { recursive: true }); copyFileSync(icon, path(C, 'Resources', 'icon.icns'));
  writeFileSync(path(C, 'Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>\n${Object.entries({ CFBundleName: NAME, CFBundleDisplayName: NAME, CFBundleIdentifier: 'local.killyos.project', CFBundleExecutable: 'start', CFBundleIconFile: 'icon', CFBundlePackageType: 'APPL', CFBundleShortVersionString: '1.0', CFBundleVersion: '1' }).map(([k, v]) => `<key>${k}</key><string>${v}</string>`).join('\n')}\n<key>LSUIElement</key><true/>\n</dict></plist>\n`);
  writeFileSync(path(C, 'MacOS', 'start'), `#!/bin/bash\nexec open -a Terminal ${sh(start)}\n`, { mode: 0o755 });
}
// dir: where the world is kept. root: the game's folder. again: make it even if it was thrown away. Says what it did, or nothing
export function desktop(dir, root, { again = false, on = process.platform, home = homedir() } = {}) {
  if (on !== 'win32' && on !== 'darwin') return again ? 'There is no desktop icon for this kind of computer.' : ''; const note = path(dir, 'desktop.json'), start = path(root, on === 'win32' ? 'Start Game.bat' : 'Start Game.command'); let was = null; try { was = JSON.parse(readFileSync(note, 'utf8')).start; } catch { }
  if (was === start && !again) return ''; const only = !!was && !again, done = () => writeFileSync(note, JSON.stringify({ start }));
  try {
    if (on === 'win32') { const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS], { windowsHide: true, timeout: 30000, stdio: 'ignore', env: { ...process.env, KP_NAME: NAME, KP_START: start, KP_HOME: root, KP_ICON: path(root, 'icon', 'icon.ico'), KP_ONLY: only ? '1' : '' } }); if (r.status === 3) return done(), ''; if (r.error || r.status !== 0) throw r.error || new Error('refused'); }
    else { const desk = path(home, 'Desktop'); if (only && !existsSync(path(desk, NAME + '.app'))) return done(), ''; app(desk, start, path(root, 'icon', 'icon.icns')); }
    done(); return only ? 'The icon on your desktop starts this newer copy from now on.' : `There is an icon on your desktop now: ${NAME}. It starts all of this.`;
  } catch { return `The desktop icon could not be made. You can always start the game with "${on === 'win32' ? 'Start Game.bat' : 'Start Game.command'}".`; }
}
