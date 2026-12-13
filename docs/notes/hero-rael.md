# HERO-RAEL — Rai'el the Controlled, the 24th hero (h23)

Owner `h23:hero-rael`. Spec (normative for his content): `.tmp/h23/addendum-rael.md`; plan `.tmp/h23/plan.md` §1.5; contract
`docs/notes/h23-contract.md`; the user's words `.tmp/h23/request.md`. The id is `rael`; the name is written Rai'el with the
straight apostrophe U+0027 everywhere (source: `'Rai\'el'`; spelled Ra'el until the user's h25 correction, Dec 5). His own word for himself is lower-case "master" (hello pool only).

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
fire spells, including a flaming orb that is an AoE damage orb he can move around." Rai'el the Controlled, Elf, Wildfire Druid,
he/him, 24 HP (+4), AP 3, move 4, init 0, armor 0, complexity 2, colour `#c8512a` (ember; Pebbles is `#ff9d2e`, Dorkhai `#a3423a`).
The joke: an elf who has watched forests burn and grow back for centuries and calls fire gardening; every blaze is "a controlled
burn". How he came to be Pebbles's master is never said.

## Kit (level by level)
| skill | I | II | III |
|---|---|---|---|
| Strike a Match (basic, 1 AP, range 4) | 3 fire + Burn 1 (4 before the Dec 2 tune) | | |
| Flaming Orb (2 AP, summon, range 4, cd 3 / 3 / 2) | orb 10 HP, Scorch 5 | 12 HP, Scorch 6 | 14 HP, Scorch 6 + Burn 1 (Dec 2 tune; was 8 / 10 / 12 HP, Scorch 3 / 4 / 4) |
| Flaming Stick (2 AP, spell, range 5, cd 1) | 7 + Burn 1 | 9 + Burn 1 | 11 + Burn 2 |
| Wildfire (2 AP, spell, range 4, cd 2) | Burn 2, 2 rounds | Burn 2, 3 rounds | Burn 3, 3 rounds |
| Flashover (1 AP, spell, cd 2, a Burning foe) | 2 per stack (max 8), adjacent Burn 1 | 3 per stack (max 12), Burn 1 | 3 per stack (max 12), Burn 2 |
| Fan the Flames (1 AP, utility, cd 2) | +as many stacks, at most 2 | 3 | 4 |
| Backdraft (1 AP, cd 3, around the orb) | 3, push 1 | 4, push 1 | 5, push 2 |
| Cinder Step (1 AP, utility, cd 2) | range 4, Wildfire 2 rounds | range 5, 2 rounds | range 5, 3 rounds, 3 Block |
| Hot Potato (2 AP, spell, cd 1) | 5, hop 4 | 6, hop 5 | 7, hop 6 |
| Heat Haze (1 AP, spell, cd 2, around the orb) | r 1, Weakened 1 turn | r 2, 1 turn | r 2, 2 turns |
| Nature's Reset Button (100 Hype, 2 AP) | 10 fire + Burn 2 to every foe within 3 of the orb (of him with none); the ground burns as Wildfire 2 rounds | | |

- **The orb** `rae_orb_summon` ("it"): flying hero-side summon, one at a time, HP 10 / 12 / 14 by the conjuring level (8 / 10 / 12 before the Dec 2 tune) (hpMult), 2 AP
  of its own on his turn group, move 3 for 1 AP, never provokes (`flags.noProvoke`), fire-proof (`resist.fire 0`), tag `sphere`
  (comboSkills matches a 4+ letter tag), custom sprite, 0 AP on the turn it is conjured, acts while he is down, no revive. Its skill
  `rae_scorch` (owner `summon`): every foe on the 8 tiles around it, 5 / 6 / 6 + Burn 1 (3 / 4 / 4 before the Dec 2 tune), once a turn. It burns out at the end of the third of his turns after the conjure (`ORB_LIFE` 3, status `rae_wick` Short Wick shows the count). **Foes only, ever.**
- **Wildfire** is its own surface `rae_wildfire` (hurts only the other side by base side, never the plain `fire` surface, so it
  feeds no Hot Dog); the tile set is `wildfireTiles(ctx)` (a plus, one spread step over burning tiles, at most 13, deterministic).
  Oil, brambles, webs and barrels in it burn as the world's own fire (the player's choice; counted apart as `oilBurn`).
