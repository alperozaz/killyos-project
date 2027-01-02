// How a long list of choices is sorted for the eye: what he does most stays in the first list, everything else goes under a general word that opens its own list beside it.
// [the word, what belongs there]. The first that fits takes it; what fits none stays in the first list
const SORTS = [
  ['Make', /^make: /i],
  ['Fuel', /siphon|pour in fuel|the tank$|fill the jerrycan/i],
  ['Key and lock', /\bkey\b|^(un)?lock it|pattern of the lock/i],
  ['Push and tow', /^push it|winch|\brope\b|^tie the other end/i],
  ['Parts and repair', /^repair|^mend|wheel (off|on)|spark plugs|\boil\b|bulbs|engine bay|bonnet|^work on|bolted on|change parts|^(take|fit) (the|a) (battery|radiator|carburettor|chain|plugs|brakes)|flat tyre|^wash it/i],
  ['Bandages and medicine', /^bandage|^clean the|painkillers|antibiotics|disinfect/i],
  ['Eat and drink', /^(eat|drink) /i],
  ['Water', /empty bottle|dirty rags|water can|bucket/i],
  ['Engine, lights, window', /the engine$|^start the|^lights|wind the window/i],
  ['Another seat', /^(move to|get behind the wheel|stand up|climb|get in the back of)/i],
  ['Load and unload', /^(load|unload|roll|tie the|put the|put things)|^take the .* (off|down)$/i],
  ['Search and take', /^(take everything|take the |take it|look in|search|go through|look through|pick everything|smash the window|hang up)/i],
];
const ORDER = ['Another seat', 'Search and take', 'Eat and drink', 'Bandages and medicine', 'Load and unload', 'Animals', 'Engine, lights, window', 'Water', 'Fuel', 'Parts and repair', 'Key and lock', 'Push and tow', 'Make'];
export const LONG = 6; // shorter lists are shown as they are
export const sortOf = n => SORTS.find(([, r]) => r.test(n))?.[0] || '';
// L: the choices → rows of { i } for one of them, or { g: the word, kids: [i…] }. The first choice is what a plain F or click does, so it never goes under a word
export function rows(L) {
  if (L.length < LONG) return L.map((q, i) => ({ i })); const top = [], G = new Map(); L.forEach((q, i) => { const g = i ? q.g ?? sortOf(q.n) : ''; if (g) G.set(g, [...(G.get(g) || []), i]); else top.push({ i }); });
  const R = [...G].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0])); for (const [g, kids] of R) top.push(kids.length > 1 || L[kids[0]].more ? { g, kids } : { i: kids[0] }); return top;
}
