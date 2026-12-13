# hero-slate — notes (v2: initiative turns, no telegraphs, no Guard, simple kit, attacks of opportunity)

Files: `js/data/heroes/slate.js`, `tests/content/hero_slate.js` (26 suites `hero_slate: …` since Nov 12; the D9 sustain
work is in "Sustain (Nov 12)" at the end). Scratch (not shipped):
`.tmp/slate/` — `probe.html` + `run.sh` (any probe file through the test harness; takes a Chrome slot like test.sh),
`sim.js` (AutoPlay on the real encounters: `bash .tmp/slate/run.sh "probe=sim.js&n=1&acts=1,2,3&hero=slate"`),
screenshots `g.png` (gallery), `c1.png` / `c2.png` (fixture and real act-1 fights). v2 review scratch (all Chrome-slot
aware): `.tmp/slate-rev/` — `run.sh "probe=<file>"` (`probe1.js` / `probe2.js` adversarial probes, `fuzz.js` AutoPlay
invariants on every real encounter, `pfuzz.js` previews vs reality on random boards), `mut.sh "mut=heroes/<copy>.js&…"`
(the test page with `slate.js` swapped for a mutant copy in `.tmp/slate-rev/heroes/`), `shot.sh scene.html
"debug=1&screen=title&scene=rage|move|close|portraits|select" <abs.png>` (scripted screenshots). The v1 reviewers'
scratch (`.tmp/hero-slate*/`) is stale (v1 kit, no slot cap): don't run it.

Isolated runs: `bash tools/test.sh "suite=hero_slate&isolate=heroes/slate,hero_slate"` (26 suites) and
`bash tools/test.sh "suite=content:&isolate=heroes/slate,hero_slate"` (the generic content suites, 8).

User's brief: *"A grumpy golem (pale blue stone + runes) who can rage to flare his runes. He throws things and grapples
things."* (he/him).

## Summary

**Slate, the Unamused** (`slate`) — Stone Golem, Guardian (Retired). Lich-tenstein's library golem who quit after nine
hundred years of shushing. `unlock: null` (v2: everyone from the start). HP 32 (+4/level), AP 3, move 3, armor 1,
**init −2** (golems are slow), `flags.immovable`. Role: grappler / thrower / bruiser, complexity 2. Accent `#6fd3e6`.
Melee basic attack → he makes **attacks of opportunity** (Love Tap) on foes walking away from him: with Hold Still and
immovable, he holds the line.

**Passive — Short Fuse** (one rule, his comedic core): *"Gains 1 Rage (max 5) whenever someone else hits, heals or buffs
him. At 3+ Rage his runes flare: his skills deal +2 damage."* Rage (`sla_rage`, 1-5 stacks) never drains and every
fight starts at 0. Foes' hits (even fully Blocked, friendly fire too, attacks of opportunity too), allies' heals that
heal something and allies' buffs all count ("Did I ASK?"); his own heals / buffs, debuffs, sourceless damage and hits
that do nothing (invulnerable) don't. The flare's +2 is on every damaging hit of his skills (basic, signature, crash
damage of his throws); on his attacks of opportunity it goes through `modifyOpportunity` (`o.flat`) so the AI and HUD
estimates see it (exact, except ±1 when he is also Inspired / Weak: an engine estimate issue, see Requests). Blow a
Gasket spends it, the signature maxes it.

