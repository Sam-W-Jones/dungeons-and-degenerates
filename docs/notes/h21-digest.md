# h21 digest — heroes 21-22: Priscilla and Master Dorkhai, and the one quest piece `DD.Quests` (v3.4)

`h21:integrate`, Nov 24 2026, on HEAD aaa9a6c (v3.3) plus the h21 build. What was built and where, the two kits, the
quest piece's API on one screen, the heals, the integration, the first numbers (iteration "int"), the deferred requests
(plan D14) and the open questions (plan §5.2). Plan `.tmp/h21/plan.md`; the user's words `.tmp/h21/request.md` (they
win over everything); the normative specs `.tmp/h21/addendum-quests.md` (the shared piece and every interplay rule) and
`.tmp/h21/addendum-{priscilla,dorkhai}.md`. The v2 digest and the docs suite's kit generator stay v2's record (h19's
decision); the two kit tables live here.

## 1. The user's request
"Also add Priscilla, a female goblin wizard. Her whole shtick is that every encounter she has a "sidequest" - she is an
apprentice wizard who has been tasked by her master to collect certain things - be it corpses of enemies, etc etc. She
should basically get a buff on completing the quest" and, a few minutes later, "And also add Master Dorkhai, a grizzled,
grey-haired guildmaster. His gameplay should focus around giving quests to other party members that provide them buffs,
though he can handle himself in close combat if needed. He should have lines with Hjalmar indicating that the two are
familiar" (Nov 19). The user's answers (Nov 19): Master Dorkhai is NOT her master ("No, someone else": her master stays
an unnamed, absent wizard with no pronoun, always a lower-case "master"); Dorkhai and Hjalmar: "Leave it vague"; Dorkhai
is "Human". Pronouns: Priscilla she/her, Master Dorkhai he/him.

**Two verbs, one piece.** Her SIDEQUEST is hers (one a fight, from her absent master; she COLLECTS; the Gold Star is
hers). His JOBS are GIVEN to allies (or posted on a foe / a client for anyone to claim; the ally that finishes one earns
a Guild Seal). Both run on `DD.Quests` (`js/engine/quests.js`): one record list, one dispatcher, one HUD tracker, one
set of board marks, one AutoPlay valuation for any holder, one sim report. She can hold her sidequest and one of his
jobs at once; one deed can count for both and the two rewards stack.

## 2. What was built and where

