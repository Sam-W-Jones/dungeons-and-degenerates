READY: quests grants
READY: quests API

# QUESTS — `DD.Quests`, the one quest piece (h21)

Owner: QUESTS (`h21:quests`, wave 1, Nov 24; then `h21:quests-grants`). Spec (normative): `.tmp/h21/addendum-quests.md`;
plan `.tmp/h21/plan.md` §1.2 (D4, D13, D14); contract `docs/notes/h21-contract.md`; ARCHITECTURE §3.3 (`quest` flag),
§3.14, §5.7, §5.12, §8.3, §10.3; DESIGN §4.7.

The piece only **tracks, dispatches, shows, prices and reports**. Every verb, condition and reward stays in the hero's own
file (Priscilla's sidequests, Master Dorkhai's jobs). Nothing in the piece names a hero; it draws no RNG; it keeps no
module-level per-fight state; nothing outlives a fight.

## Files and run commands
- `js/engine/quests.js`: the piece. It **assigns** `DD.Quests = { stub: false, … }` over core's stand-in. It loads in the engine block after
  `cameo.js` and before `autoplay.js`, so it always loads, isolated runs included. It edits no other engine file.
- `tests/quests_tests.js`: suites `quests: …` 1-12 (addendum-quests §15.1), with suite-local test kinds `qst_t_kill`,
  `qst_t_work`, `qst_t_stand` (+ `qst_t_spy`, `qst_t_boom`, `qst_t_end`, `qst_t_many`, `qst_t_plainmark`), owner `'test'`,
  and a test reward status `qst_t_star` (`quest: 'reward'`). All of them are deleted when their suite ends.
- `tools/test.sh "suite=quests:&isolate=quests"`: keep the colon. A bare `quests` also runs the "v2 requests" / "engine requests" suites.
- Sanity sim: `bash tools/sim.sh "debug=1&raw=1&seeds=50&from=90950"`.

