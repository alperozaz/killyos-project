# Killyo's Project

Zombie survival game: a survivor you dress yourself wakes on the beach at Kilyos with nothing but the clothes he has on. Real streets, houses and shops to search and shelter in, cars and motorcycles to refuel, repair and drive, and a garage to live in and build on. Rotatable isometric camera with a first-person view on a key, chunky PSX-style character, runs in a browser with no build step.

    npm run dev      # serve on http://localhost:8123, to play alone
    npm run server   # the shared world, for up to 19 people

To play with friends from your own computer for free, double-click `Start Game.bat` (Windows) or `Start Game.command` (Mac). The first start also puts an icon on the desktop that does the same from then on. `READ ME FIRST.txt` is the short guide for whoever gets the zip.

| File | What it holds |
| --- | --- |
| `src/look.js` | Every character option, colour table and preset look |
| `src/figure.js` | Low-poly toolkit: ring meshes, pixel painter, texture atlas |
| `src/head.js`, `src/wardrobe.js` | Faces, hair, hats, helmets; jackets, trousers, boots, gear |
| `src/hero.js` | Assembles a look into a skinned mesh, swaps in the riding kit, moves cloth |
| `src/skeleton.js`, `src/rig.js`, `src/anims.js` | Rest pose, IK rig, locomotion, every animation |
| `src/garage.js` | Every motorcycle option, colour table and ready-made build |
| `src/bikekit.js` | Bike materials, liveries, decals and the shaping tools (fenders, fairings, seats, pads) |
| `src/bikeparts.js` | Parts and variants the motorcycles can wear |
| `src/sport.js`, `src/quad.js` | What only the road bike and the quad have: frame, engine, bodywork, and the quad's four wheels and racks |
| `src/labour.js` | Building work: the movement, the tool and the sound that belong to each kind of job |
| `src/rides.js` | How each kind rides: pull, top speed, how much soft ground holds it back, turning, braking, noise |
| `src/twin.js`, `src/single.js` | Frame, engine, electrics and exhausts of the V-twin and of the Alp X |
| `src/bike.js` | Puts a bike together, swaps parts live, steering, rider contact points |
| `src/world.js`, `src/props.js` | Garage, yard, held tools |
| `src/city.js` | Loads the map, builds it square by square round the player, heights, collisions, which street this is |
| `src/paint.js`, `src/street.js` | Ground, asphalt, kerbs and sea; trees, lamps, parked cars, roadblocks, grass |
| `src/coachwork.js` | The cars themselves: bodies, glass, seats, and every door, lid and tailgate as a part that swings |
| `src/things.js` | Everything that furnishes a named place: grandstands, start gate, parasols, jumps, cannons, tents, kiosks |
| `src/ahead.js` | Finds the road in front of the bike; whatever hides it from the camera fades |
| `src/veil.js` | Works out which building hides him from the camera, or the road ahead of him, so that the whole of it fades to clear glass; the shapes of people hidden behind anything else |
| `src/groups.js` | How a long right-click list is sorted into general words with side lists |
| `src/hail.js` | Y: horns, the bicycle bell and shouting, how far they carry and what they bring |
| `src/blocks.js`, `src/facade.js` | Building outlines to walls, roofs and shopfronts; the wall and shelf textures |
| `src/shops.js`, `src/goods.js` | Shop interiors, windows and shutters; which aisle belongs to which trade, and the shape of every product. What stands on a shelf is what a search finds |
| `src/home.js` | Dwellings: which house has a front door that opens, its rooms and furniture, where the door stands |
| `src/plots.js`, `src/furnish.js` | The rooms of every building and what stands in them: homes, flats, shops and public buildings, each laid out for its use |
| `src/floors.js`, `src/fitout.js`, `src/plans.js` | The older rooms, kept for places people had already used, and the list of those places. The outline of a building and its stairs come from `floors.js` for both |
| `src/decor.js`, `src/papers.js` | Wall colours, wallpaper, tiles and floors room by room, what hangs on walls and lies about, the newer furniture; the painted sheets for all that |
| `src/meals.js` | The dishes, what goes into them, the utensils and where they lie, and how a meal cools and spoils |
| `src/kitchen.js` | Cooking: what he has to do it with, what stands in for it, the kitchen screen, making fire |
| `src/camps.js` | The gangs, where their camps lie and how they are laid out |
| `src/people.js` | Who the bandits are: names, faces, tempers, skills, what they carry and say |
| `src/bandits.js` | What the bandits do: guard, talk, warn, fight, flee, give up, and raid |
| `src/rooms.js` | Using what stands in any building: beds, seats, stoves, baths, books, radios, front doors that shut and take boards, which one is his shelter |
| `src/bath.js` | Washing under a shower, in a tub or at a basin: the movements, clothes off and on again, or soaked; the water |
| `src/garb.js`, `src/dress.js` | Every wearable piece as a thing that can be found: warmth, rain, wind, weight; putting on, taking off, hood and cap, the Clothes page |
| `src/season.js` | How long an hour lasts, which season it is, sunrise and sunset, and what the season does to leaves, grass and snow |
| `src/tracks.js` | Footprints and tyre tracks: which ground takes them, how they look, how long they stay |
| `src/weather.js`, `src/skies.js` | Fronts, temperature, rain, snow, fog and wind for any hour; rain in the air and on the ground, puddles; how far one sees and hears in it; what the weather asks of his clothes. The kinds of weather the console can hold |
| `src/air.js` | Fog, drifting mist, and the beams of lamps, headlights, fires and lit windows |
| `src/drips.js`, `src/sway.js` | Water dripping from eaves and trees, lightning in the sky; the wind in trees, bushes and grass |
| `src/ears.js` | Where a sound comes from, what walls and distance keep back of it, the echo of the room he is in, and how quiet the weather goes when danger is near |
| `src/life.js`, `src/critters.js`, `src/dogs.js`, `src/mites.js` | Street cats and dogs and how they come to trust him, gulls, crows and pigeons, the voices of the hours, thunder; the shapes of the animals; moths, fireflies and butterflies |
| `src/fetch.js` | Fetch: who goes after a thrown ball or stick, how it is brought back, what floats |
| `src/pets.js` | The animals that are his: following, riding along, in his arms, the pet bed, a dog's warnings, friends' animals |
| `src/sight.js` | What can be seen from where he stands: walls, windows, doorways and boards as lines, for the dead, for shots, and as the dark drawn behind walls |
| `src/map.js`, `src/icons.js`, `src/way.js` | Map screen, signs, search, pins, street plate; the picture signs themselves; how the dead find a way round buildings |
| `src/build.js`, `src/pieces.js` | What can be built and what it costs; the parts each piece is put together from |
| `src/household.js` | What the people and animals of a base do with the furniture, and how they make room |
| `src/footing.js`, `src/relief.js` | The land cut along the walls of a house that stands in a slope; what older worlds have built and put down moved to the heights of the floors now |
| `src/field.js`, `src/estate.js` | Pieces built away from the garage: the plan they snap to, walls and floors in the way, a path through them; the Build screen, power, water, what holds what |
| `src/base.js`, `src/raise.js` | Standing structures and their damage; build mode, placing, and the job queue |
| `src/corpse.js`, `src/deadmoves.js` | The ten kinds of zombie; how they walk, lunge, bash, fall, crawl and climb |
| `src/horde.js`, `src/nav.js` | Hearing, sight, states, and who a noise fetches; path fields that weigh walls by strength |
| `src/eyes.js` | First-person view: where the eyes are, mouse look, sky, haze |
| `src/guns.js`, `src/aim.js` | Pistol, shotgun, hunting rifle and army rifle: aim, spread, loading, jams; what the crosshair is really on |
| `src/settings.js` | Options: every setting in one list, what it changes, and keys that lie elsewhere |
| `src/strum.js`, `src/tunes.js` | The guitar: taken along, played anywhere, hung back; the four pieces, how well he plays them, and the strings |
| `src/moves.js`, `src/stealth.js` | Every blow, kick and punch and which follows which, side-steps; kills from behind and the boot on a head |
| `src/gore.js` | What the dead can lose: arms, legs and heads, by blade, heavy shot, blast or boot, and the pieces that fly |
| `src/matter.js` | What things are made of, and how that sounds when they touch |
| `src/bail.js` | Getting out of something that moves: a step, a run, a roll or a fall, and where the vehicle goes without him |
| `src/arms.js` | The four weapon places (two shoulders, two sides): how they hang on whatever he wears, drawing and putting away, the garage wall rack, the quick slots and the Weapons page |
| `src/carry.js` | Things carried by hand: jerrycans, water cans, crates, tyres and weapons left on the ground. Lifting, pouring, tying onto a motorcycle, being knocked over |
| `src/drive.js` | Driving: what is wrong with a car and what puts it right, keys and hot-wiring, how each kind goes, crashes, the dead at the windows |
| `src/chassis.js` | What carries a vehicle: a spring at every wheel, the grip of every kind of ground dry and wet, what it is loaded with, sliding, hard landings, and the dust, mud and smoke off the tyres |
| `src/stuck.js`, `src/ramps.js` | Wheels that dig in, pushing and the tow rope; the heaps, broken roads and tipped trailers that vehicles jump off |
| `src/dirt.js` | Mud and dust on vehicles and people, washing, the windscreen and its wipers |
| `src/cycles.js` | Bicycles and skateboards: their shapes, colours and figures, and where hands, feet and seat go |
| `src/roll.js` | Riding them: pedalling, pushing, jumping, tricks, falling, where they are found |
| `src/wild.js` | The motorcycles and jerrycans left about the map, and the landing places on the beach |
| `src/cars.js` | Searching a parked car: which door, lock, glass or crowbar, what lies on the seats and in the boot, loading jerrycans, crates and tyres, the fuel in its tank |
| `src/loot.js`, `src/wares.js` | The loot window and the bag: containers, dragging, weight, heaps on the ground; the shape and icon of every item |
| `src/reach.js` | What the cursor is on: the lit edge, the name tag, and walking over to use it |
| `src/choose.js` | The list a right click, or holding F, opens: everything that can be done with that thing, what it costs, and why not |
| `src/crude.js`, `src/crudeparts.js`, `src/crudemoves.js` | Weapons he makes himself: the tables and recipes, their shapes, and how he moves with them |
| `src/bows.js` | Drawing and aiming, everything that flies and can be seen flying, stuck arrows, thrown spears, what burns |
| `src/bench.js` | The workbench page: what he knows how to make, what is missing, and the work |
| `src/uses.js` | What each thing in the bag is good for beyond its first use: tearing, sewing, filling, washing, mending; taking furniture to pieces |
| `src/joinery.js` | Furniture taken apart with a screwdriver, what he learns by it, building it again anywhere; the bedroll |
| `src/cabin.js` | What he does without getting out: bag, food, bandages and sleep from the seat or the saddle, the windows, leaning out with a gun |
| `src/panes.js` | The side windows of a vehicle one by one: which one somebody stands at, when it breaks, and who can reach him through it |
| `src/keys.js` | Keys of cars and motorcycles as things in the bag, copies cut at the workbench, hot-wiring, whose vehicles the map shows |
| `src/bonnet.js` | The bonnet sheet: every part in its slot, a line to its place in the picture, dragged out and in |
| `src/haul.js` | Motorcycles rolled onto trucks, pickups and into vans, and taken along |
| `src/spares.js` | Batteries, wheels, radiators, plugs, bulbs and oil out of one vehicle and into another |
| `src/tuning.js`, `src/bodykit.js`, `src/workshop.js` | Parts for cars: the tables (what fits what, weight, effect, where they lie), their shapes, and the workshop screen, fitting, taking off and the winch |
| `src/coachwork.js` | The bodies of the cars, their doors, lights, seats and wheels |
| `src/armoury.js` | Every weapon, round, vest and part that was added later: the tables |
| `src/windows.js` | The windows of every building: curtains, sheets, boards, glass, climbing through, and which way in the dead choose |
| `src/emotes.js` | Gestures: sitting and lying on the ground, three dances, waving, pointing, thumb up, and the ring they are chosen from |
| `src/wheel.js` | The wheel of things to throw: G held down, the nearest to the cursor is taken |
| `src/throw.js` | Throwing: the arc, what it strikes, how loud it lands, what breaks, burns or stays on the ground |
| `src/prone.js` | Lying down: the pose, the crawl, and keeping his head and boots out of walls |
| `src/leap.js`, `src/skills.js` | Jumping and getting over walls, fences and railings, him and the dead; what he gets better at, how fast, and the Skills page |
| `src/death.js` | The choice after dying, the wait in bed, the bed that is his own |
| `src/along.js` | Seats for the people of his base who ride along: who sits where, getting in and out, how they sit |
| `src/seats.js` | Which seat a door leads to, moving over, the back of a van and the aisle of a bus |
| `src/bed.js` | Riding on the open bed of a pickup or a truck, and fighting from there |
| `src/restock.js` | Loot that comes back after a game week, and what stays |
| `src/fallen.js` | The body he leaves: getting up, walking about with his things, being put down and emptied |
| `src/guard.js` | Keeps the picture going: a frame that fails is written down and drawn all the same, he is taken out of whatever has got stuck, and only after that is the page asked to load again |
| `src/ward.js`, `src/notes.js` | The hospitals, their beds and what survives a death (`tools/beds.js` works the beds out again); the note box and where each note was written |
| `src/fight.js`, `src/yard.js`, `src/fx.js` | Weapons and wounds; gates, fires, crops, trees, looting; blood, splinters, flames |
| `src/sim.js` | Needs, health, wounds, inventory, every motorcycle's condition, repair jobs, recipes, start-up faults, save migration |
| `src/render.js`, `src/psx.js`, `src/audio.js` | Low-resolution output pass, PSX vertex wobble; every sound, from a recording in `sfx/` when there is one and synthesised when there is not |
| `src/net.js`, `src/others.js`, `src/share.js` | Playing together: joining, what is sent and taken in, the Friends page; friends as they are drawn; the shared world as small changes |
| `server/`, `Start Game.*` | The server for up to 19 people, the one-click start with a free link (`play.mjs`, `host.mjs`), the updates (`update.mjs`), the desktop icon (`desktop.mjs`, pictures in `icon/`), and the script that sets it up on a rented machine. How to use it: `MULTIPLAYER.md` |
| `src/main.js` | Game loop, controls, riding physics, camera, interface |

