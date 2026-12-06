# h25 digest: Dave Prime (v3.6, hero 25)

Owner `h25:integrate` (plan `.tmp/h25/plan.md` 2.3). The user's words are in `.tmp/h25/request.md`: "a happy skeleton with a sword
and shield. He should be able to summon for a single attack "Davimoto", a samurai themed skeleton and "stepdave", a shambling dorky
skeleton. They dissapear after mnaking their move" (answers of Dec 4: he/him; each summon its own skill on its own cooldown, sometimes
both in one turn; no ties to other heroes; "Stepdave" with a capital S). Everything below reads the tree after the build, its reviews
and the integrator's pass; the balance pass (`h25:balance`) comes next and owns the numbers.

## 1. What was built, and where

| Area | Files | What |
|---|---|---|
| Dave Prime the Original (Skeleton Fighter, he/him) | `js/data/heroes/daveprime.js`, `tests/content/hero_daveprime.js` (22 suites), `docs/notes/hero-daveprime.md` | 11 skills, the one-shot summons `dav_davimoto` "Davimoto" and `dav_stepdave` "Stepdave" (hp 1, `pronoun: 'it'`, a damage-zeroing `modifyFinalDamage`), statuses `dav_beaming` and `dav_huddled`, 3 items, Proud of My Daves, Bring It In (his one conditional heal), `DD.DavePrime` (`SKEL`, `stats`, `KIT_FIELDS`, `peek`, `landing`, `callState`, `setCosmetic`, `skelMoment`) |
| Engine piece (plan D4) | `js/engine/actions.js` (the named `Act.dismiss` block after `Act.kill`), `tests/engine_tests.js` ("engine: dismiss (h25)"), ARCHITECTURE section 5 | a unit leaves without dying: no "defeated" line, no `onDeath` / `onAllyDeath` / `onAnyDeath`, no `unit:died`, stays in `s.units`, its wind-up cancelled |
| Contract | `docs/notes/h25-contract.md`, ARCHITECTURE section 1 (h25 table), DESIGN (the section 6 brief, counts, section 11 "44 events / 27 hero events") | widenings (registry-form roster pin, `PENDING_NAMED` / `PENDING_HEROES`, `CONSTRUCTS.daveprime`, `CONSTRUCT_MIN_SKILLS`, `COUNT_WORDS` to thirty-nine), `WORN['lift:daveprime'] = 'dav_milk'`, the sim kit row (D18) |
| Layout (25+) | `js/ui/ui.js` (`UI.HERO_ORDER`, `UI.scrollHint`, `UI.choice`), `js/ui/screens/party_select.js`, `js/ui/screens/hall.js`, `css/style.css`, `js/render/renderer.js`, `tests/ui_tests.js`, `tests/render_tests.js`, notes `ui-v2.md` / `render-world.md` | order `... deckard, rael, daveprime, benedick`; party select "the sixes scroll" past 24, the Hall's hero grid scrolls under the DM's line, the recruit pick scrolls past 20; fade + "More heroes below" chip; campfire seat `[2, 6]`, Benedick keyed by id at `[4, 6]`, spare chairs `[1, 6]`, `[0, 5]`, `[6, 4]`, `[3, 6]` |
| Voice | `js/data/svammiel_lines.js`, `js/data/bosses/{svammiel,goats,league,galbraith,gardener,coven}.js`, `js/data/events.js` (`ev_dav_gloomy_crypt`), `js/data/narrative.js` and their suites | Svammiel's roasts / backs / react, one named line, the goats' couplets and a banter, optional villain lines, one hero event |
| Sim | `tests/sim/sim.js`, `tests/docs_tests.js` | `KIT_STATS.daveprime` (24 columns), the `kitDerived` branch, `KIT_WITH` += draws, trips, doubles, lingered, raw `R kit.daveprime.*` lines |
| Integration (this note) | `tests/content/integration.js`, `tests/content/shared.js`, `tests/content/boss_svammiel.js`, `README.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md` (section 1 h25 table only) | see 2 |

## 2. What the integrator did

- `ALL` and `REAL` += `daveprime` (LAST, he is registered); `HERO_PREFIX` += `dav`; `PENDING_HEROES = []`; `PENDING_NAMED = []` in
  `boss_svammiel.js` (the `===` holds with 25 registered); `CONSTRUCTS.daveprime = ['dav_davimoto', 'dav_stepdave']` verified (both `it`,
  their own texts pronoun-free, skill floor 0). `REAL` makes the whole-pool AutoPlay, preview and summoner suites read him (Up Top! runs the
  Whetstone, Davalanche! the Encore Kazoo). Roster log: "25 heroes in the registry (25 with the full h25 content)". `OPT_OUT` unchanged
  (no `target.objects: false`); `WORN['lift:daveprime'] = 'dav_milk'` and the kit row verified.
