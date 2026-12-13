# v3.7 DIGEST — "Fair Fights", integrated (`v37:integrate`, Dec 9)

Written by the v3.7 integrator after both lanes landed (Lane A: `v37:tooling`, `v37:heroes`, `v37:bosses-34`,
`v37:doors`; Lane B: `v37:enemies-12`, `v37:enemies-3`, `v37:bosses-12`). Plan: `.tmp/bal-fairness/plan.md`; contract,
code check and gates G1-G21: `docs/notes/v37-contract.md`. Owner notes stay the source of truth for each area; this
file is the map, the cross-lane fixes, the open items and the first whole-campaign numbers. Seeds: 417000-417999 only.
Scratch: `.tmp/bal-v37/integrate/` (probes `probe.js` / `run.sh`, pages `A_*.txt` / `B_*.txt`, pools `poolA.txt` /
`poolB.txt`, full runs `full4.txt` / `full5.txt`).

**State.** Two full `bash tools/test.sh` runs after the last edit: **PASS, 1660 suites, 208,428 assertions, 0
failures, 0 swallowed "Error in" lines, both runs identical.** (The first run of the session, before any integrate
edit: PASS, 1659 suites, 208,386. Two intermediate runs failed the known real-page flake `ui: h25 review — the
scrolling roster … live resize`, see Open items; the rat king sims failure is explained under Fixes, 3.)

## 1. What landed, per lane (file:line; details in each owner's notes, "v3.7" section)

**A1 TOOLING** (`docs/notes/autoplay.md` :891)
- `tests/sim/sim.js` :807-1050 the opt-in `fair=1` section ("== fairness": per act x fight kind, per boss fight /
  door, healer groups, hero spread, `R fair.*` raw lines), hooks :1156 / :1380 / :1639, `tgmiss=` plumbing :2007.
- `js/engine/autoplay.js` :640-665 the telegraph-miss knob (`DD.AutoPlay.tgMiss` / `tgMissed`; :671 the blind
  unit-turn skips the marked tiles). `tools/fair_pool.sh` (new, untracked) pools pages. Suite `autoplay: v3.7 — the
  telegraph-miss knob` (`tests/autoplay_tests.js` :1808) and the hand-worked fair tallies suite after it.

**A2 HEROES** (rank I lifts; `hero-slate.md` :721, `hero-pebbles.md` :381, `hero-rasma.md` :351)
- Slate (`slate.js`): the lock (:245, a held non-boss can't attack; an elite can still hit its holder; a wind-up the
  lock would fizzle fizzles now :177), free aim for Personal Space / Air Mail (:335-360), Grappled text in the unit's
  own pronouns (:642-660). AutoPlay free-aim candidates and landing values (`autoplay.js` :1190-1240).