- **Kindled** (`rae_kindled`, 3 turns): "his fire is on it". Every Burn he or the orb applies goes through `kindle()`
  (Burn + Kindled, source = Rai'el even when the orb acts). Silence touches five spells (Stick, Wildfire, Flashover, Hot Potato,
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
`onAllyDowned` check; the suite `NO GAMEPLAY BONUS` pins it (source scan, previews of Rai'el with Pebbles or a stand-in, Pebbles's
previews with Rai'el or a stand-in, two seeded AutoPlay fights with the cosmetic switch on / off: units, HP, positions, statuses, Hype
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
+1, plan section 22); burn jumps 2.1-2.4 a fight; Marshmallow 1.0 fires, 3 HP; `allyHarm` 0; 0 errors, 0 DD.warn; Rai'el wins 24-26 of 30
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
   pushed foe, a 0-tolerance gate). Foe-into-foe and wall bumps keep the engine's bump damage; since the Dec 2 tune an object the
   foe is pushed into is not hit (a brazier broken by the bump splashed real fire on an ally: allyHarm in a sim fight).
6. **Cinder Step's and the signature's descs name the Wildfire's Burn** ("Wildfire (Burn 2)") so desc == execute is readable.
7. **A tile that is already on fire (the plain `fire` surface) is left as it is** by Wildfire's lighting; only oil, brambles, webs and
   other things that react to fire burn as plain fire; everything else becomes Wildfire.
8. **The `hurt` moment skips a killing blow** (the down moment is the beat); the victory log line "Pebbles and Rai'el agree, loudly,
   on who is whose master." became "... on who is walking whom." (lower-case "master" lives in the hello pool only).