The game was called Dead Idle until December 2026. The browser still keeps saves under that name, and a world in the folder `Dead Idle World` is used from there, so nothing is lost.

The hero comes in two bodies, male and female; every garment, hat and helmet is shaped for both. To add an option, add it to the table in `look.js` or `garage.js`, then give it a builder in `wardrobe.js`, `head.js`, `bikeparts.js` or `twin.js`. The menus are generated from the tables.

`tools/studio.html`, `tools/bike.html`, `tools/coach.html` and `tools/beast.html` are bare viewers for the character, the bikes, the cars and the animals. `index.html?test` exposes a stepped test API as `window.D` and starts in the garage, or on the beach with `&beach`; `tools/game.cjs` drives it with Playwright. `tools/sounds.json` lists the recordings the game can use, and `tools/cutsounds.py` cuts the takes into them.


## Releasing a version

The copies on people's computers follow the `main` branch of the repository named in `package.json`. `files.json` is the list they go by: when it was built, what is new, and a checksum for every file.

1. Run the tests, then `node tools/manifest.mjs "What is new, in one plain line"`.
2. Commit everything together with `files.json` and push to `main`.

Everybody has it at their next start, up to five minutes later. A push without a new `files.json` changes nothing for anybody. A version already out is never taken back by an older one: to undo one, release the old files again with a new list.

## Controls

| On foot | Riding and driving | Anywhere |
| --- | --- | --- |
| WASD move, Shift run, C sneak, hold C to lie down and crawl | W throttle, with Shift through the gears to full speed, S brake (and reverse in a car), A and D steer, Space on the move handbrake, C on a motorcycle a wheelie | T first person, and back |
| Click what glows to go and use it. Click elsewhere: strike, punch or fire. V shove | Standing still, Space starts and stops the engine; without a key, hold it to hot-wire a car. L lights | Q and E turn the view, or lean in first person |
| F behind somebody who has not noticed him: throat or neck. Strike at one on the ground: his boot on its head | | |
| Y: shout "Hey!" | Y: the horn, for as long as it is held; the bell on a bicycle. The battery has to have something in it | |
| U: lock or unlock the closest vehicle he has the key to | U: the same from the seat | |
| Space: jump. Close to a low wall, fence or railing: over it and straight on, walking or running. With the weapon up and a direction: a quick side-step | F gets out, at any speed (see Jumping out) | J skills, N note to the developer |
| Right click what glows, or hold F next to it: a list of everything he can do with it. On a touch screen hold a finger on it, or hold Use | F get off. On a bicycle or board Space jumps, and E, Q and C do tricks | M map, I bag, H health, B build |
| Bow and slingshot: hold the button to draw, let go to shoot. R lets the string down, or changes the arrow | | |
| Hold Tab: weapon up and ready, or fists up with empty hands. A tap keeps it up until the next tap, or until he runs | | Drag with either button to turn the view |
| 1 and 2 shoulders, 3 and 4 sides: draw or put away. X put away, R reload. 5: the quick heal, whatever he needs most out of what he has | 5 works in the seat of a car too | |
| F use, pick up, pour, tie on; in the loot window, take everything. G put down what he carries | | K weapons |
| Hold Z: a ring of gestures. A tap does the last one again, or stops it |
| G with free hands: something to throw; with the spear in hand, the spear. Hold G for a wheel of everything he can throw: the thing nearest the cursor is taken when the key comes up. Point and click, R for the next thing, right click or X to put it away | | |

A strike from the ready stance lands harder, and a gun held up for a moment shoots straighter.

The crosshair shows where a shot goes. A single bullet always lands inside its four marks; they move apart when he walks, tires or fires fast, and close up when he stands still, crouches or lies down. It turns red when a shot or a blow would hit somebody. Bodies are as they are drawn that moment, limb by limb, so a shot beside an arm misses and only a shot on the head counts as one. From above it takes the place of the mouse arrow while the weapon is up: point anywhere from the feet to the head of whoever it is for, and without anybody there a gun points at what the cursor covers, and an arrow comes down there.

The part of a body the cursor (or in first person the dot) is on is the part he goes for, with a gun as well as a blade; a small word beside the crosshair says HEAD, LEGS or ARM. Legs shot twice or so give way, and that one crawls from then on. Axes, machetes and swords can take an arm, a leg or the head off, shotguns and rifles too, and a heavy shot or two to four stamps of the boot burst a head. One without an arm grabs worse. People do not come apart, only the dead do.

Showers and tubs offer two ways: undress and wash, and his clothes stay dry; or wash with his clothes on, and he is soaked and cold until they dry.

## Options

O opens them, and so does Esc once nothing else is open; the start screen has a button too. Playing alone, the game waits meanwhile. Settings stay in the browser, apart from the save, and each page can be put back to normal by itself.

| Page | What can be set |
|---|---|
| Picture | Full screen, sharpness, brightness, shadows, beams of light, field of view in first person, camera shake, a limit on frames, a frame counter |
| Sound | Everything together, and apart: steps, blows and voices, engines, weather, guitar and radio. Mute, and silence while another window is in front |
| Controls | Mouse speed and direction in first person, camera and zoom speed, run by holding or by tapping, the size of what is on the screen, and whether key hints, street sign and buttons show |
| Keys | Any key for any action. A key that is in use changes places with the old one, and hints and messages name the new key |
| Game | How badly he gets hurt, how fast hunger, thirst and tiredness grow, the length of a day, how many dead there are, the console, the save |

On a server hurt, hunger and the day are the same for everybody, so those three are offered only alone.

## Console
For trying things out. The key left of 1 opens it, and so does Options. Playing alone you always have it; on a server only its owner does.

It has a page each for items, vehicles, the dead, places, time and weather, and him. Everything on them can be clicked: search every item, wheels and radiators for every vehicle among them, and take 1, 5, 20 or 100 of it, put a sound vehicle with a key and a full tank in front of him, bring any motorcycle, put the dead round him or make them all go, click on the map to be there at once (whatever he rides or drives comes along), set the hour, the season and the weather, heal him, or make sure nothing hurts him. The same can be typed in the line at the bottom: `give beans 5`, `car van red`, `zombie 5`, `tp garage`, `time 21:30`, `weather storm`, `god`. `help` lists them all. With friends the clock and the weather change for everybody, and a friend can be fetched or visited.

## Starting

A new game begins on the town beach at 07:20 with wet clothes, empty hands and no shelter. Any building that can be entered will do for one: sleep in it once, or choose "Make this his shelter" at its front door, and it is marked on the map. The garage stands where it always did with a little less in it, for whoever finds it. Saves from before this keep the garage. Options, Start over offers the beach or the garage.