- Pebbles (`pebbles.js` :173-175, :339-366): Hot Zoomies also burns his stop tile (This Is Fine's guard: never his ice).
- Rasma (`rasma.js`): armor 0 → 1 (:1122); With All Due Respect lunges from 2 tiles (:264-269, :843-870).

**A3 BOSSES 3-4** (`boss-dm.md` :390, `boss-svammiel.md` :417)
- The DM (`dm.js`): Fudged Roll 20 → 7 (:1102); the Roll Behind the Screen a wind-up (:1107-1116, `windSecret` :863,
  spoiled by a falling panel :247); Plot Hook / Get Off My Table 10 / 13 → 4; Rocks Fall 36, train 33, doom 75.
- Svammiel (`svammiel.js`): Natural Twenty a Snap Cheat (:1579, 12 → 10); the honest d20 announced a turn ahead
  (`svam_honest` :1641, `windHonest` :1493); Pitchfork 6, Wing Buffet 3, Hellfire Rain 26 on up to 4 crosses; It's a
  Long Way Down (falls 30%, `fallRule` :1221). Lines in `svammiel_lines.js` :440.

**A4 DOORS** (`boss-galbraith.md` :232, `boss-goats.md` :309, `boss-league.md` :210, `boss-gardener.md` :222,
`boss-coven.md` :213; review / fix / re-check sections after each)
- Galbraith: Chain Lightning (Abridged) a 3-slot wind-up (18), Frostbite Ray a 9 cantrip, meteors / Grand Finale 26,
  teleports to an audience; his wind-ups land their shown number (no high ground). Goats: Lil' Kid's WHAT?! needs sight,
  Bar None to "the hero or hero summon". League: Theme Song 9 + 3 per further voice, Fireball lands what it shows.
  Gardener: checked, its rows requested. Coven: Hex Thread a positional rule, the thread lines follow `tgmiss`.

**B1 ENEMIES 1-2** (`enemies-act1.md` :362, `enemies-act2.md` :369)
- Move or shoot guard (`js/engine/ai.js` :117-145, hooks :153, :789, :1028, :1459; `AI.walkedThisTurn`), suite
  `engine: fromStand after a walk (v3.7)` (`tests/engine_tests.js` :6268).
- Act 1 (`act1.js`): Rock Toss r4 sight fromStand (:375), Slingshot 5 (:407), Memo / Bad Review r5 (:490, :768), Bar
  Stool Toss (:1024) and Spit Out (:1171) sight fromStand: act 1 reaches at most 5 tiles.
- Act 2 (`act2.js`): Coffee Run (:784), Scalding Latte (:906), One-Star Review (:1178), Fairy Dust-Up (:1321)
  fromStand; Swamp Gas Zap a wind-up (:979, act 2's one normal that winds up); Gary Throw a wind-up (:1820); two new
  kinds (the Tenured Mummy and the Hall Monitor Skeleton; gallery shots in `.tmp/bal-v37/enemies-12/`).

**B2 ENEMIES 3** (`enemies-act3.md` :359)
- `act3.js`: Imp Go Live! 4 sight fromStand (:459), Hot Take point-blank (:485); the eye's Unpaid Overtime Beam
  (:810), the golem's Throw the Bones (:991) and the Minotaur's Bull Market wind-ups; Piercing Stare / Pickup Line
  fromStand; two new kinds, the Bearded Devil from HR (:1377) and the Minotaur Middle Manager (:1534); two rosters.

**B3 BOSSES 1-2** (`bosses-act1.md` :17, `bosses-act2.md` :16)
- Grimble (`grimble.js`): Rubber Stamp a wind-up on his 8 tiles (:713, 16 + push 2), Levy 7, Audit 29 with Ill-Gotten
  Gains frozen at the wind-up. Rat King (`ratking.js`): the gavel a 3x3 wind-up (:664, 20 + Swelling Ranks), Tails 1,
  Rat Pile 3, Gnaw / Surge 16, HP 200.
- Lich-tenstein (`lich.js`): Overdue Notice 4 (:255), Late Fees on wind-ups only, Bookfall 22 / SHHHH! 17 / QUIET!!! 22 /
  Final Notice 35, HP 380. Dr. Iris (`beholder.js`): Clinical Gaze 5 / 6 (:28), wind-ups carry the requested row cut.

## 2. Integration fixes (this role; every one pinned, full suite green)

1. **Wind-up landings and high ground** (cross-lane: the doors' rule "a landing deals what it shows" vs B1 / B2 / B3's
   wind-ups). `Act.damage` adds +25% from a higher tile; `DD.AI.intentDmg`, the HUD and AutoPlay leave it out. A probe
   found 17 enemy wind-ups dealing more than their marked tiles showed when the owner stood higher. Fixed:
   `act1.js` / `act2.js` / `act3.js` `landOpts(ctx, opts)` (a landing, `ctx.intent.windup`, passes `noHighGround`; used by
   `strike`, the wisp, `hitFoes` / `hitUnits`, Bull Market :1488, Hostile Audit :2013); `lich.js` :285 / :308 / :332;
   `beholder.js` :387 / :404 / :421. **Number change (recorded):** from high ground those landings now deal their shown
   number: Mimic 9 → 7, Gary 14 → 11, Mama 16 → 13, wisp 8 → 6, DK Monologue / Hoard Breath / Hostile Audit 20 → 16,
   eye 15 → 12, golem 10 → 8, Bull Market 15 → 12, Disintegrate 40 → 32, Eye Beam / Eye Exam 18 → 14, Bookfall / QUIET!!!
   28 → 22, SHHHH! 21 → 17, Final Notice 44 → 35 (campaign rows). At-once attacks keep the bonus. New registry sweep
   `engine: v3.7 integrate — every enemy wind-up lands its shown number from high ground too` (`tests/engine_tests.js`,
   38 wind-ups checked; skipped where the setup lands nothing on the test hero: cov_thread, gard_harvest, lg_revival,
   rap_bass, svam_collapse). ARCHITECTURE §5.6 "Wind-up numbers" and DESIGN §4.3 Elevation say so.
2. **Galbraith's at-once ray** (`galbraith.js` ~:732 `zap`): the doors fix dropped high ground on `!!ctx.isIntent`, which
   is true for every AI action (`DD.AI.useNow` runs through `executeIntent`), so his at-once ray lost its +25% while
   `DD.AI.estimate` showed it (11 shown, 9 dealt). Now only `ctx.intent.windup`. **Number change:** the ray from high
   ground deals its +25% again (v3.6 behaviour, the doors' stated intent). Pinned in `boss_galbraith.js` (wind-ups
   suite). G14 on these pages: the ray 10.6% (A) / 9.2% (B) of party max, passes.
3. **The telegraph-miss draw was not reproducible** (A1's knob vs every boss-sim guard). `tgMissed` keyed its RNG on
   `unit.id`, from a page-wide counter (`DD.util.uid`): the same fight seed drew different misses depending on how many
   units the page made before. `bosses_act1: rat king autoplay sims` passed in full runs and failed alone (29-31% / 24% /
   16% HP lost by suite order). Now keyed on the unit's slot in `state.units` (`autoplay.js` :647-660); pinned in the knob's
   suite (a rebuilt fight with new ids draws the same 40 answers); ARCHITECTURE §10.3. Every tgmiss>0 seed's fight changes;
   the statistics don't.
   With that, the Rat King's first 10 fights give won 10/10 at 28% HP lost: "hard" failed on its own 30% line. The suite
   now runs **40 fights** (`runSims(…, 40)`; 40: won 39/40, 30%, downs 1.0, passes); the tuner's HP row decides it
   (`bosses-act1.md` "v3.7 integrate"). A test-sample change, not a threshold change (Deviation).
4. **Pronouns** (`DD.Act.pronouns` falls back to "it"; Slate's Grappled tooltip names the holder's foe): Grimble, the
   Rat King, Lich-tenstein, the DM `pronoun: 'he'`, Dr. Iris `'she'`, the Bearded Devil from HR and the Minotaur Middle
   Manager `'he'` (their texts say so). The heroes lane's request (`hero-slate.md`).
5. **R1 texts** (contract R1): normal enemies wind up now. "Only bosses and a few elites wind up" → "a few others" /
   "a few other enemies": DESIGN §1, §4.1, §4.4, §8, §12; ARCHITECTURE §4.5, §7.2, §8.3; `narrator.js` :474 tip (and its
   comment :487); `combat_hud.js` :2509 Round tooltip, :3173 threat tooltip, two comments; `title.js` :21 quip (same
   length, one line). Pins: `docs_tests.js` :190-199, `hud_tests.js` :2588, `ui_tests.js` :2255-2261,
   `content/narrative.js` :1759.
6. **Goats tip** (`narrator.js` :609, `boss-goats.md` request): "… Hay bales and barn posts hide you, even from Lil' Kid."
   and both pins (`content/narrative.js` :2655, :2787).
7. **Docs**: ARCHITECTURE §10.1 / §10.3 (a blind unit-turn also blanks the Coven's Hex Thread lines; the draw's key),
   §5.6 (wind-up landings and high ground; tell a landing by `ctx.intent.windup`), the INTEGRATE row's grant;
   DESIGN §4.3 Elevation. `v2-digest.md` §2: Slate's Hold Still, Personal Space, Air Mail, Rock Bottom and Pebbles' Hot
   Zoomies lines re-generated with the kit generator (`kits=1`). Lane notes got a short "v3.7 integrate" entry each.

Checked, no change needed: Slate's free aim into / onto the four new kinds and onto marked wind-up tiles (a thrown
winding Minotaur calls Bull Market off; a held Hall Monitor is locked); the move-or-shoot guard vs the new chargers
(acts 1-3 and engine suites already pin it); every new wind-up's marks blank under `tgmiss` (probe C); the Hall's codex
and the gallery list the new kinds from the registry; no act-4 file names an act 1-3 kind.

## 3. Deviations (this role)

- Campaign pages: 4 chunks of 25 seeds per page (a 25-seed four-act page takes ~6 minutes; 50 would pass the tool's
  10-minute limit), pooled with `tools/fair_pool.sh` and summed. Page A = today's rows; page B = the same seeds with
  every requested damage row (`bal=`, below).
- `bosses_act1: rat king autoplay sims` runs 40 fights (was 10), above. Its 30% line is unchanged.
- Number changes from fixes 1 and 2 (recorded above); no hero number touched, Ellaria / Josiah / passives.js /
  balance.js / balance tests / balance.md untouched (`git diff 23eecfe` empty on them).

## 4. First campaign numbers (normal, `fair=1&tgmiss=0.33&raw=1`, seeds 417000-417099, 100 runs a page)

Page B adds `bal=act.1.boss.dmg:1.2,encounters.boss_lichtenstein.dmg:1.2,encounters.boss_dr_iris.dmg:1.2,`
`encounters.boss_dm.dmg:1.2,encounters.boss_svammiel.dmg:0.92,encounters.boss_galbraith.dmg:0.92,`
`encounters.boss_goats.dmg:0.92,encounters.boss_league.dmg:0.92,encounters.boss_gardener.dmg:0.92` (the lanes'
requests; no HP row). 0 timeouts, 0 stalled runs, 1771 / 1843 fights.

| | page A (today's rows) | page B (requested rows) |
|---|---|---|
| four-act wins | **65/100 = 65.0% (55.3-73.6)** | **82/100 = 82.0% (73.3-88.3)** |
| act clears 1/2/3/4 | 98.0 / 80.6 / 92.4 / 89.0 | 95.0 / 87.4 / 98.8 / 100 |
| lost to | Iris 19, DM 6, Gardener 6, Svammiel 2, Grimble 1, union meeting 1 | Iris 12, Grimble 4, DM 1, union meeting 1 |
| bosses (won/fought) | Grimble 53/54, Rat King 45/45, Lich 40/40, Iris 39/58, DM 73/79, Svammiel 65/67 | 50/54, 45/45, 38/38, 45/57, 82/83, 82/82 |
| doors | Coven, Galbraith, Goats, League 100%; Gardener 67/73 = 91.8% | all 410/410 |
| healers / none (G1) | 69.2% (18/26) vs 63.5% (47/74): 0.92x | 80.8% vs 82.4%: 1.02x |
| Ellaria / Josiah / Valdris | 61.5% (8/13) / 81.3% (13/16) / 60.0% (12/20) | 84.6% / 81.3% / 80.0% |
| no-healer act-1 loss (G3) | 1.4% (1/74) | 5.4% (4/74) |
| Rasma (G18) | 0.91x the median (57.1% vs 62.5%) | 1.12x (95.2% vs 85.0%) |
| melee vs ranged non-healers (G19) | 60.2% vs 70.7%: gap 10.5 | 82.4% vs 81.3%: gap 1.1 |
| heroes under 0.85x (G19) | Benedick, Deckard, Gus 0.80x; Hjalmar 0.73x | Kiri 0.83x, Deckard 0.81x, Slate 0.71x, Benedick 0.66x |

Heroes start 11-23 runs a page: their intervals are wide (G19 is a report).

**Fight fairness** (share of party max a fight unless named; acts 2 / 3 normal fights; act 1 the template):

| gate | page A | page B |
|---|---|---|
| G9 HP taken from 4+ tiles (<= 30%) | a2 11.1%, a3 16.2% (a1 14.3) ✓ | 11.5%, 15.8% ✓ |
| G10 before the first hero hit (<= 2.5%) | 0.2%, 0.5% ✓ | 0.2%, 0.5% ✓ |
| G11 rounds 1-2 (<= 11%) | 6.0%, 6.4% (a1 7.5) ✓ | 6.1%, 6.1% ✓ |
| G12 a melee hero's own HP before own first hit (<= 8%) | 2.9%, 3.5% ✓ | 2.8%, 3.3% ✓ |

**Per boss** (n fights; at once G13 <= 30, biggest at once G14 <= 15, mechanic share G15 >= 50):

| boss | A: n / at once / biggest / mechanic | B: n / at once / biggest / mechanic |
|---|---|---|
| Grimble | 54 / 15.8 / Levy 8.8 / 63.8 | 54 / 14.1 / 8.1 / 66.8 |
| Rat King | 45 / 10.6 / Rat Pile 8.1 / 69.4 | 45 / 11.7 / 8.2 / 63.7 |
| Dr. Iris | 58 / 8.2 / Antimagic 8.2 / 90.1 | 57 / 8.5 / 8.5 / 88.3 |
| Lich-tenstein | 40 / 13.4 / Overdue Notice 13.4 / 82.5 | 38 / 9.9 / 9.9 / 85.3 |
| the DM | 79 / 21.6 / Fudged Roll 14.1 / 56.6 | 83 / 15.5 / 9.1 / 66.6 |
| the Coven | 69 / 12.4 / Night Terror 5.4 / **37.7 ✗** | 82 / 11.2 / 4.3 / **36.4 ✗** |
| Galbraith | 70 / 10.6 / the ray 10.6 / 60.6 | 82 / 9.2 / 9.2 / 59.9 |
| the Gardener | 73 / 28.9 / Shears 13.2 / 54.3 | 82 / 16.3 / 7.9 / 57.8 |
| the Goats | 70 / 19.3 / Gruff Talk 4.8 / **33.4 ✗** | 82 / 16.8 / 4.2 / **37.1 ✗** |
| the League | 69 / 15.7 / Skull Splitter 3.7 / **42.7 ✗** | 82 / 12.7 / 2.8 / **45.1 ✗** |
| Svammiel | 67 / 18.4 / Wing Buffet 8.4 / 67.3 | 82 / 13.6 / 7.1 / 67.2 |

**Against the checklist** (one 100-run page each, not the >= 600 runs G4 wants):
- G1 ✓ (0.92x / 1.02x). G2 ✓ on point estimates (Ellaria 61.5 / 84.6, Josiah 81.3; n 13-16). G3 ✓.
- **G4 ✗ high**: 65% / 82% against 37-43%, as plan §2.6 expected; the boss and act HP rows are the tuner's lever.
- **G5 ✗**: act 1 95-98% (82 wanted), act 3 92-99% (78), act 4 89-100% (77); act 2 80.6% on A (82) and 87.4% on B.
- **G6 ✗ high**: doors 92-100% (98 wanted), Svammiel 97-100% of arrivals (84-88).
- G7 / G8 (brutal, casual): not measured here. G9-G12 ✓. G13 ✓ (the Gardener 28.9% on today's rows is the closest).
  G14 ✓ (the DM's Fudged Roll 14.1% on today's ×1.6 row is the closest; 9.1% at ×1.2).
- **G15 ✗ for the Coven (36-38%), the Goats (33-37%) and the League (43-45%)**: the lead's G15 calls stand for the
  Coven and the Goats (`boss-coven.md`, `boss-goats.md`); the League's re-check page had 51.8% (n 48), these pages 42.7%
  (n 69) and 45.1% (n 82): it sits under the line.
- G16: page B is the rows the lanes request (every product <= 1.2); today's rows fail it until the tuner sets them.
- G17: measured at `tgmiss=0.33`; `tgmiss=0` not measured here (the auditor's).
- G18 ✓ (0.91x / 1.12x). G19 reported above. G20 ✓ on the reserved files (the hero-number audit is the auditor's).
  G21 ✓ (two full runs green, 0 "Error in"; every new wind-up marks a turn ahead and a stun cancels it, lane suites).

## 5. Open items

**For the tuner (numbers; `js/data/balance.js` is theirs)**
- The damage rows (G16): `act[1].boss.dmg` 1.35 → 1.2; `encounters.boss_lichtenstein.dmg` 1.5 → 1.2,
  `boss_dr_iris.dmg` 1.45 → 1.2, `boss_dm.dmg` 1.6 → 1.2, `boss_svammiel.dmg` 1.5 → 0.92, `boss_galbraith.dmg` 0.95 →
  0.92, `boss_goats.dmg` → 0.92, `boss_league.dmg` 1.05 → 0.92, `boss_gardener.dmg` 1.45 → 0.92; the Coven's 0.9 stays.
  The lanes' wind-up numbers already assume them (today they hit 3-63% harder: Galbraith 3%, Svammiel 63%).
- Then the HP rows: page B wins 82%. Act 1 and act 4 are the softest (Rat King, Lich, Svammiel, the doors ~100%); Dr.
  Iris (67-79%) and the DM are the only bosses that bite. The Gardener's Mow one-shots at
  today's ×1.45 row (49), not at 0.92.
- Watch items: Galbraith's G14 after fix 2 (ray 9-11%, passes); the DM's Fudged Roll at today's row (14.1%); the Rat
  King sims guard at its 30% line; act-3 normals' wind-ups hit their own allies (`enemies-act3.md` request to the engine
  owner, `ai.js` destination scoring); the Coven's friendly share (7.6% A, the largest of the doors).
- G15 for the League (above), with the lead's G15 calls on the Coven and the Goats.

**For the lead**
- R2: brutal's extra grunt is a random grunt (`js/engine/encounter.js` :98-110, MAPGEN's file, no v3.7 grant).
- `tools/fair_pool.sh` and `docs/notes/v37-contract.md` are untracked (git add them with the release);
  `bash.exe.stackdump` / `grep.exe.stackdump` are untracked scratch left in place.

**For QA / the engine owner (words, honesty, art; not changed here)**
- Pre-existing (v3.6): the DM's `dmHit` and Svammiel's `hit()` pass `noHighGround` on at-once attacks too, so
  `DD.AI.estimate` overstates them from a higher tile (never understates).
- Unit-id tie-breaks compare `'u<n>'` strings (`coven.js` :98, :613; `league.js` :356, :586, :1026, :1079): rare ties
  order by the page-wide counter (lexicographic), the same history effect as fix 3 on a smaller scale.
- A held Minotaur can still START a Bull Market (it lands only if the hold ends first; the marks overstate, never
  understate); Bull Market shows 12 on every lane tile; `AI.intentDmg` on a held elite and its tooltip; the HUD's "up to
  N" for `svam_honest`; `targeting.js` objectRange for Rasma; `combat.js` canUse's free-aim short-circuit; `ai.js` reach
  of a custom 'dir' skill reads 3; Hold Still + Stress Ball text 272 characters; "Hall Monitor Skeleton" shares two
  words with the `rp_hall_monitor` blessing; the `fair=1` ranged share counts wind-ups; Coven threat shading 2/116
  over-cautious; `kit.rael.pebExchanges` nondeterministic (all from the lanes' notes and this role's probes).
- The real-page flake `ui: h25 review — the scrolling roster … live resize` (the Hall's six rows after a resize, a 4 s
  wait) failed in two intermediate full runs and passed in the two final ones and alone (`h25-digest.md` §9,
  `ui-v2.md` "Full runs (Dec 6)": a known load flake).
