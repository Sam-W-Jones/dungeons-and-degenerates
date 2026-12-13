> **Copy for the repo** of the plan the build agents read on the main PC (`.tmp/bal-fairness/plan.md`; keep both in
> step). Sections 5-10 (the user's answers and later decisions) win over sections 2-4. The `m1/` data files and
> `.tmp/` paths it cites stay on the main PC. Start with [../HANDOVER.md](../HANDOVER.md).

# The big fairness balance pass: plan (bf:plan, Dec 7, v3.6 at 23eecfe)

Sources: the brief (`.tmp/bal-fairness/brief.md`, items 1-10) and the three m1 measurement outputs. None of the three
agents could write its report.md (the harness refused report files), so this plan rests on their structured outputs and
data files: `m1/enemies/` (boss_ranked.txt, healers_pooled16.txt, roster_kinds.txt, encounters_pooled.txt, hero_ranges.txt),
`m1/progression/` (herotable.tsv, steps2.tsv, items.tsv, dump.txt), `m1/heroes/` (seat_404000.txt, v36_heroes.txt).
Rates are Wilson 95%. "Party max" = the four heroes' summed max HP. Nothing in the repo was changed.
Critic pass (bf:critic, Dec 7): numbers re-traced to the m1 data files and the h25 audit; corrections made in place
(act clears, the shooter-share arithmetic, the fromStand planner leaks, a2_ta_redpen, the Lich's first cut, two
numbers-only rank steps, Rock Bottom's free aim, item riders and pronouns, the heal-rider evidence, W9 split). The
harness refused the critic's report.md too; its notes are in the critic's structured output.

---------------------------------------------------------------------------------------------------------------------

## 1. What we measured: the complaints, confirmed or not

| # | complaint | verdict | the numbers |
|---|---|---|---|
| 1a | "after act 1 every enemy has ranged attacks" | **Confirmed in play**, not in the roster lists | Kinds with a ranged attack are flat (7/11, 8/13, 7/12; roster_kinds.txt left out the pixie swarm). Spawned units with one: act 1 **24%** (n 2,830), act 2 **58%** (n 1,977), act 3 **53%** (n 857). Enemy damage from 2+ tiles: 45 / **66** / **68%**; from 4+ tiles: 28 / 45 / 45%. Enemy turns in normal fights (acts 2 / 3, n 6,020 / 2,777): closer 64 / 65%, hold 27 / 24%, away 9 / 11%. Shooters mostly walk in **and** shoot in the same turn (no closing cost); wisps and imps back off on 19% / 15% of their turns. |
| 1b | "enemies always outrange us (except Kiri)" | **Confirmed** | 13 of 26 enemy ranged skills reach past r5; heroes top out at r5 (13 of 25 basics are r1; Kiri is the only r5 basic). 13 of 26 ignore line of sight. Deploy distance is ~8 tiles, so r5-6 shooters fire on turn 1. |
| 1c | "halfway dead by the time we've approached" | **Partly**: worn down; close to halfway only once the carried attrition counts | Party HP lost before the first hero hit: 1.6% / 4.4% / 4.3% (n 336 / 237 / 142 normal fights); in rounds 1-2: 11.9 / **16.4** / 14.8%. Act 2-3 fights start at 77% HP, so an act-2 party sits near 60% of its max after round 2 (gross, before heals): the user's "halfway" is a fair reading of how it feels. Melee heroes lose 7.2 / 11.9 / **14.7%** of their own HP before their own first hit; 9.7% of melee heroes in act-3 fights never land one. |
| 2 | "healers feel mandatory" | **Confirmed** | Win rate: no healer **13.5%** (121/897, 11.4-15.9), Ellaria 52.3% (145/277, 46.5-58.2), Josiah 41.4% (108/261, 35.6-47.4), Valdris 20.8% (53/255, 16.3-26.2; plays like no healer). No-healer parties lose 34-46% of the runs entering each act. 78% of their losses are at bosses; regular and elite fights (all parties) are lost only 1.0-3.7% of the time (they drain HP into the boss). |
| 3 | "boss damage is mechanic-less multi-attack AoE" | **Confirmed** (10 of 11 bosses) | At-once damage with no telegraph is 56-95% of every boss's damage except Dr. Iris (9%, her gaze is a positional mechanic). Telegraphed wind-ups are only 1-18%, and AutoPlay dodges most (2-36% of landed wind-ups hit a hero; the Coven's rare pie is the exception, 100% of a handful). Mechanic-less damage per fight: Lich 94% of party max, Svammiel 94%, Grimble 65%, DM 65%, Galbraith 64%, Goats 61%, League 59%, Rat King 52%, Gardener 41%, Coven 39%. |
| 4 | "skill progression is flat" | **Confirmed** | Of 498 rank steps (249 skills x 2), 9.0% change what a skill does; rank II does in 2 of 249. 41 of 50 starting skills have no functional rank; Basanos, Rasma, Pebbles, Hjalmar have none at all. A hero in a won run gets 4.44 rank-ups (2.05 over all runs, n 392 hero-runs), of which ~0.25 are functional. |
| 5 | "5% of 5 damage is meaningless" | **Confirmed** | 54% of hero hits are 5 or less (n 30,906). Damage is rounded once per hit (actions.js:743), so +5% adds 0 to any hit under 10: it realized 0.18 per hit, ~1.2 per fight. 18 items measured under 2 per fight. |
| 7 | Slate's grapple is meaningless | **Confirmed** | The held foe still dealt damage on 78.3% of its held turns (515/658, 75.0-81.2), 9.11 per turn vs 9.19 unheld. Hold Still: 5.05 damage per AP and 13.5 kills per 100 AP vs Love Tap 5.78 and 22.4. |
| 9 | Slate's throws should be free aim | **Worth it** | A useful landing (pit, foe, barrel, hazard) is reachable 24.1% of the time in a line vs 63.7% with free aim (n 888 turns); pit/barrel/hazard only: 5.3% vs 33.9%. |
| 8 | Pebbles' zoomies should burn his end tile | Small, safe | One filter (pebbles.js:341); +1 fire tile per zoom, ~+0.24 HP per fight (n 44 zooms). |
| 10 | Rasma dropped | **Deficit holds; the "drop" was noise** | 15.7% (76/484, 12.7-19.2), 0.76x the median, lowest of 25 (healer-mix adjusted 0.71x). 46% of his AP is walking, armor 0, 56.5% of his downs come from distant hits. The pooled 15.7% against v3.5.1's 19.1% (17/89) is z 0.80 (the brief's 12.2% was one small page). |
| - | melee heroes in general | Same root cause as 1 | Non-healer heroes: melee 18.5% (1063/5743, 17.5-19.5) vs ranged 24.5% (1171/4781, 23.3-25.7). Four of the bottom five (Rasma, Sparrow, Marwyn, Benedick, 15.7-16.8%) are melee; the fifth, Hjalmar (16.9%), has an r4 basic, so his gap is not this cause. |

