# Playing together

Up to 19 people in one Kilyos. One small program, `server/server.mjs`, hands out the game, keeps the shared world and passes on what each player does. It needs Node 18 or newer and nothing else.

The claude.ai page cannot connect to a server, so it stays the way to play alone.

## The rules

- Friends cannot hurt each other, except by accident with a vehicle or a shot. The fire of a petrol bomb burns whoever stands in it, too. A thrown bottle or stone does nothing to a friend.
- Whoever dies chooses a bed: their own, if they have made one theirs ("Set as base bed" on a right click), or the nearest hospital. They get up by themselves after one minute in their own bed and after two in a hospital, or as soon as a friend comes to the bed. Friends, then "Show me the way to the bed", sets the arrow. What they have learnt stays with them.
- Their body gets up a minute after they died and walks about with everything they had on it. Anybody may put it down and search it. It never disappears with things still on it.
- With `"wake": "now"` in `config.json` nobody has to wait in bed.
- N writes a note for the developer. The server keeps them all, with the place each was written at, in `notes.txt` in the data folder. "Copy all notes" in the same box copies them, to be pasted into the chat with Claude.
- The world starts from the owner's save, garage included. Everybody else starts on the beach.
- Only people the owner lets in can use the garage: Friends, then "Let into the garage".
- The dead hear everyone.
- Time runs faster when somebody rests, and at full sleeping speed only when everybody here is asleep. No screen stops the world.

## Free, from your own computer

1. Unzip `killyos-project.zip` somewhere. Start it from the unzipped folder, not from inside the zip.
2. Double-click **Start Game.bat** on Windows, or **Start Game.command** on a Mac.
3. The game opens in your browser with your own password filled in. Choose a name and join.
4. An icon named **Killyo's Project** appears on your desktop. From then on it is all you need: it starts the server, makes the link and opens the game. Keep the unzipped folder where it is, because the icon starts the game in it. If you have moved the folder, start the game from inside it once and the icon follows. Press I in the window to get back an icon you have thrown away.
5. The window shows a link for your friends. Press C there to copy an invitation, and send it. The password is in the link, so give it only to people you want in.

Leave the window open while you play. Q saves and stops. The world is only there while your computer is on, awake and running it.

The first start fetches what is missing, once: Node from nodejs.org (about 90 MB on Windows, 55 MB on a Mac), and `cloudflared`, Cloudflare's free tunnel program, from its page on GitHub (20 to 55 MB). Both are checked against fixed fingerprints before they are used, and nothing is installed on the computer. The link comes from Cloudflare's free quick tunnels, under their terms of use. They are meant for trying things out, so Cloudflare does not promise that they stay up.

### What the computer may ask

- **Windows, "Windows protected your PC":** choose More info, then Run anyway. It says this about any file like this that came from the internet.
- **Windows Firewall:** allow private networks if somebody on the same Wi-Fi will join by your computer's address. Friends who use the link do not need it, so Cancel is fine too.
- **Mac, "cannot be opened":** open System Settings, Privacy & Security, and choose Open Anyway.
- **Linux:** run `bash "Start Game.command"` in the folder.

### Next time

The link is a new one after every start, so send it again. Everyone types the same name and the same word of their own, and is the same survivor. If a new link does not open at once, wait a minute and try again.

The world is kept in the folder `Killyos Project World` in your home folder (`Dead Idle World` if you played before the game had its new name), not in the game's folder. A newer copy of the game finds it by itself. A world from an earlier `server/data` is copied there on the first start.

### Updating

The game keeps itself up to date. Each start looks for a newer version on GitHub first, which takes a second or so, puts it in and says what is new. The window shows the date and time of the version you have. When one comes out while you are playing, the window tells you, and it goes in at the next start. Friends never update anything, because they get the game from your computer.

Without internet you play the version you have. A download that breaks off or arrives damaged changes nothing. Your world is not in the game's folder, so no update touches it, and before each one a copy of it is put in `backup`, next to the daily ones. `Start Game.bat --no-update` (or `.command`) starts without looking.

### By hand

`node server/server.mjs` starts only the server, without a link, and keeps its world in `server/data`. It prints the address and two passwords, one for friends and one for you.

## A server that is always there

You need a rented machine with Ubuntu 24.04 or Debian 12, one processor core and 1 GB of memory, a few dollars a month. Ports 80 and 443 have to be open. A machine in Istanbul or central Europe answers quickest from Istanbul.

1. Copy the game to it, with the machine's number in place of `1.2.3.4`:

   ```bash
   scp killyos-project.zip root@1.2.3.4:
   ```

2. Sign in to it:

   ```bash
   ssh root@1.2.3.4
   ```

3. Set it up:

   ```bash
   apt-get update && apt-get install -y unzip && unzip -o killyos-project.zip && bash killyos-project/server/setup.sh
   ```

It prints the link and both passwords. The link is made from the machine's number through sslip.io, a free name service. With a name of your own that points at the machine, add it at the end: `bash killyos-project/server/setup.sh play.example.com`.

To update, copy the new zip over and run step 3 again. The world and the passwords are kept.

## Bringing the garage

1. On the claude.ai page: Options, then "Copy this save".
2. Open your server's link and join with your own password. The first time, it asks for the save.
3. Paste it and choose "Begin with my garage".

Friends can join after that. The save on the claude.ai page stays as it was, and the two go their own ways from there.

## Looking after it

| What | Where |
| --- | --- |
| Passwords, name of the world, number of places | `config.json` in the data folder. Restart after changing it |
| The world | `world.json` there, saved about once a minute and when the last player leaves |
| Copies | `backup/` there, one a day for the last seven days |

The data folder is `Killyos Project World` in your home folder with the one-click start, `/var/lib/dead-idle` on a rented machine set up as above, and `server/data` otherwise. Restart and read the log with:

```bash
systemctl restart dead-idle
```

```bash
journalctl -u dead-idle -n 50
```

To go back a day, stop the server, copy a file from `backup/` over `world.json`, and start it again.

Everyone chooses a word of their own when they first join. Their browser is remembered, and on another browser or under a new link the name and that word bring back the same survivor. The word is kept only in a form that cannot be read back. After six wrong words a name is closed for five minutes to browsers it does not know. If somebody forgets their word, the owner frees the name under Friends, and the next person to use it chooses a new word. The owner needs only the owner's password. "Send away" there shuts somebody out until the owner chooses "Let back in".

## How it works

- Streets, houses, rooms and what is in a cupboard come out the same on every machine, so only changes are sent.
- Each player's game runs their own survivor, so the controls answer at once. Places and movements go out ten times a second to those near.
- **The dead are run by the game of whoever is nearest, not by the server.** The plan had the server doing it. This way the same tested code runs them alone and together, and the server stays small. The price: a friend with a changed game could cheat, so the password is for people you trust.
- Counts of things (tins, fuel, planks) travel as "four fewer", and the server has the last word. When two people grab the same tins, the slower one is told so and gives back what was not there.
- When the line drops, the game joins again by itself.

Measured with 18 robots and one real page, everyone in the same streets with 126 of the dead: the server used 2% of one core and 65 MB, and each player received about 50 kB a second.

`server/play.mjs` is what the one-click files run: it brings the game up to date (`server/update.mjs`), then starts `server/host.mjs`, which is the server, the tunnel and the window. `src/net.js` is the player's side, `src/share.js` the rules both sides use for changes, `src/others.js` draws friends, `server/ws.mjs` is the connection.
