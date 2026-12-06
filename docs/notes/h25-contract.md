# h25 contract (wave 0) — the lead's contract for hero 25: Dave Prime the Original

`h25:contract`, Dec 4 2026, on HEAD 321457a (v3.5.1: Deckard's Frightened foes flee, Rai'el's orb burns out; the tree held
no h25 work beyond this wave). Plan `.tmp/h25/plan.md` (§0.3 D1-D20, §1.1); the user's words and the lead's reading
`.tmp/h25/request.md` (they win over everything); the hero addendum `.tmp/h25/addendum-daveprime.md` (normative for his
content); the scouts' `.tmp/h25/footprint.md` and `.tmp/h25/roster.md`. ARCHITECTURE §1 ("h25" table) is normative for
ownership; this file is the summary and the record.

Nothing here registers a hero: the hero file and its suite are empty valid stubs. There is **ONE new engine piece (D4):
`DD.Act.dismiss`**, landed green (no fallback needed). Nothing player-visible changed (DESIGN / ARCHITECTURE are docs;
the stubs register nothing; `Act.dismiss` has no caller yet; `WORN` and the kit row only label sim output; the test
widenings change no game code).

**The user's words (binding):** Dave Prime is "a happy skeleton with a sword and shield"; Davimoto and Stepdave are
summoned "for a single attack" and "dissapear after mnaking their move". Answers (Dec 4): he/him; each summon is its own
skill on its own cooldown, sometimes both in one turn; no ties to existing heroes; "Stepdave" capitalised; the summons are
"it" in texts.

## Files (this wave)

| File | What landed |
|---|---|
| `js/engine/actions.js` | the named block `// ---- h25 grant ... Act.dismiss ----` right after `Act.kill` (addendum §5.3): `Act.dismiss(unit, { fx, text, log }) -> bool` |
| `tests/engine_tests.js` | the suite "engine: dismiss (h25) - a unit leaves without dying: no defeated log, no death hooks, no stats, clean dry runs" (30 assertions), appended to the last IIFE |
| `docs/ARCHITECTURE.md` | §1 the "h25 (hero 25: Dave Prime)" owner table after the h23 table (every owner, exact block grants); the Notes line names this file; the §3.1 comment "all 25 available ... h25's Dave Prime included" and the pronoun comment (Dave Prime "he"; Davimoto and Stepdave "it"); §5.4 the `dismiss` doc lines; §5.5 the `unit:dismissed` event |
| `docs/DESIGN.md` | every hero count (§1, §2, §3 x2, §6 intro: 25, "twenty-five", "4 of the 25", "the last nine below"); §2 pronouns (Dave Prime he/him; Davimoto and Stepdave "it", no he / she in a sentence naming them, "prime" lower case); a §5 "h25's outside-the-bands notes" bullet; §6 reserved names (his kit); the Sustain paragraph (Bring It In); the §6 brief (addendum §25, verbatim) after Rai'el's and before §6.1; a §6.1 "Dave Prime (h25)" bullet (addendum §10); §11 "44 events in acts 1-3 (27 hero events and 17 generic ...)" (fixes the v3.5 drift) |
| `js/manifest.js` | `js/data/heroes/daveprime.js` right after `rael.js` (D2); a header line |
| `tests/manifest.js` | `tests/content/hero_daveprime.js` right after `hero_rael.js`; a header line |
| `js/data/heroes/daveprime.js`, `tests/content/hero_daveprime.js` | empty valid IIFE stubs (`'use strict'`, `const DD = window.DD`, register nothing; the suite stub registers no suite) |
| `docs/notes/hero-daveprime.md` | the note skeleton (D9 / D17 statements to fill, the D18 field list, Deviations / Requests empty, a READY room) |
| `tests/core_tests.js` | the h25 twin "core: V3 manifests (h25) - Dave Prime loads once, in order" (8 assertions): `daveprime.js` once, right after `rael.js` and before `enemies/act1.js`; `hero_daveprime.js` right after `hero_rael.js` and before `shared.js`; neither in `DD_MISSING`; no load error matching the path-anchored `/(?:heroes\/|hero_)daveprime\.js/` |
| widenings (D6) | see "Count pins" below: `tests/content/boss_svammiel.js` (the roster block), `tests/content/integration.js` (`PENDING_HEROES`, `CONSTRUCTS`, `CONSTRUCT_MIN_SKILLS`), `COUNT_WORDS` in `tests/content/narrative.js` and `tests/content/svammiel_lines.js`, `tests/sim/sim.js` `WORN['lift:daveprime'] = 'dav_milk'` + the header's WORN sentence |
| sim kit row (D18) | `tests/sim/sim.js`: `KIT_STATS.daveprime`, `KIT_WITH` + `draws`, `trips`, `doubles`, `lingered`, the `kitDerived` `daveprime` branch, the kit header line; `tests/docs_tests.js`: the third "sim: hero kit counters" suite on a FAKE `DD.DavePrime` |