## Dying

Whoever dies chooses where to come round: in a bed of their own after one minute, or in the nearest hospital after two. Besides the one in Kilyos there is a small clinic each in Demirciköy, Gümüşdere, Kısırkaya and Uskumruköy (`tools/map/clinics.py` put them there). A friend at the bedside gets them up sooner. A right click on a bed and "Set as base bed" makes it his: the cot in the garage, a bed in any house, a bed he built or a bedroll. Face, hair, body and skin stay his own. He wakes in his underwear at home and in a gown in the hospital.

About a minute after he died his body gets up again. It has his face, his clothes and his armour, his weapons hang on its back, and it takes more to put down than the others. Nothing on it can be reached until it is down. Then his weapons lie beside it, everything else is on it, and "Put these clothes back on" dresses him the way he was. A friend may do it for him. The arrow points to where he died, not to where the body has walked since. With the dead switched off it simply lies there.

Alone the clock runs on while he waits, or he goes back to that morning.

Shirt, trousers and shoes come off like everything else he wears, down to his underwear.

Skills, patches and what he knows of the map stay with him.

## Lying down
Crouched he is silent at just under a metre a second. With Shift he hurries, still low, at about 2.4: faster than he walks, slower than he runs. That costs some stamina and makes less than half the noise of running, and the dead notice him a little sooner than when he creeps. When he has run himself out he stands bent over, hands on his knees, until he has his breath back; a step breaks it off.

Hold C and he goes down flat; a tap of C or Space brings him back to a crouch, and holding C again stands him up. He crawls about half a metre a second, one metre with Shift. The dead notice him from under 3 m instead of 8, his shots stray less, and he makes no sound unless he hurries. With a club or bare hands he gets up first. Not with something in his arms, not in water, and not where there is no room for his length.

## Skills

There are no points to spend. He gets better at whatever he does: running, swimming, climbing, carrying, sneaking, fists, clubs, blades, shooting, archery, throwing, driving, riding, cycling, skateboarding, rowing, mechanics, carpentry, making things, cooking, first aid, breaking in, playing the guitar and growing food. Early progress shows soon and the last stretch is long. J shows how far each one is and what it does. The figures are in the table in `src/skills.js`.

## Weapons and equipment

Eighteen things to strike with and thirteen to fire, on top of the ones he starts out with, each with its own weight, reach, noise and ammunition; the tables are in `src/armoury.js`. Kitchens have knives, cleavers, pans and tin openers, bedrooms and wardrobes now and then a bat, sheds and workshops hammers, hatchets, shovels and pipes. Here and there a sword hangs on a living-room wall, or a gun rack. The MP5, the G3, the AK-47 and the two MPT rifles go on firing for as long as the button is held.

The gendarmerie and the army have what belongs to them: weapon racks and ammunition crates, bulletproof vests, helmets, uniforms, berets, hand grenades, stun and smoke grenades. Dead policemen and soldiers carry some of it on them, and wear the vest that makes them harder to bring down. A vest stops most bites to the chest and sides and some to the shoulders, a helmet most of those to the head.

## Close combat

- **Blows follow on from each other.** With each kind of weapon, and with bare hands, he has a run of different moves: across, back, down, a thrust, a kick; jabs, hooks, an elbow, a knee. What comes next depends on what came before, how far off the other one is and whether he runs at them. He takes a step in when they are just out of reach.
- **Side-step.** With the weapon up, Space and a direction takes him out of the way. It costs breath.
- **From behind.** Walk or sneak up to one of the dead, or to a bandit, who has not noticed him, and F offers it. With a blade on him he cuts the throat, with empty hands he breaks the neck. It is quiet: others close by may still see it.
- **On the ground.** Whoever lies there gets the boot, on the head.

## Weapons he makes himself

Slingshot, spear and bow are known from the start and need only a knife or a saw: right click the wood, the string or the feathers in the bag. The rest is learnt by getting better at archery or at making things, and is made at a workbench: metal-tipped and fire arrows, the crossbow and its bolts, and a shotgun out of a steel pipe. The workbench lists all of it, and says what he has to be good at for what he cannot make yet. The better he is at making things, the sounder the weapon.

- **Materials.** Sticks come off any tree, or out of a plank. Rags twist into string. Feathers are in the pillows of every bed he strips, and on the beach. Hardware, sports, craft and hunting shops and workshops hold a few of all these.
- **Bow.** The longer the draw, the harder and straighter it shoots; it is at full draw after about a second. Held longer, the arm begins to shake and tires, and in the end it gives out. A single click draws two thirds and lets go. The slingshot works the same way with stones.
- **Crossbow.** R spans it, which takes some seconds. Then it stays ready, and can be shot lying down.
- **Arrows** are seen flying, and drop with distance: aim higher for what is far off. From above, dots show the way. They stick in walls, trees, the ground and bodies, and F pulls them out. Wooden ones snap one time in four, metal-tipped ones seldom, both less with practice. A bowstring is heard 5 m off, a crossbow 8, so nobody comes for it. One of the dead that has noticed nothing takes much more harm.
- **Fire** arrows, and petrol bombs, set the dead and the ground alight. The dead burn for some seconds and most do not survive it. Rain puts every fire out within a few seconds, and in the rain a fire arrow does not light at all. Whoever stands in a fire is burnt, friends included.
- **Spear.** It thrusts at two metres, one at a time, and every third thrust is a lunge. G raises it for a throw; it stands where it struck and is taken back with F.
- **Pipe shotgun.** One shell at a time, a wide spread, and now and then the shell sticks (R). Worn down to a third it may burst in his hands. Wire round the breech, or cleaning, keeps it sound.

All but the slingshot hang at his shoulders, and every one of them takes two hands. The tables are in `src/crude.js`. `Bows.launch()` takes an arrow from anybody, not only from him, and `Bows.lob()` finds the way to a mark. A stuck arrow is a heap of one with a direction (`st`), arrows in one of the dead are kept under the letter a and its number, and a burning one says so in its movement record, so all of it is shared like everything else on the ground.

## Bandits

Other survivors live here too, in five gangs: the Dune Dogs near Kilyos, the Quarry Crew near Demirciköy, the Pine Street Lot near Uskumruköy, the Silver Stream Band near Gümüşdere and the Bare Rock Gang near Kısırkaya. The further from the garage, the better armed.

- **Where.** Each gang has one stronghold in the open country away from the houses, with a palisade, watchtowers, huts, tents, a kitchen, vegetable beds, stores and sandbags that look at the gate. A few more of them camp in the woods or have taken over a house, and bands of two to five walk the village streets by day and sit round a fire at night. A place goes on the map once he has seen it, or once somebody has told him about it.
- **The outpost.** In the woods above Demirciköy, hidden on a levelled yard with a fence, a watchtower and a gap at the back, sit exactly five of the Quarry Crew. They are few but picked people: every one has an army rifle, an automatic or a repeating shotgun, body armour and mostly a helmet, and they shoot straighter than the others. They fire as they like there, as in a stronghold, and the crates hold what they live on: weapons, ammunition, grenades, plate carriers, rations and medicine. One is always up in the tower; at night three of them sleep.
- **People.** Every one of them has a name, a face, a temper (nervous, hot-headed, careful, steady or greedy) and skills of their own. They keep hours: somebody cooks, mends the car, works in the beds or stacks wood by day, all of them sit by the fire in the evening, and at night most sleep in the tents and huts while the towers and the gate are watched in turn. A noise brings one or two of them to look, and somebody asleep notices very little.
- **Meeting them.** Whoever comes close is warned, and then warned once more. Walking away is enough. Weapons in the hand make them short of patience. Talking, giving food and sparing somebody who gave up are remembered by the whole gang; so are theft, blows and shots. Friends are let in, and told where the others live.
- **What they see.** Walls, palisades, floors, closed curtains and hills hide him from them, and a bullet needs a clear line, past their own people too. Whoever loses sight of him goes to where he was last seen, looks round the corners near there, and gives up after a while. From a tower they look over the fence.
- **Keeping quiet.** Inside their stronghold or the outpost they fire as they like. Anywhere else a shot fetches the dead, so they come with blades first. How far things must have gone before the guns come out is a matter of temper: the hot-headed hardly wait, the careful ones wait longest. Shots from others, wounds, a gun pointed at them and being few all count; the dead close by count against it. A bow is quiet, so it is used at once.
- **The dead come first.** When enough of the dead are upon them they leave him alone and deal with those, and some run. Whoever puts down two of the dead that are after them is let go, unless he turns on them.
- **An alarm.** In a stronghold somebody beats on a pan, everybody gets up, and they fight from behind the sandbags. Only the hot-headed run out of the gate.
- **Fighting.** They take cover, move, reload, and help each other. Hurt or outnumbered they run, or put their hands up: then their pockets can be searched, they can be asked where the others are, and they can be let go. Gangs fight each other, and the dead, whether he is there or not.
- **Empty places.** What was theirs stays there. After about a week somebody else moves in, unless he puts up his own colours at the flag (one rag).
- **Raids.** A gang with a real grudge may send two to four people to the garage. That happens rarely, at most once in five days, and only while the one they are after is at home and awake. They go for the shelves, beat down a closed shutter, and leave with what they could carry. What they took is in their pockets. Bases with people in them can be raided too, see below.

With friends, all of this is shared: the same people, the same wounds, the same pockets. What a gang thinks of somebody is each player's own affair. The console has `bandits` for trying them out. `src/camps.js` says where they live, `src/people.js` who they are and `src/bandits.js` what they do.

## People in the base

A base that is fit to live in draws others. He sets up a noticeboard (Build menu, 4 planks and 12 nails) and everything within 26 metres of it counts as that base: a cabin he has built, a house he has done up, a yard with a fence, or the garage. There can be several.

