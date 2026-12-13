# HERO-DECKARD: Deckard the Trustworthy, the 23rd hero (h23)

Human Fey Warlock, he/him, `deckard` (prefix `dec_`), available from the start. Spec: `.tmp/h23/addendum-deckard.md` (normative for
his content), plan D9 / D17 / D18 / D19, contract `docs/notes/h23-contract.md`, the user's words and the correction
`.tmp/h23/request.md`.

**The user's correction (binding, plan D17):** "The dread form is buffing him, rather than him being afraid. It is the enemies who
fear." The Dread form BUFFS Deckard; ENEMIES FEAR HIM. He is never afraid, never weakened, nothing about the form costs him
anything near foes. His doubt is about BETRAYAL only (barks and logs); he never betrays.

## Files and run commands
- `js/data/heroes/deckard.js`, `tests/content/hero_deckard.js` (14 suites `hero_deckard: ...`, no apostrophe in a title), this file,
  the scratch harness `.tmp/h23/harness/deckard/{probe.html,run.sh,deckard.js}` (scripts `form`, `fear`; `SHOT=<abs png>`).
- `bash tools/test.sh "suite=hero_deckard&isolate=deckard"` (+ `,heroes/dorkhai` for the combo suite).
- Sanity sims (blocks 160300 / 160400): `bash tools/sim.sh "debug=1&raw=1&seeds=30&from=160300&stop=2&party=deckard,betty,kiri,josiah" out.txt`.
- Probe: `bash .tmp/h23/harness/deckard/run.sh "p=deckard.js&script=form&q=debug%3D1%26fixtures%3D1%26isolate%3Ddeckard" out.json 20000`.

## Summary and the user's brief
"The next character will be Deckard (male) a human warlock of the fae" / "He's extremely sinister and it's never entirely clear if he's
going to betray the rest of the party. He has a 'form of dread', and otherwise is quite beguiling." Built as the addendum says:
26 HP (+4; level 4 = 38, above the act-3 floor 29; 24 before the Dec 2 tune), AP 3, move 4, armor 0, init +2, complexity 2, colour `#6a4c9c`, role
`Beguiler · Dread form · ranged control`. His patron is unnamed ("my patron", no pronoun). Fey, never infernal (no contract, fine
print, sign here, debt, clause).

## Kit (level by level)
| id | Name (kind) | AP / cd | I | II | III |
|---|---|---|---|---|---|
| `dec_basic` | Courtesy Bolt (attack) | 1 / 0 | 5, range 4 (Frightens in the form since the Dec 2 tune) | | |
| `dec_drop_smile` | Drop the Smile (buff, starter, `forgetWarning`) | 1 / **4, 3, 4** (5, 4, 5 before the h23 balance pass) | form 2 turns | cd 4 | form 3 turns |
| `dec_sweet` | Sweet Nothings (spell, starter) | 1 / 4, 3, 3 | Charm 1 turn, range 4, not bosses | range 5 | + Marked 3 |
| `dec_trade` | Fair Trade (spell) | 1 / 3, 2, 2 | swap with a foe, Confused 1, range 4 | range 5 | + 4 Block |
| `dec_glamour` | Wicked Glamour (spell) | 2 / 1 | 8 + Dazzled 1 | 10 | 12 |
| `dec_lights` | Fairy Lights, Darling (attack) | 2 / 2 | 4 each + Marked 2 | 5 | 6 + Marked 3 |
| `dec_strings` | No Strings Attached (buff, `hpCost` 3, 2, 2) | 1 / 2 | ally Empowered, range 4 | range 5 | + 3 Block |
| `dec_example` | Make an Example (attack) | 2 / 1 | 5 (+4 if Frightened), range 3 | 6 (+5), 4 | 7 (+6) |
| `dec_exit` | Gracious Exit (move) | 1 / 3, 3, 2 | up to 3 tiles | 4 | 4 |
| `dec_lovely` | Lovely Hair, Honestly (buff) | 1 / 3, 2, 2 | Inspired 2 | | Inspired 3 |
| `dec_signature` | Entirely Without Malice (attack, 100 Hype) | 2 | the form (3 turns), then 8 (+2) to every foe within 4, Frightened | | |

