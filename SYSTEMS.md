# Rampage Road (formerly Driftless Drive): how the systems work

Working notes for whoever picks this up next (including me after a context reset). Read this before touching the game.
Keep it current: when a system changes, update its section here in the same step.
Then copy it to the GitHub clone `/home/user/driftless-drive-repo` (branch `systems-notes`), commit and push.

## The basics

- V66: the game is called Rampage Road (title, menu heading, bank/mall/speedway names). Internal ids, room names and dd-* storage
  keys keep their old names on purpose, so saves and rooms carry over.

- **The game is one file**: `/home/user/driftless-drive/index.html` (~5,000 lines, ~450 KB). It is an HTML *fragment*: no `<html>/<head>/<body>`.
  three.js r128 from cdnjs, then one inline IIFE `<script>` with everything in it.
- **Published as** the artifact `https://claude.ai/artifact/CzE8DajCvedNAxTnHXTf1P`. Publish with the Artifact tool, `url` set to that link and
  `file_path` the index.html. Capabilities are carried forward automatically (room, user, db laps rules); don't pass `capabilities`.
  Small edits: `edits` on the publish call. Big ones: python patch script, then publish.
- **The user wants**: ship after every step, keep things playable on phones (touch buttons) and with a controller, multiplayer kept in sync.

## Two copies of the game

- **Source of truth:** the claude.ai artifact, built from `/home/user/driftless-drive/index.html` in the Claude session that writes
  these notes. Multiplayer there uses the artifact `room` capability (`claude.use('room')`, presence).
- **GitHub copy:** `mehb4903-jpg/driftless-drive` (`index.html` + `README.md`) is a standalone conversion made by a separate Claude
  session ("Export 3D game to HTML"). It swaps the room for PeerJS (WebRTC, `#room=` links) and is a full HTML document. It trails the
  artifact by a version or so, and that session also commits its own fixes there. Treat the two files as related, not identical.
- These notes describe the artifact version; everything except the networking layer applies to both.

## How to edit safely (learned the hard way)

- Pitfalls, short list: boot-time code must not touch a `const`/`let` declared later in the file (TDZ); never end an inserted
  fragment with a `//` comment when code follows on the same line; check a name is free before adding it (BK/BNK, gAt/gravAt, T as
  a local, `ar` in presence); `store()` only returns objects.

- Patch with python scripts in the scratchpad: `rep(old, new)` that asserts the anchor occurs exactly once, collect failures, write only
  if none failed. Anchors with `›`, `“`, `·` etc are real Unicode characters in the file, not `\u` escapes.
- **Never put a `//` comment on a line that continues afterwards.** A comment added at the end of a replacement swallows the rest of that
  line (`});`, a closing brace). This broke the build four or five times.
- **TDZ**: `setCar()` and the POI builders run at boot, before later `const`s are initialised. State that boot-time code touches must be
  declared early. There is a block "looks and kit you have bought" just before `let PARK = null, RIDE = null, walker = null` for this.
  `POSE` is declared there too. Builders that run at POI-build time (bMall, bBank, gasShop, bStation) may only use consts defined
  above them in the file (`GS`, `BNK`, `SHOPDEF`, `MALLI`, `BANKI` are placed accordingly). `makePerson`/`lookOf` are defined later:
  create people lazily at runtime (first frame you are near), never at build time.
- Name clashes: `BK` is the big-map scale. The bank object is `BNK`. `gAt` is the road-height cache; gravity is `gravAt`.
- Check after every patch: `bash /tmp/claude-0/-home-user/d920d492-d96f-500b-b07e-2e345c0fe66f/scratchpad/chk.sh` (extracts the script,
  `node --check`), then `boot.js` (headless load, prints page errors, `drive: true` if `window.__drive` exists).
- Rollback copies: `scratchpad/index.vNN.html` = the file as it was before version NN+1 work.

## Testing

- Playwright + swiftshader. Route `**/three.min.js` to `scratchpad/three.min.js`, abort Google Fonts. Click `#go` to start.
- `window.__drive` exposes almost everything (P, inp, sim(secs) = fixed steps without reading input, tick(dt) = one full frame incl.
  readInput/camera/HUD, setCar, unlock, travelTo(POI), POI, CITY, ACT, NET, GUN, HACK, H, BNK, GS, SHOPS, MONEY, ... grep the line
  `window.__drive = {`). `DTMAX.paused = true` stops the real frame loop while you script.
- Headless frames are slow (~4 fps): real-time things (setTimeout fades, hold-to-prone, pedestrians on the wall clock) need waits.
- Camera: fireGun shoots along the camera ray. After teleporting the player, `tick(0.001)` before aiming or the shot misses.
- Two-player: `scratchpad/mp2.js` has a mock room + virtual clock (`open(b, name)`, `run(A, B, secs)`). Copy its head into new tests.
- Bash commands time out at ~120 s: long tests go in the background or get split.

## World and regions

- Square island, flat city 20x20 blocks: `CITY.E = 1200`, block pitch `CITY.P = 120`, roads on lines `k*120 - 1200`, kerb at 8 m into
  a block, buildings start >= 11 m in. Central avenue at x = 0. `inCity(x, z, margin)`. `CITY.boxes[bi*20+bj]` = building boxes
  `[x0,x1,z0,z1,top]`. `BOXES` = other solid boxes (POIs, mall/bank walls; optional 6th value = bottom). `SOLIDS` = circles `[x,z,r,top]`.
- Reserved blocks: `CITY_RES` (bank [8,12], mall [12,8], police [11,9], city, park, diner [10,5], dealer, barn, observatory, trap, lookout).
- Far-off regions in the same coordinate space: Moon x 12000..36000 (`onMoon`), open space x > 36000 (`inSpace`, SPC), indoor regions
  x < -12000 (`inMall(x)` = any indoors; `inBank(x,z)` = z > 300). `regionOf(o)` returns 'out' | 'mall' | 'bank'.
  `terrainH` returns MALLI.y (60) for x < -12000.
- POIs: `defs` list in the POI IIFE (`['id', 'Name', 'blk'|'road'|'abs'|'fix'|'air', where, findRadius, builder]`). Builders get
  `(p, b, ln, gl)` = POI, body GB, line GB, glow GB; signs via `mallSign(text, w, h, bg, fg)` added to `p.grp`.

## Player, vehicles, on foot

- `P` = player state, `CAR` = current vehicle def from `CARS` (or `FOOTCAR`). `setCar(i)`, `toggleFoot()`/`getOut()`/`getIn()`, `PARK` =
  parked car while on foot. `stepPlayer` -> `stepFoot`/`stepUfo`/`stepHeli`/`stepSpace` or car physics. Fixed step `H_STEP`.
- Health: `HP` (vehicle), `PH` (person), `ARM.v` armour (soaks 70% on foot). `damage(d)`. Down on foot: respawn beside PARK after 10 s.
- Easter egg: names King Rello / Lil Marz (`EGGS`, `eggKey(name)`) make the on-foot model `buildClassic()`: the porch `sitMan` figure
  box for box, stood up and scaled 0.79, with the walker's rig. Passed as `fit.egg` into `makeCar('walker', ...)`.
- Stance `POSE.v` 0/1/2 (stand/crouch/prone): Ctrl tap/hold, touch `tFC`, pad D-pad down. `poseKey(down)`, `poseTick`, `stancePose`.
  Affects speed, camera height, muzzle height, spread, and NPC hit chance (`t.low`). Sent as presence `cr`.
- Camera: `updateCamera`; indoors/city it is pulled in front of walls by `camWalls()`/`camHits()`.

## Weapons

- `GUNS` index: 0 pistol, 1 SMG, 2 shotgun, 3 rifle, 4 fists (melee), 5 revolver, 6 micro SMG, 7 sawed-off, 8 assault rifle, 9 bazooka.
  `GUNSLOT` maps number keys 1..0. `OWN` = owned set (0-4 free). `GM` = box models per gun (index 4 empty). `gunMesh(i, view, att)`.
- `fireGun()`: melee -> `punch()`; rocket -> `launchRocket()`; else hitscan against target list `tg` (npcs, people via `peopleTargets`,
  remote players with head boxes). Headshot x3 rifle / x2 others. Aim assist pulls 10% toward targets inside a 12 degree cone.
- Attachments `ATT[gun] = {dot,long,supp,ext,grip,laser,fin}`, `ATTOWN`, `magOf(i)`, `refreshGuns()`, `laserFrame()`. Others see the
  gun in your hand with its parts: presence `ga` = `gaKey(i)`, rebuilt on their side by `remoteGunAtt(r, s)`. Scope overlay `#scope`
  (rifle or long scope), red dot overlay `#rdot` (first person + dot). `GUN.scoped`, `GUN.rdot`.
- Rockets/explosions: `ROCKETS`, `stepRockets`, `explode(x,y,z,mine)` (damages everyone in 7 m, shared via presence `bx`).

## People (NPCs)

- Pedestrians: pure function of the shared clock, `pedAt(bi,bj,k,t,o)`, 7 per block on the sidewalk loop (inset 9.7). Drawn near you
  (`PEOPLE.vis`). Hidden while an actor with the same src exists or `PEOPLE.hide`.
- Actors (`ACT`): people this client runs, shared to others via presence `ac` (rendered there as `REMA`). `spawnActor(src, x,y,z, yaw, seed,
  opts)`; states st 0 fight, 1 flee, 2 dead, 3 calm. `stepActor`, `hurtActor`, `hitPerson`, `peopleTargets(tg, R)`. Options: gun, hp, dmg,
  acc, slow, cop, wpn ('ar'|'sg'), cdm, heist, guard, police, look, tgt. Other players damage our actors via presence `adm`.
- Traffic: shared deterministic sim (`TR`, `trStep`, rail cars), bodies near you (`npcs`, `makeNpc`). Each car has a driver `n.drv`;
  shooting a car on foot -> `exitDriver(n)` -> driver actor fights. Car modes: 0 rail, 1 chase, 2 return, 4-6 beam/fall/wreck, 7 puppet, 8 abandoned.
- Cops: `copStep(a, t, dt)` = shared logic for any `a.cop` actor (LOS check `canSee`, bursts/shotgun, follow through doors via
  `copDoor(region, from)`, catch-up teleport for mall cops). `copShot`.
  - Mall police: `mallAlarm()` on gunfire in the mall; 4 officers rise from the fountain (120 hp, full strength).
  - Bank job police: `spawnPolice(n, where, tag)`, 70 hp, cdm 0.4 acc 0.55.
  - Bank guards: 40 hp, dmg 7, acc 0.6.

## Police and wanted stars

- `WANTED = { lv 0-3, last {x,z}, seenT, clearT, dispT }`. `wantedAtLeast(n)` (ignored indoors/space/moon/while down), `wantedSeen()`
  (refresh last-seen), `clearWanted(quiet)` (also on going down), `crimeKill(a)`.
- Running people over (`RUNHIT.t` set with MYHIT in the two car-hit paths): `crimeKill` counts kills in `WANTED.runs`; only 3 inside
  15 s give 1 star. Other civilian kills still give 1 star.
- Crimes: gunfire `witnessed(x,z)` (officer LOS within 70 m, any officer within 40 m, or within 110 m of the station) -> 1; killing a
  civilian -> 1; till/safe/ATM -> 1; hitting an officer, a police car, or the cashier -> 2; killing an officer -> lv+1 (min 2).
  "Was it me" detection: `MYHIT = performance.now()` is set by every damage path the player causes (hitPerson, explode, car hits);
  `hurtActor` treats a death within 60 ms as the player's kill.
- Station: `bStation` + `PSTN { x, z, y, offs[6] (idle officers, made lazily, `o.out` when deployed as actor 'so'+k), bays[4], box }`.
  Idle officers are targets (`pp.off`) -> `activateOfficer(o)`.
- Police cars `PCARS` (`newPcar`, `makePoliceCar` = white sedan + 'police' livery + light bar + POLICE text). States: parked, board
  (waiting for officers), drive, stop, wreck, gone. Crew count `c.crew` (officers inside are not actors). `stepPcar`: grid navigation
  `navPoint` (street lines `roadLine`), top speed `PC_MAX` = 85 km/h, unstick by reversing, bump/run over the player, `unloadCar` near you,
  officers re-board (`a.task = 'board'`, `boardStep`) if you drive off. `dmgPoliceCar` (160 hp).
- `dispatch()` runs at once on the first star, then every 2.5 s while live units < stars: station car + idle officers only if the
  station is within 320 m, else a patrol car (`patrol: true`, crew aboard) spawned 150-210 m away out of sight (max stars + 2), so the
  first unit reaches the scene in about 8-12 s (tested 7.8 s).
- Police actors: `policeOpts(lv, k)` (cop + police flags; 90 hp; damage/aim scale with stars). In `copStep`: stand down at 0 stars,
  board task, report sightings, and when they cannot see you they walk to `WANTED.last` instead of tracking you.
- Cop bubbles (V56): every active officer and crewed police car finds you inside `CB[lv]` (60/80/100 m) even without line of sight, and
  sees you with line of sight up to 160 m (`stepPcar` seesMe, `copStep`, a bubble pass in policeFrame). Each sighting calls wantedSeen().
- Losing them: `WANTED.crimeT` (set by every wantedAtLeast) gives a grace of 15 + 5*lv s, then unseen > `LOSE[lv]` (8/12/16 s) clears
  the stars. The old last-seen circle (`WR`) is no longer used for clearing. 20 s after clearing, units
  out of your way reset (station cars teleport home, patrols removed, officers back at their posts).
- Map: `policeBlips(g, k)` (cop dots, car squares, and a red bubble circle around each active unit while wanted). HUD: `#wanted` shows stars, `.srch` while searching.
- Targeting: aim assist weights cops 3x closer; heli/Blick lock-on gets `copTargets()` (wrappers with `copT`, `hitBy`).
- Shared stars: `wantedLink(now)` links you with the player you ride with (`RIDE`, or whoever sends `rw` = your id). The higher level is
  copied over when it rises; when the partner drops to 0 you clear too. Presence `wl` [lv, lastX, lastZ], `rw` ride target id.
- Multiplayer: police actors go out as normal actors (`ac`, flag q[11]); moving police cars in presence `pc`; others render them
  (`REMPC`) and hide their own parked copy with the same id.

## Money and robbery

- `MONEY.v` (localStorage dd-cash), `addCash(n)`, HUD `#cash`. `dropCash(x,y,z,amt,piles)` -> `CASH` piles, shared via presence `cd`/`cg`.
  Deaths drop cash (people; players drop 25%).
- ATMs (`ATMS`, 18 on sidewalks) -> `tryRob()` -> PIN mini-game `HACK` (`hackKey`, `hackSubmit`, `hackFail`; `HACK.kind` = 'atm' | 'gate' |
  'safe'). Empty for 5 min, shared via presence `at`.
- Gas station (Halfway Diner, `gasShop()` + `GS`): hollow building with a back door (`GS.back`), cashier hold-up by aiming a gun (6 s),
  safe in the back room = $420 (`crackSafe`/`safeCracked`). Security camera `GS.cam` over the door: `camLive()`; cover it (`coverCam`, prompt
  `#camP`) or shoot it (`camShot`, target `pp.cam`). A robbery seen by a live camera = 1 star at once (`robbed()`); otherwise the cashier
  starts a 15 s report timer (`GS.report`). One punch knocks him out (`cashierHit`, melee) and cancels it; a bullet kills him (2 stars only
  if the camera is live). Shooting the camera sends him running for the back door (`GS.flee`); if he gets out he reports you (1 star) and is
  gone until restock. Timers (till, safe, camera broken, camera covered) shared via presence `gs` [reg, safe, camBroke, camCover].
- Bank job (`H`, `heistFrame`, `startHeist`, `heistStage`): ring outside Rampage Savings, 10 s lobby, stages 1 guards, 2 gate keypad,
  3 drill (100 s, runs while crew is inside), crew members who go down come back up at the bank doors, 4 pallets, 5 drop-off at (360,-120), 6 done ($15,000 split), 7 failed (12 min).
  Lowest crew id runs it and broadcasts `hs`; lobby via `hl`; non-leader gate hack via `hk`; closed-until via `bk`. Interior at BANKI.

## Mall and shops

- Mall interior at MALLI; doors via `mallGo(inside)`. V99 layout table `MALLP` (defined beside MALLI, so the builders can use it):
  - two halls 16 m wide at x = X -/+ 26 (`MALLP.halls`), from `n0` (Z-81) to `s0` (Z+81);
  - 24 units of 18 x 22 m in `MALLP.units` (`{n, r, k, hx, sd, z0, zm}`): rows r 0-1 on hall A's west/east side, 2-3 on hall B's, k 0-2 north of the atrium, 3-5 south;
  - the atrium between the halls (x X-18..X+18, z Z-15..Z+15, roof 14 m, skylight): the fountain at `MALLP.fount` (the mall police rise from it), four food-court tables kept 7 m clear of the cops' 4.1 m rising ring;
  - the casino across the north end, `MALLP.cas` (x X-52..X+52, z Z-141..Z-81), entered through an 8 m arch at each hall's north end; a carpeted shell with chandeliers and the cashier's cage, tables to come;
  - a corridor along the south end joining both halls, the exit at `MALLP.door` (trigger radius 2.3), arrivals at `MALLP.entry` (5.9 m from it).
  - Meshes: one per hall (with its units and their shop props), one for the atrium, corridor and casino, each with a glow mesh.
- Shops in `SHOPDEF`, keyed by unit: guns 3, mods 4, clothes 9, shoes 10, decals 15, tune 16, furn 21 (V99 renumbering; the rest are TO LET). `shopProps(b, gl, n, def)` reads the unit from `MALLP.units[n]`; keepers made
  lazily in `shopBuild()`. Menu: `openShop`, `drawShop`, `shopStock(def, cat)` returning rows `{name, right, blurb, dim, buy}`.
  - Iron Works: guns, rockets, armour. Threads/Sole Search: `WEAR` list -> `FIT` outfit -> `rebuildWalker()`.
  - Tactical Bench: `MODS`, `FINS`, on the gun in hand. Wrap City: `DECAL` -> `DEC[carId]` -> `applyLook(model, car, look)`.
  - Torque Shop: `TUNE` -> `UPG[carId]` -> `applyUpg(car)` (accel, vmax, grip, brk, nos). Nitrous: `CAR.nos`, `P.nos`.
  - Shop items apply to `tgtCar()` = parked car or `LASTCAR`.