| owner | files | what |
|---|---|---|
| `h21:contract` (+ review) | `docs/ARCHITECTURE.md` (§1 h21 table, §3.1, §3.3 the `quest` flag, §3.14, §5.7, §5.12, §8.3, §10.3), `docs/DESIGN.md` (counts, pronouns, §4.7, the two briefs, §6.1, reserved names, Sustain, §11), `js/core/namespace.js` (the quest-kind registry + the `DD.Quests` stand-in), `js/manifest.js`, `tests/manifest.js`, `tests/core_tests.js`, the stubs, the D6 widenings, `tests/sim/sim.js` (`WORN` + header), `docs/notes/h21-contract.md` | the tree made ready for two heroes and a new engine piece |
| `h21:quests` then `h21:quests-grants` (+ `review:quests`) | `js/engine/quests.js`, `tests/quests_tests.js`, `docs/notes/quests.md`; grants: `js/engine/autoplay.js` (A1-A3 lines), `tests/autoplay_tests.js`, `js/ui/combat_hud.js` (the tracker panel H1, the chip rule H2, row focus H4), `tests/hud_tests.js`, `tests/sim/sim.js` ("== quests" S1), the harness `.tmp/h21/harness/quests/` | `DD.Quests` (§4 below), the AutoPlay terms, the quest tracker, the sim report |
| `h21:voice` | `js/data/svammiel_lines.js`, `js/data/bosses/{svammiel,goats,gardener,league,galbraith,coven}.js` (the two heroes' entries), `js/data/events.js` (`ev_pri_urgent_bird`, `ev_dor_help_wanted`), the suite lists, `docs/notes/narrative.md` "h21" | Svammiel's roasts / comebacks / twist reactions and named barks, the goats' couplets and Priscilla's banter, the optional villain named lines, two hero events (acts 1-3), the `svam_counter_svam_retcon` reword (plan D7) |
| `h21:seats` | `js/ui/ui.js` (`HERO_ORDER`), `css/style.css` (`.ps-roster.many.sixes`), `js/ui/screens/{party_select,hall}.js`, `js/render/renderer.js` (`TITLE_SLOTS`, fallback order), `tests/{ui,render}_tests.js`, `docs/notes/{ui-v2,render-world}.md` "h21" | the order (`…, gus, priscilla, dorkhai, benedick`), the 22-card fit (party select 6 × 4 at every width, Hall 4 × 6), the campfire seats ([3, 0] and [0, 2]) |
| `h21:hero-priscilla` (+ `review:priscilla`) | `js/data/heroes/priscilla.js`, `tests/content/hero_priscilla.js` (21 suites + review + zz), `docs/notes/hero-priscilla.md` | Priscilla the Fetching |
| `h21:hero-dorkhai` (+ `review:dorkhai`) | `js/data/heroes/dorkhai.js`, `tests/content/hero_dorkhai.js` (27 suites + zz), `docs/notes/hero-dorkhai.md` | Master Dorkhai the Grizzled |
| `review:shared` | the voice and seats files | one line rewritten (her Svammiel comeback: graph-paper wings, not feathers), a 208-assert regression suite over every shared line about the two |
| `h21:integrate` (this) | `tests/content/{integration,shared}.js`, `tests/content/boss_svammiel.js` and `tests/content/kit.js` (verified), `tests/sim/sim.js` (one comment; `WORN` verified), `README.md`, `docs/DESIGN.md` (reserved names, Dorkhai's brief, §6.1), `docs/ARCHITECTURE.md` (the h21 quest sections), this file | §5 below |

None of the 20 shipped heroes' files changed (plan D12): `git diff aaa9a6c -- js/data/heroes/ tests/content/hero_*.js
docs/notes/hero-*.md` lists no tracked file; the two new heroes' files are new (untracked). Ellaria's three files are
untouched. Hjalmar's side of every exchange lives in `dorkhai.js` (`DD.Dorkhai.HJ`); the goblin-foe lines in `priscilla.js`.

## 3. The two kits (from the hero notes; level-by-level texts as `DD.skillDesc(def, level, null)` prints them)

### Priscilla the Fetching — Goblin Wizard (Apprentice) (she/her; `docs/notes/hero-priscilla.md`)
24 HP (+4 a level; 36 at level 4), AP 3, move 4, armor 0, init +2, complexity 2, `#4f5bd5`, `flags: {}`. Passive
*Sidequest!*: every fight a paper bird brings ONE errand from her absent master (one `state.rng` draw at combat start;
Floor Samples' chalk Xs take three more in that kind's `onStart`; an errand the fight cannot deliver is never drawn; with
nothing eligible she gets a blank note and no draw). Wanted specimens land where qualifying foes die, objects break or her
master marked the floor; she bags them on or next to her (every tile she enters, her turn start, a landing in reach), by
defeating the foe herself, or with Mage Hand-Me-Down; a goblin foe leaves its lunchbox, never a body part. Done: the
**Gold Star** (`pri_gold_star`, `quest: 'reward'`: +1 AP now, or banked off her turn, then +1 AP at each later turn
start, rest of the fight; dispellable, lost on a down) and the **biscuit** (her one heal). Missed: a red-ink "See me.".

| Skill | AP / cd | I | II | III |
|---|---|---|---|---|
| Magic Missile (Singular) (basic, spell) | 1 / 0 | 5 to a foe within 4 | — | — |
| Mage Hand-Me-Down (starter, spell) | 1 / 0 | tile within 4, no sight: fetch every wanted specimen on or next to it, flick a foe there for 3 | within 5, 3 | within 6, 4 |
| Ray of Frost (Mild Chill) (starter, spell, frost) | 2 / 1 | 7 frost within 5, Slowed 1 turn; a Wet foe freezes | 9, Slowed 1 | 10, Slowed 2 |
| Magic Missile (Plural) (spell, self) | 2 / 2 | 3 missiles × 3 at the nearest awake foes within 5, no sight | 3 × 4 | 4 × 4 |
| Polymorph (Newt-ish) (spell) | 2 / 3 | a non-boss foe within 4 is a Sheep for its next turn | within 5 | within 5, cd 2 |
| Grease (Kitchen Grade) (spell) | 1 / 2 | Oil Slick 5 turns on a tile within 4 + neighbours; foes in it Slowed 1 | within 5 | within 5, Slowed 2 |
| Snowball Swarm (Practice Size) (spell, frost) | 2 / 2 | 4 frost on or next to a tile within 5 | 5 | 6 |
| Misty Step (Damp) (move) | 1 / 2 | teleport 3, no sight; a Puddle where she stood | 4 | 4; the tile and its neighbours become Puddles, foes there Wet |
| Show and Tell (attack, psychic) | 2 / 2 | 5 + 2 per specimen bagged this fight, within 4 | 6 + 3 | 8 + 3 |
| Label Maker (utility) | 1 / 2 | Vulnerable 1 turn + Labelled for the fight (counts as any kind for her errand) | Vulnerable 2 | Vulnerable 2, cd 1 |
| Into the Jar! (signature, 100 Hype, 2 AP) | — | 15 on or next to a tile within 5, no sight; then each non-boss foe there at 10 HP or less is jarred (a goblin is sent home) | — | — |

Her 14 errands (+ the blank note `pri_q_blank`): Corpses of Enemies, Tails (The Long Kind), A Pair of Femurs, Ooze
Scooped, Something Leafy, One (1) Spare Eyeball, Brimstone Fresh, Spare Parts, Goblin Lunchboxes, Flash-Frozen,
Splinters of Something, Floor Samples, A Souvenir From the Big One, One Acorn (Squirrel-Sourced) (needs Phat Gus with
*Fine, Have One*). Items: Wand of Extra Credit (completion resets her cooldowns), Graded on a Curve (every need −1, min
1), Robe With a Biscuit Pocket (+5 HP, the biscuit +3).

### Master Dorkhai the Grizzled — Human Guildmaster (he/him; `docs/notes/hero-dorkhai.md`)
30 HP (+4 a level; 42 at level 4), AP 3, move 3, armor 1, init +1, complexity 2, `#a3423a`, `flags: {}`. Passive *The
Guild Pays*: he GIVES jobs (his skill bar is the job board); an ally that finishes one before his next turn earns a
**Guild Seal** (`dor_seal`, `quest: 'reward'`: +1 damage a hit per seal on its own skill hits and attacks of
opportunity, rest of the fight; cap 3 — Copper, Silver, Gold — or 4 with The Grandfather Clause; never on a summon; lost
on a down; dispellable). Every job comes down at the start of his next turn; a use whose jobs all come down unfinished
gets its skill back at once (the refund). Jobs go to ally heroes only; a summon's work pays its owner; his own kill voids
his bounty (staff can't claim). *Admin Fee*: once a round, an ally finishing one of his jobs heals HIM 3.

| skill | kind / AP / cd | I | II | III |
|---|---|---|---|---|
| Old School (basic) | attack, 1 / 0 | 5 to an adjacent foe (his attacks of opportunity) | | |
| Dead or Alive (starter) | utility, 1 / 1 | WANTED foe within 5 (not a minion / boss), no sight | within 6 | within 6, Marked 3 |
| A Day's Work (starter) | buff, 1 / 1·1·0 | an ally within 4: damage to foes + healing of others ≥ 10 | within 5, 8 | cd 0 |
| Escort Mission | buff, 1 / 2·1·1 | an ally within 4 or himself: the first other ally ending its turn beside it with a foe within 2 | within 5, cd 1 | + 5 Block for the guard |
| Pest Control | buff, 1 / 2·1·1 | an ally within 4: Stun, Root, Slow, Taunt, Charm or Confuse a foe (sleep, frozen, Slipped, sheep count) | within 5, cd 1 | within 6 |
| Sweeten the Deal | utility, 0 / 3·3·2 | one open job of his on a unit within 6 pays 1 more seal | within 7 | cd 2 |
| Morning Briefing | utility, 2 / 3·3·2 | a day's work (10) for every ally within 2 not on his jobs | within 3 | need 8, cd 2 |
| Old Habits | attack, 2 / 1 | 7, 10 if he hasn't moved | 9 / 12 | 11 / 15 |
| You're Fired! | attack, 1 / 2 | 4 + knockback 2 | 5 | 6, drops a (cancellable) wind-up |
| Seen It All Before | buff, 1 / 2·1·1 | the first hit a foe lands before his next turn deals half (status *Unimpressed*) | cd 1 | the first two hits |
| PAYDAY! (signature) | buff, 1 AP, 100 Hype | every active ally hero earns a seal (anywhere), and so does he | | |

His four job kinds: `dor_q_bounty` (public, on a foe), `dor_q_work` and `dor_q_pest` (personal, on an ally),
`dor_q_escort` (public, on a client). Items: The Grandfather Clause (+10% damage, cap 4: Employee of the Month),
Moth-Eaten Guild Coat (+5 HP, the fee 5), The Good Pen (his first job post each fight costs 0 AP). The Hjalmar exchanges
(`DD.Dorkhai.HJ`, moments A-F: hello, a job, the client, paid, expired, his down, the staff rule) play on the cosmetic
`DD.rng`, only with both active, never in a dry run, each at most once a fight; the hello is skipped beside Biz (one
Hjalmar gag a fight start). Every line passes the vagueness lint (no digit, no year / debt / war / "back when" / named
place or job).

## 4. The quest piece `DD.Quests` on one screen (`js/engine/quests.js`; ARCHITECTURE §3.14, §5.7, §5.12, §8.3, §10.3)
- **State**: `state.data.quests = { seq, list, ended, since, round, uptime, tally }`, plain data (a dry-run copy deep-copies
  it). A record: `{ uid ('q' + ++seq), kind, source: 'sidequest' | 'job', giverId, holder, subject, name, icon, need,
  have, pay, status: open | done | failed | expired | void | withdrawn | over, stuck, claimant, round0, doneRound,
  closedRound, how, data }`.
- **Records**: `start(s, spec)`, `announce(q)` (the holder's `quest_given` bark, 60%, a given job only), `progress(q, n,
  how, by)`, `complete(q, by, how)` (status and claimant FIRST, then the kind's `onDone`; the claimant's owner for a
  summon), `close(q, status, how)`, `closeAll(s, filter, status, how)`.
- **Lookups**: `list(s, filter | fn)`, `holding(s, unitId, source)`, `pinnedOn(s, unitId)`, `byUid`, `anyOpen`, `unit(s,
  id)`, `ownerOf(u, s)`.
- **Dispatch**: the silent permanent rule `qst_board` (`tracker: true`) sends the 10 `HOOKS` to each open record once,
  in start order, over a snapshot, through `DD.safe`; one fight-end pass in real fights (`onFightEnd`, then every open
  record `over`).
- **Tracker and marks**: `rows(s)` (sections by group in first-start order), `rowOf(q, s)`, `marksOf(u, s)`,
  `drawMarks(g, t, o)` (the `qst_marks` overlay: shapes only). The HUD panel `div.hud-quests` under the combat log
  (`DD.HUD.quests()`, `DD.HUD.questTip(uid)`); the rule's chip is the fallback.
- **AutoPlay**: `roundsLeft(s)` (the clock: `ROUNDS` 5.5 / 7 / 9.5, clamped to [1, 9.5]), `diff(real, sim)`, `gainOf(real,
  sim, actor)` (A2 in `simGain`), `endValue(u, x, y)` (A3 in `restAt`, any actor); A1: `statusGain` prices a `quest`
  status 0. Both terms only while the fight has an open record.
- **Sim**: `report(s)` (pure, JSON-safe: records with def ids, uptime of reward statuses per hero, tallies), `tally(s,
  key, n)`; "== quests", "== quests per hero" (with fight-kind sub-rows), "== quests extras"; raw `R qst.*`.
- **Kinds** (`DD.registerQuestKind`, ARCH §3.14): `{ id, owner, source, public, name, icon, keep, group, row, tip, hooks,
  onStart, onDone, onClose, onFightEnd, stuck, potential, worth, closeCost, endValue, marks, paintMark, report }`;
  hooks get `(q, s, …)` with `this` = the kind. 15 of hers (`pri_q_*`, kept), 4 of his (`dor_q_*`, not kept).
- No RNG anywhere in the piece, no module-level per-fight state, no hero named; events `quest:start / progress / done /
  closed` (real only).

## 5. Integration (`h21:integrate`)
- **Start check**: `git log -1` = aaa9a6c (v3.3); no h19 work in flight. `request.md` read at the start and again at the
  end (7,589 bytes, no new answers).
- **Lists**: `ALL` += `'priscilla', 'dorkhai'` (last; both registered); `SHE.priscilla` verified; `PENDING_HEROES = []`;
  the roster log reads "22 heroes in the registry (22 with the full h21 content)". `shared.js`: `REAL` += the two (the
  whole-pool AutoPlay, previews with item hooks, the Whetstone on their basics, the Encore Kazoo on their signatures run
  on their kits); `HERO_PREFIX` + `pri|dor` (no `qst`: the piece registers no def). `boss_svammiel.js` `ROSTER22`: the
  `===` branch holds with 22 registered (22 named lines). `kit.js` `OPT_OUT`: unchanged (neither kit has
  `target.objects: false`). `sim.js` `WORN['lift:priscilla'] = 'pri_biscuit_robe'`, `WORN['lift:dorkhai'] =
  'dor_guild_coat'`: verified, both items registered.
- **Pronoun sweep** with 22 heroes: passes. It now also reads `DD.Dorkhai.HJ` (both sides of every exchange) and her
  master's pools (`REPLIES`, `EARLY`, `FAILS`, `PS`, `BLANK_NOTE`, `GOBLIN_LINES`, `GRIMBLE_LINE`, `BOSS_NOTES`): a
  sentence naming exactly one hero keeps that hero's pronouns. Master Dorkhai's own texts sweep as his (an ally is "the
  ally" / "it"); Biz's constructs stay "it".
- **Determinism, third party** (Priscilla, Master Dorkhai, Hjalmar, Betty): the goats' door played twice, then a classic
  act-1 goblin fight (`a1_goblin_ambush`, the goblin-foe gag's home) played twice, the second time with every cosmetic
  pool grown (the party's barks, every summon's, `DD.Priscilla.GOBLIN_LINES` / `REPLIES` / `FAILS` / `PS`, both sides of
  every `DD.Dorkhai.HJ` exchange, and for the door every act-4 pool): bit-identical result, round, combat RNG, Hype,
  units, her drawn errand and every quest record, and the same log line for line once the cosmetic lines are left out
  (the narrator's, the cameos', any line holding a pool line, the object-break quip).
- **Forget-rule twin**: logs (never pins) Mage Hand-Me-Down's string warning (kept in any socket) and Master Dorkhai's five
  job skills (each speaks as his only job skill; with two socketed both are silent).
- **The cross-hero suite** (addendum-quests §15.4; `integration: h21 — …`, six suites, each its own sandbox, skipping
  what isn't loaded): her sidequest and A Day's Work at once (two rows in two sections, hers first); the beat order (his
  `priscilla_job`, then her `quest_given`); one kill = her on-the-spot bag + his bounty paid to her + one Admin Fee (two
  jobs paid, one fee); the final kill completes both and the fight-end pass closes the escort nobody finished `over`; her
  Gold Star and a seal on one turn (4 AP, the hit +1) with `report(cs)` of that fight (records, both rewards' uptime, the
  `dorkhai.sealDmg` tally); his Pest Control paid by her Polymorph; her down withdraws his job and keeps her sidequest;
  Betty and a WANTED corpse target (his leftovers heal, the drop is Nibbled, the bounty pays Betty); a corgi's kill of a
  WANTED foe pays Ellaria and drops her specimen; the Hjalmar hello plays only with both (not without Hjalmar; skipped
  beside Biz).
- **Docs**: README ("pick 4 of 22", the two in the party line with the plan's words, a `**Version 3.4:**` line; the v3
  and v3.3 lines word for word; no act-4 word); DESIGN (reserved names + *Unimpressed*, his brief names the status, §6.1's
  Priscilla bullet ends on "her sidequest vs his jobs"; the briefs, §4.7 and Sustain otherwise match the notes' "DESIGN
  … (h21)" blocks: both say "no change"); ARCHITECTURE §3.14 (the `tip()` line convention, extra kind fields), §5.7 (the
  open-record gate, the public `restAt`), §5.12 (the calls as built, checked against `js/engine/quests.js` call by call,
  and every logged difference), §8.3 (the panel), §10.3 (the sections and raw keys).
- **Full suite**: `bash tools/test.sh` PASS — 1508 suites, 188,818 assertions, 0 failures, 0 swallowed "Error in".

## 6. Numbers: iteration "int" (plan §3.1-§3.3; the first reading with all twenty-two, nothing tuned)
Stock `tools/sim.sh`, one 100-seed page at a time, `debug=1&healers=ellaria,josiah,valdris&raw=1` (normal pages also
`verbose=1`); every page's overrides line reads `none`; every page 0 errors and 0 `DD.warn`. Normal: seeds 92000-92599
(6 pages, 600 runs, 7,264 fights). Forced: seeds 92600-92699, seven seats (Priscilla, Master Dorkhai, the references
Betty and Mayor Buga, and Rasma, Biz, Phat Gus) × T_A (Josiah, Kiri, Marwyn) and T_B (Corelos, Slate, Hjalmar), 14 pages,
1,400 runs, 16,484 fights. Coverage page C: `party=priscilla,dorkhai,gus,betty`, 92600-92699, 979 fights. Raw pages,
scripts and pooled tables in `.tmp/h21/bal/int/` (`compose_int.sh` rebuilds them with no Chrome: `.tmp/heal/baseline/`
`merge.awk` / `split.awk`, `.tmp/heal/after/rounds.awk` / `t8.awk`, the h19 `fp.awk` / `nobiz.awk`, `lifts.awk` with the
two new `WORN` entries, and two new scripts: `qst.awk` pools the `R qst.*` tallies into T7-T10, `pair.awk` a hero's rate
with / without another). Wilson 95% intervals for rates, batch-means 95% half-widths over the pages for per-fight means, a
delta-method 95% interval on the log ratio for R_H. v3.3 = plan §3.0 (the h19 fix pass's final reading).

| # | target | iteration "int" (n, 95% CI) | v3.3 | verdict |
|---|---|---|---|---|
| T1 | campaign [23, 28], CI overlapping 22-28 | **23.2%** (139/599, 20.0–26.8); without Master Dorkhai 26.1% (131/502), with him 8.2% (8/97) | 25.8% | PASS (point at the floor) |
| T2 | act 3 cleared [28, 35] | 31.0% (186/600, 27.4–34.8) | 34.7% | PASS |
| T3 | Svammiel [80, 85]; every door ≥ 91 (≤ 98.5 report); rounds ≤ 14.5 | 83.8% (140/167, 77.5–88.6); doors 97.8% (862/881): coven 96.1, galbraith **98.9**, gardener 98.3, goats 98.3, league 97.7; 12.94 rounds | 82.9%; 97.8%; 13.0 | PASS (report: galbraith over 98.5) |
| T3s | ≤ 1 stall per 1,000 fights; each replayed (`dump=1`) | 3 in 24,727 fights (0.12 / 1,000): 92263 (normal: Ellaria, Betty, Slate, Kiri; the Gardener's door), 92630 (Betty T_B; act-3 Death Knight elite), 92665 (Biz T_A; the Gardener's door). Replays in `.tmp/h21/bal/int/stalls/`: long grinds with real damage both ways (the Gardener's Photosynthesis heals, the Death Knight's backup dancers), no loop; no new hero in any of the three | 0 / 7,672 | PASS |
| T4 | brutal [5, 13]; casual report | not measured (normal only at "int"; the audit's gate seeds) | 6.0% / 73% | — |
| T5n(a) | forced R_H in [0.80, 1.25] or within noise | Priscilla **1.32** (0.95–1.82) · Master Dorkhai **0.60** (0.39–0.94) | — | Priscilla within noise · **Dorkhai MISS** |
| T5n(b) | pool share in [0.80, 1.25]× the median (21.1%) or within noise | Priscilla 1.20× (25.2%, 27/107, 18.0–34.2) · Master Dorkhai **0.39×** (8.2%, 8/97, 4.2–15.4) | — | Priscilla in band · **Dorkhai MISS** |
| T5h | Rasma, Biz, Phat Gus in their v3.3 bands (T5n rule) | Rasma forced **0.63** (0.41–0.98), pool **0.63×** (13.3%, 15/113; with Dorkhai 0/15, without 15.3%) · Biz forced 1.68 (1.25–2.25), pool 1.49× · Phat Gus forced 1.29 (0.93–1.78), pool 1.20× | Rasma 0.81 (0.65–1.01) / 0.96× · Biz 1.50 (1.26–1.79) / 1.45× · Gus 1.25 / 0.81× | Gus PASS · Biz not above v3.3 beyond noise (PASS by his T5h rule) · **Rasma: stop-and-report** (point under 0.67 on both readings; his interval overlaps v3.3's; his forced pages hold no new kit) |
| T5o | the 17 v3.2 heroes (report); rails ±5 points: Betty, Phat Gus, Sparrow (Priscilla), Buga, Valdris, Syllamin (Dorkhai) | Ellaria 2.28×, Josiah 2.06, Zarathor 1.95, Syllamin 1.52, the rest 0.57-1.30 (Betty 0.57, Rasma 0.63, Hjalmar 0.66, Sparrow 0.68 lowest). Rails (v3.3 rate from §3.0's share × 21.8% where known): Betty 11.9% (15/126) vs ≈ 25.3% (**−13**; with Priscilla 2/17, without 13/109: not her) · Buga 24.1% vs ≈ 24.0% · Gus 25.2% vs ≈ 17.7% (+7.5) · Sparrow 14.3%, Valdris 18.3%, Syllamin 31.9% (no v3.3 rate on file). With Master Dorkhai in the four: Buga 1/16, Valdris 0/13, Syllamin 3/16, Biz 2/11, Rasma 0/15, Betty 0/12 | v3.3 shares | report (n 100-130 a hero swings ±0.4×; his parties pull every partner down) |
| E | Ellaria's parties ≥ 52% (n ≥ 150) | 48.0% (47/98, 38.3–57.7; n < 150) · without Master Dorkhai 51.7% (45/87) | 50.2% (118/235) | report (n short; under the line as at v3.3) |
| T6 | Josiah, Ellaria ≥ 2× every non-healer at healing others; Valdris not below v3.3; the two heal no other unit | Josiah 16.5 ± 1.9, Ellaria 11.0 ± 0.9 vs Sparrow / Pebbles 2.2 (≥ 5×); Valdris 3.4 (1.55× the best non-healer); `lift:priscilla` and `lift:dorkhai` to others **0.00** (each file has one heal call, on the hero); their 0.1-0.6 HP a fight to others comes from shared channels only (generic skills, gear, consumables, Blessing statuses), like Hjalmar's 0.4 | 15.6 / 10.7 | PASS |
| T7 | her errands done [60, 85] normal, [50, 85] elite and boss / door; per kind ≥ 30% (≥ 20 draws) and ≤ 95% (report); all 14 drawn ≥ 3 and done ≥ 1; blank ≤ 5%; mean done round ≤ 3.5 normal, ≤ 5.5 boss; lap ≤ 25%; lost ≤ 0.3, re-placed ≤ 0.2 | normal **75.1%** (600/799, 72.0–78.0) · elite 80.2% (101/126) · boss + door 83.1% (343/413). Per kind (all 21 pages, 4,876 of her fights): Flash-Frozen 40.5% (206/509) and Splinters 46.9% (359/766) lowest (≥ 30%); freebies: Ooze 98.9% (92/93), Lunchboxes 95.4% (207/217) (report). Coverage: all 14 drawn ≥ 3 and done ≥ 1 (the Acorn 12/12 on page C; Eyeball 24/33, Parts 39/44). Blank notes 0. Mean done round 3.23 normal, 3.64 boss / door. Lap completions 0.6% of completions; lost 0.021, re-placed 0.002 a fight | — | PASS (report: Ooze, Lunchboxes over 95%) |
| T8 | posts ≥ 2.5 normal (report > 5), ≥ 4 elite / boss / door; paid [55, 75] overall, A Day's Work and Pest ≥ 65, bounty ≥ 50, escort ≥ 45; seals 2-4 normal, 4-8 boss; every other hero holds ≥ 20 and finishes ≥ 30%; his damage ≥ 40% of the median; taken between Valdris and Basanos | posts 4.68 normal · 5.80 elite · 5.52 boss · 8.51 door. Paid **47.7%** (2,210/4,632, 46.3–49.2): A Day's Work **51.2%** · Pest Control **32.0%** · bounty **46.3%** · escort **35.6%** (all mostly "expired"; forced Dorkhai pages 46.4% overall). Seals paid by jobs 2.30 normal · **2.39** boss · 3.05 boss + door. Per holder (all pages): all 21 others hold ≥ 24 (Benedick 24, Valdris 25 lowest) and claim ≥ 45% of what they hold. His damage 23.2 a fight = 52% of the median 45.0; taken 18.6 (Valdris 17.5, Basanos 25.2). "Each kind paid to ≥ 8 heroes" and summons' claims: not tallied by the sim (the suites cover summons) | — | posts PASS · **paid share MISS (all four kinds)** · **boss seals MISS** · per holder, melee, taken PASS |
| T9 | Gold Star 30-55% of her turn starts in normal fights; seals 30-55% in boss fights; seal damage 8-25 a normal fight, ≤ 12% of party damage in boss fights | Gold Star normal **25.3%** (932/3,687, 23.9–26.7; forced 27.0%, page C 27.3%), elite 34.8%, boss 44.1%, door 47.1%. Seals in boss fights (forced Dorkhai pages: he is in every fight) 30.7% (2,484/8,100, 29.7–31.7); page C 27.9%. Seal damage 10.4 a fight (all kinds; not split by kind); 6.1% of party damage on his forced pages (7.8% on page C; all kinds) | — | **Gold Star MISS** (normal) · seals PASS (forced; page C under) · seal damage PASS |
| T10 | `lift:priscilla` 0.55-0.85 fires, 3-6 HP; `lift:dorkhai` ≥ 0.8 fires, 2.4-9 HP (rail ≤ 10 regular) | priscilla 0.78 ± 0.01 fires · 3.49 ± 0.32 HP (regular 0.75 · 3.36; Robe worn in 127 fights: 0.80 · 4.55 a worn fight) · dorkhai 2.07 ± 0.07 · 4.49 ± 0.42 (regular 1.87 · 3.98; mini 3.75 · 9.85; coat worn in 109 fights: 2.92 · 7.99) | — | PASS |
| T11 | the v3.3 lifts (report) | Rasma 0.95 · 4.07 (v3.3 1.00 · 4.41), Biz 0.55 · 1.48 (0.55 · 1.43), Phat Gus 1.04 · 2.97 (1.12 · 3.29); the v3.2 table's usual misses (Kiri, Benedick, Sparrow fires; Valdris 53% to others; Slate 0.98 fires; Zarathor 5.12 HP a worn fight) | v3.3 | report |
| T12 | 0 errors / 0 `DD.warn`; full suite; D12; cost within +25% of Betty / Buga | 21 pages 0 / 0; `tools/test.sh` PASS (1508 suites); the 20 shipped heroes' files untouched; the sim's `avg fight` reads 0 ms under virtual time, so cost is read from wall clock (a shared machine): her and his forced pages 468 ms a fight vs Betty's and Buga's 414 (+13%) | PASS | PASS (cost: report) |
| T13 | page C (report) | 7% won (7/100, 3.4–13.7); act 3 cleared 13%; her errands 77.7% done; his jobs 46.4% paid, 5.34 posts a normal fight; she started 44% of her turns holding a seal and 32% holding the Gold Star (the joint turn is not tallied; the suite proves it); Nibbled 0.34 a fight; the Acorn 12/12 | — | report |

**Forced pages** (paired seeds 92600-92699; four-act wins of 100 runs, act 1 / act 3 cleared):

| seat | with T_A (Josiah, Kiri, Marwyn) | with T_B (Corelos, Slate, Hjalmar) | T_A + T_B | R_H |
|---|---|---|---|---|
| Betty (ref.) | 35% (26.4–44.7) · 82 / 48 | 3% (1.0–8.5) · 63 / 8 | 19.0% (38/200) | 1.04 |
| Mayor Buga (ref.) | 30% (21.9–39.6) · 81 / 39 | 5% (2.2–11.2) · 51 / 10 | 17.5% (35/200) | 0.96 |
| **Priscilla** | 42% (32.8–51.8) · 89 / 49 | 6% (2.8–12.5) · 68 / 15 | 24.0% (48/200, 18.6–30.4) | **1.32** (0.95–1.82) |
| **Master Dorkhai** | 21% (14.2–30.0) · 75 / 31 | 1% (0.2–5.4) · 39 / 1 | 11.0% (22/200, 7.4–16.1) | **0.60** (0.39–0.94) |
| Rasma | 21% (14.2–30.0) · 81 / 30 | 2% (0.6–7.0) · 53 / 6 | 11.5% (23/200) | 0.63 (0.41–0.98) |
| Biz | 54.5% (44.8–64.0) · 89 / 64 | 7% (3.4–13.7) · 69 / 18 | 30.7% (61/199) | 1.68 (1.25–2.25) |
| Phat Gus | 45% (35.6–54.8) · 83 / 55 | 2% (0.6–7.0) · 59 / 9 | 23.5% (47/200) | 1.29 (0.93–1.78) |

Reference ½(W(Betty) + W(Buga)) = 18.2%. Every forced page: 0 errors, 0 `DD.warn`; stalls as T3s.

**What the reading says (for the balance pass; the integrator moved no number)**
- **Master Dorkhai is the outlier, low**: 0.60 forced and 0.39× in the pool, and every partner's rate falls with him in
  the four (his parties clear act 3 11% against 35% without him). His side is the support half of a 4-hero party: he
  deals 52% of the median hero's damage and his jobs pay 47.7% (T8's floor 55%), mostly by expiring at his next turn; the
  seals reach 2.3 a normal fight and 2.4 a boss fight (boss floor 4). Plan §3.4: his AutoPlay terms first (`chance`,
  `postValue`, the kit-fit picks: posts that expire unpaid are the visible waste), then §3.5's weak list in order (A Day's
  Work need 10 → 8 at I, the fee 3 → 4, Dead or Alive range 5 → 6, the escort's danger clause 2 → 3, +2 a seal from level
  5, HP 30 → 32). **T1 rests on him**: without him the campaign reads 26.1%, so lifting him will lift T1 toward 25-26%.
- **Priscilla passes** T5n (1.32 within noise; 1.20× in the pool), T7 (75% of normal fights, every errand reachable),
  T10 (0.78 fires, 3.5 HP). Her one miss is **T9**: the Gold Star is up for 25% of her normal-fight turns (floor 30%),
  because a normal errand finishes at round 3.2 of a 5.3-round fight. Her own levers: the AutoPlay terms (`starWorth`,
  `bagWorth`, `specimenHint`: pick up earlier), then the needs (`needOf`). Report only: Ooze and Lunchboxes over 95%;
  Flash-Frozen 30% in normal fights (AutoPlay never plans a frost kill).
- **Rasma** reads 0.63 / 0.63×, under the hard band on both readings, with no new kit on his forced pages and an interval
  that overlaps his v3.3 reading (0.65–1.01): T5h says stop and report (never a lever on him, D10). Biz (1.68) and Phat
  Gus (1.29) stay inside their v3.3 bands by noise.
- Campaign: T1 23.2% and T2 31.0% are in band with Master Dorkhai weak; Svammiel 83.8%, doors 97.8% (Galbraith 98.9%
  over the report line). Healer split: no healer 13.0% (43/331), act-1 losses of healer-less runs 34.7% (< 42%).

## 7. Deferred and passed on (plan D14; not built here; every fallback is shipped content)
- **RULES Q5** `onObjectDestroyed` (fallback: her stamped-breakables scan on `onSkillUsed` / `onTurnEnd` / `onRoundStart`,
  and one more scan at fight end).
- **META-RUN / META-UI** "Gold stars: N" in the run summary and the Hall (fallback: her passive tooltip and the
  fight-end log line "Report card: N gold stars from M sidequests").
- **RENDER-SPRITES** sounds `paper` and `stamp` (fallbacks: `swoop` / `hit` at 0.5).
- **H3** preview badges from `DD.Quests.diff` (optional; fallback: the reward chips and heal numbers previews show).
- **QUESTS** (declined by review:quests, reason in `docs/notes/quests.md`): a fight-end hook for kept CLOSED records
  (her read-only `onCombatEnd` writes a done errand's report card once).
- Passed on by the reviewers (other owners' files; none blocks the suite):
  - **review:dorkhai → QUESTS**: marks over the head sit under the unit's HP bar and status chip at some yaws (shots in
    `.tmp/h21/review-dorkhai/shots/`); only Priscilla's notice shows above her tall hat.
  - **review:dorkhai (report)**: his A Day's Work log "… before his next turn." is word for word the addendum's ("his" =
    Master Dorkhai); runtime logs are not in the static pronoun sweep.
  - **review:shared (judgement calls, left)**: five act-4 lines about Priscilla open on "apprentice"; Granny's two lines
    share "Granny has a little ... for you" (one plays a fight); the goats' jerky couplet ends weakly (verbatim).
  - **Balance** (§6 and the builders' knob notes): Flash-Frozen and Splinters run 40-55% under AutoPlay (it never plans a
    frost kill or a crate break); Corpses and the boss Souvenir sit near the 95% freebie line; his paid share and the
    Gold Star's normal-fight uptime are the two first levers (§6).
- The untracked `bash.exe.stackdump` in the repo root is not part of h21 and should not be committed.

## 8. Open questions for the user (plan §5.2; the build proceeds on each default; an answer is a rename / knob pass)
Answered (Nov 19): Priscilla she/her; her master is "someone else"; Dorkhai and Hjalmar: "Leave it vague"; Dorkhai is
"Human"; Dorkhai he/him.
- **Q-P1** Her master's name, look or pronoun from the campaign? Default: unnamed, absent, no pronoun, always "her
  master"; exists only as paper birds, notes, gold stars and "See me.".
- **Q-P2** How errands reach her? Default: a paper bird every fight. **Q-P3** Epithet? Default "the Fetching".
- **Q-P4** What kind of wizard? Default: a generalist student with a frost streak (the eleven skills above, each a
  student version). **Q-P5** Personality? Default: eager, polite, a little grade-anxious, apologises to what she bottles.
- **Q-P6** Look? Default: mint-green skin, an indigo robe and a floppy hat three sizes too big, round glasses, two
  braids, a wand, a specimen jar and a satchel.
- **Q-P7** Real errands from the campaign? Default: the 14 (corpses the commonest); any real one joins the pool.
- **Q-P8** Gold stars and "See me." in the Hall? Default: she cares; the report card only in her tooltip and the log.
- **Q-P9** Goblin foes recognising her (no town named), and goblins leaving a lunchbox, never a corpse? Default: yes.
- **Q-P10** History with Sparrow (the other goblin caster)? Default: none; one admiring idle line.
- **Q-P11** The buff? Default: the Gold Star (+1 AP now and each later turn) plus the biscuit (4 + her level).
- **Q-D1** "Master Dorkhai" on screen everywhere ("Master" counts as naming him)? Default: yes; only Hjalmar drops it.
- **Q-D2** Epithet? Default "the Grizzled". **Q-D3** The guild's name / town / crest? Default: never named.
- **Q-D4** Voice? Default: gruff, dry, short sentences, "rookie", paperwork and fees, secretly proud.
- **Q-D5** How he fights? Default: an old sword, a shove, a parry; support first (30 HP, armor 1, move 3).
- **Q-D6** Look? Default: a long red guild coat with brass buttons and a badge, short grey hair and beard, heavy brows
  with a scar, a quill, a notice board on his back, his ledger.
- **Q-D7** His jobs at the real table? Default: notice-board jobs paid in Guild Seals (+1 damage a hit), never gold.
- **Q-D8** Hjalmar calling him "Dorkhai" and "old man", Dorkhai joking about Hjalmar's habits, history never explained;
  Hjalmar's own file untouched? Default: yes to all.
- **Q-D9** He treats Priscilla like any adventurer, never as her master? Default: yes. **Q-D10** His age never stated?
  Default: yes. **Q-D11** The guild fee a running joke (a small self-heal)? Default: yes.
- **Q-X1** May the two new heroes' numbers move DOWN before their first release? Default: yes, inside their knob lists.
- **Q-X2** 22 cards as 6 × 4 at every width? Default: yes (built: `.sixes`; the fit suite passed at all four sizes).

## 9. Deviations (the integrator's)
- **Determinism, the third party** plays two fights (the goats' door like V3's and h19's parties, then a classic act-1
  goblin fight): the goblin-foe gag never plays behind the act-4 doors (priscilla.js), so the door alone would never
  grow-test `GOBLIN_LINES`. Both h21 plays of a pair start from the same cosmetic `DD.rng` state (so only the grown
  pools' picks can differ), and the log compare leaves out the cosmetic lines (the narrator's and cameos' classes, any
  line holding a pool line or a short quoted pool line, the object-break quip after "N damage."). The v3 and h19
  parties are unchanged.
- **The pronoun sweep** reads two pools outside the barks (`DD.Dorkhai.HJ`, her master's notes and the goblin-foe lines)
  with no owner: a nameless line is not checked (an HJ line is said by either of two heroes).
- **The cross-hero suite** checks the AP and the +1 on the turn AFTER the completing kill (the "+1 AP now" lands on her
  live turn, the star's turn start the next), uses Goblin Lunchboxes (2 goblins, need 1) for that scenario and Corpses
  elsewhere; "her down wipes the seal" is asserted too (DESIGN §4.7: rewards are lost on a down).
- **ARCHITECTURE §5.12** now lists the calls with their signatures in a block (the pasted text named them only).

## 6b. The final gate (`h21:balance-audit`, Nov 28; the full table and the reasoning are in `docs/notes/balance.md` "h21 audit")
Fresh seeds, the shipped tree (no row, number or pin changed by the audit): normal 110000-110599, casual 111000, brutal
112000, forced 113000 (7 seats × 2 triples), page C 113200, acts=3 113500; 24 pages, 0 errors, 0 `DD.warn`, 1 stall in
28.3k fights (seed 113066, a lone Marwyn against Galbraith's crystal Encore; not a quest loop).
- Gates that hold: T1 **26.3%** (23.0-30.0), T2 34.0%, brutal 7%, doors 98.0% (none under 95.5), Svammiel rounds 12.4, T5n
  for Priscilla (forced 1.32, 0.98-1.77; pool 1.32×), T5h (Rasma 0.85 / 0.90×, Biz 1.61 / 1.38×, Phat Gus 1.17 / 1.09×),
  E 53.2% (66/124), T6 (Josiah 15.3, Ellaria 10.8, Valdris 3.4; both new heroes heal no other unit), T7 (normal 77.1%,
  all 14 errands drawn and done), T10 (0.81 fires 3.66 HP; 2.46 fires 6.18 HP).
- Misses: **Master Dorkhai T5n(a)** forced R_H **0.61** (0.41-0.93; pool 0.75×, within noise); **T8** paid 51.3% overall
  (Day's Work 59.2, bounty 42.8, escort 39.0, Pest 30.9); Svammiel 85.4% (0.4 over, inside noise); Gold Star 29.98% (at
  the 30% floor); T7 boss / door 86.7% (1.7 over 85, CI touches it).
- Levers for the lead: Old School 6 + move 4 for Dorkhai (beyond his knob list, probe R about 0.76); a posting floor on
  low-chance jobs, or a re-based paid band; no row moves are warranted (T1 sits inside the band).