Today's difficulty (v3.6): normal four-act **24.0%** (288/1200, 21.7-26.5); act clears 73.7 / 71.6 / 63.8 / 71.3%
(h25 audit, merged_normal.md); brutal **5.0%** (10/200, 2.7-9.0, at the floor); casual 82% (82/100, 73-88). Target:
normal ~40%.

---------------------------------------------------------------------------------------------------------------------

## 2. Proposed changes

### 2.0 Two levers the engine already has (no new rule; one small guard, see the build check)

- **`fromStand: true`** on a skill (ARCHITECTURE §5.3, ai.js:113/650): the AI never walks and then uses it. On an enemy
  ranged skill this is the closing cost the brief asks for: **move or shoot, not both**. A shooter that kites loses its
  shot; a "hybrid" (melee AI with a throw) either walks in to bite or stands and throws. The HUD's threat shading and
  AutoPlay's danger model already read it (a fromStand skill only from the unit's own tile), so the threat shading
  shrinks to what is really reachable.
- **`windupOnly`** (marked tiles, lands next turn, a stun cancels it): every big ranged volley becomes a telegraph.

The nearest hero-enemy pair starts 7.4 tiles apart on average in act-2 normal fights (8.2 in act 3), so **range 5 or
less plus fromStand keeps most shooters from firing in round 1** unless the party walks into range. Act-2 elites start
closer (5.5 on average): check those maps. No new initiative or deploy rule is needed. Also: `los: false -> true`
wherever cover should count.

Build check (read in the code, Dec 7): fromStand is only enforced inside `DD.AI.bestAttack` when the caller says the unit
walked (ai.js:650) and in the default turn (ai.js:1343). Several custom planners walk, then call
`bestAttack({ noMove: true })` without `walked: true`, so a fromStand skill would still fire after the walk:
act2.js:207 (`defaultThen`, used by the Skeleton Intern, Brunch Cultist, Pixie Swarm, Zombie and Hollandaise, i.e. three of
the skills this plan makes fromStand), act2.js:193 (`go` re-aim), act2.js:1509 (taPlan), act2.js:1592 (garyPlan),
act1.js:125 (`actSkill` re-aim), act3.js:227 / 260 / 265 / 497. Recommended: one guard in the engine (`AI.useNow`
refuses a fromStand skill once the unit has walked this turn; an ai.js change for the engine owner), plus a test per
planner. Patching each planner is the fallback.

### 2.1 Enemies per act

Gates (normal fights; today in brackets): damage from 4+ tiles <= 30% (45%); party HP lost before the first hero hit
<= 2.5% (4.4 / 4.3%); rounds 1-2 <= 11% (16.4 / 14.8%); a melee hero's own HP before his or her first hit <= 8% (11.9 /
14.7%). Act 1 meets all of these except rounds 1-2 (11.9%, 10.8-13.1) and is the template.
Report only: units with a ranged attack (58 / 53%). The roster swaps below remove one shooter from five of the eight
act-2 normal encounters and two of the ten act-3 ones, so this share only falls to about 51 / 50%: the interns and imps
keep short throws. The fix is in what the throws can do (fromStand, range, LOS, wind-ups), which the damage gates
measure.

**Act 1 (js/data/enemies/act1.js)**: rosters unchanged (76% melee). Trim the throws only.

| id | today | change |
|---|---|---|
| a1_gob_rock :373 (the Goblin Grunt unit deals 38% of act-1 regular damage; the rock about a third of that, the poke the rest) | r5, no LOS | r4, LOS, fromStand |
| a1_bugbear_stool :1018, a1_cube_spit :1157 (elites) | r5, no LOS | LOS, fromStand |
| a1_critic_review :763, a1_rep_memo :486 | r6 | r5 |
| a1_kid_sling :404 | line 6 | line 5 |

**Act 2 (act2.js)**: 58% ranged units -> about 51%, but the ranged damage falls much further (most throws become
fromStand, shorter, with LOS, or wind-ups).

| id | today | change |
|---|---|---|
| a2_intern_coffee :737 (Skeleton Intern, a melee-AI minion; the unit deals 22% of act-2 regular damage, two thirds of it from 2+ tiles; 3% of downs) | r5, no LOS | r3, LOS, fromStand, cooldown 2: interns walk in and bite |
| a2_wisp_zap :929 (17%, 83% from 4+ tiles) | r6 + chain | r4, and a wind-up: the target and chain tiles glow, it lands next turn |
| a2_pixie_glitter :1237 (12%) | r5, no LOS, area | r4, LOS, fromStand |
| a2_banshee_review :1100 (11%) | r5 | r4, fromStand |
| a2_cultist_latte :858 | r4 | fromStand |
| a2_coil_arc :1638 (turret) | r4, no LOS | LOS (cover beats turrets) |
| a2_ta_redpen :1416 (elite) | r6, single target, LOS already | r5, fromStand (taPlan :1509 must respect it) |
| a2_gary_throw :1555 (elite) | r6, no LOS | wind-up: Gary winds up, the landing tile is marked |

