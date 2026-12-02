# HERO-RAEL — Ra'el the Controlled, the 24th hero (h23)

Owner `h23:hero-rael`. Spec (normative for his content): `.tmp/h23/addendum-rael.md`; plan `.tmp/h23/plan.md` §1.5; contract
`docs/notes/h23-contract.md`; the user's words `.tmp/h23/request.md`. The id is `rael`; the name is written Ra'el with the
straight apostrophe U+0027 everywhere (source: `'Ra\'el'`). His own word for himself is lower-case "master" (hello pool only).

## Files and run commands
- `js/data/heroes/rael.js` (the kit, the orb, Wildfire, Kindled, the pair's lines `DD.Rael.PEB`, `DD.Rael.stats`),
  `tests/content/hero_rael.js` (21 suites `hero_rael: ...`, no apostrophe in a title), this file.
- `bash tools/test.sh "suite=hero_rael&isolate=rael"`; with the cast (the pair, Ellaria's corgi in the friendly-fire sweep,
  the spring): `isolate=rael,heroes/pebbles,heroes/ellaria,heroes/dorkhai,heroes/priscilla`. `&sim=1` adds the zz probe.
- Sanity sims (seed block of plan §3.1, forced parties): `bash tools/sim.sh "debug=1&raw=1&seeds=30&from=160600&stop=2&party=rael,betty,kiri,josiah"`
  (then `party=rael,pebbles,betty,josiah` at 160700).
- Probe harness: `.tmp/h23/harness/rael/{probe.html,run.sh}` with `orb.js`, `wildfire.js`, `pair.js`
  (`bash .tmp/h23/harness/rael/run.sh "p=orb.js&wait=900&stop=scorch&q=debug%3D1%26fixtures%3D1%26isolate%3Drael%26rot%3D37.5" <out.json>`;
  `SHOT=<absolute png>` takes a screenshot instead).

## Summary and the user's brief
"A male elven wildfire druid, Pebbles's master; lots of interactions with Pebbles, no gameplay bonus; pretty much ranged
fire spells, including a flaming orb that is an AoE damage orb he can move around." Ra'el the Controlled, Elf, Wildfire Druid,
he/him, 24 HP (+4), AP 3, move 4, init 0, armor 0, complexity 2, colour `#c8512a` (ember; Pebbles is `#ff9d2e`, Dorkhai `#a3423a`).
The joke: an elf who has watched forests burn and grow back for centuries and calls fire gardening; every blaze is "a controlled
burn". How he came to be Pebbles's master is never said.

## Kit (level by level)
| skill | I | II | III |
|---|---|---|---|
| Strike a Match (basic, 1 AP, range 4) | 4 fire + Burn 1 | | |
| Flaming Orb (2 AP, summon, range 4, cd 3 / 3 / 2) | orb 8 HP, Scorch 3 | 10 HP, Scorch 4 | 12 HP, Scorch 4 + Burn 1 |
| Flaming Stick (2 AP, spell, range 5, cd 1) | 7 + Burn 1 | 9 + Burn 1 | 11 + Burn 2 |
| Wildfire (2 AP, spell, range 4, cd 2) | Burn 2, 2 rounds | Burn 2, 3 rounds | Burn 3, 3 rounds |
| Flashover (1 AP, spell, cd 2, a Burning foe) | 2 per stack (max 8), adjacent Burn 1 | 3 per stack (max 12), Burn 1 | 3 per stack (max 12), Burn 2 |
| Fan the Flames (1 AP, utility, cd 2) | +as many stacks, at most 2 | 3 | 4 |
| Backdraft (1 AP, cd 3, around the orb) | 3, push 1 | 4, push 1 | 5, push 2 |
| Cinder Step (1 AP, utility, cd 2) | range 4, Wildfire 2 rounds | range 5, 2 rounds | range 5, 3 rounds, 3 Block |
| Hot Potato (2 AP, spell, cd 1) | 5, hop 4 | 6, hop 5 | 7, hop 6 |
| Heat Haze (1 AP, spell, cd 2, around the orb) | r 1, Weakened 1 turn | r 2, 1 turn | r 2, 2 turns |
| Nature's Reset Button (100 Hype, 2 AP) | 10 fire + Burn 2 to every foe within 3 of the orb (of him with none); the ground burns as Wildfire 2 rounds | | |

- **The orb** `rae_orb_summon` ("it"): flying hero-side summon, one at a time, HP 8 / 10 / 12 by the conjuring level (hpMult), 2 AP
  of its own on his turn group, move 3 for 1 AP, never provokes (`flags.noProvoke`), fire-proof (`resist.fire 0`), tag `sphere`
  (comboSkills matches a 4+ letter tag), custom sprite, 0 AP on the turn it is conjured, acts while he is down, no revive. Its skill
  `rae_scorch` (owner `summon`): every foe on the 8 tiles around it, 3 / 4 / 4 + Burn 1, once a turn. **Foes only, ever.**
- **Wildfire** is its own surface `rae_wildfire` (hurts only the other side by base side, never the plain `fire` surface, so it
  feeds no Hot Dog); the tile set is `wildfireTiles(ctx)` (a plus, one spread step over burning tiles, at most 13, deterministic).
  Oil, brambles, webs and barrels in it burn as the world's own fire (the player's choice; counted apart as `oilBurn`).