Statuses: `dec_dread` (Dread Form, buff on him: +2 damage with every skill hit, 1 less damage from every skill hit he takes, and his
damaging hits, the basic included since the Dec 2 tune, Frighten every foe they hit; counts his casting turn; `skipFresh: false`) and `dec_fear` (Frightened,
a FOE-held debuff, 1 turn, not stun-like, no quest flag: at the start of its turn the foe FLEES its full move away from him over safe ground and leaves him alone that turn (Dec 2), and its other hits on
him deal half damage; bosses and immovable foes stay put but still deal half; `estimateDealt` mirrors the halving and the 0 of its fleeing turn).
Items: The Gentleman's Cane (legendary weapon, +10% damage, the form 1 turn longer), Silk Waistcoat of Unlimited Confidence (rare
armor, +4 HP, Dread Dividend 7), The Very Nice Ring (rare trinket, Sweet Nothings and Fair Trade +1 range, No Strings 1 less HP, min 1).
Spells (Silence / Counterspell): Sweet Nothings, Fair Trade, Wicked Glamour only. Tips: 3.

## D9 statement (the one conditional heal)
**Dread Dividend**: once a round, when a foe he Frightened (a `dec_fear` whose source is him, still on the dead foe: `die()` keeps a
dead enemy's statuses) is defeated by anyone, he heals himself 5 (7 with the waistcoat; 4 / 6 before the Dec 2 tune) through
`DD.Act.heal(u, u, n, { via: 'lift:deckard' })` after an `active(u)` check. Self only; the round is spent only if the heal is > 0;
no HP-threshold read (4 at 1 HP and at full), never a button, a revive, a cleanse or a combat-start shield. The healers of others stay
Ellaria, Josiah and Valdris; Ellaria is untouched. `WORN['lift:deckard'] = 'dec_waistcoat'` (`tests/sim/sim.js`). Suite "Dread
Dividend" pins all of it.

## Stats counters (`DD.Deckard.stats(cs)`, plan D18)
`turns, formEntries, formTurns, fearApplied, flinches, halvedHits, halvedSaved, formDmg, takenSaved, charms, trades, examples,
exampleBonusHits, divFires, divHp, allyHarm`; pure, JSON-safe, real fights only (`u.data.dec.c`; nothing counted while
`Act.simulating`). Definitions: `formTurns` counts the turns spent in the form, the casting turn included (so uptime can reach
turns / (cooldown + 1) x the form length); `halvedSaved` is about as much HP as the halved hits still dealt (the engine gives no
unhalved number); `allyHarm`: a hit of one of his skills on a non-foe (`cause: 'skill'`) or anything a flinch he caused sets off.
It is NOT fed by a barrel the player aims at (the engine's object rule), a consumable he throws, or the effects of a random
blessing he carries: three sim fights tripped a broader count with exactly those (a blessing's Wild Magic surge, a `con_bad_decisions`
fire bomb, an aimed barrel). Zero in every sim fight.

## Deviations
- **Drop the Smile's cooldown is 5 / 4 / 5** (request.md and the lead's decision), not the addendum's section 4 "5 / 4 / 4".
- Start bark `Nobody panic. I'm on your side. Today.` became **`Nobody worry. I'm on your side. Today.`**: the addendum's own voice
  lint (`/panic/`) fails any line, so its own bark could not pass.
- (SUPERSEDED Dec 2 by the flee, see "Tune (Dec 2)"; the same safe-ground rule carries over) **The flinch backs off over plain tiles only** (free, flat, no object, no surface, no hazard, no drop, no terrain `onEnter`) and with
  `slide: false`: it moves 0-2 tiles. The addendum (section 4) kept the engine push so a flinch into lava or off a ledge was
  "honest"; the first sim blocks showed a flinch (credited to him) setting off a barrel or a surge that hurt allies, which the
  hard rule (no ally is ever harmed by anything of his) forbids. So no hazard kills by flinch; Dread Dividend is unaffected (it
  reads the fear, any killer). Fair Trade likewise refuses an object on EITHER tile (`Something is in the way.`).
- AutoPlay price of the form (`smileScore`): needs 1 AP left after the cast (the addendum said 2: AutoPlay walks first and the form
  was never cast), foes within 5 after one move (`dist <= 5 + mov`), a basic-only price when he holds no damaging skill, and
  eager constants (`thisTurn * 1.8 + 14`, cap 32): AutoPlay compares gross values and the form lost to every move and to Sweet
  Nothings. `fearScore` (3 a foe, only in the form) is added to Wicked Glamour, Fairy Lights and Make an Example (the dry run prices
  neither the flinch nor the half damage). Never shown to the player. Make an Example's Frightened bonus stays a quick-pass term.
- Gracious Exit targets a TILE (like Hot Zoomies) rather than `self`: the player picks where he lands; the same route search
  (fewest hurtful tiles, passes allies, never foes, never provokes).
- Drop the Smile has a text preview card (`Dread form: +2 damage, 1 less taken, his skills Frighten`); every other preview is the
  engine's default dry run, which already shows the form's +2 and the Frightened badge (`-6 · Frightened · Marked 2` in the probe).
- The signature banner is `ENTIRELY WITHOUT MALICE` with a flash and a shake; the "tall pale antlered silhouette" of the patron for one
  frame is not painted (cosmetic; the antler shadows are on his overlay in the form).
- Tests: the engine's Undo covers moves only, so "Undo" is pinned as "a cast cannot be undone".
- **Engine edit (Dec 4, tune fix, lead decision 1: "flee means he is left alone")**: no hook let a status veto a target, so the
  smallest engine change adds one declarative status extra, `shuns(st, unit, other) => bool` (pure), and `DD.Targeting.shuns(unit,
  other)` reads it: `T.unitMatches` (single-target picks: validTargets, the AI's candidates, Combat.useSkill's check), `T.tileMatches`
  (no tile-target skill centred on a shunned unit), `AI.targetsFor` and the AI's foe test `isFoe` (custom planners' `api.foes`,
  `reachableTargets`, `bestAttack`, AoE scoring: a shunned unit in an area counts for nothing), and `lostTrack` (a wind-up tracking
  him loses him). Files: `js/engine/targeting.js`, `js/engine/ai.js` (RULES owner: please carry `shuns` into ARCHITECTURE section 5.3's
  "Declarative extras" list). Frightened declares `shuns` = "the unit is Deckard and this is the turn it fled (or cowered)". So on its
  fleeing turn a Frightened foe aims NOTHING at him: no attack, no skill, no status rider, no taunt, no area centred on him, no tracked
  wind-up; it still acts on others. **Areas (the decision)**: an area aimed elsewhere (a circle centred on a tile next to him, a line,
  a cone, a self-centred blast) may still include his tile; its hit on him is 0 that turn (fearMult) and the AI scores him as nothing in
  it, so it never aims one for him. Pure: DD.AI.estimate, the AI's dry runs and AutoPlay see the same rule; before the foe's own turn
  nothing changes (AutoPlay's danger model stays conservative: half damage). The texts ("never attacks him", status desc, passive
  desc, tip 2, DESIGN brief) stay true; DESIGN's brief now adds "it aims nothing at him". Test: `hero_deckard: tune fix (Dec 4) ...`
  (the audit's Bandit Bard Critic probe: unafraid he Weakens Deckard; Frightened he flees and lands nothing; plus the rule on a test
  archer: validTargets, tileMatches, targetsFor, a tracked wind-up). No number changed.

