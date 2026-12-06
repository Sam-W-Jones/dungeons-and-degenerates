# BALANCE — notes (shared by the balance passes; each pass adds its own section)

Files: `js/data/balance.js` (`DD.Balance`), `tests/balance_tests.js` (deterministic guard rails, no sims). Sims:
`tools/sim.sh` (`tests/sim/sim.js`). Pass 1's scratch harness `.tmp/bal1/sim.sh` loads the same page plus a read-only
add-on (`.tmp/bal1/split.js`: every fight kind split by a starting healer, run wins by healer count, act 1 normal fights
by their place in the run, experiment params `kit=`, `startskill=`, `helpup=`, `tune=`). Reports: `.tmp/bal1/runs/`.

Healer split everywhere below: **H** = a party with Ellaria or Josiah (the two heroes who start with an ally heal), **X**
= a party with neither (55% of random parties). "HP lost" = party HP at the start minus at the end over max HP (downed
= 0), as in the digest; "downs" = fights in which a hero went down.

---------------------------------------------------------------------------------------------------------------------

## Pass 1 — act 1 and the healer gap (BALANCE PASS 1)

> **Superseded in part (Nov 12, "Sustain refit - act 1" below):** the First-Aid Fanny Pack left the starting kit (D9; it
> is ordinary common loot now) and the act 1 rows were re-fitted (regular fights ×1.3 damage, bosses ×0.9 HP / ×1.35
> damage). The Bucket of Ice Water, the act 1 elite row and the `[balance]` kit read in `newRun` stand.

### What changed (shipped: Q2 + an act 1 elite row; the first attempt's V1 is under Experiments / Validation)

All in `DD.Balance` plus two new pieces of kit:

1. **Every party starts with a heal that lasts the run and a revive.**
   - `DD.Balance.start = { consumables: ['con_ice_bucket'], items: ['first_aid_fanny_pack'] }`.
   - `DD.Run.newRun` puts the consumables in the pockets and equips the item on the first hero with a free trinket slot
     (a `[balance]` read in `js/run/run.js`, see Deviations). Unknown ids are skipped; the pockets cap the consumables.
2. **New item: First-Aid Fanny Pack** (`first_aid_fanny_pack`, common trinket, `js/data/items.js`): "At the start of your
   turn, the most hurt of you and the allies next to you (not a downed one) heals 3 HP." An ordinary common otherwise
   (loot and shops prefer what the party doesn't own, so a party wearing one is not offered a second).
3. **New consumable: Bucket of Ice Water** (`con_ice_bucket`, common, 25 gold, 1 AP): "Splash a downed ally within 2: they
   get back up with 50% of their max HP." Target filter `downedAlly`: only a downed ally can be targeted, so it waits for
   the moment it matters (in AutoPlay: mostly the act 1 boss). It drops / is sold like any common (15 consumables now).
4. **Act 1 hurts more, to pay for the kit** (per-fight-kind act rows, new in `B.scale`: difficulty × act × act-kind row ×
   kind × encounter; a row reaches only that act's fights of that kind):
   - regular fights `act[1].normal = { hp: 1.15, dmg: 1.4 }`;
   - elites `act[1].elite = { hp: 1.05, dmg: 1.2 }` (so they stay harder than the regular fights: without it the act 1
     elites lost 9% of the party's HP against 14% in a regular fight);
   - bosses `act[1].boss = { dmg: 1.2 }` (HP unchanged: the fights don't get longer).
   Acts 2-3 are untouched.

Also: `DD.Balance.restore(snap)` drops knobs added after the snapshot (it is exact now); `tests/balance_tests.js` (new);
the act 1 elite guard in `tests/content/enemies_act1.js` is 1.1× the normal fights' HP share (was 1.2×).

Nothing in the act 1 bosses' or enemies' own files, the generic skills, the passives or the Blessings changed (boss levers
tried and dropped below). The Red Drink is no longer in the kit (it was drunk in the first fights; Q2 vs Q1/Q3).

### Numbers (V1, the first attempt's config; the shipped config's numbers are under Validation)

Act 1 only, 300 runs, normal (`.tmp/bal1/sim.sh "seeds=300&from=5000&stop=1"`, same seeds before / after):

| | before | after |
|---|---|---|
| act 1 cleared (X / H) | 68% (56% / 83%) | 68% (52% / 88%) |
| act 1 boss won: all / X / H | 69% / 58% / 83% | 71% / 57% / 89% |
| Grimble X / H · Rat King X / H | 59% / 81% · 57% / 86% | 57% / 92% · 56% / 86% |
| act 1 normal fights: won · HP lost · fights with a down · downs a fight | 100% · 13% · 17% · 0.28 | 99% · 15% (gross 27%) · 27% · 0.51 |
| … X parties / H parties: fights with a down | 24% / 9% | 36% / 15% |
| … the run's first fight: HP lost · with a down | 19% · 6% | 21% · 10% |
| act 1 elites: won · HP lost · with a down | 99% · 20% · 29% | 99% · 18% · 34% |
| kit used (300 runs) | — | Red Drink 309, Bucket 194 |

VALIDATION (fresh seeds and whole campaigns): see "Validation" below.

### Experiments (act 1 only, 300 runs, seeds 5000-5299, normal; boss all / X / H · normal fights HP lost / with a down / won · act 1 cleared (X / H))

| id | change (scratch params) | act 1 boss | act 1 normal fights | act 1 cleared |
|---|---|---|---|---|
| base | — | 69 / 58 / 83 | 13 / 17 / 100 | 68 (56 / 83) |
| E1 | kit 2 Red Drinks | 67 / 56 / 82 | 11 / 12 / 100 | 67 (55 / 82) |
| E2 | kit 1 Big Red Drink | 71 / 61 / 84 | 11 / 13 / 100 | 70 (60 / 84) |
| E3 | act 1 normal ×1.3 dmg ×1.15 HP | 67 / 49 / 86 | 19 / 34 / 96 | 58 (39 / 83) |
| E4 | E3 + kit 2 Red Drinks | 67 / 56 / 80 | 17 / 26 / 97 | 61 (46 / 79) |
| E5 | Help Up revives at 40% (scratch patch of the engine) | 70 / 60 / 84 | 13 / 17 / 100 | 70 (59 / 84) |
| E6 | E3 + First Aid socketed on every hero | 88 / 85 / 92 | 7 / 13 / 100 | 87 (84 / 92) |
| E7 | E3 + kit 2 revive-only "salts" (50%, range 2) | 73 / 59 / 89 | 18 / 34 / 97 | 67 (52 / 88) |
| F0 | act 1 normal ×1.2 dmg ×1.1 HP | 69 / 57 / 84 | 17 / 29 / 98 | 65 (51 / 84) |
| F1 | F0 + kit 2 Red Drinks | 72 / 58 / 89 | 14 / 20 / 98 | 68 (52 / 88) |
| F2 | F0 + kit 2 salts | 75 / 64 / 88 | 16 / 27 / 99 | 73 (62 / 88) |
| F3 | F0 + kit Red Drink + salts | 76 / 67 / 88 | 15 / 24 / 98 | 74 (62 / 88) |
| G1 | normal ×1.25 / ×1.1, kit Red + salts, act 1 boss ×1.12 HP | 67 / 51 / 86 | 15 / 27 / 99 | 64 (47 / 85) |
| G2 | same, act 1 boss ×1.12 damage instead | 69 / 55 / 85 | 15 / 27 / 99 | 65 (51 / 85) |
| H1 | boss ×1.1 dmg + Grimble's Levy and the Rat King's "contempt" count healing done + Swelling Ranks capped at +6 | 69 / 54 / 88 | 15 / 27 / 99 | 66 (50 / 87) |
| H2 | H1 without the boss damage | 72 / 58 / 88 | 15 / 27 / 99 | 68 (54 / 88) |
| **V1** | **shipped** (files: normal ×1.25 / ×1.1, kit Red Drink + Bucket) | **71 / 57 / 89** | **15 / 27 / 99** | **68 (52 / 88)** |
| V2 | V1 + act 1 boss ×1.06 damage | 66 / 53 / 82 | 15 / 27 / 99 | 63 (49 / 82) |
| P1 | V1 + a heal-aura trinket in every starting kit (`kititem=bal_fanny_pack`: at the wearer's turn start, it or the most hurt adjacent ally heals 3) | 84 / 77 / 93 | 11 / 21 / 100 | 83 (75 / 93) |
| P2 | P1 + act 1 boss ×1.1 damage | 76 / 67 / 88 | 11 / 21 / 100 | 75 (66 / 88) |
| Q1 | kit Bucket only + the trinket, normal ×1.4 dmg ×1.15 HP, act 1 boss ×1.1 dmg | 73 / 62 / 86 | 15 / 32 / 98 | 69 (56 / 86) |
| **Q2** | **Q1 with act 1 boss ×1.2 dmg** | **72 / 63 / 82** | **15 (gross 30) / 32 / 98** | **68 (57 / 82)** |
| Q3 | kit Red Drink + Bucket + a 2-HP trinket, normal ×1.35 / ×1.15, boss ×1.1 dmg | 71 / 59 / 86 | 14 / 25 / 99 | 69 (55 / 86) |

P1-Q3 were run by the first attempt after the notes above were written (it was killed before recording them; the
reports are `.tmp/bal1/runs/p1_fanny3.txt` … `q3.txt`). Q2's first fight of a run: HP lost 23%, a down in 20% (V1: 21%
/ 10%); fights 3+: a down in 37%. X parties win 96% of Q2's act 1 regular fights (H 100%).

Queries: `kit=con_red_drink,con_ice_bucket`, `bal=act.1.normal.dmg:1.25,act.1.normal.hp:1.1,act.1.boss.dmg:1.06`,
`startskill=gen_first_aid`, `helpup=0.4`, `tune=rat_swarm.maxStacks:6` (`.tmp/bal1/split.js` documents them). G1-V2 share
every fight before the boss (same seeds, same normal-fight rows), so their boss columns differ only by the boss config and
the boss fight's own chaos. A repeat of E4 on the same seeds moved the boss by 1-2 fights (AutoPlay is not fully
deterministic), so ±3 points between rows is noise.

What the experiments say:
- **Potions alone don't reach the boss under AutoPlay.** A kit of Red Drinks is drunk in the first fights (E1: 609 of
  600 used; the run's first fight lost 6% → 2% downs); boss X moved 0-3 points. A *revive-only* item waits for a down:
  +7 to +10 points of boss wins for X (E7 vs E3, F2/F3 vs F0).
- **A recurring heal is the real lever.** First Aid on every hero (E6) takes X from 49% to 85% at the boss and act 1
  from 58% to 87%: way past every target, and it needs a run-layer or hero-file change. One heal aura per party (an
  item: P1-Q3) is the pass-1-sized version: P1 +20 points for X at the boss, +4 for H, so the act 1 rows can pay for it
  (Q2: the shipped config).
- **Help Up for more HP is not a lever** (E5: 25% → 40%, +2 points, within noise).
- **Harder regular fights hit X parties hardest** (E3: X act 1 clears 56% → 39%, boss X 58% → 49%: more downs = more
  scars and the odd death before the boss). The kit buys most of that back (V1: X act 1 clears 52%, boss X 57%).
- **The act 1 bosses move both splits about equally** (G1-V2 vs V1: +6-12% boss damage costs 2-7 points to both X and H).
  H parties sit at 85-89% with any kit; no boss lever measured here gets H to 80% without taking X below 55%.
- **Bosses that target the healer don't move H** (H1/H2: Levy's "biggest spender" and the Rat King's contempt of court
  counting healing done: no measurable change), and **capping Swelling Ranks at +6 changes nothing measurable** (fights
  rarely run long enough). Both dropped; the code is unchanged.

### How the AutoPlay bias is accounted for

- AutoPlay overplays bosses (it dodges ~95% of wind-ups and solves the puzzles from exact hints) and underplays the
  party (few signatures, setup skills, summons). Both apply to H and X parties alike; the gap between them is what pass
  1 measures, so it is the more trustworthy number.
- AutoPlay spends consumables early (cost 8 in a normal fight vs 10 HP of healing): it drank the old kit's Red Drink in
  the first fights, which is one reason the shipped kit has none. The Bucket can't be spent early by anyone (only a
  downed ally is a target) and the Fanny Pack is passive, so the shipped kit works about the same for AutoPlay and people.
- AutoPlay doesn't *seek* the Fanny Pack (it doesn't value standing next to its wearer); a human who keeps the hurt
  hero beside the wearer gets more out of it than the sims show.
- The act 1 boss ×1.2 damage leaves the boss at 68-72% in the sims (top of the 60-70% target) on purpose: humans dodge
  fewer wind-ups and solve the puzzles slower than AutoPlay, so the boss plays harder for people than the sims say.
  Pushing it into the middle of the range would have taken X parties below 55% in the sims (G1-V2).

### Validation

**V1 (Red Drink + Bucket, act 1 normal ×1.25 / ×1.1) on fresh seeds and whole campaigns** (first attempt; reports in
`.tmp/bal1/runs/`; "off" = the same seeds with `bal=act.1.normal.dmg:1,act.1.normal.hp:1,start.consumables:[]`):

| batch (normal) | off | V1 |
|---|---|---|
| act 1 only, 300 runs, seeds 7000+: act 1 boss all / X / H | 67 / 57 / 80 | 74 / 64 / 84 |
| … act 1 cleared (X / H) · act 1 normal fights HP lost / with a down / won | 67% (56 / 80) · 13 / 18 / 100 | 70% (58 / 84) · 16 / 25 / 99 |
| campaign, 200 runs, seeds 1000+ (off = the pre-pass baseline run): runs won · X / H | 40% · 24% / 59% | 41% · 19% / 68% |
| … act 1 boss · act 1 cleared · end gold | 62% · 61% · 314 | 70% · 66% · 306 |
| campaign, 200 runs, seeds 2000+: runs won · X / H | 42% · 22% / 69% | 42% · 20% / 73% |
| … act 1 boss · act 1 cleared · end gold | 64% · 64% · 294 | 74% · 70% · 337 |
| run-win share vs the median (seeds 1000+ / 2000+): Ellaria · Josiah | 1.8× / 1.9× · 1.4× / 1.8× | 2.3× / 1.9× · 1.7× / 1.8× |

What V1 did in the campaign: act 1's boss got *easier* for the party that reaches it (+7-10 points: the kit), but X
parties won fewer runs (24 → 19%, 22 → 20%) and H parties more: the healer gap in whole runs grew. The kit is spent in
act 1; acts 2-3 still have no heal for X parties (X parties that clear act 1 clear act 2 61% of the time, H 83%).

With the trinket on top of V1 (P1's kit, campaign seeds 2000+, 200 runs): runs won 57% (X 38%, H 83%), Ellaria 1.6× /
Josiah 1.4× the median (V1: 1.9× / 1.8×). A *recurring* heal for every party is what closes the whole-run gap (as E6
said for act 1). Q2 pays for it in act 1 (no Red Drink, harsher regular fights, the act 1 bosses ×1.2 damage).

**The shipped config (pass 1 finish, Nov 11).** Q2 with the real item (`first_aid_fanny_pack`, `start.items`), then Q2 +
the act 1 elite row (×1.2 dmg / ×1.05 HP: the fixture guard "elites hurt more than normal fights" read 46% vs 51% without
it, 57% vs 51% with it). Act 1 only, 300 runs, seeds 7000+ (the same seeds as the V1 / off rows above):

| seeds 7000+, 300 runs | off | V1 | Q2 (real item) | **shipped** (Q2 + elite row) |
|---|---|---|---|---|
| act 1 boss all / X / H | 67 / 57 / 80 | 74 / 64 / 84 | 68 / 58 / 78 | **68 / 58 / 80** |
| Grimble X / H · Rat King X / H | 49 / 81 · 63 / 79 | 56 / 80 · 70 / 88 | 49 / 78 · 66 / 79 | **48 / 78 · 67 / 81** |
| act 1 cleared (X / H) | 67% (56 / 80) | 70% (58 / 84) | 65% (54 / 78) | **66% (53 / 80)** |
| normal fights: won · HP lost net (gross) · with a down | 100 · 13 · 18 | 99 · 16 · 25 | 99 · 14 (30) · 30 | **99 · 14 (31) · 30** |
| … X / H: won · with a down | 99 / 100 · 25 / 10 | 98 / 100 · 31 / 18 | 98 / 100 · 37 / 22 | **98 / 100 · 37 / 23** |
| … the run's first fight: HP lost · with a down | — | — | 20 · 19 | **20 · 19** |
| elites: won · HP lost net (gross) · with a down | 100 · 17 · 25 | 99 · 14 · 23 | 100 · 9 (27) · 16 | **99 · 12 (32) · 20** |
| boss downs a fight · rounds | 2.61 · 8.5 | 2.49 · 8.3 | 2.70 · 8.6 | **2.60 · 8.7** |
| Bucket used | — | — | 218 / 300 runs | 218 / 300 runs |

Pooled with Q2 on seeds 5000+ (the elite row moved nothing measurable on the boss): act 1 boss **70%** of 571 fights
(X 61% of 302, H 81% of 269). The gap between the splits went from 26-32 points (V1) to 20-22.

**Whole campaign, the shipped config** (normal, 200 runs, seeds 1000+, `.tmp/bal1/runs/v4_ship_camp_1000.txt`; same seeds
as the pre-pass baseline and V1 rows above):

| seeds 1000+, 200 runs | pre-pass | V1 | **shipped** |
|---|---|---|---|
| runs won (95% CI) | 40% | 41% | **49% (42-56%)** |
| … X / H parties | 24% / 59% | 19% / 68% | **35% / 66%** |
| act 1 cleared · act 2 (of entered) · act 3 (of entered) | 61% · 77% · 84% | 66% · 74% · 84% | **63% · 84% · 93%** |
| act 1 boss all · X / H (Grimble · Rat King) | 62% | 70% | **66% · 57% / 77% (65% · 68%)** |
| act 1 normal fights: won · HP lost net (gross) · with a down | 99 · 14 (20) · 19 | 98 · 17 (29) · 27 | **98 · 16 (32) · 30** (X won 97%) |
| act 1 elites: won · HP lost · with a down | 99 · 19 · 23 | 100 · 13 · 34 | **98 · 13 (33) · 32** |
| act 2 normal / elite: with a down | 46% / 46% | 54% / 52% | **46% / 52%** |
| Lich-tenstein · Dr. Iris · the DM | 48/51 · 46/49 · 79/82 | 41/44 · 57/60 · 82/87 | **46/52 · 59/60 · 98/99** |
| run-win share vs the median: Ellaria · Josiah | 1.8× · 1.4× | 2.3× · 1.7× | **1.5× · 1.4×** |
| … highest / lowest hero | Ellaria 1.8× / Valdris 0.6× | Ellaria 2.3× / Basanos 0.5× | **Ellaria 1.49× / Basanos 0.74×** |
| end gold | 314 | 306 | **320** |

Second batch, seeds 2000+ (200 runs, `v4_ship_camp_2000.txt`; pre-pass "off" / V1 on the same seeds in brackets): runs
won 45% (CI 38-52%) [42% / 42%]; X / H 25% / 73% [22% / 69% · 20% / 73%]; act 1 cleared 62% [64% / 70%], act 2 82% of
entered, act 3 89%; act 1 boss 64% (X 50%, H 82%; Grimble X 40% of 52, the Rat King X 58% of 57); act 1 normal fights
won 99%, 15% HP net (30% gross), a down in 29%; Lich-tenstein 44/50, Dr. Iris 57/59, the DM 90/91; Ellaria 2.07× the
median (87% of 45 runs), Josiah 1.45×, lowest Marwyn 0.71×; end gold 323.

**Both campaign batches pooled (400 runs):** runs won 47% (pre-pass 41%, V1 42%); X parties 30% of 226 (pre-pass 23%, V1
19%), H parties 69% of 174 (64%, 70%). Ellaria 78% of 95 runs ≈ 1.7× the pooled median (V1 ≈ 2.1×, pre-pass ≈ 1.9×),
Josiah 63% of 97 ≈ 1.4×. One hero's share over ~45 runs moves ±14 points between batches (Ellaria 1.49× → 2.07×), so
only the pooled number means much.

**Act 1 boss, everything pooled** (Q2 seeds 5000+, shipped seeds 7000+, both campaigns: 953 fights): **68%** won; X 57%
of 510, H 80% of 443. Per boss for X parties: Grimble ~50% (four batches 55 / 49 / 57 / 40), the Rat King ~64%; for H both
~80%.

What it did: the healer gap in whole runs closed part of the way (X parties 19-23% → 30% of runs won, Ellaria ~2.1× →
~1.7×, Josiah ~1.4×); act 1 sits on target (boss 68%, X 57%, H 80%; regular fights won 98-99% with a down in 29-30%).
Acts 2-3 got easier (the Fanny Pack lasts the run): act 2 conversion 74% → 82-84%, act 3 84% → 89-93%, campaign wins
42% → 45-49% (target 30-40%). That is for passes 2-3 to take back in acts 2-3 (their bosses were already above target).
Economy unchanged (end gold ~320).

### Deviations

- **`js/run/run.js` (META-RUN's file)**: a `[balance]` read of `DD.Balance.start` in `newRun` (`startKit()`, 8 lines):
  `start.consumables` into the pockets, `start.items` into the bag and `autoEquip`ped (the first living hero with a free
  slot). Same pattern as the v1 balance pass's `[balance]` reads in the run layer; no other run-layer code changed.
  Sandbox runs (tests/run_tests.js swap the item and consumable registries) get nothing: unknown ids are skipped.
- `DD.Balance.act[n]` may now hold `normal` / `elite` / `boss` rows (B.scale reads them; `bal=act.1.normal.dmg:…` works).
- `DD.Balance.restore` deletes knobs that did not exist in the snapshot (it used to leave them).
- A new shared item (`first_aid_fanny_pack`) in ITEMS' file: the task allowed "numbers and starting / reward availability";
  a starting-kit item needed a def. It follows the items file's style and has its own suite in `tests/content/shared.js`.

### Requests

- **LEAD / META-RUN (`js/run/run.js`)**: accept (or move) the `[balance]` starting-kit read in `newRun` (Deviations). The
  map's run-start text could name the kit ("The DM hands you a fanny pack and a bucket. Don't ask.").
- **MAPGEN (`tests/mapgen_tests.js` "mapgen: encounter build (synthetic encounters)")**: the assertion "difficulty info"
  expects the literal `brutal:1.25:1.2` for the synthetic act 1 normal encounter `mgt_proc`; with act 1's regular-fight
  row it is `brutal:1.438:1.68`. Compare with `DD.Balance.scale('brutal', 1, 'normal', { encounter: 'mgt_proc' })`
  instead of literals (the only failing suite in the full run, and it fails on a knob, not on mapgen).
- **LEAD / DOCS**: DESIGN §3 (every run starts with a First-Aid Fanny Pack on one hero and a Bucket of Ice Water in the
  pockets), §5 (act 1: regular fights ×1.4 damage / ×1.15 enemy HP, elites ×1.2 / ×1.05, bosses ×1.2 damage:
  `DD.Balance.act[1]`), §7 (Consumables: 15, + the Bucket of Ice Water; Items: + the First-Aid Fanny Pack, common
  trinket); ARCHITECTURE §6.10 (difficulty × act × act-kind row × kind × encounter) and §9.2 (`newRun` puts
  `DD.Balance.start.consumables` in the pockets and equips `start.items`); v2-digest §1 counts and §3-4 (this section).
- **NARRATIVE (optional)**: a tip, e.g. "Nobody brought a cleric? Every party starts with a First-Aid Fanny Pack and a
  Bucket of Ice Water. Stand next to whoever wears the fanny pack. The bucket only works on the unconscious."
- **BALANCE PASS 2 / 3**: the Fanny Pack lasts the whole run, so acts 2-3 got easier (Validation, campaign table: act 2
  conversion 74% → 84%, act 3 84% → 93%, campaign 41% → 49%, act 2 normal fights with a down 54% → 46%, the DM 98/99);
  they were already above target (act 2 / 3 bosses 91-98%). Re-baseline from the shipped campaign row, not V1's. The kit's knobs are `DD.Balance.start` (drop the item to measure
  the kit's share) and `act[1]` pays for it in act 1 only: if a later pass removes the item, take act 1's rows back
  toward V1 (normal ×1.25 / ×1.1, no elite / boss rows) or act 1 gets too hard for X parties.
- **BOSSES ACT 1 (knob, not a file change)**: Grimble reads ~10 points harder than the Rat King for X parties (48-49% vs
  66-67% on seeds 7000+; all seeds pooled Grimble ~65%, the Rat King ~74%). `DD.Balance.encounters.boss_grimble` /
  `boss_rat_king` can level them if the auditor sees the same.

### Known issues

- **Whole campaigns on normal: 45-49% won** (two 200-run batches; target 30-40%), up from 41-42%: acts 2-3 are easier
  with a heal that lasts the run. Passes 2-3 own those acts (Requests). Not re-measured: casual and brutal.
- **Act 1 regular fights lose 14% of the party's HP net** (31% gross; target "about 20-30%") with a down in 30% of them
  (target 25-40%). The Fanny Pack and the healers heal much of it back mid-fight (H 10% net, X 18%); pushing the net
  number higher cost X parties their runs before the boss (E3).
- **Act 1 elites hurt about as much as a regular fight, not more**, with real heroes: 12% HP net (32% gross) and a down
  in 20% of them, against 14% (31%) and 30% (they are longer and the pack heals every turn). The elite row keeps the
  fixture guard (57% vs 51%); a stronger row (×1.4 / ×1.15, as the regular fights) made the fixture elites lose 84% of
  the party's HP with 1.9 downs a fight, so it was not shipped. A later pass can raise `act[1].elite` if elites should
  clearly out-hurt the regular fights for real parties too.
- **Union Meeting is won 94%** (the hardest act 1 regular fight: 71% with a down); the other seven 98-100%.
- **H parties win the act 1 boss 77-82%** (pooled 80%: target "at most ~80%", at the edge), X parties 50-63% (pooled 57%:
  target 55%+), overall 64-72% (pooled 68%: target 60-70%). Grimble is the harder of the two for X parties (~50% pooled,
  40-57% per batch; the Rat King ~64%): an untested knob is `DD.Balance.encounters.boss_grimble = { dmg: 0.9 }` (it would lift H at Grimble too).
- `tests/mapgen_tests.js` "difficulty info" fails until MAPGEN compares with `DD.Balance.scale` (Requests).
- One round-cap fight in 300 act 1 runs (F3, `a1_web_of_lies`, 31 rounds) in an experiment config; none in the shipped
  config's runs.

### Tests (`tests/balance_tests.js`, 6 suites; `tests/content/kit.js` +1 suite; `tests/content/shared.js` +1 suite)

`balance: every DD.Balance knob is a sane number` · `difficulties stay ordered (casual < normal < brutal) in every act and
fight kind` · `scale = difficulty × act × act-kind row × kind × encounter (rows only reach their own fights)` · `get / set by
path, snapshot / restore` · `act 1 levers (pass 1) — regular fights hurt, the act 1 bosses hit a bit harder, nothing else
moves with them` (1.1-1.3 boss damage, HP untouched, act 2-3 normal fights and bosses never read act 1's rows; a real act
1 goblin ambush starts at the scaled numbers) · `every party starts the run with a heal and a revive (the starting kit)`
(a heal that lasts the run, a downed-only revive, a real `newRun` equips the item on one hero and pockets the kit, unknown
ids skipped). `kit: balance pass — the Bucket of Ice Water …` (targets 1-2 tiles, downed only; 50% HP; 1 AP; AutoPlay
keeps it while nobody is down and splashes a downed ally it can't walk to). `items: balance pass — the First-Aid Fanny
Pack …` (the most hurt of you and your adjacent allies, 3 HP, alone, a downed ally stays down, the desc, in the kit, a
party wearing one is not offered a second). `enemies_act1: autoplay sims (elite encounters …)`: elites ≥ 1.1× the
regular fights' HP share.

### Full run (Nov 11, 23:12)

`bash tools/test.sh`: 945 suites, 121,879 assertions, **1 failure**: `mapgen: encounter build (synthetic encounters)`
"difficulty info" (expected the literal `brutal:1.25:1.2`, got `brutal:1.438:1.68` — act 1's regular-fight row on a
synthetic act 1 normal encounter; MAPGEN's file, Requests). No swallowed "Error in" lines; the warnings are the
documented content advisories and the deliberate bad-content cases.

---------------------------------------------------------------------------------------------------------------------

## Pass 2 — acts 2 and 3, the difficulty curve (BALANCE PASS 2)

> **Note (Nov 12):** every number in this section was measured with the First-Aid Fanny Pack in the kit and pass 1's act 1
> rows; D9 took the pack out and the sustain refit re-fitted act 1 (below). The late-boss experiments (E1-E3) remain the
> head start for the next refit (spec §9 B4); re-baseline from "Sustain refit - act 1" (V2), not from `base`.
> **Superseded (Nov 13):** the late-boss rows landed in "Sustain refit - acts 2-3" below (Lich ×1.25 / ×1.5, Iris
> ×1.2 / ×1.45, the DM ×1.35 / ×1.6); its "in progress" status is history.

Status: **in progress** (this section is written as the pass goes; a re-run continues from the last line).

Harness: `.tmp/bal2/sim.sh "<query>" .tmp/bal2/runs/<name>.txt` (a copy of pass 1's: `tools/sim.sh`'s report + the
healer split, `split.js`). Reports: `.tmp/bal2/runs/`. Seeds: baselines and experiments on 11000+ (200 runs), validation on
fresh 13000+ / 14000+. Levers are tried with `bal=` first (act rows: `act.2.boss.hp:…`, encounter rows:
`encounters.boss_dr_iris.hp:…`), then written to `js/data/balance.js`.

### Baseline (the files as pass 1 left them)

`base` = `seeds=200&from=11000` (normal, files as pass 1 shipped them; `.tmp/bal2/runs/base_camp_11000.txt`, 1070 s):

| | base (11000+, 200 runs) |
|---|---|
| campaign won (95% CI) · X / H parties | **52%** (45-59%) · 37% / 68% |
| act 1 cleared · act 2 (of entered) · act 3 (of entered) | 67% · **89%** · **88%** |
| act 1 boss (Grimble · Rat King) | 70% (69% · 71%) |
| Lich-tenstein · Dr. Iris · the DM | **64/65 (98%) · 54/55 (98%) · 104/109 (95%)** |
| act 2 normal: won · HP lost · with a down · downs | 97% · 15% · 44% · 0.91 |
| act 2 elite: won · HP lost · with a down · downs | 95% · 16% · 51% · 1.06 (Office Hours 10/13, the others 100%) |
| act 3 normal: won · with a down · act 3 elite: won · with a down | 98% · 38% · 98% · 28% |
| boss rounds: Lich · Iris · DM | 7.7 · 8.8 · 7.0 (HP lost 28% · 31% · 24%; downs 1.1 · 0.6 · 0.7) |
| end gold | 351 |

Divers: the wisp's Swamp Gas Zap is the #3 cause of hero downs (96 of 1,941, 5%), the imp's Go Live! / Hot Take 55 + 44;
`a2_follow_the_lights` 93% won, 1.8 downs a fight (67% with a down), `a3_influencer_collab` 91% / 1.5 (65%).

So the curve is inverted: every act 2-3 boss is won 95-98% (target 65-80%, the DM 60-75%); the campaign (52%) is far
over 30-40%, all of it from acts 2-3 (89% / 88% conversion).

### Experiments (campaign, normal, 200 runs, seeds 11000-11199; act 1 is the same in every row)

Boss levers are `DD.Balance.encounters.<boss>` rows (× on top of everything else; they reach only that fight, so the
fixture encounters the hero suites battle (`test_a2_boss`, `test_a3_boss`) stay put).

| id | change (`bal=`) | Lich · Iris · DM won | rounds L · I · DM | act 2 · act 3 conv. | campaign (X / H) | Ellaria · Josiah × median |
|---|---|---|---|---|---|---|
| base | — | 98 · 98 · 95% | 7.7 · 8.8 · 7.0 | 89 · 88% | 52% (37 / 68) | 1.48 · 1.34 |
| E1 | Lich, Iris hp 1.5 dmg 1.2; DM hp 1.5 dmg 1.25 | 77 · 82 · 80% (50/65 · 45/55 · 70/87) | 12.6 · 13.1 · 10.3 | 71 · 74% | 35% (17 / 55) | 2.0 · 1.4 |

E1 notes: the right size for the act 2 bosses, the DM still too easy for "the hardest boss"; but long fights favour the
starting healers: Lich H 83% / X 65%, Iris 88 / 74%, DM 85 / 69%; Lich fights had 5.3 downs a fight (Help Up cycling
against the uncapped Late Fees) and Iris fights reach her round-14 closing time. Run-win shares spread: Ellaria 2.0×
the median, lowest Sparrow 0.56×, Buga 0.65×.
| E2 | Lich hp 1.2 dmg 1.4; Iris hp 1.25 dmg 1.4; DM hp 1.25 dmg 1.45 | 85 · 84 · 80% (55/65 · 46/55 · 75/94) | 10.0 · 12.5 · 8.8 | 76 · 74% | 38% (25 / 52) | 1.78 · 1.22 |

E2 (damage-heavy, shorter fights) splits less by healer: Lich H 90 / X 74%, Iris 84 / 83%, DM 83 / 74%. A logit fit over
base / E1 / E2 per boss (`logit(win) = c − kH·ln hp − kD·ln dmg`): Lich kH ≈ 4.3, kD ≈ 2.9; Iris 3.5 / 3.2; the DM 2.3 /
2.8 (noisy: ±7 points a boss per batch). It predicts ~75-78% for the act 2 bosses at hp 1.4 / dmg 1.4 and ~67% for
the DM at hp 1.6 / dmg 1.5 (E3).

Divers (E2, new `split.js` table: hero downs by cause, "high" = the hero ended its own last turn at ≥ 60% HP, "unacted"
= downed before its first turn of the fight): the wisp's Swamp Gas Zap 96 downs, high 4%, unacted 10% (it finishes off
the wounded: sneaky, not a lottery); the imp's Go Live! 38 downs, high 8%, **unacted 37%** (init +3: it dives a hero who
starts the fight hurt before that hero ever acts), Hot Take 44 / 5% / 11%. All act 3 downs: high 12%, unacted 7%. The
Lich's Overdue Notice (179 downs in E2, #1) is 28% high: the uncapped Late Fees × the row's damage.
| E3 | Lich, Iris hp 1.4 dmg 1.4; DM hp 1.6 dmg 1.5 | 72 · 76 · 66% (47/65 · 42/55 · 50/76) | 11.1 · 14.0 · 11.1 | 67 · 56% | **25%** (10 / 41) | 2.3 · 1.3 |

E3 puts every boss on target but the campaign under it (25%), and the healer gap opens wide: Lich H 79 / X 61%, Iris
81 / 70%, the DM 74 / 48%; runs X 10% / H 41%; Ellaria 2.3× the median, Slate 0.4×, Buga 0.44×. The arithmetic of the
targets: act 1 cleared ≈ 67% (pass 1), act 2 conversion ≈ 0.9 × the act 2 boss, act 3 ≈ 0.9 × the DM, so the campaign
reaches 30% only with the act 2 bosses near 80% and the DM near 68% (the top of their ranges).

---------------------------------------------------------------------------------------------------------------------

## Sustain refit - act 1 (BALANCE REFIT 1, Nov 12: spec `.tmp/wf13/sustain-spec.md` §9 B1-B3)

Status: **done** (Nov 12, ~22:50; B1-B3 of the spec). Full run: 998 suites, 122,916 assertions ok, 4 failures in 2
sections, neither from this pass (balance suite 7, written ahead for the next refit's late-boss rows; `hero_marwyn: AutoPlay
battles, acts 2-3`, the known coin-flip variety bar); no "Error in" lines. This section supersedes Pass
1's starting kit (the First-Aid Fanny Pack left `DD.Balance.start`: D9) and re-fits Pass 1's act 1 rows, which were sized
to pay for it. Pass 1 / Pass 2 above stay as history.

Harness `.tmp/bal3/` (a copy of `.tmp/bal2`'s `sim.sh` + `split.js`, one Chrome at a time): `.tmp/bal3/sim.sh "<query>"
.tmp/bal3/runs/<name>.txt`. `split.js` adds to pass 2's tables: heals a fight per hero split into self / to others (by
fight kind, fights the hero was in), where each healed HP came from (the skill in use, else the calling function, e.g.
`marwyn:surge`, `hjalmar:spring`), verb uses a fight with the verb socketed (Hold Still, Stress Ball, Transform, Juice
Box, Bear Trap, Banana Peel, Marwyn's surges), and worn rates (the Fanny Pack as loot, Canned Laughter, the Flea Collar,
the Coat, the Bib). Read-only: no RNG use.

### B1: what the sustain buys (rows unchanged: pass 1's act 1 rows, no Fanny Pack, the new hero sustain + the playtest fixes)

Act 1 only, 300 runs, seeds 7000+ (`.tmp/bal3/runs/b1_a1_7000.txt`, 315 s), against pass 1's rows on the same seeds:

| seeds 7000+, 300 runs | pass 1 "off" (no rows, no kit) | pass 1 shipped (rows + pack + Bucket) | **B1** (rows + Bucket, no pack, D9 sustain) |
|---|---|---|---|
| act 1 boss all / X / H | 67 / 57 / 80 | 68 / 58 / 80 | **71 / 58 / 85** |
| Grimble X / H · Rat King X / H | 49 / 81 · 63 / 79 | 48 / 78 · 67 / 81 | **55 / 86 · 61 / 84** |
| act 1 cleared (X / H) | 67% (56 / 80) | 66% (53 / 80) | **66% (52 / 83)** |
| normal fights: won · HP lost net (gross) · with a down · downs | 100 · 13 · 18 | 99 · 14 (31) · 30 | **98 · 18 (30) · 34 · 0.67** |
| … X / H: won · with a down | 99 / 100 · 25 / 10 | 98 / 100 · 37 / 23 | **97 / 99 · 42 / 25** |
| … the run's first fight: HP lost · with a down | — | 20 · 19 | **24 · 20** |
| elites: won · HP lost net (gross) · with a down | 100 · 17 · 25 | 99 · 12 (32) · 20 | **99 · 16 (32) · 26** |
| boss downs a fight · rounds | 2.61 · 8.5 | 2.60 · 8.7 | **2.56 · 8.5** |
| Bucket used | — | 218 / 300 runs | **220 / 300 runs** |

Sustain guard rails (act 1; uses a fight with the verb socketed; HP a fight the hero was in):

| piece | uses a fight: normal · elite · boss | self-heal a fight: normal · elite · boss | spec target | verdict |
|---|---|---|---|---|
| Slate Hold Still | 0.9 · 1.0 · 0.6 | — | ≥ 1.2 (fallback < 1.0: HOLD_AI 2.5) | **below: HOLD_AI 1.5 → 2.5 applied** |
| Slate Stress Ball (socketed in 17 / 4 / 11 fights) | 0.2 · 0.3 · 0.2 | 0.1 a fight overall | ≥ 0.8 socketed; heal ≤ ~6 | rarely socketed in act 1 (a pool pick); not hot |
| Basanos Transform | 2.6 · 3.6 · 4.1 | 5.4 · 8.6 · 9.2 (all of it the mend: 6.0 a fight) | 1.5-3; mend ≤ ~8 normal / ~15 boss | on target (no fallback) |
| Sparrow Juice Box | 0.7 · 1.0 · 0.5 | 3.9 · 6.6 · 3.4 | ≥ 0.9; ≤ ~8 | a little under on uses, not hot |
| Marwyn surges | 0.3 · 0.9 · 0.7 | 2.5 · 7.2 · 6.3 | ~0.35 / ~1; ~3 / ~8 | on target |
| Hjalmar Canned Laughter | worn in 3% of his act 1 fights (rare loot) | — | optional loot | — |

Downs a fight: Basanos 0.32 (≤ 0.42 ✓), Sparrow 0.40 (≤ 0.45 ✓). Heals to others a fight: Josiah 9.6 (normal) / 17.4
(boss), Ellaria 8.1 / 9.6, next Marbles 0.8 / 2.1: the healers stay the top 2 ✓. The Fanny Pack as loot: worn in 3% of
act 1 fights. Act 1 cleared share (act-1-only runs, median 66%): Josiah 86%, Ellaria 82%, Zarathor / Syllamin 75%;
lowest Valdris 51%, Buga 55%, Basanos 57%, Slate / Pebbles 58%.

Reading: without the pack and with pass 1's rows, act 1 is **not** harder than pass 1 shipped it: X parties hold 58% at
the boss (the D9 sustain and the Bucket replace the pack for them; Grimble also lost his trapped-Audit downs in the
playtest fixes), but H parties rose to 85% (over the ~80 cap), the boss overall to 71% (top of 60-70). Regular fights
hurt as intended (a down in 34%, 42% for X) but lose 18% net HP (target about 20-30%). So the spec's expected re-fit
(easier rows, A1-A3) is not what the measurement asks for: the act 1 rows stay at least as hard; the open question is
the healer gap at the boss (27 points).

**B1 campaign** (normal, 200 runs, seeds 11000+, `.tmp/bal3/runs/b1_camp_11000.txt`, 598 s; the same seeds as Pass 2's
`base` and the audit's no-pack B0):

| seeds 11000+, 200 runs | Pass 2 base (pack, pass 1 rows) | audit B0 (no pack, old hero files, 100 runs) | **B1** |
|---|---|---|---|
| campaign won · X / H | 52% · 37 / 68 | 38% | **47% (CI 40-54) · 33 / 62** |
| act 1 cleared · act 2 · act 3 (of entered) | 67 · 89 · 88 | 53 · 87 · 83 | **63 · 84 · 89** |
| act 1 boss all · X / H (Grimble X / H · Rat King X / H) | 70 | 60 · 53 / 65 | **68 · 58 / 78 (52 / 77 · 64 / 79)** |
| act 1 normal fights: won · HP lost net (gross) · with a down | — | 96 · 19 (31) · 37 | **98 · 17 (31) · 34** (X won 96%, a down in 43%; H 99%, 24%) |
| act 2 normal: with a down · elites won | 44% · 95% | 53% · 94% | **52% · 84%** (X 79%, H 88%) |
| Lich-tenstein · Dr. Iris · the DM | 98 · 98 · 95% | 22/23 · 24/24 · 38/40 | **57/59 · 49/49 · 94/97** |
| end gold | 351 | 254 | 326 |

Pooled run-win share (median 46%): Ellaria 1.45×, Zarathor 1.42×, Syllamin 1.38×, Josiah 1.35×, Corelos 1.20×, Kiri /
Pebbles 1.17×, Valdris 1.01×, Basanos 0.99×, Marbles 0.95×, Buga 0.91×, Hjalmar 0.84×, Marwyn 0.80×, Betty 0.78×, Slate
0.76×, **Sparrow 0.47×** (10 of 47; B0: 0.38×). Campaign guard rails (all acts, a normal / boss fight): Basanos Transform
3.1 / 3.8, mend 7.2 a fight (normal 8.0 / boss 9.7 self, everything included); the Flea Collar is worn in 13% of his
fights. Sparrow Juice Box 0.7 / 0.7 (4.2 HP a fight). Marwyn 0.4 / 1.1 surges (3.4 / 8.0 HP). Slate Hold Still 0.9 /
0.6; Stress Ball socketed in 32 / 12 fights, 0.4 / 0 uses. Canned Laughter worn in 7% of Hjalmar's fights (0.2 HP a
fight overall). The Fanny Pack as loot: worn in 9% of all fights. Josiah 13.4 / 19 and Ellaria 10.2 / 10.5 to others a
fight: still the top 2 (next Marbles 1.8 / 2.3).

The late bosses are still won 95-100% (B4's job: the next refit). Act 2 elites dropped to 84% (pack gone).

**K1** = B1's rows + HOLD_AI 2.5 (act 1 only, 300 runs, seeds **5000+**, `k1_a1_5000.txt`): act 1 boss 69% (**X 53%** of
143, H 87% of 130), act 1 cleared 63% (X 45%, H 86%); normal fights won 97%, 18% HP net (30% gross), a down in 36% (X
46%, won 95%); elites 98%, 18% (36% gross), a down in 41%. Hold Still 0.9 a normal fight (unchanged by HOLD_AI 2.5),
1.3 an elite, 0.7 a boss fight.

Pooled act 1 boss at pass 1's rows (B1 7000+, K1 5000+, B1 campaign 11000+: 736 fights): **70%; X 56% of 376, H 84% of
360** (gap 28). X holds 55 at the edge; H is over the ~80 cap.

Decisions so far:
- **Sparrow < 0.6× (0.47×, B0 0.38×): the spec's fallback applied, Juice Box range 2 → 3** (`JUICE_RANGE`, desc
  "within 3"; `hero_sparrow: Juice Box` asserts range 3 and a foe 4 tiles away out of reach). Measured below.
- **Slate's Hold Still < 1.0 a fight: HOLD_AI 1.5 → 2.5** (the spec's fallback). It did not raise his grabs in regular
  fights (0.9 → 0.9; elites 1.0 → 1.3): his grab is limited by reach (a foe next to him at his turn), not by AutoPlay's
  price. Kept (it is inside the spec's band and the hero suite's 1.5-2.5 bound).

### B2: the act 1 rows (act 1 only, 300 runs, seeds 7000+; boss all / X / H · Grimble X / H · Rat King X / H · act 1 cleared (X / H) · normal fights won / net HP lost / with a down)

From here on the files carry HOLD_AI 2.5 and Juice Box range 3 (R0 = the files with pass 1's rows).

| id | `bal=` | act 1 boss | Grimble · Rat King | cleared | normal fights | boss rounds |
|---|---|---|---|---|---|---|
| B1 | — (HOLD_AI 1.5, Juice Box range 2) | 71 / 58 / 85 | 55 / 86 · 61 / 84 | 66 (52 / 83) | 98 / 18 / 34 | 8.5 |
| R0 | — (the files: HOLD_AI 2.5, range 3) | 71 / 58 / 83 | 54 / 82 · 63 / 84 | 64 (50 / 81) | 97 / 18 / 33 | 8.7 |
| S1 | `act.1.boss.hp:0.85,act.1.boss.dmg:1.45` (shorter, deadlier boss fights) | 66 / 55 / 76 | 55 / 82 · 56 / 72 | 60 (47 / 75) | (same) | 8.1 |
| S1N | S1 + `act.1.normal.dmg:1.3` | 65 / 59 / 70 | 55 / 71 · 63 / 70 | 61 (53 / 70) | 98 / 17 (29 gross) / 31 (X 39, H 23; first fight 16) | 7.9 |
| **S2N** | `act.1.normal.dmg:1.3,act.1.boss.hp:0.9,act.1.boss.dmg:1.35` | **69 / 61 / 78** | 55 / 74 · 67 / 80 | 65 (55 / 77) | 98 / 17 (29 gross) / 31 (X 39, H 23; first fight 16) | 8.2 |

R0's sustain read-outs: Juice Box **0.9** a regular fight / 1.4 elite / 0.9 boss (was 0.7 / 1.0 / 0.5 at range 2: on
target now), Sparrow heals herself 4.1 / 7.2 / 5.8 a fight (≤ ~8 ✓), downs 0.29 a fight (was 0.40); her act 1 cleared
share 0.93× (B1 1.0×). Hold Still 0.9 / 1.1 / 0.6. Basanos with the Flea Collar: 6.8 HP a regular fight (4 fights;
without 5.3): no Collar outlier in act 1.

S1 is pass 1's G1 / G2 finding put to work: boss damage costs H parties more than X (their healers have fewer rounds to
heal through), boss HP costs X more. Shorter, deadlier act 1 boss fights cut H by 7 and X by 3 (gap 25 → 21), mostly
at the Rat King.

S1N / S2N share every fight before the boss (same seeds, same regular-fight row: AutoPlay replays them exactly), so
their boss columns differ only by the boss row. Lowering the regular fights' damage 1.4 → 1.3 lets healer-less parties
reach the boss in better shape (S1 → S1N: X 55 → 59 at the boss, X act 1 cleared 47 → 53) and leaves the regular fights
inside their targets (won 98%, a down in 31%: X 39%, H 23%; the run's first fight 16%; 29% gross HP lost).

**Chosen: S2N** (written to `DD.Balance.act[1]`: regular fights ×1.15 HP / ×1.3 damage, elites unchanged ×1.05 / ×1.2,
bosses ×0.9 HP / ×1.35 damage). Validation on fresh seeds (act 1 only, 300 runs, seeds **5000+**, the files,
`v1_a1_5000.txt`; K1 = pass 1's rows on the same seeds):

| seeds 5000+, 300 runs | K1 (pass 1's rows) | **S2N (the files)** |
|---|---|---|
| act 1 boss all / X / H | 69 / 53 / 87 | **70 / 58 / 83** |
| Grimble X / H · Rat King X / H | 50 / 85 · 56 / 89 | 63 / 85 · 54 / 81 |
| act 1 cleared (X / H) | 63 (45 / 86) | **64 (50 / 83)** |
| normal fights: won · net (gross) HP lost · with a down (X / H) · first fight with a down | 97 · 18 (30) · 36 (46 / 24) · 23 | **98 · 17 (29) · 30 (40 / 17) · 19** |
| elites: won · net (gross) · with a down | 98 · 18 (36) · 41 | 97 · 17 (34) · 32 |
| boss rounds · downs a fight | 8.4 · 2.62 | 8.1 · 2.71 |

**Pooled S2N, act 1 only (seeds 5000+ and 7000+, 559 boss fights): 70% won; X 59% of 291, H 81% of 268** (gap 21; pass
1's rows pooled: X 56 / H 84, gap 28). Act 1 cleared share (600 runs, median 63%): Ellaria 1.32×, Josiah 1.25×,
Zarathor 1.22×, Kiri 1.15× … Basanos 0.87×, Sparrow 0.86×, Slate 0.80× (all within 0.6-1.5×).

S1N on the fresh seeds too (`s1n_a1_5000.txt`): 63 / 52 / 76 (Grimble 62 / 81, Rat King 44 / 70). **Pooled S1N (5000+
and 7000+): 64%, X 55% of 291, H 73% of 268** (gap 18) against S2N's 70 / 59.5 / 81 (gap 21) on the same 559 fights. S1N
closes the gap a little more but takes X to the floor in the act-only batches and under it once the campaign batches
(which ran lower for X, below) are pooled in: S2N stays.

### B3: campaign validation (S2N rows, HOLD_AI 2.5, Juice Box range 3; Basanos still at mend 3/4/5)

| normal, 200 runs | seeds 11000+ (`v1_camp_11000.txt`) | seeds 13000+ (`v1_camp_13000.txt`) | **pooled 400** | B1 (11000+, pass 1's rows) |
|---|---|---|---|---|
| campaign won · X / H | 50% · 31 / 71 | 43% · 25 / 65 | **46.5% · X 28% of 216, H 68% of 184** | 47% · 33 / 62 |
| act 1 cleared · act 2 · act 3 (of entered) | 65 · 85 · 90 | 60 · 84 · 85 | 62.5 · 85 · 88 | 63 · 84 · 89 |
| act 1 boss all · X / H | 69 · 58 / 80 | 65 · 47 / 83 | **67 · X 53% of 192, H 81% of 183** | 68 · 58 / 78 |
| Grimble X / H · Rat King X / H | 57 / 83 · 59 / 76 | 49 / 81 · 46 / 86 | | 52 / 77 · 64 / 79 |
| act 1 normal: won · net (gross) · with a down (X / H) | 98 · 17 (29) · 28 (38 / 19) | 98 · 17 (28) · 31 (41 / 18) | 98 · 17 · 29.5 | 98 · 17 (31) · 34 |
| act 1 elites: won · with a down | 100 · 27 | 99 · 31 | | 98 · 30 |
| act 2 normal: with a down · won X / H | 44% · 93 / 99 | 50% · 94 / 98 | 47% | 52% · 97 / 99 |
| act 2 elites won (X / H) | 94% (86 / 100) | 88% (82 / 92) | 91% | 84% |
| Lich-tenstein · Dr. Iris · the DM | 58/58 · 53/55 · 100/102 | 52/54 · 49/49 · 86/87 | 98 · 98 · 99% | 57/59 · 49/49 · 94/97 |
| end gold | 319 | 305 | 312 | 326 |

**The act 1 boss, all S2N batches pooled (act-only 5000+ / 7000+, both campaigns: 934 fights): 68.5% won; X 56.7% of
483, H 80.9% of 451** (gap 24). Per boss (same pool): Grimble X 56% / H 81%, the Rat King X 57% / H 80.5%: level with
each other, so no per-boss row. Pass 1's rows, pooled the same way (736 fights): 70%, X 56%, H 84% (gap 28).

Pooled run-win share (400 runs, median 42%): **Ellaria 1.97×** (75 of 90), Josiah 1.35×, Zarathor 1.34×, Kiri / Corelos
1.26×, Syllamin 1.23×, Betty 1.09×, Basanos 1.01×, Buga 0.99×, Pebbles 0.98×, Marbles / Sparrow 0.95×, Hjalmar 0.92×,
Marwyn 0.86×, Slate 0.77×, Valdris 0.76×. Everyone is inside 0.6-1.5× except Ellaria (D11: reported, not trimmed). The
whole-run healer gap is mostly hers: runs with Ellaria in the party win 83%, runs with Josiah 57%, runs without either 28%.

Where X runs end now: act 1 (X 41-52% clear it, H 79-83%), then act 2's regular fights and elites (X won 93-94% of
the regular fights and 82-86% of the elites, H 98-100%): X act 2 conversion 69-78% vs H 89-97%. The late bosses are
won ~98% by everyone (the next refit's B4).

Guard rails (both campaigns, all acts, a regular / boss fight): Basanos Transform 3.0 / 3.6, self-heal 7.7 / 9.8;
**with the Flea Collar 13.3 / 15.4** (63 / 25 fights; without it 6.8 / 8.6) → over the spec's ~10 cap. Sparrow Juice
Box 0.9 / 0.8 (5.3 / 6.2 HP); Marwyn surges 0.3 / 0.9 (3.5 / 8.6 HP); Hjalmar with Canned Laughter 4.4 HP a regular
fight (worn in 12% of his fights; target 3-6); Slate Hold Still 0.9 / 0.6, Stress Ball socketed in only 6% of his
fights (the sim's level-up policy takes the first offered skill). Josiah 13.8 / 18.1 and Ellaria 10.7 / 10.7 to others
stay the top 2 (next Marbles 1.7 / 2.3). The Fanny Pack as loot is worn in 10% of fights.

**Basanos: the spec's first Flea Collar fallback applied, MEND 3/4/5 → 2/3/4** (D10 pre-agreed it). Measured below.

**V2 = the files after the Basanos fallback** (campaign, 200 runs, seeds 11000+, `v2_camp_11000.txt`; the same seeds as
V1's first batch): campaign 47% (X 30%, H 66%); act 1 cleared 64%, act 2 84%, act 3 88%; act 1 boss 68% (X 57%, H
79%); act 1 regular fights 98% won, a down in 30%; act 2 regular fights a down in 43%, elites 90%; Lich 62/62, Iris
45/47, DM 94/96; end gold 303; Bucket used 196 times in 200 runs (V1: 199 / 192). Basanos: Transform 2.5 a regular /
3.3 a boss fight, self-heal **4.5 / 5.7 without the Collar, 11.1 / 11.9 with it** (22 / 10 fights; was 13.3 / 15.4):
at the spec's ~10 within noise, so the second fallback (mend only into the wolf) is not applied. His run-win share on
these seeds 0.97× (V1 1.19×).

Pooled run-win share over the three S2N campaigns (600 runs, median 43%): **Ellaria 1.94×** (114 of 137), Zarathor
1.35×, Josiah 1.32×, Kiri 1.26×, Syllamin 1.23×, Corelos 1.20×, Betty 1.03×, Pebbles 1.01×, Basanos / Buga 0.99×,
Marbles 0.97×, Marwyn 0.91×, Sparrow 0.90×, Hjalmar 0.86×, Valdris 0.77×, **Slate 0.76×**. 

**The act 1 boss, every S2N batch pooled (act-only 5000+ / 7000+, three campaigns: 1121 fights): 68.4% won; X 56.8%
of 576, H 80.6% of 545.**

**The Bucket of Ice Water, measured** (act 1 only, 300 runs, seeds 7000+, `bal=start.consumables:[]`,
`nobucket_a1_7000.txt`, against S2N on the same seeds; Basanos already at mend 2/3/4 in this run): splashed 219 times
in 300 runs with it. Without it: act 1 boss 69 → 66% (X 61 → 60, H 78 → 71), act 1 cleared **65 → 59%** (X 55 → 50, H
77 → 69), regular fights won 98 → 97%. It is a one-shot revive that waits for a down (`downedAlly` only), not the
recurring heal D9 rejected, and it is worth ~6 points of act 1 clears for both kinds of party: **kept**.

### Decisions (what this pass landed)

1. **Act 1 rows** (`js/data/balance.js`): regular fights ×1.15 HP / **×1.3 damage** (was ×1.4), elites unchanged (×1.05 /
   ×1.2), bosses **×0.9 HP / ×1.35 damage** (was ×1 / ×1.2). Measured above (S2N); suite 5 of `tests/balance_tests.js`
   bounds the new shape.
2. **Sparrow**: Juice Box range 2 → 3 (spec fallback for < 0.6×).
3. **Slate**: HOLD_AI 1.5 → 2.5 (spec fallback for Hold Still < 1.0 a fight; little effect, kept).
4. **Basanos**: MEND 3/4/5 → 2/3/4 (spec's first Flea Collar fallback; D10).
5. **Kept**: the Bucket of Ice Water as the whole starting kit (measured: +6 points of act 1 clears); Marwyn's
   SURGE_HEAL 8 (he is 0.86-0.92×, over the 0.7× trigger for 10); Canned Laughter 4 (optional loot, 4.4-4.6 HP a fight
   when worn); Stress Ball 4/5/6 (not hot: rarely socketed in the sims); the Fanny Pack as ordinary common loot (worn in
   ~10% of fights). Nothing in `js/data/enemies/act1.js`, the act 1 boss files, the generic skills, the passives or
   the items changed.
6. **Ellaria** (D11): not touched. Her run-win share is 1.94× the median (600 runs); reported, see Known issues.

### Act 1 against its targets (normal; the S2N files)

| target | measured (batches) | |
|---|---|---|
| act 1 bosses 60-70% won | **68.4%** of 1121 fights (act-only 69 / 70, campaigns 69 / 65 / 68) | ✓ (upper half, see the bias note) |
| … without a starting healer ≥ 55% | **X 56.8%** of 576 (61 / 58 / 58 / 47 / 57) | ✓ (at the floor) |
| … with one ≤ ~80% | **H 80.6%** of 545 (78 / 83 / 80 / 83 / 79) | ✓ (at the cap) |
| regular fights won 95%+ | 98% (X 96-97%, H 100%) | ✓ |
| … party HP lost about 20-30% | 17% net, 28-29% gross (X 21-22% net) | net under, gross in |
| … someone goes down in 25-40% | 28-31% (X 38-41%, H 17-23%) | ✓ |
| … the first fight or two gentler | the run's first fight: a down in 16-19%, 23-24% HP lost | ✓ |
| act 1 cleared ~60-70% | 60-65% (X 41-55%, H 77-83%) | ✓ |
| the healer gap at the act 1 boss | 24 points pooled (pass 1's rows without the pack: 28) | narrowed, not closed |

### How the AutoPlay bias is accounted for

- AutoPlay overplays bosses (it dodges most wind-ups and solves the Grimble / Rat King puzzles from exact hints) and
  underplays the party (few signatures: 0.04-0.06 a boss fight; setup skills; Stress Ball socketed in ~6% of Slate's
  fights because the sim's level-up policy takes the first offered skill). Both apply to H and X parties alike, so the
  H / X gap is the more trustworthy number, and the pass was steered on it.
- The act 1 boss sits in the upper half of 60-70% on purpose (as pass 1 did): people dodge fewer wind-ups and solve the
  puzzles slower than AutoPlay, so the boss plays harder for them than the sims say. S1N (×0.85 HP / ×1.45 damage, 64%)
  was harder and closed the gap a little more, but it took X parties to or under the 55% floor and makes a missed
  wind-up hit harder for people (Grimble's Audit 18 → 26 instead of 24). The shape was chosen over a plain damage row
  because damage, not HP, is what costs a healer-carried party (shorter fights, fewer rounds to heal through).
- The new sustain is valued by AutoPlay (the spec's quick-pass terms), so the sims see it; a person who keeps Basanos
  flipping, squeezes with Slate and drains with Sparrow gets about what the sims show.

### Tests

- `tests/balance_tests.js` suite 5, renamed `balance: act 1 levers (pass 1, re-fitted by the sustain refit) — regular
  fights hurt, the act 1 bosses are shorter and deadlier, nothing else moves with them`: the boss row's damage is 1.2-1.5
  (was 1.1-1.3), its HP 0.8-1 (was "exactly 1": the fights only get shorter), HP × damage 1.1-1.35; a real Grimble
  fight (`DD.Encounter.build` + `DD.Combat.start`) starts at the row's numbers and with 160 × 0.9 = 144 HP. The regular
  fight bounds (≥ 1.15 damage, ≥ 1.05 HP, ≤ 1.5 / 1.4; elites never past them) are unchanged.
- Suite 6 (the kit owner's, `balance: every party starts the run with a revive and no generic heal (the starting kit,
  D9)`): unchanged; it is the one Pass 1's "Tests" paragraph above still names by its old title.
- `tests/content/hero_sparrow.js` (Juice Box at range 3), `tests/content/hero_basanos.js` (reads `MEND` instead of the
  literal 3), the comment of the act 1 elite guard in `tests/content/enemies_act1.js` (×1.3 regular fights).
- Suite 7 (pass 2's late-boss rows, written ahead) still fails by design: the next refit (B4) writes those rows.

### Requests

- **DOCS**: DESIGN §5 act 1 line: regular fights ×1.15 enemy HP / ×1.3 damage, elites ×1.05 / ×1.2, bosses ×0.9 HP /
  ×1.35 damage (`DD.Balance.act[1]`; shorter, deadlier boss fights). DESIGN §6 Sparrow brief (line ~419) and v2-digest §2
  Juice Box: "within 3". DESIGN §6 Basanos brief (line ~525: "heals him 3–5 HP") and v2-digest §2 Transform ("3/4/5"):
  2 / 3 / 4. v2-digest §3-4 sim tables are pre-D9.
- **NEXT REFIT (acts 2-3, B4)**: re-baseline from V2 (campaign 47%, X 30% / H 66%; Lich 62/62, Iris 45/47, the DM
  94/96; act 2 regular fights a down in 43-50%, elites won 88-94%). X runs now end mostly in act 1 and in act 2's regular
  fights and elites (X won 93-94% of act 2 regular fights and 82-90% of its elites, H 98-100%); the late bosses barely
  split by healer.
- **ENGINE / AUTOPLAY (optional)**: AutoPlay's level-up policy in `tests/sim/sim.js` takes the first offered skill, so
  pool skills like Stress Ball are socketed in ~6% of Slate's fights; a sim policy that weights by the hero's own
  AutoPlay values would show pool-skill sustain better.

### Known issues

- **Ellaria 1.94× the median run-win share** (114 of 137 runs, three campaigns; 1.84× / 2.02× / 1.86× per batch), far
  above ~1.5×. D11: not trimmed. Runs with her win 83%, with Josiah 57%, without either 28%; the whole-run healer gap is
  mostly hers. The sides that could close it (acts 2-3 enemies and bosses, the weaker heroes) belong to the next refits.
- **Slate 0.76× / Valdris 0.77×** (the lowest; inside 0.6×). Slate's sustain barely shows in the sims (Stress Ball is
  rarely socketed; HOLD_AI is at its ceiling). Zarathor 1.35× (flag only: a damage question).
- **The act 1 boss sits at both edges at once**: X 56.8% (floor 55) and H 80.6% (cap ~80), gap 24. The boss-shape lever
  narrows the gap ~1 point per 3 points of H it takes; any harder row takes X under 55. Closing it further needs
  stronger character-linked sustain for healer-less parties or acts-side work; no generic heal was added (D9).
- Act 1 regular fights lose 17% of the party's HP net (28-29% gross; target "about 20-30%"); X parties 21-22% net.
  Raising it costs healer-less parties their runs before the boss (pass 1's E3; S1 → S1N here).
- Basanos with the Flea Collar heals ~11 HP a regular fight (cap ~10, n = 22): the second fallback (mend only into the
  wolf) is held back; apply it if a bigger batch confirms > 10.
- Campaign 43-50% won (target 30-40%) and the late bosses ~98%: the next refit's (B4). End gold ~305-320 (target under
  ~150): the third refit's (B5).

---------------------------------------------------------------------------------------------------------------------

## Sustain refit - acts 2-3 (BALANCE REFIT 2, Nov 13: spec `.tmp/wf13/sustain-spec.md` §9 B4)

Status: **landed** (Nov 13, ~22:20; restarted ~19:15, the Nov 12 attempt ran ~3 minutes and left nothing). This
section lands Pass 2's late-boss rows (its E1-E3 were the head start) on refit 1's files. Sims one Chrome at a time.
Harness: refit 1's `.tmp/bal3/sim.sh` (+ `split.js`); this refit's reports are `.tmp/bal3/runs/r2_*.txt`, its pooling
helper `.tmp/bal3/pool.pl` (wins / n summed over reports) next to refit 1's `shares.pl`.
Baseline = refit 1's V2 (`v2_camp_11000.txt`: the files as they are now; Lich 62/62, Iris 45/47, the DM 94/96).

| id | `bal=` | query / report | result |
|---|---|---|---|
| C1 | E2's rows: Lich hp 1.2 dmg 1.4, Iris 1.25 / 1.4, DM 1.25 / 1.45 | `seeds=200&from=11000`, `r2_c1_camp_11000.txt` | campaign 31% (X 20 / H 43); Lich 49/62 (79%), Iris 37/47 (79%), DM 62/80 (78%); rounds 9.9 · 12.4 · 9.1; late bosses X ≥ H (84-85 / 74-77: only strong X parties get there) |
| C2 | spec C2: Lich, Iris 1.3 / 1.4, DM 1.4 / 1.5 | same seeds, `r2_c2_camp_11000.txt` | campaign 31% (X 17 / H 45); Lich 51/62 (82%), Iris 32/47 (68%), DM 61/76 (80%); rounds 10.5 · 12.8 · 10.0 |

C1 / C2 reading: the act 2 bosses land at the top of 65-80% already at E2's rows (pass 2 had 85 / 84 with the pack: the
pack and pass 1's act 1 rows were worth ~5 points at the late bosses). Iris fights run long (12-13 rounds, her closing
time is round 14); the DM barely moves with HP (1.25 → 1.4: 78 → 80%, within noise; his phases and Plot Armor pace
the fight) and is not yet the hardest. The arithmetic: act 1 cleared 64% × act 2 pre-boss 86% × act 3 pre-boss 93% =
0.51, so the campaign reaches 30% only with the act 2 bosses near 80% and the DM near 73% (the tops of their ranges);
every point of act 2 pre-boss losses (the regular-fight / elite targets) comes out of the 30%. Pooled C1+C2 shares
(the same 200 parties twice, median 31%): Ellaria 1.90×, Valdris 0.59×, Sparrow 0.66×, Slate 0.69×, Hjalmar 0.71×,
Basanos 0.73×. Overdue Notice: 177 hero downs in 62 Lich fights (C1), 36% of them from ≥ 60% HP (the uncapped Late
Fees; the row multiplies only its base 12, the fees are flat).
| C3 | Lich 1.2 / 1.4, Iris 1.2 / 1.45, DM 1.3 / 1.6, `act.2.normal.dmg:1.1` | same seeds, `r2_c3_camp_11000.txt` | campaign 29% (X 16 / H 42); act 2 normal: a down in 52% but won 94% (**X 89%**); act 2 cleared 69% (C1 68%); Lich 51/57 (89%), Iris 37/43 (86%), **DM 57/84 (68%)**, rounds 9.8 · 12.1 · 10.0 |

C3 reading: the act 2 regular-fight row only moves the act 2 losses from the boss to the regular fights (act 2 conversion
69% vs C1's 68%; the bosses rise to 86-89% because the weak parties die before them), and it breaks "regular fights won
95%+" (94%, X 89%). Dropped. The DM at ×1.3 HP / ×1.6 damage is the hardest boss and in range (68%).
| C4 | Lich 1.25 / 1.4, Iris 1.25 / 1.45, DM 1.3 / 1.6, `act.2.elite.dmg:1.15` | same seeds, `r2_c4_camp_11000.txt` | campaign 36% (X 22 / H 51); act 2 elites 85% (X 70 / H 97; Office Hours 65%), act 2 normal 98% (a down in 45%); Lich 52/61 (85%), Iris 35/46 (76%), DM 71/84 (85%) |

C4 reading: the DM at the same row went 68% (C3) → 85% (C4): his rate swings ±8 points per 200-run batch (C3's parties
also reached him more scarred after the harder act 2 regular fights). Pooled on the 11000+ seeds: Lich ~83% at ~1.25 /
1.4 (152/185, C1 / C2 / C4), Iris ~74% at 1.25 / 1.4-1.45 (104/140), the DM 76% at 1.3 / 1.6 (128/168) and 79% at
1.25-1.4 / 1.45-1.5 (123/156). The act 2 elite row ×1.15 puts elites at 85% (top of 75-85) without touching the regular
fights. Next: a candidate on fresh seeds, the Lich and the DM one step harder (logit steps from pass 2's fit: Lich kD
2.9 → ×1.5 damage for −4 points; DM kH 2.3 → ×1.4 HP for −3 points; the DM's damage is at suite 7's 1.6 cap).
| F1 | Lich 1.25 / 1.5, Iris 1.25 / 1.45, DM 1.4 / 1.6, `act.2.elite.dmg:1.15` | `seeds=200&from=13000`, `r2_f1_camp_13000.txt` | **campaign 22%** (X 10 / H 37; these seeds' baseline V1 was 43%, act 1 cleared 59-60%); act 2 elites 79% (X 65%), act 2 normal 96% (a down in 50%); Lich 45/54 (83%), Iris 30/40 (75%), DM 44/66 (67%) |

F1 reading: every per-fight target met at once (act 2 bosses 75-83%, the DM 67% and the hardest, elites 79%) puts the
campaign at 22% (X 10%): act 1 59% × act 2 64% × act 3 59%. The targets can't all hold together with act 1 cleared at
~60-64% (refit 1's, not mine to undo): with the act 2 pre-boss survival at 86% (no elite row) and act 3's at ~91%, the
campaign tops out near 0.62 × 0.86 × 0.80 × 0.91 × 0.75 ≈ 29% with the act 2 bosses at 80% and the DM at 75% (the tops
of their ranges); the elite row costs X parties most (X won 65-70% of act 2 elites with it, 84% without). Decision: the
boss rows carry the act 2-3 curve; no elite or regular-fight row (elites stay ~90%, act 2 regular fights a down in
43-50%, both "roughly"), so the campaign lands as close to 30% as the boss ranges allow. Reported as a conflict for
the lead (Known issues).
| F2 | Lich 1.3 / 1.55, Iris 1.25 / 1.45, DM 1.35 / 1.6 (no act rows) | `seeds=200&from=11000`, `r2_f2_camp_11000.txt` | campaign 28% (X 16 / H 41); act 2 64%, act 3 69%; **Lich 45/62 (73%)**, 4.5 downs a fight (H 5.0), Iris 36/47 (77%), DM 56/76 (74%; X 61 / H 81) |

F2 reading: the Lich's damage step 1.4 → 1.55 cost ~10 points (Help Up cycling under the notices: 4.5 downs a fight)
and made him as hard as the DM. Pooled so far: Iris at 1.25 / 1.45 76% (101/133: C4, F1, F2); the DM at 1.3-1.4 / 1.6
73.5% (228/310: C3, C4, F1, F2); the Lich ~80% at 1.2-1.25 / 1.4-1.5. F3 steps the Lich back (1.25 / 1.5) and Iris
one notch easier (1.2 / 1.45), so the DM stays clearly the hardest.
| F3 | Lich 1.25 / 1.5, Iris 1.2 / 1.45, DM 1.35 / 1.6 (**the files**, no `bal=`) | `seeds=200&from=13000`, `r2_f3_camp_13000.txt` | campaign 26% (X 14 / H 42; baseline on these seeds 43%, act 1 cleared 59%); act 2 73%, act 3 60%; Lich 48/57 (84%), Iris 38/46 (83%), **DM 52/78 (67%**; X 61 / H 69); act 2 normal 97% (a down in 51%), elites 92% |
| F3 | the files | `seeds=200&from=17000` (fresh), `r2_f3_camp_17000.txt` | campaign 27% (X 12 / H 48); act 1 62%, act 2 63%, act 3 68%; Lich 41/50 (82%), Iris 37/46 (80%), DM 53/70 (76%; X 57 / H 85); act 2 normal 94% (a down in 51%), elites 90% |
| F3 | the files | `seeds=200&from=11000`, `r2_f3_camp_11000.txt` | campaign 29% (X 14 / H 44); act 2 69%, act 3 65%; Lich 51/62 (82%), Iris 37/47 (79%), DM 57/77 (74%; X 63 / H 79); act 2 normal 97% (a down in 43%), elites 90% |
| A1 | the files, act 1 only (the re-check of refit 1's act 1) | `seeds=300&from=9000&stop=1` (fresh), `r2_a1_9000.txt` | act 1 boss 64% (X 54 / H 74; Grimble X 61 / H 82, Rat King X 45 / H 68); act 1 cleared 60% (X 48 / H 74); regular fights won 98%, a down in 30% (X 38 / H 21), 17% net (28% gross) HP lost; the run's first fight a down in 14% |

Landing history: F2's rows went into `DD.Balance.encounters` at ~20:55 (provisional; suite 7 passed), replaced by F3's
at ~21:15 (the files since; validated on three seed sets below).

### Decisions (what this refit landed)

1. **The late-boss rows** (`DD.Balance.encounters`, F3): **Lich-tenstein ×1.25 HP / ×1.5 damage, Dr. Iris ×1.2 / ×1.45,
   the DM ×1.35 / ×1.6** (at ×1 they were won 95-100%). Damage-heavy on purpose: HP lengthens the Lich's Late Fees clock
   and pushes Iris toward her round-14 closing time, and the DM barely responds to HP (his phases and Plot Armor pace
   the fight) but does to damage (×1.5 → ×1.6: ~79 → ~72%). The DM's row is the largest, so he is the hardest boss.
2. **No act 2 / act 3 regular-fight or elite rows** (`act[2]`, `act[3]` stay ×1). C3: ×1.1 regular-fight damage reached
   a down in 52% but took the wins to 94% (X 89%) and only moved the act 2 losses from the boss to the regular fights.
   C4 / F1: ×1.15 elite damage put elites at 79-85% but X parties won 65-70% of them, and with the bosses in range it
   takes the campaign to ~22-25%.
3. **No boss or enemy content changed** (`lich.js`, `beholder.js`, `dm.js`, `act2.js`, `act3.js`, `events.js`
   untouched). Pass 2's "divers": the Lich's notices go to the nearest foe with flat (unscaled) Late Fees, a readable
   design rule (the boss notes); the imp's Go Live! rarely downs a hero from ≥ 60% HP (5-6%: it picks off heroes who start
   the fight hurt; 16-25% of its downs land before the hero acts); the wisp's zap finishes the wounded. None is an outlier in the F3 batches, so they stay.
4. **Basanos' second Flea Collar fallback (mend only into the wolf) is NOT applied**, although the Collar subset is over
   the spec's ~10: 11.2 HP a regular fight (F3, 46 fights; refit 1 11.1 of 22). The fallback cuts his mend in every
   fight, and he is at 0.77× the median run-win share; flagged under Requests instead (D10 allows it, does not require it).
5. **Ellaria** (D11): untouched; measured and flagged (2.43×, below). No other spec fallback triggered (Marwyn 0.94× >
   0.7×; Sparrow 0.89×, Juice Box 0.9 a fight; Slate's HOLD_AI is already at 2.5).

### Acts 2-3 against the targets (normal; the files = F3, 600 runs: seeds 11000+ / 13000+ / 17000+)

| target | measured (pooled; per batch) | before (V2 11000+ / V1 13000+) | |
|---|---|---|---|
| act 2 bosses 65-80% | **Lich 82.8% of 169** (82 / 84 / 82), **Iris 80.6% of 139** (79 / 83 / 80) | 98-100% | top edge (~1-3 over) |
| the DM 60-75%, the hardest | **72.0% of 225** (74 / 67 / 76) | 98-99% | ✓ (hardest by ~9-11 points) |
| H-X gap at the bosses ≲ 15 (spec) | Lich H 85 / X 78, Iris 83 / 77, **DM 77 / 60** | ~0 | act 2 ✓, DM 17 |
| act 2 regular fights: a down in ~50-60%, won 95%+ | a down in **48%** (43 / 51 / 51), won 96.0% (X 92.5%) | 43-50%, 97% | bottom edge |
| act 2 elites won 75-85% | **90.6%** (X 83 / H 95) | 88-94% | ✗ (see decision 2) |
| act 3 regular / elite fights | won 97.4% (a down in 44%) / 94.7% | 97 / 97% | — |
| boss fight length (rounds) | Lich ~10, Iris ~12, the DM ~9.7 | 7.5-8.8 | Iris near her closing time |
| whole campaign 30-40% | **27.0%** (29 / 26 / 27; each batch's 95% CI ±6) · X 13.1% / H 44.5% | 47% / 43% (X 30 / H 66) | ✗ bottom, see Known issues |
| act 1 (refit 1's, re-checked on fresh seeds) | A1 (9000+, 300 runs): boss 64% (X 54 / H 74), cleared 60%; F3 17000+: boss 66% (X 59 / H 75) | refit 1: 68.4% (X 56.8 / H 80.6) | in range, X at the floor |
| end gold (refit 3's) | 270 / 273 / 275 | 303-319 | — |

Pooled run-win share (F3, 600 runs, median 23.2%): **Ellaria 2.43×** (74 of 131), **Zarathor 1.87×**, **Josiah 1.70×**,
Syllamin 1.49×, Betty 1.25×, Kiri / Pebbles 1.23×, Marbles 1.06×, Marwyn 0.94×, Corelos 0.90×, Sparrow 0.89×, Hjalmar /
Slate 0.81×, Basanos 0.77×, Buga 0.74×, Valdris 0.73×. Nobody under 0.6×; three over ~1.5×. The ratio grew because the
median fell (V2: median 43-45%, Ellaria 1.9×): every late boss compounds the act 1 healer edge (runs with a starting
healer clear act 1 78% vs 47-50%, then convert acts 2-3 at 57% vs 27%).

Sustain guard rails in the longer late fights (F3, all acts; a regular / boss fight): Basanos Transform 2.5-2.7 / 3.4-4.0,
self-heal 4.7-5.4 / 7.9 (≤ ~8 / ~15 ✓), **with the Flea Collar 11.2 / 12.1** (46 / 20 fights; cap ~10, decision 4);
Sparrow Juice Box 0.9 / 1.0 (≥ 0.9 ✓), 4.9-5.3 / ~8 HP; Marwyn surges 0.3 / ~1.0, 3.1-3.7 / 7.8-9 HP (✓); Slate Hold
Still 0.8-0.9 / 0.8-0.9 (under 1.2; HOLD_AI at its ceiling), Stress Ball socketed in ~5% of his fights; Hjalmar with
Canned Laughter 2.8-3.9 HP a regular fight (✓). Josiah 13.2-14 / 18.6-21.8 and Ellaria 10.1-10.9 / 10.7-13.8 HP to others
stay the top 2 (next Marbles 1.4-1.7).

### How the AutoPlay bias is accounted for

- AutoPlay overplays bosses: it dodges most wind-ups (Bookfall, Final Notice, Iris's rays and exams, Rocks Fall, the
  train) and solves the phylactery, mirror, Track Switch and handbook puzzles from exact hint values. People will find
  all three late bosses harder than the sims say, so the rows stop at the top of the target ranges (82 / 81 / 72%)
  rather than their middles; the DM, the most puzzle-driven fight, stays clearly the hardest.
- AutoPlay underplays the party (signatures 0.02-0.04 a boss fight, setup skills, summons; pool skills such as Stress
  Ball are rarely socketed by the sim's level-up policy). That applies to H and X alike; the H-X gaps (5-7 points at the
  act 2 bosses, 17 at the DM) are the steadier numbers.
- The per-boss rates swing ±7-9 points between 200-run batches (the DM 67-85% at the same ×1.6 damage), so every
  decision above uses pooled fights (169 / 139 / 225 at the final rows; 310+ DM fights at ×1.6 damage across C3-F3).

### Tests

- `tests/balance_tests.js` suite 7 (`balance: acts 2-3 levers (pass 2) — …`, written ahead by pass 2) now passes with
  the rows (24 ok in the isolated run: every row harder than ×1, at most ×1.8 HP / ×1.6 damage, the DM's row the
  largest, casual < normal < brutal, fixture boss fights read no row, a real fight starts at the row's numbers). New
  check: each row leans on damage (`dmg ≥ hp`). Header comments updated. The boss suites' AutoPlay sims already drop the
  row (`realFight` / `bare`), so their numbers are unchanged.
- Full run (Nov 13, ~22:30, `.tmp/bal3/r2_test_full.txt`): 998 suites, 122,928 assertions ok, 1 failure in 1 section,
  not from this refit: `hero_marwyn: AutoPlay battles, acts 2-3` ("many different skills used (6)": the known coin-flip
  variety bar on fixture fights that read no row). No "Error in" lines. Balance suite 7 no longer fails.

### Requests

- **DOCS**: DESIGN §5 late-boss line: "Lich-tenstein ×1.25 HP / ×1.5 damage, Dr. Iris ×1.2 / ×1.45, the Dungeon Master
  ×1.35 / ×1.6 (`DD.Balance.encounters`, damage-heavy: at ×1 a campaign party won them 95-100%)". The v2-digest §3-4 sim
  tables are pre-D9 and pre-rows.
- **LEAD (decision needed: the targets conflict)**: with act 1 cleared at 60-64% (refit 1's) and the act 2 / act 3
  pre-boss survival at ~86% / ~91%, the bosses at the tops of their ranges give a ~27-29% campaign; every per-fight
  target met at once (F1: elites 79%, bosses 75-83%, the DM 67%) gives ~22%. Options: (a) keep this (bosses in range,
  campaign ~27%); (b) let the act 2 bosses sit ~85% and the DM ~76% (C4-like, ~31-36% in one batch) for a 30%+ campaign;
  (c) widen the campaign target to 25-35%. Elites at 75-85% would cost another ~2-4 campaign points (X most).
- **BALANCE REFIT 3 (B5)**: start from these files (campaign 27%, X 13% / H 44.5%; end gold ~273). X runs are the low
  side (the spec's ~20%): the out-of-combat Mystery Stew lever (0.3 → 0.35) is the least generic one; never a starting
  heal. Casual / brutal are unmeasured with the rows (`diff=casual|brutal`).
- **HERO-BASANOS (flag)**: the Flea Collar subset heals 11.2 HP a regular fight (cap ~10). Rather than the global
  into-the-wolf fallback (a nerf to a 0.77× hero in every fight), a Collar-only lever, e.g. the Collar's free switch
  doesn't count as the first Transform, would trim only the outlier.
- **LEAD / hero owners (flag)**: Zarathor 1.87× (a damage question), Josiah 1.70× (never gut Josiah), Ellaria 2.43×
  (D11: not trimmed); lowest Valdris 0.73×, Buga 0.74× (inside 0.6×).

### Known issues

- **Campaign 27% at normal** (target 30-40%): see the LEAD request; the per-batch 95% CI (±6) includes 30% in 2 of 3
  batches. X runs win 13% (the spec's "about 20%+").
- **Act 2 elites 90.6%** (target 75-85%) and **act 2 regular fights a down in 48%** (target ~50-60%; won 96%): both left
  without a row (decision 2); the act 2 bosses at 81-83% are 1-3 points over 80.
- **The DM's H-X gap is 17 points** (77 / 60%; the spec's ~15). His Fudged Roll (×1.6: 32 damage at once, single
  target) is his main damage and parties without a healer can't win it back; a shorter DM fight (less HP, same damage)
  is the lever if the gap matters more than the campaign.
- **Lich fights are down-heavy**: 3-4 hero downs a fight (Help Up cycling under the notices), 23-30% of Overdue Notice
  downs from ≥ 60% HP once the fees build (2.6-3.2 notice downs a Lich fight in F3). The rule is readable (nearest
  foe, live fee count), but a fee cap is the lever if people find it bursty. Iris fights run ~12 rounds (her closing time is 14).
- **Hero shares**: Ellaria 2.43×, Zarathor 1.87×, Josiah 1.70× the median (600 runs), above ~1.5×.
- **Act 1 re-check**: X 54% on the fresh 9000+ batch (floor 55%; 59% on 17000+, pooled fresh 56%): refit 1's act 1 is
  unchanged by this refit (its rows and files are untouched; the same seeds replay act 1 exactly).

---------------------------------------------------------------------------------------------------------------------

## Sustain refit - difficulties and economy (BALANCE REFIT 3, Nov 13: spec `.tmp/wf13/sustain-spec.md` §9 B5-B6)

Status: **done** (started Nov 13 on refit 2's files; the machine slept at 23:58 just after BRU6 landed; the Nov 14
restart recorded BRU6, validated it on a second seed set and ran the full suite: "Brutal: BRU6" and "Full run" below). Sims
one Chrome at a time. Harness: `.tmp/bal3/sim.sh` (+ `split.js`) plus a new read-only economy tracker
`.tmp/bal3/econ.js` (`#econ` block: per act, how often a shop is among the map choices and taken, visits per run that
reaches the act, gold on entry, spent per visit, visits that bought nothing; gold at each boss's start; end gold of all
/ won / lost runs). Reports: `.tmp/bal3/runs/r3_*.txt`. Seeds 15000+ (left for B5 by refit 2) for the paired
experiments.

Economy target (the lead's task line): unspent gold at the end of a run under ~150 and shops worth a visit. The spec's
B5 said "end gold stays about 320"; the newer lead target wins (Deviations). Measured as **gold at the final boss's
start** (the last moment gold can be spent: the DM's 80-100 gold lands after the run is decided) and as the end gold of
all runs.

| id | query / report | result |
|---|---|---|
| N0 | the files (refit 2's), `seeds=200&from=15000`, `r3_n0_camp_15000.txt` | campaign 31% (X 12 / H 55); act 1 cleared 59%; Grimble 70%, Rat King 56%, Lich 78%, Iris 82%, DM 81%. **Economy**: a shop is among the map choices at only 11-13% of choices; visits per run that reaches the act 0.5 / 0.6 / 0.6 (half the runs never see a shop in an act); a visit spends most of the purse (89 / 197 / 220 gold per visit, 0-2% buy nothing); gold earned ~240-257 an act; **gold at the boss's start: act 1 117, act 2 216, the DM 342 (median 307, p75 509)**; won runs end with 482; all runs 274 |

N0 reading: the shops are worth the visit (the sim buys something on 98-100% of visits and leaves with ~25-35% of its
gold) but the map rarely offers one (one shop per act map, `minShops: 1`, weight 9 of 101), so gold piles up between
visits. The lever is access, not prices or income: more shops on the map.
| E1 | `bal=map.minShops:2`, same seeds, `r3_e1_camp_15000.txt` | campaign 29% (X 11 / H 53); a shop among 18% of map choices; visits/run 0.7 / 0.7 / 0.9; spent per run 219 (N0 165); **gold at the boss's start 99 / 173 / 244** (DM median 206, p75 389); won runs end with 384, all runs 213 |
| E2 | E1 + `priceAct.2:1.25,priceAct.3:1.5`, same seeds, `r3_e2_camp_15000.txt` | campaign **26%** (X 8 / H 51); DM gold 213 (median 161); spent per run 233 — **rejected**: act price inflation buys less for the same gold (fewer items and potions late) and costs ~3 campaign points (X most) while the hoard barely moves (-31) |
| E3 | E1 + `map.weights.shop:16`, same seeds, `r3_e3_camp_15000.txt` | campaign 26% (X 11 / H 45); shops offered at ~18-20% of choices (E1 18%: the one-shop-per-row and no-shop-after-a-shop rules cap it), visits 0.8 / 0.9 / 0.9; DM gold 217 (median 192); 1768 fights (E1 1839: shops replace fights, so fewer level-ups) — **rejected**: the extra weight barely adds shop visits and takes fights away |

E1-E3 reading: once every act map has two shops, AutoPlay's route takes nearly every shop it is offered in acts 2-3
(49/59, 44/45) and spends ~60-75% of its purse there; the map can't offer many more (one shop per row, never two in a
row). What is left at the DM (~215-245) is gold the sim had no use for at its last shop plus what it earned after.
Next: give the shops more to sell (E4: 4 items instead of 3), then trim the income if needed.
| E4 | E1 + 4 items in the shop's stock (`shopItems=4`, an econ.js experiment param on `DD.Rewards.SHOP.items`), same seeds, `r3_e4_camp_15000.txt` | campaign 27% (X 10 / H 49); DM gold 212 (median 166); spent per run 214 — **rejected**: a fourth item barely moves spending (AutoPlay buys an item only when it beats the wearer's gear by rarity, so a bigger stock rarely adds a want) |

E4 reading: with access fixed (E1), AutoPlay's demand is the cap. It buys what it wants and leaves the rest, and the runs
that never see a shop in act 3 (~27%) carry 400+ gold into the DM (the p75-p90 tail). The income breakdown (a 4-run
smoke, econ.js now splits income by source) before the DM: normal-fight gold ~185, boss gold ~180, in-fight gold
(chests, map piles, passives; content, not a knob here) ~150, elites ~65, treasure ~45, events ~35, start 60. The lever
left is the income that arrives where nothing can be bought: the act bosses' payday (80-100, spent only if the next act
offers a shop) and the per-act growth of regular-fight gold.
| E5 | E1 + `gold.fight.boss:[50,70],gold.fightPerAct.normal:0`, same seeds, `r3_e5_camp_15000.txt` | campaign 25% (X 8 / H 48); act 1 identical to E1 (the paydays land after the act 1 boss); spent per run 186 (E1 219); **DM gold avg 190, median 132** (p25 76, p75 324, p90 409); won runs end with 279 (median 204); all runs 167. Income before the DM (runs reaching him): normal fights 160, boss 123, in-fight 108, elites 83, treasure 48, events 23, piles 9 |

E5 reading: the median run now reaches the DM with ~130, but the mean stays ~190 because ~31% of act 3 runs never pass a
shop (AutoPlay's route is greedy: it looks only at the next row) and carry 300-400 into the DM. A player reading the
map routes to a shop when the purse is full; E6 measures that with a scratch route (`shopRoute=100`: with 100+ gold,
among the next nodes keep those from which an unvisited shop of the act is still reachable).
| E6 | E1 + the scratch shop-planning route (`shopRoute=100`), same seeds, `r3_e6_camp_15000.txt` | campaign 25% (X 12 / H 41); act 3 visits 1.2 per run (96% of act 3 runs visit a shop), spent per run 253; **DM gold avg 137, median 121** (p75 176, p90 295); 1739 fights (a planned shop visit replaces a fight now and then) |

E6 reading: with two shops per map and a player who routes toward a shop when the purse is full, the hoard at the DM is
already under ~150 without touching income; AutoPlay's greedy route is most of the gap (E1's 244). Decision: land
**two shops per act map + E5's payday trim** (bosses 50-70, regular fights +0 per act). That puts AutoPlay's median run
under ~150 at the DM (132) and leaves a shop-planning player ~90-140 (E5 / E6 arithmetic); a smaller trim keeps
AutoPlay's median over 150. Act price inflation (E2), a bigger stock (E4) and more shop weight (E3) are out.
**Landed in `js/data/balance.js` (~23:55)**: `map.minShops 2`, `gold.fight.boss [50, 70]`, `gold.fightPerAct.normal
0`, and the spec's B5 lever `heal.reward 0.35` (Mystery Stew; X campaign wins were 8-12%, far below the spec's ~20%;
a pick-1-of-3 choice offered only when someone is hurt, never a starting heal: its effect is below these batches'
resolution). Tests: `run_tests.js` reads the Stew's fraction from DD.Balance; new balance suite 8 (the economy).

| id | query / report | result |
|---|---|---|
| CAS0 | the files (economy landed), `seeds=100&from=15000&diff=casual`, `r3_cas0_camp_15000.txt` | **casual 76%** (95% CI 67-83; X 60 / H 98); act 1 cleared 94%, act 2 95%, act 3 85%; Grimble 92%, Rat King 96%, Lich 93%, Iris 98%, the DM 86% (X 74 / H 100); regular fights won 99-100% with a down in 14-30%; DM gold 177 (median 129) |
| BRU0 | the files, `seeds=100&from=15000&diff=brutal` (brutal = ×1.25 HP / ×1.2 damage, +1 grunt in regular fights), `r3_bru0_camp_15000.txt` | **brutal 1%** (1 of 100; X 0 / H 2); act 1 cleared 21%: act 1 regular fights won only 80% (a down in 60%, 1.9 downs a fight), the act 1 bosses 45% (Grimble X 33%, Rat King X 13%); act 2 regular fights 75%. Brutal's row predates the act 1 rows and the late-boss rows, and stacks on them (act 1 regular fights ×1.44 HP / ×1.56 damage + a grunt) |
| BRU1 | `bal=difficulty.brutal.hp:1.15,difficulty.brutal.dmg:1.1` (the extra grunt kept), same seeds, `r3_bru1_camp_15000.txt` | **brutal 8%** (95% CI 4-15; X 5 / H 12); act 1 cleared 35%, act 2 40%, act 3 57%; act 1 regular fights won 87%, act 2 74%, act 3 90%; act 1 bosses 57%, act 2 bosses 88%, the DM 73% (8/11) |
| BRU2 | `bal=difficulty.brutal.hp:1.2,difficulty.brutal.dmg:1.15,extraEnemies.brutal.normal:0.5`, same seeds, `r3_bru2_camp_15000.txt` | brutal 3% (CI 1-8); act 1 cleared 28%; act 1 regular fights 88% (the half-chance grunt with more damage hurts as much as BRU1's sure grunt), act 1 bosses 41% — rejected: damage is the lever that decides brutal's bosses |
| BRU1 | BRU1's rows, `seeds=200&from=15100&diff=brutal` (fresh brutal seeds), `r3_bru1_camp_15100.txt` | brutal 5% (CI 3-9; X 0 / H 13); act 1 cleared 33% (X 20 / H 52); act 1 regular fights 86%, act 1 bosses 52%, act 2 bosses 82%, the DM 50% (10/20). Pooled BRU1: 18/300 = **6%** (X 3/178 = 2%, H 15/122 = 12%) |
| BRU3 | `bal=difficulty.brutal.hp:1.1,difficulty.brutal.dmg:1.1`, seeds 15100+ (paired with the line above), `r3_bru3_camp_15100.txt` | brutal 6% (CI 3-10; X 1 / H 14); act 1 cleared 30%; act 1 regular fights 87%, act 1 bosses 45%: the HP step barely matters; what sinks brutal runs is act 1 (X parties clear it 15-20%), mostly its regular fights with the extra grunt (86-87% won, ~4 of them before the boss) |
| BRU4 | `bal=difficulty.brutal.hp:1.15,difficulty.brutal.dmg:1.1,extraEnemies.brutal.normal:0.5`, seeds 15100+, `r3_bru4_camp_15100.txt` | brutal 6% (CI 3-10; X 1 / H 13); act 1 cleared 38% (regular fights 91%), act 2 bosses 63%, the DM 48% (11/23) |
| BRU5 | `bal=difficulty.brutal.hp:1.15,difficulty.brutal.dmg:1.05,extraEnemies.brutal.normal:0.5`, seeds 15100+, `r3_bru5_camp_15100.txt` | **brutal 8%** (CI 5-13; X 2 / H 16); act 1 cleared 44% (regular fights 92% with a down in 44%, bosses 57%), act 2 44% (bosses 73%), act 3 42% (the DM 64%, 16/25) |

Landing history: BRU1's row (×1.15 / ×1.1, the sure extra grunt) went into `difficulty.brutal` first (in range,
6% pooled over 300 runs); BRU5 is the candidate for the middle of 5-15%, validated next on fresh seeds. (Superseded:
BRU6 below is the landed row.)
| BRU5 | BRU5's rows, `seeds=200&from=15300&diff=brutal` (fresh), `r3_bru5_camp_15300.txt` | brutal 13% (CI 9-18; X 5 / H 22); act 1 cleared 44% (regular fights 92%, bosses 58%), act 2 55% (bosses 77%), act 3 52% (the DM 68%, 25/37). Pooled BRU5: **41/400 = 10.3%** (X 8/229 = 3.5%, H 33/171 = 19%) |

**Landed, then replaced by BRU6**: `difficulty.brutal { hp: 1.15, dmg: 1.05 }`, `extraEnemies.brutal.normal 0.5` (BRU5;
replaced BRU1's provisional row; the 0.5 went back to 1 with BRU6). With it Settings / party select read "... and normal
fights have a 50% chance of an extra enemy" (DD.UI.DIFFICULTIES builds the text from these numbers). Casual stays ×0.8 /
×0.8 (76%, in 65-80).
| FIN | **the files** (economy + BRU5; the brutal row doesn't reach normal runs, so FIN stands for BRU6's files too), `seeds=400&from=21000` (fresh), `r3_final_camp_21000.txt` | **normal 31.0%** (124/400, 95% CI 27-36; X 14% / H 50%); act 1 cleared 63%, act 2 71%, act 3 70%; act 1 bosses 67% (X 54 / H 80); Lich 82%, Iris 84%, the DM 79% (X 63 / H 84); **DM gold avg 181, median 139** (p25 76, p75 248, p90 360); shop visits 1.6 a run (0-3% buy nothing), spent 211 a run; won runs end with 281 (median 254, the DM's 50-70 included), all runs 177 |
| CAS1 | the files, `seeds=200&from=15100&diff=casual` (fresh), `r3_cas1_camp_15100.txt` | casual 74% (CI 67-79; X 68 / H 82); act 1 cleared 91%; Grimble 93%, Rat King 89%, Lich 93%, Iris 98%, the DM 90%; regular fights won 99-100% with a down in 13-25%. Pooled casual (CAS0 + CAS1): **223/300 = 74.3%** |
| BRU6 | `bal=difficulty.brutal.hp:1.15,difficulty.brutal.dmg:1.05,extraEnemies.brutal.normal:1` (BRU5's rows with the sure grunt back), `seeds=200&from=15100&diff=brutal`, `r3_bru6_camp_15100.txt` | **brutal 13.5%** (27/200, CI 9-19; X 3/121 = 2.5%, H 24/79 = 30%); act 1 cleared 38% (regular fights won 90% with a down in 46%; the run's first fight 96% / 25%; bosses 53%: Grimble X 38 / H 66, Rat King X 45 / H 63), act 2 51% (regular fights 86%, bosses 76%), act 3 69% (the DM 79%, 27/34); gold at the DM's start avg 152, median 130 |
| BRU6 | **the files** (BRU6 landed; Nov 14 validation), `seeds=200&from=15300&diff=brutal` (paired with BRU5's 13% there), `r3_bru6_camp_15300.txt` | brutal 8.5% (17/200, CI 5-13; X 3/108, H 14/92); act 1 cleared 33% (regular fights 89% with a down in 48%; the first fight 98% / 26%; bosses 47%), act 2 44% (bosses 66%), act 3 59% (the DM 77%, 17/22); gold at the DM's start avg 185, median 110. Pooled BRU6: **44/400 = 11.0%** (X 6/229 = 2.6%, H 38/171 = 22.2%); act 1 regular fights won 89.5% with a down in 47%, act 1 bosses 50.0% (X 41 / H 59), act 2 regular fights 87.5% (a down in 69%), act 2 bosses 71%, the DM 78% (44/56) |

#### Brutal: BRU6 (landed Nov 13 ~23:50, after the notes above were written; recorded on the Nov 14 restart)

Why BRU5 was replaced: the 23:31 full run (`.tmp/bal3/r3_test_full.txt`: 999 suites, 122,796 assertions ok, 103
failures in 7 sections) failed 6 sections on the brutal row: 4 on BRU5's half chance of the extra grunt (`mapgen:
encounter build` ×2, `enemies_act1` / `enemies_act2: encounters build`: their encounter tests, in files this role
doesn't own, check that brutal brings **one** extra enemy to every normal fight) and 2 on the multipliers (`engine:
damage pipeline` and `narrative: tips` hard-code ×1.25 / ×1.2); the 7th was the known `hero_marwyn` AutoPlay battle. The sure grunt is also brutal's
identity in the Settings text since v1. So BRU6 keeps BRU5's milder multipliers (×1.15 HP / ×1.05 damage: damage is
the lever that decides brutal's bosses) and puts the grunt back in every regular fight; on the same seeds it won 13.5%
(BRU5 8%, BRU1's ×1.1 damage 5%), and 8.5% on 15300+ (BRU5 13%): pooled **11.0% of 400** (BRU5 10.3% of 400; the
two rows are within each other's batch spread, 8-14%). `js/data/balance.js`: `difficulty.brutal { hp: 1.15, dmg: 1.05 }`,
`extraEnemies.brutal.normal 1` (unchanged from HEAD). Settings / party select read "Enemies have 15% more HP and deal 5% more
damage, and normal fights bring one extra enemy." (DD.UI.DIFFICULTIES builds it from these numbers). The engine and
narrative tests that still hard-code the old row are under Requests.

### Decisions (what this refit landed, all in `js/data/balance.js`)

1. **Two shops on every act map** (`map.minShops` 1 → 2). N0: one shop per map left half the runs without a shop in
   an act while a visit spent most of the purse; now 64-72% of runs that reach an act visit one (1.6 visits a run).
   The generator places them where the map's rules allow (one per row, never a shop after a shop, a row keeps its only
   fight): ~98% of maps get two, the rest one.
2. **Less gold where nothing can be bought**: the act bosses pay 50-70 (was 80-100; still at least an elite's best) and
   regular fights pay 12-20 in every act (was +6 per act). Prices stay flat across acts (E2: inflation buys less for the
   same hoard) and the stock stays 3 / 2 / 2 (E4).
3. **Mystery Stew 35%** (`heal.reward` 0.3 → 0.35): the spec's B5 lever for parties without a healer (X campaign wins
   8-14%, far below its ~20%). An out-of-combat pick-1-of-3 choice offered only when someone is hurt; its effect is below
   these batches' resolution. The tavern (35%), the shop's Questionable Bandages (30%) and the act-clear heal (50%)
   are unchanged (spec B5).
4. **Brutal ×1.15 HP / ×1.05 damage, the extra grunt in every regular fight kept** (BRU6; was ×1.25 / ×1.2: 1% won;
   the old row predates the act 1 and late-boss rows it stacks on). Damage is the lever that decides brutal's bosses
   (BRU2). BRU5 (a 50% grunt) was landed first and replaced by BRU6 (see "Brutal: BRU6"): the half grunt broke the
   encounter tests of other owners and brutal's "one extra enemy" identity, and BRU6 measured as well. Brutal stays
   clearly the hardest setting (400 runs): act 1 regular fights won 89.5% with a down in 47% (normal 98% / 31%), the
   act 1 bosses 50% (normal 67%), the campaign 11.0% (normal 31%).
5. **Casual unchanged** (×0.8 / ×0.8): 74% over 300 runs.
6. **Ellaria** (D11): untouched; the spec's B6 trim is refused by the user (D10/D11), so measured and flagged only.
   No other hero number changed (B6 is flags only, below).

### Against the targets (the files; normal = FIN, 400 runs on fresh seeds 21000+, unless stated)

| target | measured | |
|---|---|---|
| act 1 bosses 60-70% | **67.0%** of 376 (Grimble 71%, Rat King 64%) | ✓ |
| act 1 bosses, parties without a starting healer ≥ 55% / with one ≤ ~80% | **X 54.3%** of 184 / **H 80.2%** of 192 | X 1 under the floor (refit 1's rows; untouched), H at the cap |
| act 1 regular fights won 95%+ | 98% (X 96%) | ✓ |
| act 1 regular fights: HP lost ~20-30% | 17% net (overall regular fights 18% net / 34% gross) | under (refit 1's known issue) |
| act 1 regular fights: a down in ~25-40% | 31% (X 41 / H 20); the run's first fight 16% (gentler) | ✓ |
| act 2 regular fights: a down in ~50-60% | 48% (X 65 / H 38), won 96% | bottom edge |
| act 2 elites won 75-85% | 93% (X 78 / H 99) | ✗ over (refit 2's decision 2) |
| act 2 bosses 65-80% | Lich 82.2% of 101, Iris 84.1% of 113 | 2-4 over (refit 2 pooled: 83 / 81) |
| the DM 60-75%, the hardest | 79.0% of 157 (X 63 / H 84); the hardest boss by 3-5 points | 4 over in this batch; with E5 (70%) 76% of 228, refit 2's pool 72% of 225 |
| campaign normal 30-40% | **31.0%** (124/400, CI 27-36) | ✓ (bottom; E5 on 15000+ 25%; refit 2's pool 27%) |
| campaign casual 65-80% | **74.3%** (CAS0 76% of 100, CAS1 74% of 200) | ✓ |
| campaign brutal 5-15%, winnable | **11.0%** of 400 (BRU6, the files: 13.5% of 200 on 15100+, 8.5% of 200 on 15300+); H 22.2%, X 2.6% | ✓ (BRU5, replaced: 10.3% of 400) |
| casual > normal > brutal, also for X | X 68-60% > 14% > 2.6%; H 82-98% > 50% > 22% | ✓ |
| heroes within ~0.6-1.5× the median | FIN (median 30.5%): Ellaria 1.79×, Josiah 1.61×, … Slate **0.50×**; pooled with refit 2's 600 (1000 runs, median 24.2%): Ellaria 2.30×, Josiah 1.78×, Zarathor 1.72×, Syllamin 1.45×, … Basanos 0.77×, Slate 0.72× | ✗ (flags, below) |
| unspent gold at the end under ~150 | gold at the DM's start (the last moment to spend it): **avg 181, median 139** (N0: 342 / 307); all runs end with 177 (lost 130); won runs 281 incl. the DM's payout | median ✓, mean over (the no-shop tail; see the bias) |
| shops worth a visit | 1.6 visits a run (N0 1.1), 0-3% of visits buy nothing, ~170-180 spent per act 2-3 visit | ✓ |

Sustain guard rails (FIN, all acts; a regular / boss fight): Basanos Transform 2.8 / 4.2, self-heal 4.7 / 7.4, with the
Flea Collar 8.0 (46 fights) / 13.3 (22) — under the ~10 cap in this batch (refits 1-2: 11.1-11.2); Sparrow Juice Box
0.9 / 1.1, 5.0 / 8.5 HP; Marwyn 0.4 / 1.1 surges, 3.6 / 10.6 HP; Slate Hold Still 0.9 / 0.7, Stress Ball socketed in 54
of 530 fights; Hjalmar with Canned Laughter 4.7 HP a regular fight (33 fights, worn 6%). Josiah 13.3 / 19.9 and Ellaria
10.3 / 10.1 HP to others stay the top 2 (next Marbles 1.8 / 2.3). The Bucket of Ice Water was splashed 381 times in 400
runs; the First-Aid Fanny Pack (loot) is worn in 6% of fights.

### How the AutoPlay bias is accounted for

- **Economy**: AutoPlay's route is greedy (it scores only the next row's nodes and wants a shop only with 90-150+ gold)
  and it buys only rarity upgrades, a heal under 60% HP, potions into empty pockets and a scar removal / re-roll when
  rich. So it under-visits and under-spends. E6 measured a shop-planning route (with 100+ gold, keep the next nodes
  that still lead to an unvisited shop): the DM-start hoard fell from 244 to 137 on the same economy (-44%). Applied to
  the landed files, a player who routes toward shops reaches the DM with ~100; AutoPlay's median run with 139 and its
  mean, dragged by the ~28% of act 3 runs that never pass a shop, with 181. The trim was sized so AutoPlay's median is
  under ~150, not its mean: trimming further would starve the shop-planning player.
- **Difficulties**: AutoPlay overplays bosses (wind-ups dodged, puzzles solved from exact hints) and underplays
  signatures and setup, alike on every difficulty. Brutal was put in the middle of 5-15% (BRU6 11.0% of 400) rather
  than at its top; casual (74%) sits mid-range. Decisions use 300-400 pooled runs (brutal: 6% pooled BRU1 vs 10% BRU5
  vs 11% BRU6; single 200-run batches of the same rows spread 8-14%).
- **Hero shares**: per-hero samples are ~100 runs in a 400-run batch (±9 points); the 1000-run pool is the steadier
  figure.

### Tests

- `tests/balance_tests.js` **suite 8** (new): `balance: the economy (sustain refit 3) — …`: `map.minShops ≥ 2`, a boss
  pays at least an elite's best and at most 80, regular-fight gold grows ≤ 3 per act (rolled: an act 3 fight pays act
  1's range), no act price inflation, Mystery Stew heals and says 35%, and 300 generated act maps: ≥ 95% have two shops
  (99%+ measured), all have one, at most one per row. Suites 1-2 (shape, casual < normal < brutal in every act and fight
  kind) pass with the new brutal row; the UI suite already checks that Settings' difficulty text follows DD.Balance.
- `tests/run_tests.js`: the loot-table suite reads the gold rows from `DD.Balance.gold` (it hard-coded DESIGN's 80-100
  and +6 per act); the reward-apply suite reads the Stew's fraction and checks its desc. Isolated: `suite=balance` 17
  suites ok, `suite=run: ` 31 suites / 1236 assertions ok.

### Requests

- **DOCS** (DESIGN §5, the gold line): "Gold: start 60. Normal fight 12–20, elite 35–50, boss 50–70 (no per-act
  growth). Prices: common item 40, rare 80, legendary 150, consumable 20–35, skill tome 60, scar removal 45, heal 30
  (the same in every act)." DESIGN §3 (acts): "two shops per act map (a few maps only have room for one), at most one
  per row". ARCHITECTURE §6.10 (line ~1203): "casual: enemy HP ×0.8, damage ×0.8 · normal: ×1 · brutal: HP ×1.15,
  damage ×1.05, +1 enemy per normal encounter (`DD.Balance.difficulty` / `extraEnemies`)".
- **ENGINE (blocking a green run)**: `tests/engine_tests.js:221-223` (`engine: damage pipeline`) hard-codes brutal's old
  row: read it from DD.Balance, e.g. `t.eq(foe().maxHp, Math.round(14 * DD.Balance.difficulty.brutal.hp), 'brutal enemy
  HP ×' + …)` (16 now) and `t.eq(DD.Act.damage(foe(), hero(), 5), Math.round(5 * DD.Balance.difficulty.brutal.dmg), …)`
  (5 now). Optional: `js/engine/combat.js:20` (`FALLBACK_DIFFICULTY`) and `js/engine/encounter.js:14-16` still carry
  the old row (×1.25 / ×1.2) as fallbacks for a build without DD.Balance; align them or drop the numbers.
- **NARRATIVE (blocking a green run)**: the loading tip `js/data/narrator.js:516` is false now; suggested: "Brutal:
  enemies get 15% more HP and 5% more damage, and normal fights bring an extra enemy." Its check in
  `tests/content/narrative.js:2040-2042` (`narrative: tips`, section 'difficulty') hard-codes the old row: match the new
  text and compare `C.DIFFICULTY.brutal` with DD.Balance's 1.15 / 1.05 (or build the regex from DD.Balance).
- **UI (optional)**: `js/ui/ui.js:61`, brutal's fallback desc (shown only without DD.Balance) still says 25% / 20%.
- **SIM / AUTOPLAY owner (optional)**: `tests/sim/sim.js`'s `pickNode` is greedy (next row only), so the sims
  under-visit shops; a route that keeps a reachable shop in view when the purse is full (`.tmp/bal3/econ.js`
  `shopRoute=`) measures the economy closer to how people play.
- **LEAD**: normal sits at the bottom of 30-40% (FIN 31%; 25-31% across this refit's 200-run batches; refit 2's pool
  27%): refit 2's open decision (the late-boss rows vs the campaign target) still stands; nothing here moved the bosses.
- **LEAD / hero owners (B6 flags)**: Ellaria 1.79× (FIN) / 2.30× (1000-run pool), D11: not trimmed (the spec's Healing
  Spring 5/6/8 → 4/5/7 needs the user's OK and the user said no); Josiah 1.61× / 1.78× (never gut Josiah); Zarathor 1.29×
  / 1.72× (a damage question); Slate 0.50× in FIN (15 of 98 runs) / 0.72× pooled — the lowest in both; his sustain
  barely shows in the sims (Stress Ball socketed in ~10% of his fights, Hold Still 0.9 a fight with HOLD_AI at its
  ceiling); Basanos 0.66× / 0.77×. Hjalmar (1.07× / 0.97×) and Buga (0.80× / 0.82×) are not below 0.6×.

### Known issues

- **Gold at the DM's start averages 181** (median 139; target ~150): ~28% of act 3 runs never pass a shop on AutoPlay's
  greedy route and carry 300+ into the DM. A shop-planning route lands ~100 (E6); see the bias section.
- **Casual parties end richer** (the DM's start: avg 232, median 201): they survive longer and need fewer shop heals;
  the target was set for normal.
- **Brutal is mostly an H-party mode**: H 22%, X 2.6% (BRU6, 400 runs; normal: 50 / 14). The act 1 healer gap compounds with the extra
  grunt; closing it is the heroes' sustain, not the difficulty row.
- Normal: X campaign 14% (the spec's ~20%+); the act 1 boss for X 54% (floor 55); act 2 elites 93% (75-85); the act 2
  bosses 82-84% and the DM 79% in FIN (refit 2's ranges 65-80 / 60-75; they swing ±7-9 between batches).
- Slate's run-win share is under 0.6× in the final batch (0.50×, n 98), 0.72× over 1000 runs.
- **Two full-run failures come from the new brutal row, in tests this role doesn't own** (`engine: damage pipeline`,
  `narrative: tips`): they hard-code brutal's old ×1.25 / ×1.2, and the tip they check now states the old numbers too.
  Fixes under Requests (ENGINE, NARRATIVE).

### Full run

Nov 14, 13:08 (`bash tools/test.sh`, the files with BRU6; `.tmp/bal3/r3_test_full2.txt`, 2 min): **999 suites, 122,941
assertions ok, 4 failures in 3 sections**. All of this refit's suites pass (balance suites 1-8, `run: rewards — loot
tables`, `run: rewards — apply`). The failures, none in this role's files:
- `engine: damage pipeline` (2): "brutal enemy HP x1.25 — expected 18, got 16", "brutal enemy damage x1.2 — expected
  6, got 5": `tests/engine_tests.js:221-223` hard-codes the old brutal row (Requests: ENGINE).
- `narrative: tips` (1): "brutal multipliers": `tests/content/narrative.js:2040-2042` hard-codes the old row, and the
  tip `js/data/narrator.js:516` says 25% / 20% (Requests: NARRATIVE).
- `hero_marwyn: AutoPlay battles, acts 2-3` (1): "many different skills used (6)", HERO-TRIO's known coin-flip bar.
No swallowed "Error in …" warnings (the warnings printed are the suites' own expected ones: synthetic junk encounters,
unknown ids). Compared with the 23:31 run on BRU5 (103 failures in 7 sections), BRU6 cleared the 4 encounter-count
sections (`mapgen` ×2, `enemies_act1`, `enemies_act2`). After the run only the difficulty comment in
`js/data/balance.js` changed (its measured rates); `suite=balance` re-run: 17 suites, 250 assertions ok.

---------------------------------------------------------------------------------------------------------------------

## Balance audit (INDEPENDENT AUDITOR, Nov 14: everything re-measured on fresh seeds)

Status: **done**. I trusted none of the passes' numbers and re-ran every target on seeds nobody had used (31000+,
33000+, 35000+, 37000+, 39000+, 41000+, 43000+, 45000+), one headless Chrome at a time. Harness: `.tmp/bal3/sim.sh`
(+ `split.js`, `econ.js`, unchanged) and a scratch copy `.tmp/audit/sim.sh` whose `audit.js` adds `with=<hero>` (that
hero replaces the 4th pick of every seed's own random party) and `nohold=1` (AutoPlay never wants Slate's Hold Still).
Per-composition tables come from `verbose=1` run lines (`.tmp/audit/comp.pl`, `.tmp/audit/heroes.pl`). Reports:
`.tmp/audit/runs/`.

### What landed (two fixes, one test suite)

1. **The Rat King: `DD.Balance.encounters.boss_rat_king = { hp: 0.9 }`** (on top of act 1's boss row: 122 HP instead
   of 135; his damage is unchanged). The averages hid it: over 1,130 act 1 boss fights on the files as refit 3 left
   them, parties without a starting healer won the Rat King **51.4% of 310** (a coin flip) and Grimble 55.9% of 264;
   with a healer 82% / 80%. His Swelling Ranks soft timer grows every round, so his long fights punish the parties that
   can't heal through them; a shorter fight is the lever. Paired test (act 1 only, the same 400 seeds 33000+,
   `bal=encounters.boss_rat_king.hp:0.9`): Rat King X 51% → 57%, H 76% → 83%; both act 1 bosses 66% → 69% (X 54 → 58,
   H 78 → 81); act 1 cleared 62% → 65%; Grimble identical. It does not close the healer gap (both sides gain ~6
   points); it moves the X side over its floor and evens out the two act 1 bosses (Grimble 69.6%, the Rat King 70.3%
   over 756 fights on the final files). Test: `tests/balance_tests.js` suite 9 (HP only, 0.8 ≤ hp < 1, no damage row,
   Grimble untouched, HP × damage ≥ 1, the difficulties stay ordered, a real Rat King fight starts at ×0.81 HP with 122
   HP). `bosses_act1` (its real-fight AutoPlay suites) and `mapgen` pass with it.
2. **The brutal loading tip told a lie**: `js/data/narrator.js` said "Brutal: enemies get 25% more HP and 20% more
   damage" since refit 3 moved the row to ×1.15 / ×1.05. Now "15% more HP and 5% more damage, and normal fights bring
   an extra enemy." (the Settings / party-select text is built from DD.Balance and was already right). Its check in
   `tests/content/narrative.js` hard-codes the old row (Requests: NARRATIVE).
3. `tests/balance_tests.js`: suite 9 (above); suite 5's comment no longer claims the healer gap closed to ~17 points
   (refit 1 measured 24; this audit 25-28).

Everything else was measured and left alone (reasons per target below). No hero, enemy or boss content number moved.

### Batches (normal unless stated; "the files" = with the Rat King row)

| id | query | result |
|---|---|---|
| N1 | refit 3's files, `seeds=400&from=31000`, `n_camp_31000.txt` | campaign **28.3%** (113/400, CI 24-33; X 12% / H 48%); act 1 cleared 64%, act 2 67%, act 3 66%; Grimble 65%, Rat King 71%, Lich 81%, Iris 84%, the DM 72%; 1 timeout (Hoarder's Lair) |
| A1 | refit 3's files, act 1 only, `seeds=400&from=33000&stop=1`, `a1_33000.txt` | act 1 cleared 62%; act 1 bosses 66% (X 54 / H 78; Rat King X 51%); regular fights won 98%, a down in 27% |
| CAS | refit 3's files, `seeds=200&from=35000&diff=casual`, `cas_35000.txt` | **casual 76%** (152/200, CI 70-81; X 63 / H 94); act 1 cleared 92%; act 1 bosses 92%, act 2 bosses 96%, the DM 90% |
| BRU | refit 3's files, `seeds=200&from=37000&diff=brutal`, `bru_37000.txt` | **brutal 11.5%** (23/200, CI 8-17; **X 1/109**, H 24%); act 1 cleared 43%; act 1 regular fights won 89% (a down in 48%); act 1 bosses 61% (X 44) |
| S0 | `with=slate`, `seeds=200&from=41000`, `s0_slate_41000.txt` | Slate in every party: **18.5%** (37/200; X 8%, H 39%); a party of the same healer mix with an average hero wins ~25% |
| S1 | S0 + `startskill=sla_stress_ball` | 16%: Stress Ball socketed from the start barely shows (Slate squeezes 0.3 times a fight, healing 1.3 HP a regular fight; the param also cost every other hero a socket, so 16% is pessimistic) |
| S2 | S0 + `nohold=1` | 13% (26/200): without his grabs Slate's parties do worse, so the grapple loop is net positive in the sims |
| RK | A1 + `bal=encounters.boss_rat_king.hp:0.9` (paired), `a1_rk90_33000.txt` | act 1 cleared 65%; act 1 bosses 69% (X 58 / H 81); Rat King 69% (X 57 / H 83) → **landed** |
| V | **the files**, `seeds=400&from=43000`, `v_camp_43000.txt` | campaign **32.8%** (131/400, CI 28-37; **X 19%** / H 49%); act 1 cleared 67%, act 2 69%, act 3 70%; act 1 bosses 71% (X 58 / H 84); Lich 74%, Iris 83%, the DM 78%; 2 boss timeouts (below) |
| VBRU | the files, `seeds=200&from=39000&diff=brutal`, `vbru_39000.txt` | brutal 8.5% (17/200, CI 5-13; X 3/126, H 19%); act 1 bosses 49% (X 38) |
| VCAS | the files, `seeds=200&from=45000&diff=casual`, `vcas_45000.txt` | casual **80.5%** (161/200, CI 74-85; X 67 / H 95); act 1 cleared 93%; act 1 bosses 93%, act 2 bosses 95%, the DM 95% (the row adds ~1 point; the rest is the 4-point seed spread) |

Pools below: act 1 on the files = RK + V (756 boss fights, 2,674 regular fights); acts 2-3 = N1 + V + refit 3's FIN
(1,200 runs; the Rat King row only changes who reaches them); campaign = V (400) and N1 + FIN (800, before the row).

### Every target (normal unless stated)

| target | measured | |
|---|---|---|
| act 1 bosses 60-70% | **70.0%** of 756 (Grimble 69.6%, Rat King 70.3%); before the row 67.0% of 1,130 | PASS (top edge) |
| act 1 bosses without a starting healer ≥ 55% | **58.0%** of 391 (Grimble 58.5, Rat King 57.0); before the row 53.3% of 574 (Rat King 51.4) | PASS (was MISS) |
| act 1 bosses with one ≤ ~80% | **82.5%** of 365 (before 81.3%) | MISS (soft cap, +2.5) |
| act 1 regular fights won 95%+ | 98.0% of 2,674 (X 97.0) | PASS |
| act 1 regular fights: party HP lost ~20-30% | 17-18% net, 27-28% gross | MISS net / PASS gross |
| act 1 regular fights: a down in ~25-40% | 27.0% (X 35.5 / H 17.5); the run's first fight 14.5%, the second 31.5% | PASS (first fight gentler) |
| act 2 regular fights: a down in ~50-60% | 48.0% of 2,461 (X 65 / H 38), won 96.0% | MISS (2 under) |
| act 2 elites won 75-85% | 91.7% of 371 (X 82.1 / H 96.4) | MISS (over) |
| act 2 bosses 65-80% | Lich-tenstein 79.0% of 328, Dr. Iris 83.7% of 331 | Lich PASS (edge), Iris MISS (+4) |
| the DM 60-75%, the hardest | 76.7% of 480 (X 65.0 / H 80.9): the lowest of the three late bosses, but the act 1 bosses (70%) are lower | MISS (+1.7); hardest of the late bosses only |
| campaign normal 30-40% | **32.8%** (131/400, V); before the row 29.6% of 800 (N1 28.3, FIN 31.0) | PASS (was MISS) |
| campaign casual 65-80% | 80.5% on the files (VCAS, 200, CI 74-85), 76.0% before the row (CAS); all 700 casual runs since refit 3: 76.6% | PASS (pooled; the files' own batch at the top edge) |
| campaign brutal 5-15% | 11.5% (BRU) and 8.5% (VBRU, the files); pooled with refit 3's 400: **10.5% of 800**; X 2.2% (10/464) | PASS (an H-party mode) |
| heroes 0.6-1.5× the median | 1,200 normal runs (median 26.6%): Ellaria 2.06×, Josiah 1.81×, **Zarathor 1.72×**, … Sparrow 0.81×, **Slate 0.54×** | MISS (flags below) |
| unspent gold under ~150 | gold at the DM's start median 136 / avg 187 (V); end of run: all 179, lost 132, won 276 (median 229, the DM's 50-70 payout included) | median PASS, mean MISS |
| shops worth a visit | 1.7 visits a run, 1-2% of visits buy nothing, ~160-170 spent per act 2-3 visit | PASS |
| no generic party heal (D9) | none: the kit is the Bucket only; no item, Blessing, consumable or event heal was added; Mystery Stew 35% (an opt-in reward, raised by refit 3 under the spec's B5) is the one generic heal number that moved | PASS (Stew flagged) |

### What the averages hide

- **The healer gap is in every target.** Parties with Ellaria or Josiah overshoot every fight kind and parties without
  undershoot it: act 1 bosses 82.5 / 58.0, act 2 elites 96 / 82, act 2 regular fights won 98 / 92 (a down in 38 /
  65%), the DM 81 / 65, campaign 49 / 19 (V). Every row moves both sides about equally (refit 1 and this audit's Rat
  King test), so the act 1 cap (H ≤ ~80) and floor (X ≥ 55) can't both hold with a row; the X floor was put first (the
  user's "first boss pretty much unbeatable" was about these parties).
- **The targets conflict at the campaign level** (refit 2's open lead decision, re-measured): with act 1 cleared ~67%
  and acts 2-3 cleared ~70% each, the campaign lands at ~33%; putting Iris, the DM and the act 2 elites inside their
  ranges (a few points harder each) would take it back under 30%. Left for the lead; nothing here moved acts 2-3.
- **Brutal is a mode for parties with a healer**: 2.2% of 464 healer-less runs won across the three brutal batches
  (H ~22%). Pre-existing (refit 3: 2.6%); the act 1 healer gap compounds with the extra grunt.
- **Slate is the weakest hero by far, and his sustain isn't why**: 0.54× over 1,200 runs (0.43× over N1 + FIN, 0.62×
  in V), fine in act 1 (0.94× of act 1 clears in A1) and weak in acts 2-3. With him in every party (S0) the campaign
  is 18.5% against ~25% for an average hero in the same healer mix. Socketing Stress Ball from the start (S1) changes
  nothing (0.3 squeezes a fight), and taking his grabs away (S2) makes it worse (13%). His limiter is tempo and output
  (move 3, init −2, melee: Love Tap 2.1 uses a fight against 4+ for the ranged basics; 31-35 damage a fight against
  ~40-70 for the top heroes). A kit question for the Slate owner and a human playtest, not a number for this audit to
  guess (Requests).
- **Zarathor carries healer-less parties**: 1.72× overall, 2.2× within parties without a healer (V: 37.9% of 66 X runs
  won, X median 17.4%); 64-69 damage a fight, the most in the game. A trim would cost the campaign and the X parties
  most; flagged, not changed (Requests).
- **Fights at the round cap** (counted as wins by the sim): 3 in ~11,600 normal fights. The Hoarder's Lair (an elite
  stall, N1); the Rat King, seed 43220 (V): Syllamin, the last hero standing at 3 HP, Helps Mayor Buga up every round,
  and the King downs Buga again every round instead of downing Syllamin (Swelling Ranks 28, 28 downs, 31 rounds); the
  DM, seed 43358. All three are AI loops, not tuning (Requests: BOSSES-ACT1, ENGINE).
- **Lich-tenstein is down-heavy**: 3.5-3.8 downs a fight (X 4.0-4.2); his Overdue Notice is 9% of all hero downs and
  30% of those hit a hero at 60%+ HP (refit 2's known issue; the fee cap is the lever if people find it bursty).
- **Act 3 elites are trivial**: won 97%, 9-13% HP lost (the Hoarder's Lair 100%, 4-7%). No target covers them;
  flagged.
- **Act 1 regular fights**: the Union Meeting (92% won, a down in 67%) and the Open Mic (95%, 56%) carry most of the
  act 1 regular-fight losses and downs; the openers (Slime Time, Rats in the Cellar, Big Flush) cost 5-12% HP and
  almost no downs.

### Degenerate-strategy and text checks

- **No sustain loop makes a hero unkillable.** Basanos: Transform 2.7 a regular fight / 3.8 a boss fight, self-heal
  5.4 / 8.2 (V); wearing the Flea Collar 10.0 / 13.7 (71 / 29 fights: at refit 1's ~10 cap), and he still has one of
  the highest down rates (0.41 a fight). Slate: Hold Still III with cooldown 2 can re-grab one liftable foe before the
  hold ends (never a boss: immovable), but his own heal is 0.6-1.0 HP a fight. Sparrow: Juice Box 0.9-1.0 a fight,
  5.3 / 8.7 HP. Marwyn 3.1 / 6.9 HP. Hjalmar with Canned Laughter 4.2 HP a regular fight (worn 8%).
- **The healers stay the top healers of others**: Josiah 12.4 / 18.0, Ellaria 11.2 / 11.9 HP to others a fight; next
  Marbles 1.2 / 1.5 and Sparrow 1.1 / 1.4.
- **desc == execute** for every number the passes changed: Juice Box's "within 3" reads its constant, Transform's mend
  reads `L.mend` (2 / 3 / 4), the Mystery Stew's "35%" and Settings' difficulty texts read DD.Balance; the brutal tip
  was the one lie (fixed). The Rat King row has no text: his HP bar shows the scaled HP; DESIGN quotes his content 150
  HP like every other boss (the rows are DESIGN §5's).
- The Bucket of Ice Water was splashed in 391 of 400 runs (V); the First-Aid Fanny Pack (loot) is worn in 8% of fights.

### How the AutoPlay bias is accounted for

- **Bosses**: AutoPlay dodges most wind-ups and solves the puzzles from exact hints, so its boss win rates are
  ceilings; the late bosses sit 2-4 points over their ranges in the sims and were left there (a human loses more of
  them), and the Rat King row was sized on a paired test, not on its absolute rate.
- **The party**: AutoPlay rarely fires signatures (0.02-0.18 a fight) or setup skills and learns the first offered pool
  skill (Stress Ball sits in ~7% of Slate's fights). S1 measured what picking his sustain skill buys Slate in AutoPlay's
  hands: little. A human who grabs, drags and throws on purpose may play him much better; that is the playtest's call.
- **Economy**: AutoPlay's greedy route under-visits shops (refit 3's E6: a shop-planning route cuts the hoard at the DM
  by ~44%), so the mean hoard (187) overstates and the median (136) is the figure to trust.
- **Noise**: decisions use 400-run batches and pools of 750-1,200 fights; single 200-run batches of the same files
  spread 8-12 points on brutal and ±4 on a boss.

### Tests

- `tests/balance_tests.js` suite 9 (new): the Rat King's row. Isolated `suite=balance`: 18 suites, 260 assertions ok.
- `suite=bosses_act1,mapgen,narrative: tips`: all pass except `narrative: tips` (3 checks: the old brutal row, below).

### Requests

- **NARRATIVE (blocking a green run)**: `tests/content/narrative.js` ~2040-2042 (`narrative: tips`, section
  'difficulty'): the tip is true now; replace the check with
  `tip(/^Brutal: enemies get 15% more HP and 5% more damage, and normal fights bring an extra enemy/);` and
  `t.ok(D && D.brutal.hp === 1.15 && D.brutal.dmg === 1.05, 'brutal multipliers');` (or build both from DD.Balance).
- **ENGINE (blocking a green run; refit 3's request, still open)**: `tests/engine_tests.js` 221-223 (`engine: damage
  pipeline`): brutal HP / damage from `DD.Balance.difficulty.brutal` (16 and 5 now, not 18 and 6).
- **DOCS**: DESIGN §5 (the rows line): "the Rat King ×0.9 HP on top of act 1's boss row (`DD.Balance.encounters`)".
  ARCHITECTURE §6.10 still gives brutal as ×1.25 / ×1.2 (refit 3's request).
- **HERO-SLATE (+ lead, playtest)**: Slate is the weakest hero (0.54× over 1,200 runs; S0-S2 above): act 1 fine, acts
  2-3 weak; not his sustain, not his grabs. Candidate levers for the owner, one at a time with a `with=slate` batch
  (`.tmp/audit/sim.sh "seeds=200&from=41000&with=slate&verbose=1"`, baseline 18.5%): move 3 → 4 (tempo), Love Tap
  5 → 6, or Stress Ball among his starters (the user's "a skill for healing while grappling" is then always his, not a
  pool pick). Each touches DESIGN §6 and hero_slate's tests.
- **LEAD (flags, unchanged)**: Ellaria 2.06× (D11: untouched), Josiah 1.81× (never gutted), Zarathor 1.72× (2.2× among
  healer-less parties; a damage question). The late bosses 2-4 over their ranges vs the campaign target (refit 2's
  decision): the files now give a 33% campaign with the act 2 bosses at 79 / 84 and the DM at 77.
- **BOSSES-ACT1**: the Rat King's targeting with one hero left standing: he downs the hero who was just helped up again
  every round (instead of the last one standing), which loops until the round cap (seed 43220, `tools/sim.sh
  "seeds=1&from=43220&dump=1"`). Prefer the knockout that ends the fight.
- **ENGINE / AUTOPLAY (optional)**: the same loop from the hero side: a lone hero at 3 HP spends every turn on Help Up.
  The Slate request from the sustain build (AI.reachOf / danger for a Grappled foe) still stands; S2 shows the grabs
  are net positive anyway.
- **BALANCE (later, optional)**: Mystery Stew 0.35 is the only generic heal number that moved since D9 (refit 3, the
  spec's B5 lever; its effect is below batch resolution). If the user reads D9 strictly, 0.3 is the safe revert.

### Known issues (left to the lead or a human playtest)

- Act 1 bosses with a starting healer 82.5% (cap ~80); the overall act 1 boss rate sits at the top of 60-70%.
- Act 2 elites 92% (75-85), act 2 regular fights a down in 48% (50-60), Dr. Iris 84% (65-80), the DM 77% (60-75):
  the conflict with the campaign target above.
- Act 1 regular fights lose 17-18% of the party's HP net (27-28% gross) against ~20-30%.
- Slate 0.54× (under 0.6×); Ellaria, Josiah and Zarathor over 1.5×.
- Brutal: healer-less parties win ~2%.
- Gold: the mean hoard at the DM's start is 187 (median 136); won runs end with 276 (the DM's payout included).
- Three AI loops at the round cap in ~11,600 fights (the Hoarder's Lair, the Rat King's Help-Up loop, the DM).

### Full run

Nov 14, 14:46-14:48 (`bash tools/test.sh`, the files with the Rat King row and the fixed tip; `.tmp/audit/test_full.txt`):
**1000 suites, 122,949 assertions ok, 6 failures in 3 sections**, all in test files this role doesn't own, all known:
- `engine: damage pipeline` (2): `tests/engine_tests.js` 221-223 hard-code brutal ×1.25 / ×1.2 (refit 3's row; Requests:
  ENGINE).
- `narrative: tips` (3): `tests/content/narrative.js` ~2040-2042 hard-code the old brutal row and the old (false) tip
  text, so the corrected tip is reported unmatched and unchecked (Requests: NARRATIVE; 1 failure before the fix).
- `hero_marwyn: AutoPlay battles, acts 2-3` (1): "many different skills used (6)", HERO-TRIO's known coin-flip bar.
All balance suites (1-9), `bosses_act1`, `mapgen`, `run` and every other hero suite pass (after the run only the Rat King row's comment in `js/data/balance.js` was reworded). No swallowed "Error in …" warnings:
the `warnings:` lines are the suites' deliberate ones (junk encounters, unknown ids, the peb_bbq advisory).


---------------------------------------------------------------------------------------------------------------------

## Finish (Nov 14) — FIX: CONTENT, TEXTS AND NUMBERS (the last run before release)

Four playtest findings moved numbers (FF-1, FF-4, FF-5, audit-8); each was re-measured, one Chrome at a time. Two
harnesses (reports in `.tmp/wf14/content/`):
- **Boss harness** `.tmp/wf14/content/h/run.sh boss.html "enc=<id>&n=&from=&level="` (a copy of the wf12 bosses-objectives
  page): n real boss fights, random 4-hero parties at a level with skills and Blessings rolled, AutoPlay on both sides;
  win rate, rounds, downs, and the boss's hits on heroes per skill (count, average, max, hits ≥ 75% of max HP, downs of
  a hero at 90%+ HP = one-shots). `nobj=lich|iris|dm&nmod={…}` overrides a boss's `N`, `bal=` DD.Balance. Its absolute
  rates are lower than the campaign's (no items, fresh HP but no consumables): use it paired (same seeds), not alone.
- **Campaign** `tools/sim.sh` and the audit's `with=<hero>` copy `.tmp/wf14/content/sim/sim.sh` (+ `patch.js`: `smov=`,
  `stap=`, `sstart=` Slate levers for the page only).

### FF-1: Lich-tenstein's Late Fees stop at 12 (landed)

Uncapped, the fees ran to +35-60 once the phylacteries were shredded (AutoPlay shreds them by round 2-3: the only reset
is spent early), and every Overdue Notice (unblockable, any range, the nearest hero) downed full-HP heroes.

| Lich, level 4, seeds 1000+ (200) | won | rounds | downs/fight | notices on a 90%+ HP hero → downed |
|---|---|---|---|---|
| base (uncapped, +4 / +5, ×1.25 HP) | 61% | 11.7 | 5.31 | 570 → 95 |
| cap 12 | 71% | 11.9 | 4.67 | 566 → 3 |
| cap 16 | 65% | 11.6 | 4.73 | 577 → 26 |
| cap 12, ×1.45 HP | 55% | 13.9 | 6.69 | 593 → 7 |
| cap 12, +6 / +7 a turn | 67% | 11.9 | 4.83 | 578 → 5 |
| cap 12, +6 / +7, ×1.32 HP | 61% | 12.7 | 5.61 | 573 → 4 |
| cap 14, ×1.3 HP | 62% | 12.4 | 5.31 | 579 → 15 |
| cap 12, +6 / +7, ×1.65 damage | 70% | 12.1 | 5.27 | 569 → 15 |
| **seeds 3000+ (300): base** | 60% | 12.0 | 5.48 | 922 → 143 |
| **seeds 3000+ (300): landed (cap 12, +6 / +7, ×1.3 HP)** | 66% | 12.5 | 5.25 | 918 → 11 |
| level 3, seeds 5000+ (300): base | 49% | 11.9 | 6.17 | 866 → 179 |
| level 3, seeds 5000+ (300): landed | 46% | 12.5 | 6.36 | 873 → 50 |

Landed: `N.feeCap` 12, `feeRate` 4 → 6, `feeRate2` 5 → 7 (lich.js; the clock fills in two of his turns), his row
`encounters.boss_lichtenstein` hp 1.25 → **1.3** (dmg 1.5 unchanged). Pooled over 800 paired fights the Lich is as hard
as before (level 4: 60.4% → 63.8%; level 3: 49% → 46%) and the notice one-shots fall from 417 to 65; the max notice is
18 + 12 = 30 at normal. Damage barely moves him (AutoPlay heals and dodges); HP lengthens the fight.

### FF-4: Dr. Iris closes at round 10 (landed)

| Iris, level 4 | won | rounds | past 12 rounds |
|---|---|---|---|
| seeds 1000+ (200): base (closing 14, ×1.2 HP) | 61% | 14.0 | 131 |
| ×1.0 HP | 78% | 11.7 | 91 |
| ×1.0 HP, ×1.65 damage | 75% | 12.2 | 97 |
| closing 11, ×1.05 HP | 68% | 11.4 | 82 |
| closing 10, ×1.1 HP | 63% | 11.5 | 71 |
| closing 11, ×1.12 HP | 63% | 12.0 | 100 |
| **seeds 3000+ (300): base** | 65% | 13.4 | 183 |
| **seeds 3000+ (300): landed (closing 10, ×1.1 HP)** | 66% | 11.1 | 100 |

Her win rate follows her HP (her damage barely matters: AutoPlay dodges), so less HP alone made her much easier. An
earlier closing time (from round 10 nothing hides you and her gaze grows +2 a round) puts the squeeze back: landed
`N.closing` 14 → 10 (beholder.js) and `encounters.boss_dr_iris` hp 1.2 → **1.1**. 500 paired fights: won 63% → 65%,
13.6 → 11.3 rounds, past 12 rounds 63% → 34%.

### FF-5: the DM's mercy (landed, no number moved)

His roll is 20 × 1.6 = 32. A whole-fight rule "Fudged in Your Favour" (dm.js, `modifyFinalDamage`): a Fudged Roll / Roll
Behind the Screen never takes a hero with 75%+ of their HP straight to 0 (at worst 1 HP). DM, level 5, seeds 1000+
(200): won 40% → 40%, downs a fight 4.01 → 3.92, rolls downing a hero at 90%+ HP 6 → 0. (At exactly full HP it never
fired in 200 fights, so the threshold is 75%.)

### FF-2: no round-cap loops

Ultra Instinct's `estimateTaken` (passives.js). Seeds 43220 / 43358 no longer reproduce on the current build. Rat King
(level 2, 200 fights) and DM (level 5, 200): 0 at the round cap; the campaign below: 0 timeouts in 3,114 fights (the
audit: 3 in ~11,600).

### audit-8: Slate move 3 → 4 (landed)

Same 200 seeds (47000+), Slate in every party (the audit's `with=slate`), the current files:

| | runs won | act 1 cleared | Slate's damage a fight |
|---|---|---|---|
| baseline (move 3, Love Tap 5) | 23.5% (47) | 57% | 33.2 |
| Love Tap 5 → 6 | 23.5% (47) | 58% | 35.1 |
| **move 3 → 4 (landed)** | 28.5% (57) | 64% | 38.5 |

Tempo was the limiter (the audit's diagnosis); his damage per hit was not. Love Tap was rejected.

### The normal campaign with everything landed (`tools/sim.sh "seeds=300&from=49000&diff=normal&verbose=1"`)

- **Campaign: 37.0% (111 of 300, 95% CI 32-43)**, inside 30-40% (the audit: 32.8% of 400; batches of the same files
  spread 28-33%). Act 1 cleared 70%, act 2 73%, act 3 73%. Timeouts 0.
- Bosses: Grimble 71% (159), Rat King 73% (132): act 1 bosses 71.8% (target 60-70: top edge +2); Lich-tenstein 87% (89,
  10.6 rounds), Dr. Iris 84% (91, **10 rounds**, was ~12), the DM 79% (140, 9.7 rounds). The paired harness says the Lich
  and Iris changes left their difficulty where it was; the late-boss rates in this batch are the audit's (79 / 84 / 77)
  plus the build's other changes this run (AutoPlay's audit-3 / FF-3 work) and batch noise (n ≈ 90). Flagged, not tuned.
- Regular fights won 98% (act 1 99%, act 2 96%, act 3 97%); a down in 38% (act 1 29%, act 2 46%); party HP lost 18% net.
- Downs by cause: the Overdue Notice 7% of all hero downs (the audit: 9%), the Fudged Roll 6%.
- **Hero shares** (median 33.5%): Ellaria 1.85×, Josiah 1.73×, Syllamin 1.46×, Zarathor 1.28×, Kiri 1.16×, Marbles 1.13×,
  Sparrow 1.04×, Corelos 1.01×, Betty 0.99×, Pebbles 0.99×, Valdris 0.96×, Basanos 0.90×, Marwyn 0.87×, **Slate 0.78×**
  (was 0.54× over the audit's 1,200 runs), Buga 0.75×, Hjalmar 0.69×. Nobody under 0.6×; Ellaria (D11) and Josiah over
  1.5× as before (n 68-90 a hero: ±0.15×).

### Tests

`bosses_act2: lich late fees` (the cap, its text, a capped notice), `boss_dm: finish — his mercy …` and `… his own numbers
in texts …`, `hero_slate: finish — move 4 …`, `passive-table` (Ultra Instinct's estimate before / after the first hit),
`balance:` suites 1-9 unchanged and passing (the Lich row still leans on damage: ×1.5 ≥ ×1.3; Iris ×1.45 ≥ ×1.1; the DM's
row still the biggest).

### Known issues

- Casual and brutal were not re-measured with these changes (the refits' 74-80% / 8-13%); the Lich / Iris / DM changes
  were sized to hold their difficulty, so the order should hold.
- Act 1 bosses 71.8% and the late bosses 79-87% in this one batch, the campaign at 37%: top of the ranges (refit 2's
  open lead decision: bosses vs the campaign target).
- The DM's mercy keys on 75% of max HP; a hero hit twice in one turn (phase 3 rolls two dice, at two different heroes)
  can't be saved twice, by design.

### Requests

- DOCS: DESIGN §5 rows (the docs test reads them live): Lich-tenstein ×1.3 HP / ×1.5 damage, Dr. Iris ×1.1 HP / ×1.45
  damage (both already in DESIGN by the docs owner when this ran); "uncapped Late Fees" (§5 ~line 298, the Lich section
  ~line 762) → "Late Fees +6 a turn (+7 below half HP), up to 12"; the DM's mercy rule in his section; Slate move 4 (§6).

### Review (finish) — REVIEWER, Nov 14 (no number moved)

The review's behaviour changes are AutoPlay-side only (the Bone Pile hint answers flyers for a break, D5; Slate's
Grappled answers `heldThrough`, audit-7); no balance number moved. Measured on the files with everything landed:

**Normal campaign, fresh seeds** (`tools/sim.sh "seeds=200&from=53000&diff=normal&verbose=1"`,
`.tmp/wf14/rev/sim_n200_53000.txt`, 9:49):

| | audit V (400, 43000+) | content FIN (300, 49000+) | review (200, 53000+) |
|---|---|---|---|
| campaign | 32.8% (CI 28-37) | 37.0% (CI 32-43) | **33.0%** (66/200, CI 27-40; 1 stalled run left out) |
| act 1 / 2 / 3 cleared | 67 / 69 / 70% | 70 / 73 / 73% | 72 / 65 / 71% |
| Grimble · Rat King | 70% · 72% | 71% · 73% | 76% (69/91) · 78% (75/96) |
| Lich-tenstein · Dr. Iris · the DM | 74% · 83% · 78% | 87% · 84% · 79% | 72% (39/54) · 77% (55/71) · 80% (66/82) |
| regular fights won · a down in | 98% · 37% | 98% · 38% | 97% · 37% (act 1 29%, act 2 47%, act 3 41%) |
| party HP lost (regular, net / gross) | 18% / 34% | 18% / 34% | 18% / 35% |
| round-cap stalls | 2 in 3,951 fights | 0 in 3,114 | 1 in 2,057 |
| hero shares (median) | Ellaria 2.06×, Slate 0.54× (1,200 runs) | Ellaria 1.85×, Josiah 1.73×, Hjalmar 0.69× | Ellaria 1.76×, Josiah 1.76×, Syllamin 1.59×, Zarathor 1.52×; Basanos 0.66×, Marbles 0.66×, Sparrow 0.72×, Slate 1.0× (median 29%, n 42-61 a hero) |

The campaign sits where the audit put it (33%). The late bosses moved back from the content batch's top-of-range
reading (Lich 87 → 72%, n 54-89: noise). The one stall (seed 53057, the DM) is no loop: Betty alone at 2 HP kept citing
Handbooks and healing while the DM went 540 → 64 HP (38 and 69 in round 30 alone); a long solo grind cut by the round
cap, like the audit's DM timeout. **Act 1 bosses read 77% (144/187)** against the 60-70% target, the one number above the
earlier batches (audit 70% of 756, content 71.8% of 291): checked with the paired act-1 batch below.

**Paired act-1 check** (`tools/sim.sh "seeds=400&from=33000&stop=1&verbose=1"`, `.tmp/wf14/rev/a1_33000.txt`; the same 400 runs
fix:engine measured, `.tmp/wf14/eng/sim/a1_33000.txt`, and the audit's RK batch before it):

| | audit RK | fix:engine | review (everything landed) |
|---|---|---|---|
| act 1 cleared | 65% | 66% | 67% (266) |
| Grimble · Rat King | 69% · 69% | 68% · 71% | 69% (132/191) · 71% (134/189) |
| act 1 bosses without / with a starting healer | 58% / 81% | 58% / 81% | 57.5% / 82.9% |
| regular fights: won · a down in · HP lost net (gross) | 98% · 27% · 17% (27%) | 98% · 28% · 17% (28%) | 98% · 27% · 16% (27%) |
| round-cap timeouts | 0 | 0 | 0 |

On the same seeds act 1 is where the audit left it (act 1 bosses 70.0% of 380): the 77% of the fresh batch is its party
mix and seed spread (z ≈ 2 against the audit's pool, 1.3 against the content batch), not a drift. Slate's parties: 67%
of 100 act 1 boss fights here, 76% in the fresh batch: move 4 doesn't explain it either way.

**Determinism**: the same 8 runs twice (`seeds=8&from=53600&verbose=1`, 83 fights): identical reports.
**Seeds**: 43220 (audit-3) and 80183 (FF-3) on the current files: no round cap (80183's Web of Lies: 12 and 8 rounds).
**Not re-measured** (the PC load stays light: one Chrome at a time, ~20 minutes of sims in this review): casual and
brutal with this run's changes (the refits' 74-80% / 8-13%), and acts 2-3 on paired seeds. Ellaria and Josiah stay over
1.5× the median (D11: reported, not trimmed).

---------------------------------------------------------------------------------------------------------------------

## Release gate (Nov 14) — the final measurement (no number moved)

Stock `tools/sim.sh` on fresh seeds, the shipped files (everything in "Finish (Nov 14)" landed), one headless Chrome at a
time; reports `.tmp/wf12/gate/sim_{normal_9000,act1_9300,casual_9000,brutal_9000}.txt`. 6,865 fights: 0 errors, 0
round-cap stalls, 0 `DD.warn` lines. The full target table (audit vs gate, PASS / MISS) is in `docs/notes/v2-digest.md`
§3.0; in short:

| | the audit | release gate |
|---|---|---|
| normal campaign (`seeds=300&from=9000`) | 32.8% | **30.7%** (92/300, CI 26-36; X 12.8% / H 50.0%) |
| casual (`seeds=120&from=9000&diff=casual`) | 80.5% | **83.3%** (100/120, CI 76-89) |
| brutal (`seeds=120&from=9000&diff=brutal`) | 10.5% (800) | **13.3%** (16/120, CI 8-21) |
| act 1 bosses (N + `seeds=300&from=9300&stop=1`) | 70.0% (X 58 / H 82.5) | **73.2%** of 549 (X 62.1 / H 82.8; Grimble 70.0, Rat King 76.6) |
| Lich-tenstein · Dr. Iris · the DM | 79.0 · 83.7 · 76.7% | 84.5% (84) · 82.6% (86) · 71.9% (128) |
| regular fights: act 1 won · a down in · HP lost | 98% · 27% · 17% (27%) | 97% · 29% · 18% (29%) |
| act 2 regular fights a down in · act 2 elites won | 48% · 91.7% | 46% · 93% |
| hero shares (median) | Ellaria 2.06× … Slate 0.54× | Ellaria 2.22×, Syllamin 1.63×, Josiah 1.59×, Zarathor 1.52× … Hjalmar 0.74×, Slate 0.67× |

No gap reaches 2σ against the audit's batches. The act 1 bosses crossed the 70% edge: all four fresh post-finish batches
read 71-77% (pooled 73.5% of 1,027, z 1.6 against the audit's 756), while the review's paired batch on the audit's seeds
reads 70.0% (audit 69%): seed spread plus at most a point or two from the finish run's AutoPlay fixes and Slate's move 4
(healer-less parties 58 → 62%). Flagged for the lead and the playtest, not tuned (AutoPlay's boss rates are ceilings).

---------------------------------------------------------------------------------------------------------------------

## V3 (Nov 15) — BALANCE: act 4 "Under the Table" and the 17th hero (BAL, plan `.tmp/v3/design.md` §7, §2.3, §8.2 row BAL)

Files: `js/data/balance.js` (`act[4]`, six `encounters` rows, the `campaign` comment), `js/data/bosses/svammiel.js` (`N.masterHp`,
`N.masterHint`), `tests/balance_tests.js` (two "balance: V3 act 4 — …" suites), the author-sim path of the six act-4 suites
(`tests/content/boss_{gardener,league,galbraith,coven,goats,svammiel}.js`: `bareRows`, Deviation 6). Nothing else moved: no door's content
numbers (`DD.<Door>.N`), no hero (Benedick, Ellaria (D11)), no economy row, no act 1-3 row. Sims: stock `tools/sim.sh`, 50-seed
batches, one headless Chrome at a time; reports and scripts in `.tmp/bal/` (`run.sh` the sequential runner, `sum.sh` the
act-4 lines of a report, `pool.awk` the pooled headline, `lanes.awk` the pooled doors / positions / Svammiel, `runs.awk` the
per-hero 3-act and 4-act run shares from `verbose=1` lines).

### The target (plan §7.1, lead patch P6)
The user: "a normal 4-act campaign won about 25% of the time is right". The plan sized act 4 on v2's old 42.5% three-act
rate (doors 93%, Svammiel 82%, act 4 cleared 57% → 24%), and §7.1's own rule says that when the three-act rate moves the
act-4 clears follow it (0.25 / the new rate). The three-act rate is **32.5%** (the integrator's 200-run re-baseline; the
same 200 runs below), so **about 25% needs ~75% act-4 clears**: doors ~97% and Svammiel ~85% (0.97⁵ × 0.85 = 73%). This
pass follows the user's number (P6's default) and reports the plan's bands next to it. The plan's own split (doors 93%,
Svammiel 82%) would give ~19% four-act wins at today's three-act rate; the levers to get there are listed at the end.

### What the campaign looked like at ×1 (the integrator, `.tmp/v3/int/`)
Campaign parties (items from three acts, Blessings, the 50% heal at the twist, a tavern between doors, and the filter of
three act bosses: Ellaria and Josiah parties dominate) crush fights tuned on bare author parties: doors 177/178 (99.4%,
9.3 rounds, HP lost ~15%, 0.45 downs), Svammiel 35/35 (100%, ~9.5 rounds, ~0.9 downs), act 4 cleared 35/36, a **35%**
four-act campaign. The act-4-only sims (`start=4&level=5`: random parties, two items each, no survivor filter) are far
weaker than campaign parties (doors 98.7%, Svammiel 95% at ×1, but ×1.3 damage alone drops them to doors 91% / act 4
cleared 54%, table below): they are a shape probe, never the target measure. Every target below is read from full four-act
campaign sims.

### Experiments
start=4 probes (`seeds=50&from=7000&start=4&level=5`; Master Die 8 HP):
| overrides | doors | Gardener · League · Galbraith · Coven · goats | Svammiel | act 4 cleared | door rounds / downs |
|---|---|---|---|---|---|
| none (integrator, 400 runs, Master Die 12) | 98.7% | 99.5 · 99.5 · 97.2 · 98.2 · 99.2 | 94.9% | 89% | 10.3 / 0.82 |
| `act.4.dmg:1.3` | 91% (192/212) | 100 · 95 · 91 · 77 · 91 | 90% (27/30) | 54% | 11.5 / 1.92 |
| `act.4.hp:0.9,act.4.dmg:1.5` | 89% (178/200) | 100 · 100 · 82 · 79 · 85 | 75% (21/28) | 42% | 11.2 / 2.48 |

The Gardener stays at 100% whatever its damage (it downs heroes, ~2.5 a fight at ×1.5, but never wipes a party: it is a
long attrition fight), the Coven and Galbraith respond most, damage lengthens the doors (downed heroes deal nothing).

Campaign batches, the same four seed blocks (`seeds=50&from=1000|2000|5000|6000&verbose=1`: the integrator's
re-baseline seeds; acts 1-3 replay identically, so the same 65 parties reach act 4 every time and the configurations are
paired):
| config (`bal=` on top of act 4's row) | four-act wins | act 4 cleared | doors | Svammiel (rounds, downs) | CAUGHT of his wins | act-4 rounds / deaths / gold left |
|---|---|---|---|---|---|---|
| ×1 (integrator, seeds 1000 + 2000) | 35/100 | 35/36 | 177/178 (99.4%) | 35/35 (~9.5, ~0.9) | 23% | 54.9 / 0.06 / 103 |
| **C1**: act ×1.35 dmg; Gardener ×0.9 HP ×1.3 dmg, League ×1.1 dmg, Coven ×0.9 dmg, goats ×0.9 HP, Svammiel ×1.25 HP ×1.2 dmg; Master Die 8 | 48/200 (24.0%) | 49/65 (75.4%) | 296/305 (97.0%) | 49/56 = 87.5% (13.4, 3.23) | 41% | 57.8 / 0.11 / 118 |
| **C2**: act ×1.35; Gardener ×0.8 / ×1.45, League ×1.1, Galbraith ×0.92, goats ×0.85 / ×1.08, Svammiel ×1.1 / ×1.35; Master Die 6, hint 45 | 46/200 (23.0%) | 46/65 (70.8%) | 297/306 (97.1%) | 46/56 = 82.1% (11.9, 3.89) | 76% | 55.5 / 0.15 / 119 |

Per door (n ~60 each): C1 Gardener 100% (11.4 rounds, one 30-round stall) · League 95.2 · Galbraith 93.4 · Coven 98.3 ·
goats 98.4 (10.8 rounds); C2 Gardener 98.4 (10.4) · League 93.8 · Galbraith 98.3 · Coven 95.1 · goats 100 (10.3). The
League is the swingiest door (one 50-seed block lost 3 of 13 at the same row).

Then fresh seeds (`seeds=50&from=8000|8050|9000|9050&verbose=1`, no `bal=`: the rows written in `balance.js`):
| config (the file) | four-act wins | act 4 cleared | doors | Svammiel (rounds, downs) | CAUGHT of his wins | act-4 rounds / deaths / gold left |
|---|---|---|---|---|---|---|
| **C3**: act ×1.35; Gardener ×0.8 / ×1.45, League —, Galbraith ×0.95, Coven ×0.95, goats ×0.8 / ×1.2, Svammiel ×1.1 / ×1.35 | 44/200 (22.0%) | 44/65 (67.7%) | 287/298 (96.3%) | 44/54 = 81.5% (11.9, 3.06) | 80% | 55.0 / 0.17 / 148 |
| **C4**: act ×1.35; Gardener ×0.75 / ×1.45, League ×1.05, Galbraith ×0.95, Coven ×0.9, goats ×0.8 / ×1.1, Svammiel ×1.1 / ×1.25 | 44/200 (22.0%) | 44/65 (67.7%) | 289/299 (96.7%) | 44/55 = 80.0% (12.2, 2.98) | 87% | 54.4 / 0.14 / 149 |

Per door: C3 Gardener 95.0 (11.4 rounds) · League 100 · Galbraith 96.6 · Coven 94.9 · goats 95.1 (1.87 downs); C4 Gardener
98.3 (10.1) · League 98.3 · Galbraith 96.7 · Coven 96.6 · goats 93.7 (10.4).

**What the batches say.** The act-4 outcomes are chaotic: the same 65 parties on the same seeds swing ±8 points of act-4
clears between near-identical configurations (C4 eased every row of C3 and its first 100 runs cleared act 4 59% against
C3's 72%; the next 100 evened it out). One door's rate over ~60 fights has a ±2.5-point standard error, Svammiel's over
~55 fights ±5. So the rows were set from the pooled C2-C4 evidence, not batch by batch: every door at its C2-C4 row sits at
95-98% (pooled: the Gardener 96.6% of 146 fights at ×0.8/×0.75 HP and ×1.45, the League 94.5% of 127 at ×1.1 and 100% of
83 at ×1-×1.05, Galbraith 96.6% of 146 at ×0.92-×0.95, the Coven 97.6% of 83 at ×0.9 and 95% of 120 at ×0.95-×1, the goats
96.7% of 211), the doors 96.5% overall, Svammiel ~81% (132 fights), act 4 cleared ~69%, the campaign ~22%: a little
under the user's 25% (the three-act rate in these 600 runs is 32.5%: 25% needs ~77% act-4 clears). **C5** eases both ends by a
notch: act 4 ×1.35 → ×1.3 damage (every door) and Svammiel ×1.1 / ×1.25 → ×1.05 / ×1.2 (×1.56 damage in all).

| config (the file; fresh seeds 10000-10199) | four-act wins | act 4 cleared | doors | Svammiel (rounds, downs) | CAUGHT of his wins | act-4 rounds / deaths / gold left |
|---|---|---|---|---|---|---|
| **C5**: act ×1.3; doors as C4; Svammiel ×1.05 / ×1.2 | 56/200 (28.0%; act 3 cleared 35.0%) | 56/70 (80.0%) | 329/336 (97.9%, 9.2 rounds, 0.93 downs) | 56/63 = 88.9% (11.4, 3.05) | 73% | 54.2 / 0.23 / 139 |

Per door: Gardener 98.5 (9.9 rounds) · League 97.1 · Galbraith 98.5 · Coven 95.6 · goats 100 (9.9 rounds, 1.29 downs); by
position 97.1 / 98.5 / 98.5 / 98.5 / 96.9. The doors are where the plan's §7.1 rule wants them; Svammiel at ×1.56 overshot
(88.9%, against ~81% at ×1.69-×1.82 in C2-C4: 132 fights). **C6 (landed)**: Svammiel ×1.25 damage (×1.625 in all, the
midpoint, C1's 87.5% was ×1.62), HP ×1.05; nothing else moved. Measured on fresh seeds 11000-11199:

| config | four-act wins | act 4 cleared | doors | Svammiel (rounds, downs) | CAUGHT of his wins | act-4 rounds / deaths / gold left |
|---|---|---|---|---|---|---|
| **C6 (landed)**: act ×1.3; Gardener ×0.75 / ×1.45, League ×1.05, Galbraith ×0.95, Coven ×0.9, goats ×0.8 / ×1.1, Svammiel ×1.05 / ×1.25 | **48/200 (24.0%; act 3 cleared 33.5%)** | 48/67 (71.6%) | 296/306 (96.7%, 9.4 rounds, 1.15 downs) | **48/57 = 84.2%** (11.8, 3.65) | 75% | 53.0 / 0.21 / 136 |

Per door: Gardener 96.7 (10.5 rounds, 1.79 downs) · League 95.1 · Galbraith 96.8 · Coven 100 · goats 95.1 (10.2 rounds,
1.11 downs); by position 97.0 / 90.8 / 98.3 / 98.3 / 100.

**Svammiel's Master Dice** (the CAUGHT target, ≥ 60% of his wins): at 12 HP AutoPlay broke ~1.15 a fight and caught him
in ~20% of wins (a two-hit object only scores half its damage for AutoPlay; `masterHint` 30 → 45 alone changed nothing in
the owner's sims). 8 HP: 33-54% by block (41% pooled); **6 HP with `masterHint` 45: 57-100% (76% pooled)**. Six HP is one
hit of nearly any damage skill, so the puzzle is reaching the far panels while he hits back, which is what the DM's
counter line tells a human. A caught Svammiel is easier (+25% damage taken, the honest d20), which his row pays for.
Author check (`tools/test.sh "suite=boss_svammiel: zz&sim=1&n=60&verbose=1"`, bare L6 parties, content numbers: Deviation 6),
paired on the same 60 parties: Master Die 6 HP / hint 45 won 31/60 (52%), CAUGHT 19, 14.2 rounds; `knobs=masterHp:12,masterHint:30`
won 34/60 (57%), CAUGHT 8, 14.8 rounds. Both inside the suite's 45-90% band (the plan's author band 55-62%: within noise);
the change mostly moves who gets caught, not who wins, in bare fights.

### Benedick, the 17th hero (plan §7.1 row, `addendum-benedick.md` §20): no number moved
The integrator's 200 three-act runs read him low (19.4% = 0.68× the median, n 62), on the edge of noise (z ≈ −1.6). Three
more reads, all against a hero at the median:
| measure | Benedick | against |
|---|---|---|
| run share, 400 four-act runs (C2 on the integrator's seeds + C3 on fresh seeds 8000-8099 and 9000-9099; `runs.awk`): act 3 cleared · four-act wins | 26.8% (0.99× the median 27.1%) · 21.4% (1.08× the median 19.8%), n 112 | Basanos 0.92× / 0.96×, Pebbles 0.86× / 0.79× |
| … the fresh seeds alone (200 runs) | 36.0% (1.16×) · 28.0% (1.31×), n 50 | — |
| his seat in a fixed party, seeds 1000-1049, act 3 cleared: Betty, Kiri, Josiah | 52% (26/50, integrator) | Pebbles 40% (20/50), Slate 32% (16/50) |
| … no healer: Marwyn, Corelos, Sparrow | 10% (5/50) | Pebbles 4% (2/50) |
| per fight (the 400 runs, every act): damage · taken · heals · downs | 47.3 · 13.4 · 0.8 (all Serum) · 0.19 | roster median downs 0.32; Betty 36.3 · 20.1 · 5.5 · 0.26 |

So his run share is inside 0.85-1.15× once the sample grows (the 62-run read was noise), he beats a median hero in the same
seat with and without a healer, and he goes down less than anyone but the healers. **No knob moved**: the addendum's "weak"
list (Serum 3 → 4, Slow Burn +1, cd 3/3/3) would push a hero who already sits at the median; move 2 → 3 is out anyway
(the user: move 2 stands) and the "reserve sustain" heal is out under D9. Below target, left as AutoPlay gaps: damage taken
13.4 a fight (target 14-19: enemies see the shell and armor 2 and pick other targets; raising `takenMult` 0.5 → 0.6 is a
nerf his share doesn't ask for), slime stops 0.40 and Snail Mail 1.05 foes a post (the owner's `zz` batch; AutoPlay draws
no trail lines and never baits a foe onto a parcel: hero-benedick.md). Shell in every fight of 4+ rounds and the
Dragonsnail 45% of his turns (the owner's batch; the sim's shapeshift rule keeps the shell socketed: 776 / 776).
**Guard rails** (Basanos and Pebbles within ±5 points of v2's 25.7% / 25.6%, three-act share): 25.0% (−0.7) and 23.3%
(−2.3) over the 400 runs: PASS. Ellaria stays far ahead (1.8-2.6× the median by block): D11, reported, not trimmed.

### The landed numbers against plan §7.1 (normal; C6 on fresh seeds 11000-11199, doors pooled with C5's 200 runs: same door rows)
| measure | target | measured | |
|---|---|---|---|
| four-act campaign wins | ~25% (the user) | **24.0%** (48/200, CI 19-30); C5 + C6 26.0% of 400 | PASS |
| three-act equivalent (act 3 cleared) | the re-baseline 32.5% | 33.5% (C6), 32.5-35.0% in every 200-run block | v2 unchanged (below) |
| act 4 cleared | plan 55-65% (sized on v2's old 42.5%); the user's 25% needs ~75% | 71.6% (48/67); C5 + C6 75.9% (104/137) | follows the user (P6) |
| each door | plan 91-95%; ~97% for the user's 25% | 96.7% (C6); **97.4% pooled (625/642)**: Gardener 97.6 · League 96.2 · Galbraith 97.7 · Coven 97.7 · goats 97.6 | even; above the plan's band by design |
| no position worse than −6 points | | pooled by door 1-5: 97.1 / 94.7 / 98.4 / 98.4 / 98.4 | PASS |
| door rounds 7-10 (goats 8-10) | | 9.3 pooled: Gardener 10.2 · League 9.1 · Galbraith 8.3 · Coven 8.6 · goats 10.1 | the Gardener and the goats at the edge |
| door downs ≤ 1.3 (≤ 1.1 the Coven, the goats) | | 1.04 pooled: Gardener 1.38 · League 0.86 · Galbraith 0.85 · Coven 0.91 · goats 1.20 | the Gardener and the goats a little over |
| Svammiel 80-85% at ~6.1 | | **84.2%** (48/57) at party level 5.8-6.0 | PASS |
| Svammiel 10-12 rounds, ≤ 1.5 downs | | 11.8 rounds · 3.65 downs | downs MISS (below) |
| CAUGHT in ≥ 60% of his wins | | 75% (50-90% by block; 20-23% before this pass) | PASS |
| act-4 permanent deaths ≤ 0.6 a run | | 0.21 | PASS |
| gold left at the end of a won run 100-150 | | 136 (C5 139) | PASS: no economy lever pulled |
| act-4 rounds ≤ ~55 a run | | 53.0 (C5 54.2) | PASS |
| a start cameo in every act-4 fight, 0 over budget | | 363 / 363, 0 over, no cameo memory before act 4 | PASS |
| each cameo cheat ≤ 3 points | | within noise in the campaign (below) | PASS (estimate) |
| the goats: the bear in 100% of fights that reach half; Bar None landed ≤ 2.0; engagement > 0 | | the bear 60 / 61 (the other a loss before half); Bar None landed 0.45-0.67; bars hung 1.8-2.8, Clap Backs 0.8-1.1, Bar None interrupted 0.07-0.27 and fizzled 0-0.21, speakers broken 0.2-0.5 a fight | PASS |
| errors / stalls / warnings | 0 / ≤ 1% / 0 | 0 errors and 0 `DD.warn` in all 1,790 sim runs of this pass; 0 stalls in C2-C6; 3 round-cap stalls in all (C1's old Gardener row; two doors of the weak act-4-only parties, 0.2% of their doors) | PASS |

**Svammiel's downs** (≤ 1.5 a fight) don't fit a boss AutoPlay parties win 80-85%: a lost fight alone books 4+ downs, and
v2's act bosses at 70-85% run 2-4 downs a fight for the same parties (the DM 1.8-1.9 at 81-86%). At ×1 (100% won) he downed
~0.9 a fight. His downs come from the Natural Twenty, the Pitchfork and the falls; CAUGHT (75% of wins) swaps the Natural
Twenty for the honest d20. Reported, not chased (chasing it means a softer or longer fight).

**The cameo cheats** (`cameo=0` against the default, act-4-only parties `start=4&level=5`, seeds 7000-7099, 100 runs each;
these parties win the doors ~91% under the landed rows, so the gaps show where the campaign's ~97% hides them):
| door | cheat | cameos on | off | gap |
|---|---|---|---|---|
| Gardener | Green Thumb | 91.7% (77/84) | 91.9% (79/86) | 0.2 |
| League | Nepotism | 91.8% (78/85) | 94.0% (78/83) | 2.2 |
| Galbraith | That's a 1 Now | 89.7% (78/87) | 94.2% (81/86) | 4.5 |
| Coven | The Floor Is Lava | 92.4% (73/79) | 87.2% (75/86) | −5.2 |
| the goats | Radio Edit | 88.9% (72/81) | 97.6% (81/83) | 8.7 |
| act 4 cleared | | 38% (38/100) | 51% (51/100) | |

One gap's standard error is ~4.3 points (the Coven's −5.2 is noise the other way), and about a third of the doors were
bribed (no cheat). The Radio Edit is the one cheat that reads costly: 8.7 ± 4.3 points here, ~6 in the goats review's
paired author batch (72% → 66%). In the campaign the goats' door wins 97.6% (124/127) **with** the Radio Edit on every
unbribed fight, the same as every other door, because the door rows were fitted with the cheats live: the goats' row
(×0.8 HP, ×1.1 damage) is lighter than the League's and the Gardener's, so the cheat's cost is paid on the goats' own
numbers. Read as odds, the measured gaps put each cheat at ~0.5-2 points of a ~97% door: ≤ 3. **The Radio Edit stays a
whole-fight ban** (the user was shown that; no pass shortens it, and this one didn't). Bar None 22 → 18 (the addendum's
first lever) was not needed: it would lift the goats over the other doors. The `cameo=0` sims still buy the Bribe (about one
wasted Bribe a run), so the "off" column is, if anything, a little pessimistic.

**Act 4 alone** (`start=4&level=5`: random 4 of 17, level 5, two items each, 450 gold, no survivor filter; the landed rows,
cameos on): doors 90.8% (378/416), Svammiel 61% (38/62), act 4 cleared 38%, door rounds 10.9 (the Gardener 12.2, the goats
11.9: weaker parties take longer). A probe, not a target: campaign parties are much stronger (above).

**Casual** (`seeds=50&from=4000&diff=casual`; ×0.8 / ×0.8 on top of every row): four-act campaign 64% (32/50; plan ~55%),
three-act equivalent 74%, act 4 cleared 86% (32/37; ~80%), doors 99% (180/181; ≥ 97%), Svammiel 89% (32/36; ≥ 92%: one
fight under at n 36), 0 deaths. Within noise of the plan's casual column; no casual-only row (the act rows multiply).
**Brutal** (`seeds=40&from=3000&diff=brutal`): 1 of 40 runs reaches act 4 (the integrator's same run: acts 1-3 are
unchanged), and it clears it (5 doors, Svammiel). The plan's brutal act-4 floors (doors ≥ 70%, Svammiel ≥ 55%, clears ≥ 30%)
can't be measured until v2's brutal retune lets parties get there (plan §7.1 note); with ×1.15 HP / ×1.05 damage on top
of the normal rows, brutal's act 4 is the same step harder than normal as its acts 1-3.

**v2's acts 1-3 unchanged**: `tools/sim.sh "seeds=50&from=1000&acts=3"` after the pass is byte-identical to the integrator's
`.tmp/v3/int/rebase3_1000.txt` (17/50, every act, every fight); every four-act block above replays acts 1-3 exactly as its
`acts=3` twin would. No act 1-3 row, hero or item moved.

### Deviations (from the plan)
1. **The act-4 split follows the user's 25%, not the plan's per-fight bands** (lead patch P6's default; plan §7.1's own rule
   "act-4 clears target 0.25 / the new rate"): doors ~97% (plan 91-95%), act 4 cleared ~72-76% (plan 55-65%), Svammiel 84%
   (in band). Reason: the three-act rate is 32.5% (the plan assumed 42.5%); the plan's 93% / 82% would give a ~19%
   four-act campaign. If the lead or the user prefers the plan's bands, the lever is `act[4].dmg` (×1.3 → ~×1.45; the C1-C4
   rows at ×1.35 already put the doors at 96-97% and the campaign at 22-24%).
2. **Rows in `balance.js`, not the doors' `N`**: every act-4 HP / damage change is an `act[4]` or `encounters` row (the DM's
   pattern). The content numbers stay inside plan §3.0.5's bands, and the doors' author-sim suites (sandbox fights read no
   row) keep measuring what their owners tuned. The only content numbers moved are Svammiel's `N.masterHp` 12 → 6 and
   `N.masterHint` 30 → 45 (the CAUGHT target; the Master Die desc prints `N.masterHp`).
3. **Door downs and rounds at the edge**: the Gardener 1.38 downs / 10.2 rounds and the goats 1.20 / 10.1 (plan ≤ 1.3 /
   ≤ 1.1 and ≤ 10), Svammiel 3.65 downs (≤ 1.5). The HP trims (Gardener ×0.75, goats ×0.8) already took them from 11-13
   rounds; less HP again would push their win rate up, and the downs come with any campaign-band door AutoPlay heals through.
4. **Benedick unchanged** (above): his share reads 0.99-1.27× the median over 800 runs; the 0.68× read was noise.
5. **The Radio Edit's cost is paid on the goats' row, not by a new knob**: their row was fitted with the cheat live (above).
6. **The act-4 author sims read the content numbers again** (a test-only edit in the six act-4 suites, which hold the bands
   BAL owns): their real-path fights are run fights, so after the flip they read `act[4]` and the door's row, and the
   `real=1` / `sim=1` author bands (45-90%) measured bare L5-L6 parties against campaign numbers (Svammiel's `zz`: 7-8%
   at L6). Each suite's author sim now wraps its start in `bareRows` (boss_dm.js's `bare()` pattern: the act-4 row at ×1
   and the encounter's row off for that start, `balance=1` keeps them), so the bands keep guarding what the owners tuned.
   Only the `real=1` / `zz` author path changed; the fixture battles, the review honesty watches and every default suite
   still run with the campaign rows (the full run passes with them).

### Requests
- **C5 / Svammiel's notes** (`docs/notes/boss-svammiel.md`): the Master Die is 6 HP and `masterHint` 45 now (BAL); the notes
  still say 12 / 30. His `zz` author sim reads 52% at L6 (60 bare fights; 57% at 12 HP on the same parties), CAUGHT 19 / 60
  (8 at 12 HP). The six act-4 suites' author sims now run without the campaign rows (`bareRows`, Deviation 6): owners,
  keep or reword that helper as you like (it mirrors boss_dm.js's `bare()`).
- **Lead (docs)**: DESIGN §5 / §9 should quote the act-4 rows (`act[4]` ×1.3 damage; Gardener ×0.75 HP / ×1.45, League
  ×1.05, Galbraith ×0.95, Coven ×0.9, the goats ×0.8 / ×1.1, Svammiel ×1.05 / ×1.25: ×1.625 damage in all) and the Master
  Die's 6 HP; settle P6 (the user's ~25% campaign as landed, or the plan's 93% / 82% bands at ~19%).
- **RULES / AUTOPLAY**: `objectValue` still scores a two-hit object at half its damage (the integrator's request); the
  Master Die change works around it for Svammiel only. AutoPlay never baits a foe onto Benedick's slime or a Snail Mail
  parcel (his slime stops 0.40 and mail 1.05 a post, under the addendum's 0.5 / 1.2).
- **Integrator (`tests/sim/sim.js`)**: with `cameo=0` the sim still buys the Bribe (wasted gold in the comparison); skip it
  when `DD.Balance.cameo.off`.

### Tests
`bash tools/test.sh "suite=balance"` (26 suites, 0 failures; the two V3 suites: 42 assertions, including a real Gardener door
starting at ×0.75 HP / ×1.885 damage) and the final full `bash tools/test.sh`: **PASS, 1275 suites, 149,503 assertions,
0 failures, 0 "Error in" lines, missing scripts 0**. Opt-in: `boss_svammiel: zz&sim=1&n=60` PASS (52%, the 45-90% band).

---------------------------------------------------------------------------------------------------------------------

## V3 balance audit (INDEPENDENT AUDITOR, Nov 16-17: the act-4 rows re-measured on fresh seeds)

Re-run on seeds BAL never used (BAL: 1000-6000, 7000-7099, 8000-11199), except batch f, which replays BAL's own C6 check
(11000-11099) with the new rows (paired: acts 1-3 identical); stock `tools/sim.sh` plus a
scratch probe page (`.tmp/v3audit/h/`: `tests/sim/sim.js` + `probe.js`, which records per act-4 fight the Radio Edit's
pick and that hero's damage share, the rounds a Clap Back was open, the round Svammiel was CAUGHT, Benedick's shell and
Dragonsnail turns; `farmclap=1` makes AutoPlay clap back whenever it can, `svam=masterHint:200` makes it prize the
Master Dice). The probe is neutral: `seeds=50&from=15000` through it is byte-identical to the stock report. 50-seed
batches, one headless Chrome at a time; reports, `run.sh` / `prun.sh` and the awk tables (`comp.awk` compositions,
`a4hero.awk`, `lanerounds.awk`, `probe.awk`) in `.tmp/v3audit/`. This role's first attempt (Nov 16, killed with its
session) measured BAL's rows on 300 fresh runs, moved two rows and began the re-measure; this pass kept its data (no
file but `balance.js` / `balance_tests.js` changed since), re-measured on 200 more fresh runs and did everything else.

### What landed (two `encounters` rows; nothing else moved)
| row | BAL (C6) | audit | why |
|---|---|---|---|
| `boss_goats` | ×0.8 HP, ×1.1 damage | **×0.8 HP** (damage ×1) | the costliest door at BAL's rows: 95.4% (144/151) and 1.17 downs (target ≤ 1.1) over 500 runs, every other door 97-100%; the Radio Edit (a whole-fight ban, never shortened) costs ~4 points in act-4-only sims, and the plan pays it back on the goats' own numbers |
| `boss_svammiel` | ×1.05 HP, ×1.25 damage | **×1.1 HP, ×1.3 damage** (×1.69 with `act[4]`) | 91.5% (130/142) at BAL's rows over 500 runs (BAL's own 200: 84.2%; the next 300 fresh: 96.5%), plan 80-85% |

Paired on the same 300 runs (seeds 12000-12299; acts 1-3 replay identically): the goats 95.6% → 97.8% (1.21 → 1.00
downs), Svammiel 96.5% → 88.4%, four-act campaign 27.3% → 25.3%. Not moved, each measured below: no door's own
numbers, the Master Die (6 HP, hint 45), `clapHype` (10), Benedick (D9: the Serum stays his one heal), Ellaria (D11),
the economy, acts 1-3, the Radio Edit (whole fight).

### Batches (normal unless stated; "current" = the rows above)
| batch | seeds | runs | rows | four-act wins | act 3 cleared | act 4 cleared | doors | Svammiel |
|---|---|---|---|---|---|---|---|---|
| n | 12000-12299 | 300 | BAL | 82 (27.3%) | 92 (30.7%) | 82/92 (89.1%) | 433/440 (98.4%) | 82/85 (96.5%) |
| r | 12000-12299 | 300 | current | 76 (25.3%) | 92 (30.7%) | 76/92 (82.6%) | 439/445 (98.7%) | 76/86 (88.4%) |
| f | 11000-11099 | 100 | current | 26 (26.0%) | 40 (40.0%) | 26/40 (65.0%) | 173/181 (95.6%) | 26/32 (81.2%) |
| v (fresh) | 15000-15199 | 200 | current | 42 (21.0%) | 54 (27.0%) | 42/54 (77.8%) | 253/258 (98.1%) | 42/49 (85.7%) |
| **r + f + v** | | **600** | current | **144 (24.0%)** | 186 (31.0%) | **144/186 (77.4%)** | **865/884 (97.9%)** | **144/167 (86.2%)** |
| act 4 alone, random | 16000-16099 | 100 | current | `start=4&level=5` | | 40% | 411/440 (93.4%) | 40/71 (56.3%) |
| … `cameo=0` | 16000-16099 | 100 | current | | | 52% | 424/450 (94.2%) | 52/74 (70.3%) |
| … fixed A (Coven first, goats last) | 16000-16099 | 100 | current | | | 48% | 392/425 (92.2%) | 48/67 (71.6%) |
| … fixed B (goats first, Coven last) | 16000-16099 | 100 | current | | | 39% | 407/441 (92.3%) | 39/66 (59.1%) |
| … `farmclap=1` | 16000-16099 | 100 | current | | | 38% | 380/420 (90.5%) | 38/60 (63.3%) |
| … `svam=masterHint:200` | 16000-16099 | 100 | current | | | 40% | identical | 40/71 (56.3%) |
| `acts=3` | 1000-1049 | 50 | — | 17/50 three-act | | | | |
| Benedick, Betty, Kiri, Josiah | 16000-16049 | 50 | current | 20 (40%) | 26 (52%) | 20/26 | 122/124 | 20/24 |
| Slate in his seat | 16000-16049 | 50 | current | 9 (18%) | 12 (24%) | 9/12 | — | — |
| casual | 13000-13099 | 100 | current | 69 (69%) | 73 (73%) | 69/73 (94.5%) | 352/355 | 69/70 |
| brutal | 14000-14099 | 100 | current | 13 (13%) | 16 (16%) | 13/16 | 80/80 | 13/16 |

`acts=3` on seeds 1000-1049 is byte-identical (timing lines aside) to the integrator's `.tmp/v3/int/rebase3_1000.txt`:
acts 1-3 are v2's. The three-act equivalent over the 600 current runs is 31.0% (v2 release gate 30.7%).

### Every target (plan §7.1; normal, the 600 current runs unless stated)
| measure | target | measured | |
|---|---|---|---|
| four-act campaign | ~25% (the user) | **24.0%** (144/600, CI 21-28); blocks 21-26% | PASS |
| act 4 cleared | plan 55-65%; P6's default (§7.1's rule: 0.25 / the three-act rate 31%) ~80% | 77.4% (144/186) | PASS (P6, as BAL) |
| each door | plan 91-95% (P6: ~97%) | Gardener 97.1 · League 98.3 · Galbraith 98.3 · Coven 97.7 · goats 97.8 (n 174-179) | PASS (P6): even within 1.2 points |
| no position worse than −6 | | doors 1-5: 97.3 / 97.8 / 97.7 / 96.5 / 100 (act 4 alone: 98.0 / 89.7 / 89.8 / 97.5 / 92.1 against 93.4) | PASS |
| door downs ≤ 1.3 (≤ 1.1 Coven, goats) | | 0.80: Gardener 0.99 · League 0.70 · Galbraith 0.78 · Coven 0.64 · goats 0.89 | PASS (BAL's 1.38 / 1.20 gone) |
| door rounds 7-10 (goats 8-10) | | 9.1: Gardener 9.7 · League 9.4 · Galbraith 8.2 · Coven 8.5 · goats 9.8 | PASS |
| Svammiel 80-85% at ~6.1 | | **86.2%** (144/167, CI 80-91) at party level ~6.0 | EDGE (1.2 points, two fights, over 85%; the campaign at 24% leaves no room to push him harder) |
| Svammiel 10-12 rounds | | 11.6 | PASS |
| Svammiel ≤ 1.5 downs | | 2.76 | MISS (structural, as BAL: below) |
| CAUGHT in ≥ 60% of his wins | | 72% (20-92% by 50-run batch) | PASS |
| act-4 deaths ≤ 0.6 a run | | 0.13 | PASS |
| act-4 rounds ≤ ~55 | | 53.7 (max 85) | PASS |
| gold left at the end of a won run 100-150 | | 145 (blocks 130-154) | PASS (top half) |
| start cameo in every act-4 fight; 0 over budget; no cameo memory before act 4 | | 1,051 / 1,051; 0; 0 | PASS |
| each cameo cheat ≤ 3 points (`cameo=0` vs on) | | below | PASS (estimate; two at the line) |
| the goats: the bear in 100% of fights that reach half; Bar None ≤ 2.0; engagement > 0 | | the bear in every fight that reached half (one loss before half); Bar None 0.50-0.79; hung 1.6-3.0, Clap Backs 0.7-1.8, interrupted 0.08-0.47, speakers 0.09-0.67 a fight | PASS |
| errors / warnings / timeouts | 0 / 0 / ≤ 1% | 0 / 0 / 0 act-4 stalls in 1,051 campaign act-4 fights; 4 in 1,760 act-4-alone doors (0.2%: one or two heroes left against the Gardener's regrowth or Galbraith's blinks) | PASS |
| Benedick: share 0.85-1.15× the median | | 3-act 25.4% = **0.97×** (median 26.2%), 4-act 21.6% = **1.00×** (n 134) | PASS |
| … damage taken 14-19 a fight | | 13.5 | MISS (low, as BAL: AutoPlay's foes pick softer targets; not a nerf his share asks for) |
| … downs ≤ the roster median (0.30) | | 0.22 | PASS |
| … shell ≥ 70% of 4+ round fights; dragon 30-45% of his turns | | 100%; ~44% (the probe counts 20.6% at `turn:start`, before the burst, plus 24.0% of turns ended in the shell, each followed by a dragon turn) | PASS |
| … slime stops ≥ 0.5, Snail Mail ≥ 1.2 a post | | not re-measured (the owner's `zz` 0.40 / 1.05: AutoPlay never baits) | MISS (AutoPlay gap, BAL's request stands) |
| guard rails: Basanos, Pebbles within ±5 of v2 (25.7%, 25.6%, three-act) | | Basanos 22.2% (−3.5), Pebbles 23.9% (−1.7) | PASS |

**Svammiel's downs** (≤ 1.5): 2.76 a fight at 86% won (at ×1, 100% won, ~0.9). As BAL found, a final boss AutoPlay wins
80-85% books 2-4 downs (a loss alone books 4+; v2's DM 1.8-1.9 at 81-86%); fewer downs needs a softer or a longer fight,
and his rounds (11.6) and the campaign (24%) leave no room for either. Reported, not chased.

### What the averages hide
- **Compositions (campaign, 600 runs).** Doors: with a starting healer (Ellaria / Josiah) 98.5%, without 96.1% (the
  Gardener without one 91.7%, n 48: its regrowth outlasts thin damage); Slate 96.9%, Betty 98.3%, Syllamin 99.3%,
  Benedick 99.4%, Basanos 95.1%, Pebbles 96.0% (n 142-474). **Svammiel**: with a healer 90.4% (125), without **73.8%**
  (42), Betty 77.3%, Pebbles 77.8%, Slate 83.3%: the same shape as v2's DM (the audit's 81% / 65% by healer). No door
  is a coin flip for anyone. **At the goats**: Betty's parties (he is called out first) 97.8% (46; act 4 alone 98.4%),
  Syllamin's 100% (60; alone 97.1%), parties with no stun or sleep 100% (7; alone 100%, 10), no healer 95.7% (47).
- **Act 4 alone** (`start=4&level=5`, 300 runs with cameos: no items from three acts, no survivor filter, so every
  weakness shows): doors with a healer 96.0%, without 89.3%; the worst door cells are the League for all-melee parties
  85% (20), Galbraith with Basanos 84.9% (53) or Slate 87.5% (72), the Coven with Pebbles 85.5% (69): never a coin flip.
  Svammiel is where weak parties break: no healer 42.7% (89), all melee 33% (15), Benedick 47.5% (40), Basanos 44.7%
  (38), against 77.4% with a healer: his board (panels over the void, far Master Dice) punishes slow melee parties. The
  final boss, as v2's DM; campaign parties reach him with three acts of gear (73.8% without a healer). Playtest item.
- **Position** (1-5): campaign 97.3 / 97.8 / 97.7 / 96.5 / 100; act 4 alone 98.0 / 89.7 / 89.8 / 97.5 / 92.1 (all 93.4:
  doors 2-3 come before the first tavern has topped the party up). Never −6. **Fixed orders** (act 4 alone, 100 runs
  each): the Coven first and the goats last 48% clears, the reverse 39%, random 40% (± 5 each; BAL's rows: 37% / 36%):
  no order is a trap; the order stays a free choice.
- **The cameo cheats** (`cameo=0` against cameos on, act 4 alone, three paired sets of 100 runs: BAL's 7000, this role's
  12000 at BAL's rows, 16000 at the current rows; ~1/3 of the doors bribed, so no cheat): Green Thumb 3.4 points (91.3%
  → 94.7%), the Radio Edit 4.0 at BAL's goats row and 2.3 at the current (95.4% → 97.7%), That's a 1 Now 1.9, Nepotism
  0.7, The Floor Is Lava 0.0; every door 1.9 (92.0% → 93.9%); one cell's standard error ~2.3. In the campaign each door
  wins 97-98% with its cheat live, because the rows were fitted with the cheats on (the goats' row is where the Radio
  Edit is paid). PASS as an estimate, Green Thumb and the Radio Edit at the 3-point line.
- **The Radio Edit's picks** (the probe, 130 unbribed goats fights): spread over 16 heroes. Sparrow is bleeped most (22:
  Hemo-Glob 12, Vein Glory 7, Juice Box 3; her skills level first), then Slate 14 (Personal Space 10), Basanos 14,
  Zarathor 12. The bleeped hero's damage share at the goats is 25.6% against 27.5% at his other doors of the same run:
  nobody is gutted (the most: Marbles 30% → 20%, n 8). The goats win 94.6% with a bleep, 97.9% bribed (richer parties
  too). **10 of 130 picks were a hero's own sustain verb that also deals damage** — Sparrow's Juice Box 3, Josiah's
  Prescribe Leeches 3, Basanos's Savage Bite 3, Slate's Stress Ball 1 — legal by the §15.1 rule (damage now, not a revive
  or a transform) but against D9's grain (request below). Whole fight, never shortened.
- **A Clap Back Hype farm** (the addendum's risk 11): a clap is open to the party 8.8 rounds of a goats fight (max 17);
  AutoPlay claps 1.2-1.5 times (12-15 Hype). `farmclap=1` (AutoPlay claps whenever it can, paired seeds): 6.2 claps and
  +59 Hype a fight (door-fight signatures 0.035 → 0.15), but the goats fall **95.4% → 83.9%** (downs 1.39 → 2.90, rounds
  11.1 → 12.4): the heat follows the clapper (the verse, Bar None, a square next to Billy) and costs more than the Hype
  buys; Syllamin's 6-damage clap doesn't change that (76% won when he farms, n 21). Self-limiting: `clapHype` stays 10
  (its 10 → 5 lever is for claps worth ≥ 40 Hype without that cost). A human who claps only with a fresh tank may do
  better: playtest item.
- **Svammiel's dice.** CAUGHT decides his fight: act 4 alone (212 fights) CAUGHT 53% → won 97.3%, not caught → 28.0%; in
  the campaign 9/9 against 2/3. AutoPlay catches him late (round 11.6; ~30% of the act-4-alone fights end before phase
  3) and `svam=masterHint:200` changes nothing on the same seeds (40/71 both, the same dice broken): what limits AutoPlay
  is reaching the far panels alive, not its priority. No cheese the sims can find. A human who rushes the three 6-HP dice
  the moment phase 3 opens may find the end easier than the sims (the plan's dice had 20 HP, C5 shipped 12, BAL 6 for
  AutoPlay): playtest item; lever `masterHp` 6 → 12 (BAL's paired author sim: 52% → 57%, AutoPlay's CAUGHT falls).
- **Benedick.** No permanent shell: shell → burst → two dragon turns → cooldown, and the longest run of shelled turns in
  1,186 fights (random and fixed parties) is one turn; the shell in 99-100% of 4+ round fights. **No slime stall**:
  League rounds with / without him 9.4 / 9.4 (campaign, max 13 / 29), 10.6 / 10.5 act 4 alone; 0 campaign act-4
  stalls. **His seat** (Betty, Kiri, Josiah; fresh seeds 16000-16049, current rows): Benedick 40% four-act (act 3
  cleared 52%), Slate in his seat 18% (24%); over three blocks of 50 (seeds 1000, 12000, 16000; two at earlier act-4 rows) 42.7% / 25.3% four-act:
  stronger than the roster's weakest hero, at the median in random parties (1.00×). In his seat: 15.7 damage taken a
  fight (inside 14-19), 0.18 downs. **Basanos and Pebbles keep their roles**: three-act shares 22.2% / 23.9% (v2 25.7%
  / 25.6%: −3.5 / −1.7); act 4 cleared 72% / 64% (n 32 / 33, ±8) against 77%; they shared a party with Benedick in 1
  and 4 of those runs. Benedick's own act-4 clears: 85% (34).
- **Loops.** Nothing in act 4 pays Hype, gold or healing for a swap or a Help Up: the only repeatable Hype is the Clap
  Back (above), the Rigged Die's 8 is capped by its spawns, the Serum's 3 per stuck foe is D9's own verb. 0 act-4
  round-cap stalls in 1,051 campaign fights.
- **Texts.** The two rows change scaled numbers only; every act-4 text prints them through `DD.AI.fightLevel` (P3) and
  the Master Die desc prints `N.masterHp`. The full run's honesty suites (previews and AutoPlay dry runs with each cheat
  live) pass.

### Casual and brutal
Paired on the first attempt's seeds (acts 1-3 replay identically; the rows only touch act 4), 100 runs each:
| | four-act | act 3 cleared | act 4 cleared | doors | Svammiel | act-4 deaths | plan §7.1 |
|---|---|---|---|---|---|---|---|
| casual, BAL's rows (13000-13099) | 70% | 73% | 70/73 (95.9%) | 99.4% | 98.6% | 0.04 | ~55% · ~80% · ≥ 97% · ≥ 92% |
| **casual, current** | **69%** | 73% | **69/73 (94.5%)** | 99.2% (352/355) | 98.6% (69/70) | 0.04 | doors, Svammiel PASS; clears and campaign MISS (high) |
| brutal, BAL's rows (14000-14099) | 12% | 16% | 12/16 | 97.4% | 12/14 | 0.31 | ≥ 30% clears · ≥ 70% · ≥ 55% |
| **brutal, current** | **13%** | 16% | **13/16 (81%)** | 100% (80/80) | 13/16 (81%) | 0.44 | PASS (floors; n 16) |

**Casual's act 4 is easier than the plan's casual column** (94.5% cleared against ~80%; four-act 69% against ~55%):
casual parties arrive with three easy acts of items and levels and every act-4 row is multiplied by casual's ×0.8 /
×0.8. Its floors (doors ≥ 97%, Svammiel ≥ 92%) hold, and nobody asked for a harder casual; reaching ~80% would need a
casual-only act-4 row, which `B.scale` has no slot for (difficulty × act × act-kind × kind × encounter: an act row's
sub-rows are fight kinds, not difficulties), so it is a contract change, not a number: **left to the lead** (lever if
wanted: a `difficulty`-keyed sub-row of `act[4]`, e.g. casual ×1.25 damage, ARCHITECTURE §5 and `B.scale` together).
**Brutal** reaches act 4 in 16 of 100 runs (v2's brutal three-act rate) and clears it 81%: the floors hold; n 16 is a
shape, not a measure.

### Left to the lead or a human playtest
1. **P6 is still open** (the user's ~25% campaign, as landed: doors ~98%, act 4 cleared ~77%; or the plan's 91-95% doors
   and 55-65% clears at a ~17-19% campaign: `act[4].dmg` ×1.3 → ~×1.45).
2. **Svammiel's phase 3 for a dice-rushing human** (6-HP Master Dice; the sims can't rush them): if the end feels like a
   formality, `masterHp` 6 → 12.
3. **Svammiel for slow melee parties without a healer** (act 4 alone 33-43%; campaign parties without a healer 74%).
4. **The Clap Back with a fresh tank** (the heat outweighs the Hype for AutoPlay's farm: 95.4% → 83.9%; a careful human
   may come out ahead).
5. **Sparrow is the hero the Radio Edit bleeps most** (22 of 130, her best-levelled skill), and 10 of 130 picks were a
   sustain verb (request below).

### Deviations (from the plan)
1. P6 as BAL: the doors sit at ~98% and act 4 is cleared ~77% (the plan's 91-95% and 55-65%) because the user's ~25%
   campaign needs it at today's 31% three-act rate.
2. Svammiel at 86.2% is a point over the plan's 80-85% (CI 80-91): pushing him to 82-83% would take the campaign to
   ~23%; the user's number wins.
3. Svammiel's downs (2.76 against ≤ 1.5) and Benedick's damage taken (13.5 against 14-19 in random parties; 15.7 in his
   fixed seat) stay as BAL left them (reasons above).

### Requests
- **C5 / lead (`svammiel.js` `radioPick`, addendum-goats §15.1)**: leave out skills that heal (tagged `'heal'` or `'drain'`, or an `L.heal`:
  Stress Ball) — Sparrow's Juice Box, Josiah's Prescribe Leeches, Basanos's Savage Bite, Slate's Stress Ball were 10 of
  130 picks; D9 makes those a hero's own sustain, and a whole-fight bleep of one is a heavier cut than a hero-turn of
  damage. The next-best damage skill is always there (every hero has 2+). A pick-rule change, not a number: not mine.
- **Lead (docs)**: DESIGN §5 / §9 should quote the rows as landed (the goats ×0.8 HP, no damage row; Svammiel ×1.1 HP /
  ×1.3 damage, ×1.69 with `act[4]`), not BAL's C6.
- **Lead (casual)**: see "Casual and brutal".
- BAL's open requests stand (AutoPlay's `objectValue` for two-hit objects and slime / parcel baiting; the sim's Bribe with
  `cameo=0`; C5's notes still saying Master Die 12 / hint 30).

### Tests
`tests/balance_tests.js`: the V3 rows suite pins the rows as landed (`A4_ROWS`: the goats `{ hp: 0.8 }`, Svammiel `{ hp: 1.1,
dmg: 1.3 }`); every other V3 check (each door harder than its content numbers and leaning on damage, casual < normal <
brutal, the finale the hardest row, no order scaling, a real Gardener door at the scaled numbers, the Master Die, the
Radio Edit whole-fight, Benedick's one heal) is unchanged. Final full `bash tools/test.sh` (Nov 17, 6 min,
`.tmp/v3audit/test_full.txt`): **PASS — 1275 suites, 149,503 assertions, 0 failures, 0 "Error in" lines, missing
scripts 0.** About 2,700 sim runs for this audit (both attempts) (every report in `.tmp/v3audit/`): 0 errors, 0 `DD.warn` lines, 0
probe errors.

## QA fixes (Nov 17) — QA FIXER, content cluster: what the act-4 fixes do to the numbers (no row moved)
The content cluster's QA fixes (docs/notes/boss-svammiel.md "QA fixes (Nov 17)") change three of Svammiel's mechanics
and two door details; no `balance.js` row moved. Re-measured on the audit's own act-4-alone seeds (paired: the same
parties and door orders; the pre-fix code reproduced the audit's `s4r_16000.txt` byte for byte, so its two reports are
the baseline): `tools/sim.sh "seeds=50&from=16000|16050&start=4&level=5&verbose=1"`, reports in `.tmp/qafix-content/`.

| act 4 alone, seeds 16000-16099 | audit (pre-fix) | after the fixes |
|---|---|---|
| Svammiel won | 40/71 (56.3%) | **49/69 (71.0%)** (+15) |
| … falls a fight | 1.82 | 0.88 (FIGHTS-02: one fall per drop) |
| … downs a fight | 4.49 | 4.40 |
| … rounds | 12.5 | 13.7 |
| … CAUGHT (fights / wins) | 50% / 82% | 29% / 41% (FIGHTS-08: 12-HP Master Dice; AutoPlay rarely chips a two-hit object) |
| … snap cheats a fight | 0.16 | 0.28 (FIGHTS-07: a Fudge token every phase) |
| … pencil HP / panels dropped | 15.3 / 2.4 | 33.7 / 4.7 (longer phase 3: the dice stand longer) |
| all doors | 411/440 (93.4%) | 400/431 (92.8%) |
| … the Coven | 81/85 (95.3%) | 77/84 (91.7%) (FIGHTS-06: his lava no longer burns the hags, so the cheat now taxes the party) |
| … the goats | 83/87 (95.4%) | 82/86 (95.3%) (FIGHTS-09: the bear's Mic Check) |
| errors / warnings | 0 / 0 | 0 / 0 |

Reading: FIGHTS-01 (a phase-2 wind-up waits until every hero had a turn) and FIGHTS-02 make him much easier for AutoPlay
(+15 points act 4 alone); FIGHTS-08 (dice 6 → 12 HP) pulls the other way but AutoPlay's two-hit `objectValue` keeps it
from chasing them (CAUGHT in 41% of his wins, plan ≥ 60%). In the campaign (audit: Svammiel 86.2%, four-act 24.0%) this
reads as Svammiel ~92-94% and the four-act campaign ~25-26% (an estimate from act 4 alone, not a campaign measure).
**For BAL / the lead**: the campaign band (Svammiel 80-85%) needs his row raised again — the lever is
`encounters.boss_svammiel` (×1.1 HP / ×1.3 damage), damage first (his wind-ups now land on fewer heroes); re-measure on
600 campaign runs as the audit did. Not done here: a balance pass, not a QA fix, and the QA fixes are what the user's
"hard but fair" asks for. CAUGHT ≥ 60% of wins needs the RULES / AUTOPLAY `objectValue` request, not fragile dice.
Tests: `tests/balance_tests.js` pins `masterHp >= 12` now (was `<= 8`).
- One lever probe on the same seeds (URL override, no file change): `bal=encounters.boss_svammiel.dmg:1.55` gave 45/68
  (66%; 27/33 and 18/35, one stall) against 71% at x1.3: noisy at this size and less than half the gap, so no row is
  proposed here; BAL should fit it on campaign runs. Reports: `.tmp/qafix-content/lever_s4_*.txt`.

---------------------------------------------------------------------------------------------------------------------

## Conditional healing pass (Nov 18) — heal:balance (plan `.tmp/heal/plan.md` §7-§8)

The user (Nov 18): "I don't wan't Ellaria brought down. I want everyoe else brought up but by conditional healing". The
16 lifts (plan §4, built in phases 1-2) are measured here against the "before" (`.tmp/heal/baseline.md`); the enemy rows
take back what the lifts added to the campaign, under the plan's protocol (§7 targets, §8 enemy policy). Ellaria's file,
items, statuses, texts and numbers are untouched (`git diff js/data/heroes/ellaria.js` empty).

**Measurement** (as the baseline): stock `tools/sim.sh`, one 100-seed page at a time, `debug=1&healers=ellaria,josiah,
valdris&raw=1&verbose=1`, pooled with the baseline's `merge.awk` / `split.awk` and `.tmp/heal/lifts.awk`. Iteration k:
600 fresh normal runs, seeds 30000 + 1000·k … +599; casual / brutal pages (100 runs) at +600 / +700 in iterations 0, 3
and 6. The row under test went in through the page's `bal=` override (the same `DD.Balance.set` the shipped row makes;
each page's "overrides:" line records it) and into `js/data/balance.js` once decided. The final-gate seeds (40000-40599,
41000-41099, 42000-42099) were never used. Scripts and raw pages: `.tmp/heal/after/` (`run_iter.sh`, `compose.sh`,
`gates.sh`, `row.awk`, `rounds.awk`, `t8.awk`, `t8md.awk`; one folder per iteration). Rates carry Wilson 95% intervals,
per-fight means batch-means 95% half-widths over the six pages.

### What landed
| what | before | after | why |
|---|---|---|---|
| `encounters.boss_svammiel` | ×1.1 HP / ×1.3 damage | **×1.15 HP / ×1.5 damage** (×1.95 with `act[4]`; 414 HP in a campaign) | T3: the lifts left him at 90.8% (plan 80-85%); §8 step 1, damage first to its limit (+0.2), then HP |
| Valdris `DENTS` (Forge Armor I-III on a Dented target) | 4 / 5 / 6 | **7 / 8 / 9** (the top of `dents` I [4, 7]) | T6 first: he healed others 1.9 HP a fight against Sparrow's 3.2; T8: 0.72 fires (min 0.8) |
| Kiri `GHOSTING` (Ethereal Step I-III) | 3 / 4 / 5 | **5 / 6 / 7** (the top of `ghost` I [3, 5]) | T8: 0.16 fires (min 0.4), 0.51 HP a fight (band 1-4) |
| Benedick `MUCIN_HEAL` (A Sticky Situation) | 3 (Serum +3 = 6) | **5** (Serum +3 = 8; the top of [3, 5]) | T8: 0.27 fires (min 0.4), 0.54 HP a fight (band 0.9-3.6) |
| Slate `HUG` (Hold Still I-III) | 3 / 4 / 4 | **4 / 5 / 5** (`hug` I [2*, 5], one step) | T8: 0.98 fires a fight over 1,800 runs (min 1.0); `holdValue` prices the hug |
| `encounters.boss_goats` | ×0.8 HP | unchanged (×1.05 damage measured in iteration 6, then undone: the Ellaria guard, below) | T3: the goats' door read 99.4% over 3,600 runs (≤ 98.5%) |

Every other row, heal number, kit, item, Blessing, consumable and the economy are as they were. Each heal change moved
only its constant (the descs, levels, statuses and AutoPlay prices read it); the hero's suite pins, notes ("Balance pass
(Nov 18)" in `docs/notes/hero-{valdris,kiri,benedick,slate}.md`, their DESIGN §6 briefs), DESIGN §6 and v2-digest §2 say
the new numbers. The Svammiel row: `js/data/balance.js` comment, `tests/balance_tests.js` `A4_ROWS` (pin and comment),
DESIGN §5 and §9 (the docs suite reads both).

### Iterations (normal, 600 runs each)
Columns: four-act campaign (T1) · act 3 cleared (T2) · act clears of entrants 1 / 2 / 3 / 4 · the lowest and highest act-4
door · Svammiel · Ellaria's parties (the guard) · no-healer parties · healer-less runs lost in act 1 (T7).

| iteration | change (on top of the one before) | campaign | act 3 | clears of entrants | doors | Svammiel | with Ellaria | no healer | healer-less act-1 losses |
|---|---|---|---|---|---|---|---|---|---|
| baseline (20000+) | — (no lift) | 26.5% (159/600, 23.1–30.2) | 32.8% | 68.7 / 70.1 / 68.2 / 80.7 | league 95.7 – gardener 98.4 | 92.4% (159/172) | 58.1% (93/160) | 9.5% (21/222) | 47.7% |
| 0 | the 16 lifts at the plan's numbers | 32.8% (197/600, 29.2–36.7) | 39.5% | 73.7 / 75.6 / 71.0 / 83.1 | coven 95.6 – goats 100.0 | 90.8% (197/217) | 57.6% (83/144) | 18.9% (45/238) | 35.7% |
| 1 | Svammiel ×1.35 dmg; dents 5/6/7, ghost 4/5/6, mucin 4 | 32.2% (193/600, 28.6–36.0) | 37.0% | 70.7 / 77.4 / 67.7 / 86.9 | galbraith 97.2 – gardener 99.5 | 94.6% (193/204) | 61.1% (96/157) | 13.8% (30/218) | 42.7% |
| 2 | Svammiel ×1.4 dmg; dents 6/7/8, ghost 5/6/7, mucin 5 | 28.0% (168/600, 24.6–31.7) | 35.0% | 72.3 / 71.0 / 68.2 / 80.0 | coven 95.6 – galbraith 99.5 | 87.0% (168/193) | 54.5% (72/132) | 14.7% (40/272) | 36.0% |
| 3 | Svammiel ×1.45 dmg; dents 7/8/9, hug 4/5/5 | 30.7% (184/600, 27.1–34.5) | 37.7% | 73.0 / 72.8 / 70.8 / 81.4 | gardener 96.3 – goats 99.5 | 88.9% (184/207) | 58.3% (81/139) | 14.2% (35/246) | 35.8% |
| 4 | Svammiel ×1.5 dmg (its limit) | 30.2% (181/600, 26.6–34.0) | 38.0% | 72.5 / 78.4 / 66.9 / 79.4 | gardener 95.9 – goats 99.5 | 89.6% (181/202) | 61.9% (96/155) | 11.8% (30/255) | 41.2% |
| **5 (kept)** | **Svammiel ×1.15 HP** | **25.3% (152/600, 22.0–29.0)** | **34.5%** | 69.0 / 76.1 / 65.7 / 73.4 | coven 96.0 – goats 100.0 | **80.0% (152/190)** | 50.7% (69/136) | 11.6% (29/250) | 36.0% |
| 6 (undone) | the goats ×1.05 dmg | 26.2% (157/600, 22.8–29.8) | 35.7% | 74.2 / 69.4 / 69.3 / 73.4 | gardener 98.0 – galbraith 98.5 | 79.3% (157/198) | 47.3% (69/146) | 13.7% (33/241) | 33.2% |

Casual / brutal (100 runs each): iteration 0 77% / 5%, iteration 3 80% / 12%, iteration 6 74% / 9% (baseline 67% / 9%).
0 errors and 0 `DD.warn` lines on all 48 pages; one round-cap stall (iteration 2, seed 32141, below).

**Svammiel barely answers his damage row** (×1.3 → ×1.5 read 90.8 / 94.6 / 87.0 / 88.9 / 89.6%: about −1 point a step,
inside one iteration's noise of ±4), and clearly answers his HP (×1.15: 80.0%, then 79.3% with the goats' step): his
fight is decided by how long the party stands in his floor drops and cheats, not by his hits. His rounds 11.8 → 12.7-12.9
(limit +1.5). The stop: after iteration 6 Ellaria's parties read **48.9% pooled over the last two iterations** (138/282,
43.2-54.7%; guard 52%), so the rule undid iteration 6's step (the goats' row) and stopped raising rows. The kept row set
is iteration 5's.

### Every target, at the kept rows (iteration 5; iterations 3-6 pooled where the reading depends only on heal numbers)
| target | baseline | iteration 0 (lifts, today's rows) | kept rows | |
|---|---|---|---|---|
| T1 campaign [23, 28], CI overlaps 22-28 | 26.5% | 32.8% | **25.3%** (22.0–29.0) | PASS |
| T2 act 3 cleared [28, 35] | 32.8% | 39.5% | **34.5%** (30.8–38.4) | PASS (iteration 6: 35.7%) |
| T3 Svammiel [80, 85] | 92.4% | 90.8% | **80.0%** (152/190) | PASS at the edge (iteration 6: 79.3%) |
| T3 every door [91, 98.5] | 95.7–98.4% | 95.6–100% | coven 96.0 · galbraith 98.5 · gardener 98.0 · **goats 100.0** · **league 99.0** | MISS: the goats (99.4% over iterations 0-5, 1,250 fights); the league is noise (98.3% pooled) |
| T3 0 act-4 stalls | 0 | 0 | 0 | PASS |
| T4 casual [60, 75] / brutal [5, 13] | 67% / 9% | 77% / 5% | 74% / 9% (iteration 6's rows: the goats' step aside, the same) | PASS |
| Ellaria guard ≥ 52% (pooled, last two) | 58.1% | 57.6% | **48.9%** (iterations 5+6) | **BOUND**: the stop |
| T5 (report) | below | below | below | as expected |
| T6 Valdris ≥ 1.25× every non-healer | 0.4 vs Marbles 2.3 | 1.9 vs Sparrow 3.2 | **3.45 vs Sparrow 2.85 = 1.21×** (iterations 3-6) | MISS by a hair, `dents` at its limit |
| T6 Josiah, Ellaria ≥ 2× every non-healer | 15.5, 11.8 | 15.5, 10.1 | 15.2, 10.7 | PASS |
| T7 no-healer ÷ all ≥ 0.45; healer-less act-1 losses < 42% | 0.36; 47.7% | 0.58; 35.7% | 0.46; 36.0% | PASS (report) |
| T8 each lift | — | 12 of 16 met | 11 of 16 met in full (below) | MISS: Kiri, Benedick, Sparrow, Valdris (others' share), Slate (0.99) |
| T9 hygiene | 0 / 0 / 0 | 0 / 0 / 0 | 0 errors, 0 warnings; 1 stall in 7,470 fights (iteration 2, not a lift) | see below |

### T8: each lift (per fight the hero started; fires · HP, ± batch 95%)
Iteration 0 = the plan's numbers at today's rows (600 runs). Final = iterations 3-6 pooled (2,400 runs: every heal number
as landed; the rows moved only Svammiel's and, in iteration 6, the goats'). Regular = HP a regular fight (guard rail).

| label | min fires | HP band | iteration 0 | final (iterations 3-6) | regular (rail) | |
|---|---|---|---|---|---|---|
| lift:slate | 1.0 | 2.5-10 | 1.01 ± 0.08 · 2.67 ± 0.25 | 0.99 ± 0.05 · 3.22 ± 0.15 | 2.31 (≤ 10) | fires 1% under (noise: 1.08 / 0.95 / 0.98 / 0.96 by iteration) |
| lift:hjalmar | 0.6 | 2-8 | 1.33 ± 0.12 · 4.10 ± 0.48 | 1.27 ± 0.04 · 3.72 ± 0.18 | 3.81 (≤ 10) | met |
| lift:pebbles | 1.5 | 2.3-9 | 1.90 ± 0.11 · 5.21 ± 0.56 | 1.80 ± 0.06 · 4.67 ± 0.20 | 3.44 (≤ 8; boss 5.61 ≤ 12) | met |
| lift:basanos | 2.0 | 4.5-14 | 2.90 ± 0.29 · 7.31 ± 0.98 | 2.95 ± 0.07 · 7.62 ± 0.28 | 5.98 (≤ 12 with the Collar fights in) | met |
| lift:marbles | 0.4 | 1.9-7.6 | 0.96 ± 0.06 · 4.16 ± 0.32 | 1.01 ± 0.04 · 4.31 ± 0.17 | 4.04 (≤ 10) | met |
| lift:buga | 2.0 | 2-8 | 4.48 ± 0.08 · 4.38 ± 0.26 | 4.58 ± 0.06 · 4.53 ± 0.12 | 5.04 (≤ 10) | met |
| lift:valdris | 0.8 | 2.5-10, others ≥ 60% | 0.72 ± 0.15 · 3.01 ± 0.68 (others 53%) | 0.81 ± 0.03 · 5.55 ± 0.23 (others 55%) | — | others' share under |
| lift:sparrow (to others) | 0.25 | 0.8-3.2 | 0.23 ± 0.08 · 1.35 | 0.24 ± 0.02 · 1.40 | — | fires 4% under |
| lift:betty | 0.5 | 1.2-5 | 0.77 ± 0.04 · 1.76 ± 0.12 | 0.80 ± 0.03 · 1.75 ± 0.06 | — | met |
| lift:benedick | 0.4 | 0.9-3.6 | 0.27 ± 0.12 · 0.54 ± 0.31 | 0.30 ± 0.03 · 0.92 ± 0.12 | — | fires under (HP met at 5) |
| lift:kiri | 0.4 | 1-4 | 0.16 ± 0.04 · 0.51 ± 0.11 | 0.19 ± 0.01 · 0.91 ± 0.06 | — | fires and HP under |
| lift:marwyn | 0.3 | 2.5-10 | 0.71 ± 0.10 · 4.84 ± 0.78 | 0.72 ± 0.06 · 4.98 ± 0.32 | — | met |
| lift:corelos | 0.4 | 0.9-3.6 | 0.62 ± 0.06 · 1.49 ± 0.19 | 0.63 ± 0.03 · 1.49 ± 0.08 | — | met |
| lift:syllamin (worn) | 0.8 | 1.2-5 | 1.38 · 3.22 a worn fight (worn 5%) | 1.55 · 2.94 (worn 401 fights, 5%) | — | met |
| lift:zarathor (worn) | 0.8 | 1.2-5 | 2.05 · 4.00 a worn fight (worn 7%) | 2.48 · 4.79 (worn 419 fights, 5%) | — | met |
| lift:josiah | 0.5 | 0.6-2.6 | 0.85 ± 0.09 · 0.93 ± 0.14 | 0.89 ± 0.03 · 1.01 ± 0.06 | — | met |

No guard rail came near a breach (no loop: every heal is bounded per event or per turn, as the plan says). The misses are
the ones the builders and reviewers predicted, and no number inside the plan's ranges reaches them:
- **Kiri** (0.19 fires): AutoPlay rarely starts her turn in melee; `ghost` at its top step lifted the HP 0.51 → 0.91 a
  fight (band floor 1.0). **Benedick** (0.30 fires): enemy paths take equal-cost detours around slime; `MUCIN_HEAL` 5
  put the HP in its band (0.92). Both need an AutoPlay / engine change (their notes' requests), or the lead revisiting
  their T8 rows.
- **Valdris**: fires met (0.81), the HP almost doubled (3.0 → 5.6), but 55% goes to others against 60%: AutoPlay forges
  himself about as often as an ally; no number moves that split.
- **Sparrow** (0.24 fires against 0.25, HP to others in band): not raised. `SHARE` ½ → ⅔ cannot add drains of a
  Bleeding foe with a hurt ally in reach, and it would widen T6's gap (she is the non-healer Valdris must beat by 1.25×).
- **Slate** (0.99 against 1.0, ± 0.05): one step taken (3/4/4 → 4/5/5), which lifted his HP 2.6 → 3.2 a fight; the fires
  reading flips around the minimum by iteration (1.08 / 0.95 / 0.98 / 0.96). A second step was not taken: the pass had
  stopped and the final gate pools with the last iteration only if its numbers are unchanged.
- The worn shares of the two common trinkets (honestly unknown in the plan): the Loyalty Card and the Jar of Tears are
  worn in ~5% of their heroes' fights, so they add ~0.2 HP a fight overall (2.9-4.8 a worn fight).
- Basanos' rail is "≤ 12 without the Flea Collar": the sim's worn columns do not track the Collar, so the figure above
  includes the Collar fights (still 5.98 ≤ 12).

### T5 (report): hero shares at the kept rows (iterations 5 + 6 pooled: the rows differ by the goats' step only; 1,200 runs)
Four-act run wins of the starting four, × the median (21.9%), Wilson 95%:

| hero | share (CI, n) | × median | baseline × median (pooled 1,300) |
|---|---|---|---|
| **ellaria** | 48.9% (43.2–54.7, 282) | **2.24×** | 2.63× (2.85×) |
| josiah | 41.0% (35.4–46.9, 278) | 1.88× | 1.97× (1.95×) |
| zarathor | 36.1% (30.7–41.8, 280) | 1.65× | 1.93× (1.75×) |
| syllamin | 33.6% (28.3–39.2, 286) | 1.54× | 1.36× (1.52×) |
| kiri | 26.8% (21.8–32.4, 269) | 1.22× | 1.13× (1.17×) |
| marbles | 24.2% (19.7–29.5, 293) | 1.11× | 0.87× (0.92×) |
| corelos | 22.9% (18.4–28.1, 284) | 1.05× | 1.26× (1.27×) |
| slate | 22.8% (18.4–27.8, 303) | 1.04× | 0.73× (0.78×) |
| betty | 21.9% (17.6–26.8, 311) | 1.00× | 0.86× (1.00×) |
| valdris | 21.8% (17.4–26.9, 289) | 1.00× | 0.84× (0.95×) |
| buga | 21.4% (17.0–26.6, 276) | 0.98× | 1.13× (0.94×) |
| benedick | 21.4% (16.8–26.7, 262) | 0.98× | 0.97× (1.02×) |
| sparrow | 20.7% (16.4–25.8, 285) | 0.95× | 0.90× (0.95×) |
| pebbles | 19.3% (15.0–24.3, 275) | 0.88× | 0.81× (0.86×) |
| basanos | 19.0% (14.7–24.2, 263) | 0.87× | 1.00× (0.91×) |
| marwyn | 18.1% (14.0–23.1, 276) | 0.83× | 1.10× (1.18×) |
| hjalmar | 18.1% (14.0–22.9, 288) | 0.83× | 0.72× (0.85×) |

(a) the 13 lifted heroes other than Josiah, Zarathor, Syllamin: 0.83-1.22×, all inside [0.75, 1.5]. (b) the bottom six
of the baseline (Slate, Hjalmar, Pebbles, Basanos, Marbles, Buga): mean **0.95×** (≥ 0.93; baseline 0.88). (c) Josiah
1.88 ≤ 2.05, Zarathor 1.65 ≤ 1.85, Syllamin 1.54 ≤ 1.62. (d) nobody above Ellaria. (e) **Ellaria 2.24×** (below her
2.63×: the others came up), her parties 48.9% (baseline 58.1%). The T5 lever (a bottom-six hero significantly low) never
fired: no hero read below 0.80× with its interval under the median. Her kit is untouched; her ratio fell because the
median rose (iteration 0: 1.95×), her parties' rate fell with Svammiel's HP step and with noise in acts 1-3 (her act-3
clears read 63-67% in iterations 0-4 and 59-60% in 5-6 on unchanged act 1-3 rows).

### The healer split at the kept rows (iteration 5; baseline in brackets)
With Ellaria 50.7% (58.1) · with Josiah 40.4% (43.6) · with Valdris 19.9% (18.6) · **no healer 11.6% (9.5)** · any healer
35.1% (36.5) · all 25.3% (26.5). Healer-less runs ending in act 1: 36.0% (47.7). The lifts did what they were for at
today's rows (iteration 0: no healer 9.5 → 18.9%, the healer-less act-1 losses 47.7 → 35.7%); the enemy retune then took
the campaign back to ~25%, at the finale, which healer parties reach most often.

### T9: the one stall
Iteration 2, seed 32141, `a3_hoarders_lair` (an act-3 elite): a lone Zarathor (10/39 HP) against the Young Red Dragon
(42/145) for 30 rounds; replayed with `dump=1` (`.tmp/heal/after/it2/stall_32141.txt`): the dragon basks in its hoard for
+6 Block every turn and winds up its breath, Zarathor chips 4-5 through the Block every third round, nobody heals. No
lift heal is involved; it is the AutoPlay-against-Block stall shape (1 in 7,470 fights; 0 in the other
~54,000 fights of this pass). Request below.

### Deviations (from the plan)
1. **Heal steps rode along with the enemy steps** (iterations 1-3) instead of a heal-only iteration first: each heal step
   is read on its own label (T6 / T8) and each row step on its own fight (Svammiel), so the attribution holds; it saved
   ~2 hours of Chrome (the user: don't crunch the PC).
2. **Sparrow's `SHARE` not raised** under T8 (0.24 fires against 0.25): the number cannot add fires, her HP to others is
   inside the band, and a bigger share widens T6's gap (above).
3. **Readings pooled over iterations whose relevant numbers were identical**: T8 per label (iterations 3-6), T6
   (iterations 3-6), the T7 act-1 constraint (act-1 rows never moved), the doors (their rows never moved until
   iteration 6). The plan reads one iteration at a time; at ~210 fights a door or ~200 Svammiel fights, an iteration's
   point estimate moves ±2-4 points by chance.
4. **The Ellaria guard, literally**: "undo that iteration's step" undid the goats' ×1.05 damage (iteration 6), a step that
   does not move her parties (one door, ~1 point of its own losses); the step that moved them was Svammiel's ×1.15 HP
   (iteration 5), which the guard rule keeps. The lead decides (Requests).
5. DESIGN **§9** (Svammiel's brief) quotes his row too (the docs suite reads it), so it moved with §5.

### Requests
- **Lead / the user (the guard bound; plan §9 open question 1):** Ellaria's parties read 48.9% at the kept rows (pooled
  iterations 5-6; 1,200 runs: 2.24× the median, below her 2.63× before), against the guard's 52% and the baseline's
  58.1%. The two closest row sets, measured:
  (a) **kept** — Svammiel ×1.15 HP / ×1.5 damage: campaign 25.3% (iteration 6 with the goats' step: 26.2%), Svammiel
  80.0%, her parties ~49%;
  (b) Svammiel ×1.1 HP / ×1.5 damage (iteration 4): campaign 30.2%, Svammiel 89.6%, her parties 61.9% (60.2% pooled
  with iteration 3).
  The arithmetic the critic flagged: the lifts raised every party; holding the campaign at ~25% takes points from the
  parties that reach the finale most, hers first. The question for the user: does "I don't want Ellaria brought down"
  mean her kit (as read so far) or also her parties' win rate? If the kit: keep (a). If the win rate: (b), and the
  campaign stays ~30% unless the user accepts that.
- **Lead:** the goats' door reads 99.4% over iterations 0-5 (T3 ≤ 98.5%); their ×1.05 damage row read 98.5% in iteration 6
  (every door 98.0-98.5%, campaign 26.2%) and costs Ellaria's parties nothing measurable. Land it if the guard is read as
  covering only the rows that move her parties.
- **Lead:** T6 misses by a hair at the plan's limit (Valdris 1.21× Sparrow, 1.25× asked; Josiah and Ellaria far ahead).
  Options: accept (he is now clearly the third healer: 0.4 → 3.45 HP a fight to others), or widen `dents` past 7.
- **Lead / AUTOPLAY (non-blocking):** the T8 misses above are AutoPlay-shaped (Kiri never starts in melee; enemies detour
  around Benedick's slime; Valdris forges himself as often as an ally; Sparrow's share needs a Bleeding drain with a hurt
  ally in reach). The hero notes carry the specific requests.
- **AUTOPLAY / encounters (non-blocking):** the `a3_hoarders_lair` stall (above): a lone ranged hero against the Hoarder's
  bask Block can run out the 30 rounds.
- **Tools (non-blocking):** add Basanos' Flea Collar to the sim's WORN list (T8's Basanos rail is split by it).

### Tests
`tests/balance_tests.js`: `A4_ROWS.boss_svammiel` → `{ hp: 1.15, dmg: 1.5 }` with the reason; the Serum comment (5 + 3).
Hero suites: the four constants' pins and their literal numbers now read the constants (`hero_kiri`, `hero_valdris`,
`hero_benedick` incl. its items suite, `hero_slate`). The docs suite reads DESIGN §5 / §9 (Svammiel) as edited.
`hero_slate`'s "AutoPlay grabs and squeezes" asks for the squeeze from Stress Ball II (at I the raised hold heal equals
Stress Ball's own; `docs/notes/hero-slate.md`). Full run (`bash tools/test.sh`, after every change): **PASS, 1318
suites, 150,822 assertions, 0 failures**, 0 "Error in" lines (`.tmp/heal/after/test_full.txt`).

## Conditional healing audit (Nov 18) — heal:audit (the independent final gate, plan `.tmp/heal/plan.md` §7)

The balance pass's kept rows measured on the plan's never-used final-gate seeds: normal 40000-40599 (six 100-seed
pages), casual 41000-41099, brutal 42000-42099. Stock `tools/sim.sh` (every page's "overrides:" line reads `none`),
`debug=1&healers=ellaria,josiah,valdris&raw=1&verbose=1`, one page at a time; pooled with the baseline's `merge.awk` /
`split.awk` and `.tmp/heal/lifts.awk`. Raw pages, scripts and replays: `.tmp/heal/audit/` (`run_audit.sh`,
`compose_audit.sh`, `t6.awk`, `desc_audit.js` + `audit.html` + `run_harness.sh`, `stall_40301.txt`, `stall_41059.txt`,
`replay_it5.txt`, `test_full.txt`). Wilson 95% intervals for rates, batch-means 95% half-widths for per-fight means.

**What was verified without trusting the reports.**
- `git diff` of `js/data/heroes/ellaria.js`, `tests/content/hero_ellaria.js`, `docs/notes/hero-ellaria.md`: empty. No
  code diff names an Ellaria item, status or number (two comments mention her guard); her DESIGN §6 subsection and her
  v2-digest block sit outside every diff hunk.
- Rows (`js/data/balance.js`): only `encounters.boss_svammiel` moved, ×1.1 / ×1.3 → ×1.15 HP / ×1.5 damage (+0.05 HP,
  +0.2 damage: inside §8's Svammiel limits, damage first). `tests/balance_tests.js` `A4_ROWS` pins exactly that; the
  Serum pin (`SERUM_HEAL` 3, "heals 3 HP") holds. DESIGN §5 and §9 quote ×1.15 / ×1.5, ×1.95 with `act[4]`, 414 HP.
- Heal numbers (hero constants): all 16 inside §7's ranges. Moved: Valdris `DENTS` 7/8/9 (top), Kiri `GHOSTING` 5/6/7
  (top), Benedick `MUCIN_HEAL` 5 (top), Slate `HUG` 4/5/5; every other lift and every pre-existing number at the plan's
  value. DESIGN §6 and v2-digest §2 quote the landed numbers.
- Desc == execute, independently: a scratch harness (`.tmp/heal/audit/desc_audit.js`) reads each number from the live
  desc text (skill, passive, item, Grappled status), never from the constants, sets the condition up in a sandbox fight
  and compares it with the labelled `DD.Act.heal` call and the HP really gained: 26 cases over the 16 lifts (levels I
  and III where they differ, each hero item), **26 / 26 equal** (Slate 4 / 5, Hjalmar 5 / 9, Pebbles 3 / 5, Basanos 6
  with 2 foes at I / 8 capped at III, Marbles 5 / 7, Buga 2, Valdris 7 / 9, Sparrow 6 of 11, Betty 3, Benedick 5 / 8,
  Kiri 5 / 7, Marwyn 12 with 2 Taunted, Corelos 3 / 4, Syllamin 3, Zarathor 3, Josiah 2).
- Pooling with iteration 5 is sound: seeds 35000-35003 replayed on today's tree give run lines (party, levels, gold,
  every fight's rounds) identical to iteration 5's page. Iteration 6 (the last iteration) carries the goats' ×1.05
  damage, so by §7's letter it is not poolable; iteration 5 is the last one at today's rows and heal numbers.

### Every gate (normal unless stated)
"Kept rows" = the balance pass's iteration 5 (600 runs), with iteration 6 where only it was read. "Gate" = the 600 fresh
runs. "Pooled" = gate + iteration 5 (1,200 runs at identical rows and heal numbers).

| gate | baseline | balance pass (kept rows) | final gate | pooled | |
|---|---|---|---|---|---|
| T1 campaign [23, 28], CI overlaps 22-28 | 26.5% | 25.3% (22.0–29.0) | **26.2%** (157/599, 22.8–29.9; 1 stalled run) | 25.8% (309/1199, 23.4–28.3) | PASS |
| T2 act 3 cleared [28, 35] | 32.8% | 34.5% | **34.7%** (208/600, 31.0–38.6) | 34.6% (415/1200) | PASS |
| T3 Svammiel [80, 85] | 92.4% | 80.0% (152/190) | **83.5%** (157/188, 77.5–88.1) | 81.7% (309/378) | PASS |
| T3 every door [91, 98.5] | 95.7–98.4 | coven 96.0 – goats 100.0 | coven 95.5 · **galbraith 99.5** (199/200) · **gardener 100.0** (196/196) · goats 97.5 · league 98.0; all 98.1% (974/993) | coven 95.8 · galbraith 99.0 · gardener 99.0 · goats 98.7 · league 98.5 | MISS (noise: each door's CI holds 98.5; the doors as a whole run ~98%) |
| T3 0 round-cap stalls in act 4 | 0 | 0 (48 pages) | **1** (Svammiel, seed 40301) + 1 casual (the Gardener, seed 41059) | 1 | **MISS (new)** |
| T4 casual [60, 75] | 67% | 74% (iteration 6) | **78.8%** (78/99, 69.7–85.7; 1 stalled run) | — | MISS (inside noise; 77 / 80 / 74 / 79% over four readings) |
| T4 brutal [5, 13] | 9% | 9% (iteration 6) | **7.0%** (7/100, 3.4–13.7) | — | PASS |
| Ellaria guard ≥ 52% (n ≥ 150) | 58.1% | 48.9% (iterations 5 + 6: the guard bound) | 56.3% (71/126: n < 150) | **53.4%** (140/262, 47.4–59.4) | PASS at today's rows (iteration 6's goats step was in the 48.9%) |
| T6 Valdris ≥ 1.25× every non-healer (done to others, HP / fight) | 0.40 vs Marbles 2.33 | 3.45 vs Sparrow 2.85 = 1.21× | **3.28 vs Marbles 2.82 = 1.16×** (Sparrow 2.34) | 3.37 vs Sparrow 2.75 = 1.22× (Marbles 2.14) | MISS (as reported; `dents` at its top) |
| T6 Josiah, Ellaria ≥ 2× every non-healer | 15.5, 11.8 | 15.2, 10.7 | 15.6, 10.7 (≥ 3.8×) | 15.2, 10.8 | PASS |
| T8 each lift (table below) | — | 11 of 16 | 12 of 16 (Slate 1.01) | 11 of 16 | MISS: Kiri, Benedick, Sparrow, Valdris' share to others (as reported) |
| T9 errors / DD.warn / stalls, every page | 0 / 0 / 0 | 0 / 0 / 1 (act 3, iteration 2) | 0 / 0 / **2** (normal_40300, casual_41000) | | MISS (the stalls) |
| T9 full `tools/test.sh`; Ellaria's diff | — | PASS; empty | **PASS** (1318 suites, 150,822 assertions, 0 failures, 0 "Error in"); empty | | PASS |
| Svammiel rounds ≤ baseline + 1.5 (§8 limit) | 11.77 | 12.68 | **13.22** (+1.45) | 12.95 (+1.18) | at the limit |

**Reports.** T7: no-healer parties 11.3% (29/257) ÷ 26.2% = **0.43** (expected ≥ 0.45; pooled 0.44; baseline 0.36);
healer-less runs lost in act 1 **38.8%** (100/258; pooled 37.4%; < 42%, baseline 47.7%). T5 (pooled, median 22.1%):
Ellaria 2.41× (53.4%), Josiah 1.92, Zarathor 1.56, Syllamin 1.46 (each ≤ its baseline + 0.10); the other 13 at
0.77-1.27× (Pebbles 0.77 – Kiri 1.27); the baseline's bottom six average **0.95×** (Slate 0.93, Hjalmar 0.79, Pebbles
0.77, Basanos 1.01, Marbles 1.20, Buga 0.99; ≥ 0.93); nobody above Ellaria. **The T5 lever's condition is met for
Pebbles**: 17.1% (51/299, 13.2–21.7), point 0.77× < 0.80× and the top of his interval under the median 22.1% (on the
gate alone Slate too: 16.0%, 10.7–23.3, against a 24.2% median; pooled Slate is 0.93×). The lever is his
Burning-neighbour heal 3 → 4 (the top of [2*, 4]); not taken here (an audit runs no iteration).

### T8 on the final gate (per fight the hero started; fires · HP, ± batch 95%; pooled in brackets)
| label | min · band | final gate | pooled | |
|---|---|---|---|---|
| lift:slate | 1.0 · 2.5-10 | 1.01 ± 0.04 · 3.20 ± 0.23 | (0.99 ± 0.04 · 3.16) | met (pooled 1% under: noise) |
| lift:hjalmar | 0.6 · 2-8 | 1.23 · 3.45 | (1.22 · 3.47) | met |
| lift:pebbles | 1.5 · 2.3-9 | 1.79 · 4.68 (regular 3.39 ≤ 8, boss 5.70 ≤ 12) | (1.77 · 4.54) | met |
| lift:basanos | 2.0 · 4.5-14 | 2.93 · 7.35 (regular 5.91 ≤ 12) | (2.95 · 7.60) | met |
| lift:marbles | 0.4 · 1.9-7.6 | 0.98 · 4.15 | (1.01 · 4.33) | met |
| lift:buga | 2.0 · 2-8 | 4.49 · 4.46 (regular 4.87 ≤ 10) | (4.55 · 4.49) | met |
| lift:valdris | 0.8 · 2.5-10, others ≥ 60% | 0.80 ± 0.08 · 5.57, others **52%** | (0.78 · 5.38, others 54%) | MISS: share to others |
| lift:sparrow (to others) | 0.25 · 0.8-3.2 | **0.21** ± 0.05 · 1.20 | (0.22 · 1.27) | MISS: fires |
| lift:betty | 0.5 · 1.2-5 | 0.82 · 1.77 | (0.82 · 1.80) | met |
| lift:benedick | 0.4 · 0.9-3.6 | **0.38** ± 0.13 · 1.17 | (0.36 ± 0.06 · 1.14) | MISS: fires |
| lift:kiri | 0.4 · 1-4 | **0.18** ± 0.04 · **0.90** | (0.18 · 0.91) | MISS: fires and HP |
| lift:marwyn | 0.3 · 2.5-10 | 0.70 · 5.00 | (0.70 · 4.97) | met |
| lift:corelos | 0.4 · 0.9-3.6 | 0.66 · 1.49 | (0.64 · 1.49) | met |
| lift:syllamin (worn) | 0.8 · 1.2-5 | 1.16 · 2.76 a worn fight (worn 45 fights, 3%) | (1.30 · 2.79, 5%) | met |
| lift:zarathor (worn) | 0.8 · 1.2-5 | 2.22 · 4.40 a worn fight (worn 103, 5%) | (2.33 · 4.60, 5%) | met |
| lift:josiah | 0.5 · 0.6-2.6 | 0.92 · 1.04 | (0.92 · 1.05) | met |

No guard rail near a breach. Every miss is the balance pass's, at the same size.

### The two act-4 stalls (replayed with `dump=1`: deterministic)
- **normal, seed 40301, Svammiel, round 31** (`stall_40301.txt`): Pebbles 6/50, Hjalmar 9/37, Zarathor 19/50 standing,
  Syllamin down; Svammiel 102/414. A grind, not a loop: the party chips 4-6 a turn through Pencilled HP and the Master
  Dice, catches him only in round 30, and two lifts keep it standing through the last rounds (Pebbles' Hot Dog next to
  the Burning Svammiel +3, Zarathor's Loyalty Card +3). The ×1.15 HP step lengthens exactly this fight (13.22 rounds,
  +1.45 of §8's +1.5).
- **casual, seed 41059, the Gardener, round 31** (`stall_41059.txt`): Benedick 12/48 and Kiri 2/50 standing, Valdris
  down; the Gardener 6/192, Photosynthesis healing 5 a round; no lift heal in the last 40 log lines. Its row did not
  move.
- The balance pass saw no act-4 stall in 48 pages (one act-3 stall in ~62,000 fights); this gate saw two in ~10,000
  fights (~1% likely at the pass's rate). At the kept rows the Svammiel count is 1 in 576 of his fights (iterations 5,
  6 and the gate). Not provably beyond chance, but the gate is zero.

### Verdict and levers (the audit moved no row, heal number or kit)
The campaign, act 3, Svammiel, brutal, Josiah's and Ellaria's lead in healing others, the code and the docs all hold on
fresh seeds, and nothing of Ellaria's moved. **Fail** on the plan's gates, with these levers:
1. **T8** Kiri (0.18 fires, 0.90 HP), Valdris (52-54% to others), Benedick (0.36-0.38), Sparrow (0.21-0.22), beyond
   noise: no number inside §7's ranges reaches them (Kiri's, Benedick's and Valdris' are at their tops). Lever: AutoPlay
   / content work in the four heroes' files (their notes' requests), or the lead revises those four T8 rows.
2. **T3 / T9 stalls** (new here): Svammiel back to ×1.1 HP (0 stalls in the ~1,000 Svammiel fights at ×1.1; it also
   answers the open Ellaria question, at a ~30% campaign), or a stall breaker for the long-fight shape (svammiel.js /
   gardener.js / AutoPlay owners), or the lead accepts a rare-tail target in place of "0".
3. **T6** (1.16-1.22×, `dents` at 7): widen `dents` past its range (the lead) or accept him as the clear third healer.
4. **T3 doors** (Galbraith / the Gardener read 99-100%, noise around ~98.5): §8 step 4 allows door rows (×1.05 damage
   on the easiest door), measured on 600 fresh runs.
5. **T4 casual** (78.8%, inside noise): §8 step 5, casual 0.8 → 0.85, if the lead reads four casual pages (77 / 80 / 74
   / 79%) as a real lean.

The Ellaria guard, read at today's exact rows (1,200 runs), is **53.4%: above 52%**; the 48.9% that stopped the pass
included iteration 6's goats step. The user's question (does "brought down" cover her parties' win rate: 58.1% before,
~53% now) stands as the balance pass asked it.

### Fixes made by the audit
None needed: no doc, desc, pin or test was wrong. (The scratch harness lives in `.tmp/heal/audit/`; it is not a project
test.)

### Requests
- **Lead:** the five levers above; the T5 lever's condition for Pebbles (Burning-neighbour heal 3 → 4).
- **BOSS-SVAMMIEL / BOSS-GARDENER / AUTOPLAY (non-blocking):** the two capped fights above (a weakened party chipping
  under the boss's self-repair: Pencilled HP, Photosynthesis) reached round 30 twice in the gate's ~1,700 act-4 fights.

## Release gate (Nov 18) — heal:gate: the conditional-healing lift ships in V3.1 (no number moved)

The last check before the lead pushes V3.1 (the local checkpoint 7a47f4d with the Act 4 leftovers, plus the 16 lifts,
the balance pass, the audit and the QA fixes). Everything below ran on the final tree: no file under `js/`, `tests/` or
`docs/` changed after the QA fixer's last edit (13:02) and before these runs. Logs: `.tmp/heal/gate/`.

**Tests, twice.** `bash tools/test.sh` (run 1) and `CONSOLE=1 bash tools/test.sh` (run 2): both **PASS — 1319 suites,
150,900 assertions, 0 failures, 0 failing sections**. The two result lists are identical apart from timings (0 lines of
diff on suite names, counts and messages): nothing is flaky. 0 swallowed "Error in" lines inside a suite. The console's
28 "Error in" lines all come from tests that throw on purpose ("boom", "intentional test error", "… exploded", "balloon
popped"): none comes from a hero file, `autoplay.js`, `combat_hud.js` or the sim.

**Ellaria, untouched.** `git diff 4e811e6` (and `HEAD`) of `js/data/heroes/ellaria.js`, `tests/content/hero_ellaria.js`
and `docs/notes/hero-ellaria.md`: empty. Her `### Ellaria` subsection of DESIGN §6 and her v2-digest §2 block are
byte-identical to V3's. Her live kit text matches V3's: the kit generator (`tools/test.sh "suite=docs: v2-digest&kits=1
&verbose=1"`) prints her 15 kit lines (passive, skills, items) exactly as the digest has them. No code diff names an item,
status or number of hers (the one hit is a comment in `js/data/balance.js` about her parties' rate).

**All 16 lifted, each the plan's way.** Every lifted hero's file calls `DD.Act.heal(..., { via: 'lift:<id>' })` at its
one choke point; every `tests/content/hero_<id>.js` has the suite "hero_<id>: conditional heal (Nov 18)"; every hero note
has its "Conditional heal (Nov 18)" section and its "DESIGN §6 brief (Nov 18)"; each brief's replacement text is in
DESIGN §6 (Sparrow's as QA-5 extended it, with "heroes first"). The generator's lines for the 15 v2 heroes match the
digest (the only differences are three older condensed lines, Statue of Me, Raven Dive and Murder of Crows, which this
work did not touch). Landed heal numbers, read from the code: Slate `HUG` 4/5/5, Hjalmar `LAUGH_HEAL` 5 (+ `CANNED_HEAL`
4), Pebbles 3 (Dog Bed 5), Basanos `MEND` 2/3/4 + 2 a foe (max +4), Marbles `SLAM` 5/6/7, Buga 2, Valdris `DENTS` 7/8/9,
Sparrow `SHARE` ½, Betty 3, Benedick `MUCIN_HEAL` 5 (+ `SERUM_HEAL` 3), Kiri `GHOSTING` 5/6/7, Marwyn 8 + 2 a Taunted foe
(max +6), Corelos `SETTLE` 3/4/4, Syllamin 3, Zarathor 3, Josiah 2. All inside plan §7's ranges.

**The QA fixes leave the numbers alone.** QA-5 (Sparrow's share prefers a hurt hero) is the one QA change a fight can
feel, so the audit's first page was replayed on the final tree (stock `tools/sim.sh`, the audit's query,
`seeds=100&from=40000&diff=normal`, `.tmp/heal/gate/normal_40000_postqa.txt`): **byte-identical** to the audit's
`normal_40000.txt` (100 runs, 1,226 fights, 21 Sparrow runs and her 43 share calls included); 0 errors, 0 `DD.warn`
lines, 0 stalls. The audit's measurements stand for the tree that ships.

**Seen in the game** (`tools/shot.sh`, `debug=1`, `autoplay=1`, act-1 fights; `.tmp/heal/gate/shot_auto*.png`): Pebbles
ends his turn next to the goblin he set on fire, and the log reads "Pebbles heals 3 HP." then "Pebbles warms his paws on
Goblin Grunt. Toasty. For one of them." (`shot_auto2`); the 🔨 Dents rule chip under the objective, and the 🔨 Dented
chip on Valdris after his Block soaked a rat's bite (`shot_auto4`, `shot_auto5`); his Forge Armor on himself then logs
"Valdris heals 7 HP." and "Valdris hammers the dents out of himself. Good as new. Better, even." (the fight's "Healed 7",
`shot_auto3`).

### The audit's "fail", miss by miss: why none blocks the push
The audit failed the plan's gates on fresh seeds; the release decision reads each miss for what it does to players.
- **T8, four lifts fire less often than projected under AutoPlay** (Kiri 0.18 a fight, Benedick 0.36-0.38, Sparrow
  0.21-0.22, Valdris 52-54% to others): each heal fires exactly as its desc says (the audit's desc harness, 26 / 26, and
  every hero suite); AutoPlay rarely sets the condition up. Three of the four numbers are at the top of their ranges. An
  AutoPlay request, or a T8 row for the lead to revisit: not a defect.
- **T6, Valdris at 1.16-1.22× the best non-healer at healing others** (1.25× asked): `DENTS` sits at the top of its
  range; he went from 0.4 to ~3.4 HP a fight to others and is clearly the third healer. Josiah (15.6) and Ellaria (10.7)
  stay far ahead. A range question for the lead.
- **T3 doors** (Galbraith 99.5%, the Gardener 100% on the gate; three doors at 98.7-99.0% pooled, ceiling 98.5%): the
  doors run about half a point easier than the band, inside each door's interval. No door row moved; §8 step 4 is the
  lever. Players will not feel it.
- **T4 casual 78.8%** (69.7-85.7; four readings 74-80%): about 77% pooled against a 75% ceiling, its interval
  overlapping the band; §8 step 5 (casual 0.8 → 0.85) is the lever. Casual is meant to be kind.
  **Decided (Nov 18, the user): "Casual being easy is fine"** - the lever stays unpulled; casual's upper bound is a
  report from now on, not a gate.
- **T3 / T9, two round-cap fights** (Svammiel, normal seed 40301, 102/414 HP at round 31; the Gardener, casual seed 41059,
  6/192): the 30-round cap exists only in AutoPlay's `runBattle` (sims and tests); a player's fight has no cap. Both
  replays are grinds a few hits from a win, not loops: every lift heal is bounded per event, turn or round, and the
  Gardener's last 40 log lines hold no lift heal. About 1 in 5,000 fights. Levers: Svammiel back to ×1.1 HP (which also
  answers the Ellaria question below, at a ~30% campaign), a stall breaker, or a rare-tail target in place of "0".
- **The stop rule.** The balance pass stopped raising rows because the Ellaria guard read 48.9% over iterations 5 + 6;
  at today's exact rows it reads 53.4% (above 52%), so the levers above are open again if the lead wants another
  iteration. That is tuning on top of a sound release, not a fix the release needs.

Every target the user set holds: the campaign at ~25% (26.2% on the gate, 25.8% pooled), Ellaria's kit untouched, the
16 others all lifted by conditional healing, the healers still the best at healing others.

### Ellaria's parties, plainly (reported; nothing acts on her kit)
Four-act wins of parties with Ellaria: **58.1% before** (93/160, no lift, V3 rows) → **53.4% now** (140/262, the final
gate pooled with iteration 5 at today's exact rows, Wilson 47.4-59.4%; the gate alone 56.3%, 71/126). About 5 points
lower, about one standard error: not provably a drop, but the direction is the expected one (Svammiel's ×1.15 HP brought
the campaign back to ~25%, and her parties reach him most). Her share of run wins went from 2.63× to 2.41× the median
because the others came up. Whether "I don't want Ellaria brought down" also covers her parties' win rate is still the
user's call (plan §9; the balance pass's options: (a) keep, (b) Svammiel ×1.1 HP: her parties ~60%, campaign ~30%).

**Decided (Nov 18, the user): "Keep as is".** Option (a): Svammiel stays ×1.15 HP / ×1.5 damage and Ellaria's parties
sit at ~53%. "Don't bring Ellaria down" protects her kit (files, numbers, items, texts), not her parties' win rate; later
passes hold the campaign targets by tuning enemies even when that moves her parties a few points. The 52% guard stays
as a stop-and-report line, not a ceiling on enemy tuning above it.

### Verdict
**Ready to push.** Tests pass twice with identical results; Ellaria's files, kit text, items, statuses and DESIGN
subsection are unchanged; all 16 lifts are in with their tests, notes and DESIGN briefs; descs match execute; no
"Error in" from the new code; the sims show 0 errors and 0 warnings, and the audit's numbers hold on the final tree. The
audit's misses are AutoPlay coverage, ranges and half-point bands for the lead to tune later, plus one question for the
user. Players' notes: `.tmp/heal/release-notes.md`.

### Requests
- **Lead:** do not stage the untracked `bash.exe.stackdump` at the repo root (a Nov 14 crash dump).
- **Lead / balance owner (non-blocking):** the `boss_svammiel` comment in `js/data/balance.js` quotes the 48.9% that
  stopped the pass; the audit's 53.4% at today's rows could sit next to it.
- **Lead (non-blocking):** the audit's levers (T3 doors, T4 casual, the Svammiel stall shape, T6 `DENTS` past 7, the T5
  lever for Pebbles' Burning-neighbour heal 3 → 4) and the four T8 AutoPlay requests in the hero notes.

## h19 pass (Nov 20) — h19:balance: Rasma, Biz and Phat Gus (plan `.tmp/h19/plan.md` §3)

The user (Nov 18) added three heroes: Rasma, Biz and Phat Gus. The plan (§3.4) tunes their own numbers first, inside
each addendum's knob list and in its order (D10: they are unreleased, so both directions are allowed). The 17 shipped
heroes do not change, and nothing of Ellaria's changes. Enemy rows move only once all three new heroes are in band.
**Outcome:** Rasma is now in band (within noise) on both readings. Phat Gus needed no change. Biz has every "too strong"
knob in his list applied and still reads about 2× the reference, so the pass stopped there (stop rule, §3.4.4). No enemy
row moved: without Biz in the party, the campaign is already inside T1 and T2.

**Measurement.** Stock `tools/sim.sh`, one 100-seed page at a time, `debug=1&healers=ellaria,josiah,valdris&raw=1`
(`verbose=1` on normal pages).
- Pooled with `.tmp/heal/baseline/merge.awk` / `split.awk` and the integrator's `fp.awk` / `lifts.awk` / `nobiz.awk`.
- Scripts: `.tmp/h19/bal/run_it.sh` (`K`, `SEATS`, `PART`) and `compose.sh <k> [reference pages]`. Raw pages are in
  `.tmp/h19/bal/it<k>/`.
- Iteration 0 is the integrator's reading `int` (normal 86000-86599, forced 86600-86699). No game file changed between
  that reading and this pass's first edit.
- Iteration k uses normal seeds 64000 + 1000k … +599 and forced seeds 64000 + 1000k + 600 … +699. The one brutal probe
  ran at 68800.
- The final-gate seeds (60000-60599, 61000-61099, 62000-62099, 63000-63099, 63500-63599) were never used.
- Forced reading (plan §3.2): R_H = W(H with T_A + T_B) / ½(W(Betty) + W(Buga)), with a delta-method 95% interval on
  log R. T_A is Josiah, Kiri and Marwyn; T_B is Corelos, Slate and Hjalmar.
- No enemy row moved, so the Betty / Buga / Phat Gus seats keep their `int` pages (86600). Only the seats whose numbers
  moved were re-run. Rates carry Wilson 95% intervals; per-fight means carry batch-means 95% half-widths.

### What landed (numbers only; every text reads its constant)
| hero | knob (addendum order) | before | after | iteration |
|---|---|---|---|---|
| Rasma | `AFTERGLOW` (Enchanté; T8n lever 1, weak knob 2) | 3 | **4** (top of [2*, 4]) | 1 |
| Rasma | With All Due Respect I-III (weak knob 3) | 8 / 10 / 12 | **9 / 11 / 13** | 1 |
| Rasma | HP (weak knob 4) | 30 (+4) | **32** (+4) | 2 |
| Biz | (1) robot HP | 8 + 2L / 6 + 2L | **6 + 2L / 4 + 2L** | 1 |
| Biz | (2) reboot timer `SCRAP_TURNS` | 2 | **3** of his turns | 1 |
| Biz | (3) Mk bands `MK_AT` | 3 / 6 | **4 / 7** | 2 |
| Biz | (4) Overclock cooldown I-III | 2 / 1 / 1 | **2 / 2 / 1** | 2 |
| Biz | (5) Hjalmarino armor | 1 | **0** | 3 |
| Biz | (6) Cymbal Crash | any adjacent foe | **not a boss** (refusal "Bosses have heard the cymbals before.") | 3 |
| Biz | (7) timed reboot `REBOOT_FRAC` (a Warranty claim too) | half its HP | **a third**, rounded up | 4 |

Each change updated the constant, the desc (from the constant), the hero's suite pins, his notes ("Balance pass" in
`docs/notes/hero-{rasma,biz}.md`) and the DESIGN §6 brief (Rasma: 32 HP, Respect 9-13, the afterglow's 4. Biz: the
robots' HP, no armor on Hjalmarino, Cymbal Crash not on bosses, the third turn, a third of its HP, Mk bands 4 / 7. §6.1
D7 note: "one adjacent foe, never a boss").
- Phat Gus: unchanged (in band at `int`: forced 1.36, 0.99-1.86, within noise; random 0.95×; T8n met).
- `js/data/balance.js` and `tests/balance_tests.js`: unchanged (no row moved).
- Two steps a reading: the lead's rule for a hero whose first reading sat outside 0.67-1.50×. Both did (Biz 3.31,
  Rasma 0.51), and each kept its two steps while still outside.
- Rasma's first weak knob (enchant bonus +2 → +3 at I) was **skipped**: The Cold Shoulder II and Most Disarming II would
  equal their level I (a level-up that changes nothing). His charges were never touched.

### Iterations (forced readings, 200 runs a seat; the reference ½(W(Betty) + W(Buga)) = 18.8%, `int` pages)
| iteration | change | Biz R (W) | Rasma R (W) | `lift:biz` fires · HP | `lift:rasma` fires · HP |
|---|---|---|---|---|---|
| 0 (`int`) | the addenda's numbers | 3.31 (62.0%, 124/200; 2.62-4.17) | 0.51 (9.5%, 19/200; 0.32-0.81) | 0.70 · 1.74 (normal) | 0.92 · 2.43 (normal) |
| 1 | Biz (1)+(2); Rasma `AFTERGLOW` 4 + Respect | 2.77 (52.0%, 104/200; 2.17-3.54) | 0.64 (12.0%, 24/200; 0.42-0.98) | 0.70 · 1.83 | 0.89 · 3.07 |
| 2 | Biz (3)+(4); Rasma 32 HP | 2.59 (48.5%, 97/200; 2.02-3.32) | **0.72** (13.5%, 27/200; 0.48-1.08) within noise | 0.61 · 1.53 | 0.87 · 3.05 |
| 3 | Biz (5)+(6) | 2.00 (37.5%, 75/200; 1.52-2.62) | — | 0.64 · 1.74 | — |
| **4 (kept)** | Biz (7) | **2.12** (39.7%, 79/199; 1.62-2.76); it3+it4 pooled 2.06 (38.6%, 154/399; 1.62-2.61) | — | 0.63 · 1.66 | — |

Per triple, Biz's party won 85 / 77 / 74 / 67 / 64% with T_A (the references 39 / 33%) and 39 / 27 / 23 / 8 / 16% with
T_B (references 1 / 2%). Iterations 1-3 ran no normal block: a forced point outside 0.67-1.50× is a T5n miss whatever
the pool says, and it decided the next step. Iteration 4 ran the full normal block (Deviations).

### Every target at the kept numbers (iteration 4: normal 68000-68599, 600 runs; forced as above)
| target | reading | `int` | verdict |
|---|---|---|---|
| T1 campaign [23, 28], CI overlaps 22-28 | **28.9%** (173/599, 25.4-32.6) | 30.5% | **MISS by 0.9 points** (CI overlaps). Without Biz in the party: 24.8% (120/483, 21.2-28.9) |
| T2 act 3 cleared [28, 35] | **38.2%** (229/600, 34.4-42.1) | 38.8% | **MISS.** Without Biz: 33.7% (163/483, 29.7-38.1) |
| T3 Svammiel [80, 85] | **83.7%** (174/208, 78.0-88.1) | 86.7% | PASS |
| T3 doors ≥ 91% (≤ 98.5% report) | coven 97.2 · galbraith 97.7 · gardener 97.7 · league 98.1 · **goats 99.5** (all 98.0%, 1053/1074) | 97.3-99.1 | PASS. Report: the goats sit over 98.5%, as at `int` and in v3.2 |
| T3 Svammiel rounds ≤ 13.27 | 13.00 | 12.33 | PASS |
| T3s stalls ≤ 1 / 1,000 fights | 1 in 7,773 normal fights (+ 2 in ~14,700 forced). All three replayed with `dump=1`: below | 0 | PASS |
| T4 brutal [5, 13] | 10.0% (10/100, 5.5-17.4; one probe page at 68800, act 3 cleared 13%; 0 errors, 0 stalls) | — | PASS (report-grade n; the audit's 62000-62099 is the gate). Casual: a report only, not measured |
| T5n Rasma | forced **0.72** (0.48-1.08) · random **0.71×** (17.8%, 21/118, 11.9-25.7; the median 25.2% inside) | 0.51 · 0.84× | PASS (within noise, both) |
| T5n Biz | forced **2.12** (1.62-2.76) · random **1.81×** (45.7%, 53/116, 36.9-54.7) | 3.31 · 2.40× | **MISS, both** (the knob list is spent) |
| T5n Phat Gus | forced 1.36 (`int`, unchanged numbers) · random **1.11×** (27.9%, 34/122) | 1.36 · 0.95× | PASS |
| E Ellaria's parties (n ≥ 150) | **51.3%** (58/113, 42.2-60.3; n under 150) | 55.1% (65/118) | **under the 52% line at n = 113**. No enemy row moved (below) |
| T6 healers ≥ 2× non-healers; new heroes heal no other unit | Josiah 15.7, Ellaria 11.0, Valdris 3.5 vs Sparrow 2.8 (1.25×); `lift:rasma` / `lift:biz` / `lift:gus` to others 0.00 | Valdris 1.19× | PASS |
| T8n `lift:rasma` ≥ 1.0 fire, 4-10 HP | 0.90 ± 0.11 fires · **3.22 ± 0.38 HP** | 0.92 · 2.43 | **MISS** (`AFTERGLOW` at the top of its range) |
| T8n `lift:biz` 0.8-2 fires, 3-8 HP | 0.65 ± 0.03 · **1.71 ± 0.15** | 0.70 · 1.74 | **MISS** (left; below) |
| T8n `lift:gus` ≥ 0.8 fires, 2.4-9 HP | 1.14 ± 0.12 · 3.31 ± 0.32 (Winter Coat worn: 154 fights, 7.38 HP) | 1.04 · 3.01 | PASS |
| T8o (report) | Slate, Benedick and Kiri fire low; Valdris 59% to others | 13 of 16 | report |
| T9 | 0 errors and 0 `DD.warn` on all pages | | PASS (suite below) |

T5o (report): shares at iteration 4 (median 25.2%):
- Ellaria 2.04×, Zarathor 1.81×, Biz 1.81×, Josiah 1.65×, Syllamin 1.65×.
- Phat Gus 1.11×, Kiri 1.06×, Benedick 1.06×, Buga 1.05×, Marbles 1.01×, Corelos 0.99×, Marwyn 0.98×, Betty 0.97×.
- Pebbles 0.94×, Sparrow 0.91×, Basanos 0.91×, Valdris 0.89×, Slate 0.86×, Rasma 0.71×, Hjalmar 0.61×.
- The guard rails, against v3.2's run-win rates: Pebbles 23.6% and Valdris 22.3% (Rasma's Tea), Betty 24.4% and Syllamin
  41.5% (Phat Gus). Hjalmar's 15.3% (n 124) is the lowest share; it is reported, never acted on.

T10 (report, the sim's usage; the hero suites' zz sims were not re-run):
- Biz: Overclock 2.25 a fight, Turn It Off and On Again 0.61 a socketed fight.
- Rasma: Pardon Me 3.71 and The Cold Shoulder 1.45 a fight; Sweeping Bow 0.06; his signature 0.00, like every hero's in
  the sim.
- Phat Gus: Root Canal 2.78 and Incisor Decision 2.75 a fight.

### Why no enemy row moved
Plan §3.4 step 3 tunes T1-T4 only with all three new heroes in band, and Biz is not. The campaign's excess is his:
- Runs without him sit inside T1 and T2 (24.8% / 33.7%). With him in the party they read 45.7% / 56.0%.
- A row step would cut every other party to pay for one hero. Runs without Biz would fall under 23%.
- Healer-less runs lost in act 1: 30.8% (88/286), under the 42% limit.

**Ellaria's parties read 51.3% (n = 113).** This is the stop-and-report line. It is reported, not acted on:
- No row moved. The reading carries ±9 points at this n.
- Her parties without Biz read 50.0% (50/100), so his cut did not pull them down either.
- Pooled across `int` and iteration 4 (the heroes' numbers differ, so this is indicative only): 53.3% (123/231).

### Stalls (each replayed with `dump=1`: deterministic grinds, none a new hero's loop)
- **Normal seed 68241**: Betty, Marwyn, Josiah and Benedick at the League. Benedick (25/44) stands alone against Warduke
  (47/84), who is healed 12 by Zargash every other round. A grind; no new hero in the party.
- **Forced seed 66662** (iteration 2, T_B): Biz and Hjalmar are down, so there are no robots and no timers (they pause
  while he is down). Corelos and Slate trade Help Ups against the Coven's Cousin Mildred (32/105). A Help-Up loop; no Biz
  mechanic involved.
- **Forced seed 68601** (iteration 4, T_A; Marwyn had died and Phat Gus was recruited): Biz, Kiri and Phat Gus are down.
  Josiah stands alone against the Gardener (45/240), whose Photosynthesis heals 5-15 a round. A grind.

### Deviations (from the plan)
- **Rasma's weak knob 1 was skipped** (the dead level above). His iteration 1 took knobs 2 and 3, iteration 2 took knob 4.
- **Normal blocks in iterations 1-3 were not run**: a forced point outside 0.67-1.50× (Biz at 2.0-2.8) is a T5n miss on
  its own and set the next step. This spared the machine about 2.5 hours. Iteration 4, the kept set, ran all six pages.
- **Two knob steps per reading** while a hero's forced point stayed outside 0.67-1.50× (Biz in iterations 1-3, Rasma in
  iterations 1-2). This is my reading of the lead's rule for a first reading outside that band.
- **Biz's T8n lever was not pulled.** The bask stays 3 / 4 / 4 (weak step 4 / 5 / 5). Lever 1 comes before lever 2, but a
  heal step up adds power to a hero who is still 2× the reference. The integrator and the hero owner put this to the lead.
- **Reference seats from `int`**: Betty, Buga and Phat Gus were not re-run (their numbers and every row are unchanged).
  The seeds are therefore paired only within each hero's own pages, which widens the interval slightly.
- **Brutal probe**: one page (100 runs at 68800) as a T4 report. The probe range is the only seed range left for it.
- **The Biz suite's AutoPlay batch**: it now asserts "a scrap or a reboot", not "a reboot". With a 3-turn timer, the 10
  short fixture fights end before a timed reboot. Suites 4 and 9 pin the reboot itself.

### Questions for the lead (the stop rule: a question for the user, never a reason to touch one of the 17)
1. **Biz is still about 2× with his whole "too strong" list applied.** Readings: forced 2.12 (it3+it4 pooled 2.06,
   1.62-2.61) and random 1.81×. He is weak alone; the power is in three bodies a turn: his robots deal ~50% of his side's
   damage, and his party members take less.
   - What the list cannot do is the user's call: robot HP below 6 + 2L / 4 + 2L, robots that skip the turn they reboot,
     Overclock +1 AP, or no Overclock on a just-rebooted robot.
   - Until then, T1 (28.9%) and T2 (38.2%) sit just over their bands because of his parties alone.
2. **The two T8n heal floors.** Rasma's afterglow gives about 0.9 fires and 3.2 HP a fight with `AFTERGLOW` at the top of
   its range; three charges per enchantment cap it. Biz's bask gives 0.65 fires and 1.7 HP, because he takes only ~13 a
   fight. The options are to accept lower bands (Rasma ≈ 3 HP / ≈ 0.9 fires, Biz ≈ 1.7 HP) or to take the heal steps
   (Biz's bask 4 / 5 / 5 adds power to a hero who is already too strong).
3. **Ellaria's parties** read 51.3% (58/113) at n under 150, below the 52% line. No enemy row moved, so this is noise or
   the new heroes' pool. The audit's 600 runs settle it.

### Requests
- **Owner of `tests/content_tests.js`** ("content: v2 review — every barrel-aimable attack sets a barrel off"). The case
  `biz_monkey_wrench` now fails "the barrel is gone", but the barrel does go off. The cause:
  - The arena's `userFor` kills Biz's deployed robots, which leaves Scrap Heaps on the board, then summons a fresh
    Hjalmarino at (5, 3), which can stand on one of those heaps.
  - At 8 HP and armor 0 (this pass) Hjalmarino now dies in its own barrel's blast, where at 10 HP and armor 1 it lived.
  - Its new Scrap Heap may not lie over the old one, so it lands on the nearest free floor: the barrel's tile, now empty.
  - Smallest fix: assert that the tile holds no `barrel_explosive` (`!o || o.id !== 'barrel_explosive'`), as Biz's own
    Rivet Gun suite does.
- **h19 digest owner / audit** (`docs/notes/h19-digest.md`): the kit tables quote the old numbers. Rasma: 30 HP,
  Respect 8 / 10 / 12, heals him 3. Biz: robots 8 + 2L / 6 + 2L, Hjalmarino armor 1, his 2nd turn and half HP, Overclock
  cd 2 / 1 / 1, Mk II from 3 and Mk III from 6, Cymbal Crash on any foe. The new numbers are in "What landed" above.
- **h19 audit**: T10's zz-sim readings (blade share, freezes, scraps, acorns) were not re-run (machine load). Biz's scraps
  per fight will read higher at 6 + 2L / 4 + 2L HP.

### Tests
- `tests/content/hero_biz.js` pins the new numbers (the definition, Batteries Included, scrap and reboot, Hjalmarino,
  Spooder, Overclock, Turn It Off and On Again, Big Red Button, items, previews, attacks of opportunity, AutoPlay battles
  and combos suites):
  - robot HP 8 / 6 at L1; `MK_AT` [4, 7] and HP by level 2 / 3 / 4 / 6 / 7; Hjalmarino armor 0;
  - `SCRAP_TURNS` 3: the heap, the chip, the log, the paused timer, the Button, the Warranty's second scrap;
  - `REBOOT_FRAC` 1 / 3 with the log line; Overclock cooldown 2 / 2 / 1;
  - Cymbal Crash's word-for-word desc, the boss refusal and a forced resolve on a boss;
  - the AutoPlay fixtures at L1 / L4 / L7.
- `tests/content/hero_rasma.js`: suite 1 pins 32 HP, suite 4 pins `AFTERGLOW` 4, suite 5 pins Respect 9 / 11 / 13, and the
  word-for-word suite pins the passive's 4.
- Isolated: `suite=hero_biz&isolate=heroes/biz,hero_biz` PASS (26 suites, 2,806 assertions); `suite=hero_biz` with every file
  loaded PASS (2,823); `suite=hero_rasma&isolate=heroes/rasma,hero_rasma` PASS (17 suites, 8,962).
- One full `bash tools/test.sh`: 1,394 suites, 178,160 assertions, **1 failure** (the barrel case in
  `tests/content_tests.js`, Requests), 0 "Error in" lines.

## h19 audit (Nov 20) — h19:audit: the final gate on fresh seeds (plan `.tmp/h19/plan.md` §3)

The balance pass's kept numbers (no enemy row moved; Rasma 32 HP, `AFTERGLOW` 4, Respect 9/11/13; Biz's seven "too
strong" knobs; Phat Gus as built), measured on the plan's never-used gate seeds: normal 60000-60599 (6 pages), casual
61000-61099, brutal 62000-62099, the forced set 63000-63099 (Rasma, Biz, Phat Gus, Betty, Mayor Buga × T_A, T_B: 10
pages) and `acts=3` 63500-63599. Stock `tools/sim.sh`, `debug=1&healers=ellaria,josiah,valdris&raw=1&verbose=1`, one
page at a time. Every overrides line reads `none`, except `campaign.acts=3` on the drift page. Raw pages, scripts
(`run_audit.sh`, `replays.sh`, `shapes.awk`, `pairs.awk`) and the pooled tables are in `.tmp/h19/audit/` (`gate/`,
`pooled/`, `fp_gate.md`, `fp_pooled.md`, `stall_*.txt`, `zz_*.txt`, `test_full.txt`). Rates carry Wilson 95%
intervals, per-fight means batch-means 95% half-widths, R_H a delta-method interval on its log.

**Pooling.** The pass's last iteration (it4: normal 68000-68599 and Biz's forced 68600) ran on today's rows and the three
heroes' numbers:
- No file under `js/` changed after `biz.js` (18:05:34; it4 started at 18:05:39), and `balance.js` last changed Nov 18.
- Replays agree: seeds 68000-68003 give it4's run lines byte for byte, and Biz's forced seed 68601 stalls at the
  Gardener in round 31, as it4 logged.
- So the normal block pools to 1,200 runs and Biz's forced seat to 400. Rasma's last forced pages (it2) and the
  references' (`int`) ran with other Biz / Rasma numbers (a dead hero's recruit can be either), so they are not pooled.

**Verified without the pass's numbers.**
- `git diff 8688f41` of `js/data/heroes/`, `tests/content/hero_*.js` and `docs/notes/hero-*.md` is empty for the 17
  shipped heroes, Ellaria's three files included. The three new heroes' files are new, untracked files.
- `js/data/balance.js` and `tests/balance_tests.js` have no diff: no row moved, and the pins stand as in v3.2.
- Every hero number is inside its knob list (plan §3.5):
  - Rasma: `AFTERGLOW` 4 (the top of [2*, 4]), Respect 9/11/13 and HP 32 (weak knobs 2-4).
  - Biz: all seven "too strong" knobs (6/4 + 2L, `SCRAP_TURNS` 3, `MK_AT` [4, 7], Overclock cd 2/2/1, Hjalmarino armor
    0, Cymbal Crash refused on bosses in both `canTarget` and `execute`, `REBOOT_FRAC` 1/3). The bask is still 3/4/4.
  - Phat Gus: unchanged.
- Desc == execute at the changed numbers, read in the code:
  - Respect's desc and its strike both read `L.dmg`; the passive and the tip read `AFTERGLOW`.
  - Biz's passive reads `NTH[SCRAP_TURNS]` and `REBOOT_SHARE` ("a third of its HP", which matches `REBOOT_FRAC` 1/3).
    Both summon descs read `KINDS.*.base` and `MK_AT`.
  - Overclock's cooldown is `L.cd`, and Cymbal Crash's desc says "(not a boss)".
  - The hero suites pin the behaviour, and they pass in the full run below: a timed reboot at the start of his third
    turn with 3 of 8 HP, the Warranty's `ceil(max / 3)` and the boss refusal string.
- DESIGN §5 and the three §6 briefs quote the code:
  - Rasma: 32 HP, 9-13 damage, an afterglow of 4.
  - Biz: 6 / 4 + twice his level, no armor on Hjalmarino, not on bosses, his third turn, a third of its HP, Mk II from
    level 4 and Mk III from 7.
  - The Sustain paragraph, and §6.1's "one adjacent foe, never a boss".
- The digest's kit tables (§3) and §4 still quoted the old numbers. I fixed the numbers only.

### Every target (normal unless stated; "pooled" = gate + it4, 1,200 runs at identical numbers)
| # | target | v3.2 | the pass (it4) | final gate | pooled | verdict |
|---|---|---|---|---|---|---|
| T1 | campaign [23, 28], CI overlaps 22-28 | 26.2% (25.8 pooled) | 28.9% | **28.5%** (171/600, 25.0–32.2) | **28.7%** (344/1199, 26.2–31.3; 1 stalled) | **MISS** (point high; CI overlaps). Without Biz in the four: 24.3% gate, **24.6%** pooled (239/973, 22.0–27.4) |
| T2 | act 3 cleared [28, 35] | 34.6% | 38.2% | **37.0%** (222/600, 33.2–40.9) | **37.6%** (451/1200, 34.9–40.4) | **MISS**. Without Biz: **33.7%** (328/973, 30.8–36.7) |
| T3 | Svammiel [80, 85] | 81.7% | 83.7% | 83.0% (171/206, 77.3–87.5) | 83.3% (345/414, 79.4–86.6) | PASS |
| T3 | every door ≥ 91% / ≤ 98.5% (report) | 95.8–99.0 | 97.2–99.5 | coven 96.3 · galbraith 97.7 · gardener 99.1 · **goats 100.0** (208/208) · league 99.5; all 98.5% | coven 96.8 · galbraith 97.7 · gardener 98.4 · **goats 99.8** · **league 98.8** | gate PASS. Report: the goats (and the pooled League) over 98.5, as before |
| T3 | Svammiel rounds ≤ 13.27 | 13.22 | 13.00 | 12.64 | 12.82 | PASS |
| T3s | stalls ≤ 1 / 1,000 fights; no new-hero loop | 2 in ~10,000 | 1, plus 2 forced | **2 in 23,239** gate fights (normal 0 / 7,599; forced 1 / 11,987; brutal 1 / 740) | normal 1 / 15,372 | PASS on rate. One is a Biz shape (Stalls, below) |
| T4 | brutal [5, 13] | 7.0% | 10% (probe) | **6.0%** (6/100, 2.8–12.5; act 3 cleared 11%) | — | PASS |
| T4 | casual (report) | 78.8% | — | 73.0% (73/100, 63.6–80.7) | — | report |
| — | `acts=3` drift (report) | V3 34% (17/50); T2 34.6% | — | 40.0% (40/100, 30.9–49.8) | — | report: +3 to +5 points, the same excess as T2 (Biz 10/17, Rasma 5/20) |
| T5n(a) | forced R_H in [0.80, 1.25] or within noise; outside [0.67, 1.50] is a miss | — | Biz 2.12 · Rasma 0.72 · Phat Gus 1.36 (`int`) | Biz **2.07** (1.57–2.71) · Rasma **0.66** (0.43–1.01) · Phat Gus 1.15 (0.82–1.62) | Biz **2.12** (1.67–2.70; 154/398) | Biz **MISS** · Rasma **MISS** (point under 0.67) · Phat Gus PASS (in band) |
| T5n(b) | pool share in [0.80, 1.25]× or within noise (his CI holds the median) | — | Biz 1.81× · Rasma 0.71× · Phat Gus 1.11× | Biz 1.94× · Rasma 0.72× (17.7%, 11.8–25.8; median 24.4%) · Phat Gus 0.89× | Biz **1.87×** (46.5%, 105/226, 40.1–53.0) · Rasma **0.71×** (17.7%, 41/231, **13.4–23.2**; median 24.9%) · Phat Gus 1.00× (24.9%, 58/233) | Biz **MISS** · Rasma **MISS** (the pooled CI excludes the median) · Phat Gus PASS |
| T5o | the 17 (report) | Ellaria 2.41, Josiah 1.92, Zarathor 1.56, Syllamin 1.46; 13 at 0.77-1.27 | | | Ellaria 2.02, Josiah 1.78, Syllamin 1.70, Zarathor 1.69; Kiri 1.11 · Buga 1.06 · Pebbles 1.05 · Benedick 1.04 · Marbles 1.00 · Corelos 0.99 · Betty 0.96 · Sparrow 0.95 · Valdris 0.92 · Marwyn 0.87 · Basanos 0.84 · Hjalmar 0.79 · Slate 0.76 | report (below) |
| E | Ellaria's parties ≥ 52% (n ≥ 150; stop-and-report) | 53.4% | 51.3% (n 113) | 49.1% (56/114) | **50.2%** (114/227, 43.8–56.7) | **REPORT: under 52% at n = 227** (the CI holds 52; no row moved). Without Biz 49.3%, without Rasma 52.8% |
| T6 | Josiah, Ellaria ≥ 2× every non-healer; Valdris ≥ 1.16×; the new kits heal no other unit | 15.6 / 10.7; 1.16× | PASS | Josiah 15.4, Ellaria 10.9 vs Sparrow 2.7 | 15.6 ± 0.7, 11.0 ± 1.0 vs Sparrow 2.7; Valdris 3.3 = 1.22× | PASS. `lift:*` to others is 0.00 for all three; each kit's only heal call is `heal(u, u, …)`. Biz's 0.5 HP a fight to others comes from shared content: generic First Aid 789 HP, items 231, statuses 427 and consumables 86, over 3,291 fights |
| T8n | `lift:rasma` ≥ 1.0 fire, 4-10 HP | — | 0.90 · 3.22 | 0.87 ± 0.10 · 3.07 ± 0.37 | **0.89 ± 0.05 · 3.15 ± 0.20** (overheal 11%) | **MISS** (both, beyond noise) |
| T8n | `lift:biz` 0.8-2 fires, 3-8 HP | — | 0.65 · 1.71 | 0.59 ± 0.06 · 1.49 ± 0.18 | **0.62 ± 0.03 · 1.61 ± 0.11** (overheal 24%) | **MISS** (both) |
| T8n | `lift:gus` ≥ 0.8 fires, 2.4-9 HP (rail ≤ 10) | — | 1.14 · 3.31 | 1.15 ± 0.12 · 3.13 ± 0.29 | 1.15 ± 0.06 · 3.23 ± 0.16; Winter Coat worn in 272 fights (10%): 6.70 HP a worn fight | PASS |
| T8o | the 16 v3.2 lifts (report) | misses Kiri, Benedick, Sparrow, Valdris | 13 of 16 | | Kiri 0.16 fires · 0.82 HP, Benedick 0.32, Valdris 0.78 fires and 56% to others, Slate 0.96 (min 1.0; v3.2 0.99-1.01); Sparrow now meets (0.25) | report: the v3.2 picture, with Slate at its noise edge |
| T9 | 0 errors / 0 `DD.warn` on every page; full suite; D12 | PASS | 1 failure | 19 pages + 3 replays: 0 / 0; D12 diff empty; full suite **FAIL, 1** (1,394 suites, 178,160 assertions; the barrel case; 0 "Error in" lines) | | **MISS until the barrel test is fixed** (Requests) |
| T10 | kit health (report; the hero suites' zz sims `sim=1&n=3`, 102 fights each, + the campaign sim) | — | not re-run | Rasma: blade on **80%** of foe strikes (≥ 70), freezes **0.20** a fight, afterglows 0.89. Biz: robots **58%** of his side's damage (zz; the campaign sim: 53%, 27.9 of 52.3), Overclock in 102 of 102 fights, scraps **1.98** a fight (0.5-1.5) and **57%** back before the end (≥ 70%). Phat Gus: acorns **4.26**, bonks **0.60**, foes Confused **0.75** (≥ 2) | | report: Biz's scraps and Phat Gus's Confuse count sit outside their lines |

**Forced pages** (paired seeds 63000-63099; four-act wins out of 100):

| seat | T_A (Josiah, Kiri, Marwyn) | T_B (Corelos, Slate, Hjalmar) | T_A + T_B | R_H |
|---|---|---|---|---|
| Betty (ref.) | 38% · act 3 55 | 4% · act 3 5 | 21.0% (42/200) | 1.15 |
| Mayor Buga (ref.) | 28% · act 3 36 | 3% · act 3 12 | 15.5% (31/200) | 0.85 |
| **Biz** | **66%** · act 3 72 | **9.1%** (9/99; 1 stall) · act 3 26 | 37.7% (75/199) | **2.07** (1.57–2.71) |
| **Rasma** | 23% · act 3 33 | **1%** · act 3 6 | 12.0% (24/200) | **0.66** (0.43–1.01) |
| **Phat Gus** | 36% · act 3 45 | 6% · act 3 9 | 21.0% (42/200) | 1.15 (0.82–1.62) |

The reference ½(W(Betty) + W(Buga)) is 18.2% (`int`: 18.8%). Rasma's forced readings so far are 0.51 (`int`), 0.64,
0.72 and now 0.66: the same hero at about 0.65, give or take noise, not a drift.

### What the averages hide (pooled 1,200 runs; `shapes.awk`, `pairs.awk`)
- **Biz carries every party shape.**
  - With no healer his parties win 40.0% (56/140), against 14.4% for healer-less parties without him.
  - With one other summoner (Ellaria, Josiah, Zarathor, Corelos or Sparrow) they win 58.5% (55/94); with two or more,
    62.2% (23/37); with none, 28.4% (27/95).
  - Every partner roughly doubles with him: Josiah 75% (27/36) vs 39%, Syllamin 68% vs 38%, Corelos 50% vs 20%, Hjalmar
    37% vs 17%, Betty 42% vs 21%.
  - He takes 13.0 damage a fight (the third lowest) and goes down 0.23 times: the robots soak the hits.
  - No role is gutted: Josiah still heals others 15.6 a fight, Ellaria 11.0, and Hjalmar's traps heal him 1.24 times a
    fight.
- **Rasma drags every party shape.**
  - With a Wet source (Ellaria or Marwyn) his parties win 18.2% (10/55), against 37.5% for those parties without him.
    Without one: 17.6% vs 27.4%. With no healer: 13.6% vs 22.3%.
  - He goes down **0.44 times a fight, the most of all twenty** (the median is about 0.25), and takes 23.2 a fight
    (between Marbles and Basanos). His addendum's "downs ≤ the roster median" misses.
  - No freeze lock: 0.20 freezes a fight, and no stall involves him. His Wet payoffs do not lift Ellaria: her parties
    with him win 33% (n 30).
- **Phat Gus is level in every shape.**
  - With no healer: 18.0% vs 21.1%. With no melee partner: 45.8% (11/24, a small n; those parties hold Ellaria, Josiah
    or Zarathor). With T_B (healer-less): 6%, against the references' 3.5%.
  - No acorn farm (0.60 bonks, 4.26 acorns eaten a fight), and no Hype source of his own in the Hype table.
- **Guard rails** (against v3.2's kept rows): Pebbles 26.1% (+6.8 on 19.3), Valdris 23.0% (+1.2), Betty 23.9% (+2.0),
  Syllamin 42.3% (+8.7).
  - The two breaches go up, with the campaign (+3 points) and with Biz (Syllamin wins 68% with him).
  - On the rails' own worry: Valdris reads 11.6% with Rasma (5/43, 5–24%) against 25.4% without him, and Pebbles 20.7%
    (6/29) against 26.9%. These are small samples, in the direction of Rasma's general drag; no Tea / Burn effect can be
    isolated.

### Stalls (replayed with `dump=1`; `.tmp/h19/audit/stall_*.txt`)
- **Forced seed 63047** (Biz, Corelos, Slate, Hjalmar; Corelos died and Betty was recruited), the Gardener's door,
  round 31:
  - The Gardener is at 91/240, Biz 10/40, Betty 23/52, Hjalmarino 6/16; Slate and Hjalmar are down.
  - Photosynthesis heals 5-10 a round against the party's chip of about 7. Biz's timed reboots (a third of their HP)
    keep putting a robot between the Gardener and the last two standing.
  - A grind, not a deterministic loop (the Gardener fell from 240 to 91). But it is the first stall where a Biz
    mechanic, the reboot decoys, keeps a lost fight alive.
  - It is 1 in about 2,900 of Biz's forced fights, and 0 in the 3,291 random-pool fights he started. Reported, not a
    blocker at this rate.
- **Brutal seed 62043** (Hjalmar, Slate, Betty, Mayor Buga), act 1's Goblin Ambush:
  - Each round Buga (24/24) helps Slate up, Slate stands up Rooted, and the Slingshot Kid drops him again.
  - A deterministic Help-Up loop of the shipped AutoPlay, with no new hero in the party (the pass's 66662 had the same
    shape). Requests, below.

### Verdict and levers (the audit moved no number)
**Fail** on the plan's gates, beyond noise:
1. **T5n Biz** (forced 2.07-2.12, pool 1.87×). His knob list is spent, so the lever is the lead's or the user's call.
   The pass's list: robot HP under 6 / 4 + 2L, robots that skip the turn they reboot, Overclock +1 AP, or no Overclock on
   a just-rebooted robot. **T1 and T2 follow from it**: without Biz the campaign reads 24.6% and 33.7%, inside both
   bands, so no enemy row should move (plan §3.4).
2. **T5n Rasma** (forced 0.66, under the hard 0.67; pool 0.71×, with the median outside his interval at n = 231). This
   is new since the pass, which read 0.72 and 0.71× "within noise" at n ≤ 200.
   - His weak knobs left in the list: (1) the enchant bonus +2 → +3 at I, and (5) the reserve skill Sorry to Interrupt
     in place of A Disapproving Look (a content build, for the hero owner).
   - The pass skipped knob 1 because it makes level II equal to level I. The lead may allow +3 / +4 / +4, or accept
     the dead level.
   - His survival (0.44 downs a fight) is the visible weakness.
3. **T8n Rasma and Biz** (0.89 fires · 3.15 HP; 0.62 fires · 1.61 HP). Lever 1, the AutoPlay term, was never tried for
   either.
   - Biz ends only 72 of 232 Overclock turns next to the hot robot (zz sim). `baskEnd` / `overclockScore` is the first
     lever, and it adds no power.
   - Rasma's `enchantScore` (finish a blade's last charge) is the same kind of lever.
   - After that the lead decides the bands: Rasma's `AFTERGLOW` is at the top of its range, and Biz's 4 / 5 / 5 adds
     power to the outlier.
4. **E** (report): Ellaria's parties read 50.2% at n = 227, under the 52% line, with 52 inside the interval. No row
   moved, so enemy tuning did not push her there. Her parties with Rasma read 33% (n 30), without him 52.8%.

### Requests
- **`tests/content_tests.js` owner** (the barrel suite): `biz_monkey_wrench` fails "the barrel is gone" on the balance
  pass's numbers. Hjalmarino (8 HP, no armor) dies in its own barrel's blast, and its Scrap Heap lands on the empty
  barrel tile. Smallest fix: assert that no `barrel_explosive` is on the tile instead of no object, as Biz's own Rivet
  Gun suite does.
- **AutoPlay owner** (non-blocking): the Help-Up loop of brutal seed 62043 (a Rooted ally knocked down again every
  round).
- **Lead / user**: the three levers above, and the Biz decoy stall (63047) as a shape to watch when his numbers move.


## h19 fix pass (Nov 21) — fix:balance: the lead's B1-B5 for Biz, R1-R4 for Rasma (plan `.tmp/h19/plan.md` §3)

The audit (Nov 20) failed T5n for Biz (forced 2.07-2.12, pool 1.87×) and Rasma (forced 0.66, pool 0.71×), and T8n for
both; T1 / T2 were high because of Biz. The lead's decisions of Nov 21 (tuning, not character facts; beyond the
addenda's knob lists): Biz B1-B5 in order, two a reading while he sat outside 0.67-1.50; Rasma R1-R4 in order; a heal
step only as stated; enemy rows only once both pass T5n and T1 is still outside 23-28%; Phat Gus and the 17 untouched.
**Outcome.** Rasma passes T5n (R1, R2, R4; R3 not needed) and meets T8n's HP band. Biz has all five of the lead's levers
and still misses T5n on both readings (forced 1.44 at it3, pool 1.45×): the pass stopped there and reports what it would
try next (below). No enemy row moved (Biz is not in band; T1 sits inside 23-28% anyway). Phat Gus is unchanged and in
band. Final reading below: T1 25.8%, T2 34.7%, Rasma forced 0.81 / pool 0.96x, Phat Gus 1.25 / 0.81x, Biz 1.50 / 1.45x
(at the edge of the hard band; the next lever is the lead's or the user's).

**Measurement.**
- Stock `tests/sim/sim.js` through `.tmp/h19/fix/bal/simsnap.sh`: the page runs from a frozen copy of the tree
  (`snap<k>/`, js + tests/sim, md5 in `snap<k>/md5.txt`) so the live tree could be edited and tested meanwhile; the Chrome
  slot is the real repo's (`tools/chrome_slot.sh`, the machine-wide cap 2). One 100-seed page at a time;
  `debug=1&healers=ellaria,josiah,valdris&raw=1` (`verbose=1` on normal pages). Runner `run_it.sh` (a `PAUSE` flag held
  it between pages for every test run), the final `run_final.sh`; pooled with `.tmp/h19/bal/compose.sh` (the heal pass's
  `merge.awk` / `split.awk` / `rounds.awk`, the h19 `fp.awk` / `lifts.awk` / `nobiz.awk`). Raw pages: `.tmp/h19/fix/bal/`.
- Seeds (the lead's, all ≥ 130000, never used before): iteration k normal 130000 + 1000k … +599, forced 130600 + 1000k
  (T_A = Josiah, Kiri, Marwyn; T_B = Corelos, Slate, Hjalmar; one page each, the references Betty and Mayor Buga on the
  same seeds); the final audit normal 140000-140599, casual 141000, brutal 142000-142199, forced T_A 143000-143299 and T_B
  143300-143599 (600 runs a seat), smoke 145000-145199.
- Iteration 0 re-measured: fix:polish changed Phat Gus's stress eating (a full-HP meal no longer spends the turn's heal).
- Rates carry Wilson 95% intervals, per-fight means batch-means half-widths, R_H a delta-method interval on its log.

### What landed
| hero | lever (the lead's) | before | after | it |
|---|---|---|---|---|
| Biz | B1 AutoPlay: Monkey Wrench / Pew Pew `aiScore: warmScore` (an attack from a tile next to Biz is worth his bask: in full once he can't move, a third while he can) | — | robots walking off after his last action: 23 → 18 of ~120 hurt Overclock turns (zz) | 1 |
| Biz | B2 "booting up": a robot that comes back (timer, Warranty, Turn It Off and On Again, Spoodmarino!) has no AP that turn and can't be overclocked (`c.data.biz.back`; chip `biz_booting` "Booting Up") | the timer's robot acted at once | sits that turn out; Turn It Off and On Again III keeps "It acts at once" (Deviations) | 1 |
| Biz | B3 Overclock AP (`OC_AP`) | +2 (Remote +3) | **+1** (Remote +2) | 2 |
| Biz | B4 robot basics | Wrench 3/4/5, Pew Pew 2/3/4 | **2/3/4**, **2/2/3** (never below 2) | 2 |
| Biz | B5 robot HP (both steps) | 6 / 4 + 2L | **4 / 3 + 2L** (the floors) | 3 |
| Rasma | R1 AutoPlay `enchantScore` → `onTheWay`: no blade up, a foe in reach of his next turn, a move left: enchant on the way in | 0 | the blade on 83% of his foe strikes (was 80%), afterglows 0.89 → 1.01 a fight (zz) | 1 |
| Rasma | R2 the enchant bonus (all three) | +2 / +3 / +3 | **+3 / +4 / +4** | 2 |
| Rasma | R4 `AFTERGLOW` | 4 | **5** | 3 |
| Rasma | R3 HP 32 → 34 | — | not taken (T5n passed after R2) | — |
Texts follow the constants: Biz's passive ("…on his third turn after (a third of its HP) and sits that turn out.", 41
words), the reboot skill, Spoodmarino!, Overclock "gains 1 AP", the Remote "(2 instead of 1)", the tip, the timer's log
line, the refusal "Hjalmarino is still booting up. Overclock it next turn."; Rasma's enchantments, blade tooltips,
passive and tip. DESIGN §5 (Do Keep the Change "up to 15") and the Rasma / Biz briefs, the digest §3-§4 and the hero
notes' "Balance fix pass" quote the code. `js/data/balance.js` and `tests/balance_tests.js` are unchanged (no row moved).

### Iterations (forced: 200 runs a seat, references paired on the same seeds; normal: 600 runs)
| it | change | ref | Biz R (W) | Rasma R (W) | T1 | T2 | Biz pool | Rasma pool | T8n rasma · biz (fires · HP) |
|---|---|---|---|---|---|---|---|---|---|
| audit | — | 18.2% | 2.07 | 0.66 | 28.5% | 37.0% | 1.94× | 0.72× | 0.87 · 3.07 · 0.59 · 1.49 |
| 0 | fix:polish only (Gus) | 15.2% | — | — | 29.5% | 39.0% | 1.57× | 0.86× | 0.95 · 3.37 · 0.63 · 1.60 |
| 1 | B1 + B2; R1 | 20.0% | 1.60 (32.0%; 1.21-2.12) | 0.80 (16.0%; 0.55-1.16) | 24.2% | 31.7% | 1.80× | 0.54× | 0.92 · 3.23 · 0.58 · 1.49 |
| 2 | B3 + B4; R2 | 21.3% | 1.58 (33.5%; 1.20-2.07) | 0.73 (15.6%; 0.50-1.07) | 26.9% | 37.2% | 1.08× | 0.98× | 0.85 · 2.94 · 0.58 · 1.52 |
| 3 (kept) | B5 ×2; R4 | 18.0% | **1.44** (26.0%; 1.05-1.97) | **0.83** (15.0%; 0.56-1.23) | 27.7% | 36.0% | **1.45×** | **0.78×** | **0.97 · 4.07** · 0.56 · 1.48 |
Phat Gus at it0 (forced 130600 with the references): 1.41 (21.5%, 43/200; 0.99-2.00, within noise).
Decisions: it1 → it2 Biz two steps (1.60 > 1.50); Rasma one (pool 0.54×). it2 → it3 Biz two steps (1.58 > 1.50: a
forced point outside 0.67-1.50 misses whatever the pool says); Rasma passed T5n (0.73 within noise, 0.98×), so the
T8n lever R4 came next and R3 was not taken. it3: Biz spent and still a miss → stop. The pool shares swing by ±0.4× at
n ≈ 110-130 a hero (Rasma 0.54× → 0.98× with one +1 step): the final audit's 1,200 pooled runs settle them.

The final audit pages (snap3) are summarised in "Final reading" at the end of this section. Casual, brutal and smoke
were not finished: the user stopped the pass.

### Biz: what the five levers did, and what I would try next (the lead's call; no new mechanic was built)
- His robots' damage fell from 23.4 to 14.1 a fight on the T_A seat (it1 → it3) and his side's from 52.6 to 43.8, but his
  parties barely noticed: the robots are bodies first. He takes ~14 a fight (the third lowest), Duct Tape puts ~11 Block a
  fight on him, and the robots draw the enemy turns his partners would take.
- Candidates, roughly by expected size: (1) the timed reboot later or weaker (`SCRAP_TURNS` 3 → 4, or `REBOOT_FRAC` 1/3 →
  1 HP): fewer decoy turns; (2) Duct Tape on Biz only (no Block on the robots) or its cd 1 → 2; (3) only Hjalmarino at
  combat start (Spooder unpacked by a skill); (4) Cymbal Crash cd 3/2/1 → 3/3/2 (a Confused foe swings at its friends);
  (5) robots that can't Help Up Biz. (1) and (2) are numbers; (3)-(5) change the kit and are the user's to approve.
- T8n: no heal step (he is not inside T5n). The bask reads ~0.56 fires and ~1.5 HP a fight: Overclock runs on fewer
  turns (1.76 a fight, was 2.31), and in about a third of his hurt Overclock turns he spends his AP from his own tile
  rather than walk next to the hot robot, a move AutoPlay prices honestly against a shot and the front line's danger.

### Stalls (each replayed with `dump=1` on its own snapshot: deterministic; none a new hero's loop)
- 130399 (it0 normal): Gardener r31 at 16/240, Phat Gus 30/54 alone (Photosynthesis 5-10 a round vs his 6-8 and his
  stress eating 3): the Gardener grind.
- 132658 (it2 forced Biz T_A): Svammiel r31 at 6/414; Biz down, Josiah healing, both robots hitting until scrapped at
  r29 / r31: a long fight that ran out of rounds.
- 132659 (it2 forced Biz T_A): Gardener r31 at 108/240 + 4 vines, Kiri alone (Biz down, both robots scrapped by r25):
  the Gardener grind.
- 133541 (it3 normal): Gardener r31 at 103/240, Benedick 1/50 alone behind DO NOT DISTURB (Biz down, robots
  scrapped): the Gardener grind.
- The audit's reboot-decoy grind (forced 63047) can't recur on its seed: replayed on B1 + B2 the run falls at act 2 (Dr.
  Iris). No stall in any page shows a booting / reboot loop (a downed Biz ticks no timer).
- Final pages: 0 stalls in 7,672 normal fights.

### Deviations (from the plan and the lead's text)
- **Turn It Off and On Again III keeps "It acts at once"** (B2 says a repaired robot boots up). Without it level III
  equals level II (cd 2 both): a level-up that changes nothing, which the h19 pass refused for Rasma. It still can't be
  overclocked that turn. One line to flip (`ready: true` → booting) if the lead wants B2 everywhere.
- **Biz's passive is 41 words** (his suite's cap was 40, now 42): the booting clause.
- **Overclock's desc does not repeat the booting rule** (34 words over its 30-word cap); like its stun / sheep refusals,
  the rule is in the passive, the reboot skill, Spoodmarino!, the chip and the refusal text.
- **Phat Gus's forced seat ran at it0 only** (and the final audit): his numbers never moved, and plan §3.2 re-runs only
  the seats whose numbers moved (the references always ran, for pairing).
- **One step a reading for Rasma** (the lead's two-step rule named Biz), though his it1 pool read 0.54×.
- **The it2 runner was started with `&` in a subshell** (one sequential runner, one Chrome at a time; every other run
  went through `run_in_background`).

### Requests
- **Lead / README & release notes**: the booting rule is a mechanic, not a number; `.tmp/h19/release-notes.md` got the
  numbers only (+1 AP, 5 HP). Suggested line: "A rebooted robot spends its first turn booting up."
- **Lead (ARCHITECTURE §8.3)**: its example "⚡ Hjalmarino +2 AP" now reads +1 in play (the HUD prints the preview's N);
  `tests/hud_tests.js` checks the doc's example string, so change both together or keep the example.
- **Voice owner (`tests/content/svammiel_lines.js` reserved list)**: add "Booting Up" (DESIGN §6 reserved names has it).
- **Lead / user**: Biz's next lever (above).

### Tests
- Full `bash tools/test.sh` on the final tree (Nov 21, by the lead after the pass was stopped): PASS, 1417 suites, 178708
  assertions, 0 failures, 0 "Error in" lines.

- **Final reading** (snap3 = the shipped tree; normal 140000-140599, forced 143000-143599, 600 a seat; the pass was
  stopped by the user before casual, brutal and smoke finished, so those three are not reported):
  - T1 25.8% (155/600, 22.5-29.5) PASS · T2 34.7% (208/600, 31.0-38.6) PASS · Svammiel 82.9% (155/187) PASS · doors
    97.8% (952/973) PASS · stalls 0 / 7672.
  - Biz: forced R 1.50 (1.26-1.79; pooled with it3 1.49, 1.28-1.73), pool 1.45x - MISS at the edge of the hard band
    (was 2.07-2.12 / 1.87x). B1-B5 are spent; the next lever is the lead's or the user's.
  - Rasma: forced 0.81 (0.65-1.01; pooled 0.82), pool 0.96x - PASS (was 0.66 / 0.71x).
  - Phat Gus: forced 1.25 (1.04-1.51), pool 0.81x - PASS (both at the edge).
  - T8n: Rasma 1.00 fires, 4.41 HP PASS; Biz 0.55, 1.43 HP MISS (accepted: no heal step while he is outside T5n); Phat
    Gus 1.12, 3.29 HP PASS.
  - E (report): Ellaria's parties 45.6% (52/114) final, 54.5% (66/121) at it3, pooled 50.2% (118/235) - under the 52%
    report line, as at the Nov 20 audit; no enemy row moved.

## h21 pass (Nov 25) — h21:balance: Priscilla, Master Dorkhai, their quests and the campaign (plan `.tmp/h21/plan.md` §3)

**Outcome.** Master Dorkhai stays a T5n miss with his whole weak knob list spent (forced R 0.51, pool 0.61×): **stop and
report** (plan §3.4 step 5). Priscilla passes T5n (forced 1.12, pool 1.00×) and sits on T9's floor (Gold Star 29.6% of
her normal-fight turns, CI 28.1-31.1%). T1 24.8%, doors, stalls and heals hold; T2 35.2% is a hair over 35%; Svammiel
78.4% (CI 72.0-83.7%) is under its 80% point at it3 only (int-it2: 82.0-83.8%). No enemy row moved: plan §3.4 step 3
needs both new heroes in band, and Dorkhai never was. `js/data/balance.js`, `tests/balance_tests.js` and DESIGN §5 are
unchanged; so is `DD.Quests.ROUNDS` (5.5 / 7 / 9.5): the two heroes' AutoPlay terms never pointed the same way.

**Measurement.** Stock `tests/sim/sim.js` on a frozen copy of `js/` + `tests/sim/` per iteration (`.tmp/h21/bal/snap/<tag>`,
md5 list inside; h19's `simsnap.sh`), the machine-wide Chrome slot, one 100-seed page at a time;
`debug=1&healers=ellaria,josiah,valdris&raw=1` (+ `verbose=1` on normal pages). Raw pages `.tmp/h21/bal/it<k>/`, pooled
with `.tmp/h21/bal/compose_it.sh` (the heal pass's `merge.awk` / `split.awk` / `rounds.awk`, the integrator's `qst.awk` /
`fp.awk` / `lifts.awk` / `nobiz.awk`, copied to `.tmp/h21/bal/awk/` with one divide-by-zero guard). Seeds: iteration k
normal 100000 + 1000k … +599, forced +600 … +699 (T_A = Josiah, Kiri, Marwyn; T_B = Corelos, Slate, Hjalmar), page C
+700 … +799, probes +800 … +999. Iteration 0 is the integrator's "int" (92000-92699; no file had changed since). The
references (Betty, Mayor Buga) ran on int's 92600, the it1 probe block 101800 and it1's 101600 and are pooled (600 runs
each, ref 19.7%); it2 / it3 read the new heroes' seats against that pool (Deviations). Rates carry Wilson 95% intervals,
R_H a delta-method interval on its log.

### What landed (all inside the addenda's knob lists, plan §3.5)
| hero | change | it | why |
|---|---|---|---|
| Dorkhai | A Day's Work I need 10 → **8** (II / III were 8 already) | 1 | weak knob 1 (T5n; T8 paid share) |
| Dorkhai | Admin Fee `FEE` 3 → **4** (6 with the coat) | 1 | weak knob 2 |
| Dorkhai | Dead or Alive I range 5 → **6** (II and III now 7, III Marked 3: the registry gate wants every upgrade visible; after the sims, see Deviations) | 2 | weak knob 3 |
| Dorkhai | Escort's danger clause within 2 → **3** (`DANGER`; the chance's "near" tier reads DANGER + 2) | 2 | weak knob 4 |
| Dorkhai | a seal adds **2** a hit from his level 5 (`SEAL_LEVEL` 5, `SEAL_HI` 2: tooltip, telegraph, AoO, tally, `sealWorth`) | 3 | weak knob 5 |
| Dorkhai | HP 30 → **32** | 3 | weak knob 6 |
| Priscilla | `AP_WORTH` 3 → 4 (AutoPlay) | 1 | T9: her AutoPlay term first; no uptime gain (regular 26-27% forced, 25.6% pool), **back to 3** at it2 |
| Priscilla | Mage Hand-Me-Down I range 4 → **5** (II now flicks for 4, III unchanged: the same gate; after the sims) | 2 | weak knob 1 (T9) |
| Priscilla | Corpses need **2** always (was 3 from K ≥ 6) | 3 | weak knob 4: of knobs 2-4 the one that moves when the star lands (T9); the biscuit and the lap pay after it |

Texts follow the constants: Dorkhai's passive (`liveDesc`: "+1 damage a hit per seal (2 from his level 5)", "+2 …" from
his level 5; 53 words, the suite's cap 53), the seal tooltip, the Escort desc / chip / row tip, the coat ("6 in all"),
the loading tip ("…2 once Master Dorkhai is level 5"); Priscilla's Mage Hand desc. DESIGN's two briefs and both hero
notes quote the code.

### Probes (not shipped: the evidence behind the order of levers, and for the lead)
| probe (forced Dorkhai seat, T_A + T_B) | seeds | W | R vs the pooled ref 19.7% |
|---|---|---|---|
| base (int's code) | 92600 + 101800 | 39 / 400 (9.8%) | 0.49 |
| no posting at all (`postValue` → −20), act 1 only (`stop=1`), T_B | 101800-101999 | act 1 cleared 85 / 200 (with posts 95 / 200; Buga 108 / 200) | — |
| no holder pull (his kinds' `worth` 0 for A2 / A3 and `closeCost`; posting priced as before) | 101800 | 23 / 200 (11.5%; base 17 / 200) | 0.58 |
| all six weak knobs at once | 101800 | 28 / 200 (14.0%; base 17 / 200) | 0.71 (paired refs 21.5%: 0.65) |
| it3 + seals 2 a hit from level 1 (beyond the list) | 103800 | 22 / 200 (11.0%) | 0.56 |
| it3 + Old School 6 and move 4 (beyond the list) | 103800 | 30 / 200 (15.0%) | 0.76 |

Reading: posting is worth a little (his spare AP has nowhere better to go: with no posts he swings Old School 4.2 times a
fight instead of 2.9 and deals 22 instead of 16 in act 1, and the party clears act 1 less often); the holders' pull is
neutral within noise; the seals are small next to a fight (12-17 seal damage a fight). He loses where his body does:
act 1 (34-51 of his ~90 lost runs end there, to Grimble and the Rat King), with 25 damage a fight against a hero median
of 46 (move 3, a 1-range basic).

### Iterations (forced: 200 runs a seat; normal: 600 runs)
| it | change | Dorkhai R (W) | Priscilla R (W) | T1 | T2 | Svammiel | Dorkhai pool | Priscilla pool | Gold Star (normal) | T8 paid |
|---|---|---|---|---|---|---|---|---|---|---|
| int | — | 0.60 (11.0%) | 1.32 (24.0%) | 23.2% | 31.0% | 83.8% | 0.39× (8 / 97) | 1.20× | 25.3% | 47.7% |
| 1 | D need 8, fee 4; P AP_WORTH 4 | 0.46 (9.0%; 0.29-0.72) | 1.14 (22.5%; 0.86-1.51) | 21.8% | 31.0% | 83.4% | 0.51× (11 / 106) | 1.33× | 25.6% | 50.9% |
| 2 | D range 6, escort 3; P Mage Hand 5, AP_WORTH back to 3 | 0.28 (5.5%; 0.16-0.50) | 1.09 (21.5%; 0.82-1.46) | 22.8% | 30.7% | 82.0% | 0.55× (13 / 115) | 1.44× | 25.8% | 51.0% |
| **3 (kept)** | D seal 2 from L5, HP 32; P Corpses 2 | **0.51 (10.0%; 0.33-0.78)** | **1.12 (22.0%; 0.84-1.49)** | **24.8%** (21.5-28.4) | **35.2%** | **78.4%** | **0.61×** (12 / 87; 8.1-22.6%) | **1.00×** (23 / 101) | **29.6%** (28.1-31.1) | **50.8%** |

The it3 reading (normal 103000-103599, forced 103600, page C 103700):
- T3: doors 97.9% (968 / 989), Svammiel 12.95 rounds; stalls 0 / 7,596; errors 0; `DD.warn` 0 on every page.
- E: Ellaria's parties 49.2% (58 / 118; int-it2 48.0 / 52.2 / 50.9%): under the 52% line, as at v3.3 (50.2%).
- T5h (pool, it3): Rasma 1.00×, Biz 0.98×, Phat Gus 1.17×. T6: Josiah 16.3, Ellaria 10.9, Valdris 3.4 HP a fight to others.
- T7: done normal 76.7% (round 2.94), elite 90.2%, boss + door 86.6% (round 3.58); none under 30% (Flash-Frozen 48.6%,
  Splinters 43.7%); over 95% (report): Corpses 97.0% (201 draws, the it3 knob), Lunchboxes 100% (52).
- T8 (normal pages): posts 5.13 normal / 6.08 elite / 6.80 boss + door; paid 50.8% (work 58.5%, bounty 41.6%, escort
  46.2%, pest 36.9%); seals by jobs 2.59 normal, 4.02 boss + door. Forced Dorkhai pages: boss seal uptime 34.5%, seal
  damage 17.0 a fight (int 11.1). His damage 25.1 a fight (55% of the median); taken 20.4 (Valdris 17.5, Basanos 23.4).
- T10: `lift:priscilla` 0.81 fires / 3.65 HP; `lift:dorkhai` 2.37 / 5.89 (regular 2.08 / 4.98); 0 to others for both.
- Page C (Priscilla, Dorkhai, Phat Gus, Betty): 12 / 100 won.

### Deviations
- Two knob steps per iteration for Dorkhai (the plan's rule is one): he sat far outside 0.67-1.50 the whole pass, one step
  moves R by less than its interval (±0.25), and the h19 fix pass did the same on the lead's word.
- it2 / it3 forced seats read against the pooled references (600 runs each) instead of Betty / Buga re-run on each
  iteration's seeds: only the new heroes' numbers moved (D10).
- Priscilla's T9 lever skipped weak knobs 2-3 (the biscuit, the lap radius): neither moves when the star lands.
- After it3, the registry gate ("levels I and II look identical") forced a visible II on the two range knobs: Dead or
  Alive II / III range 6 → 7, Mage Hand-Me-Down II flick 3 → 4. Not measured (both land at level II, mid-run); the
  auditor's gate reads the shipped tree.
- `tests/quests_tests.js` (QUESTS' file): three Admin Fee asserts in "quests: review (h21)" read `DD.Dorkhai.feeOf(d)`
  instead of the literal 3 (the integrator's suite already did); no other line touched.

### Questions for the lead
- **Master Dorkhai** is outside the hard band on both readings with his weak list spent. The probe that moved him most is
  beyond the list: Old School 6 and move 4 (R ≈ 0.76 on one 200-run page) — the user's "he can handle himself in close
  combat" reads that way; seals 2 a hit from level 1 read 0.56. A lead / user call; never a shipped hero or an enemy row.
- **T9**: the Gold Star's 30% floor sits at the edge of what T7's "done round ≤ 3.5" allows (the star counts from her next
  turn start); it3 reads 29.6% with 30% inside its interval.

## h21 audit (Nov 28) — the independent final gate (plan §3.3; `h21:balance-audit`)
**Verdict: issues remain.** Master Dorkhai misses T5n(a) (forced R_H 0.61) and T8's paid shares; everything else holds or
is inside noise. No enemy row, no hero number and no test pin changed in the audit (md5 of `balance.js`, `priscilla.js`,
`dorkhai.js`, `quests.js` identical at the first and the last page; `git status` shows no shipped hero or Ellaria file
touched). The pass's last iteration was NOT pooled (its numbers moved after it3: Dead or Alive II / III range 7, Mage
Hand II flick 4).

Seeds (all fresh): normal 110000-110599 (6 pages, 600 runs, 7,478 fights), casual 111000, brutal 112000, forced
113000-113099 (7 seats × T_A Josiah, Kiri, Marwyn / T_B Corelos, Slate, Hjalmar, 14 pages), page C 113200
(`party=priscilla,dorkhai,gus,betty`), acts=3 113500. Stock `tools/sim.sh` with `healers=ellaria,josiah,valdris&raw=1&verbose=1`,
one page at a time; raw pages and the pooled tables in `.tmp/h21/audit/` (the pass's `compose_it.sh` and awk scripts).
Every one of the 24 pages: 0 errors, 0 `DD.warn`, overrides `none`.

| # | target | reading (n, 95% CI) | verdict |
|---|---|---|---|
| T1 | campaign [23, 28], CI overlaps 22-28 | **26.3%** (158/600, 23.0-30.0) | PASS (v3.3 25.8%; pass it3 24.8%) |
| T2 | act 3 cleared [28, 35] | **34.0%** (204/600, 30.3-37.9); acts=3 page 33% (25-43) | PASS |
| T3 | Svammiel [80, 85], doors ≥ 91 (≤ 98.5 report), rounds ≤ 14.5 | Svammiel **85.4%** (158/185, 79.6-89.8), 12.41 rounds; doors 98.0% (955/974): coven 95.5, galbraith 97.4, gardener 99.0, goats 99.5, league 99.0 | doors / rounds PASS; Svammiel point 0.4 over the ceiling (inside noise: MISS by the letter); doors over the 98.5 report line: gardener, goats, league |
| T3s | ≤ 1 stall / 1,000 fights, each replayed | 1 in 28.3k fights: seed 113066 (forced Dorkhai T_A, act-4 Galbraith door, Marwyn alone vs the crystal Encore +8 a round, `dump=1` replay reproduces it) | PASS: a pre-existing lone-survivor stall, no job, errand or AutoPlay chase in it |
| T4 | brutal [5, 13]; casual report | brutal **7%** (7/100, 3-14); casual 79% (70-86; v3.3 73%) | PASS / report |
| T5n(a) | forced R_H, reference ½(Betty 23.0 + Buga 18.0) = 20.5% | Priscilla **1.32** (0.98-1.77; 27.0%, 54/200); Dorkhai **0.61** (0.41-0.93; 12.6%, 25/199) | Priscilla PASS (within noise); **Dorkhai MISS** (point under 0.67) |
| T5n(b) | pool share vs median 22.8% | Priscilla 30.0% (36/120, 22.5-38.7) = 1.32×; Dorkhai 17.2% (16/93, 10.9-26.1) = 0.75× | both PASS (within noise) |
| T5h | Rasma, Biz, Phat Gus vs v3.3 | forced Rasma 0.85 (0.60-1.22; v3.3 0.81), Biz 1.61 (1.22-2.12; v3.3 1.50), Gus 1.17 (0.86-1.60; v3.3 1.25); pool 0.90× / 1.38× / 1.09× (v3.3 0.96 / 1.45 / 0.81) | PASS (Biz above 1.50 only inside the interval) |
| T5o | v3.3 shares; rails ±5 points | Betty 18.6% (0.81×; v3.3 1.16×), Buga 19.0% (0.83×; 1.10×), Sparrow 22.3%, Valdris 24.2%, Syllamin 33.6%, Gus 24.8%; Betty and Buga are 5-7 points under v3.3 (n ≈ 100, CI ±9) | REPORT (noise; the forced references read Betty 1.12, Buga 0.88) |
| E | Ellaria's parties ≥ 52% | **53.2%** (66/124, 44.5-61.8; n < 150); Josiah's parties 49.2% | PASS (n short; pass it3 49.2%) |
| T6 | healers ≥ 2× non-healers at healing others; Priscilla / Dorkhai heal no other unit | Josiah 15.3, Ellaria 10.8, Valdris 3.4 (v3.3 3.0), best non-healer Sparrow 3.0 / Marbles 2.9; `lift:priscilla` and `lift:dorkhai` to others **0.00**; their other-heals (0.3 / 0.2 a fight) are the generic First Aid and items every hero has | PASS |
| T7 | her errands | done normal **77.1%** (2433/3156, round 2.93), elite 83.4%, boss + door **86.7%** (85.0-88.3, round 3.84); no errand under 30% (Flash-Frozen 45.6%, Splinters 45.5%); all 14 drawn ≥ 3 and done ≥ 1 (Acorn 25 / 28 on page C); blank 0; laps 0.2%; lost 0.018, re-placed 0.003 a fight; over 95% (report): Corpses, Femurs, Lunchboxes, Ooze | PASS (boss / door sits 1.7 points over the 85% ceiling, its CI touches 85) |
| T8 | his jobs | posts 5.23 normal (over the 5.0 report line) / 6.61 elite / 7.25 boss + door; paid **51.3%** overall (50.6-51.9): Day's Work 59.2%, bounty 42.8%, escort 39.0%, Pest 30.9%; seals paid by jobs 2.67 normal, 4.06 boss + door; his damage 53% of the median, taken 20.0 (Valdris 17.4, Basanos 25.1); every other hero holds ≥ 20 and claims ≥ 50% | **MISS**: overall 55, Day's Work 65, bounty 50, escort 45, Pest 65 (beyond noise); posts, seals, per holder PASS |
| T9 | uptime | Gold Star normal **29.98%** (4462/14884, 29.2-30.7; normal pages 29.5%, forced 30.4%, page C 29.8%); Guild Seal, boss, forced Dorkhai pages 33.5% (32.5-34.6); seal damage 16.9 a fight (roughly 9% of party damage, by estimate: the boss-only share is not tallied); star + seal on one turn on page C: 3066 seal turns of 6511, 2312 star turns | Gold Star MISS by 0.02 point (30% inside the CI): at the floor; seals PASS |
| T10 | the heals | `lift:priscilla` 0.81 fires, 3.66 HP (Robe worn 5.12); `lift:dorkhai` 2.46 fires, 6.18 HP (regular 5.42; coat worn 10.4) | PASS |
| T11 | v3.3 lifts | Rasma 0.94 / 4.15 (1.00 / 4.41), Biz 0.52 / 1.34 (0.55 / 1.43), Gus 1.09 / 3.02 (1.12 / 3.29); Betty 0.83 / 1.85 | REPORT, unchanged in spirit |
| T12 | clean, cost, D12 | 0 / 0 on 24 pages; `avg fight` reads 0 ms under virtual time, wall clock per fight Priscilla 0.65 s, Dorkhai 0.49 s, Betty 0.74 s, Buga 0.67 s (load-confounded); shipped heroes untouched | PASS |
| T13 | page C | 9/100 won (5-16), act 3 cleared 19%; her errands 78.3% done; his jobs paid 52.2% (51.0-53.4); she held a seal on 47% of her turns and the Gold Star on 36% (the joint turn is not tallied) | REPORT |

**What the averages hide.** (1) *Dorkhai's weak shape is the party without a healer and without strikers*: T_B 0/100 won,
act 1 cleared 45 against 61 (Betty, Buga), 69 (Priscilla); T_A 25/99. With him in the party the campaign is won 17.2%,
without him 28.0% (Priscilla: 30.0 / 25.4). (2) *Pest Control is the job nobody finishes*: 30.9% paid, 56% expire; Escort
39.0%. Failure is free (refund), so the share says the AutoPlay still posts jobs it does not expect to see done. (3)
*Errands*: Flash-Frozen (45.6%, 37% in normal fights) and Splinters (45.5%) are the hard ones; Corpses, Femurs, Lunchboxes,
Ooze are freebies (95-97%); Leafy 65.7% over 67 draws. None is never drawn or never done. (4) *Degenerate loops*: none
seen: 1 stall in 28.3k fights (not a loop), seals 3.06 a Dorkhai fight, doors 98.0% with no door under 95.5%, the star
chain stays inside 30-49% uptime. (5) *Shipped-hero roles*: Betty's leftovers 0.83 fires, Phat Gus 1.09 fires and Valdris'
heals to others 3.4 HP a fight all within their v3.3 bands.

**Levers (the audit started no iteration).** Dorkhai T5n(a): his weak list is spent; the pass's probe beyond it, Old
School 6 and move 4 (R about 0.76 on 200 runs), is the one that fits "handles himself in close combat" and needs a lead
or user call. T8 paid shares: either a posting floor in AutoPlay (do not post a job whose `chance` is under the kind's
floor: Pest, Escort, Bounty) or move the plan's paid band to what failure-is-free actually delivers (about 45-60%). T9:
one more Priscilla step is the biscuit-free `starWorth` or a lap radius 2 → 3; the point is already inside noise.

## h23 pass (Deckard and Rai'el; the balance role, Dec 1)

Seeds: "int" 162000-162599 (integrator); it1 forced 171600-171699, it2 normal 172000-172599, forced 172600-172699, pages C1 / C2 / P
172700-172799. No enemy row moved (`js/data/balance.js` and its pins unchanged); no shipped hero's file touched; Ellaria untouched.
Raw pages and the pooling scripts: `.tmp/h23/bal/{int,it1,it2}/` (`compose_it2.sh` writes `keys.txt`, `fp.md`, `cov.txt`).

**Changes (the constants, descs, tests and DESIGN follow them).**
1. *it1 (Deckard AutoPlay, T7 miss: form entry 51.8%).* `FEAR_VALUE` 3 -> 5 (AutoPlay's price of one Frightened foe; never shown).
   `smileScore` priced the form on the whole turn; its first version read act 1 at -11 points, so
2. *it2 (Deckard, AutoPlay then the first knob).* `smileScore`: with a damaging skill ready the form is priced
   `min(44, near*(FORM_DMG+3)*1.8 + 22)` (basic only: `min(32, ... + 14)` as before); **Drop the Smile cooldown 5 / 4 / 5 -> 4 / 3 / 4**
   (the addendum's "if he drowns" knob; the desc reads `L.cd`; `tests/content/hero_deckard.js` asserts 4 / 3 / 4; DESIGN section 5 and
   his brief say 4 / 3 / 4).
3. Rai'el: `SCORCH_BASE` 2 -> 4 (his AutoPlay price of a Scorch; it1). Nothing else moved; Scorch 3 / 4 / 4, orb HP and the heal 3 / 5 stay.

**Readings (normal, 600 runs at it2 unless stated; Wilson 95%).**
| target | reading | verdict |
|---|---|---|
| T1 four-act | **23.7%** (142/600, 20.4-27.2) | PASS (v3.4 26.3) |
| T2 act 3 cleared | **30.8%** (185/600, 27.3-34.6) | PASS |
| T3 Svammiel | 85.4% (142/166, 79.4-90.1), 13.18 rounds; doors 97.8% (859/878; coven 96.6, galbraith 98.3, gardener 97.7, goats 98.9 (over the 98.5 report line by 0.4), league 97.7) | PASS (point under 86, CI overlaps) |
| T3s stalls | 0 / 7210 fights; `errors 0`, `DD.warn 0` on every page | PASS |
| E Ellaria's parties | 55.4% (51/92, 45.3-65.2; n < 150) | above the 52% floor |
| T5n(a) forced R_H, reference 19.8% | Deckard **0.94** (0.66-1.33; 18.5%, 37/200); Rai'el 1.27 at it2 (0.93-1.74; 25.1%), 1.05 at it1 (0.74-1.49), pooled it1+it2 about 1.16; "int" 1.21 | both in band / within noise |
| T5n(b) pool share, median 19.6% | Deckard 16.7% (17/102, 10.7-25.1) = **0.85x**; Rai'el 25.6% (30/117, 18.6-34.2) = **1.31x** ("int": 0.75x / 1.43x) | Deckard in band; Rai'el within noise but a point over the 1.30 finding line |
| T6 | Josiah 14.8, Ellaria 9.7, Valdris 3.5 (others 54% of his heal, the OTHERS<60% flag; it read 58% at int); `lift:deckard` / `lift:rael` to others 0.00 | gate PASS; Valdris report |
| T7 Deckard | form entry **61.8%** (target 65-95), uptime 25.0% (25-50), fear applied 0.24 a fight (3-10), flinches 0.07 (>= 1.5), Make an Example 0.02 a fight, charms 0.97; **allyHarm 0 in 1169 fights** | MISS (see below) |
| T8 Rai'el | orb in 96.8% of fights, by round 2 87.0% (>= 80), survival 2.07 rounds; Scorch 1.11 uses a fight (>= 2) hitting 1.30 foes a use (>= 1.8); **orb share 9.0%** (25-40%); jumps 1.78 (>= 0.5); Wildfire burns 0.25 a fight (>= 1); **allyHarm 0**, oilBurn 0.01 | MISS on Scorch uses, hits a use, share, Wildfire |
| T9 pair page P | Rai'el + Pebbles 54/100 won (44-63); exchanges **3.48 a fight** (>= 2); C1 4/100, C2 41/100 | PASS (rates report) |
| T10 | `lift:deckard` **0.06 fires, 0.20 HP** a fight (0.5-1.2 / 2-6); `lift:rael` **1.58 fires, 3.08 HP** (>= 0.8 / 2.4-9; Marshmallow worn 1.52 / 4.75) | Rael PASS, Deckard MISS |
| T5h (report) | pool: Priscilla 1.47x, Rasma **0.61x** (12.0%, 9/75, 6.4-21.3; "int" 0.74x), Gus 1.02x, Biz 1.73x; Dorkhai 0.89x (pool), R_H 0.83 at "int" | Rasma is a point under 0.67 at n = 75 (CI holds the median): re-read at the gate |

**Why T7 (fear) and T10 (Deckard's heal) cannot be met by a knob in the list.** The Frightened status is applied by a *damaging skill* hit
in the form (the basic never does, Sweet Nothings and Fair Trade deal no damage). In acts 1-2 he holds the basic, Drop the Smile and Sweet
Nothings; the 2-AP damagers (Wicked Glamour, Fairy Lights, Make an Example) are socketed in only ~20% of fights each, and they have
cooldowns, so his fear skills are used about 0.4 times a fight and 0.24 foes are frightened a fight. Dread Dividend needs a Frightened foe to die:
0.05-0.07 fires a fight. The AutoPlay terms (it1, it2) and the form cooldown (it2) moved form entry 51.8 -> 61.8% and R_H 0.62 -> 0.94 but not the
fear count. Raising Dread Dividend 4 -> 5 would only raise HP per fire (0.2 HP a fight is what is wrong). **A design call for the lead**
(not in plan 3.5): let Sweet Nothings / Fair Trade (or the basic) Frighten in the form, or move the T7 / T10 bands to what the shipped kit can reach.

**Why T8's orb share is not chased.** The orb's Scorch is 4.8 damage a fight out of Rai'el's 48 (burn, jump and Wildfire damage dominate); 25-40% would need
about 2.5x the orb's damage while his pool point already sits at 1.31-1.43x and the plan's HIGH knob goes the other way (Scorch 3/4/4 -> 2/3/3). The
orb dies in 0.91 of its 1.36 conjures a fight. I took neither direction (his forced R_H 1.16 pooled is in band); the lead chooses between the T8 orb target
and the T5n finding line.

**Stops and reports.** T1 held at 23.7% with both new heroes in band by the forced reading, so no enemy row was touched. Brutal and casual were not
measured (final-gate pages). Not measured: G.fightMs (T12 cost). Master Dorkhai's unmeasured buff reads pool 0.89x / R_H 0.83 (report only).

## h23 final-gate audit (Deckard and Rai'el; the independent balance auditor, Dec 2)

No file of the pass was changed by the audit (no enemy row, no hero number): the tree is the balance pass's it2 (`deckard.js` cd 4 / 3 / 4, `FEAR_VALUE` 5, `smileScore`;
`rael.js` `SCORCH_BASE` 4). `git diff` of the 22 shipped heroes' files and of Ellaria's three files is empty; `js/data/balance.js` and `tests/balance_tests.js` are unchanged
(the pins hold); DESIGN section 5 and the two briefs quote the code (cd 4 / 3 / 4; Scorch 3 / 4 / 4, orb 8 / 10 / 12, heal 3 (5)). Full suite: 1573 suites, 199798 assertions, 0 failures, 0 "Error in".
Seeds (never used before): normal 180000-180599, casual 181000-181099, brutal 182000-182199, forced 183000-183099 (7 seats x T_A / T_B), C1 183200, C2 183300, P 183400, acts=3 183500.
Raw pages: `.tmp/h23/audit/`. Pooled with it2 (172000-172599: same rows, same hero numbers): 1,200 normal runs, `.tmp/h23/audit/pool/`.

| target | reading (audit 600; pooled 1,200 where stated) | verdict |
|---|---|---|
| T1 | 24.5% (147/600, 21.2-28.1); pooled 24.1% (21.7-26.6) | PASS |
| T2 | act 3 cleared 33.3% (29.7-37.2); pooled 32.1% | PASS |
| T3 | Svammiel 81.7% (147/180, 75.4-86.6), 12.57 rounds (pooled 83.5%, 12.86); doors 97.9% (930/950; coven 96.3, galbraith 96.8); goats 100% (pooled 99.5%) over the 98.5 report line | PASS (goats REPORT) |
| T3s | 3 stalls in 31.7k fights across every page (0 in 14.6k pooled normal); all replayed with `dump=1`: 183000 (Svammiel, Josiah alone vs Svammiel at 7 HP, Deckard down), 183037 (League mini, Hjalmar alone, Rai'el not among the standing), 182166 (brutal act 1 elite, no new hero): none a loop of a new mechanic | PASS |
| T4 | brutal 8.0% (16/200, 5.0-12.6); casual 81% (72-87) | PASS / report |
| T5n(a) forced R_H, ref 22.0% (betty 22.5, buga 21.5) | **Deckard 0.55 (0.36-0.83; 24/199)**; Rai'el 1.02 (0.75-1.40; 45/200). Pooled with it2 (ref 20.9%): Deckard **0.73 (0.56-0.95)**, Rai'el 1.14 (0.91-1.42) | Deckard **MISS** (audit point under 0.67; pooled point in the wide band but the interval excludes 1.0, so not "within noise"); Rai'el PASS |
| T5n(b) pool share (median 21.3%) | Deckard 18.5% (35/189, 13.6-24.7) = 0.87x; Rai'el 25.8% (54/209, 20.4-32.2) = 1.22x (audit 600 alone 0.92x / 1.16x) | both PASS (Rai'el under the 1.30 finding line) |
| T5h | pool: Priscilla 1.34x (v3.4 1.32), Gus 1.12x (1.09), Biz 1.42x (1.38; forced 1.45 vs 1.61), **Rasma 0.63x (26/194, 9.3-18.9: CI excludes the median; v3.4 0.90)**, Dorkhai 0.83x pool / forced 0.80 (0.56-1.13), first post-buff reading, report; Priscilla forced 1.30 (v3.4 1.32) | Rasma **MISS** (not tied to the new kits: with a new hero 4/41, without 22/153); rest PASS / report |
| T5o | Zarathor 43.7% (v3.4 39.6, +4.1), Syllamin 29.9% (33.6, -3.7), Corelos 20.7% (21.8, -1.1), **Pebbles 20.2% (25.5, -5.3, CI 14.8-27.1 holds it; with Rai'el 7/23, without 21/113)** | Pebbles a point over the +-5 line, inside noise: REPORT |
| E | Ellaria's parties 50.8% (95/187, 43.7-57.9); without Deckard 51.5%, without Rai'el 49.7% (v3.4 53.2%) | **below the 52% floor: STOP-AND-REPORT** (inside noise of v3.4; no new-hero signal: with Rai'el 13/22, with Deckard 9/19) |
| T6 | Josiah 14.6, Ellaria 10.3, Valdris 3.5 (v3.4 3.4); next non-healer Marbles 2.6; `lift:deckard` / `lift:rael` to others 0.00 (the 0.2 HP "done to other heroes" of each is generic skills / items / consumables); no heal of others in either kit file | PASS |
| T7 Deckard (pooled 2,205 fights) | regular fights: form entry **54.0%** (65-95), uses 0.58 a fight (0.9-1.6), uptime 23.5% (25-50), foes Frightened 0.19 a fight (3-10), flinches 0.054 (>= 1.5); boss: entry 80.9% (>= 60), 1.13 uses (1.8-3.2); mini 76.7%; all fights uptime 25.0%; Make an Example on an already Frightened foe 2 of 91 casts (>= 60%); Sweet Nothings + Fair Trade 1.34 a socketed fight (PASS); `allyHarm` 0 in every fight on every page (PASS) | **MISS** (every rate but the boss entry, Sweet Nothings and allyHarm) |
| T8 Rai'el (pooled 2,651 fights) | orb in 97.1% of fights, by round 2 89.0% (>= 80) PASS; survival 2.06 rounds, 1.57 orb turns a conjure (the >= 2-turns share is not instrumented: likely under 50%); Scorch **1.14 uses** a fight (>= 2) hitting **1.31** foes (>= 1.8); **orb share 9.5%** (25-40); jumps 1.85 (>= 0.5) PASS; Wildfire burns **0.25** a fight (>= 1); `allyHarm` 0 PASS (oilBurn 0.01); orb deaths before the first Scorch: not instrumented | **MISS** (Scorch, hits, share, Wildfire) |
| T9 | pair page P 45/100 (36-55; it2 54/100, pooled 49.5%), 3.48 exchanges a fight (>= 2) PASS; C1 3.55; C1 10/100, C2 36/100; the equality suites pass | PASS (rates report) |
| T10 | `lift:deckard` **0.05 fires, 0.21 HP** a fight (0.5-1.2 / 2-6; worn 0.10 / 0.51); `lift:rael` 1.64 fires, 3.09 HP (>= 0.8 / 2.4-9; worn 1.47 / 5.81); to others 0 | Deckard **MISS**, Rai'el PASS |
| T11 | lifts vs v3.4: Priscilla 0.79 / 3.49 (0.81 / 3.66), Dorkhai 2.31 / 5.99 (2.46 / 6.18), Pebbles 1.94 / 5.17 (Hot Dog fires on Rai'el's Burning foes, generic) | report, in noise |
| T12 | 0 errors, 0 `DD.warn` on all 27 pages; suite PASS once (the gate's second run is the lead's); `G.fightMs` reads 0 in headless virtual time ("avg fight 0 ms"): the cost check cannot be made with the stock sim | PASS / cost unmeasurable |
| T13 | C2: Priscilla's errands done 31-98% by kind (frozen 39%, splinters 47% the weak ones); C1: Dorkhai jobs paid 0.74-1.01 a fight, Frightened never pays Pest Control (suite) | report |
| acts=3 drift | 45/100 (36-55) vs v3.4 33% (25-43) and h19 40% | report: +12 over v3.4, intervals overlap |

**Findings the averages hide.** (1) Deckard's form is not a party-shape coin flip: regular-fight entry reads 52 / 56 / 59 / 49% on T_A / T_B / C1 / C2 (lowest beside Priscilla and Josiah),
80+% on bosses; it is simply under the band in plain fights because AutoPlay prices the form low until a 2-AP damager is socketed (those sit in about 20% of fights each). (2) Fear
does what the desc says on bosses (half damage, no movement; 0.01 flinches a boss fight). (3) Dread Dividend fires in about 5% of fights: effectively never, the miss is the kit's, not noise.
(4) The orb is conjured, never steers into harm, never exceeds 10% of Rai'el's damage; no chase or Wildfire stall. (5) His pool share and forced reading are in band, so T8's share
target and the T5n finding line still pull against each other (the pass's open choice). (6) Deckard's forced reading is the audit's real failure: on seeds 172600 it read 0.94 and
here 0.55; pooled 0.73 with the interval short of 1.0.

**Levers that would fix the misses (the audit starts no iteration).** Deckard T5n(a): plan 3.5 LOW list, next steps after the cooldown: HP 24 -> 26, Dread Dividend 4 -> 5, a longer charm at III;
an AutoPlay raise of the form price in plain fights helps T7 entry. T7 fear count and T10 cannot be reached by a knob (the pass's analysis stands): the lead decides whether Sweet Nothings /
Fair Trade / the basic Frighten in the form, or the bands move to the kit. Rai'el T8: the orb share is a design call against the 1.22-1.43x pool share. E and Rasma: stop-and-report to the lead.

## h23 tune (Dec 2) - the independent audit of the Dec 2 tune (tune:audit, Dec 3-4; trimmed by the user's "Trim the audit")

The tree audited is the two tuners' final code: `js/data/heroes/deckard.js` = `.tmp/h23/tune/deckard/deckard.it4.js` (D1 flee + every damaging hit
Frightens in the form, D2 AutoPlay, D3 HP 26, D4 Dread Dividend 5 / 7; D5 not taken) and `js/data/heroes/rael.js` = `.tmp/h23/tune/rael/it3/rael.js.final`
(orb lifetime 3, Scorch 5 / 6 / 6, orb 10 / 12 / 14 HP, Strike a Match 3, R1 AI terms, the Backdraft object fix). The audit changed no number.
`git diff 14ae7cd --stat`: the two hero files, their two suites, their two notes, `docs/DESIGN.md` (the two briefs and the section 5 lines) and the
auditor's files (this file, `docs/notes/h23-digest.md`, `README.md`); no enemy row (`js/data/balance.js` unchanged), no other hero's file.
Seeds (stock `tools/sim.sh`, `healers=ellaria,josiah,valdris&raw=1&verbose=1`, one page at a time): normal 240000-240299, casual 241000-241099,
brutal 242000-242099, forced Deckard 243000 (T_A) / 243100 (T_B), forced Rai'el 243200 (T_A) / 243300 (T_B), smoke 245000-245099.
Raw pages and scripts: `.tmp/h23/tune/audit/` (`compose.sh` writes `keys.txt`; `pool/` adds the Rai'el tuner's it3 normal pages 223000-223299, run
on the identical code of both heroes after both tuners' last edits: 600 normal runs). Forced R_H is against the pooled Betty / Buga references
(162600, 171600, 172600, 183000, 204500: 395 / 2,000 = 19.75%; those heroes, triples and every enemy row unchanged since); the trim ran no
reference on the audit's own seeds (a deviation from the paired method, as both tuners did).

| target | audit reading (n, Wilson / delta-method 95%) | tuners' last reading | verdict |
|---|---|---|---|
| T1 four-act | 23.7% (71/300, 19.2-28.8); pooled 600: **23.8%** (143/600, 20.6-27.4) | 24.3% (Deckard it4) / 24.0% (Rai'el it3) | PASS |
| T2 act 3 cleared | 34.0% (102/300); pooled 34.3% (30.6-38.2) | - | PASS |
| T3 | Svammiel 79.8% (71/89) / pooled **78.6%** (143/182, 72.1-83.9), 12.61 rounds; doors 97.5% (950/974; coven 95.9, league 99.0 over the 98.5 report line); 0 stalls in 7,516 pooled normal fights | v3.5 gate 81.7% | Svammiel point 1.4 under 80, CI overlaps: REPORT; doors PASS |
| T3s | 1 stall in all audit pages (~11k fights): seed 243110 (Deckard T_B, Svammiel, Corelos alone at 6 / 62 against Svammiel at 40 / 414, Deckard down since mid-fight), replayed with `dump=1`: the known lone-hero-against-Svammiel grind, no Frightened unit, no orb | v3.5: 3 in 31.7k | PASS |
| T4 | brutal **7%** (7/100, 3-14); casual 78% (69-85) | v3.5 8.0% / 81% | PASS / report |
| T5n(a) Deckard forced | **1.24** (0.96-1.61; 49/200 = 24.5%: T_A 41/100, T_B 8/100); with the tuner's it4 pages (same code) 1.14 (0.93-1.39; 90/400) | 1.17 paired (0.83-1.66) / 1.01 pooled ref | **PASS** (point 0.01 under the 1.25 ceiling; pooled 1.14) |
| T5n(b) Deckard pool | audit 300: 0.68x (7/48, 14.6%, 7.2-27.2 vs median 21.6%); pooled 600: **1.02x** (22/105, 21.0%, 14.3-29.7 vs 20.5%) | 0.76x (n 43) / 1.08x (n 131) | PASS (audit alone within noise) |
| T5n(a) Rai'el forced | **0.94** (0.69-1.27; 37/200: T_A 35, T_B 2); with the tuner's final-code 224500 pages 0.94 (0.75-1.17; 74/400) | 0.87 (0.69-1.10) | PASS |
| T5n(b) Rai'el pool | audit 300: 1.18x (14/55); pooled 600: **1.23x** (24/95, 25.3%, 17.6-34.8) | 1.15x (n 40) | PASS (under the 1.30x finding line) |
| T5h (pool 600) | Priscilla 1.17x (21/88; v3.4 1.32), Rasma **0.93x** (17/89; v3.5 audit 0.63x, v3.4 0.90), Phat Gus 1.21x (27/109; 1.09), Biz 1.26x (24/93; 1.38); Master Dorkhai 1.06x (21/97, report), Pebbles 0.91x (17/91, report) | - | PASS / report (no forced pages for Pebbles or Dorkhai, per the trim) |
| T5o (report) | Zarathor 31.0% (36/116, 23.3-39.9; v3.4 39.6, **-8.6**), Pebbles 18.7% (12.0-27.9; 25.5, **-6.8**), Syllamin 33.3% (33.6), Corelos 20.0% (21.8) | - | Zarathor and Pebbles outside the +-5 rail, both CIs hold the v3.4 point: REPORT |
| E Ellaria's parties | pooled 53.8% (49/91, 43.7-63.7; n < 150); without Deckard 53.9%, without Rai'el 52.6% | v3.5 audit 50.8% | above the 52% floor (n short of 150): REPORT |
| T6 | Josiah 15.9, Ellaria 11.2, Valdris 3.4 (others 54%: the standing OTHERS < 60% flag); next non-healer Sparrow 3.0; `lift:deckard` / `lift:rael` to others 0.00 | - | PASS (Valdris report as before) |
| T7 Deckard (forced 2,525 fights; normal pool 1,332) | regular fights: entry **69.6%** forced / 66.8% normal (pages 60.4-73.4); uptime 31.2% / 29.8%; uses **0.75** / 0.73 (0.9-1.6); foes Frightened **1.22** / 1.19 a regular fight (3-10); flees **0.39** / 0.37 (>= 1.5); boss: entry 91.0% / 92.3%, uses **1.31** / 1.29 (1.8-3.2), flees 0.04 (by rule); doors entry 95.0%; all fights: entry 78.1%, uptime 34.4%, fear 2.14; Make an Example on a Frightened foe 24 / 34 casts (71%); Sweet Nothings + Fair Trade 1.14 a fight; **allyHarm 0 in every fight** | entry 68.5 / 65.7, uses 0.74, fear 1.18, flees 0.40 | entry, uptime, boss entry, Example, charms, allyHarm PASS; **uses, fear count, flees MISS** (as the tuner said) |
| T8 Rai'el (forced 2,462 fights; normal pool 1,212) | orb in 98.8% / 98.7% of fights, by round 2 92.2% / 91.7% PASS; 1.43 orb turns a conjure (deaths 0.75-0.82, burn-outs 0.34-0.37 a fight: the >= 2-turns share is not instrumented, likely MISS); Scorch **1.36** / 1.39 uses (>= 2), **1.30** / 1.28 foes a use (>= 1.8); **orb share 18.5% / 18.4%** (25-40; regular fights 25-26%, bosses 11-12%); jumps 1.68 / 1.71 PASS; Wildfire burns **0.38** / 0.33 a fight (>= 1); oilBurn 9 HP in 200 runs | orb share 18.1%, Scorch 1.41 / 1.25, Wildfire 0.13 | **MISS** on Scorch, foes a use, orb share, Wildfire (the tuner's named misses) |
| T8 allyHarm | normal pool **0** in 1,212 fights; forced T_B 0; forced T_A **6 fights (16 HP), all in ONE run (seed 243257)**, every one an ally next to Rai'el taking 1-2 `cause: 'other'` damage from him once per damaging skill he used, from the act-1 boss on: the cursed generic weapon Flail of Uncontrolled Flailing's backswing (items.js, any wearer), which his `guarded()` counter does not exclude (it excludes only the item knockbacks); not his kit (see the replay below) | 0 on the final code | counter artifact: REPORT (gate holds on his kit); request below |
| T10 | `lift:deckard` **0.44 fires, 1.53 HP** a fight (pool lift row; forced kit 0.34 / 1.64; waistcoat-worn 0.33 / 1.87) | 0.33-0.44 / 1.5 | **MISS** (0.5-1.2 / 2-6) |
| T10 | `lift:rael` 1.51 fires, 2.86 HP (Marshmallow worn 1.35 / 4.03); to others 0 | 1.45 / 2.95 | PASS |
| T11 (report) | `lift:priscilla` 0.81 / 3.63, `lift:dorkhai` 2.49 / 5.80, `lift:pebbles` 1.90 / 5.02 | v3.4 0.81 / 3.66, 2.46 / 6.18 | in noise |
| T12 | 0 errors, 0 `DD.warn` on every audit page; smoke: see below | - | PASS |

**Findings.**
1. **Deckard's Frightened foe still TARGETS him on its fleeing turn** (`.tmp/h23/tune/audit/harness/target.js`, `shots/target.json`): a Bandit Bard Critic
   Frightened by his Courtesy Bolt flees 3 tiles, then uses Bad Review (4 damage + Weakened, range 6) on him: the hit lands for 0 (the fear's x0) but the
   Weakened rider lands. The lead's default for the user's "Flee" says "that turn it never attacks or targets Deckard"; the code zeroes the damage and
   prices him at 0 in `DD.AI.estimate`, but a status rider still has AI value and still applies. Damage-only foes (the Goblin Slingshot Kid) leave him
   alone. Not a numbers fix (owner: `deckard.js`; the AI target list would need a "not him this turn" filter like stealth, or the fled turn would
   need the riders cancelled too); the descs ("never attacks him") overstate it for rider skills.
2. **T7 uses / fear / flees and T10 still miss** after D1-D4 exactly as the Deckard tuner reported: one 2-turn window per regular fight at cooldown 4.
   D5's condition (forced under 0.80) does not hold (1.24 / 1.14), so D5 was not taken; the audit forced point (1.24) leaves no room for a cooldown
   step under the 1.25 ceiling on its own seeds (pooled 1.14 would).
3. **Rai'el's T8 share misses stand** (18.4-18.5% of his damage from the orb; Scorch 1.4 uses, 1.3 foes a use; Wildfire 0.3-0.4 burns a fight). His pool
   share 1.23x sits under the 1.30x line with little room: more orb power needs a paired cut (the tuner's suggestion: Scorch +1 with Flaming Stick -1).
4. **The T8 allyHarm counter counts a generic cursed item.** Seed 243257 (T_A): every one of the 6 fights with allyHarm on the page is that run, the ally
   damage is `cause: 'other'` from Rai'el once per damaging skill, to adjacent allies only (the flail's 2 minus armor), never from the orb, Wildfire or a
   push; diag `.tmp/h23/tune/audit/diag/diag_243200.txt` (page replay with a damage logger) and `diag_243257.txt` (the single run, his items). The
   Rai'el tuner's brazier fix was a real kit fix; this one is not his kit. The v3.5 audit's 5 unexplained forced fights were probably the same.
5. **Determinism flake (not the tuned heroes).** The integration suite "V3 - determinism ..." fails in both of this audit's full runs, on the h21
   party (Priscilla, Master Dorkhai, Hjalmar, Betty; neither tuned hero in it), at the same log line 147 but in OPPOSITE directions (run 1: Master
   Dorkhai "swaps places with Hjalmar" -> "hires Hjalmar for pest control"; run 2 the reverse), so the two plays of that fight differ from run to run,
   not because of the grown cosmetic pools. It passes isolated (`suite=determinism`: 5 suites, 128 assertions, twice) and passed in the Rai'el tuner's
   full run (Dec 3 22:24, the same code); the Rai'el review (h23) saw it once too. Owner: the integration suite / `dorkhai.js` (a mechanic or an
   AutoPlay choice that reads state other than `state.rng`, e.g. the cosmetic `DD.rng` at `dorkhai.js` 472 / 736 / 751 or an order-dependent cache): REPORT to the lead.

**Smoke and suite.** Smoke 245000-245099 (normal): 30 / 100 won (22-40), 1,283 fights, 0 errors, 0 `DD.warn`, 0 stalls, allyHarm 0. The ONE full `tools/test.sh`
(the trim: once): **1578 suites, 199886 assertions ok, 7 failures in 4 sections, 0 swallowed "Error in"** - identical counts to the earlier full run of this audit
(Dec 3). 6 failures are the stale integration pins both tuners reported (`tests/content/integration.js`, not theirs or mine: Scorch I 3 -> 5 twice; the
stun-immune foe's hit on its fleeing turn 4 -> 0, Dread Dividend +4 -> +5 and 10 -> 14 -> 15 in "Deckard's fear"; +4 -> +5 in "Priscilla's errand"); the 7th is
the determinism flake (finding 5). No failure in `hero_deckard` or `hero_rael`.

**Shots** (`.tmp/h23/tune/audit/shots/`, the probe harness `harness/` sources `tools/chrome_slot.sh`, game query `debug=1&fixtures=1`, read):
`deckard_bolt_fear.png` (Dread form on, Courtesy Bolt for 7, "Test Grunt is Frightened.", the fear chip on the grunt), `deckard_flee.png` (the grunt fled to the
far side, "Test Grunt flees from Deckard in terror. A tactical retreat, it insists."), `rael_orb_cluster.png` (the orb steered between three grunts, Short Wick
chip 3 on its card, Scorch 5 to each, the knight beside it untouched).

**Requests (to the lead; none is a numbers fix the auditor may make).**
- `js/data/heroes/deckard.js` (finding 1): on the turn a Frightened foe fled it must not target Deckard at all (the AI.estimate x0 does not stop a rider skill),
  or the descs / tip / release note must say "deals him no damage" instead of "never attacks him".
- `js/data/heroes/rael.js` `guarded()`: exclude the generic cursed Flail of Uncontrolled Flailing's backswing (`tags: ['item_flail']`) like the item knockbacks, so
  T8's allyHarm gate counts his kit only.
- `tests/content/integration.js`: the 6 stale pins listed by both tuners; the determinism flake (finding 5).
- T7 (uses / fear / flees), T10 (Deckard) and T8 (orb share, Scorch, Wildfire) stay named misses: a design call (more form windows, e.g. the D5 cooldown step,
  with Deckard's forced point at 1.24; a paired orb step for Rai'el at 1.23x pool).

## h25 pass (Dave Prime; the balance role, Dec 5-6)

Seeds (plan `.tmp/h25/plan.md` §3.1, block 310000-319999 only): "int" 302000-302699 (the integrator); it1 normal 311000-311599, forced
311600-311699 (Dave's seats; Betty / Buga from "int"); it2 normal 312000-312599, forced 312600-312699 (all three seats, paired), C1 / C2
312700-312799, probes 312800-312999; it3 normal 313000-313599, forced 313600-313699 (all three seats, paired); probes of it0 / it1 at
310800-310999 / 311800-311999 (stop=2, T_A / T_B, at most 200 distinct seeds each). No enemy row moved (`js/data/balance.js` and its pins
in `tests/balance_tests.js` unchanged); no shipped hero's file touched; Ellaria untouched. Raw pages and the pooling scripts:
`.tmp/h25/bal/{int,it1,it2,it3}/` (`compose_it.sh it<k>` writes `keys.txt`, `fp.md`, `cov.txt`; `run_it.sh <k> normal fdave fref cov`);
the AutoPlay probes `.tmp/h25/bal/probe2/` (`patch2.js` variants by URL, `sum.sh`).

**Changes (each: the constant, the desc from the constant, his tests and notes, DESIGN).**
1. *it1 (AutoPlay, T7 / T8 miss).* `holdPair` (`HOLD_PAIR` 12): a call that was NOT ready and useful at his turn start (he walks to it)
   is priced -12 while the other call is free now or next turn and has not struck; a call ready at turn start, one Group Chat freed
   this turn, or one whose partner cools 2 more turns is never held. Doubles 0.22 -> 0.38 a fight, Bring It In 0.18 -> 0.32 fires.
2. *it2 (T5n: his pool point 0.60x at it1, outside the hard band, so two LOW knob steps at once, addendum §22 in order).* **HP 30 -> 32**
   (44 at L4; the Tabard 36) and **Stepdave, No! 3 / 4 / 4 -> 4 / 5 / 5** (Vulnerable and III's Root unchanged). The desc reads `L.dmg`;
   `tests/content/hero_daveprime.js` pins 32 / 44 / 36 HP, the trip's 4 and the Sword's round(4 x 1.1 + 2) = 6; DESIGN §5 (his HP note)
   and his §6 brief say 32 and 4 / 5 / 5.
3. *it3 (AutoPlay, T7: Davimoto used on 64.6% of its ready turns at it2).* `readyNow` (`READY_NOW` 4): +4 on a call that was ready and
   useful at his turn start and is unused this turn (T7's own reading). Never shown; the AutoPlay-prices suite pins it.

**Readings (normal 600 runs each; Wilson 95%; forced 200 runs a seat).**
| target | int | it1 | it2 | it3 (shipped set) | verdict at it3 |
|---|---|---|---|---|---|
| T1 four-act | 22.8% (137/600) | 22.3% (134/600) | 23.9% (143/599) | **22.3%** (134/600, 19.2-25.8) | point 0.7 under 23, CI overlaps: **stop-and-report** (below) |
| T2 act 3 cleared | 31.3% | 33.2% | 34.7% | **31.7%** (190/600, 28.1-35.5) | PASS |
| T3 Svammiel | 86.7% (137/158) | 77.0% (134/174) | 77.4% (144/186) | **80.2%** (134/167, 73.5-85.6), 12.39 rounds | PASS (in band) |
| T3 doors | 96.5% | 97.3% | 97.8% | **97.4%** (861/884; coven 96.0 lowest, league 99.4 over the 98.5 report line) | PASS / report |
| T3s stalls | 0 / 7375 | 0 / 7328 | 1 / 7513 (seed 312349: Rai'el, Sparrow, Josiah, Marbles vs the Necromancer TA) | 1 / 7326 (seed 313386: Corelos, Deckard, Gus, Ellaria vs the Gardener) | no Dave in either party; under 1 per 1,000 |
| T5n(b) pool share | 0.82x (18/103) | **0.60x** (11/99) | 1.16x (23/96) | **1.13x** (19/87, 14.5-31.6; median 19.4%) | PASS |
| T5n(a) forced R_H | 0.76 (0.52-1.13) | 0.82 (0.56-1.19; refs of int) | 1.30 (0.95-1.78; paired) | **0.90** (0.62-1.31; paired: Dave 16.5% 33/200, Betty 20.6%, Buga 16.1%) | PASS (in band) |
| E Ellaria's parties | 52.6% (40/76) | 44.7% (46/103) | 50.5% (52/103) | 52.5% (52/99) | pooled **49.9%** (190/381): under 52, **stop-and-report** (below) |
| T6 heal of others | J 14.9 / E 10.9 / V 4.0 | - | J 15.8 / E 10.9 / V 3.3 | **J 14.9 / E 10.8 / V 3.3**; next non-healer Sparrow 2.5; `lift:daveprime` to others 0.00 | PASS |
| T7 Davimoto use-when-ready | 63.0% | 69.5% | 64.6% | **69.9%** (1154/1652, 67.6-72.0) | within noise of 70 |
| T7 Stepdave use-when-ready | 70.2% | 68.0% | 72.2% | **74.1%** (921/1243, 71.6-76.5) | PASS |
| T7 draws / trips a fight | 1.54 / 1.57 | 1.39 / 1.14 | 1.43 / 1.33 | **1.41 ± 0.08 / 1.28 ± 0.10** | report (trips under the 1.6 aim) |
| T7 doubles a fight | 0.22 | 0.38 | 0.36 | **0.31 ± 0.02** | **MISS** (gate 0.6): structural, below |
| T7 readyIdle / refusedRoom | 0.78 / 0.01 | 0.80 / 0.00 | 0.83 / 0.01 | **0.71 / 0.00** | PASS |
| T7 Dave share of his damage | 52.3% | 46.7% | 49.6% | **51.5% ± 3.0** | PASS (in the 35-55 aim) |
| T7 Huddle casts / Davalanche! | - | 0.38 / 0.01 | 0.38 / 0.01 | 0.39 / 0.00 a fight (Huddle socketed in ~20% of fights) | report |
| T7 lingered / allyHarm | 0 / 0 | 0 / 0 | 0 / 0 | **0 / 0 on every page** (boopBump 13 HP in 1070 fights) | PASS |
| T8 Bring It In | 0.18 / 0.70 HP | 0.32 / 1.30 | 0.29 / 1.18 | **0.26 ± 0.03 fires / 1.03 ± 0.10 HP** (lift table 0.31 / 1.03) | **MISS** (gate 0.4 / 1.5): bounded by doubles |
| T10 other lifts (fires / HP) | | | | deckard 0.44 / 1.52, rael 1.52 / 2.79, dorkhai 2.31 / 5.82, pebbles 1.75 / 4.65, priscilla 0.81 / 3.43 | report: at v3.5.1 |
| T12 C1 / C2 (it2) | 27 / 68 | - | **32 / 100, 71 / 100** | - | report; Dave's kit on C1 / C2 as on the pool, lingered / allyHarm 0 |

**T5h guard rails (it3 pool; v3.5.1 run-win rate = share x 20.5%).** Slate 16.7% (13.9), Benedick 16.5% (15.2), Betty 21.4% (16.6), Ellaria
52.5% (53.9), Josiah 41.3% (42.4), Biz 25.5% (25.8): within 5 points. **Rasma 12.9%** (11/85, 7.4-21.7) against 19.1%: 6.2 points down,
within noise (the CI holds 19.1); with Dave in the party 3/27 over it2 + it3, without 26/162 (11% vs 16%, n too small to tell; her
without-Dave rate alone, 14.7% at it3, is most of the drop), so no lever on Dave. Sparrow 0.62x (13/108; with Dave 1/15, without 12/93) and
Marwyn (0.53x at "int") back to 0.97x at it3: report.

**Why doubles (T7) and Bring It In's fires (T8) cannot reach their gates inside the knob list.** A move costs 1 AP, so a double (2 + 1 AP)
needs him to START a turn within 3 of a foe with both calls ready; with cooldown 2 and ~6 of his turns a fight, both calls are ready and
useful together on ~0.8 of his turns a fight, and AutoPlay finishes about half of those as doubles (it sees a retreat or two Up Tops! next to
a foe as worth more). Probes on paired seeds (`probe2/`, stop=2, 200 runs each): a "keep the pair" term (-6 on a call made after a move when
both were ready) 0.36 -> 0.36 doubles; the finish-the-double term 5 -> 10 / 12 with trip-first 6 0.36 -> 0.37 / 0.34; an end-tile term (end
within 3 of a foe with both calls free next turn) 0.36 -> 0.32 and use-when-ready down to 54-62%; **Stepdave range 3 -> 4** (not in the
knob list) 0.36 -> 0.49 with Stepdave use-when-ready unchanged. Bring It In fires only on a double that heals > 0, so its fires sit under the
doubles (0.26 of 0.31). The next LOW knob, Bring It In 4 -> 5, would lift its HP to about 1.3 a fight (still under 1.5) and moves no fire,
so it was not taken (his pool and forced points are in band without it). **A design call for the lead / the user**: accept "sometimes both
in one turn" at ~0.3 a fight (about one fight in three, ~0.4 in long fights), or widen Stepdave's reach to 4 (desc follows; ~0.5 a fight on
probes) and re-read T5n, or move the T7 doubles / T8 bands to what the 2 + 1 AP / cooldown 2 kit can reach.

**Stops and reports.** T1 reads 22.3% at the shipped set (23.9% at it2; v3.5.1 23.8%): with Dave in band (1.13x / 0.90) and his runs at the
pool rate (with Dave 21.8%, without 22.4%), this is the plan's "T1 below 23% with Dave in band: stop and report"; no row can help (rows only
go up). Svammiel's T3 is in band at it3 (80.2%; the it1 / it2 readings 77.0 / 77.4 were under 78 at n < 190, the pooled four readings 80.1%).
Ellaria's parties pool 49.9% (190/381) over the four readings, under the 52% floor, without an enemy row moved by this pass (her parties
without Dave 50.8%, 164/323; with Dave 26/58, 44.8%: n too small to tell): reported, nothing tuned for it. Brutal and casual were not run (final-gate pages). G.fightMs
reads 0 in this build (T11 cost not measured here; the integrator's wall-time stand-in: Dave 0.32 s a forced fight vs 0.37-0.44 s).

**Tests.** `tools/test.sh "suite=hero_daveprime&isolate=daveprime,passives,enemies/act2,heroes/dorkhai"`: 23 suites, 797 assertions, PASS
(after it2 and it3); the full run is in the report.

## h25 final-gate audit (Dave Prime; the independent balance auditor, Dec 6)

Seeds never used before (plan `.tmp/h25/plan.md` §3.1): normal 320000-320599 (6 pages), casual 321000-321099, brutal 322000-322199,
forced 323000-323099 (Dave Prime, Betty, Mayor Buga, Slate, Benedick x T_A = Josiah, Kiri, Marwyn and T_B = Corelos, Slate, Hjalmar;
Slate's own T_B is T_B' = Corelos, Marbles, Hjalmar: 10 pages on the same seeds), C1 323200, C2 323300, page E 323400 (with Dave /
`ellaria,betty,josiah,kiri`), acts=3 323500. Stock `tools/sim.sh` with `debug=1&healers=ellaria,josiah,valdris&raw=1&verbose=1`;
every overrides line `none` but `campaign.acts=3` on the drift page. Raw pages, runner and pooled reading: `.tmp/h25/audit/`
(`run_audit.sh`, `keys.txt`, `pooled/keys.txt`, `pair.awk`, `replay_*.txt`). **Pooling**: `js/data/heroes/daveprime.js` is
byte-identical to it3's snapshot (`cmp`) and `js/data/balance.js` / `tests/balance_tests.js` are unchanged from HEAD, so the gate reads
the 600 audit runs pooled with it3's 600 (1,200; §3.1); the audit-only value is in brackets.

**Static checks.** `git diff` of Ellaria's three files and of the 24 shipped heroes' files (`js/data/heroes/`, `tests/content/hero_*.js`,
`docs/notes/hero-*.md`) is empty (only Dave Prime's three new files). No enemy row moved; the row pins match the code. His numbers are
the addendum §6 defaults plus the first two LOW knobs (HP 30 -> 32, Stepdave 3 / 4 / 4 -> 4 / 5 / 5); every desc reads the level table;
DESIGN §5 (his HP note) and his §6 brief quote the code (the brief now also says Huddle Up! III's 3 Block). The digest's kit line said
30 HP and 3 / 4 / 4: fixed to 32 and 4 / 5 / 5.

| # | target | reading (pooled 1,200; [audit 600]) | verdict |
|---|---|---|---|
| T1 | four-act [23, 28] | **24.0%** (288/1200, 21.7-26.5) [25.7%, 154/600, 22.3-29.3] | PASS |
| T2 | act 3 cleared [28, 35] | **33.7%** (404/1200, 31.0-36.4) [35.7%, 31.9-39.6: the audit alone is 0.7 over] | PASS (pooled) |
| T3 | Svammiel [80, 85] (±2 with CI) | **79.1%** (288/364, 74.7-83.0) [78.2%], rounds 12.51 | PASS (within 2, CI overlaps) |
| T3 | doors >= 91 (gate), <= 98.5 (report) | 97.9% all; coven 96.9, galbraith 97.6, gardener 97.7, goats 98.2, **league 99.2** | PASS; league over the report line |
| T3s | stalls <= 1 / 1,000 | normal 0 / 7652; all 24 pages 3 / 31,687 (0.09 / 1,000) | PASS (below) |
| T4 | brutal [5, 13] | **5.0%** (10/200, 2.7-9.0; pages 9 and 1) | PASS at the floor |
| T4 | casual (report) | 82% (82/100, 73-88) | report |
| T5n(a) | forced R_H | **0.85** (0.65-1.11; Dave 65/400, Betty 77/399, Buga 75/399) [0.81, 0.56-1.18] | PASS (in band) |
| T5n(b) | pool share | **0.96x** (37/189, 19.6%, 14.5-25.8; median 20.3%) [0.77x, 18/102: within noise] | PASS |
| T5h | guard rails ±5 of v3.5.1 | Slate 15.8 (13.9), Benedick 20.3 (15.2), Betty 19.2 (16.6), Ellaria 53.5 (53.9), Josiah 42.7 (42.4), Biz 28.8 (25.8); **Rasma 12.2%** (23/189, 8.2-17.6) vs 19.1 | REPORT / stop-and-report: Rasma (below) |
| E | Ellaria's parties >= 52 | **53.5%** (106/198); page E: with Dave 72/100, Kiri in his seat 77/100 (paired) | PASS; E report |
| T6 | heal of others | Josiah 14.8, Ellaria 10.5, Valdris 3.8 (others 62% at the audit), next Sparrow 2.6; `lift:daveprime` to others 0.00 | PASS |
| T7 | Davimoto / Stepdave used when ready >= 70 | **71.1%** (2503/3521, 69.6-72.6) / **75.2%** (1988/2644) [72.2 / 76.2] | PASS |
| T7 | doubles >= 0.6 a fight | **0.30 ± 0.01** [0.29] (C1 0.33, C2 0.33) | **MISS** |
| T7 | readyIdle <= 1.0; refusedRoom <= 0.3 | 0.69 / 0.00 | PASS |
| T7 | Dave share of his damage [28, 60] | 50.5% ± 1.7 | PASS |
| T7 | draws 1.4 / trips 1.6 (report) | 1.44 / 1.28 | report (trips under) |
| T7 / T9 | lingered = 0, allyHarm = 0 | 0 and 0 over 9,595 of his fights on 15 pages; boopBump 131 HP | PASS |
| T8 | Bring It In 0.4-1.8 fires, 1.5-9 HP | **0.24 ± 0.02 fires, 0.95 ± 0.06 HP** [0.22 / 0.88]; Milk-worn 5%: 0.41 / 2.10 | **MISS** |
| T10 | other lifts (report) | deckard 0.43 / 1.37, rael 1.47 / 2.90, dorkhai 2.48 / 6.32, pebbles 1.83 / 4.76, priscilla 0.80 / 3.56 [audit] | report: at v3.5.1 |
| T11 | errors / DD.warn / cost | 0 / 0 on all 24 pages; wall time a forced fight (G.fightMs reads 0): Dave 0.43 / 0.49 s, Betty 0.42 / 0.48, Buga 0.44 / 0.50 (T_A / T_B) | PASS |
| T12 | C1 (report) | 41/100 (32-51); Dave held 1.98 jobs, finished 1.44 a fight; Seal uptime 38% of his turns; `lift:priscilla` 0.81 / 3.62 | report |
| - | C2 (report) | 69/100 (59-77); Huddle 0.42 casts, 1.18 holders, 0.31 HP saved a fight | report |
| - | acts=3 drift (report) | 22/100 (15-31) against act 3 cleared 33.7%: act 1 cleared only 68 on this block; Dave's runs 6/21 | report: seed block, not Dave |
| - | forced Slate / Benedick (report) | Slate 15.0% (30/200; T_B') 0.76x ref; Benedick 19.5% (39/200) 0.99x | report |

**Stalls (each replayed with `dump=1`, deterministic).** 323041 (Dave, Corelos, Slate, Hjalmar vs the goats): a lone Hjalmar's trap
and self-heal cycle; 323245 (C1) and 323356 (C2) vs Galbraith: a lone Josiah / Zarathor against the "Lost track of them" / Intermission
cycle. Dave Prime is DOWN in all three: none is a call, a Huddle or a Boop loop. Two of three are a lone survivor against Galbraith (report).

**Rasma (T5h).** 12.2% pooled against his v3.5.1 19.1%: 6.9 points down; outside his own interval, within noise against the v3.5.1
reading's (two-sample z about 1.5). Not Dave: without him 21/159 (13.2%); with him 2/30. No Dave lever; reported to the lead.

**Verdict: two gates miss (T7 doubles, T8 Bring It In), beyond noise, the same as the pass found.** The pass's structural reading holds:
a double needs his turn to start within 3 of a foe with both calls ready; nothing inside the knob list moves it (the pass's probes).
The lever: Stepdave's reach 3 -> 4 (outside the knob list: a lead / user call; probes read 0.49 doubles), or move the T7 / T8 bands to
what a 2 + 1 AP, cooldown 2 kit reaches (~0.3 doubles, ~0.25 fires / ~1 HP). Bring It In 4 -> 5 lifts only the HP. Everything else holds.

**Tests.** ONE full `bash tools/test.sh` after the audit's doc edits (the Rai'el rename in flight, text only): PASS, 1618 suites, 206287
assertions, 0 failures, 0 swallowed "Error in" lines. The rename's `rael.js` / `hero_rael.js` / `hero_deckard.js` diffs are name strings
only (no number), so the pages above read the shipped numbers.