- Pronoun sweep with 25 heroes: the additive `EXTRA_WORDS = { daveprime: ['Dave'] }` (plan D7). Before / after printed by the suite:
  `daveprime = Daveprime|Prime` -> `Daveprime|Prime|Dave`; every other hero's words identical (asserted). The sweep walks `DD.DavePrime.SKEL`
  (both sides of the skeleton-foe exchanges), his literal log lines, the Daves' descs, Beaming / Huddled and the passive. D8 check: every
  sentence naming Davimoto or Stepdave (50 of them) carries no he / him / his / she / her (asserted, all logged for the hand read).
- Determinism, a 5th party (`daveprime, slate, kiri, josiah`): an act-4 door twice by AutoPlay with every cosmetic pool grown (party barks,
  both Daves' barks, every `SKEL` pool): bit-identical result, round, `state.rng`, Hype, HP and tiles, and the same log line for line; plus a
  classic `a2_unpaid_internship` fight (skeleton foes) on seed 25025 twice with the pools grown: identical, `DD.DavePrime.stats` included.
- Forget-rule twin (logged, never pinned): `dav_draw` and `dav_trip`.
- The cross-hero suites (8, "integration: h25 - ..."): Proud Pet Parent I (Davimoto, Draw! I deals round(8 x 1.1) = 9 to a bare foe, the
  preview says 9, the arriving Dave gets +4 HP); a Dave leaving fires no death hook through `Act.dismiss` and through the fallback (Revenge Arc
  0 Block; a foe death still fires `onAnyDeath`, the positive control); Master Dorkhai (A Day's Work counts Dave strikes, a Guild Seal adds +1
  to each, Dead or Alive met by a Davimoto kill, the claimant Dave Prime, no Dave holds a seal or a row); Priscilla (a Dave kill drops a
  specimen credited to him, a Dave leaving drops none); Buga and Betty (two Daves leaving pay nothing; a Dave kill beside them pays as any
  ally's kill, every lift to its own owner); no friendly fire from any skill at any level (`allyHarm` 0; Boop's push bump on an ally equals
  `boopBump`); the skeleton-foe exchange only with him and a skeleton foe; Huddle Up! on a corgi halves a hit from 2+ tiles and Dog Treats never
  find a Dave.
- README: the `**Version 3.6:**` line, "pick 4 of 25", Dave Prime in the party line before Benedick; the v3, v3.3, v3.4, v3.5 and v3.5.1 lines
  word for word; no act-4 word.
- DESIGN: the brief gained the "No friendly fire" sentence (Boop's bump is the push rule for every pusher, counted apart as `boopBump`); the
  pointer line to section 6.1 and the reserved names reworded. Counts, pronouns, section 5, reserved names, Sustain, the 6.1 bullet and
  section 11 (44 events, 27 hero events) were already in sync with the notes (the hero note: "DESIGN section 6 brief (h25): matches the build").
- ARCHITECTURE section 1: the h25 integrator row records the one unblocking fix below and this digest.
- **One unblocking fix in another owner's file**: `tests/content/passives.js` ("passive-table: hero-only Blessings ...") asserted that Proud Pet
  Parent on `daveprime` leaves summons alive after the skill; his Daves are one-shot (D17), so it skips `daveprime` only, with a comment and a
  log line (the Blessing is pinned by `hero_daveprime: Proud Pet Parent` and the h25 integration suite). This was the hero owner's request.

## 3. His kit

**Dave Prime** (32 HP +4 a level (30 before the h25 balance pass), AP 3, move 4, armor 0, init +1; no tags, no resists; basic **Up Top!** 5 to an adjacent foe, then 2 Block;
also his attack of opportunity)

| skill | AP / cd | I | II | III |
|---|---|---|---|---|
| Davimoto, Draw! (starter) | 2 / 2 | a foe within 4, no LOS, room beside it: 8 ignoring Block and armor | 10 | 12 |
| Stepdave, No! (starter) | 1 / 2 | a foe within 3, no LOS, room beside it: 4, Vulnerable 1 turn (3 / 4 / 4 before the h25 balance pass) | 5 | 5 + Rooted 1 turn |
| Huddle Up! | 1 / 2 | him and hero-side units within 1 Huddled until the start of his next turn or his down (single-target hits from foes not next to the holder deal half; QA DP-QA-1) | radius 2 | + 3 Block on him |
| Shield Boop | 1 / 1 | 3, push 2 | 4, push 2 | 5, push 3 |
| Heads Up! | 1 / 2 | range 4, LOS: 4 + Dazzled 1 turn | 5 | 6 |
| Big Friendly Swing | 2 / 2 | 5 to each orthogonal neighbour foe | 6 | 7 |
| You Got This! | 1 / 2 | an ally within 3 Inspired 1 turn | range 4 | Inspired 2 turns |
| Dave Group Chat | 1 / 4, 3, 2 | both calls ready again (refuses with neither socketed or neither cooling) | cd 3 | cd 2 |
| Pull Yourself Together | 1 / 2 | teleport to an empty tile within 3, never provokes | 4 | 5 |
| Davalanche! (100 Hype) | 2 | every foe within 2 takes 10 ignoring Block and armor; Stepdave trips each one still standing (Vulnerable 1 turn) | | |

- **The Daves** (D17): a Dave exists only inside the skill that calls it: it lands beside the foe (its dash or shamble is its move), strikes ONCE
  with Dave Prime as the source and is dismissed in a `finally` (`Act.dismiss`; never `Act.kill`). Never alive at a turn start, never targetable,
  never a job holder, no death hook, no state.rng draw.
- **Proud of My Daves** (passive): each Dave that strikes gives +1 Beaming (max 2); Beaming adds +2 a stack to each foe hit by his next sword /
  shield / skull attack.
- **Bring It In** (his one heal, `lift:daveprime`): a turn of his when both Daves strike heals him 4 (6 with the Big Carton of Milk), once a turn,
  self only; Davalanche! counts as both when Stepdave trips at least one foe.
- Items: The Original Sword (Probably) (+10% damage, +2 on the two calls), Hi-Vis Tabard (+4 HP, +1 armor), Big Carton of Milk (Bring It In 6).

## 4. The sim's kit counters on one screen

`DD.DavePrime.stats(cs)` (real fights only, never while simulating; `u.data.dav.kit`), raw `R kit.daveprime.<field>`, `kit.daveprime.fights`,
`kit.daveprime.with.<field>` (fights where the field > 0):

| field | meaning | target (plan 3.3) |
|---|---|---|
| `turns` | his turns | |
| `draws` / `trips` | Davimoto / Stepdave calls resolved (echoes included) | report: draws >= 1.4, trips >= 1.6 a regular fight |
| `drawReady` / `tripReady` | his turns that started with the call off cooldown, AP for it, a foe in range with a landing tile | |
| `drawUsedReady` / `tripUsedReady` | of those, the turns he called it | T7 gate: used / ready >= 70% each |
| `readyIdle` | ready-and-useful calls left unused at his turn end | T7 gate: <= 1.0 a fight |
| `refusedRoom` | a call off cooldown with a foe in range but no landing tile | report: <= 0.3 a fight |
| `cut` / `tripped` / `ownDmg` | Davimoto damage / Stepdave damage / his other hits | T7 gate: Dave share (cut + tripped) / all in [28%, 60%] |
| `doubles` | his turns both Daves struck | T7 gate: >= 0.6 a fight |
| `heals` / `healHp` | Bring It In fires (healed > 0) and HP | T8 gate: 0.4-1.8 fires, 1.5-9 HP a fight |
| `beamBonus` | damage Beaming added | report |
| `huddles` / `huddled` / `halved` | Huddle Up! casts, holders given, HP saved | report (>= 0.4 casts in fights with a ranged foe) |
| `sig` / `chats` | Davalanche! uses / Group Chat resets | report |
| `lingered` | a Dave still active after his skill resolved | MUST be 0 in every fight |
| `allyHarm` | HP lost by a non-foe from his skills | MUST be 0 in every fight |
| `boopBump` | Boop's generic push bump on an ally | report apart |

## 5. Numbers (iteration "int")

Pages `.tmp/h25/bal/int/` (stock `tools/sim.sh`, one 100-seed page at a time): normal 302000-302599 (6 pages, `verbose=1`); forced
302600-302699 (Dave Prime, Betty, Mayor Buga x T_A = Josiah, Kiri, Marwyn and T_B = Corelos, Slate, Hjalmar); C1 and C2 at 302600. Pooled by
`.tmp/h25/bal/compose_int.sh` (the heal / h23 scripts, `scripts/lifts.awk` with `lift:daveprime`, `scripts/dkit.awk` for his counters).
Every page: 0 errors, 0 DD.warn. Rates carry a 95% Wilson interval; per-fight means a batch-means 95% half-width over the 6 pages.
v3.5.1 baselines (plan 3.0) in brackets.

**Gates and reports, 600 normal runs**

| target | reading | verdict |
|---|---|---|
| T1 four-act campaign | 22.8% (137 / 600, 19.7-26.4%) [23.8] | point 0.2 under the 23% floor, CI overlaps 22-28%: a hair under, within noise (no lever here; the balance pass reads it) |
| T2 act 3 cleared | 31.3% (188 / 600, 27.8-35.2%) [34.3] | in [28, 35] |
| T3 Svammiel | 86.7% (137 / 158, 80.5-91.1%) [78.6]; rounds 12.53 [12.61] | within 2 points of [80, 85] and the CI overlaps: passes by the plan's rule (report: high side) |
| T3 doors | 96.5% all (819 / 849); coven 94.7, galbraith 97.0, gardener 95.9, goats 98.8, league 95.9 [97.5] | every door >= 91%; goats over the 98.5% report line |
| T3s stalls | 0 / 7375 normal fights; 1 / 7122 forced fights (Buga T_B, seed 302668, a2_unpaid_internship: a lone Hjalmar against a zombie; no Dave in the party); 0 / 3257 on C1 / C2 | in (0.06 per 1000) |
| T4 brutal / casual | not run at "int" (the plan's int is normal only) | balance pass / gate |
| T5n(a) forced R_H | Dave 14.5% (29 / 200, 10.3-20.0%) against ½(Betty 19.0% + Buga 19.0%) = 19.0%: **R_H 0.76** (delta-method 0.52-1.13); T_A 26% vs 35 / 34, T_B 3% vs 3 / 4; act 3 cleared 0.89x | within noise (in [0.67, 1.50], the interval holds 1.0); under the 0.80 point |
| T5n(b) pool share | 17.5% (18 / 103, 11.3-25.9%) = **0.82x** the median 21.3% (25 heroes) | in [0.80, 1.25] |
| T5h shipped heroes (report) | Ellaria 2.47x [2.63], Josiah 2.21x [2.07], Zarathor 1.74x [1.52], Syllamin 1.47x [1.63], Betty 1.19x [0.81], Priscilla 1.16x [1.17], Kiri 1.15x, Biz 1.14x [1.26], Pebbles 1.07x, Buga 1.07x [0.86], Gus 1.02x, Rai'el 1.01x [1.23], Deckard 1.00x [1.02], Rasma 0.92x [0.93], Sparrow 0.91x, Marbles 0.89x, Valdris 0.88x, Basanos 0.83x, Corelos 0.79x, Dorkhai 0.75x [1.06], Slate 0.74x [0.68], Benedick 0.69x [0.74], Hjalmar 0.62x [0.89], **Marwyn 0.53x [1.23]** | guard rails (Slate, Benedick, Betty, Rasma, Ellaria, Josiah, Biz): none down beyond noise. **Marwyn** 11.3% (11 / 97, 6.5-19.2%) against about 25% is down beyond noise, and not because of Dave: 0 / 11 with him, 11 / 86 (12.8%) without. A finding for the balance pass (never a lever on him, D10) |
| E Ellaria's parties | 52.6% (40 / 76, 41.6-63.5%) [53.8]; with Dave 9 / 14, without 31 / 62 | n 76 < 150; above the 52% floor |
| T6 healing others a fight | Josiah 14.9, Ellaria 10.9, Valdris 4.0 (others ratio 64%) [15.9 / 11.2 / 3.4]; next Sparrow 2.3 | in; **`lift:daveprime` to others 0.00**; Dave's 0.4 HP a fight to others comes from generic pool skills (First Aid), consumables, items and statuses, never his kit |
| T7 Davimoto use-when-ready | **63.0%** (1046 / 1660, 60.7-65.3%) | **MISS** (>= 70%) |
| T7 Stepdave use-when-ready | 70.2% (794 / 1131, 67.5-72.8%) | in (just) |
| T7 draws / trips a fight | 1.54 ± 0.09 / 1.57 ± 0.12 | draws in (>= 1.4); trips just under 1.6 (report) |
| T7 doubles a fight | **0.22 ± 0.04** | **MISS** (>= 0.6) |
| T7 readyIdle / refusedRoom a fight | 0.78 ± 0.13 / 0.01 | in (<= 1.0 / <= 0.3) |
| T7 Dave share of his damage | 52.3% ± 3.4 (cut 15.3, tripped 6.6, own 20.0 a fight) | in [28, 60] and in the 35-55 aim |
| T7 Group Chat / Huddle / Davalanche! | 0.19 resets a fight; Huddle 0.24 casts (0.53 holders, 0.15 HP saved) in all fights; Davalanche! 0.00 | report (the sim's Hype never reaches 100, as for every signature) |
| T7 / T9 `lingered`, `allyHarm` | 0 and 0 in every fight of every page (normal 1155 fights of his, forced 2321, C1 1403, C2 1849); `boopBump` 12 HP over 1155 fights | in |
| T8 Bring It In | **0.18 ± 0.04 fires, 0.70 ± 0.18 HP a fight** (0.22 calls incl. full-HP ones); Milk-worn 6% of fights: 0.21 fires, 1.12 HP | **MISS** (0.4-1.8 fires, 1.5-9 HP): bounded by the doubles miss |
| T10 other lifts | `lift:deckard` 0.46 / 1.60 [0.44 / 1.53]; `lift:rael` 1.47 / 2.87 [1.51 / 2.86]; `lift:dorkhai` 2.23 / 6.07 [2.49 / 5.80]; `lift:pebbles` 1.75 / 4.51 [1.90 / 5.02]; `lift:priscilla` 0.82 / 3.45 [0.81 / 3.63] | within noise. Proud Pet Parent offered / taken on his runs: the sim keeps no per-Blessing tally (not readable) |
| T11 | 0 errors, 0 DD.warn on all 14 pages; full suite: one flaky suite (section 9); D12 holds; no RNG draw by his kit (determinism suites). Cost: `G.fightMs` reads 0 in this build (the sim's clock), so wall time a fight stands in: Dave's forced pages 0.32 s, Betty's 0.44 s, Buga's 0.37 s (the same seeds; another agent shared the machine) | in (no slower than the references) |
| T12 C1 (`daveprime, dorkhai, priscilla, josiah`) | 27% (27 / 100, 19-36%), act 3 cleared 38%; Dave held 1.86 jobs and finished 1.49 a fight (1221 fights), Guild Seal uptime 41% of his turns; A Day's Work done 65%, Dead or Alive 42%, Pest Control 48% (all holders); `lift:priscilla` 0.81 / 3.45, `lift:dorkhai` 2.74 / 6.53; his T7 on C1: Davimoto 68.1%, doubles 0.22 | report; Priscilla's pool share 1.16x [1.17x] |
| C2 (`daveprime, ellaria, kiri, zarathor`) | 68% (68 / 100, 58-76%), act 3 cleared 78%; Huddle 0.36 casts, 0.95 holders, 0.28 HP saved a fight | report |
| T13 layout | the fit suite (760 assertions) and the campfire suites pass in the full run; the live-resize review suite flaked once (section 9) | in (suite gates) |

**What the balance pass inherits**: (1) the "both in one turn" half of the kit is under its gates: doubles 0.22 a fight (gate 0.6) and so
Bring It In 0.18 fires / 0.70 HP (gate 0.4 / 1.5); Davimoto's use-when-ready 63% (gate 70%). The rest of his kit reads in band (share 52%,
readyIdle 0.78, refusedRoom 0.01, no Dave ever lingers, no ally harm). (2) T5n: pool 0.82x in band, forced R_H 0.76 within noise but under 0.80;
lifting the doubles raises him. (3) T1 22.8% is a hair under 23% with Svammiel on the high side (86.7%). (4) Marwyn 0.53x, not Dave-driven.

### 5b. The final gate (h25 audit, Dec 6; the shipped set: HP 32, Stepdave 4 / 5 / 5, `holdPair` + `readyNow`)

Fresh seeds 320000-323599 (24 pages, `.tmp/h25/audit/`), pooled with the balance pass's it3 (same file, same rows: 1,200 normal runs).
The full table is `docs/notes/balance.md` "h25 final-gate audit".
- **Holds**: T1 24.0% (21.7-26.5); T2 33.7%; Svammiel 79.1% (within 2 of the band, CI overlaps), doors 96.9-99.2%; brutal 5.0% (10/200,
  at the floor), casual 82%; Dave's pool share 0.96x (19.6%, 37/189), forced R_H 0.85 (0.65-1.11); Ellaria's parties 53.5% (106/198);
  T6 (Josiah 14.8, Ellaria 10.5, `lift:daveprime` to others 0); Davimoto / Stepdave used on 71.1% / 75.2% of their ready turns; readyIdle
  0.69; Dave share of his damage 50.5%; `lingered` 0 and `allyHarm` 0 over 9,595 of his fights; 0 errors, 0 DD.warn; 3 stalls in 31,687
  fights, each with Dave down (a lone Hjalmar vs the goats, a lone Josiah / Zarathor vs Galbraith).
- **Misses (gates)**: doubles 0.30 a fight (gate 0.6) and Bring It In 0.24 fires / 0.95 HP a fight (gate 0.4 / 1.5). Nothing inside the
  knob list reaches them; the levers are Stepdave's reach 3 -> 4 (a design call) or bands that fit the 2 + 1 AP, cooldown 2 kit.
- **Reports**: Rasma 12.2% (23/189) against his v3.5.1 19.1%, not Dave-driven (13.2% without him); the league door 99.2% (over 98.5);
  the acts=3 drift page 22/100 (an act-1-heavy seed block); page E with Dave 72 vs 77 with Kiri in his seat.

## 6. Deferred requests (plan D14; each ships without it)

- The campfire "queue on the path" (a y = 7 row, a 7 x 8 grid, a camera re-check): needed only at hero 30.
- P3 dense cards on party select (a later complement to the scroll).
- A HUD filter that skips `dismissed` units (only if QA sees a summon card flash in the party column; else a one-frame flash is accepted).
- A headless-flight render flag for Heads Up! (the desc does not need it).
- A reaction push for the shield (rejected in the addendum).
- Sounds of their own for the calls (they use existing sounds).

## 7. Open questions for the user (plan 5.2; the build went ahead on each default)

Answered Dec 4: he/him; each summon on its own cooldown, sometimes both in one turn; no ties to other heroes; "Stepdave".
- Q-1 epithet: "the Original". Q-2 how Davimoto and Stepdave relate to him: "fellow Daves", nothing more ever said.
- **Q-3 "they disappear after making their move"**: read as a one-click call (the Dave appears, its dash or shamble is its move, it strikes
  once and vanishes, the hit is Dave Prime's). Alternative: a Dave with its own AP that the player walks and aims, kill credit moving to it.
- Q-4 his look: lime hi-vis tabard, orange scarf, yellow smiley shield, sky-blue eyes, a big grin; Davimoto red-lacquer armour, kabuto,
  katana; Stepdave purple argyle, propeller beanie, taped glasses, a femur sticking out.
- Q-5 skill names "Davimoto, Draw!" / "Stepdave, No!" (alternatives "Call Davimoto" / "Call Stepdave").
- Q-6 he is not mechanically undead (no tag, no resistances). Q-7 Davimoto's voice: clipped and grave, no accent, no Japanese words as punchlines.
- Q-8 skeleton foes react to him: on, at most one friendly exchange a fight. Q-9 the signature: Davalanche!, only the two named Daves.
- Plan: Q-X1 the 25+ layout scrolls past the proven 24 (alternatives: pages of 24, denser cards); Q-X2 the campfire past 29 (a path queue,
  deferred); Q-X3 Dave's numbers may move down before release (default yes, inside the knob list; the 24 shipped heroes never change);
  Q-X4 `Act.dismiss` so the Daves leave without "dying" (landed).

## 8. Layout

Party select, the Hall and the recruit pick keep the proven 24-layout cards and scroll vertically past 24 (20 for the pick), with one shared
fade + chip helper (`UI.scrollHint`); the fit suite proves the registered 25 and padded counts up to 31 at 1024x640, 1280x720, 1600x900 and
1920x1080. The pins that said 24 are relative now, so hero 26 needs only his id before Benedick in both orders and (optionally) a chair.
the layout now scrolls past 24 with no per-hero work; the campfire seats 29 before the deferred path queue.

## 9. Verification at the end of the integrator's run

- ONE full `bash tools/test.sh` (Dec 5, after every integrator edit and the passives.js skip): 1618 suites, 206280 assertions ok, 2 failures
  in 1 suite, 0 swallowed "Error in" lines. The one failing suite is `ui: h25 review — the scrolling roster, Hall and pick: … live resize
  (real page)` (`tests/ui_tests.js`, review:shared): "resized to 1280×720, the Hall re-measures its six rows" at 25 and at 31 heroes. Re-run
  alone it passes (99 / 99). The same suite failed in review:shared's first full run on a different assertion (the chip click) and passed
  in their second, so it is a timing flake of the live-resize page under the full run's load (a 4 s `frameUntil` budget), not a defect
  of the layout. Not edited here (not the integrator's file; a request below).
- Every integration suite passes: the 8 "integration: h25 - ..." suites, the 25-hero pronoun sweep, determinism (5 parties + the classic
  skeleton fight), the forget-rule twin, the construct loop; `hero_daveprime` 22 suites; `boss_svammiel` `===` with 25.
- The 24 shipped heroes' files are unchanged (D12): `git status` lists only `daveprime.js`, `hero_daveprime.js` and `hero-daveprime.md` as hero files.
  (Later, Dec 5-6: the user's Rai'el rename touched `rael.js`, `hero_rael.js`, `hero-rael.md`, `hero_deckard.js` and
  `hero-deckard.md`, text only: the gate checked the diff, section 11.)
- README: no act-4 word; the v3 to v3.5.1 lines unchanged word for word (`tests/docs_tests.js` passes).

## 10. Requests (open, with their owners)

- **Lead (the user's words, Dec 5): "We also need to correct Ra'el name to Rai'el".** Not done in h25: the name lives in the shipped
  `js/data/heroes/rael.js` (D12 freezes it), its suite, the voice files, DESIGN, the codex, other heroes' suites (the RESERVED lists, the
  apostrophe rules, the swap-opener checks) and the README's v3.5 line (pinned word for word by `tests/docs_tests.js`). It needs one owner
  doing every file at once (the id `rael` can stay). LAYOUT already says "Rai'el" in its own comments and test labels; the README party
  line and the integration suites keep "Ra'el" until the hero's `name` changes, so the game and the docs never disagree.
  **Done by h25:rename (Dec 5-6)**: the name is "Rai'el" everywhere a player or a doc reader sees it (id `rael` kept); the gate
  checked the diff (text only, section 11). Use "Rai'el" in the v3.6 notes and commit message.
- **`tests/ui_tests.js` owner (review:shared / qa-fix:render-ui)**: the live-resize page of `ui: h25 review — the scrolling roster …` flakes
  under the full run's load (section 9). A longer `frameUntil` budget for the resize waits (4000 -> 10000 ms) or a re-measure nudge would
  make it stable. **Done by the gate (Dec 6)**: the resize wait is 10000 ms (section 11).
- **ARCHITECTURE section 10.1 / the UI API (LAYOUT's request, `ui-v2.md` h25)**: the debug params `padHeroes=<n>`, `psScroll=1`,
  `hallScroll=1` and the lines for `UI.scrollHint(box, text)` and `UI.debugPadHeroes` (debug only). Outside the integrator's grant
  (section 1's h25 table and the count sentence only): for qa-fix:core or the lead. **Done by qa-fix:core (SCR-5)**, with a docs
  suite that lists every URL param the game reads.
- **`tests/content/passives.js` owner**: the integrator's skip for `daveprime` in the Proud Pet Parent check (section 2) is in place; keep it
  or replace it with an `Act.summon` spy that counts arrivals.
- **h25:balance**: T7 and T8 miss (section 5): Davimoto use-when-ready, doubles and Bring It In. The hero note lists the levers tried
  and the candidates (an AutoPlay sync term, then Group Chat's cooldown, then Stepdave's range with the lead's OK).
- **Review notes for the lead** (review:daveprime): Huddled halves a tracked single-target boss wind-up from 2+ tiles (Galbraith's Power
  Word: Ouch, Disintegrate), as the desc and addendum section 7 say, while the lead's brief said "never wind-ups": a lead call. An ally who
  acts after him in the round loses Huddled at its own turn start, before later foes act (the desc's "until the start of their next turn";
  reported, not changed). **Fixed by qa-fix:content (DP-QA-1)**: Huddled now lasts until the start of his next turn or his down, for
  every holder.

## 11. Release gate (h25:gate, Dec 6)

Start check: HEAD 321457a; the working tree is the h25 build (Dave Prime, the layout, the voice lines, `Act.dismiss`) plus the user's
Rai'el rename. Scratch: `.tmp/h25/gate/`.
- **Fixes (smallest safe change, each with a test)**: (1) README's party bullet was one long sentence that named Davimoto and
  Stepdave beside "his raven", "his mechanical monkey", "her master's errands" (plan D8). Dave Prime stays in the list before
  Benedick, and his Daves get their own sentence. New suite `docs: h25 gate — no README or DESIGN sentence that names Davimoto or
  Stepdave carries he / him / his / she / her (plan D8)`; it fails on the old README. (2) `ui: h25 review — the scrolling roster …`:
  the live-resize wait is 10000 ms, not 4000 (section 10's request: it flaked under a loaded full run).
- **Full `bash tools/test.sh` twice** on the final tree: both PASS, 1628 suites, 206618 assertions, 0 failures, the same suite
  results, the same 27 "Error in" lines (all deliberate test fixtures: "boom", "intentional test error", "exploded"; none from an h25
  file).
- **Replay** of the audit's first normal page (`debug=1&healers=ellaria,josiah,valdris&raw=1&verbose=1&seeds=100&from=320000&diff=normal`):
  not byte-identical. Only runs with Dave Prime changed (5 of 100). The cause is QA fix DP-QA-1, the longer Huddled window. Runs
  without him are identical line for line. Moved: wins 33 -> 34, Svammiel 33/42 -> 34/42, act 3 cleared 43 -> 43, HP saved by
  Huddled 0.16 -> 0.40 a fight, doubles 0.29 -> 0.32, Bring It In 0.20 -> 0.24 fires. All within noise, so the audit's verdicts
  (section 5b) stand.
- **Fresh smoke** 325000-325199 (normal): 25 / 100 and 21 / 100 wins (act 3 cleared 30 and 31), Svammiel 25/28 and 21/26, 0 errors,
  0 DD.warn, 0 stalls, `lingered` 0 and `allyHarm` 0 in every fight. Doubles 0.34 and 0.39 a fight, Bring It In 0.34 / 1.1 and 0.39 /
  1.4 fires / HP a fight, use-when-ready 73 / 80% and 73 / 73%, Dave share 52% and 48%.
- **Shots** (`.tmp/h25/gate/shots/`, every PNG read): party select at 1280, 1024 and 1920 (25 cards, Dave Prime ends row 4, Benedick
  alone on row 5, the "1 more hero below" chip at the top and gone at the bottom, Rai'el spelled right); the Hall scrolled under a fixed
  DM line; the recruit pick (21 recruits keyed 1-0, A-K; scrolls, the chip goes at the bottom); the campfire (Dave on the front-left
  grass, nobody in the fire); the gallery (Heroes 25; Davimoto and Stepdave in the summons tab); combat at rot 0 / 90 / 200; the skeleton
  exchange at three yaws; Davimoto appearing / cutting / bowing out at rot 0 (and striking at 90 / 200); Stepdave appearing / BONK /
  collapsing; the double turn (the hug log line and the 4 HP); the Huddle rings and chips (the probe's 8 ranged on a Huddled ally lands
  as 3); the Davalanche! banner.
- **Diff checks** (`git diff 321457a`): no Ellaria file changed. The shipped heroes' files changed only by the Rai'el rename
  (`rael.js`, `hero_rael.js`, `hero-rael.md`, `hero_deckard.js`, `hero-deckard.md`), text only: every changed line is the name
  spelling, plus `charCodeAt(2)` -> `charCodeAt(3)` for the moved apostrophe. Dave Prime's files are new. No `Act.kill` call in
  `daveprime.js` (comments only). No defId check of another hero. No line of his names another hero (one code comment cites
  "Deckard's rule"). No capital "Prime" outside his name except two lines addressed to him. His heal (`lift:daveprime`), his suite's
  D9 / D17 guards, his notes and DESIGN section 6 subsection are in place.
- **Still open (requests, not blockers)**: `tests/content/integration.js:1082` says "spawn / strike / leave barks" (the keys are now
  `arrive / strike / leave`; wording only); ARCHITECTURE section 7.2 (`overlay.moves[].glyph`) and section 8.3 (the "✨ Davimoto appears
  behind X, then is gone" hint) from qa-fix:render-ui; the one-beat Dave's 1-HP bar (render-ui); the eye hue `#58a8ff` to confirm.

## 12. The user's call after release (Dec 6)
- The user accepted Dave Prime as shipped ("Accept for Dave Prime"). The T7 doubles miss (0.30 a fight against 0.6) and
  the T8 Bring It In miss (0.24 fires / 0.95 HP against 0.4 / 1.5) are accepted. Stepdave, No! keeps reach 3; no re-band.
- Rasma is he/him (the user, Dec 6). His 12.2% pooled reading (against his 19.1% at v3.5.1, not Dave-driven) goes to
  the queued balance pass.