## Requests
- **h23:integrate** (`tests/content/integration.js`, `shared.js`): add `'deckard'` to `ALL` and `REAL` (LAST), `'dec'` to
  `HERO_PREFIX`, empty `PENDING_HEROES` once Rai'el is in, keep `WORN['lift:deckard']`; README line "Deckard (a fey-pact warlock)".
- **h23:balance**: the sim shows the kit well under plan 3.3 T7 / T10 on acts 1-2 (see "Numbers"): the cause is the AutoPlay / loadout
  (the 2-AP skills are learned late and AutoPlay prefers the 1-AP basic and Sweet Nothings), not a rule bug. Knobs, in order, from
  addendum section 15 (form cooldown, form +2, Marks, the fear half damage, Dread Dividend 4, HP 24); a design lever that is NOT in
  the addendum and would raise fear without AutoPlay (the basic frightening too) was deliberately left alone.
- **h23:seats / title**: nothing from this file.

## Numbers (sanity sims, normal, 30 seeds each; one run at a time)
- `party=deckard,betty,kiri,josiah` from 160300 stop=2 (final code): 26 of 30 runs won; 281 fights; form entry 48% of fights (regular 41%,
  elite 44%, boss 72%); form uptime 19% of his turns; fear applied per fight 0.19; flinches 0.03; Dread Dividend 0.07 fires and 0.2 HP a
  fight (the lift:deckard row); **allyHarm 0 in every fight**; 0 DD.warn lines.