9. **Kindled's desc is a function** and **Fan the Flames' icon is 🪭** (the generic Rally skill owns 🌬️: a kit-suite rule).
10. **The orb's summon desc says "acts on Rai'el's turn"** (the construct sweep bans "his" in a summon's own text).
11. **Charmed**: `Grid.hostile(a, b)` reads the TARGET's own side, so a charmed FOE is still a foe to every hero (Rai'el hits it);
    the friendly-fire sweep therefore charms a HERO instead. Wildfire burns by base side: a charmed foe on loan still burns (Ellaria's
    brambles' precedent).

## Requests
- `tests/engine_tests.js` (contract owner / lead), suite "engine: name words (h23)": it fails once he registers, for two reasons
  that are the suite's, not his: (a) section 2 asserts no registered name changes its words, but `heroes/rael "Rai'el": [] -> ["Rai'el"]`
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
Adversarial review of the landed Rai'el (reviewer). Verified by running code: the hero suites, three new fuzz / purity suites, and forced-party
sims from the plan's block (161300-161329 party=rael,ellaria,josiah,kiri; 161600-161629 party=rael,pebbles,josiah,kiri).

### Found and fixed
1. **allyHarm was not 0 with Ellaria's party** (8 of 606 fights, the counter prints "MUST BE 0"; the owner's own sim had no Ellaria / corgi in
   it). The damage was `cause=bump` on a corgi, a raven, a duck or Ellaria. Traced with a stack capture inside `guarded()`:
   `Act.push < Act.knockback < onDealDamage` = a wearer's ITEM (Big Stick (Diplomatic Edition), Mjölnir's Cousin Darryl) knocking back the foe
   Rai'el just hit; the engine's bump then costs the ally behind the foe 3. That is `items.js` behaviour for every hero, not his kit. Fix:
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
  CONSTRUCTS floor 1 assert). One run also showed "integration: V3 - determinism ... act-4 AutoPlay fight bit-identical" (h21 party, no Rai'el) and the
  next run and a solo run passed: a flake from a neighbouring owner's work in progress, watch it in the integration wave.
- Shots read: gallery Rai'el (all poses and statuses), party deploy at yaw 90, orb + Scorch at yaw 200 and 37.5. Yaw 0 and 270 not separately read.

## QA fixer (content) - RAEL-1/2/4/5/7, V1-V4
- RAEL-1: lightTile(x, y, turns, burn, user, plain): Cinder Step and Nature's Reset Button pass plain = true and skip tiles that react to fire (oil, brambles, webs), so they never light real fire; their descs say "plain ground only". Wildfire alone lights oil, and its desc now says real fire spreads along the slick and burns allies too (unchanged behaviour).
- RAEL-2 passive desc: "dies while still Burning". RAEL-4: orb desc ends "Click it or press Tab to steer it." RAEL-5: Heat Haze desc says "(counted in steps, no diagonals)"; shape unchanged (no balance move). RAEL-6/V1-V4: wording only.
- RAEL-7: any foe death with Rai'el active offers the pair's "kill" exchange (once a fight, DD.rng, never simulating).

## Tune (Dec 2) - tune:rael (the lead's R1-R3 and the user's "Lifetime")
Scratch and raw pages: `.tmp/h23/tune/rael/` (`run_it.sh`, `run_pages.sh`, `compose.sh <it>` writes `keys.txt`; `rh.sh` is R_H).
Seeds: normal 220000 + 1000k (3 pages), forced Rai'el T_A / T_B at 220500 + 1000k, probes 220800-220899 (acts 1-2), a confirmation forced
reading of the final code at 224500. R_H is read against the pooled references of int + it2 + the audit (Betty + Mayor Buga, 251 / 1200 =
20.9%; the references did not change, so they were not re-run: not paired on the same seeds). Every page: errors 0, DD.warn 0, stalls 0.
The other tuner (Deckard) edited his file at the same time: the normal pages carry his work in progress.

**Changes (old -> new; desc, tests and DESIGN brief follow the constants)**
| what | old | new | lead step |
|---|---|---|---|
| the orb's lifetime (`ORB_LIFE`, status `rae_wick` Short Wick shows it) | until killed | burns out at the end of the 3rd of his turns after the conjure (no kill credit, no Pilot Light refund, a dispel does not stop the count) | the user's answer |
| `rae_scorch.aiScore` (`SCORCH_BASE` / `SCORCH_EXTRA`, AI only) | 4 a foe + 1.5 an extra foe | 14 + 4 | R1 |
| Wildfire `aiScore` (AI only) | 2 a foe in the patch | 3 a foe in the patch + 1 a foe right beside it | R1 |
| the conjure's `aiScore` (AI only) | 2 a foe within 7 - 3 a foe beside | it1 added +2 a foe within 4; dropped at it2 (shipped score) | R1 (tried) |
| Scorch I / II / III (`SCORCH_LV`) | 3 / 4 / 4 + Burn 1 | 4 / 5 / 5 (it1) -> **5 / 6 / 6** + Burn 1 (it3) | R2, R3 |
| Strike a Match (the step paired with R2: his most used non-orb damage skill, 3.6-4.1 casts a fight vs Flaming Stick 1.7-1.8) | 4 + Burn 1 | **3** + Burn 1 | R2 |
| the orb's HP I / II / III (`ORB_HP`) | 8 / 10 / 12 | **10 / 12 / 14** (it2) | plan 3.5 LOW list, first knob |
| Backdraft: a foe pushed into an object | the object takes the 3 bump | the object is not hit (the foe still BONKs for 3) | allyHarm gate fix |

**Iterations (normal: 300 runs; forced: 200 runs; Wilson / delta-method 95%)**
| it | change | forced R_H | pool share | orb share (all fights) | Scorch uses / foes a use | T1 normal |
|---|---|---|---|---|---|---|
| 0 (gate) | v3.5 | audit 1.02 (0.75-1.40), pooled 1.14 | 1.22x | 9.5% | 1.14 / 1.31 | 24.5% |
| 1 (the killed attempt's bundle) | lifetime 3, R1, R2 | 0.72 (0.51-1.02; 30/200) | 0.94x (8/41) | 15.6% (forced 14.6%) | 1.23 / 1.35 | 22.3% (18.0-27.4) |
| 2 | orb HP +2, the conjure's +2 term dropped | 0.79 (0.57-1.10; 33/200); it1+it2 0.75 (0.59-0.97) | 0.82x (7/50) | 14.9% (forced 15.4%) | 1.37 / 1.29 | 19.0% (15.0-23.8) |
| 3 | R3 Scorch +1, unpaired; then the Backdraft object fix | 0.86 (0.63-1.18; 36/200), final code 0.88 (0.65-1.21; 37/200), **pooled 0.87 (0.69-1.10; 73/400)** | **1.15x** (10/40, median 21.7%); it2+it3 1.01x (17/90); it1-it3 0.95x (25/131) | **18.1%** (forced 18.0%); regular fights 21-26%, boss fights 9-13% | 1.41 / 1.25 | **24.0% (19.5-29.1)** |

Probes (220800-220899, T_A, acts 1-2, 100 runs each; wins / orb share / Scorch uses / orb deaths a fight): it1 code 74 / 16.2% / 1.12 / 0.85;
orb HP +2 75 / 18.6% / 1.33 / 0.73; and without the conjure's +2 term 76 / 18.7% / 1.41 / 0.59; and lifetime 4 71 / 19.3% / 1.51 / 0.67
(not taken: +0.6 points of share for a longer-lived orb; the user's default 3 stays).

**Targets at the final code (it3: normal 223000-223299, forced 223500 + 224500)**
- T5n(a) forced: 0.87 (0.69-1.10), n 400: PASS. T5n(b) pool: 1.15x (n 40; it2+it3 1.01x, n 90): PASS, under the 1.30x line.
- T8: orb in 98.4% of fights, by round 2 92.3%: PASS. Orb turns 2.24 a fight, 1.41 a conjure (deaths 0.78, burn-outs 0.36 a fight; the
  ">= 2 of its own turns in >= 50% of conjures" share is not instrumented per orb): likely MISS. Scorch 1.41 uses a fight, 1.25 foes a use:
  MISS (>= 2 / >= 1.8). **Orb share 18.1%: MISS** (25-40, tolerance 20; regular fights 21-26% are in the tolerance, bosses 9-13% pull it down).
  Controlled Burn jumps 1.65 a fight: PASS. Wildfire burns 0.13 a fight at it3 (0.37 over it1-it3, n 1,622 fights): MISS a fight, but
  Wildfire is socketed in about 15% of his fights and burns 2.2-2.4 foes a socketed fight. **allyHarm 0 in every fight of the final code**
  (oilBurn 6 HP in 400 forced runs, Wildfire lighting oil, apart).
- T10 `lift:rael`: 1.45 fires, 2.95 HP a fight (Marshmallow worn 1.33 / 4.33): PASS; to others 0.
- T1 normal: 24.0% at it3 (it1 22.3%, it2 19.0%; it1-it3 pooled 21.8%, 19.2-24.6, n 900, mixed code of both tuners): REPORT.
- Why the orb share stops near 18%: the orb acts on about 2.2 turns a fight and Scorches on 1.4 of them, beside 1.25 foes; 25% would need
  about 13.5 Scorch damage a fight against his 40 (today 9.0), so roughly another two Scorch steps or a third foe a use. The lead's R3 was the
  last orb step in the order; more would need the lead (an orb that Scorches on its conjure turn, or Scorch damage +1 paired with Flaming
  Stick -1).

**Deviations**
- R3 was taken UNPAIRED: R2's pairing protects the 1.30x / 1.25 ceiling, and after it1-it2 he read 0.75 forced (0.59-0.97, the interval
  short of 1.0); the lead's rule takes a step off his other spells only when an orb step pushes him over. Strike a Match stays at 3 (R2's pair).
- it1 was the killed attempt's bundle (the lifetime, R1 and R2 in one measurement), not one step; it2 also bundled two (orb HP +2 and
  dropping the conjure's placement term), each probed apart first.
- R1's "place and steer the orb onto foe clusters": the placement term was tried and dropped (the warming orb, 0 AP on its conjure turn,
  was conjured into reach and killed before it acted: orb deaths 0.85 -> 0.59 a fight without it). Steering is the generic AutoPlay
  (move + Scorch) priced by the new Scorch score.
