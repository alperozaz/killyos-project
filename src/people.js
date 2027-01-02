// Who the bandits are: names, faces, characters, what each of them is good at and what they carry.
// All of it is worked out from the name of the band and a running number, so every player's game meets the same people and nothing has to be sent.
import { PRESETS, SKIN, HAIRC, tidy } from './look.js';
import { GANGS } from './camps.js';
const { min, round } = Math;
export const seed = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6d2b79f5 | 0; let k = Math.imul(h ^ h >>> 15, 1 | h); k = k + Math.imul(k ^ k >>> 7, 61 | k) ^ k; return ((k ^ k >>> 14) >>> 0) / 4294967296; }; };

const HE = 'Kemal Orhan Serkan Tolga Burak Volkan Cengiz Yavuz Sinan Hakan Levent Erdal Tarık Bülent Rıza Cemal Şahin Kadir Ufuk Okan Metin Tuncay Selim Fikret Ilyas Haydar Nuri Remzi'.split(' ');
const SHE = 'Sevda Nalan Aylin Derya Filiz Gonca Yeliz Pınar Sibel Tülay Hande Şule Nermin Elif Songül Zerrin Demet Berna'.split(' ');
const NICK = 'Crow Rust Bones Diesel Limp Flint Moth Brick Whistle Tar Needle Smoke Badger Nails Bishop Sparrow Gravel Hook'.split(' ');

// nerve: how much they can take before they think of themselves. mood: how they look at a stranger to begin with. near: how close they like to fight.
// hush: how far things must have gone before they fire a gun away from home, where every shot fetches the dead. many: how many of the dead it takes before those matter more than anybody else
// yield: how likely they are to put their hands up when there is no way out. hold: seconds they give somebody to back off
export const TRAITS = {
  coward: { n: 'Nervous', nerve: .34, mood: .02, near: 1.25, yield: .9, hold: 9, hush: .34, many: 2, says: ['He keeps looking for the way out.', 'She keeps looking for the way out.'] },
  hothead: { n: 'Hot-headed', nerve: 1.15, mood: -.34, near: .45, yield: .04, hold: 3.5, hush: .14, many: 6, says: ['He is spoiling for a fight.', 'She is spoiling for a fight.'] },
  cautious: { n: 'Careful', nerve: .58, mood: -.12, near: 1.15, yield: .45, hold: 7, hush: .8, many: 3, says: ['He watches your hands.', 'She watches your hands.'] },
  loyal: { n: 'Steady', nerve: .88, mood: -.08, near: .85, yield: .15, hold: 6, hush: .55, many: 4, says: ['He stands by the others.', 'She stands by the others.'] },
  greedy: { n: 'Greedy', nerve: .52, mood: -.22, near: .8, yield: .6, hold: 5, hush: .5, many: 3, says: ['He is looking at your bag.', 'She is looking at your bag.'] },
};
const SORT = [['loyal', 3], ['cautious', 3], ['hothead', 2.4], ['greedy', 2.6], ['coward', 2]];

const SHARP = ['hknife', 'chef', 'knife', 'machete', 'bayonet'], BLUNT = ['hbat', 'bat', 'pipe', 'crowbar', 'abat', 'hammer', 'wrench', 'hatchet', 'shovel', 'axe', 'spear'];
// firearms from what a village has to what soldiers left behind
const GUNS = [['pistol', 'p765', 'shotgun', 'lr22', 'pipegun', 'bow', 'xbow', 'rev38'], ['pistol', 'rev38', 'shotgun', 'rifle', 'pump', 'xbow', 'bow', 'sawn'], ['pistol', 'p45', 'pump', 'rifle', 'mauser', 'shotgun', 'mp5', 'xbow'], ['g3', 'mp5', 'rifle', 'pump', 'ak47', 'p45', 'autosg', 'pistol']];
const BEST = ['ak47', 'g3', 'rifle', 'autosg', 'mp5'];
const SHARE = [.42, .5, .58, .7];
const KINDS = ['outlaw', 'road', 'punk', 'drifter', 'greaser', 'wrench', 'scout', 'mechanic', 'noir', 'rider'], HAIR = { m: ['crop', 'messy', 'buzz', 'slick', 'long', 'mohawk', 'tied', 'curtains', 'quiff'], f: ['shave', 'braid', 'pony', 'bob', 'locs', 'pixie', 'waves', 'bun'] };
const TOPS = ['cut', 'biker', 'bomber', 'flannel', 'parka', 'coat', 'fleece'], CLOTHS = ['Black', 'Charcoal', 'Umber', 'Olive', 'Tan', 'Slate', 'Stone', 'Rust', 'Indigo'];