- Mall police routing (V99): `copStep` in the mall, when the cop cannot see you, heads for the next waypoint from `mallNext(ax, az, tx, tz)`, recomputed every 0.4 s or on arrival.
  - `mallNav()` (built on first use, after the mall exists): 63 nodes (each hall, 1.5 m inside each shopfront, the atrium, the corridor, the casino), linked where `mallClear` finds nothing in between.
  - `mallClear(x0, z0, x1, z1, boxes)`: exact 2D segment test against the mall's tall BOXES plus round SOLIDS of radius >= 1, with 0.6 m clearance. `mallNav().walls` (walls only, 0.05 m) is used for sight.
  - In the mall a cop's `sees` also needs `mallClear` on the walls: `canSee` samples every 1.5 m and saw through 0.5 m walls, so cops chased and shot through them.
  - Playtest: the alarm raised from the far unit of each row and from the casino's far corner brings a cop to you in 15-22 s.
  - V100: the routing is the helper `mallSteer(a, tx, tz, dt, speed)` (caches the waypoint in `a.navT`/`a.navW`). Mall cops use it when they cannot see you; street police (`a.police`) who followed you through the doors use it toward `WANTED.last`.
  - V101: after a door follow, `WANTED.last` is still out on the street, so a street officer whose last-seen spot is in another region sweeps the building towards you at a walk (3.5 m/s) instead of heading for a spot 24 km away. Once an officer's bubble or sight finds you, last-seen is inside again and the normal chase resumes.
  - Playtest (V101, the test no longer moves last-seen for them): you enter after the officers are out on foot and hide in the far unit 0 of hall A, and they find you in about 45 s; you enter while they are still driving, and they find you in 53 s. (The V100 note of 36 s came from a test that moved last-seen to your hiding spot.)
  - Sight walls (`mallNav().walls`) are boxes taller than 2.2 m: you are seen and shot over counters, plinths, tables and the fountain.
- Saved in localStorage: dd-cash, dd-guns, dd-rockets, dd-armour, dd-fit, dd-ward, dd-att, dd-attown, dd-upg, dd-dec.

## Homes and furniture (V54)
- `HDEF` (prices, style, w×d), `HSTY` (colours per style), `HOUSES` (runtime records). Built during the POI pass:
  - Hill plots use POI kind `'hill'` (`a = [x, z]`, height = terrain, levelled by PADS like 'road'/'abs'): hN1 Pine Cabin 250k, hN2 Harbour Lookout 310k (north harbour), hS1 Ridge Lodge 520k, hS2 Cliffside Modern 780k (south harbour).
  - City plots are 'blk' entries in `CITY_RES`: hC1 Brick Townhouse 275k [6,6], hC2 Corner Loft 420k [14,11], hC3 Garden Villa 1.15M [12,14] (pool), pent Skyline Penthouse 2.5M [9,6].
- `houseShell(p, b, gl, id, x, y, z, H, noDoor)`: walls in BOXES, doorway on the +z wall with a door mesh and `doorBox` (in BOXES until owned), floor, roof (gable or flat), ceiling lights, storage crate at the back-left (`h.bin`, a SOLIDS circle). Record: `{id, def, x, z, y, door, bin, in:{x0,x1,z0,z1,y}, doorBox, doorM, grp, pieces, built, noDoor}`. NB: never name a local `T` (it shadows three.js); the wall thickness is `TK`.
- `homeRing` puts the green buy ring + price sign at `h.ring` (`h.ringY`). `bPent`: a 60 m glass tower (BOXES, its top is walkable) with the penthouse shell on the roof (`noDoor`: door never opens). Owned: walking into the lobby doors (`h.lobby`) lifts you up to `h.up`; the lift spot inside (`h.elev`) takes you down (`homeGo`, flash fade).
- State `HOME = { own: Set (dd-homes), inv: {furnId: count} (dd-inv), furn: {houseId: [[t, x, y, z, yaw]]} (dd-furn, relative to h.x/h.z/h.in.y) }`, `saveHome()`. Local to the device, not synced in multiplayer (other players see doors closed).
- `homeFrame(dt)` (in runFrame after policeFrame): builds owned homes within 500 m (`buildHome`: removes doorBox, hides door, rebuilds pieces, greys the ring); sets `HOMEACT` = buy / mine / bin / move (aimed piece within 4.5 m of the player) and the `#homeP` prompt; lobby/lift checks.
- `homeKey()` is first in the F chain (and gamepad D-pad up): place / buy / open storage / pick up. `homeStore()` = B key / gamepad Y: store the aimed piece or the one being moved.
- Furniture: `FURN` catalogue (21 pieces, `{id, name, cat, price, w, d, h, build(b), solid}`, GB boxes centred, front -z), `fgeo(id)` caches geometry. Placed pieces: mesh in `h.grp` with `userData.pc`, plus a SOLIDS circle (not rugs). `addPiece` / `dropPiece` / `saveFurn`.
- Furniture shop = `SHOPDEF[7]` Home & Co ('furn'), stock from `furnStock(cat)` (adds to HOME.inv). Showroom pieces drawn in shopBuild. Storage menu: `binShop(h)` opens a fake shop `{bin:true, h, def:{id:'bin'}}`; shopFrame does not auto-close `bin` shops; `binStock` rows start placing.
- Placement (3008-style, yaw only): `PLACE = {on, t, yaw, h, ghost, from, ok, x, y, z}`; `placeFrame` raycasts from the camera along the aim (`aimRay`, far 16) against `h.grp`: a hit face with normal.y > 0.6 stacks on top, else the floor plane. Position clamped inside `h.in` with the rotated half extents; ok only if near the aim point, < 8 m from the player, under the ceiling. Ghost translucent, red when not ok. Rotate: Q/E (Shift fine), wheel / ⟲⟳ buttons / LB RB 15°. Place: click, F, gamepad A, Place button. Cancel: Esc, gamepad B (puts a moved piece back). While placing, firing and Q/E roll are suppressed.
- Test: scratchpad `home.js` (buy, walk in, shop, storage, place, stack, lift, reload) and `home2.js` (stack, B store, screenshots). Seed localStorage dd-homes/dd-inv/dd-furn then reload to skip buying.

## Waterfall bunker, map table, orbital strike (V55-V56)
- Bunker = home id 'bunk' ($2M) in `HDEF`, POI kind 'hill' at (830, 2000), builder `bBunker` (rock face, waterfall planes with a scrolling
  canvas texture `BUNK.wtex`, plunge pool, steel shutter `BUNK.shut`/`shutBox` until owned) + `bunkInside` (own region `BUNKI` x -24000,
  z -700, y 60; `inBunk(x,z)` = x < -12000 && z < -300; excluded from mall map/alarm/label). Its HOUSES record has `onOwn` (opens the
  shutter), `noDoor`, furniture bounds = the hall. `bunkFrame`: walking or driving into the mouth (`BUNK.mouth`) when owned -> `bunkGo(true)`
  (lands in the garage, keeps car speed); x < BUNKI.x - 42 in the garage tunnel -> `bunkGo(false)` (out through the falls).
- Map table: `holoBuild()` (lazy, first visit): terrain grid 96x96 from terrainH, CITY.boxes, road line, POI pins with sprite labels
  (`holoLabel`), a Moon sphere orbiting above; `holoFrame` rotates it and draws remote players and strike zones live.
- Satellite room: `SAT.own` (dd-sat), $3M at the green ring `BUNK.satRing` (HOMEACT 'sat'), `satOpen()` (run from bunkFrame once) opens
  the door. Console `BUNK.con` (HOMEACT 'orb') -> `orbOpen()`: #orb overlay with `orbDraw()` (drawMap with `MAPW = true` forces the world
  map), click/tap aims, WASD/arrows/stick move (900 m/s), Enter/A/Fire button = `orbFire()` ($200k, one pending at a time, max 8 zones).
  Gamepad handled by `orbPad` from the input function; keyboard branch at the top of keydown.
- Strikes: `STRIKES` [{key, x, z, t0, mine, st 0 pending/1 hit, gy, cr, rem, deco, fx, fires, beam}], `addStrike(x,z,t0,mine)`,
  impact 5 s after firing (`OS_DELAY`), radius `OSR` 240 m (4x4 blocks), lasts `OS_LIFE` 20 min. Shared via presence `os` [[x,z,t0]]
  (`netOs`), merged in `strikeFrame`. `strikeHit(s, fresh)`: removes CITY.boxes/BOXES/SOLIDS touching the circle (restored by
  `strikeEnd`), builds the crater mesh + ejecta rubble + fires; when fresh: flash `#nflash`, shake, mushroom fx (ball/stem/cap/ring/beam),
  kills you, npcs, actors, peds and police cars inside.
- Crater: `craterAt(x,z)` (bowl 28 m deep to r 200, a 5 m lip near r 210, blends back to the old ground by r 240). `groundAt` returns it
  first when `CRN` > 0; `inWater` ignores it. The shader patch `nukeMat(m)` (uniform `NZ` vec4[8] = x, z, r, gy) discards every fragment
  inside a zone for propMat, glowMat, fireMat, terrainMat, roadMat, lineMat, the sea, SIGMAT, parked cars and `nzDepth` (shadow depth,
  assigned as customDepthMaterial by a 2 s sweep). Chunk trees inside a zone stop colliding (`nzIn`).
- V57 fixes: sea-level clamps in car physics, on foot, traffic and the bail-out check go through `lowG(g, x, z, floor)`, which skips the
  clamp inside a crater (the floor is about -20 m, below the sea). `nzNear(s)` gives every landmark mesh near a strike (POI groups, and
  static scene meshes whose bounds fall in the zone) a cloned material run through `nukeMat`, so buildings with their own materials (the
  police station) vanish too; `nukeMat` marks materials with `userData.nz` and the shadow sweep covers any marked material. Police cars
  wrecked by a strike drop to the crater floor; desk officers inside a zone are hidden and never dispatched.
- Satellite save: `store()` only returns objects, so it is saved as `dd-sat = {own: 1}`; the old plain `1` is still read.
- Tests: scratchpad `bunk.js` (buy, walk in, holo, sat, console, fire, expiry), `bunk2.js` (views), `crat.js` (crater shape, drive in),
  `mpos.js` (strike reaches player 2 and kills them), `want.js` (run-overs, response time, bubbles).

## Lunar station and ore mining (V58)
- `buildLunar()` (runs at boot) picks the flattest spot near the landing site (5x5 samples of moonH over the footprint), builds a slab
  (BOXES, walkable), a hab module, a dome, solar panels, a mast with a blinking light, the ore exchange (`LSTN.sell`) and the drill rack
  (`LSTN.rack`, both with green rings). 40 ore nodes `ORES` [{i, x, z, y, g, sol, minedT, mine}] are scattered 45-425 m around it (seeded).
- `MINE = {own, carry}` saved as dd-mine (object), plus runtime `tool` (drill equipped) and `game`. The drill is free at the rack;
  `drillToggle()` = Y key, D-pad down (edge 13), or the #drillB button. Picking a gun (`setGun`) puts it away. The drill model is
  `DRILLGEO`, shown in the gun hand by `showDrill(model, on)` (local and remote, presence `tl`); guns are hidden while it is out
  (showGun(model, -1)), and firing is blocked.
- Mining (`mineStart`): exactly 5 s; a needle sweeps the bar, `mineStrike()` (F/Space/Enter/X, click or tap the canvas, the Strike
  button, gamepad A/X/RT) counts a hit inside the green zone (V59, easier: zone 36% wide shrinking 2% per hit, 4% grace either side,
  needle speed 0.55 +0.12 per hit); 3 hits by 5 s = +1 ore (max 10 carried). Esc or B cancels. Input is frozen
  while mining (input function and keydown branches). Mined nodes return after `ORE_BACK` (4 min); shared via presence `om` [[i, t]].
- Selling: `sellOre()` at the exchange ring, $1,000 each. `moonFrame` sets `MOONACT` (sell / drill / mine / hint) and the #moonP prompt;
  `moonKey()` is in the F and D-pad-up chains after homeKey.

## TVs and sitting (V58)
- Furniture with a `screen` {w, h, y, z} plays video: 'tv' (TV and stand) and the new 'bigtv' (Big-screen TV, $3,500).
- One YouTube embed `#tvFrame` (960x540, under the HUD, pointer-events none) plays the uploads playlist of Joe Bart VODs (@joebartvod,
  playlist `UU-lfGGqb5hHLBqVnVnWyrsw`). It is drawn over the nearest screen in the home you are in with a CSS matrix3d from `homog()`
  (four projected corners); hidden when the screen faces away or you leave. It is driven by postMessage commands (`tvCmd`: playVideo,
  pauseVideo, seekTo, setVolume, mute, unMute, nextVideo) after a 'listening' handshake; it answers with initialDelivery / infoDelivery /
  onStateChange (`TVP.cur, dur, state, title`). The iframe needs a referrer (referrerpolicy, origin param) or YouTube shows a configuration
  error; from file:// it always fails. Volume falls off with distance (`TVP.vol` x falloff, sent every 0.3 s). Headless Chromium cannot
  decode the video, so only the handshake is testable here.
