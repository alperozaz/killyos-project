# Working notes for the helper chats

The game: README.md on the branch `claude/next` says what every file in `src/` is for. Read the part that concerns your job first.

## Rules
- three.js, plain ES modules, no build step, no new dependencies. Match the code that is there: dense, comma-chained lines, short plain comments that say what a thing is for. Screen text is plain English ("he/him" for the survivor); street signs are Turkish.
- Branch: work on your own branch only, started from `claude/next`. Never push to `main` or to somebody else's branch, never force-push, open no pull request, do not touch the published page. The lead chat merges, runs the long checks and releases.
- The repository is public: no e-mail addresses, photos, tokens or passwords in it. Commit with
  `git -c user.name=Claude -c user.email=noreply@anthropic.com commit`. No model names in anything pushed.
- Do not run `tools/manifest.mjs` and do not commit `files.json`: only a release does.
- Other chats change the same project at the same time and the lines are long, so conflicts are easy. Put new work in new files of your own; in shared files (`main.js`, `net.js`, `share.js`, `server/server.mjs`, `choose.js`, `reach.js`, `uses.js`, `build.js`, `style.css`) add short lines of your own rather than changing long ones, and do not reformat anything.
- Paid sound generation is not allowed. Use the sounds in `sfx/` or make them in code (`src/audio.js`).
- Old saves and old shared worlds must keep working, and nothing people have stored may be lost. With friends (up to 19) nothing may be doubled, lost, or seen by one player and not by another, unless it is only decoration.
- It must run on an ordinary computer and on a phone: no new work per frame that grows with the size of the map; reuse meshes and materials.
- No real brands, no sexual content. A body without clothes always wears underwear.

## Trying things
- `python3 -m http.server 8123` (or `npm run dev`) in the project folder, then `export NODE_PATH=$(npm root -g)`.
- `node tools/game.cjs W H out.png "js" out2.png "js2" ...` opens the game with `?test`, runs the js FIRST, then takes the picture; `-` instead of a picture for none. Each js is its own evaluate: share through `window.X`. W below 500 or `TOUCH=1` is a phone. Look at the pictures.
- `window.D` holds everything (app, sim, me, city, weather, horde, view, eyes, keys, hit, net, drive, base, builder, guns, arms, ...). `D.begin()` first. `D.tick(dt, render)`; the last tick before a picture must be rendered. `D.opts.dead = 0` is no zombies. `D.weather.pinned = {t,rain,cloud,wind,snow,q,lies}` holds the weather. The console works too: `D.app.con.run('time 22')`, `'weather storm'`, `'give plank 40'`, `'tp hospital'`, `'zombie 5'` (`'help'` lists them).
- `h.js` and `r.js` are helpers to put in front of a test: `H="$(cat h.js r.js)"`, then `node tools/game.cjs 900 600 a.png "$H; GO(1,18); T_(20); SHOT()"`. Free ground: round (1, 18).
- Two players: `GAME=/home/user/killyos-project node --import ./hook.mjs mp30.cjs` starts a server and two pages (Ali owns the server, Ece is a friend). `mp30.cjs` is the pattern for your own. Every test needs its own port and folder. `process.env.LAG=120` puts a slow line in between.
- `shops_part.js`: walks shops and houses and checks that every room and shelf can be reached: `node tools/game.cjs 500 320 - "window.PART=[0,8]" - "$(cat shops_part.js)" -`, parts 0 to 7.
- Software rendering is slow here: keep pictures small, one command to about a minute, at most two browsers at once.

## When done
Update the part of README.md that concerns your job (plain, short). Commit, push your branch, and send the lead chat a message: branch, what was built, which files, what was tested alone and with two players and how it came out, what is not done or not certain.