- **Who comes, and when.** One person at a time, by day, if there is a free bed, food and water for a few days and a few walls or fences. The board says what is still missing. Somebody walks up, stands at the board and asks; he says yes or no there or with a right click on them. Six at most live in one base.
- **What they need.** A bed each (a bunk sleeps two), a little food each day (about a third of what he eats himself) from any crate, fridge or shelf in the base, and two glasses of water a day from a tank, a rain barrel or bottles. A stove and somebody who cooks make the food go further. Their mood shows on the board. Hungry, thirsty or sleeping on the floor for long, they say so, and then they leave.
- **Jobs.** A right click on somebody, or the board: rest, stand guard, cook, farm, repair, go and find things, come with me. Guards walk the rounds at night too. The one who goes out for things is away for some hours, comes back with something for the crate, and may come back hurt, or not at all.
- **Weapons and clothes.** "Give or take things" opens their pockets. They use what they are given: a gun wants its ammunition, a vest and a jacket protect them.
- **Company.** Those who come along take a seat of their own when he or a friend gets into something: beside the driver, in the back, then in the bed of a pickup or a truck or on the floor of a van, and one behind him on a motorcycle. Nobody else can take that seat. Whoever finds none left runs after it, and goes home if it gets too far ahead. They get out where he does, and fight beside him.
- **Living there.** They sleep in the beds, sit by the fire, open and shut the doors, and talk to him now and then. Fed and rested, their wounds heal. Whoever hits one of them loses the trust of all of them, and who dies stays dead.
- **At home.** They use what stands in the base: in a house every floor of it, in the garage what is there, and everything he has built. They fetch their meals from the fridge and eat at the table, lie back on the sofa, read, drink at the tap, use the toilet, wash at the basin, and take a shower or a bath once a day, undressed first and dressed again after. In the evening somebody may put the radio on, and turns it off on leaving; switch it off yourself and it stays off until the next day. A television with a seat in front of it is watched when there is power. None of this costs food or water beyond what they eat and drink anyway. Go to a seat, a bed or a shower one of them is using, and they get up and leave it to you.
- **Raids.** A gang with a grudge, or one that has heard of full stores, may now go for any base, never more often than before and never while nobody who lives there is playing.

With friends, everybody sees the same people and can give them jobs. In the console, `people come`, `people come stay`, `people fill` and `people back` try it out. `src/settlers.js` has all of it.

## Notes to the developer

N opens a box for what should be fixed or added. If something went wrong in the game before that, what it was goes along with the note; nothing is sent by itself. The place goes along with the note: building and floor or the nearest shop, street, coordinates, what he was doing and what he was looking at. On the claude.ai page the owner's notes, and those of people who may edit it, go into the page's own store, which only its owner can read. On a server of one's own they are kept in `notes.json` and `notes.txt` in the data folder. Anywhere else they stay in the browser. "Copy all notes" puts them on the clipboard.

## Noise

The dead do not come for the garage and there are no attack waves. They stand about the streets, see badly, and go to what they hear. An engine left running, the generator, shots, blows, hammering, felling a tree, breaking glass and car alarms each have a distance they carry and a number of dead they fetch from further off; both are the arguments of `horde.noise()`, and the line under the clock shows the loudest one. They walk to the noise, not to him, and wander off about 40 seconds after it stops. Noise carries further at night. Streets he has cleared stay thinner for four days.

## Water

`map/index.json` carries the bed of every stream, pond and stretch of sea, and a bridge deck wherever a street crosses one (`tools/map/water.py` works both out). Water up to 40 cm can be ridden or driven through, slowly, and a 4x4 or pickup manages 85; deeper than that floods the engine. He wades to the chest and swims beyond it, which tires him, wets him and leaves his hands empty. A rowing boat lies at the pier by the beach: get in from the pier or the water, W and S pull and back, A and D turn, Shift pulls harder. It stays where it is left.

## Head and lean

His head follows the cursor, or whatever is chasing him, and leads into bends on the motorcycle. In first person Q and E lean out left and right, as far as the wall beside him allows, and he sees and shoots from there.

Looking down in first person he sees himself: first his chest, further down his belt, legs and boots; on a motorcycle, in a car or in the boat his arms, lap and knees. For that he leans back a little and the camera moves with it (`DOWN` in `src/eyes.js`), in his own picture only: friends see him standing as he is.

## Searching and carrying

Whatever he could use lights up under the cursor, or in the middle of the view in first person; without a cursor on anything, the thing the F key would use is lit faintly. In first person F goes to what the dot is on, even when something else is nearer, and never to something behind him. A click sends him to it. With the weapon up, or with the dead within three metres, a click always strikes.

A right click opens a list instead, and so does holding F for the thing he stands next to: every choice for that thing, with what it costs, how far off it is heard, or why it cannot be done just now. He walks over first if he has to. The number keys, the arrows with Enter, and in first person the mouse or the wheel move through the list; Escape, a click elsewhere or walking off shuts it. The choices for each kind of thing are in `Choose.list()`.

A long list is sorted: what he does most stays in the first list, the rest goes under general words such as *Search and take*, *Parts and repair* or *Key and lock*. Resting the cursor on a word, or clicking it, opens its own list beside it. What cannot be done just now is grey there and says what is missing. With the keyboard the arrows up and down move, right and left go over to the side list and back, the number keys pick a row of the list he is in, Enter or F does it. In first person the mouse moves through both, sideways too. Lists of up to five choices stay as one list.

In a browser window Ctrl with W closes the tab and no page may prevent it, so the weapon is readied with Tab, which is safe with every other key. Ctrl does the same where that is safe: in full screen in Chrome and Edge (`display-mode: fullscreen`), and on a Mac. In first person the browser holds the mouse inside the game. It refuses for a second or so after Esc, so `Eyes.grab()` keeps asking; while the mouse is free the view stands still and says to click. Turning the view at the edge of the screen is only for places where the browser never allows the mouse to be held.

A car is searched at one of its doors or at the boot, tailgate or back doors, never from anywhere else. About four in ten are locked: break a window, which is loud and may set off the alarm, or pry the door quietly with a crowbar. A locked boot needs the crowbar or a way in at the front. The door opens, the things lie on the seats or in the boot, and the view comes round to that side.

Jerrycans, water cans, crates, tyres and car parts go into a boot, a van, a pickup, onto a truck or onto a roof rack as well. With one in his arms he stands at the back and presses F, picks it from the right-click list, or drags it across in the window; the same list takes it out again. How much fits is measured, not counted: `pack()` in `src/cars.js` places each thing on the real floor of that boot, so an ordinary car holds eight jerrycans, or a tyre and a few cans, and what is drawn in there is exactly what is there. It stays with the car when somebody drives off. A locked boot has to be opened first.

Every container opens the same window: what is inside on the left, what he has on the right. Drag things across, double-click for the lot, right-click for a list of everything he can do with a thing. What he leaves behind stays there, and shows on the shelf or in the boot.

He carries 26 kg at most and slows down above 14. A bag on his back adds to that: 5 kg for one knotted from a curtain or a bed sheet, 6 for a school bag, 7 for one he has sewn, 8 for a backpack, 11 for a duffel bag, 16 for a hiking pack. The garage shelves hold any amount; crafting, repairs and building use the shelves and the bag together while he is on his own ground, and only the bag elsewhere. Anything put down away from home lies there as a heap.

### Loot comes back

A game week after a place was first searched it fills again: houses, shops, market stalls, the cars in the street and the tanks of the petrol stations. It brings other things than the last time, about as many. It waits until nobody is within 45 metres, so shelves never fill before anyone's eyes.

What somebody put away himself stays where it is, for as long as it lies there. The house he uses as his shelter, a building he has built on or furnished, and vehicles he has driven are left alone. Forced doors and broken windows stay as they are. In a shared world everyone finds the same things, and one game does the filling for all. In a world from before this version nobody can tell any more what in a half-full cupboard was put there by hand, so all of that stays; emptied ones fill. Wrecks and bandit bases have their own rhythm. `src/restock.js` does it.

## Houses

About half the houses and flats at street level can be entered: some stand open, some are locked and take a crowbar (quiet) or his shoulder (heard 22 m off), the rest are blocked up. A building that can be entered can be entered whole. Its rooms fill the outline it has on the map, and every storey seen from the street is there, joined by stairs. Small houses keep one family on all floors, bigger ones have a flat or two on each landing, and over a shop there may be flats, offices or its own store.

A home has a hall with a shoe rack and coat hooks, a living room with the sofa across from the television, a kitchen of its own with sink, stove and fridge in one run, bedrooms, a bathroom and, where there is room, a separate toilet, a larder or a dressing room. Village houses have wood stoves, divans under the window and boards on the floor; flats have radiators and parquet, and a glazed balcony where the outside of the building has balconies; villas have a dining room and more space. The shoes stay by the door.

A shop has its counter, its shelves and what lies behind them: a market has aisles, tills by the door, a cold wall and a store room, a baker his oven, a butcher his cold room, a restaurant its kitchen. Schools have classrooms with a board, a library and a canteen, the police and the gendarmerie a front desk, cells, an armoury and changing rooms, the barracks dormitories and a mess, hotels a reception and rooms with their own bathrooms. In a few places something can be seen of the last days: a suitcase half packed, mattresses on a shop floor, a barricade, blood. No two floors are furnished alike, and a building is the same every time he comes back. What stands or hangs there is what a search finds.

The dead climb stairs after him, and a noise on one floor is looked for on that floor. An open window upstairs is a way out, three metres down, and it hurts.

**On a slope.** A building stands at the height of its own front door, so the way in is level with the street. The hill runs up against its back and sides and drops away below it where the land falls: a house can have its ground floor buried at the back, or more storeys on the low side than at the door. A window with the hill in front of it is not there, one on the low side is a longer way down, and nobody climbs in where the sill is out of reach. Steep banks between houses are held by rows of rough stone. While he is inside, the hill between him and the camera is left out of the picture. `src/footing.js` cuts the land along the walls; in worlds from before this, `src/relief.js` moves what was built, put down or parked with the floor or ground it was on, once.

`src/floors.js` finds the outline of a building and its stairs, `src/plots.js` divides the storeys into rooms, `src/furnish.js` furnishes them, and `src/inside.js` is what the rest of the game asks about walls, floors and doors. All of it is worked out from the place's position alone, so every player sees the same rooms and none of it is saved or sent. `plots.js` tries a few dozen ways to share out the floor and keeps the one that suits the rooms best: their size and shape, windows, doors, what they like to be next to. `ROLE` in it says what each room wants, `PUBLIC` and `BEHIND` which rooms a trade has.

The boxes in a building go by the number of the piece of furniture, so a place must never be laid out anew once somebody has used it. When the rooms were redone, every place that a save or a shared world already knew something about (a box, a book, a board, his shelter, things or people lying or standing in it) kept its old rooms for good. `src/plans.js` makes that list once, when an old save or world is first opened, and it stays with the save (`plans`) or with the server's world. Whoever changes `plots.js` or `furnish.js` so that rooms or furniture come out differently has to do the same again: keep the present files for the places in use, and begin a new list. The hospital in Kilyos always keeps its old plan, because its beds are written down in `src/ward.js`.

