# h23 digest: Deckard and Ra'el (v3.5, heroes 23-24)

Owner `h23:integrate` (plan `.tmp/h23/plan.md` 2.3). The user's words and the binding correction are in `.tmp/h23/request.md`:
"The dread form is buffing him, rather than him being afraid. It is the enemies who fear." Everything below is a reading of the
tree after wave 2 and its reviews; the balance pass comes next and owns the numbers.

## 1. What was built, and where

| Area | Files | What |
|---|---|---|
| Deckard the Trustworthy (Human Fey Warlock, he/him) | `js/data/heroes/deckard.js`, `tests/content/hero_deckard.js` (14 + 3 review suites), `docs/notes/hero-deckard.md` | 11 skills, statuses `dec_dread` (the form: a BUFF on him) and `dec_fear` (a foe-held debuff), 3 items, Dread Dividend (his one conditional heal), `DD.Deckard.stats` |
| Ra'el the Controlled (Elf Wildfire Druid, he/him) | `js/data/heroes/rael.js`, `tests/content/hero_rael.js` (21 + 5 review suites), `docs/notes/hero-rael.md` | 12 skills, the flying Flaming Orb summon `rae_orb_summon` (one skill, Scorch), the `rae_wildfire` surface, Kindled, 3 items, Marshmallow Break, the Pebbles pair `DD.Rael.PEB` (9 moments, 35 exchanges), `DD.Rael.stats` |
| Voice | `js/data/svammiel_lines.js`, `js/data/bosses/{svammiel,goats,league,galbraith,gardener,coven}.js`, `js/data/events.js` and their suites | Svammiel's roasts / backs / reacts for both, the two `barks.named` lines, the goats' couplets, optional villain lines, one hero event each (Ra'el's resolve text carries one Pebbles sentence when Pebbles is in the party) |
| Seats | `js/ui/ui.js` (`UI.HERO_ORDER`), `js/render/renderer.js` (`TITLE_SLOTS`, fallback order), `tests/ui_tests.js`, `tests/render_tests.js` | order `... priscilla, dorkhai, deckard, rael, benedick`; Deckard seat [0, 1], Ra'el [5, 6] (south of Pebbles), Benedick index 23 at [4, 6]; 24 cards fit with no CSS change |
| Sim | `tests/sim/sim.js`, suites in `tests/docs_tests.js` | `KIT_STATS`, "== hero kit counters" section, raw `kit.<id>.*` lines, `WORN['lift:deckard']` / `['lift:rael']` |
| Contract | `docs/ARCHITECTURE.md` section 1 (h23 table), `docs/DESIGN.md`, `docs/notes/h23-contract.md`, name-word fix (`actions.js`, `ui.js`, `svammiel.js`, suites) | Ra'el with the straight apostrophe is one name word for the party filter |
| Integration (this note) | `tests/content/integration.js`, `tests/content/shared.js`, `README.md`, `docs/DESIGN.md` | see 2 |

## 2. What the integrator did