- **Kindled** (`rae_kindled`, 3 turns): "his fire is on it". Every Burn he or the orb applies goes through `kindle()`
  (Burn + Kindled, source = Ra'el even when the orb acts). Silence touches five spells (Stick, Wildfire, Flashover, Hot Potato,
  Heat Haze); the basic, the orb, Fan, Backdraft, Cinder Step, the signature and Scorch are not spells.
- Items: The Eternal Pilot Light (legendary weapon, +10% damage; the first destroyed orb of a fight refunds Flaming Orb's cooldown),
  Flame-Retardant Robe (Allegedly) (rare armor, +4 HP, +1 armor, stats only), Marshmallow on a Stick (rare trinket, Marshmallow
  Break heals 5).

## D9 statement (the one conditional heal)
Marshmallow Break: when a Kindled foe dies Burning (the fire jumps to the foes next to it: Burn 2), he heals himself 3 HP (5 with
Marshmallow on a Stick) through `DD.Act.heal(r, r, n, { via: 'lift:rael' })`, once a round, after an `active()` check. His only
heal; self only; no HP-threshold read (the same request at 1 HP and 23); never a button, a revive or a combat-start HP / Block; a
heal of 0 does not spend the round; the healers of others stay Ellaria, Josiah, Valdris; Ellaria untouched. `WORN['lift:rael']`
is `rae_marshmallow`. Sim (30 seeds, acts 1-2, party rael / betty / kiri / josiah): 1.9 calls a fight, 3.0 HP a fight, all self.

## The pair (Pebbles; plan D11, D19)
`DD.Rael.PEB` (9 moments, 35 exchanges), `PEB_CHANCE`, `setCosmetic(on)` in his file, copied from Dorkhai's Hjalmar pattern: barked
literally on the units with `Act.bark`, log last, only with both ACTIVE hero units (`pdown`: Pebbles is the one down), never
while `Act.simulating`, once a fight a moment, `DD.rng` only. A pair exchange replaces the generic bark of the same beat (orb, fire,
kill, signature) so two bubbles never crowd him. **No gameplay bonus**: the string `pebbles` is only in `pebblesOf` and the
`onAllyDowned` check; the suite `NO GAMEPLAY BONUS` pins it (source scan, previews of Ra'el with Pebbles or a stand-in, Pebbles's
previews with Ra'el or a stand-in, two seeded AutoPlay fights with the cosmetic switch on / off: units, HP, positions, statuses, Hype
and the `state.rng` stream bit-identical). `pebbles.js` and `hero_pebbles.js` are untouched. Sim with Pebbles: 3.5 exchanges a fight.

## Stats counters (`DD.Rael.stats(cs)`, plan D18)
`turns, conjures, orbTurns, orbDeaths, orbRoundsAlive, scorchUses, scorchHits, scorchDmg, raelDmg, burnJumps, jumpBurn, marshFires,
marshHp, wildfireTiles, wildfireBurns, allyHarm, oilBurn, pebExchanges, firstConjureRound` (real fights only, in `u.data.rae.st`,
pure and JSON-safe). `allyHarm` is measured around every execute (HP lost or Burn gained by any other hero or summon that is not his
orb) and is 0 in every fight of both sims; `oilBurn` is the plain oil / bramble fire the player lit on purpose.

## Numbers (sanity sims, seeds 160600-160629 and 160700-160729, acts 1-2, `stop=2`)
Orb in 96-99% of his fights, conjured by round 2 in 88-90%; orb survives 2.1 rounds; **Scorch 0.9-1.2 uses a fight, 1.4 foes a use,
orb share of his damage 10-11%** (T8 asks for >= 2 uses, >= 1.8 foes, 25-40%: UNDER; the orb's danger term keeps a 8-12 HP body out
of a crowd, and `rae_scorch.aiScore` (2 per foe, 1.5 per extra) did not move it from 0.89 to 1.1; the knobs are orb HP +2 and Scorch
+1, plan section 22); burn jumps 2.1-2.4 a fight; Marshmallow 1.0 fires, 3 HP; `allyHarm` 0; 0 errors, 0 DD.warn; Ra'el wins 24-26 of 30
in those two forced parties (not a balance reading: BAL owns the numbers).

## Deviations
1. **Scorch's cooldown is 0 with a once-a-turn gate (`canUse`: `slot.usedThisTurn`)**, not "cooldown 1": the engine's cooldown N
   means "unusable for the next N turns" (cd 1 = every other turn). Gate text: `Already scorched this turn.`
2. **The conjure's aiScore** counts foes within 7 of the tile (`ORB_SIGHT`), not 4: the orb flies 3 a turn, and with 4 the sim never
   opened a fight with it (2 of 8 fixture fights by round 2; now 90% by round 2 in the sim).
3. **`rae_scorch.aiScore`** is 2 per foe in its ring plus 1.5 per extra (the addendum priced one foe at 0): a knob, see Numbers.
4. **The conjure refuses a pit tile** (`canTarget`: `No room for an orb there.`): `Act.summon` moves a flyer off a drop tile, so what
   the card shows would not be what happens. Water and other floors a flyer can hover over are fine.
5. **Backdraft's push costs an ALLY nothing when the pushed foe is blocked by one** (`bump: 0`; the sim found Betty bumped by a
   pushed foe, a 0-tolerance gate). Foe-into-foe, wall and object bumps keep the engine's bump damage.
