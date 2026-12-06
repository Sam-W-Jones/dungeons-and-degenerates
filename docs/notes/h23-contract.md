# h23 contract (wave 0) — the lead's contract for heroes 23-24: Deckard and Rai'el

`h23:contract`, Nov 29 2026, on HEAD a519aa2 (v3.4: Priscilla and Master Dorkhai shipped; the tree held no h23 work beyond
this wave). Plan `.tmp/h23/plan.md` (§0.3 D1-D20, §1.1); the user's words, the correction and the lead's reading
`.tmp/h23/request.md` (they win over everything); the hero addenda `.tmp/h23/addendum-{deckard,rael}.md` (normative for
their hero's content); the scouts' `.tmp/h23/footprint.md` and `.tmp/h23/roster.md`. ARCHITECTURE §1 ("h23" table) is
normative for ownership; this file is the summary and the record.

Nothing here registers a hero: the two hero files and their suites are empty valid stubs. There is **no new engine piece
(D4)**. Nothing player-visible changed (DESIGN / ARCHITECTURE are docs; the stubs register nothing; `WORN` only labels sim
rows; the name-word fix changes no existing name's words, see below).

**The user's correction (binding, D17):** "The dread form is buffing him, rather than him being afraid. It is the enemies
who fear." The Dread form BUFFS Deckard; ENEMIES FEAR HIM; he is never afraid, never weakened, and nothing about the form
costs him anything near foes. The DESIGN §6 brief that landed says exactly that. Drop the Smile's cooldown is 5 / 4 / 5
per `request.md` (the addendum's section 4 reads "5 / 4 / 4": the request wins, the owner records the final numbers).

## Files (this wave)

| File | What landed |
|---|---|
| `docs/ARCHITECTURE.md` | §1 the "h23 (heroes 23-24)" owner table after the h21 table, with the landing rule (D5), the one-writer rule (D13), the name-word note and "a 25th hero is the next layout job"; the Notes line names this file; the §3.1 comment says "all 24 available" and the pronoun comment names Deckard, Rai'el and the orb |
| `docs/DESIGN.md` | §1 / §2 / §3 (×2) / §6-intro hero counts (24; "4 of the 24"; "the last eight below"); §2 pronouns (Rai'el he/him, Deckard he/him, the orb "it", Deckard's patron no name and no pronoun, "master" lower case); the two §6 briefs after Master Dorkhai's (Deckard's with the corrected Dread-form wording); §6.1 overlaps (Deckard, Rai'el); §6 reserved names (both kits); the Sustain paragraph (Dread Dividend, Marshmallow Break); §11 hero events (+2); a §5 note for the orb's off-band damage and the cooldown-5 form |
| `js/manifest.js` | `js/data/heroes/deckard.js` then `rael.js` right after `dorkhai.js` (D2); header lines |
| `tests/manifest.js` | `tests/content/hero_deckard.js` then `hero_rael.js` right after `hero_dorkhai.js`; header lines |
| `js/data/heroes/{deckard,rael}.js`, `tests/content/hero_{deckard,rael}.js` | empty valid IIFE stubs (`'use strict'`, `const DD = window.DD`, register nothing; the suite stubs register no suite) |
| `docs/notes/hero-{deckard,rael}.md` | note skeletons (Deviations / Requests empty, the D18 field lists, a READY line room) |
| `tests/core_tests.js` | the h23 twin "core: V3 manifests (h23) - Deckard and Rai'el load once each, in order": `deckard.js` then `rael.js` once each right after `dorkhai.js` and before `enemies/act1.js`; the two suites right after `hero_dorkhai.js`; none in `DD_MISSING`; no load error matching the path-anchored `/(?:heroes\/|hero_)(?:deckard\|rael)\.js/` |
| name-word fix (D7) | see below: `js/engine/actions.js` ~225, `js/ui/ui.js` ~899, `js/data/bosses/svammiel.js` ~1357, `tests/content/{svammiel_lines (wordsOf + nameRes guard), boss_goats, boss_svammiel, kit, narrative}.js`; the suite "engine: name words (h23)" in `tests/engine_tests.js` |
| widenings (D6) | `tests/content/boss_svammiel.js` `ROSTER22` -> `ROSTER24` (+ `'deckard'`, `'rael'`; `===` only once all 24 register, else `>=`; the comment says why: VOICE lands the two named lines before the hero files); `tests/content/integration.js` `PENDING_HEROES = ['deckard', 'rael']` (the h23 integrator empties it) and `CONSTRUCTS.rael = ['rae_orb_summon']` (keyed: harmless before he registers); `COUNT_WORDS` in `tests/content/svammiel_lines.js` and `tests/content/narrative.js` gain `twenty-three\|twenty-four` before the bare `twenty`; `tests/sim/sim.js` `WORN['lift:deckard'] = 'dec_waistcoat'`, `WORN['lift:rael'] = 'rae_marshmallow'` and the header's WORN sentence (the Silk Waistcoat of Unlimited Confidence and Marshmallow on a Stick). No `SHE` list changes (both he/him) |

## The decisions (plan §0.3; every owner builds against these)

| # | One line |
|---|---|
| D1 | Ids `deckard` (`dec_`), `rael` (`rae_`); files `js/data/heroes/{deckard,rael}.js`, `tests/content/hero_{deckard,rael}.js`, `docs/notes/hero-{deckard,rael}.md`; notes `h23-contract` (lead), `h23-simkit`, `h23-digest`; `isolate=deckard` / `isolate=rael` match no other path; suites `hero_deckard: ...` / `hero_rael: ...` with no apostrophe in a title |
| D2 | Order: after Dorkhai, BEFORE Benedick (`... 'priscilla', 'dorkhai', 'deckard', 'rael', 'benedick'` in `UI.HERO_ORDER` and the renderer's fallback); manifests as in the table above; no engine file |
| D3 | Title campfire seats: Deckard `[0, 1]` (fallback `[1, 6]`) at index 21, Rai'el `[5, 6]` (south of Pebbles; fallback `[6, 4]`) at index 22, Benedick stays `[4, 6]` (index 23) |
| D4 | No new engine piece; only the name-word fix (D7) and the widenings (D6) are outside content; each optional engine request is deferred with a content-only fallback (D14) |
| D5 | Landing rule: wave 0 stubs + manifests + widenings; VOICE lands both pools, named lines and events from day one; SEATS the order, seats and 24-card proof; the hero owners replace their stubs after both returned; the integrator adds the ids to `ALL` / `REAL` LAST |
| D6 | The widenings (table above); this wave greps `22` / `twenty-two` / `last six` / `ROSTER22` under `tests/` and DESIGN (below) |
| D7 | "Rai'el" keeps the user's spelling; the name-word fix lands in wave 0; one apostrophe character U+0027 everywhere, source `'Rai\'el'` (h23 shipped it as Ra'el; the user corrected it to Rai'el in h25); fallback `name: 'Rael'` is the lead's call (Q-X1), never a builder's (not needed: the fix is green) |
| D8 | Pronouns: Deckard he, Rai'el he, Pebbles he; the orb "it" with pronoun-free texts; Deckard's patron no name and no pronoun ("my patron"); an ally or a foe in either kit's texts is "an ally" / "a foe" / "it" |
| D9 | One conditional heal each, self only, `lift:<id>`: Deckard's Dread Dividend (a foe he Frightened is defeated: 4, 6 with the waistcoat, once a round), Rai'el's Marshmallow Break (a foe his fire set Burning dies: 3, 5 with Marshmallow on a Stick, once a round), via `DD.Act.heal(u, u, n, { via })` behind an `active()` check; a 0 heal does not spend the round; the D9 guard in each suite |
| D10 | Both heroes' numbers may move both ways until v3.5 ships (one step at a time) inside their addenda's knob lists; none of the 22 shipped heroes changes; enemies are tuned |
| D11 | The Rai'el-Pebbles lines live in `rael.js` (`DD.Rael.PEB`, `PEB_CHANCE`, `setCosmetic`; copy `dorkhai.js` `DD.Dorkhai.HJ`): only with both ACTIVE hero units, never while `Act.simulating`, once a fight per moment, `DD.rng` only, <= 70 chars, "master" lower case, vagueness and contempt lints; `pebbles.js` and `hero_pebbles.js` never touched; Deckard's files name neither Rai'el nor Pebbles |
| D12 | None of the 22 shipped heroes' files changes (heroes, their suites and notes, Pebbles / Dorkhai / Priscilla / `quests.js` included) |
| D13 | One writer at a time for DESIGN and ARCHITECTURE: the contract pastes, hero owners write "DESIGN §6 brief (h23)" blocks in their notes, the integrator re-syncs, BAL updates number quotes, the QA fixers fix text |
| D14 | Deferred optional requests (content-only fallbacks stay): true fleeing foes (the 2-tile flinch is the stand-in), `telegraphMult`, an orb-tile HUD preview, new sounds, a `target.objects` opt-out |
| D15 | The 24-card grid needs no change (party select `.sixes` 6 x 4; the Hall `.crowd` 4 x 6 exactly full; the recruit list 5 x 4); SEATS changes comments and proves the fit; **a 25th hero is the next layout job** |
| D16 | Release name v3.5; README gets a `**Version 3.5:**` line (integrator); the v3 / v3.3 / v3.4 lines stay word for word; "pick 4 of 24"; no act-4 word |
| D17 | THE DREAD CORRECTION GUARD: the form buffs him and foes fear him; he is never afraid, never weakened, no cost near foes; the lint on any line whose subject is him; `dec_dread`'s desc lists only gains; the doubt barks are about BETRAYAL, never fear |
| D18 | Sim kit counters: `DD.Deckard.stats(cs)` / `DD.Rael.stats(cs)` (field lists below); SIMKIT adds `KIT_STATS` and the "== hero kit counters" section; `allyHarm` must be 0 in every fight (hard gate) |
| D19 | Dorkhai's jobs and Priscilla's errands need no code: Guild Seals add +1 to each of either hero's own hits, never the orb's; Frightened is NOT in Dorkhai's `CONTROL` and is not stun-like (never pays Pest Control); fire / Wildfire / flinch kills credit the source |
| D20 | Machine and agents: <= 3 agents, <= 2 headless Chromes machine-wide, never the browser pane, every URL `debug=1`, never `sound=1`, Chrome only through `tools/test.sh` / `shot.sh` / `sim.sh` |

## The landing rule (D5) and every owner's grant

Wave 0 (this file) -> `h23:review-contract` -> wave 1 `h23:voice`, `h23:seats`, `h23:simkit` (parallel) -> wave 2
`h23:hero-rael`, `h23:hero-deckard` (after voice and seats) -> reviewers -> `h23:integrate` -> `h23:balance` ->
`h23:audit` -> QA lenses -> fixers -> `h23:gate`. The integrator adds `rael` / `deckard` to `ALL` / `REAL` LAST: an id in
`ALL` before its hero registers silently skips about ten suites (`integration.js:27`).

Exact grants are the rows of ARCHITECTURE §1's h23 table (the lead's contract rows, VOICE's two heroes' entries and
nothing else, SEATS' lists, SIMKIT's block in `sim.js` only, each hero's three files and harness, the integrator's list,
BAL's numbers and AutoPlay terms only, QA read-only, the gate).

READY lines each owner writes when done: `READY: h23 voice pools` in `docs/notes/narrative.md`; `READY: h23 seats` in
`docs/notes/ui-v2.md`; `READY: h23 simkit` in `docs/notes/h23-simkit.md`.

## D18: the `stats(cs)` field lists (an owner may add fields, never rename)

- **Deckard** (`DD.Deckard.stats`): `turns, formEntries, formTurns, fearApplied, flinches, halvedHits, halvedSaved, formDmg, takenSaved, charms, trades, examples, exampleBonusHits, divFires, divHp, allyHarm`
- **Rai'el** (`DD.Rael.stats`): `turns, conjures, orbTurns, orbDeaths, orbRoundsAlive, scorchUses, scorchHits, scorchDmg, raelDmg, burnJumps, jumpBurn, marshFires, marshHp, wildfireTiles, wildfireBurns, allyHarm, pebExchanges`
- `allyHarm` = HP lost or Burn gained by any non-foe from anything of the hero's own (Wildfire oil the player lit on
  purpose counts apart as `oilBurn`); it must be 0 in every fight. Pure, JSON-safe, real-fight counters kept in `u.data`
  (never counted while `Act.simulating`, no RNG, no gameplay read).

## The build-time checks (plan D4), opened in the code at HEAD a519aa2

**Deckard (addendum-deckard section 20)**
1. A status-level `onTurnStart(unit, st)` on an ENEMY holder, and `Act.knockback` can move it: **confirmed.** `combat.js:1126` fires `DD.Hooks.fire('onTurnStart', m, m)` for every active member of the turn group; `Hooks.each` (`hooks.js:80-89`) walks `unit.statuses` (any unit, enemies included) calling `hooks.onTurnStart(unit, st)`; `corelos.js:337` is the precedent (In Debt sits on foes); `Act.knockback(src, target, dist, opts)` is `actions.js:1288`.
2. Foe-held `modifyOutgoingDamage` and `estimateDealt` read by `DD.AI.estimate`: **confirmed.** `actions.js:712` fires `modifyOutgoingDamage` on the source (the foe) through `Hooks.each`, so its statuses count; `ai.js:149-165` (`estFlags`) scans the attacker's status hooks for `estimateDealt` (flag 1) and `ai.js:206` fires it with `e.attacker`, `e.target`, `e.mult`, `e.flat`. Fear's halving reads `e.target` / `d.target` being Deckard. The addendum's fallback 2 is not needed.
3. `takenFlat` as `(st, unit, d)`: **confirmed.** `actions.js:664-675` calls `sd.takenFlat(st, u, d || {})` (ARCHITECTURE 5.3); `ai.js:164` / `:205` price it in `DD.AI.estimate` (flag 4). Fallback 3 not needed.
4. A def-level `hpCost(L, user)`: **confirmed.** `DD.resolve(def.hpCost, L, u, 0)` at `combat.js:1679` and `targeting` resolve a function with `(L, user)`; `sparrow.js:184` is the precedent (`hpCost: function (L, user) { ... }`). Use `function (L) { return L.hpCost; }`.
5. The Grid tests Act.swap uses (Fair Trade's hazard refusal): **confirmed.** `actions.js:1312-1329`: `isImmovable(a / b)` unless `opts.force`; after the swap `G().isFlying(u)` and `G().isDrop(u.x, u.y)` (`grid.js:144`) decide a fall, else `enterTile(...)`. Fair Trade refuses on those same queries (a drop / hazard on either end); fallback 5 (refuse unless both tiles are plain ground) stays available.
6. `onDealDamage` reads `d.dealt + d.blocked`: **confirmed** (`dorkhai.js:1001-1003`, `d.dealt + d.blocked > 0` with `skillHit(d)` and `holds(d.source, st)`).
- Also confirmed for Dread Dividend: `die()` (`actions.js:944-977`) never clears statuses (only `down()`, `actions.js:1004`, does, and it is hero-only); `Act.hasStatus` / `getStatus` (`actions.js:44-48`, `:471-472`) have no active check, so the dead foe's `dec_fear` is still readable in `onAnyDeath`.
- **Dorkhai's CONTROL list** (`dorkhai.js:35`): `['root', 'slow', 'taunt', 'charmed', 'confused', 'sheep']` plus `Act.isStunLike` (stun, sleep, frozen, Slipped, or a status def with `stunLike`); Frightened is in neither, so as long as `dec_fear` sets no `stunLike`, it never pays Pest Control (`dorkhai.js:612`). **confirmed.**

**Rai'el (addendum-rael section 23, build-time 1-6)**
1. `onAllyDowned` fires on a hero's passive for a downed teammate: **confirmed.** `actions.js:1020-1024` fires `DD.Hooks.fire('onAllyDowned', f, f, target, d)` for every ACTIVE unit `f` of the downed unit's side except itself; `Hooks.each` includes `def.passive.hooks` for a hero (`hooks.js:41-42`); ARCHITECTURE line 957 documents the signature `(unit, downed, d)`. No shipped hero uses it (cameo.js only reads it); fallback 1 (`DD.Events.on('unit:downed')` in `DD.afterLoad`) not needed.
2. A summon skill with `target: { type: 'self' }` and `area: { shape: 'square', size: 1 }` resolves from the orb's tile: **confirmed.** `targeting.js:356` sets `tgt` to the user's own position for a self skill, and `T.area(user, ...)` (`:340-343`) builds the shape around it with `user` = the orb; `ctx.foes` / `ctx.friends` split by `Grid.hostile(user, u)` (`:384-386`) with the orb on the hero side. Fallback 2 (a `custom` area with the orb ring) not needed.
3. `comboAt` prices a `sphere`-tagged owner skill from the orb's candidate tiles: **confirmed (mechanism).** `autoplay.js:1383-1411`: `comboAt` moves the summon unit to each candidate tile with `at(unit, pos, fn)` (`:1087`) and re-scores the owner's ready skills that are `target.type === 'self'`, have an `area`, are not the signature, are off cooldown, and carry a 4+ letter tag that the summon's tags or id contain (`sphere`: 6 letters). A `custom` area fn that reads the orb through `orbOf(owner)` therefore sees the moved unit. Conditions the hero owner must keep: Backdraft and Heat Haze are `target: self` + `area`, tagged `sphere`; the signature is excluded by design; Rai'el must have AP and `AP.summonsFirst !== false`. The AutoPlay fixture test pins it; fallback 3 stays available.
4. (The addendum's item 4: no swap / revive hook for the pair: cut, not faked; nothing to open.)
5. `kind: 'summon'` is not hit by Silence: **confirmed.** Silence refuses only `def.kind === 'spell'` (`combat.js:1728`, `actions.js:1363`); Ellaria's summon is the same kind. Five of Rai'el's skills are `spell` (Stick, Wildfire, Flashover, Potato, Heat Haze), as the addendum lists.
6. No skill needs `target.objects: false`: **confirmed, with one watch item.** `targeting.js:131-146` (`aimsAtObjects`): a single-target skill with `kind: 'attack'` always aims at objects; a spell / utility does only if `L.dmg > 0`. Flaming Stick, Hot Potato and the basic deal `L.dmg` and may hit a crate (fine, no opt-out); Flashover and Fan deal per stack (`L.per`) or no damage (no `L.dmg`) and are `spell` / `utility`, so they do not aim at objects. Keep Flashover / Fan off `kind: 'attack'`, or the hero owner adds the opt-out to `kit.js` `OPT_OUT` and DESIGN 4.2 (fallback 6) and reports it.
- `die()` leaves a dead unit's statuses (`actions.js:944-977`; only `down()` at `:1004` clears them, heroes only): both heals can read Kindled / Burn / `dec_fear` at `onAnyDeath`. **confirmed.**

**Spot-checks that disagreed with the plan or an addendum**
- Drop the Smile's cooldown: `request.md` 5 / 4 / 5, addendum-deckard section 4 "5 / 4 / 4" (the request wins; the hero owner records the final numbers).
- `tools/test.sh "suite=svammiel_lines&isolate=svammiel,heroes/"` (the plan's line) loads no goats or enemies, so the suite "svammiel_lines: h21 review ..." fails its `texts.length >= 60` floor (39 lines) and `rap_back_rasma: has lines`: an isolation artifact that predates this wave (the same suite passes with no isolate: 13 suites, 5781 assertions). Use `isolate=svammiel,goats,heroes/` plus enemies, or no isolate, for that suite.
- The plan's "svammiel_lines.js (~326)" and "narrative.js (~86)" `COUNT_WORDS` lines were exact; `integration.js:138` `PENDING_HEROES` and `:32` `CONSTRUCTS` too.

## The name-word fix (D7): before / after

The party filter's name words came from `split(/[^A-Za-z]+/)`, which left the h23 spelling Ra'el (Ra, el) with no word (the h25 spelling Rai'el would give only "Rai"). Every named copy
now reads `.split(/[^A-Za-z']+/).map(function (w) { return w.replace(/^'+|'+$/g, ''); })` followed by the unchanged filter
(`length >= 3`, a capital first letter, not "The"):

- code: `js/engine/actions.js` (~225, `heroNameTests`), `js/ui/ui.js` (~899, `heroNameTests`), `js/data/bosses/svammiel.js` (~1357, `namedBark`);
- shared suites: `tests/content/svammiel_lines.js` (`wordsOf`, ~116; `nameRes` now skips a name with no word: an empty alternation `\b()\b` matches every line), `tests/content/boss_goats.js` (`nameWords`, ~126), `tests/content/boss_svammiel.js` (~140), `tests/content/kit.js` (~1826), `tests/content/narrative.js` (`heroWordsRe`, ~2405);
- the suite "engine: name words (h23) - Rai'el is one word for the party filter; every other name keeps its words" in `tests/engine_tests.js`: before: Rai'el has no word; after: exactly `["Rai'el"]`; `\bRai'el\b` matches "Rai'el" and "Rai'el's" (not "Rael", not "Rai'elf"); the old and new expressions are run side by side over every registered hero, enemy (bosses included) and summon name and asserted byte-identical (120 names: 27 heroes incl. five `test_` fixtures, 82 enemies, 11 summons; 0 differences; the verbose run prints the full list, saved in `.tmp/h23/contract/name-words.txt`); a stand-in hero named Rai'el drives `Act.partyLines` (a line naming him is dropped without him, kept with him), `Act.bark` (never picked without him), `Act.aboutLines` (the GET_UP call "Rai'el, get up!" kept for him, dropped for another or when he is absent) and `UI.partyLines`; a hero name with no name word never filters a line. The real Rai'el, once registered, is set aside while the stand-in runs.
- The old and new lists agree: heroes `Zarathor; Syllamin; Professor, Marbles; Marwyn; Corelos; Josiah; Ellaria; Sparrow; Slate; Mayor, Buga; Kiri; Betty; Basanos; Valdris; Hjalmar; Pebbles; Benedick; Rasma; Biz; Phat, Gus; Priscilla; Master, Dorkhai` (and the five `test_` heroes), unchanged.
- **Frozen copies NOT touched (D12), a weaker lint, QUIET:** `tests/content/hero_biz.js:279`, `hero_dorkhai.js:270`, `hero_gus.js:243`, `hero_priscilla.js:150` still split on `[^A-Za-z]+`, so they build no word for Rai'el (they never build an empty alternation: the other heroes' words fill the list). The new shared suites and the engine suite cover him; a hero suite's own Rai'el lint is the hero owner's. (`dorkhai.js` line 148-149 and `actions.js:191` split for other purposes: not name words.)
- The VOICE gardener `heroWords` regex (`boss_gardener.js:707`) is VOICE's: it gains `|Deckard|Rai'el`.

## Pins of 22 heroes found (the grep of `22` / `twenty-two` / `last six` / `ROSTER22`)

Fixed here (lines I own): `ROSTER22` -> `ROSTER24`; `COUNT_WORDS` x2; DESIGN counts. Left for their owners:
- `tests/render_tests.js:3116` `t.eq(O.length, 22, 'the fallback order lists the 22 heroes')` and the tail pin `:3058-3060` / `:3115-3116`: H23-SEATS.
- `tests/ui_tests.js:1616`, `:1642` (comments, `[21, 22, 23, 24]` pad loop) and the h21 order assert `:1506` (`h21At[last] === indexOf('benedick') - 1`): H23-SEATS (a LOUD change, not a bug).
- `js/ui/screens/party_select.js` (comments: "twenty-two") and `hall.js:169` (a comment): SEATS (comment only).
- `tests/content/narrative.js:50` ("the v2 roster's last six": the v2 roster, unrelated to 22).
- `tests/content/integration.js` ALL / REAL / the roster log count / `README.md`: the integrator.
Nothing else in `tests/` pins 22 heroes or the old order.

## A 25th hero is the next layout job

At 24 the party select (`.sixes`: 6 x 4 at every width) and the Hall (`.crowd` 4 x 6) are exactly full, and the title
campfire has 24 seats (the seven free tiles became five after this release). A 25th hero needs a fifth party-select row
and a fifth Hall row, a title seat and a recruit-list row (the tavern recruit list is 20 = 5 x 4 and not affected).

## Tests (this wave)

`tools/test.sh "suite=core: V3 manifests"` (4 suites, 70 assertions), `"suite=engine: name words"` (18), `"suite=boss_svammiel&isolate=svammiel,heroes/"`
(26 suites, 744), `"suite=boss_goats&isolate=goats,heroes/"` (20, 752), `"suite=narrative&isolate=events,narrator,narrative,heroes/"` (17, 16896),
`"suite=svammiel_lines"` (13, 5781; with the plan's isolate it trips the isolation artifact above). The full run and the
sanity sim are recorded at the bottom of this file once finished.

## Results

- ONE full `bash tools/test.sh` with the stubs: `SUMMARY: PASS — 1517 suites, 188900 assertions ok, 0 failures`; 0 swallowed "Error in" lines (`.tmp/h23/contract/full.txt`).
- Sanity sim `bash tools/sim.sh "debug=1&raw=1&seeds=50&from=160000" .tmp/h23/contract/sanity.txt`: 0 errors, 0 `DD.warn` lines (50 runs, 22% wins at 22 heroes, as before: the stubs register nothing).

## Deviations

- `tests/content/integration.js`, the `CONSTRUCTS` loop (~195): one added line `if (!h) { t.log(...); return; }`. The plan says a keyed `CONSTRUCTS.rael` is "harmless before he registers", but the loop did `DD.getHero(owner).summons` unguarded and threw on `null` while Rai'el was a stub. The line skips an unregistered owner (logged); once he registers the check is as strict as before. The integrator keeps it (or removes it with `PENDING_HEROES`).
- `tests/content/svammiel_lines.js` `nameRes`: restructured (words first, then the filter that skips an empty word list, then the RegExp) because the plan asked for the `if (words.length)` guard on a map-built list.
