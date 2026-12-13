# HERO-DAVEPRIME — Dave Prime the Original, the 25th hero (h25)

Owner: `h25:hero-daveprime` (wave 2). Contract: `docs/notes/h25-contract.md`; plan `.tmp/h25/plan.md`; normative spec
`.tmp/h25/addendum-daveprime.md`.

## Files and run commands
- `js/data/heroes/daveprime.js` (the hero, 11 skills, 2 summons, 2 statuses, 3 items, 3 tips, `DD.DavePrime`),
  `tests/content/hero_daveprime.js` (27 suites `hero_daveprime: ...`, the zz probe and the four QA-fix suites included), this note.
- Scratch harness: `.tmp/h25/harness/daveprime/{probe.html,run.sh,dave.js}` (`run.sh` sources `tools/chrome_slot.sh`).
  Scripts `s=draw|trip|double|huddle|sig|skel|idle`; `at=<ms>` freezes the FX that long after the cast (appear / strike /
  vanish frames); `SHOT=<absolute png path>` for a picture. Example:
  `SHOT=$PWD/.tmp/h25/harness/daveprime/out/draw.png bash .tmp/h25/harness/daveprime/run.sh "p=dave.js&s=draw&at=600&wait=900&q=debug%3D1%26fixtures%3D1%26rot%3D0" "" 12000`
- `tools/test.sh "suite=hero_daveprime&isolate=daveprime,passives,enemies/act2,heroes/dorkhai"` while iterating (the
  Proud Pet Parent, skeleton-foe and guild checks skip without those files); a full `bash tools/test.sh` to finish.

## Summary and the user's brief
A happy skeleton with a sword and a smiley shield who calls in Davimoto (a samurai skeleton) and Stepdave (a shambling,
dorky skeleton) for one strike each. Each call is its own skill on its own cooldown, both fit in one turn (2 + 1 AP), and a
Dave vanishes inside the skill that called it (plan D17). He/him; the Daves are "it"; no ties to other heroes.

## Kit (level by level)
- Stats 32 HP (+4 a level; 44 at L4; h25 balance it2: was 30), AP 3, move 4, armor 0, init +1. No flags, no resists.
- **Up Top!** (basic, also his attack of opportunity): 5 damage to an adjacent foe, then 2 Block.
- **Davimoto, Draw!** (start; 2 AP, cd 2): a foe within 4, no LOS, room beside it: 8 / 10 / 12 ignoring Block and armor.
- **Stepdave, No!** (start; 1 AP, cd 2): a foe within 3, no LOS, room beside it: 4 / 5 / 5 (h25 balance it2: was 3 / 4 / 4), then Vulnerable 1 turn (III
  + Rooted 1 turn).
- **Huddle Up!** (1 AP, cd 2): him and hero-side units within 1 / 2 / 2 Huddled until the start of HIS next turn or his
  down (single-target hits from foes not next to the holder deal half); III also 3 Block on him (QA DP-QA-1, h25
  qa-fix:content; was "to their next turn start").
- **Shield Boop** (1 AP, cd 1): 3 / 4 / 5 and push 2 / 2 / 3. **Heads Up!** (1 AP, cd 2, range 4, LOS): 4 / 5 / 6 and
  Dazzled 1 turn. **Big Friendly Swing** (2 AP, cd 2): 5 / 6 / 7 to each orthogonal neighbour foe.
  **You Got This!** (1 AP, cd 2): an ally within 3 / 4 / 4 Inspired 1 / 1 / 2 turns.
  **Dave Group Chat** (1 AP, cd 4 / 3 / 2): both calls ready again (refuses with neither socketed or neither cooling).
  **Pull Yourself Together** (1 AP, cd 2): teleport to an empty tile within 3 / 4 / 5, never provokes.
- **Davalanche!** (signature, 100 Hype, 2 AP): every foe within 2 takes 10 ignoring Block and armor; Stepdave then trips
  each one still standing (Vulnerable 1 turn). Refuses with no foe within 2; never refuses for room.
- **Proud of My Daves** (passive): each Dave that turns up and strikes gives +1 Beaming (max 2); Beaming adds +2 per
  stack to each foe hit by his next sword / shield / skull attack, spent after that skill (a 0 hit or an object hit keeps it).
- Items: The Original Sword (Probably) (legendary weapon, +10%, +2 on the two calls), Hi-Vis Tabard (rare armor, +4 HP,
  +1 armor), Big Carton of Milk (rare trinket, Bring It In 6).

## D9 statement (the one conditional heal)
Bring It In (`lift:daveprime`) is his ONLY HP gain: on a turn of his when both Davimoto and Stepdave strike, he heals 4
(6 with the Big Carton of Milk), self only, once a turn, behind an `active()` check, through
`DD.Act.heal(u, u, n, { via: 'lift:daveprime' })`. A heal of 0 (full HP) does not use up the turn. No HP threshold, no
revive, no cleanse, nothing at combat start; an echoed call adds no second heal; Davalanche! counts as both only when
Stepdave tripped at least one foe still standing. Suite "Bring It In (D9)" pins each point. Ellaria untouched.