## The record (`state.data.quests`, plain data)
`{ seq, list, ended, since, round, uptime, tally }`. `seq` is the uid counter (`'q' + ++seq`; a dry run counts on its
copy, so a preview's record has the uid the real one will get). `list` holds every record of the fight in start order;
closed records stay. `ended` is the fight-end pass's result. `since` is the round of the first record. `round` is the last
round `onRoundStart` was dispatched for. `uptime` is `unitId → { def, turns, held: { statusId: n } }` (real only).
`tally` is `'owner.key' → n` (real only).
A record has exactly the fields of addendum-quests §4: `uid, kind, source, giverId, holder, subject, name, icon, need,
have, pay, status, stuck, claimant, round0, doneRound, closedRound, how, data`. `claimant` is a unit id, and `how` is a
string or null.

## The API (one line each)
- `start(s, spec)` → record | null. `spec = { kind, holder, subject, giverId, need = 1, pay = 1, data, name?, icon? }`.
  Units or ids both work. An unknown kind gives `DD.warn` and returns null. A public kind's holder is always null. The
  first start adds the rule. Then `onStart`, `stuck`, the overlays, and `quest:start` (real only). No bark, no RNG.
- `announce(q)` → bool. Real only. The holder's `quest_given` bark (60%, `DD.rng` through `maybeBark`) plays only when
  `giverId` is set, the holder is an active hero other than the giver, and its def has the key. It returns true if a
  bark played.
- `progress(q, n, how, by)` → bool. Open records only; `have = max(0, have + n)`; `quest:progress`. At `have >= need > 0`
  it calls `complete(q, by ?? holder, how)` and returns true when that completed.
- `complete(q, by, how)` → bool. Open records only. It sets **status 'done', `claimant` (`ownerOf(by)`), `doneRound` and
  `how` FIRST**, then `kind.onDone(q, s, claimantUnit, how)` in the same hook. In a real fight, the claimant's
  `quest_done` bark (50%) plays when the giver is someone else and the def has the key, and `quest:done` fires.
- `close(q, status, how)` → bool. Open records only. `status` must be `failed | expired | void | withdrawn | over`; any
  other value gives `DD.warn` and changes nothing. Then `kind.onClose(q, s, status)` and `quest:closed` (real only).
- `closeAll(s, filter, status, how)` → n.
- `list(s, filter | predicate)`. The filter fields `{ open, status, kind, owner, source, holder, subject, giverId,
  claimant }` are ANDed, and units or ids both work.
- `holding(s, unitId, source?)`, `pinnedOn(s, unitId)`, `byUid(s, uid)`, `anyOpen(s)`: cheap lookups.
- `unit(s, id)`: the unit in THAT state (an id or a unit). `ownerOf(u, s)`: a summon's owner by `ownerId`, else the unit.
- `roundsLeft(s)`: §10.1 (the clock `ROUNDS`, plus the foe-HP term from round 2).
- `rows(s)` / `rowOf(q, s)`: the tracker's model (pure; see "Rows" below).
- `marksOf(unit, s)`: at most 2 head marks and 1 feet mark (pure, cached per `s.mutations`). `drawMarks(g, t, o)` is the
  overlay painter.
- `diff(real, sim)`, `gainOf(real, sim, actor)`, `endValue(unit, x, y)`: §10.3-10.4 (pure, `DD.safe` around each kind
  call, non-finite values count as 0).
- `tally(s, key, n = 1)` → the new total (real only; a dry run returns the current value unchanged). `report(s)`: §11.2
  (pure, JSON-safe).
- `kind(id)`: an alias of `DD.getQuestKind`. `registerKind(def)` is the Q0 fallback only (the same map).
- Constants: `ROUNDS { normal: 5.5, elite: 7, boss: 9.5 }` (BAL's knob), `STATUSES` (7), `HOOKS` (the 10 dispatched),
  `RULE_ID 'qst_board'`, `OVERLAY_ID 'qst_marks'`.

## Dispatch and the fight-end pass
- **The first `start` adds the rule `qst_board`** (through `DD.Act.addRule` when `s` is the live state, otherwise pushed
  onto `s.rules`). Its fields are `silent: true`, `turns: -1`, `tracker: true`, `icon '📋'`, a STRING `name`
  `📋 Quests (n open)` and a STRING `desc` with one line per row (`icon who · task · progress`, joined with `\n`; `No
  quests.` when there are no rows). Both strings are rewritten after every change. Until H1 lands, the rule's chip IS the
  tracker.
- **The rule's hooks** (shared functions, so the copies share them like every rule's):
  - one dispatch each: `onAnyDeath(null, dead, d)` (via `fireRules`), `onTakeDamage(d)` (never `onDealDamage`),
    `onHealed`, `onStatusApplied`, `onStatusRemoved`, `onDowned`, `onTurnStart`, `onTurnEnd`, `onSkillUsed(ctx)` (kinds
    get `(q, s, ctx.user, ctx)`);
  - `onRoundStart`: deduped on `qs.round`, because `fireAll` calls it once per active unit;
  - `onCombatEnd`: the fight-end pass, deduped on `qs.ended`;
  - `onObjectDestroyed`: dispatched only if RULES ever fires it (Q5 is deferred).
- **§6.2 dispatch rules**:
  - each event reaches each OPEN record once, in start order, over a snapshot taken when the event arrives;
  - status is re-checked before every call, so a record closed earlier in the pass is skipped, and one started in the
    pass waits for the next event;
  - every kind call goes through `DD.safe('quest <kind> <hook>', …)` with `this` = the kind def;
  - after every dispatched event the piece runs `refresh(s)`.
- **`refresh(s)`**: `q.stuck = !!kind.stuck(q, s)` for open records, bumping `s.mutations` when the flag flips. Then, not
  while simulating, the chip's name and desc and the `qst_marks` overlay on every unit a mark names. It also runs at every
  turn start, after every start / progress / complete / close, and on the copy in a dry run (stuck only).
- **The fight-end pass** (real only; never while `DD.Act.simulating`):
  - it runs once: `qs.ended = result`;
  - then `kind.onFightEnd(q, s, result)` for every open record in order;
  - then every record still open closes `over` (how `'fight end'`).
- **Uptime** (real only): at every turn start of a unit of kind `'hero'` once the fight has a record, after the kinds'
  `onTurnStart` and the refresh. It counts `turns++` and `held[id]++` for every status whose def has `quest: 'reward'`.
  Summons never count turns.

## Rows (the tracker model)
- **Which records**: `rows(s)` lists every open record plus every closed record whose kind has `keep: true`.
- **Order**: rows come grouped, sections in the order their first record started, and start order inside a section.
- **Fields**: `{ uid, kind, group: { key, title, sub, icon }, icon, who, short, color, text, progress, tone, stuck,
  status, holder, subject, mark }`.
  - `who`: the holder's name, or `Any ally` for a public notice.
  - `short`: `who` when it has ≤ 10 characters, else its last word.
  - `color`: the holder hero's colour (null for a public notice).
- **Defaults** (a kind's `row(q, s)` overrides `text` / `progress` / `icon` / `tone` / `mark`):
  - progress: pips `●○` when need ≤ 4 (plus ` have/need` when need > 1), else `have/need`;
  - a need-0 record shows `—` (grey), a stuck one `✗ can't finish` (grey);
  - closing labels: `✓ Done` (tone done), `✗ Failed` (bad), `Expired`, `VOID`, `Withdrawn`, `—` (grey).
- **Default group** (a kind without `group`): `{ key: source + ':' + (giverId | owner), title: "<owner hero>'s jobs" | "<owner
  hero>'s sidequest" }`.

## Marks
- **The overlay**: one entry `{ id: 'qst_marks', draw: drawMarks }` in `unit.overlays`, added once to every unit some open
  record marks (at start, at each turn start, after every event) and never removed. Once `marksOf` is empty it draws
  nothing.
- **Placement**: the head anchor is `g.head` (its top), else the height from `DD.Sprites.metrics(unit)` (divided by its
  scale), else 44, plus 8. Head marks are stacked 13 px apart; a feet mark sits at (0, 0).
- **Painting**: each mark is painted by its kind's `paintMark(g, t, mark, { x, y, unit, phase, bob })`, between
  `ctx.save()` and `restore()`, inside `DD.safe`. The motion is `bob = 1.5 sin(2.2 t + phase)`, where `phase` comes from
  a hash of the unit id.
- **Default painter**: a kind without `paintMark` gets a small pin (head) or ring (feet) in the mark's colour.
- **Never**: `g.text`, an emoji or `Math.random`. The piece draws only for a unit that is in the live combat state.
  Portraits never draw add-on overlays (ARCHITECTURE §7.3).

## The AutoPlay maths (pure; read by the grants run's A2 / A3)
- `roundsLeft(s)`: exactly as §10.1, but the upper clamp is the longest clock (9.5) rather than 9 (Deviations).
- `gainOf(real, sim, actor)`: exactly as §10.3. It skips stuck records and records whose holder is hostile to the actor.
  Records created in the copy add 0. A non-finite total counts as 0.
- `diff(real, sim)` → `[{ uid, kind, holder, from, to, done, status, created }]`.
- `endValue(unit, x, y)`: Σ `kind.endValue(q, s, unit, x, y)` over open, non-stuck records, in `DD.Combat.state`.
  1,000 calls on a 3-record fight take under 1 ms in suite 10.

## The report (`report(s)`, pure, JSON-safe)
`{ kind, round, result, records: [{ kind, owner, source, giver, holder, claimant (def ids or null), need, have, pay,
status, stuck, round0, doneRound, closedRound, how, extra }], uptime: { <defId>: { turns, held } }, tally }`. `extra`
keeps only the finite numbers from `kind.report(q, s)`. Summons fold into their owner. A fight without records gives
empty lists; with no state at all it returns null.

## What part 2 (`h21:quests-grants`) wires
1. **A1** (`js/engine/autoplay.js` `statusGain`, first line): `if (def.quest) return 0;`.
2. **A2** (`simGain`): `simGain += DD.Quests.gainOf(real, sim, actor)` (pure; call it while `DD.Combat.state === sim`).
3. **A3** (`restAt`): `restAt += DD.Quests.endValue(unit, x, y)` for ANY actor, read even when the actor's passive has
   no `autoplayEnd`, cached per decision as `ctx.restQ = DD.Quests.anyOpen(state)`.
4. **H1** (`js/ui/combat_hud.js`): the panel under the combat log, built once `DD.Quests.list(s).length`.
   - Rows come from `DD.Quests.rows(s)`, already ordered by section, so group them by `row.group.key` and take the
     section header from `row.group.title` / `.sub` / `.icon`.
   - Tones are `open | done | bad | grey`.
   - Use `DD.Quests.rowOf(q, s)` for the exit label of a closing row that is not kept: it disappears from `rows(s)` once
     closed, so keep the last uid set to animate it.
   - Read the tooltip from `kind.tip(q, s)`.
   - Remember the collapse in `DD.Storage 'hud'.questsCollapsed` and add the panel to `measureAvoid`.
   - For the re-render signature, `s.mutations` already moves on every record change; or join the rows.
5. **H2**: `ruleChips` skips a rule with `tracker: true` once the panel exists. The rule id is `DD.Quests.RULE_ID`.
6. **H3 / H4** (optional): badges from `DD.Quests.diff(real, sim)`; row hover focuses `row.subject || row.holder`.
7. **S1** (`tests/sim/sim.js`): in `fight()`, `if (DD.Quests && !DD.Quests.stub) { const rep = DD.Quests.report(cs); … }`.
   Then "== quests", "== quests per hero" (uptime `held[st] / turns` by def id) and "== quests extras" (records'
   `extra` and `tally`), plus raw `R qst.*` (§11.3).
8. **The harness** `.tmp/h21/harness/quests/{probe.html,run.sh}` (plan §1.2 (D)).
9. The API is frozen: any change goes under "Deviations" here and in the "ARCHITECTURE (h21)" block below.

## The grants (`h21:quests-grants`, Nov 24): what is wired, where
- **A1** `js/engine/autoplay.js` `statusGain`: `if (!def || def.quest) return 0;` (reward and mark alike).
- **A2** `simGain`, after the Hype term: `+= DD.Quests.gainOf(real, sim, actor)` through `DD.safe` while the decision's
  fight has an open record (`questsOn(ctx)`).
- **A3** `restAt`: the passive's `autoplayEnd` (when it has one) `+ DD.Quests.endValue(unit, x, y)` for ANY acting unit,
  through `DD.safe`; `questsOn(ctx)` caches `ctx.restQ = DD.Quests.anyOpen(state)` once per decision (makeCtx's
  `rest0` reads it first), so a fight without an open record pays nothing (suite "no record, no cost").
- **H1** `js/ui/combat_hud.js` (block "h21 quest tracker", the CSS block "h21: the quest tracker" at the end of the
  injected CSS): `buildQuests` / `renderQuests` / `placeQuests` / `questTip` / `questsModel`; `refreshView` renders it
  first; `measureAvoid` adds it; the tick re-places it every 250 ms; `quest:*` events mark the HUD dirty. The panel is
  hidden until `DD.Quests.list(s).length`, rebuilt only when its signature (rows, exits, fold, count) changes. A row
  that leaves `rows(s)` (closed, kind not `keep`) stays 1.2 s as an exit row with `rowOf(q, s)`'s label, at its old
  place in its section.
- **H2** `ruleChips` skips a rule with `tracker: true` while the panel is up (`questPanelOn()`, also in `renderTop`'s
  signature so the chip goes / comes back at once).
- **H4** row hover → `M.focusUi` + `applyFocus()`; click → `clickTracker(unit)`. **H3** not built (D14).
- **S1** `tests/sim/sim.js`: `fight()` reads `DD.Quests.report(cs)` after the per-hero stats (guarded, a throw goes to
  `G.errors`); `recordQuests` / `questLines` / `questRaw` (block "h21 quests (S1)"); `questLines()` runs right after
  `liftLines()` ("== conditional heals"); `questRaw(emit)` right after the heal tallies in `rawLines`.
- **Harness** `.tmp/h21/harness/quests/`: `run.sh` (sources `tools/chrome_slot.sh`; refuses a game query without
  `debug=1`; `SHOT=<png>` mode), `probe.html` (an iframe of `index.html?<q>` + `common.js` + `<script>.js`),
  `common.js` (setup: real mode once Priscilla and Master Dorkhai are registered with `pri_q_corpses` / `dor_q_work`,
  else a fixtures sandbox with look-alike kinds `qst_h_*` registered in that page only; `snap()`; `posts()`),
  `posts.js`, `progress.js` (`fail=1`, `exitAt=<ms>`). Without `screen=combat` the real mode builds a sandbox of the
  four (`fixtures=1` for the foes). Budget: 40000 ms (the game loads in ~10-25 s of virtual time).
  `SHOT=.tmp/h21/qa/quests/tracker_1024.png bash .tmp/h21/harness/quests/run.sh "q=debug%3D1%26fixtures%3D1%26screen%3Dcombat%26party%3Dpriscilla%2Cdorkhai%2Ckiri%2Cbetty%26encounter%3Dtest_a1_normal%26seed%3D3&script=posts" "" 40000 1024x640`
- **Tests**: `tests/autoplay_tests.js` (its own IIFE at the end) "autoplay: quests — A1 / A2 / A3 / no record, no cost";
  `tests/hud_tests.js` "hud: quests — …" ×4 and "hud: quests fit — …" (real page at the four sizes, before the last
  map-rotation suite); `tests/quests_tests.js` "quests: S1 - …" (the sim's sections and raw tallies through `DD_SIM`).

## DESIGN §4.7 (h21)
No change: the pasted §4.7 text matches what the piece does (the piece adds no player-visible rule of its own).

## ARCHITECTURE §3.14 / §5.12 / §5.7 / §8.3 / §10.3 (h21)
Differences from the pasted text, for the integrator to re-sync (D13):
- **§5.12, API additions**:
  - `drawMarks(g, t, o)`: the `qst_marks` overlay painter (addendum §9 names it; §5.12's list does not);
  - `stub: false`;
  - the constants `RULE_ID: 'qst_board'` and `OVERLAY_ID: 'qst_marks'`.
- **§5.12, `roundsLeft`**: clamped to [1, max(`ROUNDS`)] (9.5), not [1, 9], so round 1 of a boss fight reads 9.5 as §10.1's
  prose and suite 10 say.
- **§5.12, the rule**: `name` is `📋 Quests (n open)`; `desc` is one `icon who · task · progress` line per row, joined
  with `\n`. The rule also carries `onObjectDestroyed` (dispatched only if Q5 ever fires it); `HOOKS` stays the 10.
- **§5.12, `rows(s)`**: rows come ordered by section (first-start order). Each row carries `group: { key, title, sub, icon }`
  plus `kind`, `holder`, `subject`, `mark`. The default closing labels are `✓ Done`, `✗ Failed`, `Expired`, `VOID`,
  `Withdrawn` and `—`.
- **§5.12, `tally(s, key, n = 1)`**: returns the new total; in a dry run it returns the current value and changes nothing.
- **§5.12, events**: payloads are `{ uid, kind, quest }`, plus `{ n, how }` (progress), `{ claimant, how }` (done) and
  `{ status, how }` (closed).
- **§5.12, uptime**: counted for units of kind `'hero'` only; summons never count turns.
- **§3.14**: no difference. One additive convention for `tip(q, s)` (the grants run, H1): a line may be a string or
  `{ text, italic: true }`; the HUD also sets a string line in italics when it is a quoted note (`"…"` / `“…”`) or a
  signature (`— …`). Every line is escaped; the first line is the title.
- **§5.7** (grants run, A1-A3): as pasted, plus: the two quest terms are read only while the decision's fight has an
  OPEN record (`ctx.restQ = DD.Quests.anyOpen(state)`, read once per decision in `restAt`'s first call; `simGain` uses
  the same flag), each call through `DD.safe`, non-finite → 0. `DD.AutoPlay.restAt(unit, x, y)` (the public probe) now
  includes the quest term.
- **§8.3** (grants run, H1-H2, H4): as pasted, plus:
  - the panel is `div.hud-quests.panel.slim` (header `📋 Quests`, a count chip `n open`, the fold `▾` remembered in
    `DD.Storage 'hud'.questsCollapsed`); rows use `row.short` for the holder (the full name is in the tooltip);
  - `top` / `max-height` are set by the HUD from the log's box and the end panel / skill bar / Roll button below it in
    the same column (re-checked 4× a second, on the log's fold, on every refresh);
  - hovering a row focuses `row.subject ?? row.holder` (the inspect panel's unit focus, no FX); a click goes through
    the initiative tracker's click (selects a controllable ally, else pins the inspect panel);
  - `DD.HUD.quests()` → `{ shown, collapsed, count, sections: [{ key, title, sub, rows: [{ uid, icon, who, task,
    progress, tone, exit, text }] }] }` and `DD.HUD.questTip(uid)` → the row's tooltip HTML (tests, probes, console).
  - H3 (preview badges from `diff`) is not built (optional, plan D14): the reward chips and heal numbers previews
    already show are the fallback.
- **§10.3** (grants run, S1): as pasted, plus the raw denominators `R qst.hero.<defId>.fights` (fights the hero held or
  claimed one) and `R qst.x.<owner>._fights` (fights with a record or tally of that owner); per-kind rows by fight kind
  use the sim's labels (`normal`, `elite`, `miniboss`, `boss`). `DD_SIM.recordQuests(report, fightKind)` feeds one
  fight's report (tests).
- **§5.12, `complete(q, by, how)`** (review:quests, additive): a unit OBJECT handed as `by` is looked up by id in the
  state the call runs on first (`unit(s, by) || by`), so a kind that passes a unit from another state (the real one
  inside a dry run) still pays the copy's unit. No signature change.
- **§10.3** (review:quests, additive): "== quests per hero" adds one sub-row per fight kind (`regular` / `elite` / `mini`
  / `boss`) under a hero that held a reward at least once, for a kind with ≥ 20 hero turns started: the reward uptime
  of those turns (T9 reads the Gold Star in normal fights and the seals in boss fights). raw=1 adds
  `R qst.hero.<defId>.k.<fightKind>.turns` and `.held:<statusId>`.

## Results (`h21:quests`, Nov 24)
- `tools/test.sh "suite=quests:&isolate=quests"`: 12 suites, 221 assertions, 0 failures. `suite=core:&isolate=quests`:
  8 suites green. The core stand-in suite now logs that quests.js replaced it.
- Full `bash tools/test.sh`: 1432 suites, 180339 assertions, 0 failures, 0 swallowed "Error in" lines. This run included
  VOICE's and SEATS' in-progress files.
- Sanity sim `bash tools/sim.sh "debug=1&raw=1&seeds=50&from=90950"` (`.tmp/h21/quests/sanity_90950.txt`): 50 normal
  four-act runs with 20 heroes, 14 wins (28%, CI 17-42%), 655 fights, 0 timeouts, 0 errors, 0 `DD.warn`. No quest kind
  exists yet, so no fight has a record, `anyOpen` stays false and the piece adds nothing to a fight.

## Results (`h21:quests-grants`, Nov 24)
- `tools/test.sh "suite=autoplay: quests&isolate=quests"`: 4 suites, 27 assertions; `"suite=hud: quests&isolate=quests"`:
  5 suites, 88 assertions (the fit suite on the real page at 1024×640 / 1280×720 / 1600×900 / 1920×1080: all 8 rows
  visible at every size); `"suite=quests: S1&isolate=quests"`: 14 assertions. All green.
- Full `bash tools/test.sh` (`.tmp/h21/quests/grants_full_test.txt`): 1488 suites, 188016 assertions ok, 6 failures in
  2 suites, none from this run's files: "content: descriptions at every level" (`pri_gold_star` / `pri_labelled` desc is
  not a function: priscilla.js in progress, 4 swallowed "Error in status desc" lines) and "svammiel_lines: a run of start
  cameos never repeats a line" (a Priscilla cameo line twice: VOICE / HERO-PRISCILLA in progress). Every `quests:`,
  `autoplay: quests` and `hud: quests` suite passes with both heroes' in-progress kinds loaded.
- Check sim `bash tools/sim.sh "debug=1&raw=1&seeds=100&from=90800"` (`.tmp/h21/quests/grants_90800.txt`): 100 normal
  four-act runs, 22 heroes, 25 wins (25%, CI 18-34%), 1224 fights, 0 errors, 0 `DD.warn`, 0 stalls. "== quests" lists
  4 Dorkhai kinds and 10 Priscilla errands (fight-kind rows where n ≥ 20), "== quests per hero" 21 heroes
  (`pri_gold_star` 41% of her turns), "== quests extras" both owners; 366 `R qst.*` lines. These are in-progress kits:
  no balance reading.
- Shots (harness, real kinds, one Chrome at a time, each Read): `.tmp/h21/quests/shots/tracker_{1024,1280,1600,1920}.png`
  (posts at 1024 / 1280 / 1920; progress at 1600: the Gold Star row kept, the jobs gone after their exits). The panel
  sits under the log, clear of the end panel, the skill bar and the party cards at every size.

## Review (h21) — `review:quests`, Nov 24
Start check: HEAD aaa9a6c (v3.3), no h19 work in flight; request.md read at the start and again at the end (no new
answers). Checked by running code with BOTH real kits registered (Priscilla's 15 kinds, Master Dorkhai's 4).

**What was checked (and held)**
- **Dispatch**: one damage + death of a WANTED foe that is also her corpse target, with her errand, the bounty and A Day's
  Work open: every record heard `onTakeDamage` and `onAnyDeath` at most once, in start order (`q1 q2 q3`); a record
  closed earlier in the pass (A Day's Work, finished by the damage) is skipped for the death. No `state.rng` draw inside
  the `qst_board` hooks (the only draw of that kill is the engine's own enemy loot).
- **Status before `onDone`**, **the final kill**: her last corpse and a second bounty both complete on the fight's last
  death, before `checkEnd`; the pass ran once (`ended: 'victory'`), nothing open after it; both rewards on her (Gold Star,
  3 seals = the cap); the Admin Fee fired once that round (one `lift:dorkhai` +3, her biscuit the only other heal).
- **Dry runs**: `Targeting.simulate` of that kill — the copy shows her bag, the bounty paid to her, 2 seals and one fee;
  the real state is deep-equal after (records, rules, units with statuses / cooldowns / overlays, objects, stats,
  `mutations`, log, hype, RNG state).
- **The fight-end pass vs passives**: read in code — `finalize` fires `onCombatEnd` per non-dead unit with the rule last
  in each unit's sources, so the first unit's own passive runs before the pass. Her `cardDone` and his "Guild books"
  only READ records; her report card is written exactly once in either order (the `carded` flag).
- **ONE system**: no rule, record or quest state outside `DD.Quests` (her `u.data.pri` and his `u.data.dor` are
  per-unit bookkeeping: fee round, Hjalmar moments, turn marks). `quests.js` names no hero, draws no RNG of any kind.
- **Interplay 13.1-13.4** on real units: two rows for her in two sections (titles "Priscilla's sidequest" / "Master
  Dorkhai's jobs", subs "from her master" / "due at his next turn"); her down withdraws only his job, her sidequest stays
  open and keeps its row; a revive never reopens it; a hound's kill of a WANTED foe pays its owner (never the hound) and
  drops her specimen; Betty's kill of a WANTED corpse target: his leftovers heal, "Betty eats the WANTED poster. Payment
  stands.", the specimen drops "(Nibbled)" and still counts.
- **Marks**: Dorkhai's notice / WANTED / client ring + pennant and her acorn on a humanoid, Phat Gus, Benedick (snail,
  shell, dragon) and Pebbles at yaw 0-315 step 45, 37.5 and 200: drawn every time, no `g.text`, no `Math.random`, no
  `DD.safe` warning. Shots `marks_yaw0.png` / `marks_yaw200.png` read: every mark sits over its unit.
- **AutoPlay with the real kinds**: Kiri's first arrow goes to the WANTED grunt (the other one without the notice) and
  the bounty is hers; with 1 AP and A Day's Work at 7/10 she spends it on the finishing arrow; with an escort notice she
  ends beside the client (3,2 without it) and is paid. A1-A3 read nothing without an open record (the grants' suite).
- **The tracker** (`.tmp/h21/harness/quests/run.sh`, SHOT mode, script `posts`, one Chrome at a time): her sidequest +
  three of his jobs at 1024x640, 1280x720, 1600x900, 1920x1080 — two sections, under the log, clear of the end panel,
  the party cards and the skill bar; the qst_board chip not shown. Fold memory and the chip fallback: the HUD suite.
- **The grants reverted at run time** (`quests: zz grant reverts`, revert=1 only; restored in `finally`), 30 fights each
  (act 1-3 encounters, priscilla, dorkhai, kiri, betty): every mode ends cleanly, 0 records left open, 0 errors. Her done
  24/30 with everything on, 22/30 A2 off, 21/30 A2+A3 off; his jobs 43% on (60/139); A1 off he posts 32% more
  (183 vs 139: the mark statuses priced twice), proving A1. Cost: 287 ms a fight vs 306 for a Buga / Betty / Kiri /
  Josiah party on the same encounters (no slowdown).

**Fixed**
1. `complete()` with a unit object from another state (js/engine/quests.js, `completeIn`): the object was used as is,
   so a kind handing the REAL unit inside a dry run would land the reward (and the claimant's `onDone` effects) on the
   real fight. It now resolves the unit by id in the state the call runs on (additive; no kind does this today).
   Regression: `quests: review (h21) - complete() handed a unit object…` (fails 3/3 on the old line, checked).
2. The sim could not read T9 (the Gold Star in NORMAL fights, the seals in BOSS fights): "== quests per hero" had one
   all-fights uptime. Added per-fight-kind sub-rows (≥ 20 turns) and `R qst.hero.<id>.k.<fightKind>.*` (tests/sim/sim.js,
   the "== quests" block). Regression: `quests: review (h21) - S1 by fight kind…`.
3. Seven review suites (`quests: review (h21) - …`) pin the above with the real kits (skipped when a hero file is not
   loaded) + the gated revert probe.

**Forced-party pages** (seeds 91600-91759, 30 each, 4 acts, `tools/sim.sh`, 0 errors, 0 DD.warn; outputs in
`.tmp/h21/review-quests/`):

| page | party | runs won | her done: normal / elite / boss | his paid share (posts a normal fight) | lift:priscilla | lift:dorkhai |
|---|---|---|---|---|---|---|
| 91600 | priscilla, dorkhai, gus, betty (C) | 2/30 | 76% / 84% / 84% | 45% (5.1) | 0.80, 3.9 HP | 2.17, 4.9 HP |
| 91700 | priscilla, dorkhai, kiri, josiah | 11/30 | 74% / 88% / 84% | 58% (4.5) | 0.79, 3.7 HP | 2.35, 4.5 HP |
| 91730 | priscilla, dorkhai, kiri, josiah | 15/30 | 78% / 85% / 85% | 57% (4.4) | 0.82, 3.9 HP | 2.33, 4.6 HP |

- T7: done in band everywhere; per kind Flash-Frozen 41-49% and Splinters 39-57% (over the 30% floor); freebies
  (> 95%, report): Femurs, Ooze, Tails, Lunchboxes, the boss Souvenir (96-98%) on some pages.
- T8: posts ≥ 2.5 (4.4-5.1; page C over 5.0: report); paid share 45% (C, no healer) and 57-58% (in [55, 75]); per kind
  under the floors: A Day's Work 49-63% (≥ 65), Pest Control 34-38% (≥ 65), bounties 41-51% (≥ 50), escorts 34-35%
  (≥ 45), each failing mostly by expiring at his next turn.
- T9 (page 91730, the new rows): Gold Star uptime 24% of her turns in NORMAL fights (1237 turns: under the 30% floor;
  34% elite, 43% boss, 36% overall); seal uptime in boss fights 43% (her) / 29% (Kiri) / 26% (Josiah), about 32% pooled.
- T10 in band on every page.
These are balance readings for `h21:balance` (knobs in the hero files / ROUNDS), not piece defects.

**Requests acted on / declined**
- Contract: `DD.Quests = {…}` is a plain assignment with `stub: false` and every call (verified).
- Grants run: the harness budget (40000 ms) is what the shots above used.
- Priscilla's "dispatch a fight-end hook to kept closed records too": declined. §6.3 dispatches `onFightEnd` to OPEN
  records only (a closed record's fate is final); her passive's read-only `cardDone` already writes a done errand's card
  exactly once in either unit order (checked in code). Changing it would move the contract for every kind.

## Deviations
1. **`roundsLeft` upper clamp.** §10.1's code clamps to 9, but its prose ("Round 1: 5.5 / 7 / 9.5") and suite 10 need a
   boss fight's round 1 to read 9.5. The clamp is therefore the largest `ROUNDS` value, so a BAL change to `ROUNDS`
   moves it too.
2. **`drawMarks` is not gated on `DD.headless`.** It draws only for a unit that is in the live combat state, and
   portraits never draw add-on overlays (ARCHITECTURE §7.3). A headless gate would make suite 9's painter check vacuous,
   since the test harness runs with `DD.headless = true`.
3. **The marks cache** is a `WeakMap` keyed by the state object and invalidated by `s.mutations`. It is derived data,
   not per-fight state: a dry-run copy is a different key and never shares an entry. The piece bumps `s.mutations` on
   every record change and whenever a stuck flag flips, so caches and the HUD see the change.
4. **`quest_done` and `quest_given` barks are checked for their key before `maybeBark`**, so a hero without the key draws
   no cosmetic RNG either. This is spec-neutral (the same barks play) and keeps cosmetic streams quiet.
5. **Suite 1 checks real kinds statically**: owner, source, hook names, name length, function fields. It does not run a
   purity diff on the real kinds' `group` / `row` / `tip` / `stuck` / `worth` / `marks`, because their records need their
   own hero's fight. The hero suites (and `review:quests`) cover those with real records; suite 8 / 10 prove purity for
   the test kinds.
6. Suite 12 compares the two plays with unit ids normalised (the ids come from a page-wide counter) and with `DD.rng`
   reset to the same state before each play (narration draws on it), like the integrator's determinism party.

Grants run (`h21:quests-grants`):
7. **A2 is gated like A3** (`ctx.restQ`, an open record when the decision starts). `gainOf` only prices records of the
   real state, so the gate changes no value; it only saves the call in fights without a quest.
8. **H1 placement is computed, not flowed.** The log is `position: absolute` and not this run's block, so the panel
   cannot sit in a flex column with it. `placeQuests` sets `top` = the log's bottom + `--hg` and `max-height` = the room
   down to the first of the end panel / skill bar / Roll button that shares its column (layout px; the HUD may be
   scaled). The addendum's "5.6rem list under 680 px" became that room: at 1024×640 all 8 rows of the fit sandbox show
   (the suite asks for 4).
9. **Rows show `short`** for the holder (`Marbles`, `Buga`, `Dorkhai`), bold in the hero colour; the tooltip's title and
   the kind's lines carry the full text. A public notice shows `Any ally` (no colour).
10. **Tooltip italics**: §8.5 asks for the note in italics but `tip()` returns plain lines; the HUD sets in italics a
    `{ text, italic: true }` line, a quoted line (`"…"`, `“…”`) and a signature line (`— …`). Priscilla's tip already
    writes its note in quotes and its signature with `— `, so no hero file needs a change. A kind without `tip` gets a
    default (`icon task` / `Holder: <name>. Progress: …` or `Any ally can claim it.`).
11. **Exit rows** return to their index inside their section (a section that emptied comes back for the exit only).
12. **H3 not built** (optional, D14): the preview's own reward chips and heal numbers stay the fallback. **H4 built**
    (hover focus; click = the initiative tracker's click).
13. **The sim's raw denominators** `qst.hero.<defId>.fights` and `qst.x.<owner>._fights` are additive extras beside
    §11.3's fields; `DD_SIM.recordQuests` is exported for the S1 suite. Per-kind rows by fight kind print only from 20
    fights of that kind (as §11.3 says); the raw tallies always carry every fight kind.
14. The S1 suite lives in `tests/quests_tests.js` ("quests: S1 - …"; the sim has no test file of its own and `DD_SIM` is
    loaded on the test page).

## Requests
- **Integrator (`h21:integrate`)**: re-sync ARCHITECTURE §5.12 from the "ARCHITECTURE (h21)" block above (D13).
- **Grants run (`h21:quests-grants`)**: done (see "The grants"); H3 left for later (D14).
- **Integrator**: also re-sync ARCHITECTURE §5.7 / §8.3 / §10.3 and the §3.14 `tip` line convention from the
  "ARCHITECTURE (h21)" block (the grants run's additions).
- **HERO-PRISCILLA** (from the full run): `pri_gold_star` and `pri_labelled` have a `desc` that is not a function
  ("content: descriptions at every level", 4 swallowed "Error in status desc" lines). A3 has landed: keep her passive
  free of `autoplayEnd` (her kind's `endValue` is the one source; it is today).
- **VOICE / HERO-PRISCILLA**: "svammiel_lines: a run of start cameos never repeats a line" repeats "Oi! Is that
  Priscilla? Your mum says write more!" in run 5.
- **QA / gate**: the harness is `.tmp/h21/harness/quests/run.sh` (budget 40000 ms; see "The grants").
- **Hero owners** (for information, not an edit): a kind's hooks get `(q, s, …engine args)` with `this` = the kind def.
  `onSkillUsed` gets `(q, s, user, ctx)`. Do cosmetic work only when `!DD.Act.simulating`. Look units up with
  `DD.Quests.unit(s, id)`, never `DD.Combat.byId`.