export function roster(b, n = 0) {
  const R = seed(`${b.id}.${n}`), of = l => l[R() * l.length | 0], G = GANGS[b.g], many = b.m[0] + (R() * (b.m[1] - b.m[0] + 1) | 0), used = new Set(), L = [];
  for (let i = 0; i < many; i++) {
    let r = R() * SORT.reduce((s, p) => s + p[1], 0), trait = 'loyal'; for (const [k, w] of SORT) if ((r -= w) <= 0) { trait = k; break; } if (!i && trait === 'coward') trait = 'cautious';
    const base = PRESETS[of(KINDS)][1], f = base.body === 'f'; let name; do name = of(f ? SHE : HE); while (used.has(name) && used.size < 16); used.add(name); if (R() < .3) name = `${of(NICK)} ${name}`;
    const look = tidy({ ...base, build: of(['lean', 'solid', 'heavy', 'solid']), skin: of(Object.keys(SKIN).slice(1, 6)), hair: R() < .6 ? of(HAIR[f ? 'f' : 'm']) : base.hair, hairCol: of(Object.keys(HAIRC).slice(0, 7)), beard: f ? 'none' : of(['stubble', 'full', 'moustache', 'goatee', 'none', 'handlebar', 'full']), hat: R() < .45 ? of(['none', 'beanie', 'cap', 'wrap', 'capback', 'brim']) : 'none', mark: R() < .3 ? of(['scar', 'bruise', 'tattoo']) : 'none', top: R() < .7 ? of(TOPS) : base.top, topCol: of(CLOTHS), legsCol: of(CLOTHS), shoesCol: of(['Black', 'Umber', 'Tan']), patch: 'skull',
      // what they all wear: something in the colour of the band
      mask: R() < .55 ? 'bandit' : base.mask === 'respirator' ? 'none' : base.mask, maskCol: G.hue, hatCol: G.hue, glovesCol: G.hue, vest: R() < .06 + G.tier * .07 ? of(['hunter', 'police', 'plate']) : 'none', gown: 'none' });
    const s = v => round((v + R() * .6) * 100) / 100, skill = { aim: s(.15 + G.tier * .06), brawl: s(.2 + G.tier * .04), run: s(.2), eye: s(.2), tough: s(.15 + G.tier * .05) }; if (!i) for (const k in skill) skill[k] = min(1, skill[k] + .22);
    const gun = R() < SHARE[G.tier] + (i ? 0 : .5) ? of(GUNS[G.tier]) : null, blade = of(gun || R() < .4 ? SHARP : BLUNT);
    L.push({ i, name, f, trait, look, skill, gun, blade, hp: round(72 + skill.tough * 46), loot: R() * 1e9 | 0 });
  }
  // an outpost: picked people, each with a good gun, armour and a helmet
  if (b.o) { const K = seed(`${b.id}.kit.${n}`), pick = l => l[K() * l.length | 0]; L.forEach((m, i) => { m.gun = BEST[i % BEST.length]; m.blade = pick(['bayonet', 'machete', 'hatchet', 'knife']); m.look = tidy({ ...m.look, vest: i ? pick(['plate', 'plate', 'gend']) : 'plate', hat: i ? 'helm' : pick(['beret', 'helm']), hatCol: 'Olive' }); for (const k in m.skill) m.skill[k] = min(1, round((m.skill[k] + .16) * 100) / 100); if (m.trait === 'coward') m.trait = 'loyal'; m.hp = round(72 + m.skill.tough * 46); }); }
  // whoever has something to shoot with stands guard, and the one who gives the orders stays the first
  const [boss, ...rest] = L; rest.sort((p, q) => !!q.gun - !!p.gun); return [boss, ...rest].map((m, i) => ({ ...m, i }));
}
const CALM = { beans: .4, wbot: .35, crisps: .2, choc: .2, bandage: .3, beer: .22, asp: .15, rag: .3, scrap: .2, wire: .15, tape: .15, biscuit: .15, coffee: .12, rounds: .12, nails: .15, opener: .12, mag: .1 };
// what is in the pockets of one of them. ammo: what their own gun takes
export function pockets(m, ammo, armed) { const R = seed('p' + m.loot), o = {}; for (const k in CALM) if (R() < CALM[k]) o[k] = k === 'nails' ? 4 + (R() * 12 | 0) : k === 'rounds' ? 2 + (R() * 6 | 0) : 1; if (ammo) o[ammo] = (o[ammo] || 0) + 2 + (R() * 7 | 0); for (const k of armed) if (k) o[k] = 1; return o; }