## D17 statement (the one-shot Daves)
`callDave()` lands the Dave (`landing()`: pure), summons it with `{ name, noFx: true, noHooks: true }` (no state.rng
draw), strikes ONCE with Dave Prime as the damage source, and removes it in a `finally` through `DD.Act.dismiss`
(feature-detected; the quiet in-file fallback otherwise) - never `Act.kill`. Both summon defs zero any damage they would
take (`modifyFinalDamage`), so a reaction (an explosion on the foe's hit) never kills one. Suite "one-shot Daves (D17)":
each call at each level and the signature, on both paths (dismiss stubbed away once): a Dave existed during the execute,
none active after, the dismissed ones stay listed, no `unit:died`, no "defeated" line, Revenge Arc 0 Block on him and an
ally, the Daves' stat rows zero, his dmg row = the damage dealt, no state.rng draw; previews spawn nobody and match
reality. The kit counter `lingered` read 0 in every sim fight (3 pages, 863 fights).

## Stats counters (`DD.DavePrime.stats(cs)`, plan D18)
Fields in order: `turns`, `draws`, `trips`, `drawReady`, `tripReady`, `drawUsedReady`, `tripUsedReady`, `readyIdle`,
`refusedRoom`, `cut`, `tripped`, `ownDmg`, `doubles`, `heals`, `healHp`, `beamBonus`, `huddles`, `huddled`, `halved`,
`sig`, `chats`, `lingered`, `allyHarm`, `boopBump` (`DD.DavePrime.KIT_FIELDS`). Real fights only (never while simulating).
"Ready" is read at his turn start: the slot off cooldown once the turn's tick is done, AP for it, a foe in range (`ready` if
one has a landing tile, `refusedRoom` otherwise); `readyIdle` at his turn end counts a ready call he did not use.

## Sanity sims (Dec 5; 30 seeds each, stop=2, normal; one page at a time)
| page | party | wins | use-when-ready D / S | calls D / S a fight | doubles | lift fires / HP | Dave share | readyIdle | lingered / allyHarm |
|---|---|---|---|---|---|---|---|---|---|
| k0 300200 | betty, kiri, josiah | 21-26/30 | 68% / 76% | 1.6 / 1.54 | 0.24 | 0.17 / 0.69 | 49% | 0.61 | 0 / 0 |
| k1 300300 | ellaria, biz, zarathor | 23/30 | 69% / 80% | 1.43 / 1.34 | 0.21 | 0.17 / 0.63 | 48% | 0.45 | 0 / 0 |
| k2 300400 | dorkhai, priscilla, josiah | 21/30 | 69% / 69% | 1.56 / 1.49 | 0.17 | 0.14 / 0.55 | 43% | 0.67 | 0 / 0 |

- Inside the T7 gates: Dave share (28-60%), readyIdle (<= 1), refusedRoom (~0), lingered 0, allyHarm 0.
- At the edge: use-when-ready 67-80% (gate 70%). Davimoto calls 1.43-1.6 a fight (aim 1.4), Stepdave 1.34-1.55 (aim 1.6).
- **Under: doubles 0.17-0.24 a fight (T7 gate 0.6) and Bring It In 0.14-0.19 fires / 0.55-0.74 HP (T8 gate 0.4 / 1.5).**
  The AutoPlay terms tried (one change each, k0 page): "finish the double" (+5 on the second call of a turn) and
  "trip first" 2 -> 3 lifted doubles 0.18 -> 0.24 (kept); a hold term (skip a call when the other is ready next turn)
  dropped use-when-ready to 60% at 0.26 doubles (reverted); a narrower hold (Davimoto waits while Stepdave is ready but
  out of reach) read 0.23 (reverted). The two calls drift out of step: Stepdave reaches 3 to Davimoto's 4, and regular
  fights give him ~4-6 turns. Left to the h25 balance pass (plan section 3.4, lever 1 then the numbers); it is a
  structural miss, not noise. Davalanche! was used 0.01 a fight (Hype reaches 100 in ~20% of fights; reported).