- `ALL` and `REAL` += `deckard`, `rael` (LAST, once both registered); `HERO_PREFIX` += `dec|rae`; `PENDING_HEROES = []`; `CONSTRUCTS.rael = ['rae_orb_summon']`
  verified (`h.summons` is exactly that; the orb's texts are pronoun-free); the construct loop's skill floor is per owner (1 for Ra'el's one-skill orb, 2 for Biz's robots).
- Pronoun sweep with 24 heroes (both he/him; "Ra'el" with the apostrophe matches the name regexp); it walks `DD.Rael.PEB` too (a sentence naming both heroes is skipped by
  the sweep, so those were hand-read: every Pebbles / Ra'el line speaks of Ra'el as he / him or by name, "master" only in the hello pool). Deckard's custom pools live
  in his `barks` and are walked by the sweep. Roster log "24 with the full h23 content". `boss_svammiel.js` `===` holds with 24 registered. `OPT_OUT` unchanged (no `target.objects: false`).
- Determinism 4th party (`deckard, rael, pebbles, betty`): an act-4 door fought twice by AutoPlay with every cosmetic pool grown (party barks, the summons' barks,
  every `DD.Rael.PEB` exchange): bit-identical result, round, `state.rng` state, Hype, every unit's HP and tile, and the same mechanics log line for line.
- Forget-rule twin (logged, never pinned): Drop the Smile and Flaming Orb each carry a string `forgetWarning`, so a lone socket keeps them (`protected true`, not tagged `shapeshift`).
- The cross-hero suites (7, in `tests/content/integration.js`, "integration: h23 - ..."): Ra'el with Pebbles (the pair's lines only with both active; every number, the Wildfire
  surface and the `state.rng` stream identical with a stand-in fire ally; Pebbles down: only `pdown` lines); A Day's Work on Ra'el counts the orb's damage and a Guild Seal adds
  +1 to his own hit and never to the orb's; Pest Control (Frightened never pays, Charm and Confuse do) and the form plus a seal on one hit (+2 and +1); fear on a boss
  and an immovable foe (half damage, no flinch) and on a stun-immune foe (Frightened and backs off), Dread Dividend on Ra'el's kill; Priscilla's errand (a Wildfire kill drops
  a specimen and pays Marshmallow Break once; a flinch kills nobody and drops nothing; the kill of a Frightened foe pays Dread Dividend and a specimen); both heroes in
  one round with allies and the orb around the blast (Fairy Lights on the orb's ring, both signatures: zero ally harm, `allyHarm` 0 / 0); a job, two seals and a Gold Star on
  each new hero change no desc and previews equal the real hit.
- README: "pick 4 of 24", Deckard and Ra'el in the party line, a `**Version 3.5:**` line; the v3, v3.3 and v3.4 lines word for word; no act-4 word.
- DESIGN: the two section 6 subsections gained a Role / Stats / Basic / Start / Pool / Signature / Passive / Items paragraph and the Sustain line for Deckard; the Dread-form
  wording is the user's correction (the form buffs him, foes fear); 6.1, the Sustain paragraph and the reserved names were already in sync with the notes (neither hero note
  records a deviation from the pasted brief).