## The decisions (plan §0.3; every owner builds against these)

| # | One line |
|---|---|
| D1 | Hero `daveprime` (prefix `dav_`), summons `dav_davimoto` "Davimoto" and `dav_stepdave` "Stepdave", module `DD.DavePrime`; files `js/data/heroes/daveprime.js`, `tests/content/hero_daveprime.js`, `docs/notes/hero-daveprime.md`; notes `h25-contract` (lead), `h25-digest` (integrator); `isolate=daveprime` matches only his paths; suites `hero_daveprime: ...`; every id of addendum §11 exactly |
| D2 | Order: after Rai'el, BEFORE Benedick (`..., 'deckard', 'rael', 'daveprime', 'benedick'` in `UI.HERO_ORDER` and the renderer's fallback, LAYOUT's); manifests as in the table above |
| D3 | Campfire seat `[2, 6]` (fallbacks `[1, 6]`, `[0, 5]`), Dave index 23, Benedick index 24 (still last, still `[4, 6]`); C2-lite: Benedick's seat keyed by id, a fixed ordered SPARE list (`[1, 6]`, `[0, 5]`, `[6, 4]`, `[3, 6]`) for heroes past the hand-placed list; the path queue is deferred to hero 30 |
| D4 | ONE engine piece, `Act.dismiss`, landed here as a named block with its §5 line and suite (green: no fallback); the hero file still feature-detects and its suite runs once with it stubbed away; never `Act.kill` for a Dave; no other engine change |
| D5 | The landing rule (below) |
| D6 | The widenings (above) and the count pins (below) |
| D7 | Name words need no fix: "Dave Prime" splits into `Dave`, `Prime`; **"prime" stays lower case unless it names him**; an all-caps "DAVE" names nobody; "Davimoto" / "Stepdave" do not match `\bDave\b`, so every roast / named line for Dave Prime contains "Dave" or "Prime"; `HERO_NAMES.daveprime = 'Dave'` (VOICE); the integrator adds `EXTRA_WORDS = { daveprime: ['Dave'] }` to the pronoun sweep (never a rebuild from engine name words) |
| D8 | Pronouns: Dave Prime `he`; Davimoto and Stepdave `it` with pronoun-free own texts; **no sentence in any text that names Davimoto or Stepdave carries he / him / his / she / her**; allies and foes in his texts "an ally" / "a foe" / "it"; the Daves' own barks first person; no SHE list changes |
| D9 | Healing: Bring It In (`lift:daveprime`), on a turn BOTH Daves strike: 4 HP (6 with the Big Carton of Milk), once a turn, self only, `DD.Act.heal(u, u, n, { via: 'lift:daveprime' })` behind an `active()` check; a 0 heal does not spend the turn; Davalanche! counts as both when Stepdave trips at least one foe; an echoed call adds no second heal; Bring It In is the ONLY HP gain of Dave Prime; the D9 guard in the hero suite |
| D10 | His numbers may move both ways until v3.6 ships, one step at a time, inside addendum §22's knob list; none of the 24 shipped heroes changes; the queued fairness pass is NOT done here |
| D11 | Skeleton foes meet Dave Prime: `DD.DavePrime.SKEL` in his file, F lines barked on the foe, D lines on him, `DD.rng` < 0.7 once a fight at his first turn start, never while simulating, `setCosmetic(false)` silences it, no gameplay effect; the skeleton foes' files are never edited. **No `undead` / `skeleton` tag on the hero or the summons** (decision: a tag would make him a target of every undead-reading rule and joke; he reads as a hero) |
| D12 | None of the 24 shipped heroes' files changes; the FROZEN-LOUD checks (Biz's / Gus's swap-opener checks, every frozen RESERVED / TEXT_ONLY list, the registry-wide `sim=1` suites) bind HIS content |
| D13 | One writer at a time for DESIGN and ARCHITECTURE: the contract pasted (this wave); the hero owner writes "DESIGN §6 brief (h25)" blocks in his notes; the integrator re-syncs; BAL updates number quotes; QA fixers fix text |
| D14 | Deferred optional requests (each ships without): the campfire path queue (hero 30+), P3 dense cards, a HUD filter for `dismissed` units (only if QA sees a summon card flash; check (j) below says dead units are already skipped), a headless-flight render flag for Heads Up!, a shield reaction push, new sounds |
| D15 | The 25+ layout (H25-LAYOUT): party select "the sixes scroll" (`n >= 21`, class `scrolls` for `n > 24`), the Hall grid scrolls past 24, the recruit pick scrolls past 20 options; one `UI.scrollHint(box)` helper; proofs with padded counts; the literal-24 pins become relative |
| D16 | Release v3.6; README (integrator): a `**Version 3.6:**` line, the older lines word for word, "pick 4 of 25", "Twenty-five heroes", Dave Prime "with Davimoto and Stepdave" before Benedick; no act-4 word |
| D17 | **THE ONE-SHOT GUARD** (below) |
| D18 | Sim kit counters (below) |
| D19 | **Quests and Blessings need no shared code** (below) |
| D20 | Machine: at most 2 agents at once, at most 2 headless Chromes machine-wide (`.tmp/locks/max` = 2, never raised), one Chrome run at a time per agent, never `&`, sims at most 100 seeds a page, never the browser pane, every URL `debug=1`, never `sound=1`, Chrome only through `tools/test.sh` / `shot.sh` / `sim.sh` (scratch harnesses source `tools/chrome_slot.sh`) |