`node tools/plans.mjs check` goes through every floor of every building and tells which room or piece cannot be reached; `node tools/plans.mjs draw plans.png "House|Villa" 9` draws floor plans.

What worked in the garage works in every building. He sleeps in beds, sits on sofas and chairs, eats at tables, reads from bookshelves, plays a guitar he finds, listens to a radio, washes in a bath, cooks on a stove that still has gas (see Cooking), and lights a wood stove that warms the room. The gas bottle under a hob comes off with a screwdriver and fits any other kitchen. Cupboards keep what he puts in them, and work done in the same place uses it. Front doors shut, and take up to three boards; the dead have to break them down.

A guitar, from the garage or from a house, can be taken along (right click, *Take it along*). It is worn at a shoulder, place 1 or 2, and does not fit the bag. With it in hand a click plays it, sitting, standing or walking about; running or jumping ends it. There are four pieces: *Night Watch*, slow and picked; *Coast Road*, strummed; *Poyraz*, a fast dance in seven as they have along the Black Sea; and *Empty Tank Blues*. Another click goes on to the next. Playing is a skill. A beginner is slow, loses the beat, hits wrong strings and hunts for the next chord; with practice it gets even and clean, then the tune comes in on top of the chords, and in the end small turns of his own. It lifts his mood, more so the better he is, and that of friends who stand by: they hear what he plays. It is heard 9 m off. Tab raises it instead, and a click swings it: it hits hard and does not last. It can be put back on any stand that is missing one.

## Cooking

A stove with gas left, a burning wood stove or a burn barrel opens the kitchen screen: what he can fry in, boil in and cut with, the gas and the water, what he can make now and what is missing for the rest. Seventeen dishes, from fried sucuk in bread to lentil soup and tea; several give two or three portions. A meal goes into the bag, or he eats it on the spot.

- **Utensils.** A frying pan, a pot and a knife do it properly. Without them something else has to serve: a pot for a pan, a piece of sheet metal, a stick over the flames or the bare hob; a pan or an empty can for a pot; scissors or his hands for a knife. That takes longer and turns out worse. The pot that stands on a stove is the one in the cupboards, and can be taken along.
- **Hot and cold.** Straight off the fire a meal does the most good and warms him. After four hours in the game it is cold, and any fire warms everything he has up again. After a day and a half it smells, after two and a half days it makes him ill.
- **The same idea elsewhere.** A lighter makes fire at once, a stone and a blade take a while, two pieces of wood longer still. Soap gets the dirt out of a wound. A hose empties a tank fast and without spilling, a funnel puts every drop into the next one. A bucket carries water as the can does, sixteen cups of it. None of these is ever the only way.

The dishes and the new things are in `src/meals.js`, the screen and the stand-ins in `src/kitchen.js`.

## Keeping weapons

Pistols, knives and the like go into any cupboard. Rifles, shotguns, axes, bats and bows need room: a wardrobe, a locker, an army crate, the space under a bed, a car boot, a roof box, or the floor. Two pieces are made for it, and both show what is in them. The **weapon rack** hangs on a wall and takes six; everybody knows how to build one. The **gun cabinet** takes six long guns and as many short ones, and can be locked; he learns to build it by unscrewing a locker. On a server only the one who locked it has the key. Everybody else needs a crowbar, nine seconds and good nerves, because the whole street hears it.

## Windows

Every window has a state of its own: curtain, sheet, boards, glass, and whether it stands open. From inside he draws the curtains, takes them down for the cloth, hangs others, nails a sheet over it, opens it, or nails up to three boards across. Nobody sees through drawn curtains or three boards, him included, but he can peek past the edge. A shop front takes more cloth and wood than a bedroom window.

From outside a window is smashed (heard 20 m off, and it cuts a bare hand), levered open with a crowbar (5 m), or broken with something thrown. He climbs through whatever stands open, and glass left in the frame cuts him unless he knocks it out first. The dead use windows too: they weigh the door against each window, break the glass, tear at the boards and climb in. Some ground-floor windows have iron bars, which stop everyone.

## Using things

What takes only his hands he does on the move, at a slow walk, standing or crouched: eating, drinking, painkillers, a bandage on an arm or the body, a magazine, tearing cloth, unloading a gun. Space, V or a click breaks it off, and nothing is used up. A wound on a leg needs him to stand still, and so does drinking from a tap.

A right click on anything in the bag, on a shelf or in a box lists what it is good for. The lines are in `Uses.uses()`.

- **Cloth.** A curtain, a bed sheet or old clothes tear into rags, more of them with scissors or a knife. One cloth knots into a makeshift bag; two, with needle and thread, make a better one. Two clean rags roll into a bandage.
- **Wounds.** A rag stops the blood but festers sooner than a bandage. A bandage has to be changed after about 18 hours, and comes off as a dirty rag that washes clean. Rakı cleans a wound, painfully. A stitched wound heals half as fast again. Once the bleeding has stopped, a man who has eaten and drunk is back to full strength in about three hours of the game, or two if he sleeps; hunger, thirst, dirt and cold slow that down, and the health page says which. The 5 key, or the box with the bandage in it, does the most urgent thing first: it stops blood, cleans a wound, then sees to fever and pain.
- **Sitting down.** On a chair, a couch or a bench he eats, drinks, reads, dresses wounds, takes pills, tears cloth, sews and looks after his weapons without getting up. What needs both feet gets him up first.
- **Out of the boot.** What lies in the front, the boot, the bed or the roof box of a vehicle counts as his while he stands beside it: materials, tools, bandages, food, and a jerrycan for pouring or siphoning. Not when she is locked and he has no key.
- **Empties.** Bottles, jars and cans stay in the bag when he has finished. They fill at a tap, a barrel, a fountain or a water can. A glass bottle holds petrol, and a rag in its neck makes a petrol bomb.
- **Cans.** They need a tin opener, a knife or the garage. Bashed open, they are heard 9 m off and half is lost.
- **Weapons.** Sandpaper or a stone puts an edge back, tape mends a handle, a rag and oil clean a gun, and a cleaning kit makes it as good as new.
- **Furniture.** Beds are stripped for their sheets. A crowbar, a hammer or an axe breaks empty furniture up, quickly and heard 14 m off. A screwdriver takes it apart almost silently and in one piece: every plank and screw comes out whole, and he sees how it was made.
- **Bedroll.** Something to sleep on, not a bag. He lays it out anywhere, sleeps on it and rolls it up again. It travels on his back or in his bag.

## Building

B opens the Build screen anywhere, with tabs for Building, Defence, Furniture, Appliances, Crafting, Lighting, Farming, Garage and Renovation, a picture of every piece, a search box, and what is missing in red. Furniture can be put together anywhere with a screwdriver or a tool roll. Everything that stays put needs a **crafting table within 25 metres**: the workbench he makes himself, a finished garage of his own, or a bench in the building he is in. Nothing has to be carried for it: what is **stored in the building he is in** counts as if he had it with him, for crafting, cooking, repairs and building alike. That means every floor of it, his own chests, shelves and fridges as well as the cupboards that stood there, and the tools kept in them; in a base he built himself everything that hangs together; at the garage its shelves and its rack, out to the fence. Chests in the yard right around him (14 metres) and a vehicle beside him count too, and so does his shelter when he stands just outside it. Things lying loose on the ground do not.

- **A house of his own.** Floors, walls, walls with a window or a door, open frames, roofs, stairs, steps and railings snap to a plan of two-metre squares that takes the direction of the first piece. The first floor stands on short legs above uneven ground; R lifts it a little. Storeys go on top of walls and frames, and stairs lead up. When what holds a floor is knocked away or falls to the dead, it comes down with everything on it.
- **Turning.** R turns a piece by a quarter or an eighth, Shift+R by fifteen degrees. Furniture puts its back to the nearest wall.
- **A garage.** Sixty planks, twenty sheets, two hundred nails and more, in four stages: slab and frame, walls, roof, roller door. A finished one is a real workshop: vehicles drive in, their parts and paint can be changed there, and it has a bench.
- **Power, water and light.** A solar panel charges by day and runs lamps and a fridge within 25 metres; the garage generator does the same for its yard. A fridge that runs keeps meals four times longer. A water tank fills in the rain or from a bucket, and beds near it are watered from it. Rain waters beds by itself. A stove needs a plank every few hours, cooks and warms; a lantern burns lamp oil.
- **Bunk beds** sleep two, one above the other.
- **Learning.** Simple pieces are known from the start. The rest comes with carpentry, from do-it-yourself pages in magazines, or by taking such a piece apart.

The dead walk up his stairs and through a door he left open. With no way in they hammer at the wall between them and him, and one wall lasts a single one of them about two minutes. `src/build.js` lists the pieces and what they cost, `src/pieces.js` draws them, `src/field.js` says where they may stand, what they block and which way leads through them, and `src/estate.js` has the Build screen, the power, the water and what holds up what.

What he has once taken apart with a screwdriver he can build: chair, low table, table, bookcase, chest of drawers, armchair, bed, workbench, gun cabinet. A weapon rack he can build from the start. The Build screen lists what he knows and what it takes, and it works anywhere, with a screwdriver or a tool roll. The piece stands in front of him and does what it is for: a seat, a bed, a place to keep things that friends can reach too, a bench to craft at. All but the bed and the bench can be carried in both arms or taken along in a van. Unscrewed again, it gives everything back. `src/joinery.js` has the pieces, what goes into each and which furniture teaches it.

### What each job looks and sounds like

Alike jobs share one movement and one sound, and a piece goes through several of them one after another: a door is sawn, nailed together and then gets its hinges screwed on; a vegetable bed is sawn, nailed and dug over.

| Job | Used for |
|---|---|
| Saw | cutting the planks, before anything made of wood goes up |
| Hammer and nails | walls, floors (on his knees), roofs (over his head), stairs, boards on windows |
| Wrench and screws | sheet metal, hinges, work lights, the burn barrel, most furniture |
| Shovel | vegetable beds, spikes, posts of barbed wire, the slab of a garage |
| Pliers | chain-link, barbed wire, tin cans, a lantern |
| Brush and roller | paint, wallpaper, tiles; on his knees for floor tiles and scrubbing |
| Crowbar | taking things down: wood creaks and cracks, metal clanks |