6. **Cinder Step's and the signature's descs name the Wildfire's Burn** ("Wildfire (Burn 2)") so desc == execute is readable.
7. **A tile that is already on fire (the plain `fire` surface) is left as it is** by Wildfire's lighting; only oil, brambles, webs and
   other things that react to fire burn as plain fire; everything else becomes Wildfire.
8. **The `hurt` moment skips a killing blow** (the down moment is the beat); the victory log line "Pebbles and Ra'el agree, loudly,
   on who is whose master." became "... on who is walking whom." (lower-case "master" lives in the hello pool only).
9. **Kindled's desc is a function** and **Fan the Flames' icon is 🪭** (the generic Rally skill owns 🌬️: a kit-suite rule).
10. **The orb's summon desc says "acts on Ra'el's turn"** (the construct sweep bans "his" in a summon's own text).
11. **Charmed**: `Grid.hostile(a, b)` reads the TARGET's own side, so a charmed FOE is still a foe to every hero (Ra'el hits it);
    the friendly-fire sweep therefore charms a HERO instead. Wildfire burns by base side: a charmed foe on loan still burns (Ellaria's
    brambles' precedent).

## Requests
- `tests/engine_tests.js` (contract owner / lead), suite "engine: name words (h23)": it fails once he registers, for two reasons
  that are the suite's, not his: (a) section 2 asserts no registered name changes its words, but `heroes/rael "Ra'el": [] -> ["Ra'el"]`
  is the intended change (exempt `rael`); (b) section 3 swaps the real `rael` for the stand-in `test_raelish` (same id COUNT), and
  `actions.js` `heroNameTests()` caches its list by the NUMBER of heroes only, so the cached list still names `rael`
  and drops the stand-in's lines (3 asserts). Fix in the suite: bust the cache (register and delete a throwaway hero first) or key it
  by the ids joined (`actions.js`, not mine).
- `tests/content/integration.js` (integrator), CONSTRUCTS loop: `(sd.skills || []).length >= 2` ("its own skills") fails for the orb,
  which has ONE skill by design (Scorch). Make the floor per owner (1 for `rael`, 2 for Biz) or drop the `>= 2` for him. Also
  `ALL` / `REAL` / `HERO_PREFIX` (`rae`) / `PENDING_HEROES`, as the contract lists.
- Balance (BAL): the orb's damage share and Scorch uses are under T8 in the sim (Numbers); knobs in order: orb HP +2 each level, Scorch
  +1, a ready orb at III (plan section 22). Hero numbers may be raised before ship, never nerfed after.

## DESIGN §6 brief (h23)
No deviation from the brief the contract pasted into DESIGN §6 (the deviations above are inside it: a once-a-turn gate instead of
a cooldown value, which the brief does not state).

## READY
READY: hero-rael

## Review (h23)
Adversarial review of the landed Ra'el (reviewer). Verified by running code: the hero suites, three new fuzz / purity suites, and forced-party
sims from the plan's block (161300-161329 party=rael,ellaria,josiah,kiri; 161600-161629 party=rael,pebbles,josiah,kiri).

### Found and fixed
1. **allyHarm was not 0 with Ellaria's party** (8 of 606 fights, the counter prints "MUST BE 0"; the owner's own sim had no Ellaria / corgi in
   it). The damage was `cause=bump` on a corgi, a raven, a duck or Ellaria. Traced with a stack capture inside `guarded()`:
   `Act.push < Act.knockback < onDealDamage` = a wearer's ITEM (Big Stick (Diplomatic Edition), Mjölnir's Cousin Darryl) knocking back the foe
   Ra'el just hit; the engine's bump then costs the ally behind the foe 3. That is `items.js` behaviour for every hero, not his kit. Fix:
   `guarded()` measures knockbacks apart (a temporary wrap of `Act.knockback`) and does not count them as allyHarm. Request below.