- The Backdraft object fix is a behaviour change outside the lead's list: the allyHarm gate (no tolerance) failed in 1 fight of 100
  (seed block 223500, act 3, Intern Orientation: Backdraft pushed a foe into a brazier, the 3 bump broke it, its splash set Marwyn
  Burning 2). The audit's forced pages already had 5 fights with allyHarm (`kit.rael.with.allyHarm`; not replayed, likely the same
  cause), reported as 0 there. Regression test in the
  Backdraft suite.
- References not re-run (see above).

**Requests**
- `tests/content/integration.js` (integrator / lead), suite "integration: h23 - A Day's Work on Rai'el counts the orb's damage ...":
  lines 1931 and 1939 pin Scorch I at 3; it is 5 now (`DD.getSkill('rae_scorch').levels[0].dmg`, or `DD.Rael`'s `SCORCH_LV`). Line 1936
  ("his own hit: 4 + 1 for the seal") still passes by its measured total but Strike a Match is 3: read `DD.getSkill('rae_basic').levels[0].dmg`.
- `docs/DESIGN.md` section 5 (lines 424-427, not mine): "Scorches for 3 / 4 / 4 + Burn 1" and "a killable 8-12 HP body" -> 5 / 6 / 6 + Burn 1,
  10-14 HP, and the lifetime (it burns out after 3 of his turns).
- `docs/notes/balance.md`, `h23-digest.md`, `release-notes.md` (auditor): the numbers above.

## Tune fixes (Dec 4) - tunefix:fix (the audit's counter gap)
- `guarded()` now leaves out the generic cursed Flail of Uncontrolled Flailing's backswing (`js/data/items.js`, 2 to each adjacent ally,
  tag `item_flail`) exactly as it leaves out item knockbacks: while a guarded skill runs, his passive's `onDealDamage` (the wearer is
  the source) adds that HP to the item share, so `allyHarm` counts only his kit. The audit's 6 forced fights with allyHarm > 0 were this
  item on one run. Test: `hero_rael: tune fix (Dec 4) - the cursed Flail's backswing ...` (Rai'el wears the Flail, a knight beside him
  loses HP, allyHarm 0). No number changed.