### D17: the one-shot summon decision
A Dave exists ONLY inside the skill that calls it: it appears (its dash / shamble is its "move"), strikes ONCE with Dave
Prime as the damage source, and leaves through `DD.Act.dismiss` before the skill returns, `finally`-guarded even if a hook
throws. It is never alive at a turn start; never selectable, steerable, targetable, buffable or provokable; never holds a
job; never gets a turn-order chip; never fires a death hook (no "defeated" log, no `onAllyDeath` / `onAnyDeath`, Revenge
Arc 0). The dismissed unit stays in `s.units` (the `hero.summons` scan needs it). **Never `Act.kill`**; never killed by a
reaction either: both summon defs carry a silent damage-zeroing `modifyFinalDamage` hook (addendum §5.5), pinned with a
fixture foe that explodes when hit. No persistent-summon mechanics (no AP, no upkeep, no HP to protect). The kit counter
`lingered` must read 0 in every fight (his suite, the reviewer, the gate).

### D19: the Proud Pet Parent rule (and the other quest / Blessing readers)
"Nothing may make his text lie." A Dave strike IS his damage: Dorkhai's A Day's Work counts it; a Guild Seal adds +1 to
each, as to every hero skill hit; Dead or Alive is met by a Dave kill; Pest Control pays for Stepdave III's Root. The
Daves never hold a job (`jobRefusal` refuses summons; never active at a turn start). Priscilla's errands read kills
credited to him (A Pair of Femurs counts FOES only). **Proud Pet Parent is made honest in HIS file** (`adopt` on arrival
+ the `dave` multiplier, addendum §5.6); `passives.js` is never edited. Dog Treats stay true (no Dave at a turn start).
Every desc states a base number "to a foe" and never a total. The integrator's h25 cross-hero suite pins each.