Rosters (act2.js:1712-1856): one shooter becomes a melee unit in five normal encounters: a2_unpaid_internship (banshee ->
zombie), a2_follow_the_lights (2 wisps -> 1 + new brute), a2_graveyard_shift (wisp -> new charger), a2_last_coffee
(banshee -> new brute), a2_bottomless_brunch (pixie -> hollandaise). **Two new kinds** (art, barks, tests, comedic,
desc == execute): a slow armored brute (working name "Tenured Mummy": reach-2 slam, wraps / Roots) and a charger
(working name "Hall Monitor Skeleton": a fromStand line charge, knock-down).

**Act 3 (act3.js)**: 53% ranged units -> about 50% (the imps keep Go Live! at r4); the ranged damage falls further.

| id | today | change |
|---|---|---|
| a3_eye_overtime :772 (Eyeball Intern; with a3_eye_stare :759, 25% of act-3 regular damage, 69% from 4+ tiles) | line 8, 12 damage, at once | wind-up: the beam's line is marked a turn ahead |
| a3_eye_stare :759 | r5 pierce | fromStand |
| a3_imp_golive :445 (Imp Influencer, 21%; 99.9% from 2+ tiles despite its "assassin" style) | r6, no LOS, Mark 3 | r4, LOS |
| a3_imp_hottake :465 | r5 | reach 1 ("in your DMs"): the imp becomes the diver its style says it is |
| a3_succubus_line :1115 | r6 | r4, fromStand |
| a3_flayer_advice :685, a3_lawyer_objection :838 | no LOS | LOS |
| a3_golem_toss :931 (hybrid) | r7, no LOS | wind-up: the bones land next turn on the marked circle |
| a3_fiend_invoice :1642 (elite) | r8, no LOS, cross | r6, LOS |
| a3_dk_grip :1457 (elite pull) | r6, no LOS | LOS (the pull brings heroes to melee: kept) |