- `tests/content/integration.js` now reads Scorch I and Strike a Match live (the request above), and the seal count it holds.

## v3.7 lift (THE HEALERS, Dec 13; v37:lifts-b, lift plan `.tmp/bal-v37/lifts/plan.md` §3)
Why: 31.8% no-healer on P+Q, the lowest (n 22); 0.60x on Q, 0.95x over four pages. Marshmallow Break needs a Kindled foe to
die Burning, which a boss almost never does; the orb Scorches about 0.9-1.5 times a fight, boss fights included.
### What changed
- **He toasts one on the orb**: a Scorch of his Flaming Orb that hits a foe is Marshmallow Break too. `rae_scorch`'s
  execute (`js/data/heroes/rael.js` 970) calls `marshmallow(r)` when `hits > 0`; `marshmallow()`'s own gate (383-398)
  stays: once a round, only while he is active, self only, 3 HP (5 with Marshmallow on a Stick), a heal of 0 spends
  nothing, never a revive. Still his ONE conditional heal (one gate, two triggers), labelled `lift:rael`. The passive
  (`passiveDesc` 334: "Marshmallow Break: that, or a Scorch of his orb that hits a foe, heals Rai'el 3 HP, once a
  round."). The Scorch preview shows the heal on him (the engine's dry run runs the same execute), and AutoPlay's dry
  runs see it the same way; the orb's `aiScore` is unchanged.
- **Max HP 26** (was 24; +4 a level unchanged): 1022.
### Expected (plan)
About +2.5 HP a fight from the marshmallow and ~+1.5 from HP: about +4 a fight.
### Tests
`tests/content/hero_rael.js` 1592 "v3.7 lift" (stats; the passive text; Orb I-III: the Scorch preview shows +3 on him, a
preview heals nobody, the Scorch heals him 3 via lift:rael and nobody else; once a round with a Kindled death the same
round; no foe beside the orb: no heal, the round unspent; full HP: one call, 0 healed, nothing spent; Marshmallow on a
Stick: 5; Rai'el down: no heal). Old pins moved: the stats line (195), the passive desc (828).