- `party=deckard,betty,corelos,josiah` from 160400 stop=2 (earlier AutoPlay term): 21 of 30 won, form entry 31%, allyHarm 0, 0 DD.warn.
- Full campaign `deckard,betty,kiri,josiah` from 160500 (before the fear price): 12 of 30 runs won (40%), run-win share x1 of the median;
  form entry 55%, uptime 20%, Dividend 0.05 fires a fight.
- Targets T7 / T10 (form entry 65-95%, uptime 25-50%, 3-10 foes Frightened a fight, Dividend 0.5-1.2 fires) are NOT met: reported, not
  hidden. A fight is about 5.5 of his turns, the form is ready once a fight at best, and in acts 1-2 he mostly holds only his two
  starters plus the basic.

## DESIGN section 6 brief (h23)
(no deviation from the brief the contract pasted; the doubt, the form, fear and Dread Dividend read the same)

## READY
READY: hero-deckard

## Review (h23)
Adversarial review of the landed Deckard (run by the reviewer; code fixes with regression tests in `tests/content/hero_deckard.js`).
- **Fixed:** the forget warning of Drop the Smile read "Without it he has no fear and no buff" (the addendum's own text): next to the
  user's correction it can be read as "he has no fear" (fearless). Now: "His Dread form. Without it he has no buff and nothing frightens his
  foes." Pinned by the suite "review h23 - DD.AI.estimate is honest ...".
- **Probed and confirmed (3 new suites, 48 assertions):** an attack of opportunity and a wind-up (the Test Overlord's Meteor) on him deal 1 less
  in the form and about half from a Frightened foe / boss (real engine path, not a hand-made hit); previews equal the real hit at every
  level of the Courtesy Bolt, Wicked Glamour, Make an Example (also on an already Frightened foe) and Fairy Lights, form on and off;
  `DD.AI.estimate` of a Frightened foe's hit on him is half, unchanged on an ally, and equals the real hit with fear and the form together;
  Dread Dividend fires on a burn-tick death (any killer); a flinch blocked by an ally never touches the ally.
- **Combos** (`isolate=deckard,heroes/dorkhai,heroes/priscilla,heroes/corelos,heroes/zarathor`): 17 suites green, the Pest Control combo
  suite runs (fear never pays it; charm and confuse do).
- **Mutation:** FEAR_MULT 0.5 -> 0.6 and TAKEN -1 -> 0 fail 6 assertions in 3 suites (restored).
- **Sims (blocks 161000 / 161100, normal, stop=2, 30 seeds):** `deckard,dorkhai,priscilla,ellaria` 26/30 won; `deckard,corelos,zarathor,slate`
  (no healer) 16/30. 0 errors, 0 DD.warn, ALLY HARM 0 in every fight. Form entry 44% of fights, uptime 17%, fear applied 0.13-0.14 a fight,
  Dread Dividend 0.01-0.04 fires a fight: the same shortfall against T7 / T10 the owner reported (AutoPlay holds only the basic plus two
  starters in acts 1-2; the form buys +2 a basic shot and frightens nothing). A balance matter, not a rule bug.
- **Open for the lead (not changed):** (1) the flinch moves over plain tiles only, so "a flinch into lava or off a ledge" (the lead's brief and addendum
  section 4) never happens; the owner's reason is the no-ally-harm rule (a flinch setting off barrels and surges). Restoring it only for
  hazard tiles with no ally or object within 2 would be a small change in `plainStep`. (2) Shots read at 1280x720 only; the sprite is
  too small there to judge the antlers: look at the 24-seat campfire after both heroes register.

## QA fixer (content) - dk-1/2/4/5/6, V5
- dk-4/dk-1: descs (passive, status, Drop the Smile) now say "damaging skills (not the basic) Frighten every foe they damage" and Drop the Smile adds that Sweet Nothings and Fair Trade deal no damage. The starting kit (basic + Sweet Nothings) still frightens nobody: that is a design call left open (see report knownIssues), no balance number moved.
- dk-2: the fear log and the flinch log are keyed by unit id ("3 foes remember urgent appointments elsewhere."). dk-5: the Dividend heal is silent, his own "enjoys the moment" line is the one log line; the fear bark is dropped there (the DM's overkill bubble covered it). dk-6: tip 1 names Drop the Smile first.
- V5: "I'll remember it. Gently.", "list of favours", the decline hint says "pleased".

## Tune (Dec 2) - tune:deckard (the lead's D1-D5 after v3.5; the user's answers of Dec 2: fear is "Flee", the starters Frighten in the form)
Scratch: `.tmp/h23/tune/deckard/` (`run_it.sh <k>` runs iteration k's pages one at a time: forced Deckard T_A / T_B at 200500+1000k,
normal 200000+1000k (3 pages); `kitk.awk` reads the T7 / T10 counters by fight kind; `harness/trace*.js` the AutoPlay decision traces).
Forced R_H in the iteration lines is against the POOLED Betty / Buga reference of the earlier blocks (162600, 171600, 172600, 183000:
1,600 runs, 20.3%; Betty and Buga and their triples have not changed since), not a reference on the same seeds (see Deviations).

**What changed (old -> new)**
- D1 (the user's "Flee" and "Yes"): in the Dread form EVERY damaging hit of his Frightens the foe it hits, Courtesy Bolt included (Sweet
  Nothings and Fair Trade deal no damage and still frighten nobody). Frightened (1 turn) now means: at its turn start the foe FLEES its
  full move away from him (the reachable tile farthest from him over safe ground: never onto or across a hazard, a ledge, an object, a
  surface or a trigger tile, never through a wall; it risks an attack of opportunity only to gain 2+ tiles), then walks no farther that
  turn and never attacks him (the AI prices him at 0 and a hit on him that turn lands for nothing); it may still act on others from where
  it ended. Otherwise its hits on him deal half. Bosses and immovable foes stand their ground: half damage, no movement. A rooted or
  cornered foe cowers where it is (and still leaves him alone). `FLINCH` (2) is gone; `FLEE_PROVOKE` 15 (AutoPlay-free: the flee's own
  route price). The status, form, passive and Drop the Smile descs, tip 2, the log ("flees from Deckard in terror. A tactical retreat, it
  insists.") and one fear bark ("Yes. Run. Tell the others about me.") follow. `basic.aiScore` = the fear price in the form.
- D2 (AutoPlay, no power): `smileScore` with only the basic ready and a foe within 4: `min(44, thisTurn x 1.8 + 26)` (was `min(32, ... + 14)`;
  `SMILE_NEAR_BASE` / `SMILE_NEAR_CAP`): the form now beats a plain shot or a step by about 10 and still loses to a kill shot (a lethal
  shot reads 15+ over a plain one in the traces). With no foe in reach yet it keeps the old price (it waits for the step in).
- D3: HP 24 -> 26 (+4 a level unchanged: level 4 = 38; with the waistcoat 30 at level 1).
- D2, second step (with D4 in iteration 4): a ready 2-AP damager used to price the form LOWER (31) than the basic-only form with a foe  in reach (38-44), so from act 2 on, once Wicked Glamour or Fairy Lights was socketed, the 3-AP opening step lost to a plain shot or a  step (the traces: smile 51-53 against basic 59 / move 56-66). Now the damager price is never below the basic-only price.- D4: Dread Dividend 4 -> 5, with the Silk Waistcoat 6 -> 7 (`DIV` / `DIV_COAT`; the passive, the waistcoat desc and the log read them).- D5 (Drop the Smile cooldown 4 / 3 / 4 -> 3 / 2 / 3) NOT taken: its condition (forced under 0.80 after D1-D4) did not hold.

**Iterations** (normal: 3 pages of 100 at 200000+1000k unless stated; forced: 100 runs each beside T_A = Josiah, Kiri, Marwyn and T_B = Corelos,
Slate, Hjalmar at 200500+1000k; R_H against the pooled reference 20.3% (Betty 162/800, Buga 163/799); Wilson 95% for rates; "reg" = regular
fights, the T7 kind; per-fight means with the page spread as the batch-means range; 0 errors, 0 DD.warn and allyHarm 0 on every page)
| k | lever | forced W (n) / R_H (95%) | pool share (n) | T1 normal | reg form entry | uptime | fear / reg fight | flee / reg fight | Dividend fires / HP a fight (all) |
|---|---|---|---|---|---|---|---|---|---|
| 0 | the v3.5 gate (audit, 183000 / pooled it2) | 12.1% (199) / 0.55 (0.36-0.83); pooled 0.73 (0.56-0.95) | 0.87x (189) | 24.5% (600) | 54.0% | 23.5% | 0.19 | 0.054 | 0.05 / 0.21 |
| 1 | D1 flee + every damaging hit Frightens | 17.6% (35/199) / 0.87 (0.63-1.19) | 0.92x (6/38; 2 pages, the third killed with the session) | 19.5% (39/200) | 52.4% (forced) / 50.0% (normal) | 22.9% | 0.83 | 0.24 | 0.23 / 0.91 |
| 2 | D2 AutoPlay: the basic-only form price | 20.5% (41/200) / 1.01 (0.75-1.35) | 0.94x (9/39); it1+it2 0.87x (15/77) | 26.3% (79/300, 21.7-31.5) | 60.2% forced (59.7-60.7) / 53.3% normal (50.4-55.7) | 26.2% | 0.98 (0.80-1.05) | 0.30 (0.19-0.36) | 0.28 / 1.10 |
| 3 | D3 HP 24 -> 26 | 21.5% (43/200) / 1.06 (0.80-1.40) | 1.56x (15/49, 19.5-44.5% vs median 19.6%); it2+it3 1.18x (24/88) | 25.0% (75/300, 20.4-30.2) | 61.4% forced (57.6-66.1) / 56.3% normal (51.1-62.8) | 25.9% | 0.98 (0.83-1.10) | 0.30 (0.24-0.33) | 0.27 / 1.05 |
| 4 | D2 fix (damager price never lower) + D4 Dividend 5 (7) | 20.5% (41/200) / 1.01 (0.75-1.35); paired on the same seeds: see below | 0.76x (7/43); it2-it4 1.08x (31/131); it1-it4 1.02x (37/169) | 24.3% (73/300, 19.8-29.5) | 68.5% forced (66.7-71.4) / 65.7% normal (59.3-70.8) | 30.9% forced / 28.7% normal | 1.18 forced / 1.16 normal (1.06-1.29) | 0.40 / 0.38 (0.31-0.44) | 0.33 / 1.54 (kit); lift row 0.44 calls / 1.5 HP |

**Paired reading of the kept numbers (it4 seeds 204500, plan 3.2 method):** reference Betty 34/200 (17.0%), Buga 36/200 (18.0%) = 17.5%; Deckard
41/200 (20.5%, 15.5-26.6%) = **R_H 1.17 (0.83-1.66), in band**. Forced it2-it4 pooled (the post-D2 code, 600 runs, pooled reference): 125/600 =
20.8% = 1.02 (0.85-1.23).

**Targets at the kept numbers (it4; n and CI as above)**
| target | reading | verdict |
|---|---|---|
| T5n(a) forced R_H | 1.17 paired (0.83-1.66, n 200); 1.01 against the pooled reference (0.75-1.35) | PASS |
| T5n(b) pool share | it4 alone 0.76x (7/43, 8.1-30.0% vs median 21.4%: within noise); it2-it4 pooled 1.08x (31/131, 17.2-31.6% vs 22.0%) | PASS (within noise; n small, the auditor's 600-run pool decides) |
| T7 form entry, regular fights | 68.5% forced (1,510 fights) / 65.7% normal (300; pages 59.3-70.8) | PASS (65-95) |
| T7 form entry, boss / door fights | 91.5% boss, 95.2% door forced; 88.8% / 90.0% normal | PASS (>= 60) |
| T7 form uses a fight | regular 0.74 forced / 0.68 normal (0.9-1.6); boss 1.30 / 1.17 (1.8-3.2) | MISS |
| T7 uptime | 30.9% forced / 28.7% normal regular; 33.4% all fights | PASS (25-50) |
| T7 foes Frightened a regular fight | 1.18 forced / 1.16 normal (pages 1.06-1.29); 2.03 all fights | MISS (3-10; was 0.19) |
| T7 flees a regular fight | 0.40 forced / 0.38 normal (pages 0.31-0.44); boss 0.05 (by rule) | MISS (>= 1.5; was 0.054) |
| T7 Sweet Nothings + Fair Trade | 1.00 charms + trades a fight | PASS |
| T7 allyHarm | 0 in every fight of every page (it1-it4, 11,000+ fights) | PASS |
| T10 lift:deckard | 0.33 fires / 1.54 HP a fight (kit counters, all fights, forced); the sim's lift row 0.44 calls / 1.5-1.7 HP; waistcoat-worn 0.40-0.60 fires / 1.5-3.5 HP; to others 0 | MISS (0.5-1.2 fires, 2-6 HP; was 0.05 / 0.21) |
| T1 (report) | 24.3% (73/300) at it4; it2-it4 25.2% (227/900, 22.5-28.2) | in 23-28 |
**Why fear / flees / uses still miss.** A fight is about 5.9 of his turns; with the cooldown 4 the form is ready once in most regular fights and
lasts 2 of his turns, so even every hit Frightening gives about 4 form hits a fight at best; many frightened foes die before their own turn (only
those that live to act can flee) and bosses never flee by rule. The bands assume more form windows than the cooldown allows; D5 (cooldown -1) is the
lever that would raise uses and fear, and the lead's condition for it (forced under 0.80) did not hold, so it was not taken.

**Deviations (Dec 2 tune)**
- Iteration 4 moved two things at once (the D2 fix and D4): D4 is +1 HP on about 0.3 fires a fight (no measurable win-rate effect), and each
  page costs about 10 minutes of the shared Chrome slots (the user's machine-load rule). The D2 fix is an AutoPlay term (no power).
- The D2 fix came after D3 (the lead's order is D1-D5): the trace of act-2 fights showed the shipped damager branch made the form CHEAPER once a
  2-AP damager was socketed, which D2's own goal (the entry band) needed fixed.
- Iteration R_H lines use the pooled earlier Betty / Buga pages (1,600 runs; those heroes, triples and every enemy row unchanged since); only
  the kept iteration got a paired reference on its own seeds (4 pages).
- it1's third normal page (201200) was killed with the earlier session and not re-run (n 200).
- Seeds used: 201000-201199, 201500 (it1, the earlier session), 202000-202299 + 202500 (it2), 203000-203299 + 203500 (it3), 204000-204299 +
  204500 (it4, + Betty / Buga at 204500). Probes: harness traces on fixed `tune-dec-<i>` encounter seeds (no sim seed block).
- The shot: `.tmp/h23/tune/deckard/flee_shot.png` (form on, Fairy Lights then Courtesy Bolt Frighten, the foes flee to the far corner with the
  log "Test Grunt flees from Deckard in terror. A tactical retreat, it insists.", the boss-flagged foe stays). Read: he is buffed, they are afraid.

**Requests (Dec 2 tune)**
- **tests/content/integration.js** (integrator / lead): (1) suite "h23 - Deckard's fear ...": the stun-immune foe FLED on the `onTurnStart` fired
  just before, so on that turn its hit on him lands for 0 (the user's Flee: it never attacks him that turn): expect 0 for `g[2]` (4 stays right
  for the boss and the immovable foe); the Dividend lines `'lift:deckard>deckard +4'` -> `+5` (or read `DD.Deckard.DIV`) and `Deckard 10 -> 14`
  -> `15`; the "backs off 2 tiles" / "flinch" wording -> "flees". (2) suite "h23 - Priscilla's errand ...": `'lift:deckard>deckard +4'` -> `+5`.
  These 4 assertions are the only failures of the full run that come from this tune (the other 2 are the Rai'el tuner's Scorch 3 -> 5).
- **docs/DESIGN.md section 5 Sustain paragraph** (contract / auditor): "Deckard's Dread Dividend (... : 4), with the Silk Waistcoat ... adding 2"
  -> 5 (the waistcoat still adds 2, so 7).
- **auditor** (balance.md, h23-digest.md, release-notes.md): the numbers above; the release note's fear sentence ("his damaging skills (not the
  basic) Frighten ... backs off at the start of its turn") -> every damaging hit in the form, Courtesy Bolt included, Frightens; a Frightened foe
  flees from him and leaves him alone that turn; 26 HP; Dread Dividend 5.

## v3.7 lift (THE HEALERS, Dec 13; v37:lifts-b, lift plan `.tmp/bal-v37/lifts/plan.md` §3)
Why: 0.80x and 0.81x on integration pages A and B, 1.04x over four pages, 54.5% no-healer; takes 12.1 damage a fight.
### What changed
- **The Dread form takes 2 less from every skill hit** (was 1): `TAKEN` -1 -> -2 (`js/data/heroes/deckard.js` 32), read
  by the status's `takenFlat` (the engine's per-hit rule; DD.AI.estimate reads it, so previews, threat shading and
  AutoPlay's danger model see 2). New `LESS = -TAKEN` (33) prints the number in every text that used to hard-code "1
  less": the Dread status desc (107), Form of Dread (`passiveDesc` 230), Drop the Smile's desc (340) and its preview
  (347). Attacks of opportunity and wind-ups are skill hits (2 less); status ticks are not. Half damage from a Frightened
  foe still comes first, then the 2.
### Expected (plan)
About +1.5 a fight (the form holds ~40% of his turns).
### Tests
`tests/content/hero_deckard.js` 1316 "v3.7 lift" (`TAKEN` -2; the status, passive, Drop the Smile I-III and its preview
all say 2 and none says 1; DD.AI.estimate predicts a 6-damage skill hit out of and in the form; the form takes 2 less).
Old pins moved: the Dread form suite (359: a skill hit 2 less, the status desc's gain-only check), the Frightened half-then-2
case (521: 8 -> 2), the attack of opportunity and the wind-up (1099-1128: 2 less), the file header.