The dead hear hammering best, sawing and digging much less. All of it is in `src/labour.js`: `STAGES` says what comes after what.

### Renovation

Any house with rooms can be made fit to live in again. The outer and inner walls stay where they are.

- **The Renovation tab** works on the room he stands in: sweep it out and wipe it down with rags, paint the walls, hang wallpaper, tile them, or put up wooden panels, or lay a new floor of boards, parquet or tiles. Every choice has a picture. Paint wants a roller, or a rag and more time; wallpaper wants scissors or a knife. Paint, wallpaper, tiles, rollers and window panes are found in hardware shops, sheds and workshops. A room that has been done up lifts his mood a little.
- **Moving furniture.** A right click on a piece, then "Move it": it follows the cursor, R turns it, a click sets it down. It has to stand free, and may not block a door. What was in it stays in it, and a bed he has claimed stays claimed. Heavy pieces he built himself move the same way.
- **Windows.** A pane can be taken out whole and put in elsewhere. Four nails and a pane make a broken window whole again.

All of it is the same for everyone in the world and is kept with it. `src/renew.js` has the materials and the work, `src/decorate.js` the goods.

## Throwing

G takes something in hand, and holding G opens a wheel to choose from (a right click or Escape closes it without taking anything): cans, bottles, jars, stones, a petrol bomb. Outdoors with nothing on him he picks up a stone. A dotted arc shows the way it will fly and a ring where it comes down: white for the ground, gold for a window or a car, red for one of the dead. The line below says how far off it is heard from there, or whether it breaks the glass. Being tired, hurt, on edge or on the move makes the ring wider.

The noise is made where the thing lands, so the dead go there, and those who have lost sight of him turn round too. Glass breaks, cans and stones lie where they stop and can be picked up again. A petrol bomb burns for a quarter of an hour of game time, or until rain puts it out, sets the dead alight and hurts whoever stands in it, him included. A stone through a car window may set off the alarm.

## Cars and motorcycles

Besides the saloons, taxis, hatchbacks, SUVs, pickups, vans, lorries and buses there are a beetle, a low sports car, a small open-seater with lamps that pop up, a muscle car, two small 4×4s and a fire engine. A few stand in fixed places: the fire engine before the fire station, the others by the motorcycle shop, the hotels, Dalyan and in the villages. More turn up among the parked cars, seldom. The sports car and the muscle car are the quickest on asphalt and lost in mud; the small 4×4s are slow and go nearly anywhere. In the fire engine Y is the siren, with the blue lights, and everything for 260 metres hears it.

### Doors, seats, the back of a van and the open bed of a pickup

- **The door he uses is where he sits.** The driver's door puts him at the wheel, the one across from it in the passenger seat, a back door in the back. He gets out on the same side. The list on F moves him to another seat without getting out, behind the wheel too. With friends, somebody who opens the door of a taken seat gets the nearest free one.
- **Into the back of a van.** "Climb in" at the back doors, with a right click or by holding F. He walks about in there, stooped, round whatever is loaded, and up to four people fit in while somebody drives. Space pulls the doors shut and opens them again. F gets him out.
- **With the doors shut** neither the dead nor bandits see him, and rain and wind stay out. The dead who have heard him beat on the metal, and after a while they have the doors open.
- **Sleeping there.** With a bedroll in the van, in his bag or on his back he can lie down, as well rested as in a bed. The doors have to be shut, and there has to be room between the things in there.
- **In a bus** he can stand up from his seat, walk down the aisle and lay the bedroll there. It has windows, so he is seen.

- **Up on the bed of a pickup or a truck.** "Climb up" at the tailgate, with a right click or by holding F. Four people fit on a pickup, six on a truck, round whatever is loaded, and it works whether somebody drives or it stands still. He stays on his own feet up there: he walks about, shoots, swings, throws, reloads, bandages and eats as he does on the ground.
  - Space sits him down, C crouches. Standing up in a fast bend he is pushed about and his aim suffers. Low down he is steady.
  - F gets him down, at any speed (see Jumping out). Hold F for the list: open the bag with what lies on the bed, or lie down on a bedroll.
  - It is no shelter. He gets rained on, the wind chills him, and the dead can grab his legs when it goes slowly. In the middle of the bed he is harder to reach than at the edge.

`src/seats.js` and `src/bed.js` do all of this.

### Jumping out

Nobody has to stop first. F gets him out of a car, a van or a bus, off a motorcycle, a bicycle, a skateboard or a truck bed while it moves, as driver or passenger. What becomes of him depends on the speed:

- up to about 8 km/h he simply steps out
- up to about 20 km/h he runs a few steps, or rolls over the shoulder and is up again
- faster than that he tumbles. The faster it goes, the likelier he is badly hurt; from about 50 km/h it is serious, and at full speed it can kill him. Above 29 km/h F asks first, and a second tap does it.

Grass, sand and snow are kinder than asphalt, water kinder still. Thick clothes and a helmet help, and so does being good at climbing and jumping. The vehicle goes on without him: a car rolls until it stops or hits something, a motorcycle wobbles, falls over and slides, and whoever sits behind is thrown as well. It lies there until somebody stands it up, and may have taken harm. Whatever a runaway hits is hit.

### Driving: gears, brakes, springs and grip

- **Two ways to drive.** W alone stays in the low gears: about 40 km/h, strong, quieter, and it burns less. W with Shift goes through the gears to full speed. Let go of Shift and the engine slows it down again. Motorcycles do the same.
- **Brakes.** S brakes hard. Held down for about half a second at speed the wheels stop turning: smoke, black marks, a slightly longer way to stop, and next to no steering. Short presses stop it clean.
- **Handbrake.** Space while it rolls locks the back wheels and it slides round. Space standing still starts and stops the engine.
- **Springs.** Every wheel has its own. The nose dips under braking, the back squats when it pulls away, it leans in bends, and the wheels follow the ground. A car, a van, an SUV and a truck each have their own softness; the lowering springs and the lift kit change it.
- **Grip.** Asphalt, dirt, grass, sand and rock hold differently, and rain or snow changes all of them. More power than the ground can take and the wheels spin. Mud and sand tyres, a lift kit and a vehicle made for it keep much more of the grip.
- **Getting stuck.** Dry grass and dirt roads are fine for everything. Wet mud and deep sand are not: an ordinary car's wheels spin, dig in and it stands there. A pickup or a truck gets further, a 4×4 with mud tyres and a lift kit nearly everywhere. Soft on the throttle digs slower than Shift.
- **Getting out.** *Push*: at the back or at the nose, from the bonnet or boot menu. A car is heavy: on level ground one person alone moves it at a slow creep, a van slower still, and nothing much uphill; two are twice as fast, and downhill it helps itself. Out of a hole it takes him about half a minute and all his breath; friends make it much faster, best with one at the wheel, and whoever stands behind the spinning wheels gets the mud. *Winch*: to a tree, a post or another vehicle. *Tow rope*: found with car parts, at petrol stations, fire stations and the harbour; one end on each vehicle, then drive off gently. It also brings a dead car home, with or without somebody at its wheel.
- **Jumps.** Heaps of earth and sand, broken road edges and tipped trailers stand about the map with room to run up and come down, and a wooden ramp is in the build menu. Any crest or bank will do as well. Small jumps are free. Hard landings bend the springs, hole tyres and the radiator and hurt everybody in it; a lift kit and a skid plate take more. Bent springs are straightened from the vehicle's menu with scrap and a tool roll. `tp ramp` in the console goes to the nearest one.
- **Dirt.** Wet ground throws mud on whatever drives through it, dry ground dusts it. It stays on until rain, deep water or a wash takes it off: put a full bucket or water can beside the vehicle and pick *Wash it* from its menu, with a sponge (quicker) or a rag. Paint shines when it is wet. In first person mud and rain land on the windscreen and the wipers sweep it by themselves while the engine runs; what they do not reach stays until somebody wipes it. People get muddy too, from walking, lying or pushing in it, and clean again in rain, in water or at a basin. `mud 80` in the console covers the nearest vehicle, `mud 0` cleans it.
- **Loads.** Goods in the boot or on the bed, a motorcycle up there and everybody on board weigh something: it sits lower at the back, pulls slower and brakes longer.

`src/drive.js` decides what the driver does, `src/chassis.js` what comes of it. A friend's screen works out wheels, marks, smoke and dust by itself from where the vehicle is and four small flags.

Every car left whole in the street can be driven: hatchbacks, saloons, taxis, 4x4s, pickups, vans, lorries and buses. Many only want fuel. Others have a flat battery (battery acid), an engine that will not catch (four plugs and oil), a flat tyre (a patch) or a leaking radiator (tape and water); a look under the bonnet tells which. About half have the key in them, and the rest are hot-wired. A look under the bonnet opens the bonnet sheet (below). An engine is heard a long way off. The dead claw at the windows of a car that stands still, and the glass gives after about 15 seconds.

Twenty-seven motorcycles and quads stand about the map besides the two in the garage, by the hotels, the castle, the tea gardens, the scrapyard, the motocross track (five there, three of them race bikes with number plates) and in the villages. Some only want fuel. They can be ridden, repaired and customised like the first two. Jerrycans stand by some of them. Work on engines and wheels away from the garage takes a tool roll, found in car boots, workshops and hardware shops.

There are four kinds, and every one can be taken apart, mended, painted and built up in its own way:

| | Top speed | Ground | Where |
|---|---|---|---|
| V-twin | about 70 km/h | roads; soft ground holds it back | the garage, hotels, villages |
| Alp X | about 125 km/h | anything | the garage, the motocross track, the capes |
| Poyraz 800, a road bike | about 195 km/h | asphalt only: on grass it hardly reaches 50, in mud it struggles | the motorcycle shop, the hotels above the town beach, the car wash in Demirciköy |
| Katır 500, a quad | about 80 km/h | mud, sand and grass as if they were a road | Solar Beach, the motocross track, Gümüşdere |

The quad stands on four wheels: it never falls over, needs no stand, takes a passenger, and rolls on by itself when he jumps off. On a pickup, in a van or on a truck it fills the whole bed, and he pushes it up from behind.

**Wheelies.** With the throttle open, holding C leans him back and the front comes up. It rises higher and is easier to hold the better he rides; easing off the throttle or braking lets it down. Too far back and he comes off while it goes on without him. The Alp X comes up most readily, the quad least.

### From the seat