2. **Backdraft's collision rule is now decided after the push, not before.** `pushAway` used to scan the path for an ally (up to `n`
   tiles) and pass `bump: 0` only then; a slide on ice, a lengthening hook or any path the scan did not model could still route the engine's
   bump into an ally. It now pushes with `bump: 0` always and pays the 3 itself from what the push really hit (`res.blockedBy`, `res.hitUnit`):
   an ally (his side, the orb) costs nothing; a foe, an object or a wall keeps the engine's 3 (the preview shows it).
3. **A generic `ally_down` bark named Pebbles** ("Pebbles, up. Up, boy. Please.") and played for any downed ally, Pebbles absent. Replaced.
   The pair's own `pdown` pool keeps the Pebbles lines.

### Regression tests added (tests/content/hero_rael.js)
- "review (h23) - an independent friendly-fire fuzz": 8 random layouts x 3 levels, allies + Pebbles + Ellaria's corgi + Biz's Hjalmarino + a charmed
  hero + the orb beside the blast, every skill on random valid targets, the orb's Scorch from beside every bystander, then a whole round with Wildfire
  under the allies; 0 bystander HP / Burn change (300+ casts).
- "review (h23) - dry runs leave the board untouched": every preview of every skill at III, `DD.AI.estimate` and `AutoPlay.turnPlan` change no
  HP, status, cooldown, surface, hype, log or his counters.
- "review (h23) - Marshmallow Break in one round": two Kindled Burn kills + a plain-Burn kill = one lift:rael; down = none.
- "review (h23) regression - Backdraft onto ice" (fails on the old pre-scan, mutation checked) and "a Big Stick wearer's item knockback" (fails
  without the accounting, mutation checked).

### Checked and clean
Straight U+0027 in every string (the only curly quotes are the test's own regex), no capital "Master", he/him and the orb "it", the "master" only in the
hello pool, no state.rng / Math.random in the kit, no Deckard / act-4 words, no frozen hero file in `git status`, `pebbles` read only by `pebblesOf` and
the onAllyDowned check (source scan), previews equal real, one conditional heal through `lift:rael`.

### Requests
- `js/data/items.js` (items owner / lead): `big_stick` and `darryl_hammer` knock a foe back into an ally and the engine bumps BOTH (3 / 6). It is
  the same for every hero; if "no friendly fire" should hold for every ranged hero, pass `{ bump: 0 }` when the unit behind the foe is an ally.
- Balance (not changed by the review): the pair page (161600-161629) won 17 of 30 (57%, CI 39-73%) against 24 of 30 (80%) with Ellaria; both are
  30-seed samples and the party differs (Pebbles + Josiah + Kiri), but the lead should read it with the balance pass.

### Review numbers (h23)
- 161300-161329 party=rael,ellaria,josiah,kiri (normal): 24/30 won (80%), 606 fights, errors 0, DD.warn 0; allyHarm 8 fights BEFORE the fixes, 0 after
  (same wins and fight counts: the fix changes no outcome). Orb in 94% of fights, conjured by round 2 in 85%, Scorch 0.86 a fight (still under plan T8).
- 161600-161629 party=rael,pebbles,josiah,kiri (normal, run before the fixes): 17/30 (57%, CI 39-73%), allyHarm in 1 fight (the same item cause,
  not re-run), 3.5 pair exchanges a fight.
- Full `tools/test.sh`: 1566 suites; failing sections are only the two already named as requests (engine "name words (h23)" 4 asserts, integration
  CONSTRUCTS floor 1 assert). One run also showed "integration: V3 - determinism ... act-4 AutoPlay fight bit-identical" (h21 party, no Ra'el) and the
  next run and a solo run passed: a flake from a neighbouring owner's work in progress, watch it in the integration wave.
- Shots read: gallery Ra'el (all poses and statuses), party deploy at yaw 90, orb + Scorch at yaw 200 and 37.5. Yaw 0 and 270 not separately read.

## QA fixer (content) - RAEL-1/2/4/5/7, V1-V4
- RAEL-1: lightTile(x, y, turns, burn, user, plain): Cinder Step and Nature's Reset Button pass plain = true and skip tiles that react to fire (oil, brambles, webs), so they never light real fire; their descs say "plain ground only". Wildfire alone lights oil, and its desc now says real fire spreads along the slick and burns allies too (unchanged behaviour).
- RAEL-2 passive desc: "dies while still Burning". RAEL-4: orb desc ends "Click it or press Tab to steer it." RAEL-5: Heat Haze desc says "(counted in steps, no diagonals)"; shape unchanged (no balance move). RAEL-6/V1-V4: wording only.
- RAEL-7: any foe death with Ra'el active offers the pair's "kill" exchange (once a fight, DD.rng, never simulating).
