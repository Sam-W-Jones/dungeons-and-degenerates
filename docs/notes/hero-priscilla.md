# HERO-PRISCILLA — Priscilla the Fetching, the 21st hero (h21)

Owner: HERO-PRISCILLA (`h21:hero-priscilla`, wave 2, Nov 24). Spec (normative for her content):
`.tmp/h21/addendum-priscilla.md`; the shared quest piece `.tmp/h21/addendum-quests.md` (her side: §7 there, the interplay
rules §13-§14); plan `.tmp/h21/plan.md` §1.5; contract `docs/notes/h21-contract.md`. She/her. Her master has no name and
no pronoun and is always a lower-case "master" (not Master Dorkhai: the user, "No, someone else").

## Files and run commands
- `js/data/heroes/priscilla.js` (the kit, ~1,800 lines), `tests/content/hero_priscilla.js` (21 suites), this file.
- `bash tools/test.sh "suite=hero_priscilla&isolate=heroes/priscilla,hero_priscilla"` (add `heroes/betty,heroes/gus,heroes/dorkhai` for
  the interplay suite; `js/engine/quests.js` always loads).
- The zz sim: `bash tools/test.sh "suite=hero_priscilla: zz&sim=1&n=1"`.
- Sanity sims (one page at a time, plan §3.1 block 90000 + 100·k):
  `bash tools/sim.sh "debug=1&raw=1&seeds=30&from=90000&stop=2&party=priscilla,betty,kiri,josiah"` (k = 0, 2) and the same with
  `sparrow` in Kiri's seat (k = 1, 3). Outputs in `.tmp/h21/priscilla/`.

## Summary and the user's brief
The user (Nov 19): *"Also add Priscilla, a female goblin wizard. Her whole shtick is that every encounter she has a
"sidequest" - she is an apprentice wizard who has been tasked by her master to collect certain things - be it corpses of
enemies, etc etc. She should basically get a buff on completing the quest"*. Her master is "someone else" (not Master
Dorkhai). Built exactly to the addendum: every fight a paper bird brings ONE errand from her absent master (14 errands,
"Corpses of Enemies" the commonest), wanted specimens appear on the board, she bags them on or next to her (or by her own
kill, or with Mage Hand-Me-Down), and finishing earns HER the Gold Star (+1 AP now and at each later turn start) and the
master's biscuit (her one conditional heal). Failing costs nothing but a red-ink "See me.".

## Kit (level by level)
| Skill | AP / cd | I | II | III |
|---|---|---|---|---|
| Magic Missile (Singular) (basic, spell) | 1 / 0 | 5 to a foe within 4 | — | — |
| Mage Hand-Me-Down (starter, spell) | 1 / 0 | tile within 5 (h21:balance it2; was 4), no sight: fetch every wanted specimen on or next to it, flick a foe there for 3 | flick 4 | within 6, 4 |
| Ray of Frost (Mild Chill) (starter, spell, frost) | 2 / 1 | 7 frost within 5, Slowed 1 turn; a Wet foe freezes | 9, Slowed 1 | 10, Slowed 2 |
| Magic Missile (Plural) (spell, self) | 2 / 2 | 3 missiles × 3 at the nearest awake foes within 5, no sight | 3 × 4 | 4 × 4 |
| Polymorph (Newt-ish) (spell) | 2 / 3 | a non-boss foe within 4 is a Sheep for its next turn | within 5 | within 5, cd 2 |
| Grease (Kitchen Grade) (spell) | 1 / 2 | Oil Slick 5 turns on a tile within 4 + neighbours; foes in it Slowed 1 | within 5 | within 5, Slowed 2 |
| Snowball Swarm (Practice Size) (spell, frost) | 2 / 2 | 4 frost on or next to a tile within 5 | 5 | 6 |
| Misty Step (Damp) (move) | 1 / 2 | teleport 3, no sight; a Puddle where she stood | 4 | 4; the tile and its neighbours become Puddles, foes there Wet |
| Show and Tell (attack, psychic) | 2 / 2 | 5 + 2 per specimen bagged this fight, within 4 | 6 + 3 | 8 + 3 |
| Label Maker (utility) | 1 / 2 | Vulnerable 1 turn + Labelled for the fight (counts as any kind for her errand) | Vulnerable 2 | Vulnerable 2, cd 1 |
| Into the Jar! (signature, 100 Hype, 2 AP) | — | 15 on or next to a tile within 5, no sight; then each non-boss foe there at 10 HP or less is jarred (a goblin is sent home) | — | — |