Passengers do everything he does on foot: open the bag and the front of the car beside it, eat, drink, bandage, take pills, read, reload and sleep. The driver needs the vehicle to stand still for that; on the move he manages a drink or a snack. A right click or F held down lists it all, a tap of F gets out. It works from the saddle of a motorcycle as well.

With a gun drawn Q leans out to the left and E to the right, winding the window down first if it is not down or broken already. The cursor aims, a click shoots, the same key sits him back. The driver, and whoever rides a motorcycle, has one hand for it: pistols only, less steady, and so is the steering. Passengers use any gun. Whoever sits next to him is in the way on that side, and the dead can get hold of him while he hangs out.

In a car he is behind metal. Blows on the bonnet, the boot, the doors or a far window do nothing to him. He can be got at through the window beside his own seat, through another one that is gone and near enough to reach in by, now and then by one of the dead that hangs half through the other front window, and by bullets, which go in through the window on that side and break it. Each side window breaks on its own after a few blows, unless window mesh is fitted: hands do not come through that, and it does not break. The dead walk round to his window while the car stands. Beating the dents out at the workshop puts new glass in. `src/panes.js` decides all of it, for bandits and friends as well, and the state lies with the vehicle (`broke`), so everybody sees the same windows.

### Keys

Every car and motorcycle has its own key. He takes it along when he gets out, and it can be lost, dropped, put away or handed to a friend. With a tool kit he takes the pattern of a lock, and at a workbench cuts a key to it from scrap. Hot-wiring takes about six seconds with Space held down and works for one trip, but a vehicle is his, and on his map, only while he has a key to it. With the key on him he can lock her: nobody without one gets in, rides along, opens or takes anything, works on her or breaks in, until he unlocks her. Should he lose the key himself, he can still have a new one cut to the lock. A vehicle he has used is never cleared away, with a key or without.

### Motorcycles taken along

A pickup and a van take one motorcycle, a truck two. Stand her within a few metres of the tail and right-click either of them. It takes two planks for a ramp, from his bag, the vehicle or a pile close by, or a friend who lifts the other end. She stands on the bed without being tied down and never falls off. Other things still fit beside or behind her. She comes down the same way. Bicycles go in like any other thing carried by hand.

### Parts

A look under the bonnet opens a sheet with a picture of the vehicle and a slot for each part: battery, radiator, spark plugs, oil, fuel, headlamps and the four wheels, each with a line to where it sits and a bar for its condition. Parts are dragged out and in, or clicked. Plugs, bulbs and oil go into the bag; a battery, a radiator or a wheel into his arms, or into any open boot close by.

Parts move from one vehicle to another. With the bonnet open the right-click list offers the battery, the radiator, the four spark plugs, the oil and the headlight bulbs, each with the state it is in; the wheels come off at the side. Batteries, radiators and wheels are carried by hand, and lie, stack and ride in boots like anything else. A wheel fits its own size of vehicle: cars; 4x4s, pickups and vans; lorries and buses. A car without a wheel stands on a wooden block. On a motorcycle the repair screen takes out and fits spark plug, battery, chain, carburettor, brake pads, bulb and both wheels. A third of all boots hold a spare wheel, and workshops and petrol stations sell what is missing. `src/spares.js` is all of it.

### Building up a car

Every car takes bolt-on parts, as the motorcycles do, and each one changes how it drives as well as how it looks:

- **For rough ground** (4×4s, pickups, vans, some for lorries): lift kit, all-terrain, mud and beadlock wheels, snorkel, winch bumper, bull bar, skid plate, rock sliders, side steps, wide arches, steel rear bumper. Lifted on mud wheels, a pickup keeps going in sand and mud where the same car as it left the factory crawls, and with a snorkel it wades half a metre deeper.
- **For the road** (hatchbacks, saloons, taxis): lowering springs, sport bumper, skirts, boot lip, big wing, bonnet scoop, alloy, mesh and deep dish wheels.
- **For anything**: turbo, sport exhaust (faster, heard further off), quiet silencer (half as loud), long-range tank, roof rack, roof box, spotlights, roof light bar, window mesh (hands do not come through), spiked ram (goes through a crowd).

Paint comes in a main colour, a second colour on roof, bonnet, above or below the crease, four kinds of artwork, and wheels and bumpers of their own colour. It takes cans of spray paint.

The parts have to be found. They lie in car and motorcycle workshops, scrapyards, petrol stations, hardware shops, the fire station and the motocross track, in some boots and on some truck beds, and bolted onto one parked car in ten and every second 4×4. What is on a car comes off anywhere with a tool roll. Parts are carried by hand, one at a time, so a boot, a truck bed or a roof rack saves a lot of walking. They go on only at a garage: his own yard, or a car or motorcycle workshop in town.

There the workshop screen (right click on the car, *Work on the car*, or the Motorcycle button beside it) shows the car with anything tried on, free of charge, and says what is missing. *Fit it* takes the parts out of his arms, off the ground, or out of a boot or bed within 14 metres, and he walks round the car and bolts them on one by one. Old parts are laid beside it.

A winch pulls the car six metres ahead, to a tree, a post or another vehicle if there is one, to a stake in the ground if not: out of a ford, out of the mud, or off the sand.

## Bicycles and skateboards

BMXs, mountain bikes and city bikes with a basket stand and lie about the map, and so do skateboards: by the front doors of houses, in parks and playgrounds, at the school and the sports pitches, and mountain bikes where paths meet the woods. There are about seventy. Some bicycles have a flat tyre, which a tube patch mends.

F rides one, a right click also picks it up. A board hangs from one hand and is ridden from there with F; a bicycle takes both arms. Either goes into a van or onto a truck bed, a board into any boot, and a bicycle onto a roof rack with its ends sticking out.

They need no fuel and make next to no noise: a bicycle is heard a few metres off, a board on asphalt further. What they cost is breath, uphill and with Shift most of all. Boards roll on hard ground only and stop dead at a kerb he does not jump; mountain bikes manage grass, dirt and sand far better than city bikes.

| | Skateboard | Bicycle |
| --- | --- | --- |
| Space, held longer for more | ollie | bunny hop |
| A or D in the air | 180, 360 | 180, 360 |
| E in the air | kickflip; with S shove-it, with Shift 360 flip | tailwhip; with S the other way |
| Q in the air | heelflip; with S or Shift its variants | barspin |
| S or W again, high in the air | | backflip, frontflip |
| C | manual, a grab in the air | wheelie, no hands in the air |

Strike does a trick too, so a touch screen has everything. Landed tricks are named and scored, one after another counts for more, and the best run is remembered. What is not finished when he lands throws him off: scrapes, a sore head without a helmet, and the thing slides on without him. Cycling and Skateboarding are skills of their own. Both lift the mood. The better he rides, the further back a wheelie goes: a hand's breadth for a beginner, nearly upright for a master, and it earns more.

A skateboard can hang at his side, in place 3 or 4, in a loop on the belt. With the board in his hand, 3 or 4 hangs it in a free place; the same key takes it in hand again, ready to ride. It can also be dragged there from the ground, a car boot or his hand, and the right-click menu of a board on the ground has it too. Both hands stay free, others see the board on him, and it stays on his body when he dies. It does not fit the bag or a cupboard.

With the board in his hand, Tab raises it as a club for both hands: a hard, slow swing that wears the board a little each time it hits, until it snaps. Let Tab go and he carries it again. `src/cycles.js` holds the shapes and figures, `src/roll.js` the riding.

## Petrol stations

Three stations stand by the road: Poyraz Petrol by the Kumköy halı saha, Yeşil Vadi Petrol in Demirciköy and Kısırkaya Petrol. Each has some 100 litres left in the ground, shared by its pumps. There is no power, so a pump is cranked by hand: into a motorcycle or car that stands at it, or into a jerrycan. The shops can be searched, and so can the oil drums and chests outside. The canopy keeps rain off, and seen from above it fades while he is under or behind it.

## Clothes

Every hat, pair of glasses, mask, jacket, shirt, pair of trousers, shoes, gloves, bag and helmet is a thing he owns, finds, wears or leaves behind. The Clothes tab of the Bag shows what he wears, what is in his bag and, at home, what is on the shelves. A double click puts a piece on or takes it off; a right click lists what can be done with it, such as hood up or down and cap forwards or backwards. The Character screen dresses him from the same things; Wardrobe: Anything opens every garment instead.

## Days and seasons

An hour of the game takes 90 seconds, so a day takes 36 minutes. A season lasts seven days and a year 28. A new game begins on day 19, the third day of autumn; winter begins on day 24, spring on day 31, summer on day 38. The clock on the screen names the season, the Clothes tab says which day of it this is, and the radio how long it has left.

- **Light.** The sun is up from about eight to five in the middle of winter and from about five to nine in the middle of summer, and stands lower in winter.
- **Weather.** Winter days are around 3 degrees, summer days in the twenties. Winters are wet and summers dry. Below 2 degrees it snows, and what falls lies on the ground, the roofs and the cars until it thaws. The sea is colder in winter.
- **Trees and grass.** Broad-leaved trees turn in autumn, each in its own colour and on its own day, stand bare in winter, and flower or come into leaf in spring. Pines and cypresses stay green.
- **Garden.** Potatoes take three days in spring and early autumn, two or three in summer and up to a week in the middle of winter. The bed says how many days are left.

All of it follows from the number of the day alone, in `src/season.js`, so nothing is saved or sent and everybody on a server sees the same.

### Footprints and tyre tracks

Boots, bare tyres and knees leave marks in snow, sand and wet earth: his own, his friends', the dead's, and those of every motorcycle and car. Dry earth takes a faint one. After water, mud or blood the next dozen steps show on hard floors too, and hard braking leaves rubber on the road. Fresh snow fills the marks in, rain washes them off mud and sand, wind smooths sand, and wet soles dry within a minute. Each player's game draws them for itself from what it sees, so nothing about them is sent or saved; the newest 1,600 prints and 4,200 pieces of tyre line stay (fewer on phones). `EARTH` in `src/tracks.js` says which ground takes what, `TINT` how dark it is, and the list `R` in `update()` how fast it goes.

## Weather

`skyAt(hour, seed)` gives the weather of any hour from the season, the time of day and passing fronts, so the same save always gets the same sky. Rain soaks his clothes at a rate the outer layer sets, wet clothes hold less warmth, and wind goes through what does not stop it. `Sim.feel()` turns that and how hard he is working into degrees too cold or too warm; `Sim.body()` lets the cold or the heat build up over hours. Heavy rain also drowns out noise. A radio gives the forecast, and a fire or a roof dries him.