Rosters (act3.js:1773-1998): a3_intern_orientation (3 eyeballs -> 2 + hell hound), a3_self_help_seminar (2 succubi ->
1 + new brute), a3_influencer_collab keeps its imps (now divers). **Two new kinds**: a reach-2 brute (working name "Bearded
Devil from HR": glaive, Bleed) and a charger (working name "Minotaur Middle Manager": "Bull Market" line-charge wind-up).

**Act 4**: every fight is a boss-kind fight; see 2.2. Its doors' share of damage from 2+ tiles (52%) falls with the boss
changes.

### 2.2 Bosses

Rules for every boss:
- **At-once, untelegraphed damage <= 30% of party max per fight** (today 39-94%), and no single at-once skill above
  15% of party max per fight. At least half of a boss's damage comes from wind-ups, its puzzle or positional rules, each
  with a counter (move, cover, stun, the puzzle).
- The fight's threat moves into its existing mechanics (no new boss is built). Numbers below are first cuts; the
  balance stage sets them.
- The flat boss damage rows in js/data/balance.js (act 1 boss x1.35, Lich x1.5, Iris x1.45, DM x1.6, act 4 x1.3,
  Gardener x1.45 on top of act 4's, Svammiel x1.5) multiply the generic hits too. Move that weight into the wind-up numbers and HP; aim at dmg rows <= x1.2.
- AutoPlay dodges telegraphs far better than people (2-36% of landings hit). Bosses are tuned with a sim-only knob in
  which AutoPlay ignores a wind-up's marked tiles on about a third of its turns (built in W1), so the sims do not invite
  us to pile damage back on.
- Dr. Iris's Clinical Gaze counts as a mechanic (it has counters: cover, mirrors, standing next to her, a stun).

| boss (file) | generic damage cut | the mechanic that carries the threat |
|---|---|---|
| **Grimble** (grimble.js; worst run-killer: no-healer loss 35.3% vs 19.2%) | grim_stamp :694 (28% of party max/fight, adjacent) becomes a 1-turn wind-up on his 8 tiles; grim_garnish :646 (r30, no LOS) needs LOS like the Levy and takes **gold** (feeds Ill-Gotten Gains) instead of most of its damage; grim_levy :634 about -40% | The Audit (:675; 3% today) is the main damage. Ill-Gotten Gains flips: it adds only to the Audit (today: everything but the Audit). The vault drop stays. |
| **Rat King** (ratking.js) | rat_gavel :652 becomes a wind-up (a 3x3 around a marked hero); rat_tails :667 keeps its pull + Root at low damage; rat_pile :592 stays conditional (3+ heroes or a Rooted hero next to him) | Swelling Ranks flips from at-once attacks only to the wind-ups only (Gnaw, Sewer Surge), capped at 6. The valves and the flush stay. |
| **Lich-tenstein** (lich.js) | lich_overdue_notice :244 (80% of his damage, 94% of party max/fight, 10% of all downs): 12 -> about 5 **and cooldown 0 -> 1**, and Late Fees no longer add to it. It stays mail (no LOS): it is just small. (At 5 every turn it would still land about 30% of party max per fight, twice the single-skill cap.) | Late Fees add to his wind-ups (Bookfall, Final Notice, SHHHH!, QUIET!!!) instead; shredding a phylactery still waives them. |
| **Dr. Iris** (beholder.js) | Light touch: gaze 6/7 -> 5/6 (N.gaze / N.gaze2, beholder.js:28) | Rays, mirrors and the Eye Exam already carry her (generic 9%). Her dmg row x1.45 -> about x1.3. |
| **DM** (dm.js) | dm_fudged_roll :1062 (38% of party max/fight) 20 -> about 12, cover still counters it; dm_secret_roll :1067 (no LOS) only while the DM Screen stands, and telegraphed (lands next turn on the marked hero; smashing a panel cancels it); dm_plot_hook :1127 10 -> 4 (a pull); dm_get_off :1142 13 -> 8 (a shove) | Rocks Fall, the train, the handbooks and the screen. Wind-up numbers +25%. |
| **Svammiel** (svammiel.js; 85% mechanic-less, 110% of party max per fight) | svam_nat20 :1502 (43% of party max) only as a Snap Cheat (needs a Fudge token); otherwise an honest d20 (damage = roll / 2, out loud). svam_pitchfork :1494 about -35%; svam_buffet :1511 keeps its push, less damage | Floor Collapse and Hellfire Rain (+25%), falls (30), the Master Dice. Breaking dice counters the cheats. |
| **Galbraith** (galbraith.js; 95% at-once ranged) | gal_chain :709 (40% of party max, 2.1 heroes a cast) becomes a 1-turn wind-up: it marks the first target and chains to anyone within 2 of it when it lands (spread out). gal_ray :698 about -30% | Meteor, Power Word: Ouch, Grand Finale (wind-ups), the Wall of Force. |
| **Rapping Goats** (goats.js) | rap_gruff :761 (23%) about -40%; WHAT?! :777 needs LOS | Turnip the Bass and Bar None (wind-ups) carry the verse. |
| **League of Villainy** (league.js) | lg_missiles :551 (23%, ~2 heroes a cast, no LOS) needs LOS and hits fewer heroes | Unspeakable Fireball and the Theme Song (wind-ups), the kill order. |
| **Gardener** (gardener.js; door loss 1.1%) | gard_shears :678 (adjacent) about -30% | Mow the Lawn, Harvest Festival, Weed and Feed. Easiest door: small change. |
| **Coven** (coven.js; 39% mechanic-less already) | Ranged hits about -20% | Threads and wind-ups already lead. |

### 2.3 Skill ranks

**Framework (recommended: 3 ranks).** The contract caps a skill at 3 levels (ARCHITECTURE §3.2, the UI's pips, saves,
run.js:784). At today's rate a 4th rank would almost never be reached. Keep 3 and make every one count:
1. Rank I = today's rank I (only the four named hero fixes change a rank I).
2. **Every step to II and to III must change what the skill does**, at least one of: a new rider (status, push / pull,
   terrain or surface, Block, Mark); more targets (extra target, chain, bounce, splash, pierce); a new shape (single ->
   line / cone / radius); action economy (AP -1, cooldown down to 0, a free follow-up, a refund on a kill); a hook into
   the hero's own mechanic (Rage, quests, Hype, charges, summons); a rule break (no line or line of sight needed, a
   lasting effect, works on allies too). These do **not** count alone: +damage / heal / Block / duration / range, +1
   area, cooldown -1 (unless it reaches 0).
3. **Never weaker**: at every rank every number is at least today's number at that rank (the v3.6 level tables are the
   floor; today's bumps may stay alongside the new function). A test pins this against a frozen v3.6 snapshot.
4. Rank III may be build-defining; game-breaking combinations are allowed (the user). No new unconditional self-heal
   (memory healing-design: heals stay conditional and character-linked; Slate keeps one conditional self-heal).
5. desc == execute at every rank; the upgrade card names what is new ("NEW at II: ...").
6. Each new rider needs an execute branch, its desc, a test and an AutoPlay value (autoplayValue or the AI estimate),
   otherwise the sims never see the power. The sim's level-up rule must value functional ranks.

**Rank-up economy.** Today a hero gets 4.44 rank-ups in a won run (3.29 from level-ups, 0.67 reward cards, 0.37 tavern
Train, 0.11 events) and 2.05 over all runs. Add a **free rank-up for every living hero at each act clear** (acts 1-3: a
"Training Montage", the player picks the skill). That is about +3 in a won run (~7.4 of the 8 possible on four skills) and
about +2 over all runs at the target act-clear rates (~4 in all). With functional ranks a hero then feels about 3-4
real changes in a won run (today ~0.25). The perk, tavern Train and reward cards stay.

**Worked example 1: Slate (slate.js; 1 functional step today).** Rank I includes the grapple and free-aim fixes (2.5).

| skill | I (today's numbers) | II | III |
|---|---|---|---|
| Hold Still :533 (starter) | 4 dmg, grab; **held foe can't move or attack** (fix); hug 4 | 5 dmg, hug 5; **reach 2: it grabs a foe 2 tiles away in a line and drags it next to him** | 6 dmg, 2 turns; **Human Shield: while he holds a foe, ranged attacks aimed at Slate hit the held foe instead** |
| Personal Space :576 (starter) | 7 dmg, range 3, **free aim** (fix) | 9 dmg; **the landing splashes: every foe next to the landing tile takes the damage too** | 11 dmg, range 4; **costs 1 AP when it throws the foe he is holding** (grab 1 + throw 1 + Love Tap 1) |
| Hard Pass :607 | 7 dmg, r5, over walls | 9; **shockwave: foes next to the boulder are pushed 1** | 10, r6; **lobs two boulders (the second within 2 of the first)** |
| Air Mail :651 | free aim (fix), thud 3 | range 4, thud 4; **the ally lands with 4 Block (bubble wrap)** | thud 5, cd 1; **the ally's next attack this round deals +3** |
| Putting My Foot Down :704 | 4 dmg, push 1 | 5, push 2; **crashes deal double** | 6, cone 3; **leaves cracked floor (difficult terrain, 2 rounds)** |
| Get Off My Lawn :729 | taunt r2, Block 4 | Block 6; **taunted foes that hit him take 2** | Block 8, r3; **each taunted foe is pulled 1 tile toward him** (melee vs shooters) |
| Rock Bottom :748 | 10; **slams onto any tile next to him** (free-aim fix: brief item 9 names it; today only the tile behind him) | 12; **the slammed foe is Weakened 1** | stun 1 (today's III); **double damage on the foe he is holding** |
| Blow a Gasket :794 | 3 + 2 per Rage | 5; **he gains 2 Block per Rage vented** | per 3; **he keeps half his Rage** |
| Get Over Here :819 | 2 dmg, r4, line | 3, r5; **the pulled foe arrives Grappled** (pull into a hold) | 4, r6; **no straight line needed (any foe in sight)** |
| Stress Ball :839 | 3 dmg, heal 4 (same rule as today) | 4 / 5; **the squeezed foe is Weakened 1** | 5 / 6; **a squeeze extends the hold 1 turn and resets Hold Still's cooldown** |

**Worked example 2, caster: Zarathor (zarathor.js; 2 functional steps; the strongest hero at 1.74x, so his ranks are
sideways-cool, not big damage).**

| skill | I | II | III |
|---|---|---|---|
| Gold-Plated Fireball (starter) | 5, r1 area, ignites | 6; **Burn 2 on every foe hit** | 7; **"Cash Out": Burning foes caught in it take their Burn at once** |
| Throw Money At It (starter) | 8, 5 gold, Dazzle | 10; **"Make It Rain": also hits every foe next to the target** | 12; **a kill refunds 15 gold and the cooldown** |
| Tacky Hex | Vulnerable 2 | 3 turns; **when the hexed foe dies the Hex jumps to the nearest foe** | radius 1 (today's III, already functional) |
| Bedazzle | +4 next skill | +5; **also +1 range on that skill** | +6; **two allies** |
| Hellish Rebuke | 5 fire to attackers | 7; **plus Burn 2** | 9; **ranged attackers are punished too** |
| Bling Lasso | 3, pull 3, line | 4, r5; **no straight line needed** | 5, pull 4; **the pulled foe is Rooted 1** |
| Fabulous Strut | fire trail 3 | 4; **no attacks of opportunity** | 5, 3 rounds; **Dazzles each foe he passes** (his end tile stays unburnt: he is not fireproof) |
| Gold Plating | 8 Block, 6 gold | 10; **Block lasts 2 turns** | 12; **when it breaks, the attacker takes 5** |
| Statue of Me | 12 HP, taunt r2 | 18 HP; **it bursts for 8 on foes next to it when broken** | 24 HP, r3; **2 per combat** |
| Wild Card | as today (II and III already functional) | - | - |

**Worked example 3, support: Valdris (valdris.js; 1 functional step; his parties win 20.8%, like no-healer parties).**

| skill | I | II | III |
|---|---|---|---|
| Forge Armor (starter) | 6 Block, dents heal 7 | 8 / 8; **two targets** | 10 / 9; **the Block stays until it is spent** |
| Flame-Forged Edge (starter) | Burn 3 on the next damaging skill | 4; **lasts two damaging skills** | 5; **every ally within 3 at once** |
| Forge Weapon | +2 | +3; **+1 range on the ally's skills** | +4; **two allies** |
| Spiked Pauldrons | Thorns 3 | 4; **hits ranged attackers within 3 too** | 5; **plus Bleed 2** |
| Temper | cleanse | cd 1 (today) ; **plus 4 Block** | heal 5 (today's III) |
| Hammer of Faith | 7, push 2 | 9; **a crash Dazes both** | 11, push 3; **leaves Holy Ground where it lands** |
| Molten Spray | 4, Burn 2, cone 2 | 5; **leaves fire 1 round** | 6, Burn 3, cone 3; **allies in the cone are spared** (today it burns them) |
| Anvil Drop | 10, Stun, 3 AP | 13; **2 AP** | 16; **the anvil stays as cover (blocks sight)** |
| Hair Flip | Dazzle r1, cd 3 | cd 2; **costs 0 AP** | r2, cd 2 (today's III); **allies next to him gain 3 Block** |

(Critic, Dec 7: the first drafts of Hair Flip II (cd -1, +1 radius) and Molten Spray III (+1 cone, +1 Burn) were
numbers-only steps under rule 2 and were replaced. The builders' reviewers must run the same check on every table.)

**Size for all 25.** 249 skills, 498 steps; 45 functional steps exist and stay, so about **450 new steps**: starting
skills 50 (~91 steps), generic 12 (~20), pool 187 (~340). Per hero about 18 steps: a rank table, execute branches, descs,
tests and AutoPlay values. The throughput below (about 27 reviewed steps in an M workflow, about 45 in an L, i.e. 5-7
minutes per step for execute, desc, test, AutoPlay value and review) is an estimate, not a measurement. W9b is the pilot.
If it lands fewer than about 30 reviewed steps per workflow, re-plan W10-W19 before starting them (at half the rate
the rank work is about 20 workflows, not 12) or move the pool skills to a v3.9. Ellaria only with the user's OK, and
only upward.

### 2.4 Items

Rule: no item or perk gives a damage percentage under +20%; small percentages become flat (+1 / +2 a hit) or rules. No
engine change to rounding (actions.js:743 stays). The Table of Questionable Blessings is untouched.
"Becomes" replaces only the small percentage or the part measured as weak: every other rider stays (the Universal
Remote keeps Overclock's +1 AP, the Pilot Light its re-conjure, the Bling Ring its Drip Check step, the Yeet
Gauntlets their +2 YEET tiles), so no hero's item gets weaker. Generic items say "the wearer", never he / she.

| item (file) | measured today (per worn fight) | becomes |
|---|---|---|
| Unearned Confidence perk (run.js:68), +5% | 1.2 damage (+0.18 a hit) | **+1 damage on every hit** (repeatable as today) |
| butter_knife, +10% | 4.2 | +1 damage on every hit |
| mrw_yeet_gauntlets (marwyn.js:584), +5% | 1.3 | his pushes go 1 further; crashes +3 |
| zar_ring_bling (zarathor.js:597), +5% | 3.7 | **his gold-spending skills cost no gold** |
| biz_universal_remote (biz.js:1665), +10% | 0.5 | his robots deal +2 |
| rae_pilot_light (rael.js:994), +10% | 1.8 | +2 against Burning foes; his orb lasts 1 more turn |
| big_stick (items.js:152) | 0.6 | **the wearer's melee basic attack reaches 2 tiles** (the melee walk-in tax); the push goes |
| dog_treat_bandolier (items.js:567) | 0.04 HP | summons +5 max HP and +2 damage |
| spiked_pauldrons (items.js:410) | 0.27 (0.35 damage) | +4 max HP; foes that end their turn next to the wearer take 3 |
| pretzel_pouch (items.js:560) | 0.38 HP | first consumable each turn costs 0 AP; heal 4 when one is used |
| fireproof_apron (items.js:355) | 1.05 | immune to fire and Burn; +2 damage while standing in fire |
| hedgehog_hoodie (items.js:333) | 1.43 | thorns 2 -> 4, also against ranged attackers within 3 |
| rusty_shiv (items.js:122) | 1.59 | Bleed 2 |
| encore_kazoo (items.js:640) | +0.2 Hype | the wearer's signature costs 75 Hype |
| passive_aggressive_polearm (items.js:173) | ~0 | foes stepping next to the wearer also provoke (and are stopped) |
| chainmail_bikini (items.js:321), +1 armor | 2.3 | +1 armor, +2 more while no ally is next to the wearer |
| hero heal riders: dec_waistcoat (deckard.js:721), dav_milk (daveprime.js:1190), ben_mucin_serum (benedick.js:1422) | worn vs not worn: +0.0 / +0.7 / -0.3 HP per fight (n 20 / 20 / 19 worn fights): the heal rarely fires | the same condition, 2-3x the item's bonus, or the condition fires more often |
| rae_marshmallow (rael.js:1005), pri_biscuit_robe (priscilla.js:1834) | worn vs not worn: +4.3 / +3.1 HP per fight (n 18 / 22) | **stay**: already visible (re-check with a bigger n) |
| ell_flower_crown (ellaria.js:841), +15% healing | 2.6 of 5.0 HP | +2 HP on each of her heals (**only with the user's OK**) |

Stay as they are (already build-defining): Pocket Hourglass, Excalibur, Darryl, Flametongue, Headsman's Axe, First-Aid
Fanny Pack, Longbow, Vampire Spork, Whetstone, Overkill Glaive, Chaos Crystal, Party Balloons, Mithril Shirt, the death
saves, the cursed items, the gold items.

Optional (a question): about 6 new rule-breaking rares and legendaries, e.g. cooldown-1 skills at cooldown 0, ranged
hits from 4+ tiles reflected, two free tiles of move after a kill. (Not a 5th skill socket: that is a contract, HUD,
save and AutoPlay change, out of this pass.)

### 2.5 The specific fixes

- **Slate's grapple** (Grappled, slate.js:416-444; Hold Still :533): the held foe **can't move or attack** while held
  (elite-tier foes can still attack Slate, at their normal damage). Bosses can't be lifted (immovable) as today. It Is
  Not a Hug (hug 4/5/5, :178) is unchanged, so the one-conditional-self-heal rule holds. AutoPlay's holdValue values the
  lock. Expected: a grab removes the held foe's ~9 damage per held turn (half of holds reach one), which puts a grab
  above a Love Tap per AP.
- **Slate's free-aim throws**: Personal Space (:576-604) and Air Mail (:651-700) aim at **any tile in range** (Manhattan,
  over units and low clutter, like Hard Pass :607). What flies: **the held foe first, otherwise the adjacent liftable
  thing nearest the landing tile** (no two-click targeting, no ARCHITECTURE change; it gives the grab a job). New flight:
  point to point (arc), landing rules for a unit (both take the damage, the thrown one drops on the nearest free tile),
  a barrel or object (it breaks or explodes), a pit (falls), a hazard (takes it). Aim preview (:560-573), descs ("in a
  line" goes), tests. AutoPlay (autoplay.js:1164-1240) gets landing values for pits, barrels and hazards and wider throw
  candidates. Rock Bottom slams onto any tile next to him from rank I (item 9 names it; aim preview and AutoPlay landing values as for the throws). **Get Over Here stays a line** (the brief allows it); its rank III drops
  the line.
- **Pebbles' Hot Zoomies** (peb_zoomies, pebbles.js:341): the end tile burns too, with This Is Fine's ice guard
  (fineTiles :166-172). Desc (:330): "on every tile Pebbles leaves and the tile he stops on, except under allies". Test
  hero_pebbles.js:394 updated.
- **Rasma** (With All Due Respect rasma.js:832, stats :1055): two upgrades, then re-measure after the enemy changes. (1) With All Due Respect gains a
  **lunge**: he steps 1 tile toward the target first (reach 2). (2) **Armor 0 -> 1**. His ranks get the full treatment (0
  functional today). Target: at least 0.85x the median. Pronouns: he / him.
- The other low heroes (Sparrow, Marwyn, Benedick, Dorkhai: melee) share Rasma's cause; Hjalmar (r4 basic) does not,
  so his gap needs its own look in the balance stage. They wait for the enemy changes and their rank tables, then the
  balance stage lifts any still under 0.85x.

### 2.6 Difficulty

| target | today | aim |
|---|---|---|
| normal four-act | 24.0% (n 1,200) | **~40%** (37-43); act clears about 82 / 82 / 78 / 77% (today 73.7 / 71.6 / 63.8 / 71.3) |
| act 4 | doors 97.9%, Svammiel 79.1% of arrivals | doors ~98% each, Svammiel 84-88% (new bands, replacing 91-98.5 / 80-85) |
| healer gap | no-healer 13.5% vs any-healer 36.4% (0.37x) | **no-healer >= 0.6x healer parties**; no-healer act-1 loss <= 20% (34.2%) |
| brutal | 5.0% (10/200) | 5-13% (its row is re-tuned last; its extra grunt per fight becomes a melee one) |
| casual | 82% | report only (may be easy) |
| Ellaria's parties | 52.3% (n 277) | reported; they will rise with the campaign. Her kit changes only with the user's OK, and only upward. Note the pull: lifting her (ranks, Flower Crown) raises healer parties and works against the healer-gap gate above |
| hero spread | melee 18.5% vs ranged 24.5% | within 3 points; every hero at least 0.85x the median |
| fairness metrics | see 2.1 and 2.2 | gates, not just reports: win rate alone can hide attrition |

How: first the fairness changes (enemies and bosses lose unavoidable damage, so win rates jump), then the hero and item
power, and **only then** the tuning: enemy HP, extra units and the boss HP rows bring normal down to ~40%. No hero number is
ever lowered; a test compares every hero's level tables with v3.6.

---------------------------------------------------------------------------------------------------------------------

## 3. Build order (small workflows; at most 2 agents live, one Chrome page at a time machine-wide)

Machine load (the user, Dec 6: "lower the cpu usage"): Chrome only through tools/test.sh / shot.sh / sim.sh or a
harness that sources tools/chrome_slot.sh; one page at a time across the whole workflow, never `&`; `.tmp/locks/max`
stays 2 and is never raised; sim pages at most 100 seeds; the browser pane only with debug=1.

Two releases are recommended, so the user can play the fairness half first:
**v3.7 "Fair Fights"** (W1-W8) and **v3.8 "Level Up"** (W9a-W20). Each workflow = 1 builder + 1 adversarial reviewer,
one after another. Sizes: S about an hour, M 2-3 hours, L 4-6 hours of agent time.

| # | workflow | what | size | Chrome |
|---|---|---|---|---|
| W1 | Tooling + contract | Fold the m1 probes (watch.js, watch_heroes.js, prog.js) into an opt-in sim report (`fair=1`); the AutoPlay telegraph-miss knob (sims only); the sim's level-up rule values functional ranks; ARCHITECTURE / DESIGN text for the rank rules, enemy fromStand and the item rules | M | tests + 1 smoke page |
| W2 | Enemies, acts 1-2 | the fromStand guard (2.0: engine owner, or every planner patched) first; 2.1 tables; 2 new act-2 kinds (art, barks, tests) | L | tests + 1 page (start=2) |
| W3 | Enemies, act 3 + elites | 2.1 tables; 2 new act-3 kinds | L | tests + 1 page (start=3) |
| W4 | Bosses, acts 1-2 | Grimble, Rat King, Lich, Iris | L | tests + 1 page |
| W5 | Bosses, act 3 + Svammiel | DM, Svammiel | L | tests + 1 page (start=4) |
| W6 | Bosses, the five doors | Galbraith, Goats, League, Gardener, Coven | M | tests + 1 page (start=4) |
| W7 | Hero fixes (rank I only) | Slate (grapple, free aim for Personal Space, Air Mail and Rock Bottom, AutoPlay landings), Pebbles, Rasma (lunge, armor) | L | tests + 1 seated page |
| W8 | v3.7 balance + gate | Enemy rows to ~40%, brutal, act-4 bands, fairness gates; then an independent audit on fresh seeds | L + M | 6-12 pages per iteration, then 6 audit pages |
| W9a | Rank framework | Act-clear Training Montage (run, UI, save, sim rule), the never-weaker test against a frozen v3.6 snapshot, the "NEW at II" upgrade card, the sim's level-up rule, the 12 generic skills (~20 steps) | L | tests + 1 smoke page |
| W9b | Rank examples (the pilot) | Slate, Zarathor, Valdris (~50 steps; W7 shipped only Slate's rank-I fixes). Record reviewed steps per hour; re-plan W10-W19 if under ~30 per workflow | L | tests |
| W10-W12 | Starting skills | the other 22 heroes' 2 starters each (7-8 heroes a workflow; Ellaria only with OK) | 3 x M | tests each |
| W13-W19 | Pool skills | the same 22 heroes' pool skills, 3 heroes a workflow | 7-8 x L | tests each |
| W20 | Items + v3.8 balance + gate | 2.4 table (+ new items if approved); re-tune to ~40%; independent audit, QA, release gate | L + M | 6-12 pages per iteration, then 6 audit pages |

About 21 workflows if the pilot's rate holds (up to about 30 at half that rate). Chrome time is dominated by W8 and W20
(each about 20-30 pages of ~6-7 minutes, one at a time). If time is short, v3.8 can ship the starting skills (W9a-W12)
first and the pool skills in a v3.9.

---------------------------------------------------------------------------------------------------------------------

## 4. Questions for the user (each with a recommended default)

1. **Ranks: 3 or 4?** Default: **3 ranks, each one changes what the skill does, plus a free rank-up for every hero at
   each act clear.** 4 ranks would mean a contract, UI and save change and ~250 more rank designs. With the act-clear
   rank-ups a hero in a won run would reach IV on one or two skills (about 7.4 rank-ups against 12 possible), but
   rarely in a lost run; with 3 ranks a won run maxes nearly everything (7.4 of 8).
2. **Two releases?** Default: **yes**: v3.7 fairness (enemies, bosses, Slate, Pebbles, Rasma; tuned to ~40%), then v3.8
   ranks for all 25 heroes and the items (starting skills first, then pool skills).
3. **Slate's grapple:** default **the held foe can't move or attack** (elites can still hit Slate). Alternatives: it can
   only attack Slate; or the whole party deals +3 to it.
4. **Ellaria:** may she get the same rank treatment (upward only, her rank-I numbers unchanged) and the Flower Crown
   become "+2 HP on each heal" (her heals are 3-8, so +2 beats +15% on every one)? Default: **yes to both**. The cost:
   her parties already win 52% and the pass aims to close the healer gap, so lifting her pulls the other way and the
   enemies get tuned a little harder for everyone. Also: count Valdris as a non-healer for the healer-gap target
   (no-healer parties at least 0.6x healer parties)? Default: **yes**.
5. **Bosses:** cut untelegraphed damage to at most 30% of party max per fight, carry the threat in wind-ups and puzzles,
   and tune assuming a person walks into about a third of the telegraphs? Default: **yes** (bosses will reward
   attention more and punish standing still more).
6. **New content:** 4 new enemy kinds (a brute and a charger in each of acts 2 and 3) and about 6 new rule-breaking
   items (none that needs a contract or save change, such as a 5th skill socket)? Default: **yes to both**.

---------------------------------------------------------------------------------------------------------------------

## 5. The user's answers (Dec 7) - these win over sections 2-4

1. **Ranks: 4** (verbatim: "let's be ambitious and go for 4 :)"). v3.8 only. Every skill gets ranks I-IV, every step
   from I up changes what the skill does (section 2.3's rules). That is a contract change (ARCHITECTURE 3.2's cap of 3,
   the UI pips, saves, the upgrade card, AutoPlay, the never-weaker test) and about 650 new rank steps, not 450. The
   act-clear Training Montage stays: a won run reaches about 7.4 of 12 steps on a hero's four skills, so rank IV is a
   capstone on a favourite skill or two. v3.8 is re-planned and re-sized for 4 ranks after v3.7 ships.
2. **Two releases: yes.** v3.7 "Fair Fights" (W1-W8) first, then v3.8 "Level Up".
3. **Slate's grapple: yes.** The held foe can't move or attack; elite-tier foes can still attack Slate.
4. **Ellaria:** "She's an outlier, let's do everything else then come back." She is NOT touched in v3.7 or in v3.8's
   first pass: no rank, item, number or text changes. Revisit her after everything else. Under the 4-rank system her
   skills keep today's 3 ranks until then (the engine must allow a 3-rank skill beside 4-rank ones). Valdris counts
   as a non-healer (default). Lead's reading for the healer-gap gate: Ellaria's parties are reported apart as the
   outlier, and the gate compares no-healer parties with Josiah parties (no-healer >= 0.6x Josiah parties).
5. **Bosses: yes.** Untelegraphed at-once damage <= 30% of party max per fight; tuned with AutoPlay missing about a
   third of the telegraphs (`tgmiss=0.33`).
6. **New content: yes.** The 4 new enemy kinds go in v3.7; about 6 new rule-breaking items go in v3.8.
7. **The healers (Dec 7, after the answers; verbatim):** "To be honest I think the healers are outliers and that's a
   big problem we need to fix but i'd rather bring other characters up rather than nerf winrate across the board".
   This replaces the lead's Josiah-only reading in answer 4. The healer gap is a priority of v3.7, and it closes from
   below. v3.7 adds a lift step after integration: a lift for each of the 23 non-healer heroes (all but Ellaria and
   Josiah; Valdris included), upward only and character-linked, under the healing-design rules. New gates:
   - no-healer parties >= 0.75x healer parties (Ellaria or Josiah);
   - the healer floor: Ellaria and Josiah parties stay at or above their v3.6 rates (52.3% / 41.4%);
   - normal about 40%. If the floor and the gap only hold with normal above 43%, the user decides; we never push
     everyone down to reach 40%.
   Ellaria and Josiah are neither lowered nor lifted in v3.7. For v3.8: Josiah's ranks should go sideways, so the gap
   doesn't reopen.
8. **Lead decision (Dec 8): bosses are exempt from Slate's new lock.** The hero review found that 17 boss-tier kinds
   can be grabbed. The plan had assumed none could. A held boss acts as in v3.6, while non-boss foes get the lock
   (elites can still hit Slate). Told to the user; reversible if they want bosses locked too.
9. **Lead decisions (Dec 9) on the act-4 doors:** the Coven's Hex Thread must be dodgeable: it snaps only along lines
   the party could see at the end of its turn, never a line the hags make by walking that same turn. Every wind-up
   needs a counter that works and none may take a full-HP hero to 0 on its own. Bar None becomes escapable, and the
   Theme Song always leaves a safe tile within one move.
10. **The healers' kits (Dec 13; the user, verbatim):** "The other option is just to remove Ellaria and JOsiah's heals as
    they stand? Given part of this we will get to is revamping the skills etc, JOsiah can lean more into the poison (with
    upgraded skills to allow splash healing) and likewise Ellaria to lose healing spring as it stands and wrap slash
    healing into talents nof some sort", then: "For Josiah: remove poison immunities as well."
    - **When:** in v3.8's skill revamp, not as a bare removal in v3.7 (the lead's proposal; the user went on to add details).
    - **v3.7:** the healer floor (answer 7) is DROPPED. Ellaria's and Josiah's kits stay as they are in v3.7, but their
      parties' win rates are no longer protected. The lifts, the 0.75x gate and the ~40% normal target stay.
    - **v3.8, Josiah:** his current heal goes; his kit leans into poison; rank-ups add splash healing tied to the poison.
      Enemy poison IMMUNITIES go (every kind with `resist: { poison: 0 }`, about 20 kinds across acts 1-3 and the Lich,
      Galbraith and the Gardener). Whether the 0.5 poison resistances stay is a v3.8 design call.
    - **v3.8, Ellaria:** Healing Spring as it stands goes; splash healing comes back through her rank-ups or talents, so
      a run builds her into a healer. This replaces "never touch Ellaria's kit" for her and Josiah (the user's own
      direction). Their old "ranks sideways / Ellaria keeps 3 ranks" notes are superseded.
    - v3.8 re-measures the healer gap after the rework.