| id | name | AP / cd | what (L1 → L3) |
|---|---|---|---|
| `sla_love_tap` (basic) | Love Tap 👊 | 1 | 5 dmg to an adjacent foe (also his attack of opportunity) |
| `sla_hold_still` ★ | Hold Still 🤼 | 1 / 2 | 4/5/6 dmg + **Grappled** until the end of HIS next 1/1/2 turns (can't move; dragged along when he walks); D9 retime, see "Sustain (Nov 12)" |
| `sla_personal_space` ★ combo | Personal Space ✋ | 2 / 1 | **throw** the adjacent foe or object up to 3/3/4 tiles in a line: it and the foe it hits take 7/9/11; objects shatter (barrels explode, kegs flood); pits / deep water YEET, lava burns, water wets |
| `sla_rocks_fall` | Hard Pass 🪨 | 2 / 2 | lob a boulder up to 5/5/6 tiles, over walls: 7/9/10 to the foe or object there; on empty floor the **Boulder** stays |
| `sla_air_mail` combo | Air Mail 📦 | 1 / 2·2·1 | throw an adjacent ally up to 3/4/4 tiles onto a safe empty tile; foes next to the landing take 3/4/5 |
| `sla_foot_down` | Putting My Foot Down 👣 | 2 / 2 | cone 2/2/3: 4/5/6 dmg + push 1/2/2 |
| `sla_lawn` | Get Off My Lawn 🏡 | 1 / 2 | foes within 2/2/3 are Taunted for their next turn + 4/6/8 Block (until his next turn) |
| `sla_rock_bottom` | Rock Bottom 🙃 | 2 / 2 | slam an adjacent foe onto the tile behind him (if there's room): 10/12/12; III adds Stun (its next turn); a pit behind = YEET |
| `sla_gasket` | Blow a Gasket 💢 | 2 / 3 | spell: spend all Rage, 3/5/5 + 2/2/3 per Rage spent to every foe in the 8 tiles around him (desc shows "N right now") |
| `sla_get_over_here` combo | Get Over Here ⛓️ | 1 / 2 | spell: rune-chain a foe in a straight line up to 4/5/6 (LOS): 2/3/4 + pull it next to him |
| `sla_stress_ball` (D9) | Stress Ball ✊ | 1 / 1 | squeeze the foe he is holding: 3/4/5 dmg, and he heals 4/5/6 HP (his own heal: no Rage) |
| `sla_tantrum` (signature) | Tectonic Tantrum 🤬 | 2 + 100 Hype | 15 dmg to every foe within 2, each knocked 2 tiles away; then his Rage maxes out |

★ = starting skills. Pool (10): hold_still, personal_space, rocks_fall, air_mail, foot_down, lawn, rock_bottom, gasket,
get_over_here, stress_ball (appended Nov 12). Every skill is one verb + at most one rider; level II = bigger numbers; level III = bigger numbers, or
one added rider (Rock Bottom's Stun). The signature keeps two riders (knockback + max Rage), like the other heroes'
set-piece signatures (Zarathor's Dazzle + ignite).

**Combos with other heroes** (setups / payoffs, tested where the partner exists):
- *Throws as positioning*: Personal Space / Rock Bottom / Foot Down / the Tantrum put foes into pits, lava, water (Wet →
  anyone's lightning electrifies the pool: Wet + stun, tested with the fixture mage), onto Corelos' runes (tested), onto
  Hjalmar's traps (tested), bunched up for cleaves; thrown explosive barrels / kegs / braziers make the fire / water.
- *Get Over Here* pulls a backline archer into the knight's / Marwyn's / Betty's reach before their turn (tested).
- *Air Mail* delivers a melee ally into the enemy line (thud now, the ally's own attack on its turn; tested) and is the
  party's **escape hatch**: a throw never provokes attacks of opportunity, so an engaged squishy leaves the brawl free
  (tested; a loading tip says so).
- *Grappled* is a `noMove` hold: other heroes' "rooted or held" payoffs count it (Betty's Kick 'Em While They're Down:
  tested). Every forced landing (throw, drag, slam, pull) springs Hjalmar's traps (tested: a goblin thrown onto his
  Bear Trap and one dragged onto it: snap + Root + his Hype).
- *Short Fuse*: healers and buffers (Josiah, Ellaria, Valdris, Syllamin) flare his runes for him (tested: Valdris'
  Forge Weapon is +1 Rage and its +2 stacks with the flare; his Forge Armour is Block, not a buff: no Rage, probed). Get Off My
  Lawn's taunt makes foes hit him (Rage) instead of the backline, and a taunted foe only swings at its taunter, so the
  squishy next to it walks away without an attack of opportunity (tested; a tip says so).

**Grappled** (`sla_grappled`, debuff on the victim, `noMove`, `decay: 'never'` since Nov 12, `turns` = SLATE's turns
left, ticked by Short Fuse's `onTurnEnd` (`tickHold`; the grab turn's own end doesn't count: `data.slaFresh`), source =
Slate): it can't move (pushes still work), and when Slate walks (a move action, `cause 'move'`) it is dragged into the
tile he just left (a teleport: forced movement, never provokes; a Bleeding foe bleeds like any moved unit). It never
makes an attack of opportunity on its holder (they move together; `modifyOpportunity` cancel), but still on anyone
else. It ends when he lets go at the end of his Nth turn after the grab, when they are apart (pushed, thrown,
teleported, his walk through a friend's tile), when he can't hold on (stunned / asleep / frozen / sheep / downed) or
when it dies. The victim is held for exactly N of its own turns (as before the retime), in both initiative orders. One
hold at a time (a new grab drops the old one). Anything liftable can be held, thrown or slammed: not immovable /
untargetable units (so not the Rat King, Dr. Iris, the DM, brutes), but a pushable boss (Grimble, Lich-tenstein) can be
grabbed for its next turn and thrown (pits then do their boss rule: 25% max HP).

**Throws**: lift the adjacent unit / object and land it up to N tiles away in a straight line, over units and low
clutter (crates, barrels, bushes); walls, tall objects (pillars, `blocksLos`) and the map edge stop it short ("BONK").
It crashes into the first foe on its landing tile: both take the damage (the crash is a collision, `cause 'bump'`, so a
crash kill is an environmental kill: +20 Hype), the thrown unit bounces back to the last free tile. Pits / deep water at
the landing: the engine's fall (YEET for normal foes). Thrown objects shatter where they land (placed non-blocking and
destroyed, so `onDestroyed` fires: barrels explode, kegs flood); an object never lands on another object (it breaks just
short). Allies are never hurt by his throws (a thrown foe bounces off them).

**Items** (hero `slate`, no `stats.block`, no combat-start hooks):
- `sla_mitts` Mitts of Unreasonable Velocity (rare weapon): +10% damage; Personal Space and Air Mail throw 1 tile further.
- `sla_cardigan` Cardigan of Disapproval (rare armor): +6 max HP; 2 Block for every Rage he gains (mid-fight Block).
- `sla_ledger` The Grudge Ledger (legendary trinket): +10% damage; Short Fuse gives 2 Rage instead of 1.

Object `sla_boulder` (Boulder: blocks movement, not LOS, 5 HP, `smashable`, `throwable`, custom iso painter). Narration:
8 `tips` (Rage, healing him, holds, throws, Air Mail and Get Off My Lawn as attack-of-opportunity escapes, Stress Ball,
the hold lasting through his next turn).

Sprite: `base: 'custom'` painter (scale 1.15, ~48 px at zoom 1): hunched pale-blue (`#9fb7c9`) stone slab, small head
with a cliff-ledge brow, glowing slit eyes, frown crack, moss, gorilla arms with huge fists; carved runes dull at Rage
0, faintly lit at 1-2, bright cyan at 3+ with a back glow, orbiting glyphs and steam. Poses: overhead smash, both arms up,
flinch, reaching forward while holding someone, stride, X eyes when downed. Barks: 13 keys × 5-6 lines (≤ 70 chars),
naming Zarathor, Syllamin, Marbles, Marwyn, Ellaria, Josiah, Buga, Kiri, Betty, Basanos, Valdris, Hjalmar and Pebbles
("A fire dog named Pebbles. My cousins are OFFENDED.").

## Public API

- `DD.Slate` (attached at load, runtime use only): `rage(u)`, `flared(u)`, `gainRage(u, n)`, `spendRage(u)` (all of
  it), `heldBy(slate)`, `holderOf(victim)`, `grab(slate, victim, turns)`, `release(victim, text)`,
  `flight(from, dir, n, mover)` (pure: where a thrown thing comes down), `throwUnit(user, unit, dir, n, dmg)`,
  `throwObject(user, at, dir, n, dmg)`, `objThrowable(obj)`; since Nov 12 `tickHold(holder)` (one of the holder's turn
  ends: Short Fuse calls it; another caller of `grab` whose holder has no Short Fuse must call it at that holder's turn
  ends), `HOLD_AI` (1.5) and `holdValue(ctx)` (Hold Still's `autoplayValue`, exported for tests). [v3.7] Also
  `lockValue(ctx)`, `landingValue`, `strongFoe(v)` (an elite that isn't lock-free), `holdsNow(st, v)`, `LOCK_FLAT`,
  `planThrow` / `planSlam` / `landing`, and (fix pass, Dec 8) `lockFree(v)` (a boss: exempt from the lock) and
  `locks(st, v)` (held and not lock-free), all pure, for tests and probes.
- **Throwable objects**: crate, barrel, barrel_explosive, keg, mushroom, coffin, candles, brazier, sla_boulder, plus any
  object def or instance with `throwable: true` (`throwable: false` opts out). The `protect` objective's object never.
- Statuses `sla_rage` / `sla_grappled` and the `sla_boulder` object are safe for other content to read.

## Deviations

- Throws into pits / deep water put the unit on the drop tile (`unit.x/y`, then `DD.Act.touch()`) and hand it to
  `DD.Act.fall` — `DD.Act.teleport` refuses non-walkable tiles. Same for Rock Bottom over a pit.
- Crash damage uses `cause: 'bump'` (environmental, like the engine's push bumps): a crash kill gives +20 Hype. Because
  environmental damage skips outgoing modifiers, the flare's +2 on a crash is added in Slate's code (`crashDmg`).
- The flare on his attacks of opportunity is added through the passive's `modifyOpportunity` (`o.flat`, once per
  attack via an `o.slaFlare` marker since the hook fires for attacker and mover) and skipped in `modifyOutgoingDamage`
  for `d.opportunity` hits: same damage, but `DD.AI.opportunityDmg` (enemy walk pricing, AutoPlay, the HUD) knows it.
- The id `sla_rocks_fall` stays for Hard Pass (saved runs; its first name clashed with the DM's attack).
- DESIGN §6's v1 brief (intents cancelled by the grapple, Rage drain and riders, Stone Skin / Bedrock / Rune Flare)
  was simplified per DESIGN §6 "Simplicity": Stone Skin + Bedrock (v1 "Rooted in Tradition") dropped, Rune Flare = Blow a
  Gasket, Toss a Friend = Air Mail, Grapple = Hold Still, Hurl = Personal Space, Rock Toss = Hard Pass, Suplex = Rock
  Bottom, Seismic Stomp = Putting My Foot Down; added Get Over Here (rune-chain pull) as the positioning combo tool.
- **Hold timing (D9, Nov 12; spec `.tmp/wf13/sustain-spec.md` §1.1 A / §6)**: Grappled counts Slate's turns
  (`decay: 'never'`, ticked by Short Fuse's `onTurnEnd`): the hold ends at the end of his Nth turn after the grab, and
  the victim is still held for exactly N of its own turns. (Statuses normally count their bearer's turns, ARCHITECTURE's
  `decay`; this one counts its source's, so that "while grappling" lasts into his next turn for Stress Ball, drags and
  throws.) Side effect, accepted by the spec: a foe with two turns a round stays held through both.
- **Hold Still's desc carries two sentences (Nov 18, plan §2.10 / §4.1):** grab + Grappled + the turn-end hold heal ("You
  heal 3 HP at the end of each of your turns while you hold it."). DESIGN §6 "one verb + at most one rider": the heal
  lives in the Grappled status (Hold Still's one rider), the desc prints it. The definition suite's "one breath" cap is
  250 characters for Hold Still (160 for the rest). See "Conditional heal (Nov 18)" below.

## Requests

- **Lead (DESIGN §6)**: the Slate brief still describes v1 (*"unlock: defeat Lich-tenstein"*, the grapple cancelling
  telegraphed attacks, Rage draining, Rage riders, Stone Skin / Bedrock). Suggested v2 text: the passive and kit table
  above ("Short Fuse: +1 Rage when someone else hits, heals or buffs him; 3+ Rage: his skills +2 damage"; Grappled = can't
  move + dragged along; init −2; holds the line with attacks of opportunity).
- **INTEGRATION** (`tests/content/integration.js`, "cross-content consistency"): it still expects the v1 unlocks
  (`slate: { boss: 'lichtenstein' }`, likewise Josiah / Sparrow / Corelos / Buga, "grimble / lichtenstein unlock exactly
  one hero") and "ten real heroes"; v2 heroes have `unlock: null` (DESIGN §3, user request) and there are 16 now
  (Valdris, Hjalmar and Pebbles landed; the review's full run: "expected 10, got 16").
- **AUTOPLAY** (optional, not a bug): AutoPlay mostly plays him at range (in real-encounter sims he starts only 6% / 21% /
  14% of his turns next to a foe in acts 1 / 2 / 3, leaning on Hard Pass), so it rarely makes his attacks of opportunity
  or drags. A "stand next to the enemy that threatens the backline" valuation for immovable melee heroes (body-blocking
  already exists for allies' danger) would play him, Marwyn and Betty more like a player would. (Review data: over 117
  real-encounter AutoPlay fights he made 4 attacks of opportunity and took 20; after Love Tap his most used skill is
  Personal Space, 109 uses vs Hold Still's 95, and it throws the foe next to him away.)
- **Narrative** (optional): Slate-flavoured lines for `env_kill` ("…has hit Rock Bottom"); events "Slate and the noisy
  kids" / "the sculptor who wants to fix him" (DESIGN §11) — Valdris, a forge cleric, could be the one who wants to fix
  him.
- **ENGINE** (`js/engine/ai.js` `oppDmg`, review v2): it prices a `modifyOpportunity` flat bonus *before* the
  attacker's multipliers (`estimate(attacker, mover, L.dmg × o.mult + o.flat)` → `round((dmg + flat) × m)`), while
  `Act.damage` adds `o.flat` to `d.flat` *after* every multiplier (`round(amount × mult + flat)`, then armor). With an
  Inspired / Weak / `dmgBonus` attacker or a Vulnerable mover the estimate is off by about 1: flared Slate + Inspired is
  estimated 9 for a real 8, flared + Weak 5 for a real 6, flared + Inspired + Mitts 10 for a real 9 (plain, Mitts-only and
  Ledger-only cases match). Suggest passing the flat to `estimate` separately: `Math.round(L.dmg × o.mult × m + o.flat)`,
  then Marked and armor, as the damage pipeline does. Affects every content `o.flat` hook, not just Slate's.

## Known issues

- AutoPlay plays him at range (see Requests); his attacks of opportunity and holds happen far more in human hands.
- Throws ignore elevation: a thrown foe, object or ally flies over a 2+ level cliff and may land on top of it (about 1
  map in 5 has such steps). Simple and previewed exactly; walls and tall objects still stop it.
- Air Mail's landing filter is the engine's `empty` (ground rules): flying allies can't be mailed onto a pit tile.
- In the isolated `content:` arena the "ally" is another Slate (no other real hero is loaded), which is immovable, so Air
  Mail logs "no valid target in the arena" there; in the full run it executes (its damage key is `thud`, not `dmg`, so
  the arena's missing landing foes raise no advisory).
- Holding a pushable boss (Grimble, Lich-tenstein) stops it walking for its next turn and lets him drag it, like any
  root plus a drag. Bosses' own stun guards are untouched (Rock Bottom III's Stun goes through them like anyone's).
  (No pit exploit today: Grimble's arena has no pits and Lich-tenstein flies over his chute.)
- `DD.AI.opportunityDmg` misjudges his flared attack of opportunity by about 1 when he is also Inspired / Weak (the
  engine's estimate multiplies `o.flat`; see Requests, ENGINE). The real damage always equals a flared Love Tap's.
- A crash hit is a collision (`cause 'bump'`): the foe he throws gets his outgoing modifiers (Inspired, Weak, the Mitts'
  and the Ledger's +10%), the foe it crashes into only gets the flare's +2 (like every push bump in the engine). The
  preview shows both numbers exactly; the desc's single number is the unmodified one.

## Tests (`tests/content/hero_slate.js`, 22 suites, ~1870 assertions with the cast loaded)

Definition + simplicity rules (desc ≤ 160 chars, no per-skill Rage clauses, no removed mechanics, he/him, init −2,
unlock null, pool 9, 2-3 combo skills, barks naming the cast incl. the three newest heroes) · Short Fuse · every skill at
every level (damage, ranges, cooldowns, AP, statuses lasting exactly the right own turns, both initiative orders for
the hold; a held foe's threat shading shrinks to its stab's reach) · the signature · the items · combos (fixtures; with
the cast loaded: Betty's cheap shot on a held foe, a throw onto Corelos' rune, a goblin thrown and one dragged onto
Hjalmar's Bear Trap, Valdris' Forge Weapon feeding Short Fuse and stacking with the flare) · **attacks of opportunity**
(walking off a grunt provokes: preview, damage, Rage, no undo; a foe walking off him eats Love Tap 5 / flared 7 and the
AI's estimate says so; once a round; no strike while stunned / asleep / frozen / sheep / charmed by the mover, a
silenced Slate still strikes; a held foe never strikes him while dragged but still strikes others; throws, slams, pulls,
stomps, the Tantrum and Air Mail never provoke; a foe Taunted by Get Off My Lawn lets the mage walk off it, an
untaunted one still stabs her) · previews == reality on a busy board (~670 assertions) · v2 edge cases (disabled
users, not his turn, deaths mid-skill, no AP, pushes into lava / water at the map edge, odd contexts, an AI round with a
hold and a taunt that both end exactly) · AutoPlay battles (party slate + test_knight / test_cleric / test_mage vs the
fixture encounters of acts 1-3 at levels 1 / 3 / 5: no errors, initiative rolled, a spread of his skills used) ·
AutoPlay set pieces (pit throw, Tantrum) · tooltips · sprite. Mutation-checked (author pass): without the held-foe
cancel 4 asserts fail, without the flare on attacks of opportunity 2 fail; (review pass) see "Review (v2)".

Full run (author pass, `bash tools/test.sh`): 693 suites, 76 failing sections, none of them Slate's. Full run (review
pass, final files): **788 suites, 20 failing sections, none of them Slate's** — bosses_act1 17, integration 3 (other
areas mid-flight). All 22 `hero_slate` suites pass there (1,866 assertions; the cast combos with Betty, Corelos, Hjalmar
and Valdris run: 31 asserts), the 8 `content:` suites pass with no Slate advisory, no swallowed errors. The only Slate
mention among the failures is integration's stale v1 unlock expectation (`slate: { boss: 'lichtenstein' }`, Requests);
its campaign smoke failure is seed 0 (a party without Slate losing to Grimble); seed 1's party with Slate won the
whole campaign.

## Balance (AutoPlay sims, `.tmp/slate/sim.js`, real encounters, normal, n=1 per encounter, mates Kiri / Josiah / Ellaria)

v2 levels: act 1 L2 (starters + Hard Pass), act 2 L3 (+ Air Mail), act 3 L5 (starters at II).

| slot hero | act 1 wins / dmg / taken / downs | act 2 | act 3 (party downs / fight) |
|---|---|---|---|
| Slate | 11/11 · 17 · 3 · 0 | 12/12 · 48 · 13 · 0.08 | 9/11 · 36 · 36 · 0.64 (1.82) |
| Marwyn | 11/11 · 13 · 5 · 0 | 12/12 · 23 · 30 · 0.17 | 10/11 · 32 · 46 · 0.64 (2.00) |
| Betty | 11/11 · 15 · 6 · 0 | 12/12 · 28 · 18 · 0 | 11/11 · 31 · 30 · 0.27 (1.09) |

Read: in the same band as the other melee heroes (small samples; act 3 is where fights bite). No swallowed errors.

## v2 conversion log

- **Earlier pass** (committed in the v2-in-progress snapshot): simple kit. Short Fuse lost its extra triggers (foe
  adjacent at turn start, fight-wide "ally hit next to him" rule), the starting Rage, the drain and every per-skill
  "Rage 3+" rider → one rule (+1 Rage when touched; 3+ = +2 damage). Hold Still: no intent cancelling, no crush, no
  hidden root → `noMove` Grappled through its next turn(s), cd 2. Personal Space: no Rage range / crash stun, 7/9/11.
  Hard Pass: no splash. Air Mail: no Block (one rider: the thud). Foot Down: no rubble. Get Off My Lawn: no shove, no
  free Rage (Taunt + Block). Rock Bottom: no held bonus, III Stun. Gasket: no heal. Get Over Here: no grab at III.
  Rooted in Tradition and `sla_grappling` removed. Items: Mitts lost "thrown hits +2", the Ledger lost its starting Rage
  and no-drain clause. `stats.init −2`, `unlock: null`, complexity 3 → 2. Durations per own turn (`turns: 1` = its next
  turn). A thrown object never vanishes (it breaks short of another object). Descs shortened to one breath.
- **This pass** (attacks of opportunity + finishing): a held foe never makes an attack of opportunity on its holder
  (status hook + desc); the flare reaches attacks of opportunity through `o.flat` (honest estimates); Hold Still's AI
  control rewritten for reach-aware targeting (an engaged grunt now sticks to him; with his reaction spent it leaves for
  the wounded mage; held, it can't); new attacks-of-opportunity suite; barks for Valdris / Hjalmar / Pebbles; blurb ("smacks
  whatever walks away"; "basically always on" overstated the flare: "They glow a lot."); a tip fixed ("someone else",
  not "anyone") and the Air Mail escape tip; header comments; these notes rewritten for v2.

## Review (v2) — adversarial review of the v2 + attacks-of-opportunity pass (ADVERSARIAL REVIEWER role)

Scope: everything Slate owns (`slate.js`, `hero_slate.js`, these notes) against DESIGN §6 "Simplicity", the v2 turn
model (`docs/notes/v2-migration.md`) and the attacks-of-opportunity rule (`docs/notes/rules.md`). Verified by running
code; scratch harnesses in `.tmp/slate-rev/` (see the top of this file).

### Verified (held under probing)

- **desc == execute at every level** (all 11 skills, every level, with and without the Mitts): numbers, ranges,
  cooldowns, AP, own-turn durations. On top of the suite's busy board, `pfuzz.js` compared **1,315 previews with the
  real outcome on random boards** (pits, lava, water, ice, walls, barrels, kegs, braziers, spore pods, Boulders,
  Hjalmar's six traps, fixture and real enemies incl. brutes and the Test Overlord, a knight and Hjalmar as allies,
  Rage 0 / 2 / 3 / 5, his three items, a held foe): **0 mismatches** in HP, downs, kills and Hype, no swallowed errors.
- **Attacks of opportunity**: Love Tap is his opportunity slot; a flared reaction deals exactly a flared Love Tap
  (5 / 7; with the Mitts 6 / 8, the Ledger 6 / 8, Inspired 6 / 8, Weak 4 / 6); a held foe never strikes its holder
  but strikes anyone else; throws, slams, drags, pulls, stomps, the Tantrum and Air Mail never provoke; a reaction that
  stuns him on his first step ends the walk and drops the hold; an ally teleporting him drops it too. The line holds:
  in 78 real-encounter AutoPlay fights, enemies that began their turn next to him stayed and fought 84 of 90 times
  (4 walked off, 2 died on their turn).
- **Invariants** (`fuzz.js`, 117 AutoPlay fights over every real act 1-3 encounter, random mates, three salts): no stale
  hold at any turn end (holder active, not stunned / asleep / frozen / sheep, adjacent), no two units sharing a tile, Rage
  always 0-5, no held foe striking its holder, no swallowed errors, no timeouts.
- **Simplicity**: every skill is one verb + at most one rider (Hard Pass's Boulder and Rock Bottom's "if there's room"
  are the only conditions; Rock Bottom III's Stun is the only added rider); the passive is one rule and still the joke
  ("heal him anyway"); pool 9 + 2 starters; 3 combo-tagged skills (Personal Space, Air Mail, Get Over Here). His descs
  average 16 words (cast 13.5, Hjalmar 16.2): long-ish because they are exact; left as they are.
- **The brief** ("grumpy golem, pale blue stone + runes, rages to flare his runes, throws things, grapples things"):
  reads at once — grumpy barks and passive, the rune flare is visible on the sprite (dull at 0, faint at 1-2, cyan with
  a back glow at 3+), four throws (foes, objects, allies, boulders) and the only grapple-and-drag in the cast.
- **v1 leftovers**: none (no intents, Guard, combat-start Block, XP, `Math.random`); `init −2`, `unlock: null`; he/him
  everywhere; the barks name Valdris, Hjalmar and Pebbles with no pronouns.
- **Visuals** (screenshots read): gallery (poses, status tints, portraits), a scripted fight (a flared and a calm Slate
  side by side, the holding pose and the Grappled chip, the Boulder, the throw preview "Hits 1 foe for 11"), the move
  preview while holding (the held grunt is not in his "Engaged" chip), party select.

### Fixed (most severe first)

1. **Party-select panel**: the blurb wrapped to 5 lines and pushed his kit row out of the panel at 1280×720. Trimmed to 4
   lines (dropped "on the spot" and "Nothing short of an earthquake moves him.", which the Immovable chip right under
   it says); every joke about touching / healing him stays.
2. **Untested AoO synergy, now a tested rule + tip**: a foe Taunted by Get Off My Lawn only swings at its taunter, so
   the squishy next to it walks away free (control: without the yell both grunts stab her; with it only the one out of
   earshot does; the taunted one still punishes Slate walking off). New loading tip.
3. **Cast combos claimed but untested** (Hjalmar's traps, Valdris' buffs): a goblin thrown onto Hjalmar's Bear Trap and
   one dragged onto it (snap + Root + Monkey Business Hype), Valdris' Forge Weapon is +1 Rage and its +2 stacks with
   the flare (5 + 2 + 2). Guarded like the Betty / Corelos ones (skipped when those files are isolated out).
4. **Vacuous asserts**: the edge-case suite's "after 4 rounds the hold is over (or still a real one)" (`!has(x || slate)
   || heldBy` — true either way) and "statuses sane" (`turns >= 0`) now assert exactly: no hold and no taunt left. A
   double negative in the Ledger test (`!flared === false`) is now `flared`.
5. **Threat shading**: new assert that a held foe's `DD.AI.reachOf` (the HUD's shading) shrinks to the tiles its stab
   reaches.
6. Mutation-checked (`mut.sh`, mutant copies of `slate.js`): the Lawn without its taunt fails 9 asserts (3 in the new
   AoO block), no drag fails 8 (2 in the new Hjalmar block), buffs not feeding Short Fuse fails 5 (2 in the new Valdris
   block).

### Not changed (reported or kept on purpose)

- **ENGINE**: `DD.AI.opportunityDmg` adds `o.flat` before the attacker's multipliers (off by ~1 for a flared Slate who is
  also Inspired / Weak); see Requests. Slate's own numbers are right.
- **AutoPlay** still plays him at range (Requests): in 117 fights he made 4 attacks of opportunity and took 20.
- **Overlap**: Marwyn's YEET and Betty's Head Over Heels also throw; all three come from the user's briefs. Slate's
  throws are the broadest (foes, objects, allies, boulders) and only he grapples; Rock Bottom is a damage payoff where
  Head Over Heels is a Vulnerable setup. Kept.
- **Crash vs thrown damage** with outgoing modifiers (Known issues): engine collision rule, previews exact. Kept.
- **Block from an ally** (Valdris' Forge Armour) is not a buff status, so no Rage ("buffs" = buff chips). Kept.
- **No pit exploit on bosses**: Grimble's arena has no pits, Lich-tenstein flies over his chute, the Rat King, Dr. Iris
  and the DM are immovable.

### Test runs (review pass, final files)

- Isolated: `bash tools/test.sh "suite=hero_slate,content:&isolate=heroes/slate,hero_slate"` — 30 suites, 5,115
  assertions, 0 failures; with the combo partners (`…,heroes/hjalmar,heroes/valdris,heroes/betty,heroes/corelos`) 30
  suites, 0 failures (the cast-combo suite runs 31 asserts instead of 1).
- Full: `bash tools/test.sh` — 788 suites, 20 failing sections, none Slate's (bosses_act1 17, integration 3); all 22
  `hero_slate` suites and all 8 `content:` suites pass; no Slate advisory; no swallowed errors.

## Requests (Nov 3) — flyers ignore the floor, barrels, heals that revive (CONTENT SWEEP heroes-2)

- **Barrels**: Love Tap can be aimed at a volatile object (Slate stands in his own blast; no Rage from it). Hold Still
  (a grab) and Rock Bottom (a slam with a custom area) opt out with `target.objects: false`: he grapples foes, and a
  barrel goes through Personal Space (a tile skill that throws it, unchanged) or Love Tap. Get Over Here is a spell (not
  aimable).
- **Flyers**: throws, slams and Air Mail were already per unit (`flight` skips drops for a flying mover, Rock Bottom too,
  Air Mail asks `hazardAt(…, ally)`); a flying foe thrown onto lava hovers there, unburnt (the engine skips the floor).
- **Heals**: none in his kit. A revive by someone else's heal still feeds Short Fuse (`onHealed` fires).
- **Tests**: `hero_slate: v2 requests — …`: grab / slam don't list barrels, Love Tap does (preview = reality on Slate
  and the grunt, no Rage, 1 AP); a flyer vs a walker thrown onto lava (preview = reality, the walker pays).
- **Requests**: none.

## Rules run (Nov 6) — breaking objects (CONTENT SWEEP)

User: "objects should be targetable to break them" (engine rule: `docs/notes/rules.md` "Rules run"). The Boulder
(`sla_boulder`, 5 HP) says `targetable: true`: anyone can clear it from range (desc "5 HP: Smash it, or hit it with any
single-target attack. Slate can throw it again."). **Hard Pass** (tile-aimed, so outside the engine's object rule) now
refuses what the party may not aim at — `targetable: false` objects and the protect objective's object ("He has been asked
not to throw rocks at that."); it still crushes any other object there. Hold Still and Rock Bottom keep `objects: false`
(he grapples foes; Personal Space throws crates). Swap move (Nov 10 check): Slate is `immovable`, and the engine refuses
a swap when either unit is immovable ("Slate is immovable."), so he never swaps — allies still walk through him. DESIGN
§4.2 says so. **Request (lead, design call)**: the user's "tank to the front" swap is exactly Slate's job; if he should
swap, the engine would need to tell "can't be pushed" (immovable) from "won't swap" (e.g. only refuse
stunned / rooted / downed for the mover and ally, or a `noSwap` flag). Tests: "hero_slate: Hard Pass…" (refusals), "hero_slate: rules run — the
Boulder is a breakable target…".

## Sustain (Nov 12) — Stress Ball + the Hold Still retime (D9; spec `.tmp/wf13/sustain-spec.md` §1.1, §5, §7)

Status: DONE (build:slate, Nov 12). slate.js + tests landed; isolated run green (26 suites, 2,058 assertions); full
run: no Slate failures (see "Test runs" below).

The user (D9): "Slate gets a skill for healing while grappling something" / "without overloading each character with a
self-heal". Spec §1.1 A-C, built in `slate.js` only (no engine change). The First-Aid Fanny Pack leaves the starting
kit (KIT-BALANCE's part, not this file).

**A. Hold Still retime** (`sla_grappled`; desc == execute):
- Status def `decay: 'never'` (was `'turnEnd'`); `noMove`, `stacking: 'refresh'`, `defaultTurns: 1` and its three hooks
  (victim `onTurnStart` stale-hold release, `onEnterTile`, `modifyOpportunity`) unchanged.
- `grab()` sets `st.data.slaFresh = DD.Act.isOwnTurn(slate)` after `addStatus` (a refresh keeps the same instance).
- Short Fuse gains `onTurnEnd: tickHold(u)` (fires before turn-end decay): the grab turn's own end only clears
  `slaFresh`; each later end of his turns takes 1; at 0 he lets go ("Let go.", log "<foe> is free.").
- Result: I-II hold until the end of his next turn, III until the end of his next 2; the victim is held for 1 / 1 / 2 of
  its own turns as before (both initiative orders tested). He can squeeze, drag or throw it on that next turn.
- Hold Still desc: `Grab an adjacent foe: 4 damage, and it is Grappled until the end of your next turn (can't move;
  dragged along when you walk).` (II 5 damage; III 6 damage, `next 2 turns`). Levels / AP 1 / cooldown 2 unchanged.
- Grappled desc names when the hold ends, in his turns: `Held by Slate: can't move, and is dragged along when he walks
  (no attack of opportunity on him: they move together). Free once they are apart, or when Slate lets go at the end of
  <when>.` with `<when>` = `this turn` (his turn, 1 left, not the grab turn), `his next turn` / `his next N turns`
  (otherwise; on his own later turn with n > 1 left: `his next n-1 turn(s)`). The old "(N turns left)" suffix is gone
  (`left()` removed).

**B. Stress Ball** (`sla_stress_ball`, new pool skill #10, appended; starters unchanged): ✊, `kind 'attack'`, tags
`['melee', 'grapple']` (no `'heal'` tag: REQ.healer must not count him), AP 1, cooldown 1, levels `{dmg 3, heal 4}`,
`{4, 5}`, `{5, 6}`; target an adjacent enemy unit, `objects: false`, `canTarget`: only the foe he holds, else
`Grab it first (Hold Still).`
- Desc: `Squeeze the foe you're holding: 3 damage, and you heal 4 HP.` (II 4 / 5, III 5 / 6; 60 chars).
- Flavor: `His therapist said to get a stress ball. He got a goblin. Close enough.`
- Execute: lunge, `SQUEAK!` over the foe, `DD.Act.damage(u, v, dmg, { tags: ['grapple', 'squeeze'] })` (an ordinary
  skill hit, so the Rage 3+ flare adds +2), then `DD.Act.heal(u, u, heal)` if he is still up — even when the squeeze
  killed the foe (the hold ends with it); self, active only (never a revive). His own heal is no one touching him: no
  Rage. Log (only when it healed): `Slate squeezes <foe> like a stress ball. He feels marginally less furious.` Bark key
  `squeeze` (35%): `Hmph. Better.` / `Squeeze. Breathe. Squeeze.` / `Stop wriggling. This is for my health.` /
  `Anger management. Very effective. For me.`
- Frequency: I-II one squeeze per grab cycle (Hold Still cd 2, Stress Ball cd 1); III up to two per grab (the grab
  turn and his 2nd turn after it; tested).

**C. AutoPlay** (content side):
- `stressScore` (Stress Ball `aiScore`, quick pass only: `ctx.autoplay` → 0, the exact pass's dry run prices the heal):
  `min(heal, missing) × (1.5 below half HP, else 0.8)`.
- `holdValue` (Hold Still `autoplayValue`, both passes): `HOLD_AI` 1.5 + (Stress Ball socketed and usable now or next
  turn: cd 0, or cd 1 and not fresh) `min(heal, missing) × (1.5 / 0.8) + 0.5 × dmg`. 0 for a foe he can't lift.
- Sandbox (tested): Slate at 40% HP with Hold Still + Stress Ball and a grunt next to him: AutoPlay plays Love Tap, Hold
  Still, Stress Ball on the same turn (L1 and L2). `HOLD_AI` stays 1.5 (the spec's 1.5-2.5 band); the balance pass may
  raise it to 2.5 if real sims show Hold Still under 1.0 a fight (spec §9 table).

**Tips** (2 new, 8 about Slate): `Slate's Stress Ball squeezes whatever he is holding. It hurts them. It helps him. He
will deny both.` / `Slate holds on until the end of his next turn: grab a foe, then drag it, throw it or squeeze it
next turn.` File header: "12 skills"; it also says only Hold Still grabs and how another caller must tick the hold.

**Tests** (`tests/content/hero_slate.js`): POOL + pool order with `sla_stress_ball` (the generic desc / flavor / icon /
3-level checks cover it); barks key `squeeze`; Short Fuse: Stress Ball's heal gives no Rage, the cleric's still does;
**Hold Still** suite rewritten (I-II: still Grappled with 1 left on Slate's round-2 turn, next to him, mage safe; free at
that turn's end; the grunt then walks off on its next turn. III: held through its 2 turns, free at the end of Slate's
2nd turn after the grab. `enemiesFirst`: held through its round-2 turn, still held on Slate's round-2 turn, free at its
end, walks off in round 3. Grappled desc timing at I and III: grab turn / the foe's turn / his later turns.);
new **Stress Ball** suite (desc per level, dmg and heal exact per level, AP 1, cd 1, only the held foe and the reason
text, no Rage, the flare +2, heals on a kill and the hold is gone, full HP heals 0 with no log line, grab then squeeze
next turn, III's two squeezes per grab, no `heal` tag, appended to the pool, not a starter); previews == reality now
include Stress Ball on a held foe (the heal on Slate too); new **AutoPlay** suite (grab-and-squeeze sandbox at L1 / L2,
`holdValue` = HOLD_AI without Stress Ball, 0 on an immovable brute, exact values with it ready below half HP / missing
2 / at full HP, counted at cd 1 not fresh, not at cd 1 fresh; `stressScore` heal × 1.5 in the quick pass, 0 with
`ctx.autoplay`); the edge-case AI round comment fixed ("the III hold lasts through Slate's next 2 turns").

**Deviations from the spec (small; the contract deviation itself, the hold timing, is under "Deviations" above)**:
- `holdValue` tests `!(sl.cd > 0)` where the spec says `sl.cd === 0`: the same for real slots, and a slot without a
  `cd` field counts as ready.
- `tickHold` also returns for `st.turns < 0` (a permanent hold some future caller might set is never ticked away), and
  `grab` writes `st.data = st.data || {}` before the flag (the engine always creates `data: {}`; defensive only).
- `stressScore` and `holdValue` share one `healWorth(u, heal)` helper (the spec's formula, written once).
- Added `DD.Slate.releasesThisTurn(v)` (pure, exported, tested) for the prediction issue below; nothing calls it yet.
- The Hold Still suite's title now says "until the end of his next turn(s) (its own turns held as before)".

**Known issue (found while building; the spec doesn't cover it)**: the HUD threat shading (`DD.AI.reachOf`) and
AutoPlay's danger model (`mov: DD.Combat.cantMove(e) ? 0 : …`) read the hold as a snapshot ("can't move now"). Before the
retime that snapshot was right for the victim's next turn on every hero turn in between. Now it is wrong in two cases:
(1) on Slate's own release turn (I-II: his next turn after the grab) the held foe is shaded as reaching only the tiles
next to it, though he lets go at the end of that turn and it walks on its next turn (the Grappled tooltip does say
"lets go at the end of this turn"); (2) with a hero acting after the victim's held turn and before Slate's next turn
(order Slate, foe, ally), that ally sees it held although its next turn will be free. Gameplay is exact; only the
prediction is off (it makes AutoPlay a little careless once per grab). `DD.Slate.releasesThisTurn(v)` (pure, tested)
answers case (1).

**Requests**:
- **ENGINE / AUTOPLAY (AI owner; optional, not blocking)**: make the "can it move on its next turn?" predictions
  (`AI.reachOf` for the threat shading, AutoPlay's danger `mov`) skip a Grappled hold that ends first. Case (1): skip it
  when `DD.Slate.releasesThisTurn(v)`. General rule for the plan-aware danger model: the hold ends after
  `st.turns + (st.data.slaFresh ? 1 : 0)` more ends of its holder's turns (the current one included when he is
  acting), so it covers the victim's next turn only if fewer of those holder turn ends come before it in the plan. A
  generic alternative: an optional status-def query (e.g. `endsBeforeTurnOf(st, unit, plan)`) that these predictors
  honour; Slate would implement it.
- **DOCS (lead)**: DESIGN §6 Slate brief and `docs/notes/v2-digest.md` texts per spec §6 (Hold Still "until the end of
  his next turn", Stress Ball in the pool and the combos line).

### Test runs

- Isolated (`bash tools/test.sh "suite=hero_slate&isolate=slate"`): **26 suites, 2,058 assertions, 0 failures** (was 24 /
  ~1,908 before; the Hold Still suite had 5 expected failures from the retime before its rewrite). `suite=content:` with
  `isolate=heroes/slate,hero_slate`: Slate's skills all pass; Stress Ball, like Air Mail, logs "no valid target in the
  arena" (it needs a held foe; its previews are compared in `hero_slate: previews match reality`, with the heal).
- Full run (`bash tools/test.sh`, Nov 12 ~21:40, other owners mid-flight): 955 suites, 122,515 assertions ok, 21
  failures in 10 sections, **none of them Slate's**: engine attacks-of-opportunity ×3 (fixtures, engine files being
  edited), mapgen difficulty info (balance.js), hud boss wind-ups, balance pass-2 levers, hero_marwyn AutoPlay acts 2-3,
  bosses_act1 rat king Injunction, narrative tips ×2 (a flyers tip). All 26 `hero_slate` suites pass there (with the
  cast loaded: 2,083+ assertions; the cast combos 31), no swallowed `Error in …` warnings, no Slate mention among the
  failures. (An earlier full run at ~21:20 had 4 failing sections, the same non-Slate kinds.)
- AutoPlay sandbox (L1 / L2, Slate at 40% HP, a grunt next to him): Love Tap, Hold Still, Stress Ball on the same turn.
  Fixture battles (acts 1-3, 27 fights): all won; Hold Still 4 uses in 18 normal / elite fights (the elite is an
  immovable brute) and 9 in 9 boss fights.

## Review (sustain, Nov 12) — adversarial review: the user's intent and the rules text (ADVERSARIAL REVIEWER role)

**Verified by running code** (suites; scratch harness `.tmp/rev13/rt.js`: real encounters through `DD.Encounter.build` +
`DD.AutoPlay.runBattle`, real allies Zarathor / Kiri / Buga or Ellaria / Kiri / Zarathor, Slate with Hold Still +
Stress Ball at the same level I / II / III at hero level 2 / 4 / 6 against act 1 / 2 / 3 encounters; `tools/sim.sh`):
- The user's words, "a skill for healing while grappling something": Stress Ball is a skill, it only targets the foe
  Slate holds, desc == execute at I-III (3/4/5 damage, 4/5/6 heal, capped at max HP, heals on a kill, never revives,
  no Rage, the flare's +2 on the squeeze). It is not a turn-start check, so the audit's "Grappled lasts 1 turn at I-II"
  trap doesn't apply, and the retime gives him the hold through his next turn.
- **It fires in real fights at every level** (harness, 27 / 21 / 21 fights): Stress Ball 0.1 / 0.3 / 0.7 a fight
  (squeezes on the grab turn and on a later turn both happen at II and III; the later-turn squeeze at all three),
  0.4 / 1.7 / 3.9 HP a fight; Hold Still 0.5 / 1.0 / 1.1 a fight; his turns that start with a hold: 3 / 6 / 15. In the
  act 1 sim (`seeds=8&from=7000&stop=1&party=slate,basanos,sparrow,marwyn&dump=1`, 33 fights, no capped fight): Hold
  Still 1.1 a fight, Stress Ball 0.7 a fight when socketed (it was drafted for 3 fights). Why I is rare: in act 1 he is
  barely hurt (2.7 HP missing at his turn start on average), so AutoPlay prefers Love Tap's 5 damage — the decision the
  spec wants — and 9 of 13 grabbed act 1 foes die before his next turn. Tuning `HOLD_AI` is the balance pass's (spec §9).
- The retime, in real fights: victims stay held into his next turn (3 / 6 / 10 of 13 / 22 / 23 grabs; the rest died
  first), and on those turns AutoPlay squeezed, threw or dragged. Turn timing at I-III in both initiative orders: the
  Hold Still suite.
- Pronouns and tone: he / him in every new text; the barks, log, flavor and tips are in his voice.

**Fixed**
1. The retime tip said "Slate holds on until the end of his next turn", true only at Hold Still I-II (III holds through
   his next 2). Now: "Slate holds on at least until the end of his next turn: grab a foe, then drag it, throw it or
   squeeze it next turn." Regression (Stress Ball suite): the tip's wording, and at I and III a grabbed foe is still held
   on his next turn, where he throws it (Personal Space: lands, hold over) or drags it along (walks two tiles).

**Confirmed, not fixable here (engine; the Known issue / Request above stands, and it is common, not rare)**: the HUD
threat shading (`DD.AI.reachOf`) reads the hold as "can't move" for the victim's NEXT turn. Sandbox (order Slate, grunt,
mage): on the mage's turn — after the grunt's held turn, before Slate's next turn — the held grunt is shaded as reaching
only the tiles next to it, though the hold ends at the end of Slate's next turn, before the grunt acts again. This
happens on every grab where a hero acts between the victim and Slate. Gameplay and the Grappled tooltip ("lets go at the
end of his next turn") are exact; the shading and AutoPlay's danger term are not. A noMove-as-function workaround in
slate.js was rejected: it would change real movement (a two-turn foe) and the desc.

**Not changed (on purpose)**
- Grappled's tooltip header is the generic "N turns left" (ui.js), now counting Slate's turns; the desc right under it
  says exactly when he lets go.
- Stress Ball has no `canUse` reason: with nobody held the HUD's "No valid targets" hint already names the nearest foe's
  `canTarget` refusal ("Grab it first (Hold Still).", combat_hud.js `invalidReason`).

**Requests**
- **DOCS (lead)**: `docs/notes/v2-digest.md` D1 list of `target.objects: false` opt-outs (~:695) lacks Stress Ball
  (he squeezes the foe he holds, not a crate).
- ENGINE / AUTOPLAY: the reachOf / danger request above (case 2 is the common one).

**Test runs (review, Nov 12 ~20:45)**: isolated `hero_slate` (Stress Ball + definition suites after the fix: 2 suites,
554 ok) and `hero_basanos` (23 suites, 2,092 ok) green. Full `bash tools/test.sh`: **995 suites, 122,842 assertions ok,
4 failures in 2 sections, neither from the sustain run**: `balance: acts 2-3 levers (pass 2)` (3, waiting for phase 2's
late-boss rows) and `hero_marwyn: AutoPlay battles, acts 2-3` (1, "many different skills"; see hero-marwyn.md "Review
(sustain)"). No swallowed `Error in …` warnings. All hero_slate / hero_basanos / hero_sparrow / hero_hjalmar suites, the
kit suite and the Fanny Pack suite pass.

## Review (sustain, Nov 12) — engine, AutoPlay and tests (ADVERSARIAL REVIEWER role)

Probes in a scratch page (`.tmp/rev-engine/probe.html` + `probe.js`, run one at a time by `.tmp/rev-engine/run.sh`,
which takes a Chrome slot like `tools/test.sh`): real act 1 encounters (goblin ambush, rats, union meeting, Last Call,
Grimble, the Rat King) through `DD.Encounter.build` + `DD.AutoPlay.runBattle`, parties Slate (Hold Still + Personal
Space + Stress Ball) / Basanos / Sparrow / Marwyn or Hjalmar, levels 1 and 3; in-memory mutants (`&mut=`, no file on
disk changed); one `tools/sim.sh "seeds=6&from=7000&stop=1&party=slate,basanos,sparrow,hjalmar&dump=1"`.

**Verified (by running code)**
- The tick fires once per Slate turn and only there: `decay: 'never'` keeps the engine's turn-end decay off the status;
  Short Fuse's `onTurnEnd` runs from `finishTurn` before decay, also on a lost turn (a stun releases the hold first
  anyway). Hero passive hooks fire only for `kind: 'hero'` units, and nothing else uses `sla_grappled` or
  `DD.Slate.grab` (grep; `sprites.js` only reads the id), so no copy of Slate can hold without ticking.
- Previews and AutoPlay dry runs never heal, tick or log: over 20 AutoPlay fights every "like a stress ball" log line
  matched a real (non-simulated) `DD.Act.heal` from Stress Ball, one for one; dry runs heal only cloned units
  (`Targeting.simulate` deep-copies the state, and the hold lives on the victim's status, `st.data.slaFresh` included).
- AutoPlay grapples and holds: Hold Still 1.3 a fight and Stress Ball 0.55 a fight (always socketed) in the 20 probe
  fights; in the sim (23 fights, no capped fight) Hold Still 1.5 a fight and Stress Ball 1.0 when socketed. He squeezes
  when hurt (the squeeze log appears only with a real heal) and prefers Love Tap at full HP, as the spec wants.
- The tests catch the bugs that matter (in-memory mutants, each run once): the hold never ticking fails 20 assertions
  (Hold Still, Stress Ball, edge cases); ticking on the grab turn fails 35 (Hold Still, Stress Ball); a squeeze heal
  sourced to the victim (so Short Fuse gains Rage) fails 6 (Short Fuse, Stress Ball).

**Fixed**: nothing in Slate's files.

**Confirmed, not fixable in content (Request to ENGINE / AUTOPLAY stands)**: `DD.AI.reachOf` (HUD threat shading) and
AutoPlay's threat model (`mov: cantMove(e) || pinned(e) ? 0 : …`) read the hold as "can't walk on its next turn".
Since the retime that is wrong when Slate lets go before the victim's next turn: on his last hold turn, and for every
hero acting between the victim's held turn and Slate's next turn. A `noMove` function in slate.js can't fix it without
changing real rules: Betty's Kick 'Em While They're Down reads `cantMove` at the moment of the hit ("held count too"),
so a held foe must stay `cantMove` while it is held. The engine fix: in those two predictors, a `sla_grappled` victim
(or, generically, a status that declares when it ends) counts as able to move on its next turn when the holder's
remaining turn ends — `st.turns`, plus one if `st.data.slaFresh`, counting the current turn while the holder acts —
all come before the victim's next turn in `s.order`. `DD.Slate.releasesThisTurn(v)` answers the first case.

**Test runs (this review, Nov 12 ~21:00, one Chrome at a time)**: full `bash tools/test.sh` before the fix: 993 suites,
122,840 ok, 4 failures in 2 sections; after it: **994 suites, 122,859 assertions ok, 4 failures in 2 sections, neither
from the sustain run** (`balance: acts 2-3 levers (pass 2)`, 3, waiting for phase 2's late-boss rows;
`hero_marwyn: AutoPlay battles, acts 2-3`, 1, see hero-marwyn.md). No swallowed `Error in …` warnings. The new suite
(`hero_hjalmar: review (sustain) — …`) passes.

## Balance refit (Nov 12) — HOLD_AI 1.5 → 2.5 (BALANCE REFIT 1, spec §9 fallback; docs/notes/balance.md "Sustain refit - act 1")

- **Why**: in the real-encounter sims Hold Still was used 0.9 times a regular act 1 fight (elite 1.0, boss 0.6; act 1
  only, 300 runs, seeds 7000+), under the spec's 1.0 trigger (target 1.2). The pre-agreed fallback is `HOLD_AI` 2.5.
- **Change**: `HOLD_AI = 2.5` (AutoPlay only; no text changes; the hero suite's 1.5-2.5 bound holds).
- **Measured** (same seeds): regular fights 0.9 → 0.9, elites 1.0 → 1.1-1.3, bosses 0.6 → 0.6-0.7. His grabs are
  limited by reach (a liftable foe next to him at his turn), not by AutoPlay's price, so the knob is near its ceiling.
  Stress Ball is rarely socketed in act 1 (a pool pick: 17 of 247 regular fights) and used 0.2-0.4 times a fight when it
  is; 0.1 HP a fight overall. Not hot; nothing else changed. His run-win share: see balance.md.

## Finish (Nov 14) — the playtest findings held for the sustain build (FIX: CONTENT)

- **heroes-6 / desc-sweep-6 / review-open-3 (fixed, text)**: Short Fuse now says exactly what counts: "whenever someone
  else hits him, heals him or gives him a buff status (Block doesn't count)" — passive, Rage status desc and tip#1. The
  rule is unchanged (an ally's Block fires no hook; making it count needs an engine hook on Act.addBlock: not asked
  for, and a balance change). DESIGN §6 needs the same words (request below). Suite `hero_slate: finish — Short Fuse
  says what counts …` (Forge Armor on Slate: Block, no Rage; Forge Weapon: +1).
- **heroes-v1 / desc-sweep-5 / review-open-7 (fixed)**: Hard Pass and Get Over Here print `DD.Targeting.reach`; the
  throws (Personal Space, Air Mail) print their throw distance = the reach less the lift tile, so a Yardstick and the
  Mitts both show ("up to 4" with either). Get Over Here pulls the foe all the way in from however far it reaches
  (`max(L.range, dist − 1)`), so "pull it next to you" stays true with +2 range. Suite `hero_slate: finish — range
  texts …`.
- D1: the Boulder says "5 HP: Smash it, or any single-target damage skill can break it." Opt-outs kept, each with its
  reason in the code: Hold Still, Rock Bottom, Stress Ball (he grapples / slams / squeezes foes, never crates).
- **audit-8 (Slate 0.54x)**: see docs/notes/balance.md "Finish (Nov 14)".
- D7: two swap barks. Slate starts swaps (D2); nobody can swap him.

Requests:
- DOCS: DESIGN §6 Slate (~line 487): "he gains 1 Rage (max 5) whenever someone else hits him, heals him or gives him a
  buff status (Block doesn't count)".
- **audit-8 (fixed): move 3 → 4.** The audit's two levers measured on the same 200 seeds with Slate in every party
  (`.tmp/wf14/content/sim/sim.sh … with=slate`, the current files): baseline 23.5% of runs won; Love Tap 5 → 6 23.5% (no
  change, rejected); move 4 28.5% (act 1 cleared 57% → 64%, 33 → 38 damage a fight). Landed: tempo was the limiter (the
  audit: "move 3, init −2, melee"). Init −2, his HP, armor and kit are unchanged; he is still the slowest to act. The
  normal campaign with it: docs/notes/balance.md "Finish (Nov 14)". Suite `hero_slate: finish — move 4 …`.
- DOCS request: DESIGN §6 Slate's stat line "move 3" → "move 4" (wherever his move is given).

## Review (finish, Nov 14) — REVIEWER

- **audit-7, the content half (fix:engine's request): Grappled answers `heldThrough(st, v)`.** The engine's
  `DD.Act.cantMoveNext` (threat shading, AutoPlay's danger model) asks a noMove status whether it still holds when the
  victim's next turn starts. Grappled counts SLATE's turn ends (decay 'never'), so it answers: still held when the turn ends
  of his that come first (the one under way, if he is acting, + `DD.AI.turnsBefore(slate, victim)`) are fewer than
  `turns` (+1 on the grab turn, `slaFresh`); a stale hold (`holdOk` false) is free. Hold Still I: the grab turn predicts
  the victim's next turn held, his next turn predicts it free, and both come true; III: still held. Suite `hero_slate:
  finish review — Grappled tells predictions …` (fails without the hook).
- D2 re-played with the real Slate: he starts a swap with Kiri; Kiri is refused "Slate is immovable: he can start a swap,
  you can't move him."; Human Shield and Step In list no Slate. A swap while he holds a foe lets it go ("Test Grunt is
  free.": the tile it would be dragged into is the ally's now) — consistent with "free once they are apart"; the swap
  preview doesn't warn about it (HUD, polish).
- Campaign check (review batch, 200 normal runs, seeds 53000+): Slate's parties won 29% against a 29% median (1.0×; the
  content batch: 0.78×; the audit: 0.54×). n = 52 runs, so ±0.2×.

## Conditional heal (Nov 18) — "It Is Not a Hug" (build:g1; plan `.tmp/heal/plan.md` §4.1, the user's Nov 18 request)

The user (Nov 12, D9): "Slate gets a skill for healing while grappling something"; (Nov 18): "I want everyone else
brought up but by conditional healing". The D9 grapple heal moves from the pool Stress Ball onto his STARTING Hold Still.

- **What:** at the end of each of Slate's own turns, if he holds a foe (`heldBy(slate)` → v and `holdOk(slate, v)`: he
  can hold on and they are adjacent) and he did not squeeze with Stress Ball this turn, he heals Hold Still's `hug`. The
  grab turn counts (the heal runs in `tickHold` BEFORE the `slaFresh` early return and before the countdown / release),
  so a hold heals 2 times at I/II (the grab turn's end and the next turn's end) and 3 times at III, if the foe lives.
  Self only, active only (`holdOk` checks `active` before `DD.Act.heal`; a downed Slate never heals, never revives).
  Bosses are immovable (never held). One grapple heal per turn: Stress Ball's execute sets
  `slate.data.sla.squeeze = state.turn` (any use) and that turn's hold heal is skipped (Stress Ball's 4/5/6 unchanged).
- **Numbers:** `hug` = **3 / 4 / 4** (`HUG`, exported as `DD.Slate.HUG`); Hold Still's levels
  `[{ dmg: 4, turns: 1, hug: 3 }, { dmg: 5, turns: 1, hug: 4 }, { dmg: 6, turns: 2, hug: 4 }]` (the key is never `heal`).
  The level's hug is stored on the Grappled instance after a successful grab (`st.data.hug = ctx.L.hug`); `grab()` writes
  the default 3, so a direct `DD.Slate.grab` heals 3. Tuning range (balance pass only): hug I 3 [floor 2 on a
  guard-rail breach, max 5]; II/III = I + 1, capped 6.
- **The call:** `DD.Act.heal(slate, slate, hug, { via: 'lift:slate' })`, always called when the condition holds (0 at
  full HP: the sim counts every fire); the log line ("… very, very still. It is NOT a hug. …") and the bark (`hug`, 0.35:
  "It is NOT a hug." / "Hmph. Therapeutic." / "Stop. Wiggling.") only when it healed > 0.
- **Texts (desc == execute):** Hold Still I: "Grab an adjacent foe: 4 damage, and it is Grappled until the end of your
  next turn (can't move; dragged along when you walk). You heal 3 HP at the end of each of your turns while you hold it."
  (II: 5 damage, heal 4; III: 6 damage, "next 2 turns", heal 4.) With Stress Ball socketed on the user, the last sentence
  ends "… while you hold it (not on a turn you squeeze it with Stress Ball)." Grappled's desc appends "Slate heals N HP at
  the end of each of his turns while he holds it." (N = the instance's hug). Stress Ball's desc and numbers unchanged.
- **Radio Edit:** Hold Still gets `heals: true` (Svammiel's `healsWith` never bleeps it; `hug` doesn't match /heal/).
- **AutoPlay:** `holdValue` (Hold Still's `autoplayValue`, both passes) adds `healWorth(u, L.hug) × (1 + 0.8 × L.turns)`
  for the turn-end heals no dry run sees, and 0 for that whole term when `DD.AI.estimate(u, v, L.dmg) >= v.hp` (the grab
  likely kills). `stressScore` subtracts the hold heal a squeeze forfeits (`forfeit = healWorth(u, heldHug)` while he
  holds a foe and the squeeze marker is unspent this turn): the quick pass returns `healWorth(u, L.heal) − forfeit`, the
  exact pass `−forfeit`. `healWorth` is now the shared `DD.AutoPlay.healWorth` (E2), the old local copy as the fallback.
- **Short Fuse:** his own hold heal is nobody touching him (no Rage). Sparrow's Juice Box share and Valdris' dents heal him
  with another src: +1 Rage each (intended; the new suite checks Sparrow's share with a sandbox Sparrow).
- **Tests:** new suite `hero_slate: conditional heal (Nov 18)` (66 assertions with `isolate=slate,sparrow`, 69 with
  svammiel loaded): +hug at the grab turn's end and each held turn end at I/II/III (2/2/3 heals), src = target = Slate,
  `via` lift:slate, the heals stat grows, no Rage; a direct grab heals 3; full HP = one 0-HP call; a Stress Ball turn → no
  hold heal, the next turn's is back; foe killed / pushed apart / Slate stunned / sheeped → no call; two grabs in a turn →
  one heal; downed Slate with a stale hold record → no call, still down; the exact descs (with / without Stress Ball);
  Grappled names the heal (III 4, default 3); Hold Still's preview shows no heal on him; holdValue = HOLD_AI at full HP,
  + the hug term when hurt (I and III), no term when the grab kills; Stress Ball's forfeit (none unheld, − hug held, none
  after a squeeze); `heals: true` / `healsWith`; barks.hug; Sparrow's share → +1 Rage. Updated: the definition suite's
  one-breath cap (250 for Hold Still: the Deviation above), and the "AutoPlay grabs and squeezes" suite's holdValue /
  Stress Ball aiScore expectations (each now carries the hug term / the forfeit; none deleted). The old grab tests that
  end his turn while holding (Hold Still, Stress Ball, edge cases) still pass unchanged: they assert relative HP or start
  him at full HP.
- **Sanity sim** (`bash tools/sim.sh "debug=1&raw=1&seeds=30&from=50000&stop=2&party=slate,corelos,marbles,syllamin"`,
  `.tmp/heal/g1/slate.txt`, 30 runs, 214 fights): `lift:slate` **0.73 fires a fight, 1.6 HP a fight** (self 1.6, overheal
  32%); regular 0.69 / 1.4, elite 0.83 / 2, boss 0.86 / 2. **Under T8's minimum (1.0 fires) and band (2.5-10 HP).**
  Diagnosis (a temporary probe suite, act 1-2 regular encounters, the same party at levels 2-3, then removed): 28 grabs in
  23 fights, 5 of them killed the foe outright, 21 still held at the grab turn's end, 23 hold heals in all: about one
  held turn end per grab, because the held foe usually dies before his next turn ends (allies and his own Love Tap kill
  it: good play). Hold Still was off cooldown at 78 of his 126 turn starts but had a liftable foe next to him at only 5:
  the grabs come after he walks up, so fires are limited by opportunity, not by the price. A tried extra AutoPlay term
  (Personal Space / Putting My Foot Down pricing the hold heals a throw or stomp forfeits) changed nothing on the same
  seeds (0.73 → 0.73: the probe saw no throws of a held foe) and was removed to keep the plan literal. Raising `hug`
  inside its range (balance pass) lifts HP a fight, not fires; the fires minimum is a question for the balance pass.

- **Test runs (Nov 18, build:g1):** `tools/test.sh "suite=hero_slate,hero_sparrow,hero_marwyn,hero_josiah&isolate=slate,sparrow,marwyn,josiah"`: 94 suites, all pass but the two that need other heroes loaded (Kiri / Basanos / Valdris; they pass in the full run). One full `bash tools/test.sh`: 1309 suites, 150,284 ok, 3 failures, all in "content: descriptions at every level" (status `val_dented` desc: `fn.apply is not a function`, valdris.js, G2's work in progress); 0 swallowed "Error in" lines from the G1 files.
- **Review (Nov 18, review:g1, adversarial):** read end to end against plan §4.1 / §3. `tickHold` heals before the
  `slaFresh` return and before the countdown / release (2 / 2 / 3 heals a grab at I / II / III); the squeeze marker keys
  on `state.turn` (one per unit turn, so a squeeze on another unit's turn never blanks his); `holdOk` (active, not
  stunned or sheeped, adjacent) runs before `DD.Act.heal`, src = Slate (no Rage), `via` lift:slate; `heals: true` is read
  only by Svammiel's `healsWith`; `unit.data` is fresh every fight (`baseUnit`), so no stale squeeze marker crosses
  fights; `holdValue` / `stressScore` are the plan's formulas (the exact pass's aiScore × 0.75 is the engine's, as for
  every aiScore). Mutations read against the suite (the heal after the fresh-turn return, no squeeze marker, no
  `st.data.hug` write, no `holdOk`, no label): each would fail it. No code change. **T8 re-measured** on fresh seeds:
  `bash tools/sim.sh "debug=1&raw=1&seeds=30&from=55000&stop=2&party=slate,corelos,hjalmar,zarathor"` (243 fights):
  **0.72 fires, 1.8 HP a fight** (regular 0.69 / 1.7, elite 0.92 / 1.8, boss 0.71 / 2.1; overheal 22%); Hold Still 1.0
  use a fight (baseline 1.0-1.2); 0 errors, 0 DD.warn, 0 stalls. Slate also sat in the review's Sparrow page (from 55100,
  226 fights): 0.79 fires, 2.0 HP. Pooled with the build page (683 fights): ~0.75 fires, ~1.8 HP a fight, under T8's
  1.0 fires and its 2.5-10 HP band. Confirmed cause: opportunity (about one grab a fight, the held foe rarely outlives
  his next turn), not a bug and not the AutoPlay price. `hug` I 5 (the top of its range) would put HP a fight near ~3
  (inside the band); nothing inside the plan's levers lifts fires to 1.0: the lead's call (balance pass, plan §7).

### DESIGN §6 brief (Nov 18)
Anchor (unique in `docs/DESIGN.md`, `### Slate the Unamused`, lines 559-561 today):

```
- Basic *Love Tap* (5, adjacent). Starters: *Hold Still* (grab an adjacent foe: it is Grappled until the end of his next
  turn — it can't move and is dragged along when he walks) and *Personal Space* (throw an adjacent foe or object; it and
  what it hits take damage).
```

Replacement (keeps "move 4" and Short Fuse's "gives him a buff status (Block doesn't count)", which sit elsewhere in the
subsection, untouched):

```
- Basic *Love Tap* (5, adjacent). Starters: *Hold Still* (grab an adjacent foe: it is Grappled until the end of his next
  turn — it can't move and is dragged along when he walks — and he heals 4–5 HP at the end of each of his turns while he
  holds it, except a turn he squeezes it with Stress Ball) and *Personal Space* (throw an adjacent foe or object; it and
  what it hits take damage).
```

### Balance pass (Nov 18) — heal:balance: `HUG` 3/4/4 → 4/5/5 (T8)
The conditional-healing balance pass (`docs/notes/balance.md` "Conditional healing pass (Nov 18)") read `lift:slate` at
the plan's numbers on 1,800 fresh campaign runs (iterations 0-2, seeds 30000-32599, normal; his number unchanged across
them): **0.98 fires (± 0.04) and 2.57 HP a fight** (regular 0.76 / 1.84, boss 1.14 / 3.20) against T8's minimum 1.0 fires
(band 2.5-10, rail ≤ 10 a regular fight). The plan's T8 rule: his AutoPlay term is in (`holdValue` prices the hug), so
his number moved one step inside its range: `hug` I 3 → 4 (II / III = I + 1 = 5, `HUG = [4, 5, 5]`; range I [2*, 5]).
Since `holdValue` prices the hug, the bigger heal also buys grabs: iterations 3-4 (1,200 runs) read **1.02 fires and
3.3 HP a fight** (regular ~2.4, rail ≤ 10 held). Only the constant moved (the levels, the desc, the Grappled status and
`holdValue` read it); the suite's pin and its literal "default hug 3" read the constant now; DESIGN §6, v2-digest §2 and
the brief above say 4–5 / 4/5.
One behaviour moved with it, and its test with it: at level I the hold heal (now 4) equals Stress Ball I's own heal, so a
squeeze trades the turn-end heal for an equal one plus 3 damage, and AutoPlay rightly prefers Love Tap's 5; at II (and
in the campaign sims) it still squeezes. "AutoPlay grabs and squeezes" asks for the squeeze from II and, at I, checks
that Stress Ball I's heal is no more than the hold heal it replaces. Stress Ball's numbers and desc are unchanged.

## v3.7 (Fair Fights, Dec 7; v37:heroes, plan §2.5 W7, rank I)
### What changed
- **The lock** (`js/data/heroes/slate.js` 233-305, the Grappled status 609-666): while held, a foe can't move or attack.
  `shuns` (616) makes it aim nothing at its foes but, for an elite or a boss (`strongFoe` 236), its holder: the
  targeting rules and every AI planner (`DD.AI.targetsFor`, the planners' foe test, a wind-up tracking someone) skip
  them, so a held foe waits or uses a skill that neither deals damage nor moves it — never a loop of tries.
  `modifyOutgoingDamage` (646) nulls any hit it still lands (an elite's on Slate lands in full), `modifyOpportunity`
  (640) cancels its attacks of opportunity, `modifyOutgoingPush` (654; added after the measure below) stops its pushes
  and pulls on any of its foes (bump damage is environmental: the damage hook never sees it), `onTurnStart` →
  `dropWindups` (252) fizzles a wind-up due on a held turn (an elite keeps one that lands on Slate only).
  `estimateDealt` (660) and `telegraphFlat` (619) give DD.AI.estimate, the threat shading (AI.reachOf / intentDmg) and
  AutoPlay's danger model the same numbers. [v3.7 review] Only bosses flagged `immovable` can't be lifted (Rat King,
  Dr. Iris, the Dungeon Master, Zarak, the Gardener's vines): Grimble, Lichtenstein, the Gardener, Kelek, Warduke,
  Skylla, Zargash, Galbraith, the three hags, Svammiel and his imp, Billy, the Kid, Turnip and Ursa can be lifted, held
  and thrown, as in v3.6 (the plan's "bosses can't be lifted" is not today's rule). **[lead decision, Dec 8; v37:heroes:fix]
  Bosses are exempt from the lock** (`lockFree`: boss tier / `isBoss`, or named by the fight's boss objective — a
  squad's `bossIds` / `bossId`: the League, the Coven, the goats): held as in v3.6 (no walking, dragged along; a
  teleport like Galbraith's blink still works), its skills, attacks, attacks of opportunity, pushes and wind-ups
  untouched. Only non-boss foes are locked (`locks(st, v)` = held and not lock-free); `strongFoe` is now elites only.
- **Hold Still** (790): desc "…it can't move or attack (a boss can still attack; an elite can still hit you) and is
  dragged along…". `holdValue` (749) adds `lockValue` (731): the damage AutoPlay expects that foe to deal before Slate's
  next turn (`DD.AutoPlay.threats`), an elite's share on Slate taken off, × (1 + 0.8 × (turns − 1)); quick pass only;
  0 for a boss.
- **Free aim** (307-600, 817-887): Personal Space (888) and Air Mail (962) aim at ANY tile in range (Manhattan, over
  units and low clutter, line of sight) — `freeAim` flag, `target.range` [2, throw range + 1], `canTarget` = `throwPlan`
  (820, memoised per board). The held foe flies first, else the liftable thing next to him nearest the landing
  (`liftables` 313, `pickThing`). `landing` (408) / `planThrow` (438): on a foe both take the damage and the thrown one
  drops on the nearest free tile (`dropNear` 357, DROP_R 3); a barrel / crate takes the hit (barrels go off); a pit or
  deep water swallows; a hazard is entered; a thrown object shatters. Rock Bottom (1051) slams onto ANY tile next to
  him (`planSlam` 457; aimed at a foe he can lift: over the shoulder onto the tile behind him, in place if no room).
  Get Over Here stays a line. The arc flight is FX point to point (`throwUnit` 518, `throwObject` 577). Aim previews
  (`throwArea` / `slamArea` 839-840) show the landing tile and what happens there (the dry run). Every number is the
  same or up (ranges 3/3/4, damage 7/9/11, Air Mail 3/4/4, Rock Bottom 10/12/12+Stun).
- **AutoPlay** (`landingValue` 860, `throwValue` / `slamValue` 878-886, quick pass only; 0 in the exact pass, whose dry
  run sees the landing): + left HP and 15 + threat for a foe dropped into a pit, the hazard's damage (a kill: 15 +
  threat), a barrel's blast (`blastGuess` 843: foes hit / killed minus 1.5× allies hit). `js/engine/autoplay.js`
  block "[v3.7 free aim]" (1183-1225): a `freeAim` def returns no targets when nothing can be thrown (`freeAim(unit)`
  false), and past 14 valid tiles keeps 12 landings that do something + the 4 plain tiles nearest a unit
  (ARCHITECTURE §5.7 "Free aim").
- Tips (loading screen): the lock and free aim, each one line.
- Tests: `tests/content/hero_slate.js` 2026 (the lock: grunt and elite, estimates, shading, AoO, wind-up, pushes), 2091
  (every liftable act 1-3 enemy kind held next to Slate and two allies: no damage but an elite's on Slate, no move, no
  loop), 2131 (free aim: foes, barrels, crates, pits, lava, walls, friends, AutoPlay's pit throw, Rock Bottom); the
  older Personal Space / Hold Still / holdValue pins updated to the new rules and descs.

### Numbers
- Planning time (`.tmp/bal-v37/v37-heroes/bench*.txt`, 30 boards, seeds 411900-411929, AutoPlay.takeTurn on Slate):
  before 392 ms total, mean 13 ms (median 12, max 44); after 454 ms, mean 15 ms (median 14, max 39). The first free-aim
  draft read 659 ms / 22 ms; the precheck (`freeAim(unit)`), the throw memo, the bounded pick and the lazy
  `landingValue` brought it back.
- The lock sweep (2091): 37 liftable act 1-3 kinds; held foes that still used a skill: a1_bugbear_bounce,
  a1_mimic_chomp, a2_cultist_summon, a2_ta_raise, a3_dk_cleave, a3_kobold_wall, a3_dragon_tail (the elites' on Slate
  only).
- Measure (`.tmp/bal-v37/v37-heroes/probe37.sh` + `watch37.js`; 100 runs, seeds 411000-411099, normal, fair=1, Slate and
  Rasma seated in every party; pages `m37_a.txt` / `m37_b.txt`; read before `modifyOutgoingPush`):
  - grabs: 1,421 Hold Still uses in 1,311 fights with Slate = **1.08 a fight**; held after the grab 89.6%.
  - the held foe on its own held turns: minions **0 damage in 467 turns** (moved 0%); elites and bosses 10.5 a turn on
    Slate, 2.2 on others — of that, 59 HP in 318 turns while still held (bumps from pushes — grim_stamp,
    a3_dragon_tail, a1_bugbear_bounce — and Svammiel's Floor Collapse falls); the rest after the hold broke mid-turn
    (Slate downed). Any time (incl. not its turn): held minions only status ticks of earlier Burns / Poisons (42 HP).
  - matched baseline (same kinds, unheld own turns next to Slate): minions 6.6 / 6.2 a turn (2.4 / 2.3 on others) →
    held 0; elites 13.7 / 14.5 (7.1 / 7.9 on others) → held 14.1 / 12.0 (3.3 / 1.4 on others).
  - Personal Space landings (1,356 throws): **foe 709 (52%) · pit / drop 275 (20%) · empty 221 (16%) · crate / object
    91 (7%) · barrel 34 (2.5%) · hazard 26 (2%)**; thrown: a foe 804, the held foe 286, an object 229, a barrel 37;
    2.45 tiles a throw. Rock Bottom (91): empty 68, crate 9, foe 8, pit 4, hazard 1, in place 1.
  - per AP: Hold Still 5.21 dealt + 1.63 kept off the rest of the party (the lock, matched kinds) = **6.85** vs Love
    Tap **5.70**; Personal Space 4.9, Rock Bottom 7.4.
  - after `modifyOutgoingPush` (page `m37_a2.txt`, seeds 411000-411049 again, on a tree other lanes were changing): no
    bump from a held foe; held minions 0 in 277 turns; held elites/bosses 8.5 a turn on Slate, 1.05 on others (23 HP
    while held: the Gardener's Harvest Festival gourds, a telegraphed boss mechanic); Hold Still 5.70 + 2.02 = 7.72 /
    AP vs Love Tap 6.33.
  - win rate with Slate and Rasma seated: 19% (19/100; Slate 1.33× the median hero, 14.3%).

### Deviations
- Hold Still's desc drops "with Stress Ball" from its squeeze clause ("…(not on a turn you squeeze it)") to stay within
  the 250-character cap with the lock clause.
- ~~A held boss's telegraphed arena mechanics still go off~~ (Svammiel's Floor Collapse, the Gardener's Harvest
  Festival). Superseded by the lead's decision (Dec 8): bosses are exempt from the lock altogether (below).
- Status ticks (Burn, Poison) a foe applied before the grab keep ticking (status damage, not an attack).
- [v37:heroes:fix] The plan (2.5) and the user's answer 3 say "the held foe can't move or attack"; the lead's decision
  (Dec 8, plan §5.8) exempts bosses: a boss (boss tier, or named by the fight's boss objective) is held as in v3.6.
  The descs say it ("a boss can still attack").

### Requests
- combat.js owner (optional, perf): `Combat.canUse` → `validTargets` costs ~0.15 ms per free-aim slot per position in
  AutoPlay's quick pass; a short-circuit on `def.freeAim(unit) === false` before the target scan would take most of the
  remaining +2 ms a decision.
- [v37:heroes:fix] ai.js owner (v37:integrate or the engine owner; optional, honesty of the threat display): a held
  elite's wind-up numbers. `AI.intentDmg` (`js/engine/ai.js` 275) adds the attacker's `telegraphFlat` once for every
  marked tile, so a held elite's wind-up that also covers a hero who is not Slate shows its full number there, though
  that hero takes 0 (the lock nulls it), and one due to fizzle shows its number until then. Asking `DD.AI.estimate`
  per victim (the Grappled `estimateDealt` reads `e.target`) would make it exact. The wind-up tooltip (`ai.js` 1792)
  could add "or have Slate grab it" for a non-boss foe. Overstated, never understated; bosses are exempt, so it never
  touches a boss's numbers.
- [v37:heroes:fix] lead / v37:integrate: `docs/notes/v2-digest.md` 284, 285, 287, 290, 400 quote the old kit wording
  (With All Due Respect, Personal Space "in a line", Air Mail, Rock Bottom, Hot Zoomies); the lines are generated: rerun
  the digest with kits=1 (not this grant).
- [v37:heroes:recheck, Dec 8] v37:bosses-12 (B3: `js/data/bosses/grimble.js`, `lich.js`) or v37:integrate: give
  Grimble and Lich-tenstein `pronoun: 'he'` in their enemy defs (their own texts, DESIGN §9 and their notes all say
  he). Neither def sets a pronoun, so `DD.Act.pronouns` falls back to 'it', and the Grappled tooltip on them now reads
  "A boss: it can still attack, and its wind-ups go off. … while he holds it." (v3.6 said "it" for every held unit;
  the fix pass's tooltip names the unit's own pronouns, so the gap now shows). One line each; the boss sweep's pin
  reads `DD.Act.pronouns`, so it follows on its own (its log then says 15 of the 16 he / she, the Gardener "it").

### v3.7 review (v37:heroes:review, Dec 7)
Probes through the real engine (`.tmp/bal-v37/heroes-review/probe.js`, seeds 411500-411899; shots `ps.png`, `rb.png`,
`ras.png` there): every liftable act 1-3 kind held with the party next to it and at range (3 seeds each, 184 held
turns): no damage but an elite's on Slate, no move, no loop; elites' estimates on Slate unchanged, on others 0; free aim
over an ally and a crate, not past a pillar; barrels / pits / deep water / lava landings; a crate onto a barrel next to
an ally (preview = reality); Air Mail across him; a held foe that is also Taunted, Charmed, Confused or Dazzled
(`probe2.js`: 6 kinds × 4 statuses, seeds 411800+): no damage except the Death Knight's (an elite) on Slate, no move, no
error. Found and fixed:
- **Rock Bottom's desc** didn't say a held foe is slammed first: holding one foe and aiming at another slams the held one
  onto it (both take the damage), though the desc read "aim at it: behind you". Now "Slam an adjacent foe (a held one
  first) beside you (aim at it: behind you, if there's room): it and what it lands on take N damage[; it is Stunned for
  its next turn]." Pinned word for word, plus the aimed-at cases (holding none; holding the one aimed at).
- **"an elite can still hit you"** → "an elite or a boss can still hit you" (Hold Still, Grappled, the tip): a held boss
  is a `strongFoe` and hits Slate (17 boss-tier kinds can be held, above). [Superseded Dec 8: bosses are exempt, below.]
- New suite "v3.7 the lock — every liftable boss-tier kind" (seeds 411300+, two placements): it hits Slate only, never
  moves itself, never loops. Skills held boss-tier kinds still used (probe): grim_levy, lich_overdue_notice,
  gard_plant, lg_missiles, lg_skull, lg_blah, lg_smite, cov_bedtime + cov_terror, cov_pinch, cov_undertow,
  svam_nat20, rap_gruff, rap_kid_stuff, rap_scratch, rap_block: damage on Slate only (Galbraith aside, below).
  [Superseded Dec 8: the suite now pins the exemption, below.]

- **AutoPlay's Air Mail** saw only the 4 plain tiles nearest a unit once it had more than 14 landings (the free-aim pick
  keeps 12 "special" landings, and an ally can only land on plain ones), where the straight throw saw all of its line.
  The "[v3.7 free aim]" pick is now for throws of foes only; a `kind: 'move'` free-aim slot (Air Mail) keeps the generic
  nearest 14. Bench (`.tmp/bal-v37/heroes-review/bench.js`, the builder's 30 boards with an ally next to Slate, seeds
  411900-411929): 530 → 550 ms in all (mean 18 ms both), Air Mail used 1 → 2.

Deviation (review): Rock Bottom's desc cap is 170 (III reads 165), like Hold Still's 250: the free aim, the held-first
rule and the Stun don't fit 160 exactly.

Still open at the review (outside this grant), as settled by the fix pass below:
- ~~Galbraith blinks out of the hold~~: he is a boss, so the lead's exemption (below) holds him as in v3.6, where his
  Mildly Forbidden Teleport already took him out of a hold (a teleport is no walk). The Request to v37:doors is
  withdrawn; the sweep logs his blink as a v3.6 move, not a failure.
- A held ELITE's wind-up (bosses are exempt now) that will fizzle, or that lands on Slate and on someone else (who takes
  0), keeps its full number on the marked tiles (`AI.intentDmg` `ai.js` 275 adds the status `telegraphFlat(st, unit)`,
  which can't see the tile or the victim), and the wind-up tooltip (`ai.js` 1792) lists stun / sleep / freeze /
  polymorph as interrupts, not a grab. Overstated, never understated. Request (below) to the ai.js owner.
- ~~Lead decision~~: made Dec 8 — bosses are exempt (below).

### v3.7 fix (v37:heroes:fix, Dec 8) — the lead's decision: bosses are exempt from the lock
- `js/data/heroes/slate.js`: `lockFree(v)` (boss tier / `isBoss`, or named by the fight's boss objective: a squad's
  `bossIds` / `bossId`); `locks(st, v)` = held and not lock-free, used by `shuns`, `modifyOpportunity` (its second
  clause: the v3.6 one — no swing at the golem walking off with it — stays for everyone), `modifyOutgoingDamage`
  (it now also marks `d.slaLock`), `modifyOutgoingPush`, `lockedNext` (→ `estimateDealt`, `telegraphFlat`, the grab's
  fizzle); `dropWindups` returns at once for a boss; `strongFoe` = elite and not lock-free; `lockValue` = 0 for a boss.
  `DD.Slate` exports `locks` and `lockFree`. The Grappled tooltip names the rule for the unit it is on (`victimOf`):
  a boss "can't move, and is dragged along when he walks. A boss: it can still attack, and its wind-ups go off."; an
  elite "can't move or attack (an elite: it can still hit Slate) … (one that lands on Slate goes off)"; anyone else
  "can't move or attack … A wind-up it would land while held fizzles."; off the board (codex) both clauses. On a
  unit, its own pronouns (`DD.Act.pronouns`: "A boss: he can still attack, and his wind-ups go off." on Galbraith, she on
  the hags and Skylla, it on the Gardener; "…while he holds him / her / it.").
- Descs: Hold Still "…it can't move or attack (a boss can still attack; an elite can still hit you) and is dragged
  along." (III without Stress Ball: 241 characters, cap 250); the tip "A foe Slate is holding can't move or attack (a
  boss can still attack; an elite can still hit him), …". DESIGN §5 Slate entry: the exemption.
- Tests (`tests/content/hero_slate.js`): the lock suite's part 7 — a held boss (the fixture grunt made a boss) is
  lock-free, its marked wind-up survives the grab and goes off on the knight, it shuns nobody, its estimates on others
  stand, it still makes attacks of opportunity and shoves (a push into a wall hurts), it can't walk (v3.6 noMove), its
  turn hit someone other than Slate with no hit nulled, `lockValue` 0 (the same grunt not a boss: > 0); an elite
  outside a squad fight is locked, and the same elite named by `objective.bossIds` is lock-free; the three tooltips.
  The boss sweep is now "liftable bosses and act-4 kinds": 17 kinds (16 bosses — squad members get their real
  `bossIds` objective — and Svammiel's imp, locked), 34 held turns, seeds 411300+: no boss hit nulled by the lock,
  32 of 32 held boss turns used a skill (on others: Grimble 7, Kelek 4, Warduke 11, Skylla 8, Zargash 8, Granny 10,
  Billy 10, the Kid 9, Turnip 9, Ursa 11, Svammiel 8 / 12, Galbraith 24 / 14 after his blink), no loop; the imp:
  locked, no damage, no move; each boss's tooltip in its own pronouns (13 of the 16 he / she). `LOCK_KNOWN` is gone.
  `watchFoe` records `lock` per hit (`d.slaLock`). Runs: `tools/test.sh "suite=hero_slate&isolate=slate,enemies,bosses,
  svammiel_lines,valdris"` 35 suites, 2,454 ok; the full `tools/test.sh` PASS: 1,651 suites, 208,020 assertions, 0
  failures, 0 "Error in" (the first full run had one real-page UI resize flake, `ui: h25 review — the scrolling roster…`,
  that passed alone and in the second run).
- Requests withdrawn: v37:doors (Galbraith's blink). Requests standing: the ai.js owner (the wind-up numbers above), the
  combat.js perf short-circuit, `docs/notes/v2-digest.md` (generated kit lines: rerun with kits=1; not this grant).
- Re-measure with the exemption (`.tmp/bal-v37/heroes-fix/probe37f.sh` + `watch37f.js`: the builder's watch with the
  held foes split minion / elite / boss by `lockFree`; 50 runs, seeds 411000-411049 — the builder's `m37_a2` seeds, on a
  tree lane B has changed since — normal, fair=1, Slate and Rasma seated; page `m37f.txt`):
  - grabs 990 in 859 fights = **1.15 a fight**; held after the grab 90.6%.
  - held minions (and normals): **0 damage in 286 own turns**, moved 0% (only earlier Burn / Poison ticks: 29 HP in
    all, never on their turn); held elites: 2.95 a turn, all on Slate (19 turns); **held bosses: 12.0 a turn (6.1 on
    Slate, 5.9 on others; moved 8.7%: their own teleports and skill moves, as v3.6 allowed)** against 11.5 (4.4 / 7.2)
    for unheld bosses next to Slate — a held boss acts as in v3.6, as decided.
  - per AP: Hold Still 5.66 dealt + 0.70 kept off the rest of the party (matched kinds, 508 held turns) = **6.36 vs
    Love Tap 6.15** (the builder's 7.72 vs 6.33 counted the bosses' lock: 2.02 → 0.70 kept off). A grab is still worth
    more than a Love Tap per AP; the margin is thin, a lever for the lift step if Slate needs one.
  - Personal Space 916 throws: foe 467 (51%) · pit / drop 189 (21%) · empty 160 (17%) · object 57 (6%) · barrel 27
    (3%) · hazard 16 (2%); Rock Bottom 59 (7.09 dmg / AP).
  - the page's win rate (30%, 15/50) is not comparable with `m37_a2`'s 46%: the enemies and bosses changed in between.

### v3.7 re-check (v37:heroes:recheck, Dec 8)
- Each review item checked against the code (the review's state rebuilt from `.tmp/bal-v37/snap/v37-heroes.diff`, then
  diffed with today's files): Rock Bottom's "(a held one first)" desc and its pins, the 170 cap, the Air Mail
  `freeAimPick` fix (`autoplay.js` unchanged since the review) and the Rasma object-range Request are all still in;
  the lead's exemption is in every lock path of Grappled (`shuns`, `modifyOpportunity`'s second clause,
  `modifyOutgoingDamage`, `modifyOutgoingPush`, `estimateDealt` / `telegraphFlat` through `lockedNext`,
  `dropWindups`, `lockValue`); nothing outside `slate.js` reads the lock. `lockFree` matches `Combat.bossUnits` /
  Priscilla's `isBossUnit` (boss tier or `isBoss`, or named by a `type: 'boss'` objective). Galbraith's Request
  withdrawn rightly: a teleport already slipped a v3.6 hold.
- Observed, kept: the fix pass also fizzles, AT the grab, a non-boss foe's due wind-up the hold will cover (pinned,
  part 5b). If the hold then breaks before that foe's turn (Slate stunned by someone else), the wind-up is already
  gone; the player sees it vanish at once, and the tooltip says a wind-up it would land while held fizzles.
- Runs (`.tmp/bal-v37/heroes-recheck/`): `suite=hero_slate&isolate=slate,enemies,bosses,svammiel_lines,valdris` 35
  suites, 2,454 ok; the lock suites verbose: 17 kinds (16 bosses, 1 locked: Svammiel's imp), 34 held turns, every
  held boss used a skill, no lock-nulled boss hit, Galbraith's blink logged as a v3.6 move; `suite=hero_pebbles,
  hero_rasma&isolate=pebbles,rasma` 43 suites, 10,190 ok; the full `tools/test.sh` PASS: 1,651 suites, 208,020
  assertions, 0 failures (the review's two lane-B failures are gone on lane B's current files).
- Fixed here: DESIGN §6 Slate's entry reflowed (two lines ran past 130 characters; no wording changed). New Request
  above: Grimble's and Lich-tenstein's pronoun.

### v3.7 integrate (`v37:integrate`, Dec 9)
- Request done: Grimble and Lich-tenstein say `pronoun: 'he'`; so do the Rat King and the DM, Dr. Iris `'she'`, and the
  two new act-3 kinds (Bearded Devil from HR, Minotaur Middle Manager) `'he'`. v2-digest §2: Slate's Hold Still,
  Personal Space, Air Mail and Rock Bottom lines and Pebbles' Hot Zoomies re-generated (`kits=1`).

## v3.7 lift (THE HEALERS, Dec 13; v37:lifts-b, lift plan `.tmp/bal-v37/lifts/plan.md` §3)
On top of A2's lock and free aim (above). Why: still 0.76x the median on the v3.7 pages (0.71x on B and Q), 0.84x in
v3.6 no-healer parties, healer dependence 0.24, 17.6 damage taken a fight, 41.7% no-healer on P+Q.
### What changed
- **Short Fuse hardens him**: at 3+ Rage (`FLARE`) every skill hit on him deals `FLARE_GUARD` (1) less. It is the Rage
  status's `takenFlat` (`js/data/heroes/slate.js` 642: `st.stacks >= FLARE && d.cause === 'skill' ? -1 : 0`), the
  engine's per-hit rule (actions.js `takenFlat`), which DD.AI.estimate reads, so the HUD previews, the threat shading
  and AutoPlay's danger model see it (as Deckard's Dread form). Attacks of opportunity and wind-ups are skill hits;
  Burn, Bleed, falls and terrain are not. Texts: the Rage status desc (636-638), the passive (1445-1446: "At 3+ Rage his
  runes flare: his skills deal +2 damage and he takes 1 less damage from every skill hit."), the flare's log line (108).
- **It Is Not a Hug heals 5 / 6 / 6** (was 4 / 5 / 5): `HUG` (47). Hold Still's levels and `hugOf` read it, so the desc
  ("You heal 5 HP at each of your turn ends while you hold it"), the Grappled instance's `hug` and `holdValue`'s heal
  term (AutoPlay) follow. Still his ONE conditional self-heal (the Stress Ball squeeze replaces that turn's hold heal,
  as before; Stress Ball's own numbers are unchanged).
### Expected (plan)
About -2 damage a regular fight and -5 a boss fight from the rider; the hug +1 on ~1.3 holds a fight: about +3.5 a fight,
~+6 in boss fights.
### Tests
`tests/content/hero_slate.js` 2432 "v3.7 lift" (the status and passive texts; a skill hit at Rage 0 / 2 / 3 / 5 with
DD.AI.estimate predicting each; none on a Burn tick; an attack of opportunity and a wind-up 1 less at Rage 3+; Blow a
Gasket spends the guard with the Rage; `HUG` [5, 6, 6], the Hold Still desc at I-III and the grab turn's end heal). Pins moved with it: the definition suite's passive length (≤ 220 chars), "conditional heal
(Nov 18)" (the plan's sentence at hug 5), "AutoPlay grabs and squeezes" (below).
### Deviations
- "AutoPlay grabs and squeezes": with hug 5 / 6 / 6, Stress Ball I-III (heal 4 / 5 / 6) now heals no more than the
  hold heal of the same level, so a squeeze is a damage trade, not a heal upgrade, and AutoPlay rightly prefers Love Tap
  at equal levels. The case that asks for the squeeze now pairs Hold Still I (hug 5) with Stress Ball III (6 + 5
  damage); the level-I case checks Stress Ball I's heal is no more than the hug it replaces. No number went down: a
  squeeze turn heals what it did in v3.6, a hold turn heals 1 more.
### Requests
- Lead / lift integrator: docs/notes/v2-digest.md §2 Short Fuse and Hold Still lines (the flare's 1 less; "heal 4 / 5")
  are stale: regenerate with `tools/test.sh "suite=docs: v2-digest&kits=1&verbose=1"` (not in this grant).
- Tuner (optional): if the squeeze should stay a heal upgrade over the hold, Stress Ball's heal 4 / 5 / 6 -> 5 / 6 / 7
  (an upward knob, not built: the lift brief names only the rider and the hug).