- First reading (before the allyHarm fix): 2 of 286 fights had allyHarm > 0 (the world's explosion after his hit); see
  Deviations.

## Engine piece
- `DD.Act.dismiss(unit, { fx, text, log })` landed in wave 0 (green). His file feature-detects it; the suite runs once with
  it stubbed away and the fallback passes the same checks.

## Deviations
- **Passive hook `onTurnEnd`** (not in the addendum's hook list): reads `readyIdle` for the sim (D18 asks for the field).
  Real fights only; no effect on play.
- **The skeleton-foe moment** is tried at each of his turn starts until a qualifying foe is present (then once a fight),
  not only at the first turn start, so a skeleton that arrives as a reinforcement still gets its line. Still once a fight,
  `DD.rng` only, never simulating, `setCosmetic(false)` silences it.
- **Pull Yourself Together's desc** prints `reach(user, 'dav_reassemble', L.r)` (as every other ranged desc of his) instead
  of the bare `L.r`: the same number unless a range effect (Dazzled) applies, so the card never lies.
- **allyHarm** counts a hit of one of HIS skills (cause `skill`, the resolving skill his) on a non-foe, and Boop's bumps go
  to `boopBump` - Deckard's rule. What the world does with his hits (a barrel he breaks exploding, an item's knockback, the
  cursed Flail) is not his kit. The first sim page counted such an explosion twice; a suite pins the rule.
- **AutoPlay terms** beyond addendum 5.4: `dav_trip` trip-first is +3 (addendum +2), and both calls add +5 when the other
  Dave already struck this turn (finish the double). Constants `TRIP_FIRST` / `DOUBLE_WORTH`, never shown.
  **h25 balance it1 (`holdPair`, `HOLD_PAIR` 12):** a call that was NOT ready and useful at his turn start (he walks to
  it) is priced -12 while the other call is free now or next turn and has not struck: he keeps the pair for next turn's
  double. A call ready at turn start, one Group Chat freed this turn, or one whose partner cools 2 more turns is never
  held. It moved doubles 0.22 -> 0.38 a fight and Bring It In 0.18 -> 0.32 fires (600 runs each; `docs/notes/balance.md`
  "h25 pass"). Never shown; the AutoPlay-prices suite pins it.
- **The Davimoto / Stepdave arrival** shows the Dave on Dave Prime's tile for a 120 ms spawn, then the jump (the contract's
  check (c)): `FX.initVis(o, { hidden: true })`, `FX.spawn(o, { at: his tile })`, `FX.jump`. A one-HP bar shows over the
  Dave for the beat it stands there (QA: the harness `draw` frame at 600 ms).
- None of the vanish fallback is used in the real game (the engine has `Act.dismiss`).
- **QA fixes (h25 qa-fix:content, Dec 6), against addendum §7 / §13 / the build brief:**
  - **Huddled's window** (addendum §7 said "until the start of their next turn"): now until the start of HIS next turn or
    his down / death, for every holder (DP-QA-1). His passive gains `onDowned` / `onDeath` (beside `onTurnStart` /
    `onTurnEnd`); the status keeps decay `turnStart` with `turns: 2` / `defaultTurns: 2` as a backstop only (his turn start
    always removes it first). No number moved; AutoPlay prices Huddled as before (`statusGain` does not read turns).
  - **The summons' bark keys** (addendum §13: `spawn` / `strike` / `leave`): `arrive` / `strike` / `leave`. The engine's
    `Act.summon` barks `spawn` at 0.6 BEFORE the jump (a bubble on his tile, then a second one: DP-QA-4); the file now
    voices each call itself, at most one bubble (`SAY_ARRIVE` 0.3, `SAY_STRIKE` 0.3; the leave line `SAY_LEAVE` 0.5 as the
    walk-off float only when it did not speak; `HOLD_MS` 650 lets a spoken bubble be read before it walks off). Davimoto's
    `*click*` / `*bows*` and Stepdave's leave stage direction left the bark pools (they are the floats); the pools hold
    spoken lines only. Cosmetic, `DD.rng`, never simulating.
  - **Eye hue** `SKY` `#7fe3ff` -> `#58a8ff` (still sky blue, off the Skeleton Intern's cyan `#7af0ff`): the addendum's
    "sky-blue eyes" kept, the exact hex is new (DP-QA-3). Lead to confirm (Requests).
  - **Davalanche!'s Daves** pop in on their landing tiles (no jump from his tile: the signature's beat is "they are just
    there"), each on its own FX beat (DP-QA-5).
  - **The overlay draws on portraits** (`o.still`): the shield face, the grin and the band clip, no motion (SCR-2).

## Requests
- **render-ui owner (`js/render/*` / the HP-bar painter; h25 qa-fix:content, DP-QA-5 rest):** a one-beat Dave shows a
  1-HP bar for the beat it stands there (Deviations: the arrival). Suggest skipping the bar for a unit whose summon def
  sets a flag (e.g. `noBar: true`, which both Dave defs would then carry) or for a unit summoned and dismissed inside one
  `execute`. His file cannot reach the bar; nothing in it would change but the flag.
- **Lead / the user:** confirm the new eye hue `#58a8ff` (DP-QA-3; the old `#7fe3ff` read as the Intern's cyan in the
  QA shots). Both shots in `.tmp/h25/qa-fix-content/` (`skel_r200_crop.png`, `gallery2_crop.png`).
- **Integrator (`docs/notes/h25-digest.md`, `tests/content/integration.js`):** wording only, no behaviour.
  - `h25-digest.md` line 63 (the Huddle Up! row) says "Huddled to their next turn start (single-target hits from 2+ tiles
    deal half)". It now reads "Huddled until the start of his next turn or his down (single-target hits from foes not
    next to the holder deal half)".
  - `h25-digest.md` line 224 (the review note that an ally acting after him loses Huddled at its own turn start): fixed
    by DP-QA-1. The ally keeps it to his next turn start.
  - `integration.js` line 1082's comment says "spawn / strike / leave barks". The keys are now `arrive / strike / leave`.
    The check grows every key generically, so it still passes.
