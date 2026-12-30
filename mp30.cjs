// the console with a friend: only the owner has it; things, vehicles, the dead, the clock and the weather are the same for both
const { ok, put, game, S } = require('./mph.cjs');
game(+process.env.PORT || 8200, 'mpd30', async ({ a, b, both }) => {
  for (const p of [a, b]) await p.x(() => { D.opts.dead = 1; });
  const own = await a.x(() => D.net.owner), o = own ? a : b, g = own ? b : a; await put(o, 1, 22, 0); await put(g, 4, 20, 0); await both(2);
  ok('the friend has none', await g.x(() => { D.app.con.open(); D.app.con.run('give beans 5'); return !D.app.con.on && D.app.con.log.at(-1)[1] === 'no' && !D.sim.s.bag.beans; }));
  const run = t => o.x(async t => { const v = D.app.con.run(t); if (v?.then) await v; return D.app.con.log.at(-1); }, t);
  await run('clear'); await run('car pickup blue'); await run('give bmx'); await run('zombie 4'); await both(3);
  const see = p => p.x(() => ({ car: D.drive.list.filter(c => c.k === 'pickup' && c.id[0] === 'n').map(c => [c.id, c.x.toFixed(1), c.z.toFixed(1), c.auto.key, D.sim.s.loot['c' + c.id]?.[2]].join()).join(), bmx: D.sim.s.things.filter(t => t.c === 'bmx').map(t => [t.x.toFixed(1), t.z.toFixed(1)].join()).join(), dead: D.horde.list.filter(q => q.st !== 'dead').length })); let u = await see(o), v = await see(g); ok('same car', u.car && u.car === v.car, [u, v]); ok('same bicycle', u.bmx && u.bmx === v.bmx, [u.bmx, v.bmx]); ok('the dead for both', u.dead >= 4 && v.dead >= 4, [u.dead, v.dead]);
  await run('clear'); await both(1.5); v = await see(g); ok('gone for both', v.dead === 0, v.dead); await o.x(() => { D.app.con.run('dead'); D.app.con.run('clear'); });
  const clk = p => p.x(() => [D.sim.s.day, D.sim.s.min, D.weather.now.snow || 0, D.weather.now.rain, D.sim.s.air_?.k || '']); await run('time 21:30'); await run('weather snow'); await both(3); u = await clk(o); v = await clk(g); ok('same hour', Math.abs(u[1] - v[1]) < 2 && Math.abs(v[1] - 1290) < 6, [u, v]); ok('same snow', v[2] === 1 && u[2] === 1, [u, v]);
  await run('season winter'); await both(2); v = await clk(g); ok('winter for both', v[0] >= 24, v); await run('weather auto'); await both(2); v = await clk(g); ok('weather let go for both', v[4] === '', v);
  await run('tp 300 -80'); await both(2); const nm = await g.x(() => D.net.name); await run('bring @' + nm); await both(3); let P = await g.x(() => [D.me.p.x, D.me.p.z, D.me.mode]); ok('the friend was fetched', Math.hypot(P[0] - 300, P[1] + 80) < 8, P);
  await run('tp garage'); await both(1); await run('tp @' + nm); await both(1.5); P = await o.x(() => [D.me.p.x, D.me.p.z]); ok('to the friend', Math.hypot(P[0] - 300, P[1] + 80) < 12, P);
  await g.x(() => D.net.send({ k: 'time', day: 99, min: 5 })); await both(1.5); v = await clk(g); ok('the friend cannot set the clock', v[0] < 90, v); ok('no errors', !a.errs.length && !b.errs.length, [a.errs, b.errs]);
}, { view: { W: 640, H: 400 } });