- Sitting: seats are `SEATS` (sofa, armchair, beanbag, stool); standing near one gives HOMEACT 'sit' -> `sitDown(h, pc)` (SIT state,
  crouch pose, faces the seat's front, stepPlayer holds you there). `standUp()` on F, Esc, WASD, Space, gamepad B or the button.
- Remote #tvRemote (bottom left, while sitting): restart, -30s, play/pause, +30s, next, a seek slider, go-to-time (h:mm:ss), mute,
  volume. Keys: arrows seek/volume, K or P pause, N next, R restart, M mute. Gamepad (`tvPad`): A pause, X next, Y restart, LB/RB
  -/+30 s, D-pad left/right -/+10 s, up/down volume, B stand. TV and sitting are local to each device.

## El Blick and freeze missiles on people (V64)
- Lock-on (`copTargets`) now offers every hostile actor: `a.cop || a.gun || a.st === 0 || a.guard || a.atk` (was police only). Their
  wrapper `hitBy(oil)` -> `actorHitBy(a, oil)`. Unguided missiles/oil that pass within 1.8 m of an actor also hit it.
- El Blick -> `a.bleed` {t 5 s}: `actorFx` drains 30% of max hp over 5 s (BLEED_T, BLEED_F, the same rule as the player bleed in the
  standalone copy), caps their speed at walking x0.8 (BLEED_SLOW), spurts blood from the hit (`bloodSpurt`, falling droplets) and leaves
  a drip trail (`bloodDrip`, 40 pooled ground decals, `bloodFrame`). Bleeding out counts as your kill (MYHIT -> crimeKill rules).
- Freeze missile -> `a.frozen = FREEZE_T` + 20 damage: `actorFx` returns true so `stepActor` skips moving and shooting; an ice block
  (`a.ice`, removed in dropActor) sits on them. They can still be shot.
- Police cars: freeze missile sets `c.frozen` (stepPcar returns early, no driving, no unloading, ice box on the car); El Blick unchanged.
- Shared (V65): each `ac` entry has a 13th number, fx bits (1 frozen, 2 bleeding); other players' games draw the ice block and the
  blood spurts/drips for that person (`remoteFx(e, dt)`, removed when the entry goes). Each `pc` entry has a 7th number, 1 = frozen
  (`carIce(e, on)` on REMPC). The truck's `ak` may carry an 8th number, how it was stopped (1 freeze, 2 El Blick, 3 damage); receivers
  set ATK.fx so they see the ice or the spin. Older 7-number `ak` arrays are still accepted. Test: scratchpad `fxsync.js`.
- Test: scratchpad `bleed.js` (Hellhound oil on an armed NPC: 100 -> 70 hp over 5 s, ~2 m/s; heli freeze: stands still in ice; frozen police car).

## Armored truck heist (V60)
- Schedule from the shared clock, nothing sent: run id `R = floor((NET.now() - ATK.base) / ATK_P)` (8 min), `ATK.base` is 0 except for
  the test hook `atkStartNow(k)`. The truck drives for `ATK_DRIVE` (4 min) on `atkRoute(R)` (a rectangle of city street lines picked
  from R) at `ATK_V` 11 m/s; `atkPos(t)` gives the right-hand-lane position with rounded corners. It is NOT a TR rail slot: TR cars stop
  at lights and turn at random, the truck must not; it is just as deterministic. Traffic treats it as a blocker (blk in updateNpcs).
- Model `atkModel()`: boxy steel body, gold stripe, barred side windows, two rear door pivots (`ATK.doors`), ice box, 6 bag meshes,
  the drop-off ring + flag (`ATK.dropM`). Collision: two SOLIDS circles (`ATK.sol`) moved every frame (parked far away when hidden).
- Hits: `ATK.tg` wrapper in `copTargets()` (missile and El Blick lock-on, `hitBy(oil)`), gun target `{atk:1}` in fireGun, bazooka
  blasts in `explode` (V61: any blast within BOOMR + 3 m stops it in one shot), ramming (speed > 5 within 4.2 m, uses last frame's speed because the collision slows the car first).
  `atkHit(d, kind)`: 600 hp; a freeze missile or El Blick stops it at once, damage stops it at 0 hp. `atkStopNow` -> `ATK.myStop`, 2 stars.
- Shared state (presence `ak` = [R, flags, bags, stopX, stopZ, stopYaw*100, stopTime], sent only while you have flags or a stop;
  parsed only if 7 numbers). Every client merges: earliest stop wins (ties by id), doors open if anyone has flag 2, bags taken = union of
  bag masks, job done if anyone has flag 16. The stopper's game spawns the 2 guards (`a.atk = true`; actors sync as usual).
- Flags: 1 hit, 2 cracked the doors, 4 killed a guard (`crimeKill` -> also 2 stars), 8 took a bag, 16 delivered.
- Doors: prompt #atkP 'Crack the doors' (F / D-pad up / tap) within 2.6 m of the rear -> `ATK.game` 3-dial pin game on canvas #atkCv
  (3 pins per dial, needle sweeps, press F/Space/Enter/X/click/tap/A/X/RT, Esc/B cancels). V63 forgiving: window +-0.62 rad (drawn
  +-0.5), needle 1.5 rad/s (+3% per pin, +0.12 per dial), next pin at least half a turn away, 5 misses fail, 60 s limit.
  Win -> flag 2, 3 stars. Fail -> `ATK.lock` 15 s, 3 stars, a unit dispatched at once.
- Bags: walk over one (1.5 m) -> `atkGrab(i)`; carried bags show on your back (`bagOn`) and on remote players (from their `ak` mask).
- Delivery: `ATK_DROP` beside the road at z 1750 (south of the city, on the map once the doors are open). Carrying a bag there with
  0 stars -> `atkDeliver()` (flag 16) -> job done for everyone. Job = first bag delivered.
- Payout: each client pays itself $65,000 (`ATK_PAY`) when the job is done and its own flags are non-zero, once per run:
  `ATK.paid` / dd-atk {run}. Uninvolved players get nothing. Run over at 470 s ("The truck's been recovered").
- HUD #atkHud (time left / stopped / bags), map/minimap `atkBlips` (flashing gold square, TRUCK DROP), toast when a run starts.
- Test hooks: `atkStartNow(k)`, `atkHit`, `ATK.tg.hitBy(oil)`, `atkKey`, `atkPress`, `atkWin`, `atkFail`, `atkGrab(i)`, `atkDeliver`,
  `atkPos`, `ATK_DROP`, `hurtActor`. Tests: scratchpad `atk1.js` (solo), `atk3.js` (3 players: 2 involved get 65k, 1 gets 0).
- V62 lock-on fixes: the truck's own SOLIDS circles blocked `canSee`, so missile/El Blick lock-on never held; the lock check now aims
  at `y + 3.9` (over the roof) for `ATK.tg`. Guided hits on the truck trigger within 4.5 m; unguided missiles/oil that pass within
  4.2 m also hit it. On-foot aim assist counts the truck like a cop (`t.atk`), and for the bazooka the assist pull is 100% (the rocket
  flies straight at the assisted target; guns keep the 10% pull). Test: scratchpad `atklock.js` (heli freeze, Hellhound oil, bazooka).
- Pitfalls met here: `ar` was already the armour presence key (so `ak`); a stop is set in `ATK.myStop` immediately but `ATK.stop` only
  next frame, so guards against repeat hits must check both.

## Saucer beam on players and wrecks (V67)
- Beam on a player: the saucer names its target in presence `beam` {targetId, point, strength 2}. The victim's own client does the pulling in `netBeamPull`: a spring of 9 with damping 4.5, clamped at ±130, plus gravity cancel. The hold point is never lower than ground + 1.4, so the car always loses traction.
- Holding a target: the saucer grabs within 6.5 m horizontally when 0.5 m or more above them. It keeps the lock out to 45 m.
- While held (`NET.wasPulled`): all drive, fly and run inputs are zeroed in `runFrame`, and `getOut` is refused. `stepFoot` also calls `netBeamPull`, so people on foot are lifted too, with their walking steer skipped.
- Both players need the new version, because the victim's client does the pulling.
- Wrecked car (`damage` → `wreckOut`): you're forced out with `getOut(true)` at 30 health, prone (POSE 2), and stars are kept. The car stays as `PARK.wreck` and smokes.
- New car: `HP.carT` counts 10 s and the `#wreck.mini` banner shows the countdown. After that, Z (`getIn`) moves the same model to where you stand at full health and enters it with `enterPark`. Indoors and mid-air are refused, and the Garage is blocked during the countdown.
- Still kills outright: damage of 5000 or more (orbital strike), and wrecks in space.
- Dying on foot is unchanged.
- Backup before the graphics overhaul: `backups/rampage-road-v67-before-graphics.html` (artifact Version 67).

## Ultra graphics (V68)
- **Quality flag and switching:** `GFXQ` / `ULTRA` is read once at boot from localStorage `dd-gfx` ('ultra' by default, or 'classic'). The top-bar **Graphics** button (`#bGfx`) flips it and reloads.
- **Classic path:** Classic is exactly the old renderer, materials and models. Every ultra change sits behind `ULTRA`, so later gameplay changes keep working in both modes.
- **Rendering pipeline:**
  - Ultra draws into an offscreen target: `makePost` / `POST`, multisampled on WebGL2, FXAA on WebGL1.
  - The bright pass threshold is `POST.th` (0.9 by day, about 0.66 at night). It feeds a 5-level bloom chain.
  - One composite pass applies the filmic ACES curve, slight saturation and S-curve, vignette and dither.
  - Always draw through `present()`; `__drive.draw` does.
  - `resize()` calls `POST.size()`.
- **Reflections:**
  - `ENVQ` holds a small copy of the sky (sharing `sky.material`) plus a ground disc. It's baked with `PMREMGenerator` into `scene.environment`.
  - `envTick` re-bakes when the sky colours change, checked every 0.5 s.
  - The sky fragment shader ends with `#include <encodings_fragment>`. PMREM renders into RGBE, and without that line everything goes black and white.
- **Materials (`PBR(phong, std)`):**
  - Terrain, props, roads and lines use MeshStandard. Car paint is MeshPhysical with clearcoat.
  - Glass and water are reflective Standard.
  - Walls, ground and roads keep their `envMapIntensity` low, or the scene washes out.
- **Surface detail (`gfxPatch`):**
  - Called from `nukeMat`'s shader hook through `material.userData.gfx`, using the world position `vNW`.
  - 'road': asphalt grain, patches, and wet spots with lower roughness.
  - 'terr': grass mottling, and rock on slopes using derivatives of `vNW`.
  - 'prop': weathering.
  - 'fac': procedural facade on city towers. A window grid of 2.7 m by 3.4 m floors starts above `uYS` + 3.25. It has frames and reflective glass, warm or cool lit windows driven by `GFXU.uNight`, ground-floor shopfront glass, and a darker base.
  - In ultra, `bCity` puts tower bodies in their own `F` builder with `facadeMat`, and skips the old window-band boxes.
- **Smooth cars:**
  - `carParts` sends `SMOOTH` types (sedan, sport, roadster, suv, pickup, muscle) to `smoothCar`. Everything else, and Classic mode, uses `carPartsC` (the old builder).
  - `smoothCar` lofts rounded cross-sections along z: raked windscreen, crowned roof, tumblehome cabin, wheel arches raised into the sills, rounded nose and tail caps. Glass is its own geometry when `sepGlass`, with a dash and seats for the cockpit view.
  - It reuses the classic wheel positions and `halfLen`, so physics, hit boxes and multiplayer are unchanged.
  - The `lo` flag gives a light version for the 300 instanced parked cars.
  - `wheel()` in ultra builds a tread, a sidewall, a dark rim well, a hub and 5 spokes.
- **V69 additions:**
  - **FPS readout:** `#fps`, under the minimap, also showing the quality level.
  - **Auto step-down:** if Ultra still runs under 25 fps for 4 s at the lowest pixel ratio, `POST.lvl` turns glow off, then drops to 1024 shadows, then turns the effects off. Each step shows a toast.
  - **Graphics switch:** refuses with a toast when storage can't save the setting.
  - **Env re-bakes:** at most every 3 s unless the sky jumps.
  - **Model fixes:** the Jet Roadster gets its pods and nozzle back, and the Hellhound gets its red rocker stripe. The parked-car LOD is lighter.
  - **Testing:** headless tests must start with `document.getElementById('go').click()` inside `evaluate`. Playwright's `click()` times out because Ultra frames are slow on swiftshader.
- **Budget:** about 1.4M triangles in the city view (shadow pass included), against about 0.68M classic.
- **Backup of the pre-graphics build:** `backups/rampage-road-v67-before-graphics.html`.

## Map revamp, same in both modes (V70)
- **Graphics setting:** Classic and Ultra now differ only in rendering (materials, reflections, post, grass). The map geometry is identical in both, and no POI or footprint moved.
- **City towers (`bCity`):**
  - Lots within 520 m of the centre, over 36 m tall and over 22 m wide, get a setback. The full footprint goes up to `H1` (55–75 % of the height), with a cornice there. Above that, a tier inset 3 m on each side.
  - Collision pushes the inset box first and the full footprint at `H1` second. `groundAt` takes the first match, so you can stand on the setback ledge.
  - Every tower inside 820 m gets a band over the shopfronts and a ledge every other floor. Columns stop at `H1`.
  - The old window-band boxes are gone. All tower bodies use `facadeMat`: Phong in Classic, Standard in Ultra, both with `userData.gfx = 'fac'` and flatShading (needed for the dFdx calls in WebGL1).
- **Facade styles:** chosen in the shader by wall colour.
  - Blue-grey: glass curtain wall.
  - Warm red: brick with mortar lines (faded out at distance with `fwidth`) and narrower windows.
  - Everything else: stone with punched windows.
  - Lit windows are emissive at night in both modes.
- **Smooth cars and the 5-spoke wheels:** used in both modes too (`SMOOTH`, `wheel()`).
- **Pitched roofs are solid:**
  - `gable()` calls `addRoof`, which stores the slope (eave y, rise, overhang bounds) in `ROOFG`, a 40 m cell grid.
  - `groundAt` asks `roofAt` and lands you on the slope when you're within 1.4 m above it.
  - Covers every gable roof: suburbs, homes, barns, the harbour cottage.
- **Grass (Ultra, not phones):**
  - `GRASS`: crossed-blade tufts instanced on 6 m tiles in a 15×15 ring, with slots reused as you move.
  - Only on open terrain: not in the city, on roads, under anything built, below 0.6 m, or off the mainland.
  - Wind sway in the vertex shader. Normals point up, and each blade is doubled so both faces are front faces.
- **Night glow lowered:** bloom 0.2 + 0.12 × night, threshold 0.9 − 0.1 × night, window emissive 0.45–0.9.

## Energy Weapons Update (V71-V73)
- **Guns and saving:**
  - `GUNS` 10-17 are, in order: Quackzooka, Disco Detonator, Tesla Tickler, Sawmerang, Swapshot, Snowglobe Singularity, Shrinkinator, Yeet Beam. `XG` maps names to indexes.
  - Each has `exp`, `ven` (unlock venue) and `hint`. Models are appended to `GM`. `GUNSLOT` has 18 entries; Shift+1-8 selects 10-17, and the wheel, gamepad and phone Gun button cycle through all of them.
  - Saved keys: `dd-xam` (ducks, coil packs, globes), `dd-xunlock` (venue id -> 1), `dd-xheists` (completed heists, for Frostbank). Owned guns stay in `dd-guns`.
- **Shop:** the Iron Works category is "Experimental". Locked guns show their hint until the venue is won.
- **Firing:** experimental guns never go through `fireGun`. `footFrame` calls `xTrig(trig, dt)`, which handles press, hold and release through `XWEAP[exp]`.
  - Charges: `XC` (disco 2/30 s, swap 3/4 s, yeet 3/12 s, saw 1, shrink 1/6 s).
  - Ammo pools: `XAM`. Snowglobe cooldown: `XCOOL.hole`.
- **Network:**
  - One presence key `xw: {f, s, sc}` via `xwOut()` / `xwIn()`.
  - `f`: up to 4 cosmetic events `[type, seq, t0, ...nums, targetId?]`, replayed by every client through `xPlay` (the same code path for your own shots). Types: 1 yeet, 2 hole, 3 zap, 4 duck, 5 swap, 6 disco, 7 shrink, 8 saw.
  - `s`: up to 3 statuses `[toId, seq, kind, t0, a, b, c]`, applied only by the target's own client (`xStIn`). Checks: kind known, age under 4 s, shooter within `XRANGE`, shooter's `g` equals `XNEEDG`, per-sender cooldown, and `xCan()`.
  - `sc`: shrink scale, which remote clients apply to that player's mesh.
  - The first presence seen from a peer only records its seq (late joiners skip old events).
  - Counters: `XNET.sent`, `applied`, `rejected`, `log`.
- **Statuses on your own player (`XS`):**
  - Kinds: float (15 s, straight up about 2 m/s, then fall), stun, dance (then 18 s immune), stall, slow, shrink (30 %), yeet (impulse plus input lock, landing damage), swap (teleport via `xFreeSpot`).
  - Input locks are in `xInput()`, called after `readInput`.
  - Yeet Beam holding a player reuses the UFO path: `NET.beam = XHOLD.beam`.
- **Traffic cars:** npc mode 9 with `n.xs`, stepped by `xNpcStep` from `updateHeld`. The `nq` list carries positions to other clients.
- **People:** actors use `a.xs`, stepped by `xActorStep` from `actorFx`. Kinds: duck/fall, dance, stun, yeet.
- **Police cars:** `c.xst` (stalled), `c.xl` (lift), `c.xf` (flung), `c.xsh` (shrunk).
- **Armored truck:** every truck effect goes through `atkHit(d, kind)`.
  - Damage: duck 100 after 4 ducks, zap 60, saw 40, hole 30/s.
  - Disco, yeet, swap and shrink are 0-damage involvement hits only. The truck's position is clock-driven and can't be paused.
- **Effects (`XFX`, `xAdd`, `xFxFrame`):** pooled meshes, culled past 160 m, capped at 40, all removed when they end. Nothing stays in the world.
- **Venues (`XVEN`, `VEN`, `VCH`):**
  - `pier`: Quacker Pier Carnival, a `ven` POI over the water east of the South Harbour, with `DECKS`.
  - `club`: Club Mirrorball, which takes lot (0, 0) of block [9,12] in `bCity`.
  - `volt`: Voltridge Substation, a hill POI on the north coast.
  - `sky`: Skyhook crane beside the tallest tower. Its rungs are floors in `SKYG` (checked in `groundAt`, not city boxes, which act as walls). The platform and plank are `DECKS`.
  - `grav`: Gravity Lab, 70 m east of `LSTN`.
  - `frost`: Frostbank, by the bank; `xHeistDone()` is called from the heist payout.
  - `ufo`: UFO site, a hill POI at (-1900, 200).
  - `scrap`: Scrapyard, a hill POI at (-300, 3170).
  - The pedestal prompt is `#venP` (F, D-pad up or tap), handled by `venKey()`. Challenge state is per player and never synced.
- **City ground:** `groundAt` now takes the highest valid city box instead of the first match, so you can stand on the setback ledges.
- **On foot:** no engine, wind or skid sound; footsteps instead (`footStep` in `updateAudio`).
- **Shared lines touched (merge hotspots):** the presence line (`xw: xwOut()`), `netUpdate` (`xwIn`), the `runFrame` list (`xFrame`), `xInput()` after readInput, the KeyF and gamepad interact chains (`venKey`), the keydown top (dance arrows), `fireGun` (`exp` return, shrink damage, `hit.ven`), `footFrame` trigger and reload lines, `reloadGun`, `setGun`, `cycleGun`, the digit keys, the ammo HUD, `actorFx`, `updateHeld`, `stepPcar`, the POI defs and `ven` kind, the `bCity` lot loop, `nukeMat`'s beam else, the heist payout, and `__drive`.

## Phone HUD, backpack, gun models, walking, performance (V77-V88)
- **Touch HUD (Hypershot-style):**
  - The plate is smaller (12px). Health, armour and ammo are moved into `#vit` at top left by `vitSync()` on touch (also in cars).
  - `#qbar` (top right) has 3 quick slots plus the backpack button `#bagBtn` (`BAGSVG`, a backpack icon). The slots are `QS = {s: [3], sig}`, saved in `dd-qs`.
    - `qsFill` fills guns before fists.
    - `qsAssign(i)`: picking from the backpack replaces the slot of the gun in your hand.
    - `qsUpdate()` hides the bar unless `data-veh === 'foot'`. It also hides it while the tools menu, map, travel or servers are open, and places it under the tools.
  - The backpack opens `#wbar` as a dropdown. `wbarFit()` puts it under `#qbar`, right-aligned, with the slot width measured from a real `.wslot`. Weapon tags are hidden on touch.
  - Removed on touch: the `#tFW` Guns button, double-tap swap, drag-pick, and the gun-name toast. Fullscreen is hidden at max-height 360.
  - `#tExit` (Get in / Get out) sits on the main screen above the pad, via `exitBtn()`.
  - `xFrame` calls `wbarGuard(); wbarDecor(); vitSync(); qsUpdate(); exitBtn();` every frame.
- **Map on phones:**
  - Tapping the minimap opens the map. `#mapX` closes it; tapping outside the canvas also closes it.
  - Zoom: `MZM` holds the state; `mzApply` clamps scale to 1-4 and `mzAt(cx, cy, ns)` zooms about a point. Pinch zooms, one finger drags when zoomed, and double-tap toggles 2.5x. The canvas sits in `.mapclip`.
  - Do not rename `MZ`, the existing map constant.
- **Gun models and icons:**
  - `GM` rebuilt: 9-21 boxes per gun, using `B`/`G` helpers in hand space. In hand space, x is width, y runs along the barrel (negative is forward) and z is vertical (negative is up).
  - `FINISH` skins swap the colours `#16171a`, `#2a2d31` and `#8a9098`. The muzzle position still comes from `GUNS[i].len`.
  - Attachments are placed from the model's own shape:
    - The magazine is the lowest box with `q[3] <= -0.3`.
    - `span`, `topAt` and `botAt` measure the model at a point along the barrel.
    - Sights go at `yMin * 0.45` (dot) and `0.55` (long). Grip and laser hang from `botAt`.
  - Icons: `iconCanvas`, `iconShade`, `iconDraw` and `wIcon(i)` (rotated to fill a square; fist for melee), plus `wIconDrill`.
- **Walking (`stepFoot`):**
  - Speeds up at rate 8.5 when pushing, comes to rest at 12, and 3.5 in the air. It no longer shares the car's response.
  - `FV = {y, yaw, aimT}` eases the body's height (rate 14) and its turn: 9 normally, 20 while aiming. Aiming covers ads, trigger, scope, punch, first person, riding, prone, down, dance, chute and drill. `FV` is reset when you are not on foot.
- **Performance (V86-V88):**
  - `bakeCars(grp, cars)`: the dealership's 11 parked cars are merged into one mesh per material, keeping their shadow and render order. The turntable car is not merged.
  - Traffic detail by distance:
    - `makeNpc` stores `mesh.userData.lod = {hi, lo, on}`. `lo` is shared per type and colour in `NPCLO`.
    - `lodFrame` swaps body and glass geometry past 90 m and swaps back inside 80 m. The distance is scaled by `min(1, (fov/62)^2)`, so scoped cars stay full.
    - `carParts(..., lo = 2)` is the traffic light body: 18 sections and dark `cRimFar` wheels. `lo = true` (10 sections, bright rims) stays for parked cars.
    - Only player, parked-player, police and remote cars go through `applyLook`, so the shared geometry is never disposed.
  - `lampPoolMat` and `beamPoolMat` are invisible by day (`night <= 0.004`).
  - Far parked cars (`PARKED.far`) share the near light body `pg`. The old boxy body with full wheels cost about 1.75k triangles each.
  - Downtown, by day: ultra went from 571 draws / 839k triangles to 531 / 770k, and classic from 404 / 665k to 362 / 603k. Highway and harbour are unchanged.
  - Not worth doing (measured): sharing gun geometry (hidden guns draw nothing) and `matrixAutoUpdate` (0.5 ms for the whole scene).
  - Still open: the shadow pass, about 156 draws.

## Custom parts for experimental guns (V89-V90)
- **Shop:**
  - Experimental guns (`GUNS[i].exp`) take no standard parts. The Tactical Bench has a new "Custom parts" category.
  - On an experimental gun, the standard categories say "Does not fit". On a regular gun, Custom parts says "Nothing for the ...". Finishes work on every gun.
- **Data:**
  - `XPART[exp] = {name, cost, col, blurb}`, keyed by weapon type, not gun index.
  - Stored as `ATT[i].xp` and the owned key `i:xp` in `dd-att` / `dd-attown`.
  - `xpOn(i)` says whether a gun has its part fitted.
- **Buffs (all local only):** other players' clients never see a shot or status they would reject. `XRANGE`, `XNEEDG`, the per-sender cooldowns and `XCAP` are all unchanged.

  | Part | Gun | Buff |
  |---|---|---|
  | Duck Feeder | Quackzooka | `GUN.cool` 1.8 -> 1 |
  | Bass Booster | Disco | recharge 30 -> 20 s |
  | Capacitor Bank | Tesla | V92: ×1.5 arc damage to AI only (was 12 shots per coil before coil packs were removed) |
  | Diamond Teeth | Sawmerang | x1.5 to traffic, police cars and the armored truck (`ATK.hp` is per-client); players unchanged |
  | Quantum Cell | Swapshot | 5 charges instead of 3 |
  | Cryo Chiller | Snowglobe | `XCOOL.hole` 20 -> 12 s |
  | Turbo Lens | Shrinkinator | recharge 6 -> 3 s |
  | Spring Coil | Yeet Beam | recharge 12 -> 7 s |

  - `xApplyMods()` sets `XC` max and rt from the base values. It runs at load and after every fit or removal.
- **Old saves:** standard parts on experimental guns are switched off at load. Their `ATTOWN` keys are dropped, the price is refunded with `addCash`, and a toast explains it 6 s later.
- **Network:**
  - `gaKey` adds `x`, and `remoteGunAtt` reads it. Older clients ignore the letter.
  - `gunMesh` drops standard parts on experimental guns, because old clients may still send them.
- **Models (`gunMesh`):**
  - Parts are placed from the gun's own shape. `big` is the largest block by top area; `yb` is its centre and `yt` its top.
  - Placement: drum on the side, subwoofer on top, capacitors under the barrel, diamond teeth along `topAt` across the length, cell on top, bands round the globe, lens collar at the muzzle, and spring rings near the muzzle.
- **Debug exports:** `__drive.modStock`, `gaKey`, `XCOOL`.

## Armored truck ram fix (V91)
- **The bug:** the ram check measured the distance to two points 1.9 m inside the truck (`ATK.sol`) and needed less than 4.2 m. The truck's solid rear stops a normal car at about 4.1 m, so a rear ram barely counted, and a longer car (the Hound stops at 4.4 m) never counted. Side rams reach about 3 m and always worked.
- **Now:** the check measures the distance from your car's centre to the truck body. The body is the segment between the two `sol` points, minus the 1.5 m radius.
  - Your reach is 1.05 m when side-on and your car's `halfLen` when nose-on, blended by how directly your car points at the truck, plus 0.5 m.
  - A ram counts when the distance is within that reach at more than 5 m/s.
  - A car passing alongside in the next lane does no damage.
- **Shooting** the truck was already fine from every side. Bullets hit a 2.6 m sphere at its centre, with no wall check.

## Continuous Tesla Tickler and floating-truck fix (V92)

- **Tesla Tickler is a held, continuous arc with no ammo.**
  - `xTrig` calls `xFireZap()` every frame while the trigger is held, from keyboard X, mouse, touch `tFF` or the controller trigger.
  - It fires one tick every `ZAP_TICK` = 0.1 s. Each tick does `ZAP_DMG[h] * ZAP_K` (`ZAP_K` = 0.1 / 0.9), so damage per second matches the old 0.9 s bolt: about 29 HP/s on a player.
  - **Network:** a bolt goes out through `xFx(3, …)` at most every 240 ms (`ZAPB.net`). The ticks in between are drawn locally only (`xZapFx`). A bolt lasts 0.3 s, so other players see an unbroken arc.
  - **Stuns:** a player is stunned for at most 0.4 s every 1.5 s (`ZAPB.st`), so they can still move. AI targets are re-stalled each tick.
  - **People:** they are hit from their own position (`hitPerson(t, d, t.x, t.z)`), so there is no shove nine times a second.
  - **Bolt visual:** each segment is a 1 px line plus two crossed glowing strips (`boltGlow`), because WebGL lines are always 1 px.
- **Coil packs are gone.**
  - Removed from the Iron Works shop, `xBought`, `reloadGun` and the per-frame reload.
  - The HUD and weapon bar show ∞.
  - Packs a player already owned are refunded at $300 each on load, with a toast.
- **Capacitor Bank (custom part)** now gives ×1.5 arc damage to AI only (traffic, police cars, the armored truck, street people). Players are unaffected.
- **Floating truck fix.** A Quackzooka duck lifts a traffic car (npc mode 9).
  - Before: shooting it threw the driver out (`exitDriver` → mode 8) and the car hung in the sky forever. The duck-pop damage at the end of the float did the same.
  - Now `dmgNpc` keeps the driver in while the car is held, falling or under an effect (modes 4, 5 and 9).
  - Stopped or wrecked cars (modes 6 and 8, the `updateHeld` else branch) fall to `groundAt` under gravity.
  - `wreckNpc` clears `n.xs`.
  - Tested: stopped cars on bridges and roads keep their height, and cars that were hovering on slopes settle by at most 0.1 m.
- **Debug exports:** `__drive` adds `xNpc` and `dmgNpc`.

## Truck hit puffs on the body, banner off the map (V93)

- **Bullets on the armored truck** still hit a 2.6 m sphere, so where a hit counts is unchanged.
  - The tracer and puff now end where the bullet meets the body. `atkRay(o, d)` tests the ray against two boxes in the truck's frame (`ATKBOX`: the cargo box with rear doors, and the cab), using `ATK.yaw`.
  - Before, back hits puffed inside the truck (the body is 3.55 m long, more than the 2.6 m sphere), and side hits puffed in mid-air.
  - `atkHit(d, kind, noPuff)`: guns pass `noPuff` so the centre puff is skipped.
- **`#atkHud`** is hidden while the map is open (`|| mapOpen`).
- **Debug exports:** `__drive` adds `atkRay`.

## Ultralight and the low-power PC tier (V95 to V98)

- **Ultralight port:** the artifact now has the GitHub build's Ultralight mode (`LIGHT`, `dd-gfx='light'`), the same code: 1x resolution, 1024 PCF shadows, V67 cars, wheels and facades, plain towers. The Graphics button cycles Classic, Ultralight, Ultra (tested).
- **Auto-select:** as on GitHub, with no saved `dd-gfx` it picks Ultralight on the app, touch screens, `deviceMemory` < 6 or <= 4 cores. A Raspberry Pi 4B (4 cores) gets it. A saved choice always wins.
- **Low-power PC (`LOWPC = LIGHT && !touchMode`):** Ultralight on a mouse-and-keyboard machine (Raspberry Pi, low-end Chromebook; V98: touchscreen laptops too, which `coarse` used to catch when the screen is under 820 px tall). Phones keep Ultralight as before (shadows and antialiasing on). On top of Ultralight:
  - no antialiasing (the device detection now runs before the renderer is made);
  - no shadows (the shadow pass draws the scene a second time);
  - at most 720 lines rendered: `lowCap() = min(1, 720 / innerHeight) * lowS`, recomputed in `resize()`, so going full screen after loading stays at 720;
  - adaptive resolution: after 5 s of play (`lowWarm`), under about 28 fps (`ftAvg` > 36 ms) for 1.5 s drops `lowS` by 0.1, down to 0.5 (360 lines). V97: each drop stores the frame time before it (`lowPrev`); if the next trigger shows under 10% gain, the pixels are not what is slow, so the drop is undone and the step-down stops (`lowDone`). V98: `lowPrev` is cleared whenever the frame time recovers, so a later slow spell is not compared with an old drop (in V97 that undid a drop that had worked and locked the step-down). It never steps back up otherwise. Tested by driving the frame loop with simulated frame times: a fixed 45 ms goes 720p -> 648p -> 720p and stops; frame time that scales with pixels goes 720p -> 648p -> 576p and stops once frames are under 36 ms; 40 ms scaled by pixels, then 25% more load later, goes 720p -> 648p, recovers, then 576p, with no revert. In V96 a real 6x CPU throttle went 720 -> 576 -> 432 -> 360 and stopped at the floor; in the V98 rerun swiftshader ran at 1 fps, and frames over 500 ms do not count toward the average, so nothing stepped. Swiftshader cannot drive this; the simulation is the evidence;
  - traffic more than 260 m from the camera is not drawn (`present()` hides it for the frame and shows it again after; the shared traffic simulation is untouched);
  - the FPS label adds the rendered lines, e.g. `22 FPS · Ultralight · 576p`, so a reading from a real Pi says which tier and resolution it was.
- **Measured** (1920x1080 window, downtown at noon, swiftshader; proxies, not a real Pi). Traffic counts differ run to run, so "no traffic" is the like-for-like scene cost:

  | Mode | Draw calls | No-traffic draws | Triangles | Pixels | Shadows | Frame ms, 4x CPU | JS tick ms, 4x CPU |
  |---|---|---|---|---|---|---|---|
  | Classic (61 cars) | 463 | 318 | 650k | 1920x1080 | yes | 37.8 | 14.3 |
  | Ultralight, low-power PC (31 cars, far ones culled) | 355 | 305 | 526k | 1280x720 | no | 21.4 | 7.5 |
  | Ultra (41 cars) | 548 | 445 | 807k | 1920x1080 | yes | 51.0 | 16.4 |

  Each traffic car costs about 1.5 draw calls; culling past 260 m removed about 35 in a 50-car scene.
- **Ultra and Classic:** static scene cost unchanged within noise (Ultra no-traffic draws: 445 in V94 before the port, 416 to 445 across runs since; Classic was not measured before the port, 318 to 330 since; differences under about 30 draws are run-to-run noise). The low-power code only runs when `LOWPC` is true. The two ported adaptive-resolution conditions do change Ultra and Classic at run time: they now match GitHub.
- **Tested** in Classic and Ultralight (desktop): xt2, xt5, hud, atkram2, duckfix, arctest, no page errors; xpbuff2 in Classic only; a mixed Ultralight + Classic two-player room (xt2). The hud test sometimes crashes the harness under load and passes when rerun. Phone path (Pixel 7 emulation, no saved setting): Ultralight, touch UI, shadows and antialiasing on.

## Casino: blackjack tables (V102)
- Layout: `CASL` (beside MALLP) lists the casino's tables, `{id, g, name, x, z}`. V102 has three blackjack tables (`bj1` to `bj3`) at z = Z-97, x = X-42, X-12, X+12; more games are added to the same list.
  - Each table: a felt top with a rounded front; the dealer is on the north side. It has a collision box 0.95 m high, under the 1.2 m nav cut-off, so the police routing is unchanged.
  - Five seats on an arc: `casSeat(L, i)` returns `[x, z, yaw]`. Stools are visual only.
  - AI players and dealers: one still mesh each, built on first entry by `casBuild()`. An AI figure is hidden while a real player has its seat.
- Engine (pure; every client runs it):
  - `bjStream(seed, k)` gives each seat its own card stream (an endless deck; the dealer is k 99). `bjHand(seed, seat, acts)` plays a hand from an action string ('h' hit, 's' stand, 'd' double).
  - `bjDealer(seed)` stands on all 17s. `bjPay(bet, hand, dealer)` returns the total paid back: blackjack pays 3:2, a dealer blackjack wins, a bust loses.
  - `bjAI` is basic strategy without splits. Over 1e6 Node rounds its house edge is 1.13% (no splits).
- Network: the named room `driftless-casino`, joined within 20 m of the casino and left once away. Its presence has its own 4 KiB budget; the lobby presence measures about 660 B. The design is presence only, by choice.
  - Everyone's `cs = {t, s, r, b, a}`: the seat they sit in or ask for, plus the round, bet and actions of their current (or just-settled) hand.
  - Host's `ct[table] = [epoch, heartbeat, round, phase, secondsLeft, seed, who[5]]`. The seed is 0 until bets lock. In `who`, 0 is an AI, '' is a seat vacated mid-round, and a string is a player id.
  - Host election (`casTable`): a host is live while its heartbeat changes within 3 s on our own clock. A hidden tab stops the frame loop, so its heartbeat stops.
  - The live host with the highest epoch wins; ties go to the lowest id. A seated player claims only when no host is live, with epoch = max seen + 1. A host that sees a newer one yields.
  - Without the room, or at a table where you don't sit, the table runs locally with AI.
  - Seats change between hands only. The current occupant keeps a seat that someone else asks for, and the asker gives up after 12 s ("That seat is taken").
  - Phases: bets 12 s, play 15 s, dealer 3 s, payouts 5 s. When every real hand is done, play ends early. AI-only tables run faster.
- Money:
  - Each client settles its own hand from the seed and its own actions, so no host ever moves anyone's cash.
  - Every casino dollar goes through `casCash`, which saves the record (`dd-casino`) first.
  - The bet is taken when the cards come (phase 1 with the seed); a double takes a second stake.
  - `casSettle` pays once per `table:round:seed` (`paid`, the last 30 keys). A hand still open at page load is settled as it stands.
  - Daily cap: once today's net winnings reach $50,000, new bets are refused; hands already dealt still pay.
- The one exit is `casLeave(reason)`: the Leave button, Esc/F, controller B, getting shot, leaving the casino, a respawn. Your open hand stands and pays.
- Controls while seated (`CAS.on`): H or Space hit, S or Enter stand, D double, arrow keys bet, Esc leave. Controller: A hit, Y stand, X double, D-pad left/right bet, B leave.
  - Touch: the panel's buttons. The joystick and the action pad are hidden (`html.casOn`), and on screens under 440 px tall the panel is compact.
  - Movement and firing are blocked and you stay at the seat, but you can still be shot.
- Tests:
  - `cas_engine_test.js`: totals, payouts, determinism, the dealer, the 1e6-round edge.
  - `casplay.js`: walking up and pressing F; six rounds whose cash equals the engine's sum; a reload mid-hand pays exactly once.
  - `casnet.js` (two lockstep clients, a stand-in room with named rooms, 60 ms):
    - B takes an AI seat and both see the same round, seed and seats; A's hand reads the same on both panels;
    - with A's tab hidden 6 s, B takes over with epoch 2, and A yields when it comes back;
    - B can't take A's seat; each player's cash = 5000 + its own net;
    - when A leaves, the AI returns.
  - Known gap: a player whose tab stays hidden keeps their seat (their frozen presence still asks for it) until they come back or close the page. They place no bets meanwhile.

## Police and mall fixes (V100)
- Station officers going to a patrol car (`boardStep`) walked straight into the front desk and stood there for good, so station cars never left. Inside `PSTN.box` they now go round the desk (x = -/+7.5 from the station centre), to (0, 0) and out the doors (0, 4), then to the car door.
- Checked (V101): all six station officers board (three cars leave); a patrol car still unloads at 20 m in the normal way.
- A crewed police car circling within 90 m of its target (you, or the last-seen spot) for 8 s while you are on foot (no road in, for example the mall plaza) unloads its officers (`c.circ`), who come on foot.
- Ultra: indoors (x < -12000: only the mall, the bank vault and the bunker live there) `scene.environment` is cleared, so the open sky is not lit into the walls; outside it is the baked sky again. The mall had washed out to near white.
- The hall floor's centre line is a 0.4 m stone inlay; the 1.2 m dark strip read as a glitch from behind the player.
- Phone: toasts sit at 112 px with z-index 30 (above the weapon buttons at 4, which covered them; below the open backpack at 40, so it is not hidden by a toast); `pointer-events:none`; the mall arrival toast drops "casino north" on touch screens so it fits.
- Dying anywhere in the mall (casino included) revives you outside at your car or on the road, unchanged; checked.

## Refunds pay once (V94)

- **Refund flags:** `XAM` (saved as `dd-xam`) carries `pr` (the V89 standard-parts refund was paid) and `cr` (the V92 coil-pack refund was paid). There is no new dd-* key.
- **Why:** import and the first account-sync merge take the max of numbers and the union of sets. They can bring back `coil > 0`, or `i:supp`-style keys in `dd-attown`, from an older save. Without the flags, each refund would pay again.
- **Now:** the parts are still taken off and the coil count still cleared, but money is paid only while the flag is 0. Tested: first load pays; a reload, or a save that gets coil packs and parts back afterwards, pays nothing.
- **Truck shots:** a gun ray that starts inside the truck body (`atkRay` < 0.3 m) keeps the sphere hit point.

## Multiplayer (room presence)

- `netSend()` builds one presence object ~18 Hz; `netUpdate()` reads peers. Fields: v n col rd w hp dm g c m p q vel bo beam frz oil pre
  ice ts nq ac adm cd cg at ft cv bx ar pu cr hl hs hk bk gs pc wl rw ga. Validate everything received (`num`, `vec`, `hexOK`,
  `cleanFit`, `cleanLook`).
- Damage to another player: cumulative `NET.dm` map; the receiver applies the increase (first hit counts in full).
- Shared clock `NET.now()`; time of day, traffic, lights and pedestrians are all derived from it.

## Other systems (short)

- Moon/space: `MOON`, `SPC`, `spaceHop(to)`, `stepSpace`, vehicles with `space: true`.
- Mall police banner / wanted HUD: `#wanted`, `wantedHud()`.
- Touch: foot buttons tFF fire, tFJ jump, tFS run, tFA aim, tFW next gun, tFC crouch, tFR reload. Heli lock-on ignores targets behind
  buildings (`canSee` on the chosen one).
- Parachute: `buildChute`, `openChute`, `CHUTE`. Controller: `gpPick`, `readInput` (pad mapping), `rumble`.

## Casino V103: network hardening and input paths
- `CASREC` keeps the escrow record in memory and writes it through to `dd-casino`. With storage blocked, bets still pay exactly once.
- Joining a table: a seat request that is refused or unconfirmed times out after 12 s ("That seat is taken"). A seat being vacated mid-round counts as free.
- The host gives remote seats 3 s of grace at the start of play (`T.p1`) before an early finish.
- Claims need 2.5 s in the room (`CAS.rmT`), so a client doesn't host before it has heard the others.
- Local AI tables seat you only when no room is coming (`casSolo()`). After a `not_permitted` join there's no retry (`CAS.rmErr`).
- The panel status line reads "Online" or "AI table" plus the seconds left. Notes cover sitting out, the daily cap, and "can't double".
- The map hides the table panel (`html.mapOn #cas`).
- Input paths, tested in `pi/casinput.js`:
  - **Keyboard:** F sits; H/Space hit, S/Enter stand, D double; ←/→ change the bet; Esc, Backspace or F leaves. W/A/S/D never move you while seated.
  - **Touch:** the Sit button, then +/−, Hit/Stand/Double/Leave. The pad and stick are hidden while seated.
  - **Controller:** D-pad up sits; A hit, Y stand, X double; D-pad ◀ ▶ bet; B leaves.
  - **HUD while seated:** the map opens without unseating you; canvas clicks do nothing.
- `__drive.foot()` was added for tests.

## Casino V104: map and menu over a table
- While the map is open at a table:
  - Esc or M closes the map, and you stay seated. Every other key is ignored, so nothing plays behind the hidden panel.
  - On a controller, B or Select closes the map.
  - The Sit prompt and the F key are disabled.
- While the HUD menu is open: the table panel is hidden (`html.menuOn`), Esc or B closes the menu, and other keys are ignored.
- Garage leaves the table (`casLeave`) before going back to the start screen. Back to Road also leaves, through respawn.
- At a 900 px desktop width, Cars and Graphics wrap under the table panel. You leave the table first to reach them.
- `pi/casinput.js` covers:
  - keyboard, touch and controller;
  - the HUD on desktop and phone;
  - map and menu guards, and no pointer lock while seated;
  - a double settled against `bjPay`, plus a double with too little cash (no deduction, with a note).

## Casino V105: roulette and baccarat
- **Tables** (`CASL`), in a row at Z−117 behind the blackjack tables:
  - `rl1` Roulette 1 at X−30, with a wheel;
  - `bc1` Baccarat at X, with blue felt and Player/Tie/Banker boxes;
  - `rl2` Roulette 2 at X+30.
  - The casino sign reads "CASINO · CARDS & ROULETTE".
- **Engine** (`rlNum`, `rlMul`, `bcDeal`, `bcMul`, `casBack`). The seed decides each round on every client.
  - **Roulette:** single zero. Spots are R/B/O/E/L/H, D1–3, C1–3 and numbers 0–36. The edge is 2.70% on every spot (exact check over 37 numbers).
  - **Baccarat:** infinite deck (`bjStream(seed, 7)`) with the standard third-card rules, checked against a brute-force rule check. Banker pays 0.95, rounded down to whole dollars: $10 wins $9, so the banker edge is 3.3% at $10 and 1.0% at multiples of $20. The panel says "Banker pays 19 for 20". Simulated over 2e6 rounds: Player 1.27%, Banker 1.02%, Tie 13.8%.
- **Bets:**
  - Chips are UI only while betting (`CAS.pend`) and take no cash.
  - On the first sight of the round's seed (phase 1), they lock into escrow as `open {b: total, a: 'R:20,17:10'}`.
  - The seed is only published from phase 1. Tests confirm no client ever sees it during betting.
  - Pending chips carry over to the next round (the same as blackjack's standing bet); Clear sits you out.
  - Limits: $500 total per round; at most 12 spots on roulette and 3 on baccarat. `casBetsOk` validates both games and is reused by `casCsOk`.
- **Presence:** while betting, `cs.a` carries your pending chips, so others see them. Measured worst case with 4 players: 222 B.
- **AI bets** (`casAIbets`) come from the round number and seat, so every panel agrees.
- **Timing (roulette/baccarat):**
  - bets: 15 s with players, 5 s with AI only;
  - spinning or dealing: 4 s;
  - reveal: 1.5 s;
  - payouts: 5 s.
- **Figures:** all dealers share one mesh (`CAS.dlM`). Each table's AI players are one mesh (`casAIMesh`, rebuilt only when the seat mask changes), built with `gbPut`. The three new tables add about 1 draw call and +4k triangles (Classic 77–80 calls in the casino).
- **Controls (roulette/baccarat):**
  - keyboard: ↑↓ spot, ←→ chip, Enter/Space place, C clear, Q/E number, Esc leave;
  - controller: D-pad ▲▼ spot, ◀▶ chip, A place, X clear, LB/RB number, B leave;
  - touch: tap a spot, ‹ › to pick a number, tap #N to bet it.
  - On a phone, only your own seat row shows.
- **Travel** opening now leaves the table, as Garage does.
- **Tests:**
  - `pi/cas_engine2_test.js`: engine and edge checks;
  - `pi/casrb.js`: 2 clients, locks, payouts, seed secrecy, leave and host change during betting;
  - `pi/casrbin.js`: keyboard, touch and controller, reload mid-spin pays once, the phone panel fits;
  - `pi/casrb4.js`: 4 players at one roulette table;
  - `pi/casdc.js`: draw calls.

## Casino V106: Texas Hold'em poker

- **Table:** `pk1` "Poker" at X−42, Z−129 with green felt. 5 seats; blinds $10/$20; AI players fill empty seats and a real player takes an AI seat between hands. The sign now reads "CASINO · POKER · CARDS · ROULETTE".
- **Engine** (pure functions):
  - `pkEval` scores a hand as category << 20 plus kickers; checked against all 2,598,960 five-card hands.
  - `pkStart`, `pkLegal`, `pkAct`, `pkAdvance`, `pkPots`, `pkShowdown`. Side pots are supported. On a split pot, the odd chip goes to the first winner left of the button. After a short all-in, players who already acted cannot re-raise.
  - `pkValid` checks a state; `pkPack`/`pkUnpack` serialise it in 13 fields, including the `co` cash-out list.
  - AI (`pkAI`): Chen score preflop, Monte-Carlo equity after the flop, about 0.37 ms per decision; it thinks for about 1–2 s.
- **Network:**
  - The host runs the engine and publishes `pk[table]`. No deck seed is published, only cards already dealt.
  - Each player's `cs` = `{t, s, r: decision index, b: buy-in, a: f|k|c|rN, h: heartbeat}`. The host applies an action only when `r` matches the current decision index exactly, so stale or replayed actions do nothing.
  - On a host change, the new host resumes from the last snapshot (`pkResume`); it voids the hand only if `pkValid` fails.
  - A seated player with a heartbeat older than 3 s, or who has gone, folds immediately. The seat is freed at hand end, with an entry `[id, stack, hand]` in `co` so the player is paid out once.
  - Hands are dealt only while a real player sits at the table; an unhosted table voids the hand and returns the seats to the AI.
- **Money:**
  - Buy-in $400–$2000 (‹ › to choose, then confirm). Escrow `dd-casino` = `{kind:'pk', sid, stack, h, pend, cap}`.
  - Cash-out = stack − pend, clamped to cap, paid once per `pk:sid`. A reload mid-hand pays the stack minus whatever is pending in the pot.
  - At $0 between hands you leave automatically.
- **Controls:**
  - keyboard: C/Space/Enter check or call, X fold, R raise, ←→ size, Esc/Backspace leave. F does not leave at poker.
  - controller: A call, Y fold, X raise, ◀▶ size, B leave;
  - touch: on-screen buttons.
- **Tests:**
  - `pi/pk_test.js`: engine;
  - `pi/pksolo.js`: buy-in, hands, leave, reload mid-hand, phone fit;
  - `pi/pknet.js`: 3 clients, stale-action rejection, host change resume, frozen player cashed out once.
  - Regressions green; Classic 77–81 draw calls in the casino.
- **Hole cards travel in presence.** Every seat's cards are in the host's snapshot, so the host can be replaced mid-hand. The panel shows only your own cards until a showdown where cards are shown (`pkrace.js` checked 136 panels mid-hand). A player reading raw presence could see them: the cards are hidden by the UI, not secret.
- **Worst-case snapshot** (5 seats, full board, results, 6 cash-out entries): 669 B. `co` is capped at 6 entries.

## V107: poker hardening
- `casCsOk`: roulette and baccarat presence must have `b` ≤ 500 (the general limit rose to 2000 for poker). `casCsOk` is now exported for tests.
- **New tests:**
  - `pi/pkinput.js`:
    - keyboard, touch and controller for buy-in, call, raise, fold and leave;
    - the map and menu guards;
    - F does not leave;
    - after table hopping, the blackjack and roulette panels match a fresh page;
    - the worst-case snapshot size.
  - `pi/pkrace.js`:
    - two players grab the same seat at the same moment: exactly one is seated and charged, and the other is never charged;
    - no other seat's hole cards show mid-hand;
    - presence limits per game.

## V108: poker seat tenancy fixes
Two money bugs were found by tests, and both reproduced on V107:
- **Re-sit mid-hand** (leave, then sit straight back in the same seat before the hand ends). The client confirmed against its old seat and charged the full buy-in for an already-shrunk stack; with a different buy-in it waited forever.
- **Return after a freeze.** The host freed the seat and, in the same pass, re-granted it to the returning player's stale `cs` (still asking for seat 0 at $1000). The player got a stack they never paid for and their cash-out entry was dropped. This was intermittent and depended on latency.

Fix:
- A poker `cs` carries `w: 1` while the player is choosing or waiting for a seat.
- The host treats `w` as not seated (`here()` is false, so any old seat folds and is freed at hand end) and grants seats **only** to `w: 1` asks.
- The client confirms a buy-in only between hands with stack = buy-in, or on a hand newer than the one it asked during (`CAS.pkAskH`).
- `casCsOk` accepts an optional `w === 1`.
- A V106/V107 client cannot be seated by a V108 host; reloading fixes it.

Room bounds (room.d.ts): presence is at most 4 KiB of JSON, 8 levels deep, 64 keys or entries per object or array. The worst case, a host running all 7 tables plus poker with 37-character ids, is about 2.5 KB. In tests, `casrb4` peaked at 234 B and `pknet` at 325 B.

New test: `pi/pkresit.js` covers a re-sit with the same and a different buy-in: charged exactly once, granted only after the old hand ends. `pkinput` now also checks on the phone that the chip buttons work at roulette, baccarat and blackjack after leaving poker, including from the buy-in step.

## V109: poker joiner grace
- **The gap V108 left.** A remote joiner keeps sending `w: 1` until the grant reaches them and their next presence gets back to the host. V108's host counted that as "not here", which caused two problems:
  - if the next hand started at once with the joiner first to act, the host folded them;
  - between hands, the host freed and re-granted the seat on every pass, which could evict other players' cash-out entries.
- **Fix.** The host remembers its own grants (`T.gr`: pid → seat and time). A `w: 1` ask counts as seated for 5 s after a grant to that seat. The record is dropped as soon as that player's `cs` arrives without `w` (confirmed), so an old grant can never excuse a later re-sit. After a host change, a joiner caught mid-confirmation can still be folded once; this is rare and loses no money.
- **Tests:**
  - `pi/pkjoin.js`: B joins between hands as first to act. On V108 at 60 ms, B was folded before any decision; V109 passes at 0, 60, 600 and 1200 ms, with no seat churn and no cash-out entries.
  - Latency sweep (`LAT=` env) at 0, 60, 250 and 600 ms: `pknet`, `pkresit` and `pkrace` pass.
  - Two test artifacts were made robust: `pknet` now reads the decision index from the host, and `pkresit` waits for a hand in a less fragile way.

## V110: casino host takeover after a freeze
- **Report (Export session, real PeerJS):** with a client's whole JS thread blocked for 30 s, the resumed client reclaimed the poker table and rolled the real host back to its stale hand. No money was created, but the hands played since were lost.
- **Likely mechanism:** while reconnecting, the resumed client sees no live host, so it claims with epoch `maxE + 1`. That equals the real host's epoch, and the old tie-break (lowest id) can hand the table to the stale state.
- **Fixes (`casTable`, all games):**
  - **Tie-break.** Among equal epochs, the table further along (higher `ct[2]`: round, or hand number at poker) wins, then the lowest id. A host yields to a same-epoch peer that is further along.
  - **Resume guard.** A host whose frames stopped for more than 3 s drops hosting (`T.host = null`, `T.resumeT`). It then must watch the room for 4 s before it may claim again, so it follows the live host instead.
- **Test:** `pi/pkstall.js` freezes the host for 30 s; the resumed client runs frames before its queued messages. Options: `RECONNECT=6` (cut off for 6 s after resuming) and `ROOMDROP=1` (room link dropped). B and C's hand number never goes backwards, and A follows the room.
  - The mock does **not** reproduce the original rollback, even on V109, so the real-PeerJS rerun (`STALL=js`) is the check that matters.
- **Also:** the baccarat panel hides the roulette number picker (`#cas.g-bc .cmNum`), matching the GitHub-side fix.
- **`pkjoin` strengthened:**
  - six sentinel cash-out entries must survive B's grant;
  - the button and timer are set inside the host's tick;
  - the test asserts that seat 3 is first to act.
  - V108 fails it at 60, 600 and 1200 ms (5 of 6 sentinels left); V109 and later pass.

## V111: Copycat core, poker freeze fix, armored truck timeout fix
- **Copycat** (`CARS` id `copycat`, secret; model branch `type === 'copycat'` in `makeCar`): a pearl "jelly bean" car that morphs.
  - `MORPH = { as, col, busy, cool, fx, wreck }`: `as` is the CARS id you are shaped as (null = true form).
  - Morph menu: keyboard V, touch Morph button, controller R3 (D-pad/A/B inside the menu). Shapes: cop car, traffic sedan/SUV/truck with paint, every `CARS` vehicle, true form. 3 s cooldown.
  - `dd-car` stays `'copycat'` while morphed; getting out and back in keeps the shape; a wreck reverts at respawn.
  - Cop shape perk: police ignore you. Other players see your shape (with a puff on each change).
  - Hidden CARS entries for the morph shapes (`cop`, `tsedan`, `tsuv`, `ttruck`) don't show in the garage.
  - Exports: a separate `Object.assign(window.__drive, {...})` line, including `copycatModel()`.
  - Not obtainable yet: it becomes the prize wheel jackpot when the wheel ships. Still coming: Supersonic Jet (VTOL, cannon, homing missiles, flares, sonic boom), conditional Submarine/Speedboat entries.
  - Tests: `copycat.js` (inputs, every shape, phone viewports, cooldown, map guard, cop perk), `copycat2.js` (two clients see shapes).
- **casTable freeze guard (from the Export session):** ANY client whose frames stopped for more than 3 s sets `T.resumeT` and must listen 4 s before claiming, not only a frozen host: `if (T.lastNow && now - T.lastNow > 3000) { if (T.host === 'me') T.host = null; T.resumeT = now; }`. Fixes the rollback when a frozen non-host came back.
- **Armored truck:** when the job time ran out (`el >= ATK_END`) mid-crack, `atkFrame` returned early before the lock-game code, so `#atkUI` stayed on screen and ignored input. That branch now calls `atkCancel()` (toast "Time's up") and clears `ATK.act`. Test `pi/atkend.js` fails on V110 and passes on V111.

## V112: mall to scale, casino wing and street door, Copycat ghost-tap fix
- **City:** `Object.assign(CITY_RES, { mallN: [12, 7], mallN2: [12, 6] })` (a new line) merges blocks [12,6..8]. The two street strips between them (z −368..−352, −248..−232, x 248..352) are raised to pavement in the ground function.
- **bMall rewrite:** the building is x 248.4–351.6, z −466.5 to −234, so its doors line up with the interior. It has a cream main mall and a 60 m black-glass/gold/neon casino wing at the north end with CASINO signs, plus a car park on the south block. Globals `MALLDOOR` (300, −229), `CASDOOR` {x 324, z −467.5, ix X+24, iz Z−140.2} and `MALLX`. `buildCasDoorIn()` draws the interior street doors with an "EXIT · STREET" sign.
- **`mallGo(inside, cas)`:** `cas` uses the casino doors. Inside you land at (X+24, Z−137.2) facing the casino; outside at (324, −471.1). `mallGo(true)` is unchanged. The door trigger sits on a new line after the main-door trigger.
- **Traffic and routing:** `trShut`/`trShutS` close the merged street pieces. `trInit` skips them; `trStep` won't go straight or turn into them and turns around if boxed in. `navPoint` routes police around the mall ends. `atkRoute` shifts the truck loop deterministically, and auto-drive turns early. The minimap draws the footprint (casino wing dark red).
- **Version note:** ATM placement and traffic/truck routes differ from V111, so everyone must reload.
- **Copycat touch ghost tap (reported by Export):** the click that follows a tap on #tMorph used to land on the menu that just opened. Three capture-phase lines after the #morph click handler drop it unless a pointerdown began inside the menu within 600 ms (`MM.tapT`, `MM.pdIn`). Test `ag_car/ghost2.js`: V111 morphs straight into the heli; V112 keeps the menu open, and a real tap still picks.
- **Tests:** `ag_mall/mall3.js` (doors, no bounce, 6×2000 traffic steps with 0 cars in the footprint, police routes, truck loops R 0–2999, no peds/ATMs in it), `shots.js` (two players across the doors). xt2, gs, pol and hud pass. `chk.sh` now checks the file you pass it (it used to always check index.html).

## V113: the hidden Mind Remote
- **Pickup:** under a lockbox behind the casino cashier's cage, against the north wall at about (X−7.6, Z−139.4); reach it around the cage's west end. A faint purple glint every 3.4 s, brighter within 6 m. Free; walking onto it equips it.
- **Weapon:** gun 18 ("Mind Remote"), not sold in shops. One charge, which recharges 30 s after use. In the cycle list and the mobile weapon bar; Shift+9 on keyboard. Added by one line after `GUN.ammo.push(1, 1, 8, 1, 1, 1, 1, 1);` so a saved remote survives a reload.
- **On a player:** goes through the validated fx/st status path (effect type 21, status kind 10). The victim's game accepts or refuses. Refusals: shooter not holding the remote, beyond 45 m, victim seated at a table, riding along, already linked, or immune.
  - Linked for 20 s: the victim's game is driven by the controller's input stream (move, handbrake, boost, jump, look) but keeps authority over its own position. The victim can't shoot or get in/out.
  - The victim sees the purple `#mcLock` lockout with a countdown. The controller's body stands still and its camera rides the victim.
  - The link ends at 20 s, on a second press, after 2 s of silence from either side, or beyond 350 m. The victim then has 30 s of immunity.
- **On an NPC:** a person, cop or guard swaps you into their outfit and spot for 20 s; others see the outfit and your name tag is hidden. A traffic car is yours to drive for 20 s. Afterwards you return to your spot, your outfit is restored (never saved), and a dazed copy of the NPC is left.
- **On the casino security guard:** you stay seated, a "MIND LINK · SECURITY GUARD" banner shows, and `wheelRigOpen()` is called if it exists (the wheel isn't merged yet, so the console stays dark). It needs a clear line to `CAS.guard` at chest height.
- **Code:** one self-contained block after `XPLAY[5] = …`. It wraps `xInput`, `xStIn`, `xwOut`, `netUpdate`, `updateCamera`, `fireGun`, `xTrig`, `toggleFoot` and `saveLooks`, and adds a capture-phase keydown. Presence uses three keys inside the existing `xw` field: `mc`, `mv`, `mo`. Test hooks live on `window.__mc`. New DOM ids: `#mcHud`, `#mcLock`.
- **Tests:** `ag_mc/mc.js` 28/28 on the merged build, plus mall3, ghost2, atkend, xt2 and hud.
- **Untested:** a second player seeing a mind-controlled traffic car move.

## V114: swimming, diving, deeper water, sea life, wrecks, speedboat, submarine
- **Terrain:** `const OCEAN_LAKE = 1.9, OCEAN_DEEP = 52;` before `REND`. Below the waterline only: `h *= OCEAN_LAKE` (lakes) and `h -= OCEAN_DEEP * sstep(300, 1100, e)` (open sea). groundAt is unchanged at every POI, road, bridge, harbour, house, the city and the V112 mall strips.
- **Vehicles:** `CARS.push(speedboat, sub)`, both secret/hidden. The speedboat sits at both harbour slips (board with F / D-pad up); choosing it on land puts you in harbour water. The sub dives and surfaces (Rise/Dive buttons), has lights and a sonar ping (X / tSN).
- **Copycat:** `subEnter()` goes through `morphTo('sub')`, so dd-car stays 'copycat'. The morph menu filters hidden cars, so a Submarine card has to be added explicitly; that comes with the jet merge.
- **Swimming:** surface stroke with stamina. Diving brings an underwater fog/tint, bubbles and an Air meter. Drowning washes you ashore with health 35. Touch buttons Up/Dive.
- **Sea life:** seabed tiles, kelp, coral and instanced fish schools, all reduced on LIGHT. Two wrecks (sea and lake), drawn only near and low. Each wreck chest pays $10,000 once a day, device-local key `dd-wreck`.
- **Code:** one ocean block before the multiplayer header. It wraps `carPartsC`, `setHull`, `setCar`, `stepPlayer`, `stepFoot`, `footFrame` and `updateCamera`. New ids: `tSR`, `tSD`, `tSN`, `ocHud`, `ocUW`, `ocAct`. Exports go on a separate `Object.assign(window.__drive, …)` line. Nothing new in presence.
- **Perf:** about +4 to +15 draw calls near the coast; frame time within noise.
- **Tests:** `ag_ocean/t/o1–o3, om, omp` (swim, dive, drown, boats at both harbours, sub, wreck once-a-day, multiplayer). On the merged build: mall3, ghost2, xt2 and hud also pass.
- **Test-harness note:** `ag_mc/mc.js` loaded its own copy (`__dirname`), so its V113/V114 runs didn't test the shipped file. It now honours `FILE`; rerun pending.

## V115: casino makeover, $45k prize wheel, security room and wheel rig
- **Rebuild note:** a container reset lost the first V115 draft; this version is a rebuild from the earlier agent's report. Work in progress is now autosaved every 5 minutes to the `wip-autosave` branch (`work/`), and the V113 preflight base sits in `bases/` there.
- **Makeover:** `casDecor(b, gl, grp, W)` replaces the old carpet loop in `buildMallInside`. It adds a patterned carpet, gold-trimmed walls, neon, two-tier chandeliers, glowing game signs from one shared texture, 75 slot machines (`CASSLOTS`) and a grander cashier cage with a vault door.
- **Prize wheel:** 24 segments at (X, Z−106.8), 8.4 m across; you spin at the podium at (X, Z−101.6) for $45,000. The segments are COPYCAT ×1, 250k ×1, 100k ×1, 75k ×2, 50k ×3, 40k ×3, 25k ×4, 10k ×5 and TRY AGAIN ×4. The jackpot calls `unlock('copycat')`, or pays $100k if you already own it. Spin with F, D-pad up or by tapping `#casP`.
- **Escrow:** `dd-wheel` is device-local and holds `{open:{sid,seed,seg,prize,st,paid}, paid:[last 20 sids], last, rig}`. It is saved before any cash moves, pays exactly once across reloads and never touches `dd-casino`.
- **Multiplayer:** casino presence gains `wh:[sid, seg, secs]` (about 25 bytes, dropped about 20 s after a spin). Other players' wheels land on the same segment, and malformed fields are ignored.
- **Turntable:** the Copycat model (`copycatModel()`) rotates on a pad at (X+10.5, Z−107). It is added once in `wheelFrame`.
- **Security room:** at X+36..52, Z−141..−128, with a 4.4 m door, CCTV screens and the seated guard `CAS.guard` at (X+48.7, Z−134.5). The Mind Remote fired at the guard opens the rig console `#whRig` (role=dialog, z-index 70), which lists the 9 prizes plus RANDOM and LEAVE and works by touch, controller and keyboard. The pick is guaranteed on your next spin and is used up only when a spin actually starts. A new line in `mcEndMo` closes the console when the link ends.
- **Code:** state after `CASL` (`WHEELP`, `WHSEG`, `WHEEL`, `CASSLOTS`); `casDecor` before `buildMallInside`; the runtime after `if (casLoad().open) casSettle(true);`, wrapping `casinoFrame`, `casSit`, `readInput` and `updateCamera`. `casPub` gains `wh`. The exports, and V114's ocean exports, sit on their own lines between the Copycat export line and the mall `casDoor` line, which keeps them clear of GitHub-only lines.
- **Perf:** about +5 draw calls (+4 more with the Copycat on the pad) and about +29k triangles in the casino.
- **Tests:** `ag_wheel/t/` smoke 3, wheel 36, wheel2 18, mcwheel 15 and phone (the rig fits and taps at 844×390 and 390×844). Preflight against the V113 base: 0 conflicts, compat --quick PASS.
- **Known gaps:** touch controls still show beside the rig console until the V117 UI pass hides them for any role=dialog panel. A police probe placed inside the security room fails, because of the walls.

## V116: the Copycat's Supersonic Jet
- **Vehicle:** hidden CARS `'sjet'` (type `'sjet'`, plane physics). While you fly it, its numbers are swapped into `PL` each step (`PLJ`: vfly 58, vstall 46, vmax 76, vne 99, thrust 26) and restored from `PL0` afterwards. Mach 1 is game scale, 85 m/s. The design is our own: a grey delta with twin fins, folding gear, afterburner cones, lift fans and a vapour cone.
- **Modes:** VTOL hover (morphing on the ground starts in hover) and jet flight, toggled with H, LB+RB or the touch Hover button. The gear retracts in flight. Morphing back in the air doesn't kill you.
- **Weapons:**
  - nose cannon with heat and overheat;
  - homing missiles: hold the nose on a target for 1 s to lock (the current candidate gets +0.03 so locks don't flicker), 2 missiles, then a reload;
  - flares that break locks.
  
  Firing raises wanted heat. Everything goes over the validated fx path, types 30–33 (30 lock/launch, 31 cannon burst, 32 flares, 33 sonic boom). Other players see the jet, the missiles, the lock warning (`#sjWarn`) and the boom.
- **Sonic boom:** a ring, a vapour cone, a sound and camera shake on crossing Mach 1. It is shared with other players.
- **Controls:**
  - keyboard: V menu, X cannon, B missile, N flares, H hover, Shift afterburner;
  - controller: R3 menu, X cannon, D-pad up missile, D-pad down flares, LB+RB hover;
  - touch: Gun/Msl/Flare/Hover, placed clear of the stick and speed readout.
  
  Two one-line edits in `readInput`: the D-pad leaves the throttle alone when `CAR.sjet`, and `armed` includes `CAR.sjet`, so X doesn't boost.
- **Morph menu:** `MORPH_EXTRA` adds Supersonic Jet, Submarine and Speedboat cards. Each card shows only if its CARS entry exists. The menu title is now "Shapeshift" instead of the real mod's name.
- **Code:** one block right after the three V112 ghost-tap lines. It starts with a `tMorph` pointerup line, has the jet code, and ends with its own `Object.assign(window.__drive, …)` line. It wraps carPartsC, setCar, vehUI, stepPlayer, morphTo, morphPick, mmBuild, morphOpen, netBuild, updateCamera and updateMissiles; the jet wrappers come after the ocean wrappers.
- **Tests (`ag_jet/`):** jettest 47, jetphone 24, jetroom 16 (2 pages), jetpad 12 (mocked controller, including car auto-drive and the plane throttle), smoke 4. The wheel suites pass on the merged build too.
- **Known gaps:**
  - no remote-view variant;
  - the phone HUD shows Mach and heat but no ammo text;
  - the hover keyboard legend repeats the plane's Shift row;
  - not yet checked whether a Mind-Remote victim in the jet can still fire its weapons;
  - on phones the mode toast overlaps the armored-truck banner (for V117).

## V117: phone UI pass
- **Code:** two blocks of added lines only. A CSS block sits before the game stylesheet's `</style>`, plus one line that hides `#sjPad`/`#sjLock` under panels. A JS block (`const UIP`) sits right after `function toast(msg)`. `build.py` in `ag_ui/` regenerates them.
- **Panel state:** every 150 ms, and whenever a panel's `hidden` attribute changes, `html.uiPanel` is set while a panel is open. `uiPlace` is set while placing furniture and `uiBag` while the touch weapon bag is open. Panels that count: `#cas`, the shop card, the map, travel, the keypad, the orbital strike, the TV remote, the mining and truck-door games, and any visible `[role=dialog]`, `[data-dock]` or `[data-modal]`.
- **Docking:** side panels (`#cas`, the shop card, `#mineUI`, `#atkUI`, `#plBar`, `[data-dock]`, and any fixed `[role=dialog]` under 90% of the viewport without `data-modal`) move into the largest area the HUD leaves free, inside the safe area. Their original inline styles come back on close. A panel that already clears the HUD stays put. The wheel rig `#whRig` is `data-modal`, so it stays centred.
- **While a panel is open:** the touch controls step aside (stick, pad, quick bar, Get out, Morph, throttle, Drill, prompts, `#ocAct`, `[data-touch-ctl]`, the jet pad). The weapon bar hides on desktop. Toasts sit above everything (z-index 90).
- **Touch-only cancel buttons:** "Walk away" on the keypad (`closeHack`), "Stop drilling" (`mineCancel`), "Stop" on the truck doors (`atkCancel`).
- **Other fixes:** close buttons are at least 44 px on touch; the morph swatches are 36 px; the TV remote no longer runs off-screen; the keypad uses 6 columns on short screens; the ocean HUD and Mind Remote HUD move below the HUD (`--uiHudL`/`--uiHudB`).
- **Tests:**
  - `ag_ui/uiprobe.js` (25 states × 5 viewports): 797 → 0 failures on the merged build;
  - `uix.js` 36;
  - `ag_jet/ghost.js`: a real CDP touch test of the Morph ghost-tap guard, 16/16 at 844×390 and 390×844;
  - `ag_wheel/t/phone.js` 8: the rig fits, the controls hide, a tap picks;
  - the wheel and jet suites.
  
  The soak check (8 s seated in landscape) failed once under load and passed on reruns, because `#cas` can overlap the HUD for up to 150 ms when the plate widens.
- **Testing note:** pressing a keyboard key in a touch test switches the game out of touch mode. Close menus with a tap in touch tests.

## V118: home vaults, break-ins, SafeHaus security shop
- **Balance:** your cash (`MONEY.v`, `dd-cash`) is what's in your safe. The safe is in your most expensive home. With no home, it's one of 6 wall slots at the new Starter Apartments in the park corner (`blkC(park)`, not a `CITY_RES` entry, so ATMs don't move).
- **Robbery protocol:** presence field `vt = {i, h, d, c, p, k}` (worst case 440 B). Players are addressed by a random vault id saved on the device.
  - **Claim:** the robber claims, and the victim's own game decides. It checks how long it saw the robber standing at the safe, using `NET.now`. One stay backs one claim, and the stay is forgotten after 5 s away.
  - **Answer:** the victim's game answers every claim with a code, including during the cooldown. When it pays, it writes its ledger first, then takes 30% and sends 28% back once, keyed by robbery id. 2% is destroyed.
  - **Robber side:** records the id as paid, then adds the cash. A claim with no answer clears after 45 s.
  - **Limits:** 10-minute cooldown after a robbery. A victim who isn't online can't be robbed.
- **Storage:** `dd-vault` = `{id, d, cd, n, ans, got, pend}`, device-only and money-like. It is written in the same call that changes it, and flushed on pagehide/visibilitychange.
- **Break-in entry points:** a house door is cracked and then opens locally for 120 s. The penthouse is cracked at the lobby and you ride the lift up. The bunker is cracked at the waterfall mouth. The apartment hall is open.
- **SafeHaus** (mall unit 23, `SHOPDEF[22]`) sells:
  - cameras: the owner learns the robber's name and gets a live feed (K or tap);
  - alarm: alerts the owner and gives the robber 2 wanted stars;
  - lasers: alert plus one more dial;
  - reinforced door: 2 dials at the door and one more at the safe;
  - turret: 3 damage every 1.6 s;
  - guard dog: 5 damage every 2.5 s, and the dial spins 1.3× faster.
  
  Turret and dog damage comes from the victim's game through `NET.dm` and only hits someone cracking.
- **Crack game:** touch, keyboard (F / Space / Esc) and controller (D-pad up / A / B). The panels use `data-dock`/`data-modal`.
- **Code:** the main block sits before `const DTMAX`. New lines in `shopStock`, `homeKey`, the keydown handler and `readInput`, plus a `vkFeedCam` line after `updateCamera` in `runFrame`. `vt` is added by a `netSend` wrapper (a proxy over `NET.room` built once per room), and `vaultFrame` runs from a `morphFrame` wrapper, so no shared line GitHub changed is touched. The export lines are in V114 order (Copycat, mall, ocean), with vault and wheel after the ocean line.
- **Tests (`ag_vault/`, FILE now required):** t_rob, t_def, t_extra, t_input, t_shots, t_modes and t_smoke all pass on the merged build, plus the wheel, jet, ghost and UI suites. Preflight against the V114 base: 0 conflicts, compat --quick PASS.
- **Open design points:**
  - nothing in-game shows where a safe is;
  - with all six defenses and perfect play a robber ends at 37 health, and a slow crack without armour can be fatal;
  - a hidden-tab victim never answers, so claims time out;
  - the robber's 28% is lost if they don't come back within 10 minutes.

## V119: the Mind Remote makes you become them, and its victims can't fire the jet
- **Become, don't swap:** one new block right after the `window.__mc = {…}` line.
  - Taking over a person or a traffic car no longer swaps places with portal flashes. Your own body stays where you stood in a trance (a fresh walker model in your own outfit), and you control the person or car.
  - When the link ends (20 s, a second press, or a drop), your mind snaps back into your body, and the trance body is removed.
  - The person you took over is left dazed where you left them.
  - How it's done: `mcStartMo`/`mcEndMo` are wrapped, and `xPortal` is muted during them.
- **Multiplayer:** while a link runs, presence carries `xw.mb = [x, y, z, yaw, FIT]` (the body's spot and your own outfit). Other players build the same trance body (`window.__mc.MCSH`) and remove it when `mb` goes away or the player leaves.
- **Jet fix:** `xNoFire` also returns true while `MC.vic` is set (a line right after `const MC = {…}`), so a mind-controlled player can't fire the jet's cannon or missiles. Flares are defensive and still allowed.
- **Tests (`ag_checks/`):**
  - `become.js`, 2 pages, 9 pass: person, a release by hand and a release by the 20 s timeout, car, and B sees and loses the trance body;
  - `mcjet.js`, 3 pass: it fails on V118;
  - `walk.js`: walking around the cage reaches and picks up the Mind Remote;
  - `mcwheel` 15 pass.
  
  Preflight against the V118 base: 0 conflicts, compat --quick PASS.

## V120: casino games (craps, slots, video poker)
- Block `src/cg_block.js` (ag_games), inserted just before the `what the shops sell` header; exports `window.__games`.
- Single-player, device-local RNG, no presence (`cs: null` while playing). Wraps casSeat, casSit, casLeave, casKey, casPad, casinoFrame; sets `CAS.on` with a stand-in `CAS.want = {cg, g, name}` (no id). Anyone saving a reference to those functions must do it after this block.
- Money: `dd-casino` gained `cg` (the open game, escrow) and `cgPaid` (last 40 settled ids). Bet taken before the result shows; pays once by id; the block has its own boot-time settle (the old casSettle ignores `cg`). All cash through casCash, so the $50k daily cap applies.
- Slots: 6 existing CASSLOTS on the west wall, 3×23 stops, 95.22% return. Video poker: 4 cabinets east wall, 9/6 Jacks or Better, 99.54%. Craps: table at (X−24, Z−129); Pass, Don't Pass, Field, Pass Odds.
- Mind Remote: mcCanUse/mcCanBe already refuse `CAS.on`, so a seated player can't fire or be taken (t/mcgame.js 4/4).
- Tests on the merged build: engine 15, play 39, inputs 36 (incl. the owed blackjack hand), phone 26, room 3, mcgame 4; become 9, mcjet 3, walk 3, wheel suites, jet suites 47/24/16/12, ghost 16, uiprobe 0 failures, t_rob pass. uix soak check flaky on V119 as well.

## V121: mall stores, batches 2–5 (14 stores)
- Source ag_stores: `src/early.js` (before the police-station comment: SHOPDEF entries, shopProps wrapper) and `src/main.js` (before `const _sjUpdateMissiles = updateMissiles;`; export via a Promise.resolve().then Object.assign on `__drive`).
- Units: 2 Gizmo Depot, 3 Lucky Pawn, 6 Velocity Motors, 7 Pixel Palace, 8 Wax Records, 9 Grill Court (jukebox), 12 Rampage Rx, 14 Snap Shack, 15 Fade & Ink, 18 Atlas Intel, 19 Savings Branch (loan), 20 Paws & Claws, 21 Honk & Gloss, 24 Move Studio. Units 1 and 13 still to let; SafeHaus stays unit 23.
- Wraps (chain safely): shopStock, drawShop, pay (receipts), damage, stepFoot, drawMap, netSend (presence proxy adding `ms`), morphFrame. One shared line edited: atrium sign text.
- Saves: dd-mall2 (owned/worn cosmetics, ownership like OWN), dd-pawn (receipts, device-only), dd-bank (loan, money-like), dd-photos (device-local). Presence `ms` = 9 small ints.
- Bank: $5k→$5,750 or $25k→$28,750, one at a time, due 30 min, then taken from MONEY.v (which is the home safe) as cash comes in. Pawn pays 40% once per receipt, receipt removed before cash moves.
- Inputs: J emotes / H horn (ground cars, not sjet); pad LB+RB on foot emotes, D-pad up horn; touch Emote/Horn 44 px. `msBusy()` refuses both while mind-controlled, being someone, controlling, at the rig, sitting, mining, cracking a truck or safe, in a shop/casino/hack/map/morph menu.
- Mall cops: routing and stuck probes pass on the merged build with the V120 casino colliders; rifle cops halt ~15 m away by design.
- Known: photo-booth Save uses an <a download> link, which does nothing inside the artifact viewer (works on GitHub Pages/Android).
- Tests on the merged build: stores 55, mp 11, phone 9, lock 6, copprobe, copstuck; plus all V120 suites, vault t_rob/t_def/t_extra/t_input/t_modes, uiprobe 0. Draw calls on the casino floor 108→113.

## V122: 4-player playtest fixes, photo save
- 4-player playtest (ag_play4, harness h4.js, tests t1–t8): session health, combat, Mind Remote, mall, blackjack, jet, vault, disconnects. Presence peak ~780 B / 47 keys.
- MC-1: a frozen controller or victim tab kept the link for the full 20 s. Each side now sends a heartbeat `xw.mq` that changes every send while a link runs; the other side counts the link live only while `mq` changes (its own clock). Peers without `mq` behave as before.
- MC-2: releasing the remote freed the victim only after the 2 s silence timeout; a newer controller presence without `mc` now ends it at once.
- BJ-1: players sitting at an empty table in the same frame each claimed host and dealt their own seed. A first claim on a never-hosted table (epoch 0) now restarts betting with no seed, so the host is settled before any card. Applies to blackjack, roulette and baccarat. Money: bets lock only at a seeded deal and settle once by their own seed.
- WH-1: two simultaneous wheel spins showed as one; the second is now queued (`WHEEL.q`, one slot) and played after the first. A third at once still snaps without a toast.
- VK-1: `VK.hit` kept robbers who left; a vkVictim wrapper prunes `VK.hit` for absent peers and empty `VK.stay` entries.
- Photo booth Save: a msSaveImg wrapper uses the viewer's downloads service when `window.claude` exists, else the hint "long-press or right-click the photo"; without `window.claude` (GitHub/Android) the old download link runs.

## V123: weather, job ranks, taxi fares, deliveries (FUTURE phase 1)
- Weather (ag_wx/src/wx.js, inserted before the `audio` header): `const WX = {k, t, left, next, i}`, `wxAt(ms)`, `window.__wx` (wxForce for tests). Kinds sun/rain/fog/storm/heat, 6–12 min spells from a seeded schedule on `Date.now()` (2 h blocks), no presence. Wraps updateSky, stepPlayer (grip ×0.90 rain, ×0.84 storm, wheeled cars only), updatePlaces (minimap fog), netUpdate (nametag range in fog). Rain = 1 draw call, bolt +1 during a flash; none on low-power PCs; fades out indoors/space/underwater. HUD icon `#wxIc` after `#clock`, hidden on landscape screens ≤640 px wide (568×320 overlap check). Tests should call `__wx.wxForce('sun')`.
- Jobs (ag_jobs/src/jobs.js, before the photo-booth comment): rep tracks taxi/delivery (photo, fishing, diving, racing shown as coming soon), ranks 1–10, pay ×1.0→×2.5. Taxi fares at curbs (rush rank 3, limo/VIP rank 5 ×5 in nicer cars, rain/storm ×1.5). Deliveries: pizza, packages, ice cream (heat +50%), fragile art (loses value on hits), don't-ask crates from the bunker (rank 6, ×3, 2 stars, 1 in fog). Pay clamp $200–$5k taxi, $300–$8k delivery.
- Saves: `dd-jobs` {v, rep, run, paid[40], n}, money-like, device-local; pay once by run id (paid id saved before addCash); reload resumes a run < 15 min old.
- Presence `jb` = [kind, variant, seed%1000]. Wraps hit, morphFrame, drawMap, netSend (third presence proxy). Jobs button added to `#tMenu` from JS; prompt `#jbP`, status `#jbHud`, panel `#jbPan`. `window.__jobs` for tests.
- Merge glue (V123): jbDo stamps JB.doT; msHorn skips while a job prompt shows or within 400 ms of a job press (D-pad up); a jbFrame wrapper voids the speed bonus if the player moves >80 m in one frame mid-job (teleports).
- Tests: jobs flow 47, reload 24, mp 9, phone 22, merged 7, horn 5; wx core 25, phone 18, draw 20, extra 7; plus all earlier suites and 4-player t1–t8. Draw calls: +1 rain, +1 bolt.

## V124: street races and race betting (FUTURE phase 2)
- Block ag_race/src/race.js (515 lines) inserted before `const _sjUpdateMissiles = updateMissiles;`; exports `window.__race`. No shared line edited.
- Routes: Downtown Dash (1.9 km P2P, 10 cps), Eastside Loop (2 laps, 2.35 km), Harbour Run (1.65 km), Speedway Oval (2 laps, 5.6 km). +2 draw calls while racing.
- Fees $500/$2k/$5k/$10k/$25k (racing rank 1/1/2/4/6). Solo: 3 NPC racers (spline, rubber-band), purse fee×1.6/0.9/0.4 × jbMult. Multiplayer: 20 s lobby at the start line, lock at 3 s, host/epoch like casTable (BJ-1 rule), winner gets floor(fee × acked fees × 0.9); each client credits only itself.
- Finish checks: ordered increasing checkpoint splits, total pace ≤ stock vmax × 1.36 × 1.15, each leg ≤ that × 1.35, ground car only.
- Betting: spectators, odds from local win history (wins+1)/(races+2) normalised ×0.9, floor ×1.05; close at 0.5 s/start; $10k cap per race; pay or refund once by bet id; unresolved after 15 min = lost. NPC bets only in one-human lobbies (voided if a second human joins).
- Decisions: reload during a locked multiplayer race = DNF, no refund (the pot already counts the fee); host leaving mid-countdown refunds all once, mid-race a locked racer takes over; all-DNF keeps fees. `RC.auto` test autopilot ships (checks still apply).
- Saves `dd-race` {v, ent, bets, paid[80], hist, hs, n}: money-like, device-local. Racing rep written to dd-jobs rep.racing. Presence `rc` {h: hosted races, r: my entry} in the main room.
- Wraps netSend, drawMap, jbPanel (racing row), msHorn, jbFrame, respawn (back to last checkpoint), readInput (panel focus / grid freeze), morphFrame. Races menu button.
- V124 merge glue: Jobs panel button row made sticky (`#jbPan>.jbRow`) so Close stays on screen at 844×390 with the racing row.
- Tests: race solo 19, mp 22, hostleave 15, reload 16, cheat 14, odds 16, phone 48, inputs 35, plus every earlier suite.

## V125: fishing, salvage diving, treasure map fragments (FUTURE phase 3a)
- Block ag_fish/src/fish.js (500 lines) before the "multiplayer: everyone with the page open shares the island" comment. No shared line edited. Wraps netSend (presence `fh` = [state, x, z]), drawMap, jbPanel, msHorn, readInput, ocSwim, morphFrame (fiFrame).
- Shared inventory `HAUL` / `window.__haul` (CAP 24 slots; maps take none): haulAdd(item) → id (k /^[a-z]{2,12}$/, t /^[a-z0-9_-]{1,24}$/, n ≤ 48; optional r, val, kg, x, z, w, sd, src; unknown fields dropped), haulList(k), haulTake(id) once, haulValue, haulSellAt(id, mult 0..5, where) pays once (key 's:'+id saved before addCash). Haul panel `#fiPan` (menu `#bHaul`, key I).
- Save `dd-haul` {v, items, paid[160], frags, n, rod, tank, dh, sv, sc, sd}: money-like, device-local. Rep: dd-jobs rep.fishing / rep.diving now live.
- Fishing: 15 species $50–$25k × jbMult; storm odds rare ×2.3, epic ×3, legendary ×6; rods Driftwood (free) / Fiberglass $1.5k / Graphite $6k / Carbon Pro $18k / Titan Marlin $50k; hold-to-cast, tension reel. Fish market North Harbour, scrap buyer South Harbour (base value).
- Salvage: daily-seeded spots near the lake sloop, sea trawler and North Harbour, 4 depth bands; tanks 30 s/30 m (lungs), Steel $3k 60 s/45 m, Aluminium $10k 100 s/60 m, Rebreather $30k 150 s/90 m; double drain below rating (not within 10 m of the V114 chests). Divers only. Storm beach crates keyed by storm id.
- Map fragments: drops 1–15% (fish), 5–11% (salvage), 8% (storm crate); a daily fragment seeded by date (same spot for all, once per device per day); 4 make a map with a seeded dig spot worth $10k–$100k (hold interact 2.6 s, pays once 'd:').
- F sharing: `fiYield` yields F to a hard-coded prompt id list (ocAct, shopP, casP, atmP, gateP, safeP, homeP, moonP, atkP, venP, camP, jbP, rcP); new prompts must be added by wrapping.
- Tests: fish flow 49, world 43, inputs 28, phone 36, mp 14, api 12; every earlier suite passes (Coming-soon count assertions relaxed in ag_jobs/t/flow.js and ag_race/t/solo.js).

## V126: UFO nights, photo jobs, night market (FUTURE phase 3b)
- Block ag_ufo/src/ufo.js before the "V124 street races and race betting" header. No shared line edited. Wraps updateHeld, fiBusy, fiYield, fiLanded, jbFrame, rcFrame, drawMap, jbPanel, readInput, msHorn, morphFrame; capture-phase keydown listener.
- No presence: UFO schedule, drops, newsstand assignments and market prices all come from the shared clock (Date.now()).
- UFO: one event per 30-min slot at a seeded time (gaps 20–40 min, 2–3 min long), ~60% downtown junctions; 4–5 seeded artifact drops for 15 min, each claimed once per player; 4 sets × 5 pieces, $2k–$48.85k, set completion saved (the crawler mech will need it). The beam lifts cruising traffic and two seeded pedestrians (cars go back to the pool).
- Photo jobs: newsstand at a downtown curb (~200, -8), 3 assignments per 20-min window (crash, UFO, wanted player, racer near the finish, rare catch for 60 s); camera P / hold Y / touch Camera; graded framing 55% + distance 45%, D–S; $200–$15k × photo rank; pays once by id. Keep → HAUL k:'photo' + album print. Photo rep live; no "Coming soon" rows left.
- Night market: open while the game sky is dark (~135 s of each 540 s day), seeded dock spot per night; one buyer per category ×1.2–2.0 seeded per game day; sells via haulSellAt(id, m, 'night'); complete set ×1.5 (≤ ×5 per piece); refused by day, away, or busy.
- Saves: `dd-ufo` (claims, pieces, done mask, completions, set sales) and `dd-news` (assignment, paid ids, subjects, pending photo metadata; no image): money-like, device-local.
- Draw calls: UFO in view +3, market +2, newsstand +1.
- Tests: ufo sched 16, pickup 16, photo 30, market 16, drawcalls 6, phone 63, inputs 41, busy 23, more 12; every earlier suite passes.

## V127: passive businesses, the food truck, and integration glue (1797380680-ff00)
- **Businesses** (`ag_biz/src/biz.js`, inserted before the V126 header), `window.__biz`:
  - `bizRegister({id, name, kind, price, upkeepPerHr, ratePerHr(ms), pos, ...})`.
  - 7 sites: ice cream (Central Park, South Beach), hot dogs (Lookout Park, North Beach), a car wash with a Repair bay add-on, and parking lots at the mall and the Speedway.
  - Income accrues in 1-minute cells from the collect clock, with a 10 h cap and upkeep deducted. Weather and crowds change the rate.
  - Controls: F or D-pad up at a site, O or the Business menu button opens the panel.
- **Food truck** (`ag_truck/src/truck.js`, before `const _sjUpdateMissiles`), `window.__truck`:
  - CARS id `ftruck`, $45k.
  - Customizing: paint, menu, roof prop, and grill/fridge/speaker upgrades.
  - Serving: F at the truck. Customers queue and pay into a till, which cashes out once.
  - Demand follows crowds (race lines, the casino at night, the mall, crash scenes) and the weather. HAUL fish become premium fish & chips.
  - Money-like writes happen only in the tab holding the Web Lock `dd-ftruck`.
- **Glue** (`ag_int/src/glue.js`, after the truck block):
  - One prompt per press at shared sites: in the truck, the truck wins; on foot, the business wins when it is for sale or has ≥ $100 pending.
  - One panel at a time.
  - `dd-bizg` enforces sales made on this device and the level each clock runs at, so an older imported `dd-biz` can't resurrect a sold business or reprice past income.
  - casSettle, wheelPay and vkAnswer are de-duplicated across tabs (the biz block's dd-cash storage listener made double settles stick).
  - The touch menu and the business and truck panels now scroll by finger. A document touchmove handler blocked this before; jobs and fishing panels still have that old issue.
- **Save keys:**
  - STATE, newer wins: `dd-biz` (ts), `dd-truck` (t).
  - Money-like, device-local: `dd-bizc` (collect clocks, banked income, paid ids), `dd-ftill` (stock, fish lots, tills, paid ids), `dd-bizg` (sales here, clock levels).
  - Device-only: `dd-ftlock` (lock heartbeat).
  - sessionStorage: `dd-ftab`. Web Lock name: `dd-ftruck`.
- **Presence:** `ftk` (8 chars: paint, serving, prop), sent only while driving the truck. V126 peers render it as a Coupe and ignore `ftk`. A v126 host won't count a race finished in the truck.
- **Cross-tab:** the biz block's storage listener adopts `dd-cash` from other tabs and never writes back.
- **Tests:**
  - ag_biz/t: 9 files.
  - ag_truck/t: 10 files.
  - ag_int/t: park, mp, imp, cash and menu.
  - All 69 suites pass; uiprobe has 0 failures.
  - Preflight vs V126: OK, 0 conflicts.

## V128: mall units, billboards, panel touch-scroll (1797390090-058e)
- **Block** `ag_mall2/src/mall2.js`, `window.__mall2`. It goes after the V127 glue and before `const _sjUpdateMissiles`.
- **Mall units:** two empty units can be leased as a coffee bar, phone repair, jeweller or toy store. Each unit registers through bizRegister only once owned.
  - **Robbery** follows the vault rules:
    - The owner's game decides from the stay it saw.
    - The ledger is written first, then the take comes out of pending; the collect clock never moves.
    - The robber is paid once per raid id.
    - A 15-minute cover follows a raid, including one refused by the guard or alarm.
    - The owner must be online.
  - **Shop security:** alarm, guard and floor safe. Each adds upkeep.
  - **NPC shoplifters:** small seeded takes in 20-minute slots, each slot paid once.
- **Billboards:** six spots beside the coast highway.
  - NPC advertisers pay rent.
  - Player ads use an offer → accept → pay → credit handshake, paid once by id on each side.
  - Faces are 3 shared CanvasTextures, drawn with fillText. Peer text is regex-checked and limited to a safe charset.
- **Touch scroll:** a passive touchmove listener on #jbPan, #fiPan, #nmPan, #nwPan, #rcPan, #cas, #shop and #mlPan.
- **Saves:**
  - `dd-mallu`: shop type and security, tied to the dd-biz buy time. STATE here; GitHub keeps it device-local, like dd-biz.
  - `dd-mallr`: money-like and device-local, never imported.
- **Presence:** `m2`, at most 39 B.
- **Multi-tab fix:** mlRobber and mlBuyer scan every tab of the owner for the answer.
- **Test fixes for old flakes:**
  - fish flow line 59 sets `FI.ph=0; FI.surgeT=9`. The reel window's random phase was failing about 14% of above-common fish.
  - jobs flow line 67 calls `setWx('sun')`. Fog gives 1 star instead of 2.
- **Tests:** ag_mall2/t has 13 suites, including tabs2 (64 checks). The full 80-suite run plus reruns all pass. Preflight vs V127: OK, 0 conflicts.

## V129: stock market (FUTURE phase 5) (1797407823-c193)
- **Block** `ag_stock/src/stock.js`, `window.__stock`. It goes right after the `window.__mall2 = {…};` statement.
- **Six companies:** Velocity Motors, Coastline Gaming, Harbor Retail Trust, Seaboard Petroleum, Coast Insurance, Caldera Gold & Mining.
  - Prices are deterministic from Date.now in 1-minute ticks, so every player sees the same price.
  - Events come from the wxAt weather schedule, the UFO schedule and seeded clock events. `skEvents('erup', a, b)` is the hook for the phase-6 volcano.
  - A player's own trades only change `dd-stockn`, a local cosmetic "your view" key. They never move the shared price.
- **Trading:** 1.5% fee with a $10 minimum, at most 2,000 shares per company.
- **Dividends:** every 4 h on the fewest shares held during the period, paid once by id `d:CO:period`.
- **Controls:** U key, the Market menu button, or L3+R3 on a gamepad. A ticker runs on the newsstand roof.
- **Balance:** about $70k/week at most.
- **Locks:** every trade and dividend runs inside Web Lock `dd-stocks`.
  - When storage is shared and Web Locks are missing, it is refused and the panel shows "Trading is off". A failed lock request is refused too, with a toast.
  - Memory-only storage trades unlocked.
  - Without this rule, two tabs made money from nothing (+$400..+$2,271).
- **Saves:**
  - `dd-stocks`: money-like and device-local. Never imported or synced.
  - `dd-stockn`: device-local and cosmetic.
  - No presence.
- **Known V127 bug, worked around here:**
  - The biz block's `dd-cash` storage listener copies `e.newValue`. A late event can roll MONEY.v back to an older amount, and the next addCash then saves it.
  - stock.js adds a second listener that re-reads the stored dd-cash and never writes.
  - Proper fix later: the V127 listener should read `localStorage.getItem('dd-cash')`. The stock workaround can then go.
- **Test-harness fixes** (old flakes, also on v128):
  - `ag_mall2/t/mh.js` turns NPC shoplifters off before the first frame. A reloaded page was firing one at once.
  - `ag_jobs/t/flow.js` uses a fixed clock and sun, re-teleports when there is no drop-off prompt, checks rep against the hits recorded, and clears the 0.8 s hit cooldown.
- **Tests:** ag_stock/t has 10 suites (164 checks), including tabs (13 checks, exact cash and holdings across tabs). The full 91-suite run passes. Preflight vs V128: OK.

## V130: Coast Grand Prix (FUTURE phase 6, step 1) (1797424363-c09f)
- **Block** `ag_gp/src/gp.js`, `window.__gp`. It goes after the `window.__stock = {…};` statement and before `const _sjUpdateMissiles`.
- **Course:** the coast highway southbound, North Beach (z −2420) to South Harbour (z 3000). It is 5.4 km with 27 gates, built with `rcBuild`.
  - A gate counts if the path driven between frames crosses it. A finish must pass `rcCheck`.
- **Schedule:** from Date.now alone, so every device agrees.
  - A round every 2 h on even UTC hours: 84 a week, Monday 00:00 UTC to Monday.
  - Each round is open 30 min and settles at minute 36.
- **Field:** 10 seeded pros. Their times come from rnd2 on round and week ids, and ghost cars show them. Peer results arrive in presence and are shown only, never paid on.
- **Money:**
  - Entry $15k per round, at most 8 starts a week. No refund; a reload mid-run is a did-not-finish.
  - Purse: P1 $40k, P2 $25k, P3 $15k, P4 $8k, P5 $5k.
  - Points 25-18-15-12-10-8-6-4-2-1; the best 5 rounds count.
  - Week end: $600k plus the GP Trophy car (`gptrophy`, paid once by week id), $250k, $100k.
  - Bets on the fastest pro: odds ×1.05–×10 after a 10% cut. Limits: $5k a round and $25k a week.
  - House worst case: about $1.0M a week.
- **Tie-ins while a round is open:**
  - bzRaceLive crowds at both ends.
  - ftCrowd +1.5 for food trucks within 200 m.
  - Owned billboards get a +50% sponsor premium through bzBonus. Unsold boards show the GP face.
- **Saves:**
  - `dd-gp`: money-like and device-local, never synced or imported. The ledger is written first, then addCash once.
  - The Web Lock is a copy of skLocked on the same lock name, `dd-stocks`.
  - `dd-unlock` gains `gptrophy`, through the base unlock().
- **Presence:** `gx` = [week, points, round, time], at most 27 B. Peers are sanitized. 48 of 64 presence keys are now used.
- **Wrapped functions:** netSend, bzRaceLive, ftCrowd, mlBoardText, drawMap, bzBusy, fiBusy, ufBusy, ftYield, jbFrame, rcFrame, msHorn, msEmoMenu, skPanel, respawn, readInput, morphFrame.
- **Controls:** `.` key, the "Grand Prix" menu button, LB+RB in a road car.
- **Old peers:** a V129 peer draws a gptrophy driver in CARS[1] (fallback at remote car lookup).
- **Known issue, also on V129, fixed in V131:** at 568x320, a real key press (I) turns touch mode off. The desktop dock then counts the off-screen `.speed` readout as an obstacle, and #fiPan gets a max-height of about 1,000 px and runs off-screen. It only affects a small screen with a keyboard. Opened from the bHaul tap it is fine.
- **Test changes:**
  - `ag_mall2/t/touch.js`: the filler is taller than the panel's max-height, and CLOSE removes `.__fill`.
  - `runall.sh` adds 10 ag_gp suites, for 101 in total; the backup is runall.sh.bak129.
- **Flake:** `ag_int/t/mp` page.goto load timeouts happen on both v129 and m130 (harness).
- **Tests:** the full 101-suite run passes. Preflight vs V129: OK.

## V131: sunken galleon (FUTURE phase 6, step 2) (1797431825-8f72)
- **Block** `ag_gal/src/gal.js`, `window.__gal`, prefix gn/GN. It goes after the `window.__gp = {…};` statement and before `const _sjUpdateMissiles`.
- **Site:** the deep channel off South Harbour, centre about (−150, 3760), radius 110 m, floor about −60 m. The wreck pose (spot, heading, list) is seeded per storm. The map shows a dashed circle.
- **Schedule:** from the clock alone. Each 8 h cycle has one galleon storm: the first weather storm after a seeded start time. That is 3 a day, each lasting 6–12 min. The Haul panel shows when the next one starts.
- **Gating:** dive rank 10, a whole treasure chart (spent when the hold opens), a galleon storm up now, and a $25k permit for that storm (it can be bought ahead, and one is needed for each storm).
- **Dive:** six chests (a strongbox at about −52 m, five in the hold at about −59 m). Pry one with F, D-pad up or a tap, staying close for 2.5 s. Carry 2 per trip; they pay when you surface. Death, blackout, teleport or leaving the water drops what you carry.
- **Payouts:**
  - "The Mother Lode", once ever: $400k plus one of 6 legendary relics (lab range $200k–$800k).
  - "The weekly hoard": $150k, once per calendar week, with a 72 h cooldown.
- **Hooks for the volcano and lab:** `__gal.relic()`, `relicId()`, `GNREL[].lab`, `GNTIER`, `gnWindows(a,b)`.
- **Saves:** `dd-gal` is money-like and device-local, never synced or imported. It holds permits `p:<win>`, chests `c:<claim>:<i>`, spent charts `mu`, `done`, the open claim `cl`, and the relic `rel`.
  - Every money step runs inside the Web Lock `dd-stocks` (a copy of skLocked) and adopts the stored dd-cash first.
  - A clock more than 2 min behind `seen` moves no money.
  - The spent chart is wrapped in fiMaps/fiDigPay, so an old dd-haul cannot dig it.
- **Controls:** no new binding, menu button or presence field (still 48 keys). F at a chest uses a capture-phase keydown with stopImmediatePropagation. D-pad up is handled in a readInput wrapper. The Haul panel gets a "Sunken galleon" section with a permit button.
- **Wrapped functions:** fiMaps, fiDigPay, ocWashUp, msHorn, readInput, morphFrame, drawMap, fiPanDraw.
- **Dock clamp:** `gnClampDock` clamps every `[data-ui-dock]` panel to innerHeight−6 and makes it scroll. It runs on dock changes, on resize, and every 0.15 s.
  - The proper fix belongs in base `UIP.freeRect`, which takes off-screen obstacle tops as the bottom edge unclamped.
- **Known limitation:** `JB.rec` is cached per tab, so a second tab opened before rank 10 refuses the galleon until it reloads. It fails closed.
- **Draw calls:** +0 away, +1 at the surface (merged wreck, 780 triangles), +2 under water.
- **Tests:** ag_gal/t has 11 suites. `runall.sh` now has 112 suites (backup runall.sh.bak130); the full run passes. Preflight vs V130: OK.

## V132: alien tech deal and the Starhull Crawler (FUTURE phase 6, step 3) (1797450007-973f)
- **Block** `ag_mech/src/mech.js`, `window.__mech`. It goes after the `window.__gal = {…};` statement and before `const _sjUpdateMissiles`.
- **Site:** a hidden hangar about 45 m from the UFO Crash Site (POI ufo2); the prompt works within 13 m. `__mech.setSite(fn)` is the hook for the future war-room bunker, and `setSite(null)` restores the hangar.
- **Assembly:** needs a full UFO artifact set held now (five pieces; the cheapest set is used first) plus a $60k fee. It is refused while a built crawler is still waiting for a decision.
- **Look:** an original six-legged crawler about 10 m tall: red visor, mandibles, spiked pauldrons, five back spines, blade claws and a chest cannon. The tentacle legs walk in a tripod gait. It costs 3 draw calls with no shadows; the hangar adds 1 within 500 m.
- **Movement:**
  - It climbs walls, walks roofs, steps over car-height blocks and ignores traffic.
  - Towers and the lighthouse push it out.
  - Sea, respawn, teleport and road placement reset it to the ground, level, and a NaN height is rescued.
  - It takes half damage.
  - rcEnter and gxCanEnter refuse it.
- **Cannon:** the bazooka rocket through launchRocket, one shot per 3 s, not while a panel is open. Ammo is unlimited.
- **Payouts** (each crawler is decided once):
  - Government: the first sale ever pays max($450k, 3.6 × piece value); later ones pay max($150k, 3.6 ×). At most one a week, 72 h apart.
  - Night market: 1.65 × the government price, capped at $1M, after dark only. The buyer is seeded at build time: 55% pay in full, 25% pay 55%, 20% are a sting (pay $0, crawler seized, three stars).
  - Keep: base unlock('crawler'); one kept crawler at a time.
- **Saves:** `dd-mech` is money-like and device-local.
  - Paid once by id, with the ledger written first.
  - Every step runs inside the Web Lock `dd-stocks` (a copy of skLocked), adopts the stored dd-cash first, and has a clock-back guard.
  - Spent artifact ids are kept in the ledger; haulSellAt and ufHeld are wrapped so the pieces can't be sold or reused.
  - A decided crawler is marked `m:<id>` in dd-haul's paid list. That list keeps only the last 160 entries, so a mark can eventually drop off.
- **Presence:** no new field. The walk comes from `vel` and the climb from `q`. V131 peers see a Coupe (the CARS[1] fallback), standing vertical while the crawler is on a wall.
- **Wrapped functions:** makeCar, stepPlayer, netSend, updateCamera, getOut, setCar, rcEnter, gxCanEnter, respawn, teleport, placeOnRoad, damage, drawMap, fiPanDraw, haulSellAt (+HAUL.haulSellAt), ufHeld, msHorn, readInput, netUpdate, morphFrame. Capture-phase key handlers for F (at the hangar) and X (in the crawler).
- **Controls:**
  - Walk / climb: W/S/A/D, the triggers and stick, or Gas/Brake and the stick on touch.
  - Leap: Space/E, A, or the touch Leap button.
  - Cannon: X, X, or the touch Cannon button.
  - Get out: Z, B, or Get out.
  - Hangar: F or D-pad up.
- **Tests:** ag_mech/t has 10 suites; `runall.sh` now has 122 (backup runall.sh.bak131). The full run passes, after fixing a test-timing problem in move.js. Preflight vs V131: OK.

## V133: volcano gold rush (FUTURE phase 6, step 4) (1797456020-2776)
- **Block** `ag_volc/src/volc.js`, `window.__volc`. It goes after the `window.__mech = {…};` statement and before `const _sjUpdateMissiles`.
- **Volcano:** Mount Cinderback, the natural peak at (2508, -644), about 89 m high. The ground is unchanged. A basalt crown is painted through the `tColor` wrapper, and one merged mesh holds the rim, boulders and vent.
- **Schedule:** 3 h slots; slot j erupts at minute `30 + floor(rnd2(j,7151)*121)`. That is 8 a day, 1–5 h apart.
  - Phases: 10 min rumble, 4 min lava (the front moves 2 m/s), 3 min cooling.
  - The gold field then stays open until the next eruption, and the yield halves every 45 min (30% floor).
- **Stock link:** the stock `erup` row is retuned through `__stock.SKEV`, and `skEvTick` is wrapped. Caldera Gold & Mining now reacts to these exact eruptions.
  - In a room mixed with V132, Caldera quotes differ near eruptions: 0.74% on average, 7.3% at most.
- **Visuals:** the lava is a ribbon mesh with a small shader, the glow an additive sprite, the ash 72 preallocated points, and the veins one InstancedMesh of 24. No shadows, no lights.
  - Extra draw calls: +0 idle in town, +2 in town mid-eruption, +4 near the volcano.
- **Lava damage** goes through base damage(): on foot 26/s, in a car 34/s, 8/s while cooling. The crater pool does 40/s during the eruption and 12/s while rumbling. Aircraft are immune.
  - A respawn spot in lava moves you to the road.
  - Nothing hurts for 5 s after a respawn or 3 s after a load.
- **Veins:** 6 per eruption, seeded and the same for every player. Each holds 6–16 oz at $2,000/oz × freshness, paid to cash.
  - Mining takes 5 s by hand, 2.5 s with the lunar drill (Y) out, or 1.5 s in the Starhull Crawler.
  - A fresh eruption pays $72k–$192k.
- **Sink:** a $15k permit per eruption, at most 2 a UTC day and 6 a week. The worst case is about $1.06M a week.
- **Saves:** `dd-volc` is money-like and device-local.
  - Paid once per vein per eruption, ledger first, inside the Web Lock `dd-stocks`, adopting the stored dd-cash first.
  - Clock-back guard; no pagehide writes.
- **Presence:** `vc` = [eruption minute % 1e6, mined mask], 16–17 B, sent only after you have mined the current eruption. It is display only ("N got here first"). Peak use is 49 of 64 keys, 741 B.
- **Wrapped functions:** skEvTick, skTicker, tColor, terrainH (only during buildProps), buildProps, drawMap, fiPanDraw, fiYield, msHorn, readInput, morphFrame, netSend.
- **Controls:** hold F at a vein (captured only there), hold D-pad up, or hold the touch "Hold to mine" button. The permit is bought in the Haul panel.
- **Hooks:** `__volc.setSite(fn)` for the Volcano Lair; `__volc.gold()` gives the raw and refined gold and the recent lots, for the refinery; `vcWindows(a,b)`.
- **Tests:** ag_volc/t has 12 suites; `runall.sh` now has 134 (backup runall.sh.bak132). The full run passes. Preflight vs V132: OK.
