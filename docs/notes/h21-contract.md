# h21 contract (wave 0) — the lead's contract for heroes 21-22 and the quest piece: Priscilla, Master Dorkhai, `DD.Quests`

`h21:contract`, Nov 24 2026, on HEAD aaa9a6c (v3.3: Rasma, Biz and Phat Gus shipped). Plan `.tmp/h21/plan.md` (§0.3
D1-D16, §1.1); the user's words, answers and the lead's reading `.tmp/h21/request.md` (they win over everything); the
shared piece's normative spec `.tmp/h21/addendum-quests.md`; the hero addenda `.tmp/h21/addendum-{priscilla,dorkhai}.md`
(normative for their hero's content); the scouts' `.tmp/h21/footprint.md` and `.tmp/h21/roster.md`. ARCHITECTURE §1
("h21" table) is normative for ownership; this file is the summary and the record.

Nothing here registers a hero or a quest kind: the two hero files, their suites and `js/engine/quests.js` are empty valid
stubs, and core's stand-in (`DD.Quests.stub === true`) answers every `DD.Quests` call with nothing. Nothing
player-visible changed (DESIGN / ARCHITECTURE are docs; the stubs register nothing; `WORN` only labels sim rows).

## Files (this wave)

| File | What landed |
|---|---|
| `docs/ARCHITECTURE.md` | §1 the "h21 (heroes 21-22 and the quest piece)" owner table after the h19 table, with the landing rule (D5) and the one-writer rule (D13); the Notes line names this file; §2 an h21 core bullet (the registry and the stand-in); §3.1 "all 22 available" (+ the pronoun comment: Priscilla sets 'she', Master Dorkhai 'he'); §3.3 the `quest: 'reward' \| 'mark'` status flag (addendum-quests §17.1); §3.14 Quest kind (new, §17.2 + required / defaults); §5.7 the AutoPlay quest lines (§17.4); §5.10 the four quest events; §5.12 `DD.Quests` (new, §17.3 + a pointer to the spec); §8.3 the tracker line and §10.3 the sim line (§17.5) |
| `docs/DESIGN.md` | §1 / §2 / §3 (×2) / §6-intro hero counts (22; "4 of the 22"; "the last six below"); §2 pronouns (she/her: Ellaria, Sparrow, Kiri, Priscilla; Master Dorkhai he/him; her master no name, no pronoun, lower case; "the ally" / "it" in his texts); §4.7 Quests (new, addendum-quests §17.6 verbatim); §5 the h21 band note (both addenda's §24); §6 reserved names (addendum-priscilla §20.5, addendum-dorkhai §20.5); Sustain (the biscuit and the Admin Fee, §26.2 of each); the two §6 briefs after Phat Gus's (§26.1 of each); §6.1 a bullet per hero (Pri §26.4, Dor §26.3) and the quests line (addendum-quests §17.7); §11 "41 events (24 hero events …)" naming *An URGENT Paper Bird* and *Help Wanted* |
| `js/core/namespace.js` | the quest-kind registry and the `DD.Quests` stand-in ONLY: `DD.defs.questKinds`, `DD.registerQuestKind(def)` (house `register()`, required `owner` / `source` / `name`, defaults `{ icon: '📜', public: false, keep: false, hooks: {} }`), `DD.getQuestKind(id)`, `DD.Quests = { stub: true, … }` beside the `DD.Cameo` stand-in; header line |
| `js/manifest.js` | `js/engine/quests.js` right after `cameo.js`, before `autoplay.js`; `js/data/heroes/priscilla.js` then `dorkhai.js` right after `gus.js` (D2); header lines |
| `tests/manifest.js` | `tests/quests_tests.js` right after `tests/content_tests.js`; `tests/content/hero_priscilla.js` then `hero_dorkhai.js` right after `hero_gus.js`; header lines |
| `js/engine/quests.js`, `tests/quests_tests.js`, `js/data/heroes/{priscilla,dorkhai}.js`, `tests/content/hero_{priscilla,dorkhai}.js` | empty valid IIFE stubs (`'use strict'`, `const DD = window.DD`, register nothing; the quests stub leaves core's stand-in in place; the suite stubs register no suite) |
| `docs/notes/quests.md`, `docs/notes/hero-{priscilla,dorkhai}.md` | note skeletons (addendum-quests' outline with the "DESIGN §4.7 (h21)" and "ARCHITECTURE … (h21)" blocks of D13; the hero addenda's §23 outlines), empty **Deviations** / **Requests**; room for the READY lines (not written) |
| `tests/core_tests.js` | the h21 twin "core: V3 manifests (h21) - the quest piece, Priscilla and Master Dorkhai load once each, in order" and the suite "core: h21 DD.registerQuestKind defaults and the DD.Quests API (the core stand-in until js/engine/quests.js assigns the real one)" (below); header |
| `tests/content/boss_svammiel.js` | `ROSTER20` → `ROSTER22` (+ `'priscilla'`, `'dorkhai'`) and the comment why (D6) |
| `tests/content/integration.js` | `PENDING_HEROES = ['priscilla', 'dorkhai']` (the h21 integrator empties it); `SHE` gains `priscilla: 1` |
| `tests/content/narrative.js`, `tests/content/svammiel_lines.js`, `tests/content/boss_goats.js` | `SHE` / `SHE_HEROES` / `SHE` gain `'priscilla'` (keyed lists: harmless before she registers, LOUD after if missing) |
| `tests/sim/sim.js` | `WORN['lift:priscilla'] = 'pri_biscuit_robe'`, `WORN['lift:dorkhai'] = 'dor_guild_coat'` (additive; inert until the items register) and the header's WORN sentence names the Robe With a Biscuit Pocket and the Moth-Eaten Guild Coat |
| `docs/notes/h21-contract.md` | this file |

## The decisions every owner builds against (plan §0.3; the addenda defer to them)

- **D1** ids / prefixes / files: `priscilla` (`pri_`), `dorkhai` (`dor_`), the piece `DD.Quests` (`qst_`). Hero files
  `js/data/heroes/<id>.js`, `tests/content/hero_<id>.js`, `docs/notes/hero-<id>.md`; the piece `js/engine/quests.js`,
  `tests/quests_tests.js`, `docs/notes/quests.md`; this file; the integrator's `docs/notes/h21-digest.md`.
  `isolate=heroes/priscilla,hero_priscilla` / `heroes/dorkhai,hero_dorkhai` match no other path; `js/engine/*` and
  `tests/quests_tests.js` always load (the loader's isolate filters content paths only).
- **D2** order: the user's, after Phat Gus and before Benedick: `…, 'gus', 'priscilla', 'dorkhai', 'benedick'` in
  `UI.HERO_ORDER` and the renderer's fallback order; the manifests as above.
- **D3** title seats: Priscilla [3, 0] (grass, at the back of the fire; fallback [4, 0]), Master Dorkhai [0, 2] (beside
  Hjalmar's [1, 1]), then Benedick's [4, 6] (index 21).
- **D4** ONE quest piece exactly as addendum-quests; the core registry and the stand-in landed here (wave 0); QUESTS is
  two runs of one owner (`h21:quests`: the API, `READY: quests API`; `h21:quests-grants`: A1-A3, H1-H2 (H3 / H4 only if
  cheap), S1, `READY: quests grants`). Board marks are `unit.overlays` painted by `quests.js`. No two-system fallback.
- **D5** the landing rule (h19's): wave 0 lands stubs, manifests, the core registry + stand-in and every widening;
  H21-VOICE lands both heroes' pools, named lines and events from day one; H21-SEATS the order, seats and the 22-card
  fit; QUESTS the API before the heroes start; the hero owners replace their stubs; the integrator adds the ids to `ALL`
  / `REAL` **last** (an unregistered id in `ALL` silently skips the cross-content suite).
- **D6** widenings so nothing pins 20 heroes: `ROSTER22` (`===` only once all 22 register, else `>=`),
  `PENDING_HEROES = ['priscilla', 'dorkhai']`, `priscilla` in the four SHE lists, the two `WORN` entries (all landed).
- **D7** the name stays "Master Dorkhai": "Master" is a party-filter name word. VOICE rewords `svam_counter_svam_retcon`
  (`svammiel_lines.js:374`); Marbles' "Zzz... five more minutes, Master..." (`marbles.js:634`) then plays only with
  Dorkhai present (accepted; Marbles' file frozen); every Priscilla text keeps "master" lower-case; the gardener
  `heroWords` regex gains `Priscilla|Master|Dorkhai`; `HERO_NAMES.dorkhai = 'Master Dorkhai'`; only Hjalmar drops the title.
- **D8** pronouns: Priscilla `pronoun: 'she'` (+ the SHE lists), Dorkhai `pronoun: 'he'`; her master no name, no pronoun,
  lower case, never Dorkhai; in Dorkhai's own texts an ally is "the ally" / "it"; Biz's constructs "it".
- **D9** healing: `lift:priscilla` (the biscuit: her sidequest done, 4 + her level, +3 with the Robe) and `lift:dorkhai`
  (the Admin Fee: an ally finishes one of his jobs, 3, +2 with the Coat, once a round), each the hero's only HP gain,
  self only, `DD.Act.heal(u, u, n, { via: 'lift:<id>' })` after `active()`; quest rewards are `type: 'buff'` statuses for
  the rest of the fight (dispellable, wiped by a down), never Block, AP or a heal at combat start. Ellaria untouched.
- **D10** numbers may move both ways before v3.4 ships, one step at a time inside the addenda's knob lists (`ROUNDS`
  included); none of the 20 shipped heroes changes; the campaign is held with enemy rows.
- **D11** lines naming the other new hero: only the Priscilla ↔ Dorkhai pair lines (his `priscilla_job` bark and idle
  line about her; her one idle line naming "Master Dorkhai"; her `quest_given` replies name nobody), checked only when the
  other hero is registered. No `select` line names any hero.
- **D12** none of the 20 shipped heroes' files changes; Hjalmar's side lives in `dorkhai.js` (`DD.Dorkhai.HJ`), the
  goblin-foe lines in `priscilla.js`; one Hjalmar gag per fight start (Dorkhai's hello skipped when Biz is active).
- **D13** one writer at a time: this contract pasted the texts; hero owners write a "DESIGN §6 brief (h21)" block in
  their notes; QUESTS writes "DESIGN §4.7 (h21)" and "ARCHITECTURE §3.14 / §5.12 / §5.7 / §8.3 / §10.3 (h21)" blocks in
  `docs/notes/quests.md`; the integrator re-syncs; BAL updates number quotes; QA fixers fix text (`core` owns the h21
  quest sections of ARCHITECTURE, `content` DESIGN).
- **D14** optional requests deferred with their content-only fallbacks (Q5 `onObjectDestroyed`, the Hall's "Gold stars",
  the `paper` / `stamp` sounds, a zone filter); H3 / H4 optional; no quest-pick UI.
- **D15** the 22-card grid: option B (`.sixes`, 6 × 4) if the fit suite padded to 22-23 passes at 1024 × 640, else A.
- **D16** release name v3.4 ("pick 4 of 22"; the v3 and v3.3 README lines word for word; no act-4 word).

The user's answers (request.md, Nov 19): Master Dorkhai is NOT Priscilla's master ("No, someone else": her master stays
an unnamed, absent wizard, no name, no pronoun, always lower-case "master"); Dorkhai and Hjalmar: "Leave it vague" (they
go way back; no named job, place, debt, amount, year or event in any line, either side, any file); Dorkhai is "Human".
Two verbs, one piece: her sidequest is hers (she COLLECTS, the Gold Star buffs HER); his jobs are GIVEN to allies (the
ally that finishes one earns the Guild Seal); she can hold her sidequest and one of his jobs at once.

## Every owner's grant (ARCHITECTURE §1 "h21" is normative)

| Owner | Writes |
|---|---|
| Lead: contract (`h21:contract`; `h21:review-contract` the same files for its run) | the files in the table above |
| **QUESTS, API** (`h21:quests`, wave 1) | `js/engine/quests.js` (replaces the stub; **assigns** `DD.Quests = { … }`, `stub` false), `tests/quests_tests.js` (suites `quests: …`), `docs/notes/quests.md` (`READY: quests API`) |
| **QUESTS, grants** (`h21:quests-grants`, wave 2) | blocks only: `js/engine/autoplay.js` A1-A3 + `tests/autoplay_tests.js` `autoplay: quests …`; `js/ui/combat_hud.js` H1-H2 (H3 / H4 optional; CSS in its injected `CSS`) + `tests/hud_tests.js` `hud: quests …`; `tests/sim/sim.js` the "== quests" block (the guarded `DD.Quests.report(cs)` read in `fight()`, the three "== quests" sections, the `R qst.*` tallies); additive fixes in the QUESTS files (API frozen after READY, changes logged; `READY: quests grants`); `.tmp/h21/harness/quests/{probe.html,run.sh}` |
| **H21-VOICE** (`h21:voice`, wave 1) | in the game files only the `priscilla` / `dorkhai` entries (and the `svam_counter_svam_retcon` reword) of `js/data/svammiel_lines.js`, `js/data/bosses/svammiel.js` (`barks.named`), `js/data/bosses/goats.js`, `js/data/events.js` (`ev_pri_urgent_bird`, `ev_dor_help_wanted`, the pronoun comment ~957), the optional named lines in `js/data/bosses/{gardener,league,galbraith,coven}.js`; `js/data/narrator.js` verify only; in the suites only these lists: `svammiel_lines.js` (ROSTER, RESERVED, COUNT_WORDS, `SVAM_JOKES`), `narrative.js` (HERO_EVENTS, HERO_NAMES, `H21_ONE_EVENT_HEROES`, SPEC, COUNT_WORDS), `boss_goats.js` (ROSTER, `SPLIT`), `boss_svammiel.js` (the two exact named lines), `boss_{gardener,league,galbraith,coven}.js` (NAMES, the gardener `heroWords`) — never the SHE lists or the `ROSTER22` lines (the contract's); `docs/notes/narrative.md` ("h21", `READY: h21 voice pools`) |
| **H21-SEATS** (`h21:seats`, wave 1) | `js/ui/ui.js` (`UI.HERO_ORDER` only), `css/style.css` (party select `.sixes` / Hall / tavern grids, comments), `js/ui/screens/{party_select,hall,tavern}.js`, `tests/ui_tests.js` (`H21_HEROES`, padding to 22-23, order and fit asserts), `js/render/renderer.js` (`TITLE_SLOTS`, the fallback order), `tests/render_tests.js` (tail pin, two seats), `docs/notes/ui-v2.md` ("h21", `READY: h21 seats`), `docs/notes/render-world.md` ("h21") |
| **HERO-PRISCILLA / HERO-DORKHAI** | each its three files (replacing the stubs and the skeleton); kinds through `DD.registerQuestKind`, every record through `DD.Quests`; requests (never edits) elsewhere, in their own notes and reports (never in `docs/notes/quests.md`) |
| Reviewers | for their run, the files of what they review |
| Integrator (`h21:integrate`) | `tests/content/integration.js` (`ALL` last, `SHE` verify, `PENDING_HEROES = []`, the sweep with 22, the roster log, the determinism third party, the forget-rule twin's log, the cross-hero suite), `tests/content/shared.js` (`REAL`, `HERO_PREFIX` + `pri|dor`), `tests/content/boss_svammiel.js` (verify `===`), `tests/content/kit.js` (verify), `tests/sim/sim.js` (all but "== quests"), `README.md`, `docs/DESIGN.md` (the two §6 subsections, §6.1, Sustain, reserved names, §4.7), `docs/ARCHITECTURE.md` (the h21 quest sections only), `docs/notes/h21-digest.md` |
| BAL, audit, QA, fixers, gate | as ARCHITECTURE §1 (plan §2.4-§2.7) |

## The READY lines (each owner writes its own; nobody else writes them)

- QUESTS writes **`READY: quests API`** at the top of `docs/notes/quests.md` once §5's API, the `qst_board` rule and the
  dispatch are green (before rows / marks / maths polish); then **`READY: quests grants`** there once A1-A3, H1-H2 and
  S1 are green. The skeleton leaves room for both and does not contain either string (a grep finds them only once true).
- H21-VOICE writes **`READY: h21 voice pools`** in `docs/notes/narrative.md`.
- H21-SEATS writes **`READY: h21 seats`** in `docs/notes/ui-v2.md`.
- The two heroes start once `READY: quests API`, the voice line and the seats line exist (plan §2 W2); they check
  `READY: quests grants` before their final full run, and hero sanity sims are read against targets only after it.

## The core registry and the stand-in (addendum-quests §3, §5, §16 Q0)

- `DD.registerQuestKind(def)` goes through the house `register('questKinds', def, ['owner', 'source', 'name'], …)`: a
  missing field is a `DD.warn` (the def still registers, like every registry), a duplicate id warns "later one wins".
- `DD.Quests` stand-in: `stub: true`; `start` → null; `announce`, `progress`, `complete`, `close`, `anyOpen` → false;
  `closeAll`, `roundsLeft`, `gainOf`, `endValue`, `tally` → 0; `list`, `holding`, `pinnedOn`, `rows`, `marksOf`, `diff` →
  []; `byUid`, `unit`, `ownerOf`, `rowOf`, `report` → null; `kind(id)` → `DD.getQuestKind(id)`; `registerKind(def)` →
  `DD.registerQuestKind(def)` (the same map); `ROUNDS { normal: 5.5, elite: 7, boss: 9.5 }`, `STATUSES` (the seven),
  `HOOKS` (the ten hooks `qst_board` dispatches; `onObjectDestroyed` joins only with Q5). It never touches a state, adds no
  rule, draws no RNG and warns nothing. `js/engine/quests.js` **assigns** the real object (the `DD.Cameo` precedent).
- The core suite checks the registry (defaults, own `hooks` per def, given fields win, unknown → null, owner and source
  required) and, while `stub` is true, every §5 call with plausible and with empty arguments (no throw, the answers
  above, the state and the record untouched, `registerKind` / `kind` on the same map, no `DD.warn`); once quests.js lands
  it still checks the 24 calls are functions and the three constants exist, then logs and skips the stand-in part.

## Test widenings (wave 0, one time)

- `core_tests.js`: the h21 twin (`quests.js` once between `cameo.js` and `autoplay.js` and before every hero file;
  `tests/quests_tests.js` once, right after `tests/content_tests.js`; `priscilla.js` then `dorkhai.js` right after
  `gus.js` and before `enemies/act1.js`; the two suites right after `hero_gus.js` and before `shared.js`; none in
  `DD_MISSING`; no load error matching `/(?:heroes\/|hero_)(?:priscilla|dorkhai)\.js|engine\/quests\.js|quests_tests\.js/`,
  with a self-check that "v2 requests" does not match; `DD.registerQuestKind`, `DD.getQuestKind`, `DD.defs.questKinds`
  and `DD.Quests` exist; logs which h21 heroes and how many kinds registered). The V3 suite and the h19 twin are unchanged
  and still pass (h19's checks `gus.js` before `enemies/act1.js` only). All three match `suite=core: V3 manifests`.
- `boss_svammiel.js`: `ROSTER22`; while either new hero is unregistered (VOICE's two lines land first) the count takes
  the `>=` branch (22 lines ≥ 20 heroes); with all 22 registered it is `===` again (the integrator verifies).
- `integration.js`: `PENDING_HEROES = ['priscilla', 'dorkhai']` (an event naming one of them before the file registers is
  logged, not failed); `SHE.priscilla = 1`.
- `narrative.js` `SHE`, `svammiel_lines.js` `SHE_HEROES`, `boss_goats.js` `SHE`: + `'priscilla'` (all read by key).
- `sim.js` `WORN` + the header (docs_tests.js:510 pins the five older entries only).
- grep `\b20\b|twenty` under `tests/`: the only pin of 20 heroes was `ROSTER20` (now `ROSTER22`). The rest pin nothing
  about the roster: COUNT_WORDS (`narrative.js:82`, svammiel_lines: VOICE's lists, which already forbid "twenty"), the
  log `integration.js:50` "(20 with the full h19 content)" (the integrator's: harmless), the padded fit loop
  `ui_tests.js:1611` (`n <= 21`, SEATS's: it simply pads nothing once 22 register), comments ("heroes 18-20"), and
  unrelated numbers (HP, damage, d20s, panels, deploy tiles).

## Spot-checks at aaa9a6c (every claim the contract relies on)

| Claim (source) | At aaa9a6c | Verdict |
|---|---|---|
| `js/manifest.js:75` gus.js; cameo.js 26, autoplay.js 27 (footprint §2.1, D2) | 75; 26 / 27 | true |
| `tests/manifest.js:42` hero_gus.js; content_tests.js at 9 | 42; 9 | true |
| h19 twin at `core_tests.js:202-227` (footprint) | the suite starts at 205 (comment 202-204), ends 227 | true |
| `boss_svammiel.js:142` `ROSTER20` (D6) | 142 (`===` / `>=` branch 144-148) | true |
| `integration.js:26` `ALL`, `:28` `SHE`, `:134` `PENDING_HEROES` (D6) | 26 / 28 / 134 | true |
| `narrative.js:52` `SHE`, `svammiel_lines.js:27` `SHE_HEROES`, `boss_goats.js:26` `SHE` (D6) | 52 / 27 / 26; all keyed lookups (integration 176 / 836, narrative 111 / 912 / 1009, svammiel_lines 203, goats 1123-1124) | true |
| `sim.js` WORN header ~48, `WORN` 185-186; `docs_tests.js:~509` pins the existing entries (D6) | 48; 185-186; 510 pins the five pre-h19 entries (not even `lift:gus`) | true |
| core `register()` and the `DD.Cameo` stand-in (addendum-quests V11: `namespace.js:62-90, 186-220`) | `register` 69-86; `registerCameo` 193-199; the stand-in 204-219 | true, a few lines lower |
| the loader's isolate filters content paths only (`js/loader.js:13-24`, D1) | 13-24; `js/engine/*` and `tests/*.js` outside `tests/content/` always load | true |
| `svam_counter_svam_retcon` = "Every Master Die …" (`svammiel_lines.js:374`, D7) | 373-374: the `counter` of `svam_retcon` | true |
| Marbles' "Zzz... five more minutes, Master..." (D7) | `marbles.js:634` | true |
| the gardener `heroWords` regex (D7, VOICE) | `tests/content/boss_gardener.js:707` | true |
| the events.js pronoun comment ~957 (VOICE) | 957 | true |
| the fit suite pads to 21 (`ui_tests.js:1611`, footprint §0.2) | 1611 `n <= 21` | true |
| `UI.HERO_ORDER` `…, 'gus', 'benedick'` (`ui.js:136-137`) | 136-137 | true |
| render tail pin `'pebbles,rasma,biz,gus,benedick'` at `render_tests.js:2957` (footprint §0.1 #6, §2.3; plan §1.4) | **3058** | line moved; the pin is as described (SEATS rewrites it) |
| no `quest` / `registerQuestKind` / `DD.Quests` in `js/` or `tests/` before this wave (addendum-quests V22) | none | true |
| `pri_biscuit_robe` / `dor_guild_coat` are the item ids (addendum-priscilla §6 / §11, addendum-dorkhai §11) | addendum-priscilla:540, addendum-dorkhai:682 | true |
| no test reads DESIGN's counts, pronoun line, Sustain paragraph, reserved names or §11 count (docs_tests' DESIGN checks: §4.1-§4.4, §5 rows, Wet, wind-ups, act-4 rows) | grep: none of those | true |

Disagreements with the scouts / addenda (none changes a decision):
- footprint §0.1 #6 / §2.3 and plan §1.4 put the render tail pin at `render_tests.js:2957`; at v3.3 it is at **3058**
  (SEATS: grep the quoted string).
- addendum-quests V11 puts the Cameo stand-in at `namespace.js:186-220`; it is at 204-219 (`registerCameo` 193).
- addendum-priscilla §26.1 opens her brief "Available from the start; not an act-4 spoiler." and §26.4 names Kelek's Evil
  Missiles and Galbraith's Counterspell (act-4 names): see Deviations.

## Deviations

- **DESIGN, the "no act-4 word" rule for the h21 texts** (the h19 precedent): both briefs open "h21, the Nth hero (the
  user, Nov 19; normative spec …). Available from the start." instead of Priscilla's "not an act-4 spoiler" (Dorkhai's
  addendum had no opening line; he gets the same one); Priscilla's §6.1 bullet drops "Kelek's Evil Missiles (enemy)"
  (Magic Missile (Plural) ≈ Haunted Volley only) and "Galbraith's Counterspell bait" (Magic Missile (Singular) "is a
  cheap spell"). The addenda keep the clauses; the integrator may restore them if the lead wants.
- **DESIGN §6.1, true words**: addendum-priscilla §26.4's "Grease (Kitchen Grade): the first hero oil" reads "the first
  hero skill that lays oil (a wild surge spills some at random)" (`wildmagic.js:568` lays oil on the hero side at
  random, the h19 review-contract lesson on "first / only"). Polymorph's line already names the consumable and the
  surges.
- **DESIGN §6.1 format**: the addenda's bullet lists became one bullet per hero (the h19 format) plus a "Quests (h21)"
  bullet carrying addendum-quests §17.7 verbatim.
- **DESIGN §5**: the h21 band note is written from both addenda's §24 (and plan §1.1's "move 3 / armor 1 are in band"),
  in the h19 note's shape; no number differs from the addenda.
- **DESIGN §11**: the event count says 41 (24 hero events) and names the two events before VOICE lands them (the task
  asks for it; the integrator recounts once they exist).
- **ARCHITECTURE, beyond the paste-ins** (docs only): §2 an h21 core bullet (the registry and the stand-in, like V3's
  cameo bullet), §3.1's pronoun comment names the two new `pronoun` fields, §3.14 adds the required / defaults sentence
  under the verbatim §17.2 text, §5.10 lists the four quest events, §5.12 adds a pointer paragraph (the spec, the
  constants, D13's re-sync) under the verbatim §17.3 text.
- **core_tests.js**: two suites (the manifest twin and a registry / stand-in suite, modelled on the V3 cameo suite)
  instead of one; the load-error check matches file paths (the h19 lesson), with a self-check that "requests" does not
  match.
- **The stand-in's exact answers**: addendum-quests §5 says "null / [] / 0 / false"; `unit` and `ownerOf` answer null
  (not a lookup), `announce` false, `tally` 0, `report` null (the sim's S1 guard is `DD.Quests && !DD.Quests.stub`).
  `HOOKS` lists the ten dispatched hooks without `onObjectDestroyed` (Q5 is deferred, D14).
- **`docs/notes/quests.md`**: the skeleton describes the two READY lines without writing them, so no owner's grep for
  `READY: quests API` / `READY: quests grants` can find them before QUESTS writes them.

## Requests

- **QUESTS** (`h21:quests`): `js/engine/quests.js` **assigns** `DD.Quests = { … }` (never `DD.Quests || …`) with `stub`
  false and every call of addendum-quests §5 plus `ROUNDS` / `STATUSES` / `HOOKS` (the core suite keeps checking that the
  24 calls are functions and the constants exist); its `registerKind` writes `DD.defs.questKinds` (core's
  `DD.registerQuestKind` is the load-time path). Suite-local test kinds `qst_t_*`, owner `'test'`, deleted after each
  suite (the core suite does the same with `qst_t_core_kind*`).
- **H21-VOICE**: the SHE lists and the `ROSTER22` lines are the contract's (landed); the `svam_counter_svam_retcon`
  reword is LOUD only once Dorkhai registers, so land it with the pools.
- **H21-SEATS**: the render tail pin is at `render_tests.js:3058` at v3.3 (not 2957); the fit loop `ui_tests.js:1611`
  (`n <= 21`) pads nothing once 22 register: pad to 22-23 (your grant).
- **h21 integrator**: `PENDING_HEROES = []`; `ALL` / `REAL` += the two last; verify `ROSTER22`'s `===` with 22; the log at
  `integration.js:50` still says "(20 with the full h19 content)" (harmless; say 22); verify `WORN` (landed here); if the
  lead wants the act-4 clauses back in Priscilla's brief / §6.1 (Deviations), restore them.

## Tests (wave 0)

All on the wave-0 tree (the stubs registered nothing; 20 heroes and 0 quest kinds in the registry):
- `tools/test.sh "suite=core: V3 manifests&verbose=1"`: PASS, 3 suites, 58 assertions (V3 23, the h19 twin 16, the h21
  twin 19; "h21 heroes registered so far: none (the stubs); quest kinds: 0").
- `tools/test.sh "suite=core&isolate=quests&verbose=1"`: PASS, 8 suites, 198 assertions (the registry / stand-in suite
  63: every §5 call answers without throwing, with and without arguments; the h19 twin logs "none (the stubs)" there
  because isolate drops the hero files).
- `tools/test.sh "suite=boss_svammiel&isolate=svammiel,heroes/"`: PASS, 26 suites, 730 assertions (3 skip as at h19: no
  door with a Svammiel cheat, dm.js not loaded, the sim=1 author sims); with 20 of `ROSTER22` registered the count line
  takes the `>=` branch (20 named lines ≥ 20 heroes), as intended.
- Full `bash tools/test.sh`: **PASS — 1419 suites, 178790 assertions, 0 failures**, missing scripts none, 0 "Error in"
  lines (`.tmp/h21/contract/full_test.txt`).
- Sanity sim `bash tools/sim.sh "debug=1&raw=1&seeds=50&from=90900" .tmp/h21/contract/sanity.txt`: 50 normal runs, 4 acts,
  random 4 of 20: wins 15 (30%, CI 19–44%; v3.3 gate 25.8%, within noise), act 3 cleared 34%, doors 99% (80/81),
  Svammiel 15/16, 0 timeouts, 0 stalled runs, **0 errors, 0 DD.warn lines**, protected-skill keeps 2.

## Review (`h21:review-contract`, Nov 24)

Checked at aaa9a6c + the wave-0 tree (start check passed; request.md re-read at the start and the end, no new answers):
- **Owners**: every new file has exactly one owner per run in ARCHITECTURE §1 "h21"; the grants are named blocks
  (QUESTS' A1-A3 lines, H1-H4, the sim block; H21-VOICE's two heroes' entries; H21-SEATS' lists; the namespace.js block).
  **Fixed**: the sim grant named only "the '== quests' block and its raw `R qst.*` tallies", but S1 also needs the
  guarded `DD.Quests.report(cs)` read inside `fight()` (plan §1.2 (C), addendum-quests §11.2), which the integrator's
  "everything but the '== quests' block" would otherwise also claim. The QUESTS row now names the `fight()` read, the
  three "== quests" sections and the `R qst.*` lines as its block; the integrator's row points at it (same here, above).
- **Manifests**: D2's order holds (quests.js between cameo.js and autoplay.js; priscilla.js then dorkhai.js right after
  gus.js; quests_tests.js right after content_tests.js; the two suites right after hero_gus.js).
- **Stand-in**: all 24 calls of addendum-quests §5 answer without throwing, with plausible and with empty arguments, and
  touch nothing (the core suite). **Fixed**: the registry suite checked only `owner` and `source` as required; it now
  also checks that a def without `name` warns exactly once (`missing required field "name"`).
- **Widenings**: `ROSTER22`, `PENDING_HEROES`, the four SHE lists and `WORN` are exactly D6; a grep of `20|twenty`
  under `tests/` finds no other roster pin (only lint word lists, logs, comments and unrelated numbers).
- **Docs**: §17.1-17.7 and the addenda's §26 texts are in place (the contract's logged deviations aside); nothing
  player-visible moved. Tidied a stray line break in DESIGN's Sustain paragraph ("Each of / h19's three"), no word changed.
- Full `bash tools/test.sh`: PASS, 1419 suites, 178791 assertions, 0 failures, 0 "Error in" lines
  (`.tmp/h21/review-contract/full.txt`). Sanity sim `from=91900 seeds=50`: wins 10/50 (20%, CI 11–33%), act 3 cleared
  28%, doors 98% (65/66), Svammiel 10/13, 0 errors, 0 DD.warn (`.tmp/h21/review-contract/sanity.txt`).