24 HP (+4; L4 36), AP 3, move 4, init +2, armor 0, complexity 2, `#4f5bd5`, `pronoun: 'she'`, `flags: {}`, `unlock: null`.

## The sidequest (pool, draw, collecting, the Gold Star) and its hooks
- **Kinds** (15, `DD.registerQuestKind` at load, never `DD.Quests` at load): `pri_q_corpses`, `_tails`, `_femurs`, `_ooze`,
  `_leafy`, `_eyeball`, `_brimstone`, `_parts`, `_lunchbox`, `_frozen`, `_splinters`, `_floor`, `_souvenir`, `_acorn`, and
  `pri_q_blank` (the blank note: need 0, always stuck, kept, closes `over`). Each carries `group` (`pri:<holder>`,
  "Priscilla's sidequest · from her master"), `row` (⭐ ✓ Gold Star / See me. / No sidequest this fight), `tip`, `onDone`,
  `onFightEnd`, `stuck`, `potential`, `worth`, `endValue`, `marks` (jar / gift / acorn), `paintMark`, `report`, and hooks:
  every kind `onTurnStart` (re-place missing specimens) and `onTurnEnd` (marks her turn's end for the "+1 AP now"); death
  errands `onAnyDeath`; Splinters `onSkillUsed` / `onTurnEnd` / `onRoundStart` / `onObjectDestroyed` (the stamped scan);
  Souvenir `onTakeDamage` (chunks). Floor Samples' `onStart` places the three chalk Xs.
- **The draw** (passive `onCombatStart`): the survey (foes at the draw + every wave's minimum, boss-objective units out;
  breakables; a frost source; Phat Gus with Fine, Have One; Floor Xs feasible; souvenir targets), eligibility and needs
  with the spare rule (`need ≤ K − 1`), the Curve (−1, min 1), table weights (Souvenir 6 boss / 2 elite; Splinters 4 in a
  destroy fight), no repeat of `priReport.last` with 2+ eligible, ONE `s.rng.next()`; Floor Samples three more
  `s.rng.int` in its `onStart`; nothing eligible: the blank note and no draw. Classic bosses' souvenirs keyed by def id
  (`grimble`, `rat_king`, `lichtenstein`, `dr_iris`, `dungeon_master`); act-4 bosses get the generic note built at runtime.
- **Specimens** (`pri_specimen`): `spotFor` (own tile if solid floor, then the 4 neighbours, 4 diagonals, the 4 at 2, each in
  (y, x) order), falls lost, boss-objective and fleeing units drop nothing, goblins leave a lunchbox (logged once a
  fight), Labelled / Nibbled suffixes, a landing within 1 of her bags at once, a specimen another file overwrote is found
  again or re-placed at the next turn start ("A specimen bounced.").
- **Bagging**: every tile she enters (passive `onEnterTile`, any cause), her turn start (passive `onTurnStart`), the landing
  rule, her own qualifying kill on the spot (`d.credit` is her), Mage Hand-Me-Down (`collectAround(u, tile, 1, 'hand')`),
  the victory lap (within 2, nearest first, ties y, x). All through `DD.Quests.progress(q, 1, how, her.id)`.
- **Completion** (every kind's `onDone`): ⭐ `pri_gold_star` (`quest: 'reward'`, rest of the fight, `stacking: 'none'`), +1 AP
  now (her live turn or her turn-start sweep) else banked, the Wand's cooldown reset (not after the result), the biscuit,
  the rest puff, the reply toast (+ P.S. lines). The star's own `onTurnStart` adds +1 AP from her next turn start (never
  while stun-like, never in the turn it landed); `onRemove` 'cleansed' → "Gold star confiscated!" and the bark.
- **Fight end** (every kind's `onFightEnd`, the piece's one pass, OPEN records): a victory → a last splinter scan, the lap,
  then `close(q, 'failed')` and the red ink if still short, then the report card. A defeat: nothing (`over`).
- **Report card** `rh.priReport = { quests, stars, last }`: real (non-sandbox) won fights of a run only, never while
  simulating; written by `onFightEnd` (failed / lap) or, for an errand done mid-fight (which the pass never dispatches),
  by her passive's `onCombatEnd`, which only READS her record. Logged `Report card: N gold stars from M sidequests (B).`
- **The goblin gag**: her first turn start, a non-boss non-cameo goblin foe, 50% on `DD.rng`, never simulating: the nearest
  one barks a `GOBLIN_LINES` line (Grimble barks `GRIMBLE_LINE` when he is in the fight), she answers `goblin_hello`.

## The biscuit (the D9 statement)
Her only heal is the Gold Star's biscuit: `DD.Act.heal(her, her, 4 + level (+3 Robe With a Biscuit Pocket), { via:
'lift:priscilla', silent: true })`, behind `active(her)`, inside her kinds' `onDone`, so at most once a fight (the piece
sets `done` first). Never a button (every skill use that leaves the errand open leaves her HP unchanged: suite 8), never an
HP read (the same call at 1 HP and at full), never a revive or a cleanse, never at combat start (combat start is HP- and
Block-neutral), never another unit. She never heals on a kill or a death (Betty's leftovers stay his) and eats nothing
(Phat Gus's eating stays his). The healers of others stay Ellaria, Josiah and Valdris; Ellaria is untouched.
Sanity sims: 0.79 / 0.82 / 0.80 / 0.81 fires and 3.3 / 3.2 / 3.2 / 2.9 HP a fight (T10: 0.55-0.85, 3-6 HP).

## Items
- **Wand of Extra Credit** (`pri_extra_credit`, legendary weapon, `{ dmg: 0.1 }`): completion resets her cooldowns (while
  the fight is on; never at the lap).
- **Graded on a Curve** (`pri_curve`, rare trinket): every need −1 at the draw (min 1); the tooltip says "(graded on a curve)".
- **Robe With a Biscuit Pocket** (`pri_biscuit_robe`, rare armor, `{ hp: 5 }`): the biscuit +3 (`WORN['lift:priscilla']`).

## AutoPlay hooks and known gaps
- The piece's grants carry her (READY: quests grants): A2 prices progress through her kinds' `worth` (= `starWorth`: 3 ×
  `DD.Quests.roundsLeft(s)` + 2 with the Wand) and `potential` (her specimens on the board); A3 reads her kinds'
  `endValue` (`restValue`: the specimens within 1 of the end tile, not on it, with the biscuit's `healWorth` when they would
  complete); A1 prices `pri_gold_star` at 0. So her passive has NO `autoplayEnd` (one rest-value source) and no skill
  carries an `autoplayValue` for quest progress (never priced twice).
- The specimen object's hint (`specimenHint`): `bagWorth(u, q, 1, true, s)` for her open errand, 0 for anyone else.
- Quick-pass terms (`aiScore`, `!ctx.autoplay` only): Mage Hand (the bag value of what it would fetch), Show and Tell
  (0.9 × per × jar), Label Maker (0.5 × per on a foe that doesn't count yet, a kind errand open), Ray of Frost (+4 on a
  Wet foe), Magic Missile (Plural) (Σ min(hits, HP + Block) + 15 a kill over its deterministic targets), Grease (1.5 a
  foe in the area).
- Known gaps (humans beat the sim): AutoPlay never holds the last kill for her; it doesn't plan a frost kill for
  Flash-Frozen or a crate break for Splinters; it may push a wanted foe into a pit.

## Sprite and painters
Stock humanoid (`build: 'tiny'`, robe, wizard hat, braids, big eyes, glasses, goblin ears, wand, flask, satchel) with
`priOverlay`: the hat three sizes too big (a 1.95r brim, a flopping tip, a sewn patch; askew when hurt), the paper bird on
the brim while her errand is open, the gold-star sticker while she holds ⭐, the specimen jar over the offhand flask
(fill 0-3 from her progress, an eyeball from fill 1, a gold glow when done), a star on the wand tip, an indigo hand glow
when casting, the hat over her face when downed. The jar, bird and star follow FX playback through `u.vis.priJar /
priBird / priStar` pins (never while simulating; never stick after a flush). FX painters: `birdIn`, `birdBack`, `redInk`,
`drawHand`, `bagHop`, `showJar`, `giantJar` (FX.custom, yaw-safe). The specimen painter (13 looks + Nibbled / Labelled
marks, a slow gold sparkle) and the mark painter (jar / gift / acorn; shapes only, no `g.text`). No `Math.random`.

## Barks and custom keys
13 standard keys (3-6 lines each; idle has 6 and is party-filtered: Sparrow, Phat Gus, Betty, Josiah, Master Dorkhai, and
one naming nobody), swap ×3 with `{ally}`, and the custom keys `note`, `bag`, `goldstar`, `fail`, `nibbled`, `sheep`,
`acorn`, `quest_given` (the piece's `announce`, 60%; names nobody), `lost`, `confiscated`, `goblin_hello`, `label`,
`misty`. Longest bubble 65. The master's replies / P.S. / red ink / blank note are toasts and log lines, never barks.

## Tests
`tests/content/hero_priscilla.js`, 21 suites (the addendum's 26 merged where they share fixtures: 10-18 are three suites):
definition + the three text rules + the registry gates; the draw; drops; bagging; each errand's condition; re-placement
and stuck; the Gold Star; the biscuit (D9); the last kill / lap / "See me." / report card (with a DD.Run save / load);
three skill suites; the signature; items; HUD previews (every skill × level × errand open or not; a completing Mage Hand
previews +5 and ⭐); interplay (Betty, Phat Gus, Master Dorkhai, the goblin gag, combos); v2 edge cases; AutoPlay terms;
AutoPlay battles (L1 / L3 / L5, deterministic); sprite and painters; the zz sim (`sim=1`).
Isolated: 21 suites, all pass (1,229 assertions; 1,242 with Betty, Phat Gus and Master Dorkhai loaded). zz sim (n 1, 39
fights): star uptime 31%, lift:priscilla 0.72 fires, 2.6 HP a fight, lost 0.05, re-placed 0.

## Sanity sims (READY: quests grants was in docs/notes/quests.md for every page)
| page | party | done / fight | star uptime | lift:priscilla | notes |
|---|---|---|---|---|---|
| 90000 | priscilla, betty, kiri, josiah | 0.79 | 32% | 0.79 fires, 3.3 HP | Flash-Frozen at the addendum's need (2 if K ≥ 4): 21% done (13% regular) |
| 90100 | priscilla, betty, sparrow, josiah | 0.82 | 36% | 0.82 fires, 3.2 HP | Flash-Frozen need 1: 90% (97% regular, a freebie) |
| 90200 | priscilla, betty, kiri, josiah | 0.80 | 33% | 0.80 fires, 3.2 HP | Flash-Frozen need 2 from K ≥ 6 (kept): 45% (38% regular) |
| 90300 | priscilla, betty, sparrow, josiah | 0.81 | 36% | 0.81 fires, 2.9 HP | the kept build: Frozen 40% (30% regular), Splinters 47% |
Per kind (90200 + 90300, the kept build): Corpses 91-95%, Floor Samples 82-95%, Femurs 88-100%, Lunchboxes 93-100%,
Tails 88-100%, Souvenir (boss) 92-96% (mean done round 4.7-5.9), Splinters 47-50%, Flash-Frozen 40-45%. 0 errors, 0
DD.warn on every page. Specimens lost ≤ 0.02 and re-placed 0 a fight; lap completions ≤ 0.01 a fight.

## DESIGN §6 brief (h21)
No change: the brief the contract pasted matches the build (Flash-Frozen's need is not quoted there).

## Deviations
1. **Flash-Frozen needs 2 only from K ≥ 6** (the addendum: K ≥ 4). The addendum's need read 21% done (13% in regular
   fights, n 33) in the first sanity page, an impossible-errand alarm (T7's 30% floor); need 1 always read 90-97% (a
   freebie). K ≥ 6 reads 40-45%. Plan §3.4's lever for an errand under its floor ("its eligibility survey / need first").
   BAL owns it from here.
2. **Her passive has `onCombatEnd`** (`cardDone`), which only READS her record: the piece's fight-end pass dispatches
   `onFightEnd` to OPEN records only, so an errand done mid-fight would never get its report card. It never decides a
   fate (the kinds' `onFightEnd` does the lap and the verdict), and a `carded` flag in the record's data stops a second
   write. (addendum-quests §6.3: "Holder passives may still READ records in their own onCombatEnd".)
3. **No passive `autoplayEnd`, no `autoplayValue` fallbacks, no −1.5 for the star**: A1-A3 were in the tree when the hero
   landed (READY: quests grants before the final run), so the piece's terms are the one source (addendum §7.6, §12).
4. **"+1 AP now" timing**: `apNow` = her turn (`isTurnOf`) and either `turnLive` or her turn-start sweep (her passive's
   `onTurnStart` marks `data.pri.start`; every kind's `onTurnEnd` marks `data.pri.end`), else banked. The star's own
   `onTurnStart` skips the turn it landed in (`st.data.since === s.turn`), so a completion at her turn-start sweep gives
   +1 once, not twice.
5. **Into the Jar! and Polymorph treat boss-objective units as bosses** (an act-4 squad member is "the boss" of its fight):
   the addendum wrote `!A().isBoss(f)`; the descs ("non-boss foe") are unchanged.
6. **The biscuit's heal call passes `silent: true`**: her own log line names the HP ("The paper bird is back: a GOLD STAR,
   and a biscuit. Priscilla heals 5 HP and is unbearable about it."), so the engine's "heals N HP" line would repeat it.
7. **The specimen object's painter is `draw(g, obj, t)`** (the engine's object signature); the addendum wrote
   `drawSpecimen(g, t, o)`.
8. **The test pin `DD.Priscilla.force(kindId)`** is a module-level override read only in SANDBOX fights' draws (never a
   run, a sim page or a dry run); the suites set and clear it around each fight. The addendum's `force(kindId)` did not
   say where it lives.
9. **FX kinds**: the stock particle list has no 'sparkle' (→ 'glitter') and no 'card' projectile (Label Maker → 'note').
10. **Into the Jar!'s desc** is 43 words by whitespace (the addendum counted 41); the suite's cap for it is 43.
11. **A boss that re-spawns as a new unit of the same def** keeps its old unit's souvenir count (chunkCheck re-binds it),
    so the chunks stay "cumulative across phases".
12. **Splinters** also scans once more at the fight end, before the lap (a crate broken by the final blow drops its
    splinter for the lap).
13. **Grease's quick term** is 1.5 a foe in the area (it deals no damage, so the addendum's "Σ min(per, hp)" has nothing to
    sum).
14. **The goblin gag never plays in act 4** (the doors and the finale: `s.data.gauntlet`, the encounter's `gauntlet` /
    `finale` / act ≥ 4, a run in act 4): goblin-tagged act-4 foes are not from her home town, and the suite "svammiel_lines:
    a run of start cameos never repeats a line" caught the gag repeating a line across two doors of one run.
15. **Her two status descs are functions** (`content: descriptions at every level` calls every status desc).

## Final runs
- `bash tools/test.sh "suite=hero_priscilla&isolate=heroes/priscilla,hero_priscilla"`: 21 suites, 0 failures.
- Full `bash tools/test.sh` (READY: quests grants in place): 1488 suites, 188022 assertions, 0 failures, 0 swallowed
  "Error in". The first full run had two failures caused by this file (status descs as strings; the goblin gag behind
  the act-4 doors), both fixed before the second run.

## Requests
- **QUESTS / review:quests (not blocking)**: consider dispatching a fight-end hook to kept closed records too (or a
  documented `onFightOver(q, s, result)` for every record), so a done errand's report card needn't ride on her passive's
  `onCombatEnd` (Deviation 2). Never edited `docs/notes/quests.md`.
- **h21 integrator**: add `'priscilla'` to `ALL` / `REAL` (last); verify `SHE.priscilla`; `HERO_PREFIX` + `pri`; verify
  `WORN['lift:priscilla'] = 'pri_biscuit_robe'`; the determinism party grows `DD.Priscilla.GOBLIN_LINES`, `REPLIES`,
  `FAILS`, `PS`; the cross-hero suite (addendum-quests §15.4); README's Priscilla line.
- **h21 balance**: Flash-Frozen's need (Deviation 1); Corpses (91-95%) and the boss Souvenir (92-96%) read near the 95%
  "freebie" report line; the biscuit's HP a fight (2.9-3.3) sits at the bottom of T10's 3-6 (fires 0.79-0.82, inside).
- **Deferred (D14), fallbacks shipped**: META-RUN / META-UI "Gold stars: N" (the passive tooltip and the fight-end log carry
  it); RENDER-SPRITES `paper` sound (`swoop` at 0.5); RULES Q5 `onObjectDestroyed` (the stamped scan).

## Public API
`DD.Priscilla = { HERO, STAR, LABELLED, SPEC, BLANK, QUESTS, DEATH, BOSS_NOTES, REPLIES, EARLY, FAILS, PS, BLANK_NOTE,
GOBLIN_LINES, GRIMBLE_LINE, PRI_SPRITE, PASSIVE, HEAL_BASE, ROBE_HEAL, REACH, LAP, AP_WORTH, survey, eligibleFor, needOf,
questOf, recordOf, noteFor, weightOf, force, draw, spotFor, solidFloor, chunkSpot, xCandidates, xFeasible, onDeath, place,
bag, bagAround, collectAround, scanBreakables, replaceMissing, complete, healOf, jar, stuck, starWorth, bagWorth,
specimenHint, restValue, missileTargets, report, grade, goblinGag, isGoblin, isBossUnit, passiveDesc, liveDesc, jarShown,
birdShown, starShown, painters, LOOKS }`.
Statuses `pri_gold_star` (`quest: 'reward'`), `pri_labelled`; object `pri_specimen`; RunHero key `priReport`.

## Review (h21)
Reviewer `review:priscilla` (Nov 24; owns this file, `js/data/heroes/priscilla.js` and `tests/content/hero_priscilla.js`
for its run). Start check passed (HEAD aaa9a6c, no h19 work in flight); `request.md` read at the start and the end (no new
answers). Outputs in `.tmp/h21/review-priscilla/`.

**Checked by running code**
- The whole suite isolated with Betty, Phat Gus and Master Dorkhai loaded: 24 suites, 0 failures (21 the owner's + 3 new).
- New suite "each of the 14 errands is eligible on a fixture and completed through the click path": every errand is in
  the REAL eligible list of its fixture (foes carrying the real tags at the draw, crates, a boss, the chalk Xs, Phat Gus
  with Fine, Have One), is drawn, and completes through `DD.Combat.useSkill` / `DD.Combat.move` (her missile kills
  bagged on the spot, a walk to an ally's drop, Ray of Frost kills, crates broken by her missile (D1) and fetched with
  Mage Hand, chalk Xs fetched, chunks off the boss fetched, Gus's acorn): ⭐ and exactly one `lift:priscilla` each.
- New suite "AutoPlay's dry runs leave the real fight untouched": every top-level `DD.Targeting.simulate` that AutoPlay
  ran in four played fights (Corpses, Floor Samples, Splinters, the boss Souvenir) left the real state's full
  fingerprint (units, statuses, `u.data`, tiles and objects, `s.data.quests`, apBank, RNG, log) and her report card
  unchanged, while biscuits landed inside dry runs (errands completed on the copies).
- Mutation: `HEAL_BASE` 4 → 3 in a scratch copy of the tree (`.tmp/.../mut`, slot cap shared, deleted afterwards): the
  definition and biscuit suites fail (10 asserts). The real file was never changed.
- Forced-party sims (`stop=2`, 30 seeds, plan 3.1 block 91000 + 100·k), 0 errors, 0 DD.warn, 0 stalls each:

| page | party | wins | done / fight | ⭐ uptime | lift:priscilla | lost / lap / nibbled |
|---|---|---|---|---|---|---|
| 91000 | priscilla, gus, betty, sparrow | 12/30 | 0.80 | 35% | 0.80 fires, 3.4 HP | 0.03 / 0 / 0.38 |
| 91100 | priscilla, corelos, slate, hjalmar (no healer) | 11/30 | 0.73 | 29% | 0.73 fires, 3.7 HP | 0.03 / 0 / 0 |
| 91200 | priscilla, josiah, kiri, marwyn | 25/30 | 0.84 | 33% | 0.84 fires, 3.4 HP | 0.01 / 0.01 / 0 |
  Per kind (pooled, acts 1-2): Corpses 94-96%, Souvenir 84-100% (boss), Tails 84-97%, Lunchboxes 93-100%, Femurs 94-100%,
  Floor 74-92%, Flash-Frozen 46-55%, Splinters 41-50%; the Acorn drawn once (done); Eyeball and Brimstone never eligible
  in acts 1-2 (covered by the fixture suite). `lift:priscilla` to others 0 on every page. T10's band holds on all three.
- Shots (every URL `debug=1`): `a1_goblin_ambush` with Sparrow, Betty and Phat Gus at rot 0 / 90 / 200 / 37.5, an
  autoplayed mid-fight frame (Goblin Lunchboxes done, the P.S. "Where is the pudding?", ⭐ on the chip and the tracker),
  her gallery and Zarathor's for comparison. She reads as a hero beside the goblin foes (indigo hat, glasses, jar) and as
  not-Sparrow (red hood, no hat). Her downed pose is the hat over her face as specified; it reads mostly as a big hat.

**Fixed (with regressions in the new "text rule 3 in the Souvenir" suite)**
1. Text rule 3 / rule 9: an elite fight's Souvenir target can be a goblinoid (act 1's Bugbear Bouncer, 70 HP, tags
   `goblinoid`), and Grimble is a goblin boss. The note said "Bits come off if you hit it hard enough", the tooltip "A
   chunk falls off <it>", the pop-up "A bit falls off!" and the specimen "a souvenir (Bugbear Bouncer)": a body part off a
   goblin. Now a goblin / goblinoid target's note reads "… Its lunch falls out if you hit it hard enough.", the tooltip
   "Something falls out of <it> …", the pop-up "Something falls out!", and what drops is "a goblin lunchbox (<it>)" with
   the lunchbox look (Grimble keeps his bespoke tax-code pages). Same mechanics. The text lint now also walks the goblin
   souvenir notes.
2. Text rule 3: her own kill of a goblin logged "Priscilla bags Goblin Grunt on the spot (1/2). Fresh!" (bagging the
   goblin). It now logs "Priscilla bags Goblin Grunt's lunchbox on the spot (1/2)."

**Deviations added by the review**: the goblin souvenir wording above (new note text, ≤ 90 characters; addendum §5.3 #13
had only the generic note).

**Owners' requests in these files**: the status descs are functions (QUESTGRANTS; already fixed by the owner, verified);
no passive `autoplayEnd` (verified by the suite); flags `{}` (VOICE; verified); the goblin gag never repeats behind the
act-4 doors (verified in the full run).

**Left for others** (not in these files): AutoPlay quality on Splinters / Flash-Frozen (41-55%, under T7's aim, above the
30% alarm) and Corpses / boss Souvenir near the 95% freebie line are BAL's (plan §3.4); the owner's requests to QUESTS
and the integrator stand unchanged.

## Balance pass (h21:balance, Nov 25)
Numbers moved by the balance owner (record: `docs/notes/balance.md` "h21 pass"): `AP_WORTH` 3 → 4 tried at it1 for T9 (no
uptime gain) and back to 3; Mage Hand-Me-Down I range 4 → 5 (weak knob 1); Corpses of Enemies need 2 always (was 3 from
K ≥ 6; weak knob 4, the one that moves when the star lands). Final reading (it3): forced R 1.12, pool 1.00×; Gold Star
29.6% of her normal-fight turns (T9 floor 30%, inside the interval); done 76.7% normal at round 2.94; Corpses 97.0%
done (over the 95% freebie line: report).

## QA fixes (content fixer, Nov 28)
- PRI-02 chalk Xs doubled in size with a dark border and a pulse ring; PRI-03 the tracker tooltip branches on status (Unfinished / Missed reward / Earned); PRI-06 a paper-white, larger bird and a scalloped bite for Nibbled;
  PRI-07/V4 new bark pool `goblin_lunch` (only for Goblin Lunchboxes), `goblin_hello` has no lunchbox line; PRI-08 two flavors name Priscilla instead of "She"; V3 the pit-loss log reads "Her master will not accept ..."; S3 the passive now reads
  "within 2 tiles of her when the fight is won" (trimmed elsewhere to stay at 50 words: "collect things", "+1 AP now and each later turn").
- PRI-09 (Flash-Frozen / Splinters finish rates) left as a balance finding: no number changed.

## v3.7 lift (THE HEALERS, Dec 13; v37:lifts-b, lift plan `.tmp/bal-v37/lifts/plan.md` §3)
Why: 0.96x on the v3.7 pages (0.48x on Q, n 10), 1.12x in v3.6 no-healer parties, 52.6% no-healer on P+Q.
### What changed
- **The Gold Star biscuit heals 6 + her level** (was 4 + her level): `HEAL_BASE` 4 -> 6 (`js/data/heroes/priscilla.js`
  29). `healOf` (143) reads it, so her passive desc ("... and she heals 7 HP" at level 1), the errand's reward line in
  the quest tracker (1340-1342), the completion preview and AutoPlay's errand value (`bagWorth` 903, `healWorth` of
  `healOf`) all follow. The Robe With a Biscuit Pocket still adds 3 (level 1 with the Robe: 10). Still her ONE
  conditional heal: once a fight, only when her sidequest is done, self only, `lift:priscilla`.
### Expected (plan)
About +1.5 a fight where the errand is done.
### Tests
`tests/content/hero_priscilla.js`: the passive desc word for word (217: 7 HP), the biscuit suite (722: 7 / 9 / 12 at
levels 1 / 3 / 6, 10 with the Robe; the full-HP call of 7), the Robe item (1011: 10) and the completion preview (1051: +7).
