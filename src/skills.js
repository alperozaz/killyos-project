// What he gets better at by doing it. No points to spend: rowing makes a rower, and nothing else does.
// name, group, how much of it makes an expert (seconds of doing it, or for a blow, a shot or a throw how many), how it grows, what it brings, and the picture
const { min, max, floor } = Math;
export const SKILLS = {
  run: { n: 'Running', g: 'Body', full: 1100, by: 'Run', has: 'Runs faster and tires later', i: 'M14.5 4.5a1.8 1.8 0 1 0-.01 0zM8 9l4-2 3 3 3 .5M12 7l-2 6 4 2.5-1 5.5M10 13l-2 3-4 .5' },
  swim: { n: 'Swimming', g: 'Body', full: 900, by: 'Swim in deep water', has: 'Swims faster, tires later and keeps afloat longer', i: 'M16.5 7a1.8 1.8 0 1 0-.01 0zM5 14l5-5 4 4M10 9l3-3M2 18c2-1.5 3.5-1.5 5 0s3 1.5 5 0 3.5-1.5 5 0 3 1.5 5 0' },
  climb: { n: 'Climbing and jumping', g: 'Body', full: 150, by: 'Jump, vault walls, climb fences and windows', has: 'Quicker over walls, jumps higher, trips and scratches less', i: 'M13 4a1.8 1.8 0 1 0-.01 0zM4 21V13h7v8M8 13l3-5 4 2 4-2M11 8l2 5 4 1v4' },
  strong: { n: 'Strength', g: 'Body', full: 1500, by: 'Walk with a full bag or a heavy load, fell trees', has: 'Carries more, and heavy things slow him less', i: 'M2 10v4M5 7v10M19 7v10M22 10v4M5 12h14' },
  sneak: { n: 'Sneaking', g: 'Body', full: 900, by: 'Sneak', has: 'Sneaks faster, is heard and seen less', i: 'M4 15c2-1 3-3 3-6l4 1c0 3 1 4 4 5l5 1v3H4zM4 19h16' },
  fists: { n: 'Bare hands', g: 'Fighting', full: 160, by: 'Land punches, shoves and kicks', has: 'Hits harder and tires less', i: 'M6 11V8a1.5 1.5 0 0 1 3 0V7a1.5 1.5 0 0 1 3 0v0a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v6c0 4-2 6-6 6s-6-3-6-6z' },
  blunt: { n: 'Clubs and bars', g: 'Fighting', full: 160, by: 'Land blows with a bat, bar, baton or wrench', has: 'Hits harder and faster, and the weapon lasts longer', i: 'M4 20l9-9M12 12c-1-3 4-8 7-8 1 0 1 1 1 1 0 3-5 8-8 7z' },
  blade: { n: 'Axes, knives and spears', g: 'Fighting', full: 160, by: 'Land blows with an axe, a knife or a spear', has: 'Hits harder and faster, and the edge lasts longer', i: 'M5 21 15 7M12 6c3-3 6-3 8-2-1 3-1 6-3 8-1-2-3-4-5-6z' },
  shoot: { n: 'Shooting', g: 'Fighting', full: 140, by: 'Hit them with a gun', has: 'Steadier aim and faster reloading', i: 'M3 9h16v4h-6l-1 3H8l-1 4H4l1-7H3zM19 10h2' },
  bow: { n: 'Archery', g: 'Fighting', full: 130, by: 'Hit them with a bow, a crossbow or a slingshot', has: 'Draws faster, holds steadier, hits harder, and more arrows come out whole', i: 'M6 3c8 2 13 7 15 15M6 3 21 18M3 21 15 9M15 9h-4M15 9v4M3 21v-3M3 21h3' },
  toss: { n: 'Throwing', g: 'Fighting', full: 90, by: 'Throw bottles, cans, stones and spears', has: 'Throws further and closer to the mark', i: 'M16 8a3 3 0 1 0 0-.01zM3 20c1-6 4-10 9-12M3 20l5-1M3 20l-1-5' },
  drive: { n: 'Driving', g: 'Vehicles', full: 1300, by: 'Drive a car, van or truck', has: 'Turns tighter, brakes shorter, burns less fuel, breaks less in a crash', i: 'M4 16v-4l2-5h12l2 5v4zM4 12h16M7 16v2M17 16v2M7.5 14h.01M16.5 14h.01' },
  ride: { n: 'Motorcycling', g: 'Vehicles', full: 1300, by: 'Ride a motorcycle', has: 'Turns tighter, brakes shorter, copes with sand and burns less fuel', i: 'M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 16l4-6h5l3 6M10 10l3 6M15 10l-1-3h3' },
  cycle: { n: 'Cycling', g: 'Vehicles', full: 1100, by: 'Ride a bicycle, jump and do tricks on it', has: 'Rides faster, tires later, jumps higher and lands more of what he tries', i: 'M6 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM18 20a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM6 16.5 9.5 9h6L18 16.5M9.5 9l3 7.5H6M12.5 16.5 15.5 9M15 6h3' },
  skate: { n: 'Skateboarding', g: 'Vehicles', full: 900, by: 'Ride a skateboard, jump and do tricks on it', has: 'Pushes further, jumps higher, falls less and lands more of what he tries', i: 'M2 10c1 2 2 3 4 3h12c2 0 3-1 4-3M7 18.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4zM17 18.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4z' },
  row: { n: 'Rowing', g: 'Vehicles', full: 700, by: 'Row the boat', has: 'Longer strokes that tire him less', i: 'M3 14h18l-3 5H6zM7 14l8-10M15 4l2-1' },
  mech: { n: 'Mechanics', g: 'Hands', full: 520, by: 'Mend motorcycles and cars, hot-wire, siphon fuel', has: 'Works faster and slips less', i: 'M14 6a4 4 0 0 1 5-4l-3 3 1 2 2 1 3-3a4 4 0 0 1-5 5L8 19a2 2 0 0 1-3-3z' },
  build: { n: 'Carpentry', g: 'Hands', full: 600, by: 'Build, board up, take furniture apart', has: 'Works faster, and what he builds stands longer', i: 'M4 20 14 10M11 5l5-2 5 5-2 2-2-1-3 3-4-4 2-2z' },
  craft: { n: 'Making things', g: 'Hands', full: 420, by: 'Work at the bench, sew, tear cloth, mend gear', has: 'Works faster', i: 'M4 20 18 6M18 6a2 2 0 1 1 2-2zM5 12c-2 3 0 5 3 4' },
  cook: { n: 'Cooking', g: 'Hands', full: 220, by: 'Cook meals', has: 'Cooks faster, and the food does more good', i: 'M4 10h13v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 12h5M8 7V4M12 7V4' },
  aid: { n: 'First aid', g: 'Hands', full: 160, by: 'Bandage and clean wounds, bring friends round', has: 'Dresses wounds faster, and they heal cleaner', i: 'M5 5h14v14H5zM12 8v8M8 12h8' },
  pry: { n: 'Breaking in', g: 'Hands', full: 170, by: 'Force doors, shutters, boots and windows', has: 'Gets in faster and makes less noise', i: 'M5 21 17 9M17 9c2-1 3-3 2-5M17 9l3 2M8 11V7a4 4 0 0 1 8 0' },
  play: { n: 'Guitar', g: 'Hands', full: 1000, by: 'Play the guitar', has: 'Plays cleaner, more evenly and with a tune on top, and it lifts spirits more', i: 'M20 3l-7 7M18 2l4 4M12 9c-2-1-4 0-4 2-3 0-5 2-5 5s2 5 5 5 5-2 5-5c2 0 3-2 2-4zM8.5 15.5h.01' },
  grow: { n: 'Growing food', g: 'Hands', full: 130, by: 'Plant, water and dig up', has: 'Works faster and digs up more', i: 'M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 10c0-4 3-6 7-6 0 4-3 6-7 6z' },
};
export const GRADES = ['Beginner', 'Learning', 'Capable', 'Skilled', 'Expert'], AT = [0, .14, .34, .60, .88];
// early progress shows, and the last stretch is long
export const level = (k, x) => min(1, (max(0, x || 0) / SKILLS[k].full) ** .62), need = (k, l) => SKILLS[k].full * l ** (1 / .62);
export const grade = l => { let i = 0; while (i < 4 && l >= AT[i + 1]) i++; return i; };
// from the one number there used to be. It came from repairs, building and the bench
export function learnt(s) { if (s.skills) return s.skills; const o = s.skills = {}, q = +s.skill || 0; delete s.skill; if (q > 0) for (const [k, m] of [['mech', .032], ['build', .014], ['craft', .016]]) o[k] = +need(k, min(.8, q * m)).toFixed(1); return o; }
// which one a weapon belongs to
export const armOf = (k, W) => W?.bow ? 'bow' : W?.gun ? 'shoot' : k === 'fists' ? 'fists' : W?.cut || W?.chop || W?.point ? 'blade' : 'blunt';
export function skillsPage(sim) {
  const S = learnt(sim.s), G = {}; for (const k in SKILLS) (G[SKILLS[k].g] ??= []).push(k); const now = k => level(k, S[k]);
  const best = Object.keys(SKILLS).filter(k => grade(now(k))).sort((a, b) => now(b) - now(a)).slice(0, 3).map(k => SKILLS[k].n.toLowerCase());
  return `<div class="body skills"><p>${best.length ? `Best at ${best.length > 1 ? best.slice(0, -1).join(', ') + ' and ' + best.at(-1) : best[0]}.` : 'Nothing he has done long enough to be good at yet.'} He gets better at whatever he does, and only at that. Dying does not take it away.</p>${Object.entries(G).map(([g, L]) => `<h3>${g}</h3>${L.map(k => { const q = SKILLS[k], l = now(k), i = grade(l), a = AT[i], b = AT[i + 1] ?? 1; return `<div class="skill${l > 0 ? '' : ' none'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${q.i}"/></svg><b>${q.n}</b><span>${GRADES[i]}</span><i aria-hidden="true">${[0, 1, 2, 3].map(n => `<em style="--w:${n < i ? 100 : n > i ? 0 : floor(min(1, (l - a) / (b - a)) * 100)}%"></em>`).join('')}</i><small>${i > 0 ? q.has : q.by}.</small></div>`; }).join('')}`).join('')}</div>`;
}