- **Lead / integrator (the user's words, relayed): "We also need to correct Ra'el name to Rai'el".** The rename touches
  the shipped `js/data/heroes/rael.js`, its tests, DESIGN, the codex, voice files and any line that names him - files no
  h25 role owns (D12). Nothing in `daveprime.js` names him. Please schedule it (watch the apostrophe rules his suite pins:
  U+0027, the RESERVED list, and every `Rai'el` string match in other heroes' suites and the swap-opener check). **Done by h25:rename (Dec 5).**
- **Owner of `tests/content/passives.js` (lead / integrator; FROZEN-LOUD, fails in the full run):** "passive-table:
  hero-only Blessings work with the real kits they were written for" asserts `Proud Pet Parent on daveprime: the real kit
  brings summons (0)`. He is eligible (`REQ.summoner` reads `def.summons`, which must list both Daves: addendum §4 and the
  `hero.summons` scan), but his summons never outlive the skill (D17), so no pet is alive after `useOn` and his calls are
  `kind: 'attack'`, not `'summon'`. The Blessing IS honest for him (`adopt()` gives the arriving Dave +HP; his passive gives
  Dave hits +%: suite "hero_daveprime: Proud Pet Parent", L1 / L3, preview == reality). Suggested fix in that check:
  `if (hid === 'daveprime') { /* one-shot Daves (D17): pinned by hero_daveprime's Proud Pet Parent suite */ checked++; return; }`
  at the top of the `eligible('rp_proud_pet_parent')` loop (or count arrivals with an `Act.summon` spy). The plan (D19,
  "passives.js never edited") missed that this test file reads him. **Resolved:** "passive-table: hero-only Blessings"
  passes in the full run of Dec 6 (h25 qa-fix:content).
- **h25 balance pass**: T7 doubles (0.17-0.24 vs 0.6) and T8 Bring It In (0.14-0.19 fires vs 0.4) miss on the sanity pages;
  see "Sanity sims" for what was tried. Candidate levers in the addendum's order: an AutoPlay sync term that does not cost
  use-when-ready, then Stepdave range 3 -> 4 (not in the knob list: needs the lead's OK, desc follows) or Group Chat
  cooldown 4 / 3 / 2 -> 3 / 2 / 2.
  **Done by `h25:balance` (Dec 6; `docs/notes/balance.md` "h25 pass"):** AutoPlay `holdPair` (it1) and `readyNow` (it3), HP
  30 -> 32 and Stepdave 3 / 4 / 4 -> 4 / 5 / 5 (it2). At the shipped set: pool 1.13x, forced R_H 0.90, Davimoto / Stepdave
  used on 69.9% / 74.1% of ready turns, Dave share 51.5%, doubles 0.31 and Bring It In 0.26 fires / 1.03 HP a fight (both
  still under their gates: structural, a design call for the lead; Stepdave range 4 read 0.49 doubles on probes),
  lingered 0 and allyHarm 0 on every page.

## DESIGN §6 brief (h25)
The brief in DESIGN §6 (addendum §25) matches the build. QA fix (h25 qa-fix:content): the brief line and the §6.1
bullet now say Huddled lasts until his next turn or his down (DP-QA-1) and that his eyes are sky blue, bluer than the
Intern's cyan, with a wide open grin (DP-QA-3, voice-5).

## READY
READY: h25 hero

## Review (h25)
`review:daveprime` (Dec 5). Start check: HEAD 321457a, D12 holds (`git status`: no shipped hero file, hero suite or
hero note of the 24 changed; nothing of this cluster outside its three files and the harness). Every claim below was
run, not read.

**Played through the real input path** (`.tmp/h25/harness/daveprime/review.js`: `DD.HUD.select` / `pressSlot` / `hover` /
`click` / `endTurn`, enemies on their own AI; out in `review/*.json`):
- Alone with a Skeleton Intern: Stepdave, No! then Davimoto, Draw! by hotkey; the hover hint said "Hits 1 foe for 10 ·
  💚 you heal 4", reality 10 and +4 (Bring It In once), Beaming 2; next turn Up Top! 9 (5 + 4) and 2 Block, Beaming
  spent; then plain 5s. The intern exchange played on its own roll (intern pool). Every preview == the HP change.
- With Ellaria and Biz, Proud Pet Parent L1 on him: hint "Hits 1 foe for 9", dealt 9; the corgi and both robots untouched.
- A boxed-in foe: the hover hint "✖ No room for Davimoto next to that foe.", the click did nothing (3 AP kept, no unit);
  Stepdave refused at arming with the HUD's range line; a corridor foe: Davimoto landed beside it and struck.
- A barrel aimed with Davimoto, Draw!: the barrel broke (5), no Dave, 2 AP and the cooldown spent (D1).
- The Rat King: Davimoto III 12; Group Chat reset it; next turn Stepdave 4 then Davimoto 15 (Vulnerable), heal 4.
- Act-2 casters with Huddle Up! II: holders and the estimate (8 -> 4 before armor) right. Note: an ally who acts after
  him in the round loses Huddled at its own turn start, before later enemies act (the desc's "until the start of their
  next turn", Block's window; reported, not changed).
- Every run: 0 Daves active at any turn start, 0 `unit:died` / `Act.kill` for a Dave, 0 warnings.

**Forced-party sims** (`simwatch.sh` = `tools/sim.sh` + `turnwatch.js`, which counts an active Dave at EVERY unit's turn
start, `unit:died` / `Act.kill` / "defeated" lines for a Dave, summons vs dismisses; 30 seeds, stop=2, dump=1, normal):

| page | party | wins | D / S use-when-ready | doubles | lift fires / HP | Dave share | turn starts, Dave alive | summoned = dismissed |
|---|---|---|---|---|---|---|---|---|
| 301000 | ellaria, biz, kiri | 28/30 | 63% / 75% | 0.15 | 0.15 / 0.5 | 49% | 10,719, 0 | 832 = 832 |
| 301100 | dorkhai, priscilla, marwyn | 12/30 | 69% / 75% | 0.23 | 0.23 / 0.8 | 49% | 10,625, 0 | 756 = 756 |
| 301200 | slate, hjalmar, corelos (no healer) | 6/30 | 65% / 69% | 0.18 | 0.18 / 0.7 | 50% | 8,870, 0 | 631 = 631 |
| 301300 | josiah, rasma, zarathor | 23/30 | 62% / 75% | 0.20 | 0.20 / 0.7 | 47% | 10,424, 0 | 802 = 802 |

1,021 fights: 0 errors, 0 `DD.warn`, 0 stalls, `lingered` 0, `allyHarm` 0, 0 deaths / kills / "defeated" lines of a
Dave, `lift:daveprime` to others 0. Jobs land on him (301100: held 1.97, done 1.43 a fight; `dor_seal` uptime 41%).
**Gate misses (passed on to h25:balance):** Davimoto use-when-ready 62-69% (T7 70%) on all four pages; doubles
0.15-0.23 (T7 0.6); Bring It In 0.15-0.23 fires / 0.5-0.8 HP (T8 0.4 / 1.5). Likely cause: next to an unarmoured foe
three Up Top!s (15 + 6 Block) out-price Davimoto (8 for 2 AP) in the dry run, and a double needs a foe within 3 at his
turn start with no move.

**Fixes (tests only; the hero file needed none):**
- The `finally` had no test: a mutant with the strike and the vanish in sequence (no try / finally) passed the whole
  suite. New: in "one-shot Daves (D17)", a strike that throws mid-execute (Davimoto, Stepdave, Davalanche!) still
  dismisses the Dave, never a death, Revenge Arc 0 (the intentional error is removed from `DD.problems`).
- "No Dave active at ANY unit's turn start" was only read at his own turn start (`lingered`): the AutoPlay battles and
  the zz probe now count it over every `turn:start`.
- Beaming on his attack of opportunity (Up Top!) was untested: now +2 on the AoO, Beaming spent, 2 Block.

**Mutants** (`review/test_mut.html` + `mut.sh`, scratch copies, the real file never changed): `HUG` 4 -> 5 fails 3
suites (8 asserts); the `finally` deleted fails 7 suites (41); strike-then-vanish without `finally` fails the new
assert (4). Suite now 23 suites, 792 asserts.

**Shots** (`review_shot.js`, `review/*.png`, each Read): he reads as the hero beside the Skeleton Intern and the
Work-Study Skeleton (lime hi-vis tabard, smiley shield, sword, gold turn ring) at rot 0 and 90; Davimoto (kabuto,
dark armour) and Stepdave (purple, glasses) are clearly told apart and from the foes; Davimoto's strike frame ends on
its landing tile with the `*click*` bark, both barks verbatim.

**Full run** (`review/full.txt`): 1610 suites, 205,859 asserts ok, 1 failure: the passives.js Proud Pet Parent on
daveprime assert (below, its owner's); no "Error in", 22 hero_daveprime suites PASS + the zz probe SKIP (sim=1 only).

**Text**: suite lints green; re-read by hand: no sentence naming Davimoto or Stepdave carries he / she, "Prime" only
in his name (and Davimoto's "Smile less, Prime."), no other hero named, the summon barks verbatim from addendum §13.

**Passed on**: the T7 / T8 misses (h25:balance); `tests/content/passives.js` Proud Pet Parent on daveprime (its
owner, see Requests); a tracked single-target boss wind-up (Galbraith's Power Word: Ouch, Disintegrate) from 2+ tiles IS
halved by Huddled, as the desc and addendum §7 say (only area wind-ups are exempt) - the lead's brief said "never
wind-ups": a lead call; the Rai'el rename (lead).

## QA fixes (h25 qa-fix:content, Dec 6)
Owner of this pass: `h25:qa-fix:content`. Files: `js/data/heroes/daveprime.js`, `tests/content/hero_daveprime.js`,
`js/data/svammiel_lines.js` (the h25 block only), `docs/DESIGN.md` (the h25 brief and §6.1 bullet), this note. No number
changed (no enemy row, none of his); D17, the D9 guard, the "it" rule and the layout fit proofs untouched.

| finding | result | how | pinned by |
|---|---|---|---|
| DP-QA-1 Huddle window | fixed | Huddled lasts until the start of HIS next turn (his passive's `onTurnStart` removes every Huddled he gave, before the decay step) or his down / death (`onDowned` / `onDeath`); `turns: 2` is only a backstop (decay `turnStart`, `defaultTurns` 2). An ally who acts after him keeps it through the enemies' turns, so his estimate on his turn equals the hit. Descs (skill, status chip, DESIGN) say so. `DD.DavePrime.unhuddle(u, reason)` | "Huddle Up! window (QA DP-QA-1)": both turn orders, estimate == hit (4 not 8), `halved` > 0, removed at his turn start, his down ends it, a preview huddles nobody |
| DP-QA-3 hero at a glance | fixed | the shield face is a bold sunny disc (r 4.7) with ink eyes and a thick smile, drawn in every pose over the boss and seam; the tabard bands are clipped out around the shield; the grin paints the base teeth bar over and draws a wide open mouth with a white teeth band and a thin outline; eyes `SKY` `#7fe3ff` -> `#58a8ff` (the Intern's eyes are `#7af0ff`) | "hero-at-a-glance cues (QA DP-QA-3 / SCR-2)" (recording painter: idle / attack / cast / hurt, normal and portrait) |
| SCR-2 portraits | fixed | the overlay no longer skips `o.still`: portraits show the shield face, grin and band clip (no bob) | same suite, the `still` rows |
| voice-1 one bubble a call | fixed | each call rolls once on `DD.rng` (never simulating): 30% an arrive bubble after the jump (1.5 s), 30% a strike bubble (0.95 s), else none; when it spoke the vanish waits 650 ms so the bubble is read while it stands there; when it did not, 50% a leave line from its pool as the walk-off float, else the default (`*click*` / `*clatter*`) | "the Daves' lines and beats (QA voice-1 / DP-QA-4 / DP-QA-5 / DP-QA-6)" |
| DP-QA-4 engine spawn bubble | fixed | the summon bark key `spawn` -> `arrive`: `Act.summon`'s own `maybeBark(u, 'spawn', 0.6)` finds no pool, so no bubble before the jump. Davimoto's strike `*click*` and leave `*bows*`, and Stepdave's leave stage direction, became spoken lines (the floats keep the stage directions) | same suite: a roll sweep shows at most 1 bubble, no float repeats a pool line, no bubble in a preview |
| DP-QA-5 Davalanche! staging | fixed | each Dave pops in on its own beat (`sigArrive`: hidden, 8 particles in its colour, a 160 ms spawn) before its strike: spawn, beam, death FX for Davimoto, then spawn, lunge, death FX for Stepdave | same suite, FX order |
| DP-QA-6 icon | fixed | Davalanche! `💀` -> `🎉` (`💀` stays Heads Up!'s alone; 11 unique icons) | same suite |
| voice-2 interns / dancers | fixed | intern and dancer pools also draw the shared exchanges (`skelLines(pool)` = own + `any`); one new exchange each | "voice fixes (QA voice-2 / -3 / -4 / -6)" |
| voice-3 lowhp | fixed | `Okay! Bit worried now! Still happy! Mostly happy!` (ends upbeat) | same suite |
| voice-4 tip 3 | fixed | `Up Top! is a high five with a sword: every hit on a foe also gives Dave Prime 2 Block.` (exact: 2 Block on each foe hit) | same suite |
| voice-5 DESIGN | fixed | DESIGN §6 brief and §6.1 bullet: the Huddle window, the eye hue and the grin | read by hand |
| voice-6 smile / hi-vis jokes | fixed | two skeleton-foe `any` lines that repeated his own smile / hi-vis gags rewritten (bones / milk, swords); Svammiel roast 4 `Prime? You're a skeleton, Dave. ...` -> `Prime, Dave? You peaked underground. Literally.` (one "you're a skeleton" roast left; boss_goats SPLIT regexes still match) | same suite; `boss_goats` and `svammiel_lines` suites green |

**Numbers** (stock `tools/sim.sh`, `healers=ellaria,josiah,valdris&raw=1&verbose=1&seeds=100`, normal, one page at a time;
raw pages in `.tmp/h25/qa-fix-content/`). Only DP-QA-1 can move a number: every other fix is cosmetic (`DD.rng`, FX,
text) and draws nothing on `state.rng`. BEFORE = the old window (holders' own turn start), AFTER = his next turn start
or his down, on the same seeds:

| page | wins (95% CI) | act 3 cleared | Huddle casts / holders / HP saved a fight | HP saved a cast | doubles | Bring It In fires / HP | D / S use-when-ready | Dave share | lingered / allyHarm |
|---|---|---|---|---|---|---|---|---|---|
| T_A 326500 BEFORE | 30% (22-40) | 43% | 0.41 / 1.08 / 0.39 | 0.93 | 0.37 | 0.29 / 1.17 | 73% / 76% | 50% | 0 / 0 |
| T_A 326500 AFTER | 29% (21-39) | 40% | 0.36 / 0.98 / 0.53 | 1.48 | 0.35 | 0.28 / 1.12 | 73% / 76% | 50% | 0 / 0 |
| C2 audit 323300 (old window) | 69% (59-77) | 77% | 0.42 / 1.18 / 0.31 | 0.74 | 0.33 | 0.24 / 0.95 | 70% / 75% | 51% | 0 / 0 |
| C2 326600 AFTER (daveprime, ellaria, kiri, zarathor) | 69% (59-77) | 73% | 0.37 / 1.05 / 0.46 | 1.25 | 0.37 | 0.28 / 1.08 | 72% / 79% | 51% | 0 / 0 |

- The fix moves only the Huddle readings: HP saved a cast 0.93 -> 1.48 (+59%), a fight 0.39 -> 0.53 (by kind: regular
  0.13 -> 0.24, elite 0.05 -> 0.32, mini 0.74 -> 0.99, boss 1.05 -> 1.2). That is still about 1% of his 49-51 damage a
  fight: no hidden tank lever. Wins 30 -> 29 on the same seeds and act 3 cleared 43 -> 40 are noise (the runs diverge
  after the first Huddle). The audit's forced T_A point (323000, 24%, 17-33) and T5n's R_H do not move beyond noise. C2 (other
  seeds than the audit's) reads the audit's 69% exactly, with HP saved a cast 0.74 -> 1.25. Ellaria's party stays far
  above the 52% floor. The
  casts drop (0.41 -> 0.36) is most likely the diverged runs too. AutoPlay prices Huddled the same (`statusGain` does not
  read turns), and no holder still has it at his turn start, when he would cast it again.

Full run after the QA fixes (`.tmp/h25/qa-fix-content/full.txt`, `DD_CHROME_SLOTS=2 bash tools/test.sh`): PASS, 1627
suites, 206,604 asserts, 0 failures, 0 "Error in". hero_daveprime: 26 suites PASS and the zz probe SKIP (sim=1 only).

## Accepted (Dec 6)
The user accepted the shipped numbers: about one double call every three fights (T7 0.30 a fight, T8 Bring It In 0.24
fires) stands. Stepdave, No! stays at reach 3.

## v3.7 lift (Fair Fights, Dec 13; v37:lifts-a; plan `.tmp/bal-v37/lifts/plan.md` §3 BIG)
The user (Dec 7): the healers are outliers; "bring other characters up rather than nerf winrate across the board". Every
number below goes up; nothing of his goes down (a double turn heals 6, was 4; with the Milk 8, was 6).
### What changed
- **Bring It In on every Dave**: each Dave that strikes on his turn hugs him on the way out for 3 HP (4 with the Big
  Carton of Milk), once per Dave per turn, so a turn when both strike heals 6 (8); v3.6 healed 4 (6) and only on a turn
  both struck. `HUG` / `HUG_MILK` 4 / 6 -> 3 / 4 per Dave (`js/data/heroes/daveprime.js` 34); `struck()` (271) calls
  `bringItIn(u, kind)` on every strike (the `doubles` tally is unchanged); `bringItIn()` (318) keeps one hug per Dave per
  turn in `data.dav.hug = { turn, davimoto, stepdave }` (replaces `healTurn`); a hug that heals 0 does not use up that
  Dave's turn; the log line names the Dave ("Davimoto hugs Dave Prime on the way out."). Still his one heal, self only,
  behind `active()`, label 'lift:daveprime' (the sim's WORN entry stays). Davalanche!: Davimoto's cuts always hug him;
  Stepdave's only when he turns up (a survivor), so a Davalanche! that kills everything with the cuts now heals 3.
- **Armor 0 -> 1** (1222): the smiley-face shield. The Hi-Vis Tabard's +1 stacks (2).
- Texts: the passive (404: "... Bring It In: each Dave that strikes also hugs him on the way out, and Dave Prime heals 3
  HP (once per Dave per turn)."; liveDesc 4 with the Milk), the Milk ("Each Dave's hug (Bring It In) heals 4 HP instead of
  3."), the loading tip ("... 3 HP each, once a turn. Call both on one turn for 6.").
- HUD preview, DD.AI.estimate, AutoPlay: the hug happens inside the call's execute, so each call's preview shows +3 on
  him and the exact pass reads that dry run; armor is in AI.estimate (a foe's 4 reads 3) and every preview. The quick
  pass prices a call's hug with `hugQuick(ctx, kind)` (308: `healWorth(him, hugHp)`, 0 in the exact pass, on an object
  hit, once that Dave hugged him this turn, or at full HP), added to both calls' aiScore; `HOLD_PAIR` / `DOUBLE_WORTH`
  are unchanged.
### Why (lifts plan §1)
Bottom of the hard pages (0.55x on P, 0.48x on Q; 33.3% no-healer, n 18), 0.80x over the four v3.7 pages, 0.90x v3.6;
downs 0.31 a fight on P+Q, the second highest; his heal fired 0.42 times a fight (1.17 HP). Expected: the hug ~1.2 ->
~3.5 HP a fight; armor ~+4 a regular fight and ~+10 a boss fight (rays, Fudged Rolls and the gavel are skill hits):
~+6 a fight.
### Tests
`tests/content/hero_daveprime.js`: the stats pin (armor 1), the text pins (the passive's 3 / 4, the Milk, the log lines),
the Bring It In suite (now "each Dave that strikes hugs him for 3 ... once per Dave per turn": two hugs of 3 on a double
either order, no second hug from either Dave the same turn, a 0 hug spends nothing, 4 + 4 at 1 HP with the Milk, a
downed Dave Prime heals nothing, Davalanche! 3 + 3 with a survivor and 3 when the cuts kill everything, Echo Chamber
still one hug per Dave), the Tabard (armor 2), the sim counters (both hugs counted) and the suite "hero_daveprime: v3.7
lift - armor 1 (the smiley shield), and every Dave that strikes hugs him for 3 (preview, AutoPlay quick price)" (armor
and AI.estimate, a single call's preview +3, hugQuick in both passes, after the hug, and for the other Dave).
### Deviations
- None. (The plan let the builder add the single hug's worth to the calls' AutoPlay value; it is added in the quick pass
  only, as Pebbles' and Zarathor's heal terms are, so the exact pass never counts it twice.)
### Requests
- None (he is not in `docs/notes/v2-digest.md` §2; the sim's `WORN['lift:daveprime']` still reads the Milk).

## v3.7 lift review (v37:lifts-a:review, Dec 13)
Checked against the lifts plan and 23eecfe: both lifts built as planned; every text reads its constant; the preview shows
each hug, AI.estimate the armor, and no preview, AI.estimate or turnPlan leaks `data.dav.hug` while he is hurt (probe).
### Fixed
- `hugQuick` (AutoPlay quick pass) priced a hug for any hurt unit holding a Dave call (a knight with `dav_trip`: 4.5),
  though `bringItIn` needs Dave Prime's own `data.dav` and no hug comes. It now returns 0 unless the user is Dave Prime
  with his bookkeeping (`isDave(u) && peek(u)`). Pinned in the v3.7 lift suite ("a hurt knight holding Stepdave, No! is
  priced no hug").
### Deviations
- Edge case of the plan's per-Dave rule, kept: at full HP the first Dave's hug heals 0 (and stays unspent); if he is then
  hurt before the second Dave strikes the same turn (an attack of opportunity on a walk between the calls), that turn
  heals 3 where v3.6's double healed 4. Every other turn heals as much or more (3 for a single call, 6 / 8 for a double).
  Left for the lead's ruling (a "pending hug" would fix it but adds a clause to the passive).
### Requests
- Lead: `tests/sim/sim.js` 205's comment still says the Milk "lifts his Bring It In from 4 to 6"; it is 3 -> 4 a Dave now
  (comment only; the WORN entry is right).