Fog comes on still nights and is thickest after sunrise, mostly in spring, autumn and winter. In fog and storms both he and the dead see and hear less far (`sight` and `hush`): in thick fog they notice him from about 6 in 10 of the usual distance and hear about 8 in 10 of it. Nothing else changes. Puddles fill during rain and take hours to dry, wet asphalt mirrors the sky and the lamps, eaves and trees drip for a while afterwards, and trees and grass bend with the wind. Rain is kept thin on purpose, thinnest in front of the survivor, and its drops turn with the camera, because otherwise they would seem to rise when the view turns.

*Beams of light and drifting mist* in Options is one extra pass over the picture at half its size, drawn only while there is something to show. It is off by default on phones. The fog itself costs nothing extra, and the dead always stand out of it.

## The living town

Street cats sit by some of the houses and by places that smell of food, and street dogs wander the squares, parks and edges of the villages: five big kinds and three small ones. Crows, pigeons and gulls stand about by day and all go up at a noise or when somebody comes too close. There are birds at dawn, cicadas in the heat, crickets, frogs, an owl and distant dogs at night, moths round lamps, fireflies in early summer.

Apart from the animals that are his (below), all of it is decoration. Every player's game makes its own, nothing is sent, and it never draws the dead. Only the thunder is the same for everybody, because it follows from the clock.

## Cats and dogs

**Trust.** Every animal has a trust from 0 to 100, shown in its right-click menu. A stroke is worth 9 and a meal 18 (bread 12), much less when the last one was not hours ago, so it takes about a day of visits. From 40 it likes him, has a name and comes up to him; at 70 it is his. Before that it runs from anybody who comes too close: send him over with a right click, or sneak. A stranger that is fed first lets itself be stroked. Cats eat tuna, sucuk and cheese, dogs also bread. Stroking one lifts his mood.

**With him.** An animal that trusts him comes along on foot, through doors and up the stairs. Its menu has *Stay here* and *Come along*, *Pick it up* (cats and small dogs, cradled in his arms; G puts it down), *Into the car*, and *Send it home*. When he gets into a vehicle those that come along jump in too, as long as a seat is free, and get out when he does. One that was told to get in stays in until it is let out from the vehicle's menu. In a van or a pickup they take the free seat in front first, then the back. A motorcycle has no place for them: they run after it, and wait where they lose sight of him. He can look after twelve.

**Fetch.** Throw a tennis ball, a stick, an empty can or a plastic bottle (G, or *Throw something for it* in the menu) and the nearest dog that comes along runs after it, picks it up and brings it back: into his hand when he stands still, otherwise to his feet. It swims for what floats; a can sinks. A cat hunts the thing down and brings it along now and then. Every round lifts his mood and the animal's trust by 1, and after twelve in a row it lies down for a minute. One that was told to stay stays, and nothing happens while he sneaks. Tennis balls lie in the sports shop, on shelves and workbenches; sticks can be picked up under any tree, from the throwing wheel. Glass, stones, grenades and spears are no toys.

**A bed at the base.** The *Pet bed* in the build menu (2 planks, 8 nails, 5 rags) belongs to one animal: *Give it to* on the bed, or *Give it the pet bed here* on the animal. From then on it lives there, sleeps in the bed at night, walks about within a few metres by day, and comes to meet him when he returns. It also jumps on sofas, armchairs and beds, and gets down when you want to sit there. A *Water bowl* (1 scrap metal) is there to drink from, and never has to be filled.

**A dog keeps watch.** It notices the dead from about 25 metres when they move (12 when they stand) and hostile bandits from 30. It growls, and a line says where; within 11 metres it barks, which the dead hear from about 15 metres, but not while he sneaks. The dead and the bandits leave animals alone.

His animals are in his own save (`pets`), and his own game runs them. With friends about it sends five times a second where they are, and the others only draw them. In the console `dog`, `cat`, `dog small` and `cat wild` put one beside him.

## Gestures

Hold Z and a ring opens; the one nearest the cursor is done when the key comes up. A tap on Z does the last one again, or stops what he is at. The first tap ever leaves the ring open for a click.

- **Sit down, lie back.** On the ground, anywhere dry. It counts as a seat: he rests, and can eat, drink, read and play the guitar down there without getting up. Lying down, hands behind his head, calms him and gives back a little sleep; it needs room, and he tips with the slope. Walking off, F or a blow gets him up.
- **Dances.** *Two-step*, *Disco* and *Zeybek*. They lift boredom, sadness and stress, and 1.7 times as fast with a radio on close by or a friend at the guitar. His steps are heard 3 m off.
- **Wave, point, thumb up.** Standing, walking or sitting. He points where the cursor is, in first person up and down as well.

Friends see all of it. With both hands full, in a vehicle or in the water there are no gestures.

## Hands, shoulders and sides

He wears what he owns: two long weapons slung at the shoulders, two one-handed ones at the sides, on keys 1 to 4 and in the boxes bottom right. Spares hang on the garage wall; anywhere else a long weapon with no free place ends up on the ground. A small one goes in the bag, where it weighs something and has no key of its own: drag it from a side into the bag and back, or use the buttons. A knife, a wrench or a crowbar in the bag still counts as a tool he has with him. Fuel lives in jerrycans. A can goes in the left hand, which leaves the right one free for a pistol or a wrench, and it can be poured into a motorcycle or the generator, or tied behind a saddle. Long guns and the bat hang barrel down. Siphoning needs a can within reach. Crates and tyres take both arms.

## Inside and out of sight

A building that hides him from the camera fades as a whole, evenly, to clear glass, and comes back once he is out from behind it. While he rides or drives, so does one that hides the road just ahead. It never shows its rooms that way: those are seen by going in, or through a window or a door. Trees and the things he has built fade as whole objects too. Vehicles always stay solid. Whoever stands behind one, or behind anything else that does not fade, shows as a flat shape: him in amber, friends and his own people in blue, other living people in grey, the dead in red. Only those he could see anyway.

Inside the garage or any shop, the walls on the camera's side drop to a stub, along with the building above and anything standing in front; turning the view swaps which walls are down. What the hero has no line of sight to goes dark, and the living dead there are not drawn until a window or doorway shows them. It works both ways: the dead see in through glass and bare windows. Three boards on a window or a closed shutter block the view. The dark is lifted while riding, in build mode and in the motorcycle screen; first person needs none.

Only the floor he is on shows. What has been put down, lies in a heap, bleeds or walks about on another floor is not drawn, and cannot be clicked, until he goes up or down there. The same goes for storeys and roofs he has built himself. `off()` in `src/sight.js` decides it for everything.

## The map

`map/` covers 29.6 square kilometres of Sarıyer, 9.3 km from west to east: Kumköy and Kilyos, the coast and villages of Gümüşdere and Kısırkaya to the west, the cape and Uzunya to the east, and Demirciköy, with 5,134 buildings, 163 named streets, 123 shops and services and 52 other named places. Streets run where they really do but are drawn wider than life, so a car fits between two parked rows; houses that would stand on them are moved back, typically by 2 m. Roads that lead out are blocked. The game counts metres from the garage; `index.json` holds the turn to true north. Shop sizes, interiors and stock are made up, and so are parked cars and most trees. Demirciköy does hold a weekly market, but where exactly is a guess, and the fire station and the three petrol stations are invented, names included.

A place named on the map is that place in the game: the motocross track has jumps, a start gate and a stand, the castle has walls and towers, the riding schools have arenas, the beaches have parasols and bars. The names and positions are real, the layouts are not.

`tools/map/` rebuilds it: the bake scripts read Overture Maps and Terrain Tiles for Sarıyer and its neighbours, `fit.py <bake> <fit> AREA` widens the streets and clears them of buildings, `clip.py <fit> map Sarıyer AREA` cuts the area, `kilyos.py map` puts back local businesses the first pass filtered out, and `places.py map` lays out the named places. `plots.py <in> <out>` then decides what each building is (villa in a compound, village house, block, school, clinic, hotel), gives it a plot with walls or hedges and a level to stand on, and lays pavements and paths. `stations.py map` adds the petrol stations; it runs once on a finished map. Last come `overlap.py map`, which walls up the few homes that share their ground with the house next door, and `gates.py map`, which opens a gate in every yard walled in on all sides; both can be run again. AREA is a ring of corners in metres east and north of the garage, currently `-6200,1400 3060,1400 3060,-1750 -1450,-1750 -1650,-2100 -3400,-2100 -4300,-1850 -5300,-1500 -6200,-1200`.

Map data © OpenStreetMap contributors (ODbL) and Overture Maps Foundation. Heights: Terrain Tiles on AWS. The same credit is shown on the map screen.

## Sounds

`sfx/` holds recordings made with ElevenLabs (elevenlabs.io) on its free plan: voices of the dead, blows, grunts, footsteps, guns, doors, gates, glass, the shutter, fences, car alarm, hammer, axe and falling trees so far. As its help page has it, that plan asks for a visible credit, which the opening screen carries, and does not cover commercial use. Everything else is synthesised in `audio.js`, thunder and dripping water too.

Things sound like what they are made of. A guitar swung at a head rings all its strings, a frying pan is a bell, a bat knocks, a blade sings, a car door drums. It goes for what is hit as well, for what is dropped, thrown or set down, for cupboards and drawers, and for cartridge cases.

Every sound that has a place is heard from there: `snd.by(thing).play(...)` for one sound, `snd.put(place, () => ...)` for several, and everything that goes through `near()` in `main.js`. `ears.js` turns the place into left and right, and into how much a wall, another floor or the distance takes away. Without a place a sound is his own. Halls, the garage and stairwells echo. Weather and the voices of the hour go through a volume of their own (`amb`), which drops when one of the dead is near; the dead themselves are never muffled below what can be heard.

`tools/sounds.json` lists all 70 takes with their wording. A take can name the piece to cut out of it (`at`, in seconds) and how much to raise its quiet parts (`lift`). To add more, make a take, save it as `<id>.mp3` and run `python3 tools/cutsounds.py <folder>` (needs numpy and ffmpeg): it cuts and levels the pieces and writes `src/samples.js`. Takes can come in several lots; what is there already stays.

To add a structure, add a row to `build.js` and a function of the same name to `pieces.js` that returns its parts in building order. Construction, damage, repair and the menu follow from those. How many come to a noise is in `noise()` and `director()` in `horde.js`.