- Two small fixes in other owners' files, because the name-words suite blocked the full run: `js/engine/actions.js` and `js/ui/ui.js` key their hero-name cache by the joined
  hero ids (it was keyed by the hero COUNT, so swapping the real Ra'el for a stand-in with the same count served a stale list), and `tests/engine_tests.js` exempts the
  intended `heroes/rael: [] -> ["Ra'el"]` change from "no registered name changes its words".

## 3. The two kits

**Deckard** (24 HP +4, AP 3, move 4, armor 0, init +2; basic Courtesy Bolt 5, range 4, never Frightens)

| skill | AP / cd | I | II | III |
|---|---|---|---|---|
| Drop the Smile (starter) | 1 / 4, 3, 4 | the form 2 turns: +2 damage per skill hit, 1 less taken per skill hit, his skills Frighten every foe they hit | cd 4 | 3 turns |
| Sweet Nothings (starter) | 1 / 4, 3, 3 | Charm 1 turn, range 4, not bosses | range 5 | + Marked 3 |
| Fair Trade | 1 / 3, 2, 2 | swap with a foe, Confused 1, range 4 | range 5 | + 4 Block |
| Wicked Glamour | 2 / 1 | 8 + Dazzled 1 | 10 | 12 |
| Fairy Lights, Darling | 2 / 2 | 4 each + Marked 2 | 5 | 6 + Marked 3 |
| No Strings Attached | 1 / 2, costs 3 / 2 / 2 HP | ally Empowered, range 4 | range 5 | + 3 Block |
| Make an Example | 2 / 1 | 5 (+4 if Frightened), range 3 | 6 (+5), 4 | 7 (+6) |
| Gracious Exit | 1 / 3, 3, 2 | up to 3 tiles | 4 | 4 |
| Lovely Hair, Honestly | 1 / 3, 2, 2 | Inspired 2 | | Inspired 3 |
| Entirely Without Malice (100 Hype) | 2 | the form (3 turns), then 8 (+2) to every foe within 4, Frightened | | |

Frightened (foe-held, 1 turn): at its turn start it backs off 2 tiles over plain ground; its hits on him deal half; bosses and immovable foes stay put but still deal half; not stun-like.
Dread Dividend (his one heal): a foe he Frightened is defeated: 4 HP (6 with the Silk Waistcoat), once a round, self only, `lift:deckard`.
Items: The Gentleman's Cane (+10% damage, the form 1 turn longer), Silk Waistcoat of Unlimited Confidence (+4 HP, Dividend 6), The Very Nice Ring (Sweet Nothings and Fair Trade +1 range, No Strings 1 less HP).

**Ra'el** (24 HP +4, AP 3, move 4, armor 0, init 0; basic Strike a Match 4 fire + Burn 1, range 4)

| skill | AP / cd | I | II | III |
|---|---|---|---|---|
| Flaming Orb (starter) | 2 / 3, 3, 2 | orb 8 HP, Scorch 3 | 10 HP, Scorch 4 | 12 HP, Scorch 4 + Burn 1 |
| Flaming Stick (starter) | 2 / 1 | 7 + Burn 1, range 5 | 9 + Burn 1 | 11 + Burn 2 |
| Wildfire | 2 / 2 | Burn 2, 2 rounds | 3 rounds | Burn 3, 3 rounds |
| Flashover | 1 / 2 | 2 per stack (max 8), adjacent Burn 1 | 3 per stack (max 12) | Burn 2 |
| Fan the Flames | 1 / 2 | +as many stacks, at most 2 | 3 | 4 |
| Backdraft (around the orb) | 1 / 3 | 3, push 1 | 4 | 5, push 2 |
| Cinder Step | 1 / 2 | range 4, Wildfire 2 rounds | range 5 | 3 rounds, 3 Block |
| Hot Potato | 2 / 1 | 5, hop 4 | 6, hop 5 | 7, hop 6 |
| Heat Haze (around the orb) | 1 / 2 | r 1, Weakened 1 turn | r 2 | 2 turns |
| Nature's Reset Button (100 Hype) | 2 | 10 fire + Burn 2 to every foe within 3 of the orb (of him with none); the ground burns as Wildfire | | |

The orb: flying hero-side summon, one at a time, 2 AP of its own, moves 3, never provokes, fire-proof, Scorch once a turn (a gate, not a cooldown); foes only are ever hurt.
Controlled Burn: a Kindled foe dies Burning, adjacent foes Burn 2. Marshmallow Break (his one heal): 3 HP (5 with Marshmallow on a Stick), once a round, self only, `lift:rael`.
Items: The Eternal Pilot Light (+10% damage; the first destroyed orb refunds Flaming Orb's cooldown), Flame-Retardant Robe (Allegedly) (+4 HP, +1 armor), Marshmallow on a Stick.

## 4. Sim kit counters (iteration "int")

Pages: `.tmp/h23/bal/int/` (normal 162000-162599 in six pages; forced 162600-162699; C1, C2 and pair P at 162600). Pooled by `.tmp/h23/bal/compose_int.sh`
(the heal / h19 scripts, `lifts.awk` with the two new WORN labels, `.tmp/h23/bal/scripts/kit.awk`). Every page: 0 errors, 0 DD.warn, 0 stalls in the forced pages; `allyHarm` 0 in every fight of both heroes on every page.

**Kit counters, 600 normal runs (Deckard 870 fights, Ra'el 1196 fights) against plan T7 / T8 / T10**

| counter | reading | target | verdict |
|---|---|---|---|
| Deckard form entry | 51.8% of fights | 65-95% | UNDER |
| Deckard form uptime | 20.0% of his turns | 25-50% | UNDER |
| Deckard foes Frightened a fight | 0.13 (0.23 a form) | 3-10 | UNDER (far) |
| Deckard flinches a fight | 0.04 | >= 1.5 | UNDER (far) |
| Deckard Make an Example | 0.02 uses a fight (a starter-less pool) | on a Frightened foe >= 60% | not readable |
| Deckard Sweet Nothings + Fair Trade | 1.0 + 0.36 a socketed fight | 1.0-3.0 | in |
| Dread Dividend | 0.03 fires, 0.12 HP a fight | 0.5-1.2 fires, 2-6 HP | UNDER (far) |
| Deckard signature | 0.00 uses a fight | | Hype never reaches it |
| Ra'el orb in a fight / by round 2 | 96.7% / 87.1% | >= 90% / >= 80% | in / just over 80 |
| orb survives >= 2 of its own turns | about 2.0 rounds alive per orb | >= 50% of conjures | not read per orb (mean 2.0) |
| Scorch uses a fight / foes a use | 0.90 / 1.34 | >= 2 / >= 1.8 | UNDER |
| orb share of his damage | 7.7% | 25-40% | UNDER |
| Controlled Burn jumps a fight | 1.79 | >= 0.5 | in |
| Wildfire burns a fight | 0.30 | >= 1 | UNDER |
| Marshmallow Break | 1.01 fires, 3.16 HP a fight | >= 0.8 fires, 2.4-9 HP | in |
| Ra'el signature | 0.00 uses a fight | | Hype never reaches it |
| Pebbles exchanges (T9) | 3.54 a fight on page P (3.46 on C1) | >= 2 | in |
| `lift:rael` / `lift:deckard` to others | 0 / 0 | 0 | in |

**Gate targets, 600 normal runs, n = 600, 95% Wilson (v3.4 baselines in brackets)**

| target | reading | verdict |
|---|---|---|
| T1 four-act campaign | 24.2% (145 / 600, 20.9-27.7%) [26.3] | in [23, 28] |
| T2 act 3 cleared | 33.2% (199 / 600, 29.5-37.0%) [34.0] | in [28, 35] |
| T3 Svammiel | 83.8% (145 / 173, 77.6-88.6%) [85.4]; rounds 12.43 [12.4] | in [80, 85]; rounds <= 13.9 |
| T3 doors | 97.1% all (885 / 911); coven 95.7, galbraith 96.7, gardener 97.8, goats 98.3, league 97.3 [98.0] | in [91, 98.5] |
| T3s stalls | 0 / 7389 fights (forced pages: 0; buga TA 2 stalled runs of 100, 0 fights capped) | in |
| T4 brutal / casual | NOT RUN at "int" (the plan's int is 600 normal runs) | balance pass |
| T6 healing others a fight | josiah 15.5, ellaria 10.6, valdris 3.8 [15.3 / 10.8 / 3.4]; `lift:deckard` and `lift:rael` to others 0 | in (Valdris above its v3.4 reading) |
| T10 `lift:deckard` | 0.03 fires, 0.12 HP a fight (waistcoat-worn 0.05 fires) | UNDER (0.5-1.2 / 2-6) |
| T10 `lift:rael` | 1.59 calls a fight (1.01 of them Marshmallow fires counted by the kit), 3.16 HP (Marshmallow-worn 1.59 / 5.20) | in (>= 0.8, 2.4-9) |
| T11 other lifts | `lift:dorkhai` 2.35 fires 5.86 HP [2.46 / 6.18]; `lift:priscilla` 0.82 fires 3.63 HP [0.81 / 3.66]; Pebbles 1.84 fires 4.79 HP | within noise |
| E Ellaria's parties | 55.9% (57 / 102, 46.2-65.1%) [53.2] | n 102 < 150; above the 52% floor |
| T12 | every page 0 errors, 0 DD.warn; full `tools/test.sh` PASS | in |

**Hero shares (T5n)**: the median four-act run-win share is 21.0% (24 heroes; act 3 cleared 31.1%).
- Deckard: pool 15.9% (13 / 82, 9.5-25.3%) = 0.75x the median, within noise (inside [0.67, 1.50], the interval holds 21.0%); forced R_H 0.86 (0.60-1.22), in band
  (decided runs 36 / 200 = 18.0% against the reference 21.0%: Betty 22.5%, Buga 19.6%; T_A 32%, T_B 4%).
- Ra'el: pool 30.0% (27 / 90, 21.5-40.1%) = 1.43x, within noise but above the 1.30x "next Biz" finding line; forced R_H 1.21 (0.89-1.64), in band. A finding for the balance pass.
- Master Dorkhai (first post-buff reading, report only): pool 15.0% (17 / 113) = 0.71x; forced R_H 0.83 (0.58-1.19) [v3.4: 0.61 / 0.75].
- The other pool shares (v3.4 in brackets): Biz 1.44x [1.38 / 1.61], Gus 1.36x [1.09 / 1.17], Priscilla 0.93x [1.32], Rasma 0.74x [0.90 / 0.85], Zarathor 1.46x, Pebbles 0.89x, Syllamin 1.42x, Corelos 1.02x.
  Single-page-set noise is large (n about 100 a hero); Priscilla (1.32 to 0.93) and Gus (1.09 to 1.36) are the movers to read at the final gate.
- Without each new hero (600 runs): with Deckard 15.9% vs without 25.5%; with Ra'el 30.0% vs without 23.1%.

**Coverage pages (report only)**: C1 deckard, rael, pebbles, dorkhai: 7% four-act (7 / 100), act 3 cleared 17%, errors 0, `lift:dorkhai` 2.16 fires, pair exchanges 3.46 a fight, form entry 53.2%.
C2 deckard, priscilla, rael, josiah: 48% (48 / 100, 38-58%), act 3 cleared 63%; `lift:priscilla` 0.81 fires, 3.55 HP; form entry 46.2%. Pair page P rael, pebbles, josiah, kiri:
50% (50 / 100, 40-60%), act 3 cleared 60%, 3.54 pair exchanges a fight, `lift:pebbles` 1.95 fires (Pebbles's Hot Dog fires on Ra'el's Burning foes, generic). Cost (T12): `G.fightMs` was not compared.

**What the balance pass inherits**: (1) Deckard's whole kit is under T7 / T10: AutoPlay holds only the basic and two starters in acts 1-2 and prefers the basic and Sweet Nothings; plan 3.4 order: his AutoPlay terms
(`smileScore`, `fearScore`), then the form cooldown 5/4/5 -> 4/3/4. (2) Ra'el's orb is under T8 (Scorch uses, foes a use, share 7.7% against 25-40%) while his run-win share is already 1.43x (the cause is
Flaming Stick, Wildfire's Burn and Marshmallow, not the orb): raising the orb moves him further up; the plan's "HIGH" knob list (Scorch, orb HP) is the opposite of what T8 wants, so the lead must
choose between the orb target and the share. (3) Both signatures fire 0.00 times a fight (the sim's Hype). (4) Valdris's others-heal ratio reads 58% (the check prints OTHERS < 60%).

## 4b. Final-gate audit numbers (Dec 2; full table in docs/notes/balance.md "h23 final-gate audit")

T1 24.5% (21.2-28.1), T2 33.3%, Svammiel 81.7% (12.57 rounds), doors 97.9%, brutal 8.0% (16/200), casual 81%, 3 stalls in 31.7k fights (all replayed: none a new-mechanic loop), 0 errors / 0 warns on 27 pages.
T5n: Deckard forced R_H **0.55** (0.36-0.83; pooled with it2 0.73, 0.56-0.95) MISS, pool 0.87x PASS; Ra'el forced 1.02, pool 1.22x PASS. T7 and T10 (Deckard) and T8 (Ra'el) miss as the pass said (form entry 54% in regular fights, fear 0.19 a fight, Dread Dividend 0.05 fires; Scorch 1.14 uses, orb share 9.5%, Wildfire 0.25). allyHarm 0 everywhere. E 50.8% (n 187) is under the 52% floor; Rasma 0.63x.

## 5. Deferred requests (plan D14; each ships its content-only fallback)

- Foes that truly FLEE (a planner veto in `ai.js`): the 2-tile flinch is the stand-in. The flinch crosses plain ground only (free, flat, no object, no surface, no hazard, no
  drop, no onEnter terrain), so "a flinch into a hazard credits Deckard" never happens: the hero owner chose this so a fear can never set off a barrel or a surge that hurts an
  ally. Dread Dividend and a quest still credit any kill of a Frightened foe. The lead may allow hazard tiles when no ally or object is within 2 (a small change in `plainStep`).
- `telegraphMult`: a wind-up's tile preview shows the unhalved number; the desc says "deal half damage to him", true at resolution.
- An orb-tile preview in the HUD; sounds for the orb and the form (existing sounds); a `target.objects` opt-out (none needed).
- `js/data/items.js`: `big_stick` and `darryl_hammer` knock a foe back into an ally and the engine bumps both (3 / 6): the same for every hero; if no friendly fire should hold
  for every ranged hero those items should pass `{ bump: 0 }` when the unit behind is an ally. Ra'el's counter excludes item knockbacks.
- The frozen hero suites (`hero_biz`, `hero_gus`, `hero_dorkhai`, `hero_priscilla`, plan D12) still split hero names on `[^A-Za-z]+`, so their own hero-name lint ignores "Ra'el"
  (a weaker apostrophe lint; left as is). The new suites and the shared name-word fix cover him.

## 6. Open questions for the user (plan 5.2; the build proceeded on each default)

Deckard: epithet "the Trustworthy"; class label "Fey Warlock"; his patron is unnamed ("my patron", no pronoun); looks (tall, slim, one silver streak, a dusk-violet coat, a thin
smile, a cane, a lantern with a wisp); what the Dread form looks like (his shadow grows antlers, the smile stays too wide); how the form starts (a chosen 1-AP action, cooldown
5 / 4 / 5 as designed, 4 / 3 / 4 after the h23 balance pass); **what "fear" does** (foes back off 2 tiles at their turn start and deal half damage to him; bosses deal half but stand still; they do not flee for good: should foes
actually flee?); whom he hints at betraying (nobody named; general doubt in barks); fear never pays Dorkhai's Pest Control; the HP-cost ally buff as "the deal that looks like betrayal".
Ra'el: keep the spelling "Ra'el" (straight apostrophe); epithet "the Controlled"; looks; how he came to be Pebbles's master (never said); what they call each other ("Ra'el" /
"my person"; "Pebbles", "boy"); the orb is unnamed, "it", stays out unless killed; friendly fire never (except oil, brambles and webs the player lights); fire-resistant act-3 foes blunt a fire druid.
Plan: may the two new heroes' numbers move down before release (default yes, inside the knob lists); Master Dorkhai's unmeasured buff is report-only.

## 7. A 25th hero is the next layout job

Party select is a full 6 x 4 grid at 24, the Hall's 4 x 6 crowd grid is exactly full at 24, the recruit list is 5 x 4. The seats suite proves 24 cards (padded to the
worst-case name) at the four sizes; nobody added a 25th. The next hero needs a layout pass (party select, the Hall crowd, the recruit list, a title seat) before it registers.

## 8. Verification at the end of the integrator's run

- ONE full `bash tools/test.sh`: PASS, 1573 suites, 199800 assertions, 0 failures, 0 swallowed "Error in" lines (after the two small fixes of section 2).
- The 22 shipped heroes' files, suites and notes: unchanged (`git status` shows only `deckard.js`, `rael.js`, `hero_deckard.js`, `hero_rael.js` and their notes as new hero files).
- No act-4 word in the README (`tests/docs_tests.js` passes); the v3, v3.3 and v3.4 lines are unchanged word for word.
- Open request still with its owner: `js/data/items.js` (the Big Stick / Mjolnir's Cousin Darryl knockback bump on an ally, section 5). Not a blocker: Ra'el's `allyHarm` excludes item knockbacks.

## 4c. Release gate (v3.5)

Two full `tools/test.sh` runs: PASS, 1577 suites, 199840 assertions, 0 failures, 0 swallowed errors, identical. Replay of the audit's first normal page (exact query, seeds 180000-180099): identical except the cosmetic Ra'el/Pebbles exchange counters (the kill exchange added after the audit); wins 25/100, 1266 fights. Fresh smoke 190000-190199: 0 errors, 0 DD.warn, 0 stalls, 20% and 17% wins. Shots (party select 1024x640 and 1920x1080, hall, title, combat, Dread form on, orb placed / steered / scorching) read clean. Open items stay as in section 4b (T5n Deckard forced reading, T7/T10, T8, E under 52%, Rasma).