### The swap-opener rule
His `swap` barks (3 lines with `{ally}`, naming no hero) use openers NO registered hero uses (the addendum's "Rattle
rattle", "Clickety-clack", "Elbows in"), asserted against EVERY hero's `swap` lines in his suite, as Biz's and Gus's
frozen suites do (`hero_biz.js` ~1772, `hero_gus.js` ~1513: avoid "quick reshuffle", "budge up", "you first"). Those
frozen checks bind his content; their files never change (D12).

## The landing rule (D5) and every owner's grant

Wave 0 (this file) -> `h25:review-contract` -> wave 1 `h25:layout`, `h25:voice` (parallel) -> wave 2 `h25:hero-daveprime`
(after layout AND voice returned) -> `review:shared`, `review:daveprime` -> `h25:integrate` -> `h25:balance` ->
`h25:audit` -> QA lenses -> fixers -> `h25:gate`. VOICE lands his pools, named line and event **from day one** (the
suites read the registry: a hero that registers without them fails LOUDLY). LAYOUT lands the order, the seat and the 25+
layouts proven with PADDED cards (25-31) before he registers. The integrator adds `daveprime` to `ALL` / `REAL` **LAST**
(an id in `ALL` before the hero registers silently skips about ten suites, `integration.js` ~28-29), empties
`PENDING_HEROES` and `PENDING_NAMED`, and sets the roster log to 25.

Exact grants are the rows of ARCHITECTURE §1's h25 table:
- **contract** (this wave): the files above, including the two named blocks (`Act.dismiss`, "engine: dismiss (h25)").
- **H25-LAYOUT**: `js/ui/ui.js` (`UI.HERO_ORDER`, `UI.scrollHint`, the `UI.choice` scroll class only),
  `js/ui/screens/party_select.js`, `js/ui/screens/hall.js`, `css/style.css` (roster ~799-820, Hall ~1531-1558,
  choice-list ~1302-1313 + comments), `js/render/renderer.js` (`TITLE_SLOTS`, the id-keyed Benedick seat, the spare-seat
  list, the fallback `HERO_ORDER` only), `tests/ui_tests.js`, `tests/render_tests.js`, `docs/notes/ui-v2.md`,
  `docs/notes/render-world.md`.
- **H25-VOICE**: `js/data/svammiel_lines.js` (`HEROES.daveprime`), `js/data/bosses/svammiel.js` (one `barks.named` line),
  `js/data/bosses/goats.js` (DISS / CLOSE / BACK `daveprime`, optional BANTER), `js/data/events.js`
  (`ev_dav_gloomy_crypt` + the pronoun comment), `js/data/bosses/{galbraith,coven,gardener,league}.js` (one optional
  named line each), `js/data/narrator.js` (verify only), the lists in
  `tests/content/{svammiel_lines,narrative,boss_goats,boss_svammiel,boss_gardener,boss_galbraith,boss_coven,boss_league}.js`
  (never the contract's ROSTER / COUNT_WORDS / CONSTRUCTS lines), `docs/notes/narrative.md`.
- **HERO-DAVEPRIME**: his three files (replacing the stubs) and `.tmp/h25/harness/daveprime/`.
- **Reviewers**: `review-contract` the contract's files; `review:shared` the layout and voice files + the sim kit row and
  the `docs_tests.js` check; `review:daveprime` his three files.
- **Integrator**: `tests/content/integration.js` (`ALL`, `CONSTRUCTS` verify, `PENDING_HEROES = []`, the roster log, the
  sweep's `EXTRA_WORDS`, the 5th determinism party, `NEW`, the forget-rule twin, the h25 cross-hero suite),
  `tests/content/shared.js` (`REAL`, `HERO_PREFIX`), `tests/content/boss_svammiel.js` (`PENDING_NAMED = []`),
  `tests/content/kit.js` (`OPT_OUT` verify only), `tests/sim/sim.js` (verify), `README.md`, `docs/DESIGN.md`,
  `docs/ARCHITECTURE.md` (§1 and the count sentence), `docs/notes/h25-digest.md`.
- **BAL** / **audit**: `js/data/balance.js`, `tests/balance_tests.js`, the numbers and AutoPlay terms only in his file
  (+ the suite's number asserts and sim bands), DESIGN §5 quotes and his brief's numbers, `docs/notes/balance.md`.
- **QA**: read-only (`.tmp/h25/qa/<lens>/`); fixers by cluster; the gate any file for a blocker.

READY lines each owner writes when done: `READY: h25 voice pools` in `docs/notes/narrative.md`; `READY: h25 layout` in
`docs/notes/ui-v2.md` (and an "h25" section in `docs/notes/render-world.md`).

## D18: the `DD.DavePrime.stats(cs)` fields (the hero owner may add fields, never rename)

General: `stats(cs)` is pure and JSON-safe; counters live in `u.data.dav.kit`; REAL fights only (never counted while
`Act.simulating`); no RNG; no gameplay code reads them. The sim reads them generically (`readKits`); an extra field is
printed in the means line automatically.

| Field | Exact definition |
|---|---|
| `turns` | his turns in the fight (turn starts while active) |
| `draws` | Davimoto calls resolved (a Dave arrived and struck; echoes included) |
| `trips` | Stepdave calls resolved (echoes included) |
| `drawReady` | Dave Prime's turns that STARTED with Davimoto, Draw! in a slot, off cooldown, and a foe within its range that has a landing tile ("ready and useful") |
| `tripReady` | the same for Stepdave, No! |
| `drawUsedReady` | of the `drawReady` turns, the ones on which Dave Prime called Davimoto |
| `tripUsedReady` | of the `tripReady` turns, the ones on which Dave Prime called Stepdave |
| `readyIdle` | ready-and-useful calls left unused at his turn end, both calls summed |
| `refusedRoom` | his turns a call was off cooldown with a foe in range but no landing tile |
| `cut` | damage dealt by Davimoto strikes |
| `tripped` | damage dealt by Stepdave strikes |
| `ownDmg` | damage dealt by his other hits (sword, shield, skull, Davalanche!) |
| `doubles` | his turns on which both Daves struck |
| `heals` | Bring It In fires with healed > 0 |
| `healHp` | HP healed by Bring It In |
| `beamBonus` | damage that Beaming added |
| `huddles` | Huddle Up! casts |
| `huddled` | holders given Huddled (him and allies, summed over casts) |
| `halved` | HP saved by Huddled |
| `sig` | Davalanche! casts |
| `chats` | Dave Group Chat resets |
| `lingered` | a Dave still active after his skill resolved; **MUST be 0** |
| `allyHarm` | HP lost by any non-foe from his sources, Boop's generic push bump excepted; **MUST be 0** |
| `boopBump` | HP an ally lost to Shield Boop's generic push bump, reported apart |

`KIT_STATS.daveprime = { mod: 'DavePrime', cols: [...] }` lists them in this order; `KIT_WITH` gains `draws`, `trips`,
`doubles`, `lingered`. **Derived** (`kitDerived`): Davimoto use-when-ready = `drawUsedReady / drawReady`; Stepdave
use-when-ready = `tripUsedReady / tripReady`; Davimoto, Stepdave and doubles a fight; Dave share of his damage =
`(cut + tripped) / (cut + tripped + ownDmg)`; Bring It In fires and HP a fight; ready calls idle a fight; refused for room a
fight; HP saved by Huddled a fight; "fights with lingered > 0: N" and "fights with allyHarm > 0: N", each followed by
"(MUST BE 0)" when N > 0. Pinned by the docs suite "sim: hero kit counters - Dave Prime (h25)" on a fake module.

## The build-time checks (plan D4), opened in the code at HEAD 321457a

| | Check | Result |
|---|---|---|
| (a) | `Act.summon` with `opts.name` and no `names` draws no `state.rng`; `noFx`, `noHooks` as addendum §5.2 | **confirmed.** With `opts.name` the name roll is skipped. `Combat.noteArrival` returns early for an owned summon (`turnOwnerOf`), so no initiative roll. `noFx` only inits `vis`; `noHooks` skips `arrive`'s `onCombatStart`. `FX.sound('summon')` and the 0.6 spawn bark still play (cosmetic, `DD.rng`). The engine suite pins "rng state unchanged" |
| (b) | `place()` never falls back to `nearestFree` when the landing tile is free | **confirmed.** Caveat: it tests the tile with the summon's own flags, so the Dave defs carry no flags that would change it |
| (c) | a unit summoned and removed inside ONE execute is still drawn through its arrive / jump / lunge / death FX in order | **confirmed.** The renderer draws by `vis.alpha` (`renderer.js` `collectUnits` ~2861) and only the death event's `applyEnd` sets alpha 0, so the queue plays the sequence. Caveat for the hero owner: with `noFx` the Dave shows at its landing tile from the call until its jump event starts (start the call's FX first) |
| (d) | `FX.death` `'fall'` outside a pit draws the shrink-and-sink | **confirmed** (`fx_render.js` ~2153; its sound is `'fall'`) |
| (e) | `DD.FX.jump(o, from, to)` works on a just-summoned `noFx` unit | **confirmed** (`vis` exists) |
| (f) | `stacking: 'stack'` refreshes `turns` on `addStatus` | **confirmed**: stacks add (capped) and turns become max(old, new); `fresh` is re-set in the owner's phase (`actions.js` ~538-546) |
| (g) | `onSkillUsed` fires after attacks of opportunity and object hits | **confirmed** (`combat.js` ~1806-1823: after execute, after object hits via `ctx.objectHit`, and AoO goes through `Combat.resolveSkill`) |
| (h) | object aims never ask `canTarget`; `filter: 'ally'` excludes self | **confirmed** (`targeting.js` `aimsAtObjects`; the ally filter is `!foe && u !== user`) |
| (i) | `Act.setCooldown` and `Act.touch` exist | **confirmed** (`Act.touch` = `bump`, `actions.js` ~42; `Act.setCooldown` ~388) |
| (j) | the HUD's party column skips dead summons | **confirmed** (`combat_hud.js` ~145 filters `!u.dead`; a dismissed unit is dead). D14's HUD request stays only for a QA-seen flash |
| (k) | the 🫂 emoji is unused by any status chip | **confirmed** |
| (l) | Revenge Arc reacts only through `die()` | **confirmed** (`onAllyDeath` fires only in `die()`, `actions.js` ~974; `onAnyDeath` ~977-978). The engine suite pins RA 0 Block on a dismiss and +3 on a kill |
| (m) | `requires: REQ.summoner` reads `def.summons.length > 0` (or a `kind: 'summon'` skill) | **confirmed** (`passives.js` ~171) |

No fallback is needed for any item.

## `Act.dismiss` (D4): landed, green

`DD.Act.dismiss(unit, { fx, text, log }) -> bool` (`js/engine/actions.js`, the h25 grant block right after `Act.kill`;
ARCHITECTURE §5.4 / §5.5): marks the unit `dead`, `fled`, `dismissed`, HP 0, Block 0; cancels its wind-up
(`windup:cancel`, reason `'dismissed'`); `FX.death(unit, { cause: opts.fx || 'flee' })`; optional floating text and log;
emits `unit:dismissed` (never `unit:died`); `Combat.checkEnd()`. No "defeated" log, no `onDeath` / `onKill` /
`onAllyDeath` / `onAnyDeath`, no stats, no hype, no RNG; the unit stays in `s.units`. Returns false for null or an
already-dead unit. The suite "engine: dismiss (h25)" (30 assertions) pins all of it, with `Act.kill` as the positive
control, a dry run that summons and dismisses giving an EMPTY diff (the summon-only control shows `spawned = 1`), and
`checkEnd` (a summon leaving with a foe up ends nothing; the last foe killed while the summon stands, then the dismiss,
gives victory exactly once; dismissing the last foe gives victory). The fallback (an in-file quiet `vanish`) is NOT
needed; the hero file still feature-detects (D4).

## Count pins

**Removed for good (hero 26 needs no edit here):**
- `boss_svammiel.js`: the literal `ROSTER24` list is gone. The roster check is the REGISTRY form: `===` when every hero
  file in `DD_MANIFEST` (`js/data/heroes/<id>.js`, file name = id) is registered and no `realHeroIds()` id is in
  `PENDING_NAMED = ['daveprime']`, else `>=` (the h25 integrator empties `PENDING_NAMED`).
- `COUNT_WORDS` (both copies) cover twenty to thirty-nine: `twenty(?:-(?:one|...|nine))?|thirty(?:-(?:one|...|nine))?`.
  Proof `.tmp/h25/contract/countwords.{html,sh,txt}`: PASS ("twenty-five heroes", "thirty heroes", "Twenty-seven
  doors", "thirty-one toys", "twenty-nine favourites", "thirty-nine lanes" caught); a superset of the old regex (96 old
  matches, 0 missed). Note: the old regex already caught "twenty-five" through the `\b` before "five".
- `integration.js`: the construct own-skill floor is the map `CONSTRUCT_MIN_SKILLS = { rael: 1, daveprime: 0 }`, default
  2; `CONSTRUCTS.daveprime = ['dav_davimoto', 'dav_stepdave']` (keyed: harmless before he registers);
  `PENDING_HEROES = ['daveprime']` (the integrator empties it).

**Remaining 24-pins and their owners** (grep of `24\b` / `twenty-four` / `ROSTER24` / `last eight` under `tests/` and
DESIGN):
- **H25-LAYOUT**: `tests/render_tests.js` ~3088 (tail), ~3145 and ~3201 (`O.length, 24`), ~3218 (`indexOf('benedick')`
  23); `tests/ui_tests.js` ~1513, ~1627 (`n <= 24`), ~1649-1654 (`N >= 21 && N <= 24`); the comments in
  `party_select.js`, `hall.js`, `style.css`.
- **Integrator**: `integration.js` ~54 (roster log "24 with the full h23 content"); `README.md` ~25 "Twenty-four heroes",
  ~38 "pick 4 of 24".
- DESIGN §1 / §2 history sentences ("h23: ... make twenty-four") and ARCHITECTURE ~142-149 (the h23 rows) are history
  and stay.

## Tests (this wave)

- `tools/test.sh "suite=core: V3 manifests"`: PASS (the h25 twin 8 assertions; the h19 / h21 / h23 twins unchanged).
- `"suite=engine: dismiss"`: PASS, 30 assertions. `"suite=engine: name words"`: unchanged, PASS.
- `"suite=boss_svammiel&isolate=svammiel,heroes/"`: PASS.
- `"suite=svammiel_lines"`: PASS without isolate (14 suites, 6585 assertions). With `isolate=svammiel,heroes/` 3 asserts
  fail that are PRE-EXISTING isolation artifacts (no villain / goats files load: `rap_back_rasma` has lines; "20 lines
  for the two checked"; "20 villain lines..."); none touches the contract's lines.
- `"suite=narrative&isolate=events,narrator,narrative,heroes/"`: PASS (the isolated page warns "Encounter.build: missing
  encounter definition": pre-existing, isolation only).
- `"suite=sim: hero kit counters"`: PASS, all 3 kit suites (34 assertions).
- `"suite=integration"`: PASS (the constructs check keyed, the floor map).
- Full run and sanity sim: see Results.

## Results

- ONE full `bash tools/test.sh` (Dec 4-5, `.tmp/h25/contract/full.txt`): **PASS, 1583 suites, 199962 assertions, 0
  failures**; no swallowed "Error in" line; the only `warnings:` lines are the long-standing deliberate ones (content
  advisories, the junk-encounter fixtures, `newRun` with no heroes).
- `"suite=boss_svammiel&isolate=svammiel,heroes/"` (`.tmp/h25/contract/svam_iso.txt`): PASS, 26 suites, 762 assertions
  (the registry form takes `>=` on the isolated page and while `daveprime` is pending).
- Sanity sim `bash tools/sim.sh "debug=1&raw=1&seeds=50&from=300000" .tmp/h25/contract/sanity.txt`: exit 0,
  `== errors (0)`, `== DD.warn lines (0 distinct)`. The hero kit section prints only the shipped Deckard and Rai'el rows:
  there is **no Dave Prime row** (`DD.DavePrime` is absent, so nothing is recorded or printed, as the fake-module suite's
  "no module" case pins with "none").

## Deviations

- `boss_svammiel.js`: the registry form reads the hero FILE NAMES in `DD_MANIFEST` (`js/data/heroes/<id>.js`) besides
  `realHeroIds()`, because `realHeroIds()` alone cannot tell an isolated run (some hero files filtered out) from a full
  one; the plan's form named only `realHeroIds()` + `PENDING_NAMED`.
- ARCHITECTURE §5.5 also gained the `unit:dismissed` event line (the plan asked only for the §5 `Act.dismiss` line).
- DESIGN: the §6 brief is pasted verbatim, so its line "**6.1 overlaps**: section 10 of the addendum. **Reserved
  names**: section 11." refers to the addendum; the matching DESIGN text is the §6.1 "Dave Prime (h25)" bullet and the
  §6 reserved-names sentence (the integrator may re-word the pointer when re-syncing). **Review (h25:review-contract):**
  the brief now opens with the line every h19-h23 brief carries ("h25, the 25th hero (the user, Dec 4; normative spec
  `.tmp/h25/addendum-daveprime.md`, "the addendum" below). Available from the start."), so the pointer names a real
  file; the brief's own text is still addendum §25 word for word.

## Requests

None. (Every edit was inside the contract's files and named blocks.)

## Review (`h25:review-contract`, Dec 5, on 321457a + the wave-0 tree)

- **Ownership.** Every new file has one writer at a time in ARCHITECTURE §1's h25 table (the stubs: contract, then
  HERO-DAVEPRIME; `h25-contract.md`: contract; `h25-digest.md`: integrator; `.tmp/h25/release-notes.md`: the gate).
  Shared files are granted as blocks (LAYOUT's `ui.js` / `renderer.js` / `style.css` blocks, VOICE's entries and lists,
  the contract's named blocks and widenings, the integrator's lists); the renderer range ~4866-4990 holds `TITLE_SLOTS`
  (4876), the fallback `HERO_ORDER` (4889) and the seat code (4954-4990).
- **Manifests.** `daveprime.js` right after `rael.js`, `hero_daveprime.js` right after `hero_rael.js` (D2); the h25 core
  twin passes.
- **`Act.dismiss`** is addendum §5.3 word for word. Mutation proof (scratch `.tmp/h25/review/{mut.html,mutate.js,run.sh}`,
  the real file never changed; the mutant replaces `DD.Act.dismiss` at load time): unmutated 30/30 PASS; `die()` instead
  (`Act.kill`) FAILS 12 assertions, among them "Revenge Arc on an ally: 0 Block — expected 0, got 3" and "no
  \"defeated\" log line (Pup is defeated!)"; dropping `checkEnd` FAILS 1; keeping the wind-up FAILS 1.
- **Build-time checks re-opened**: (c) confirmed (`collectUnits` skips only `vis.alpha <= 0.01`; `arrive` with `noFx`
  sets alpha 1; only the queued `death` event's `applyEnd` sets alpha 0; `syncAll` runs only while `!FX.busy()`, so the
  dead Dave is drawn through its queued FX); (a) confirmed (`newSummonUnit` skips the `names` roll when `opts.name` is
  set; `noteArrival` returns at `turnOwnerOf`; the engine suite pins the rng state); (b) confirmed (`place` returns the
  asked tile when `isFree` with the unit's own flags and not a drop); (j) confirmed (`combat_hud.js` `partyUnits`
  filters `!u.dead`); (l) confirmed (`onAllyDeath` / `onAnyDeath` fire only in `die()`, `actions.js` ~974-978).
- **Widenings / sim**: the registry-form roster, `PENDING_HEROES`, `CONSTRUCTS` + `CONSTRUCT_MIN_SKILLS`, both
  `COUNT_WORDS`, `WORN`, `KIT_STATS.daveprime` (the 24 D18 fields in order), `KIT_WITH` and the `kitDerived` branch match
  D6 / D18. The registry form's file-name read is sound: the 24 shipped hero files are named by their ids (the old
  `ROSTER24` list was exactly those file names and its `===` branch ran).
- **24-pins**: grep under `tests/` finds only unrelated numbers, the one-breath word caps (`<= 24` words), the
  `shortName <= 24` caps and LAYOUT's own pins (`render_tests.js` 3145 / 3201, `ui_tests.js` 1627 / 1649-1650) plus the
  integrator's roster log (`integration.js` ~54).
- **Pronouns**: no sentence of DESIGN / ARCHITECTURE that names Davimoto or Stepdave carries a gendered pronoun (perl
  sentence sweep); this note's D7 / D9 / D18 lines now say "Dave Prime" where they said "him" / "his" / "he" beside a Dave.
- **Runs**: ONE full `bash tools/test.sh` PASS, 1583 suites, 199962 assertions, 0 failures, 0 "Error in"; sanity sim
  `from=301800 seeds=50` exit 0, `== errors (0)`, `== DD.warn lines (0 distinct)`.