// ---------- what they say ----------
export const LINES = {
  halt: { coward: ['Stay back! Please.', 'Don\'t come any closer!'], hothead: ['Wrong place, friend.', 'Get lost. Now.'], cautious: ['Stop right there.', 'That\'s close enough. Hands where I see them.'], loyal: ['This ground is ours. Turn around.', 'Stop there. Not one step more.'], greedy: ['Nice bag. Leave it, or leave.', 'Walking past here costs something.'] },
  last: ['Last warning!', 'I said go!', 'Turn around, now!', 'You\'re not listening.'], good: ['Off you go.', 'That\'s it. Keep walking.', 'Smart.'],
  hey: ['You again. All right.', 'Come through.', 'Quiet today.', 'Watch the road, there are dead about.', 'Good to see you.'],
  fight: ['There! Get them!', 'Over here!', 'You asked for it!', 'Open fire!', 'Don\'t let them get away!'], rival: ['It\'s the others! Shoot!', 'They\'re on our street!'], dead: ['The dead! Keep it quiet!', 'One coming in!', 'Behind you!'],
  found: ['They cut his throat! Somebody is in here!', 'Dead! Everybody up, look around!', 'Who did this? Find them!'], help: ['Get off me!', 'Behind me! Help!', 'They\'re here!'], lost: ['Where did they go?', 'They were right here.', 'Look behind the cars.'], back: ['Gone. Back to it.', 'Nothing there.', 'Must have been the wind.'], heard: ['What was that?', 'Did you hear that?', 'Somebody is out there.'],
  run: ['I\'m not dying for this!', 'Fall back!', 'Run!', 'Leave it, go!'], yield: ['All right, all right! I\'m done!', 'Don\'t shoot! Here, look!', 'Please. I give up.'], down: ['They got one of us!', 'No!', 'You\'ll pay for that!'], thief: ['Hands off our things!', 'Thief!'], free: ['I won\'t forget it.', 'You won\'t see me again.'], food: ['That\'s... thank you.', 'Haven\'t eaten since yesterday. Thanks.'], load: ['Reloading!', 'Cover me!'], raid: ['Come out! You know what this is about.', 'We know you\'re in there!', 'This is for our people!'], take: ['Take what you can carry.', 'Look at all this.'], away: ['Got it. Let\'s go!', 'That\'s enough. Move!'], enough: ['Not worth it. We\'re leaving.', 'Another time. Go!'],
  hush: ['No shooting! You want all of them here?', 'Blades. Keep it quiet.', 'Quiet! One shot and the whole street comes.'], loud: ['To hell with quiet. Shoot!', 'Enough! Guns!', 'They will hear it anyway. Fire!'], home: ['They\'re in the camp! Everybody up!', 'Alarm! To the gate!', 'Get up! Get up!'],
  swarm: ['Forget that one! The dead first!', 'Too many of them! Backs together!', 'The dead! Leave the other one!'], flood: ['There\'s no end to them! Run!', 'Too many! Out of here!'], thanks: ['You didn\'t have to do that. Go on, get out of here.', 'All right. We\'re even.', 'Good arm. Walk away and so will we.'],
  move: ['Half the coast heard that. Move!', 'Pack up, they\'ll be here soon.', 'Too loud. Let\'s go.'], ahead: ['Dead ahead. Quiet now.', 'Slowly. They haven\'t seen us.'], seek: ['Check the corners.', 'Spread out. Can\'t be far.', 'Come out, we know you\'re here.'],
  chat: ['Nights are getting colder.', 'We had a boat. Somebody took it.', 'Heard engines on the ridge last night.', 'My brother is in the city. Was.', 'Beans again.', 'The clinic still had bandages last week.', 'Don\'t go near the barracks alone.', 'They hear glass from two streets away.', 'I used to drive the 151 bus.', 'If it rains, they don\'t hear as well.'],
};
