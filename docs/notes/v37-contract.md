# v3.7 contract (wave 0) — "Fair Fights", the first half of the big balance pass

`v37:contract`, Dec 7 2026, on HEAD 23eecfe (v3.6 + notes). Plan `.tmp/bal-fairness/plan.md`: §1 (the measured v3.6
numbers, the baseline), §2.0-2.2 (engine levers, enemies, bosses), §2.5 (Slate, Pebbles, Rasma), §2.6 (difficulty), §3
(W1-W8) bind; **§5, the user's answers (Dec 7), wins over everything**. §2.3-2.4 (ranks, items) are v3.8, not this build.
Brief with the user's verbatim complaints: `.tmp/bal-fairness/brief.md`. ARCHITECTURE §1 ("v3.7 fairness pass" table) is
normative for ownership; this file is the summary, the code check and the gate checklist. Nothing in the game changed in
this wave (docs only).

## Standing rules (every v3.7 owner)

- **Never lower a hero**: no hero number at any level goes down; enemies and bosses are tuned instead.
- **Ellaria is untouched** ("She's an outlier, let's do everything else then come back"): none of her files, numbers,
  items or texts change. Josiah is neither lowered nor lifted in v3.7 either.
- **The healer gap is the priority, and it closes from below** (see "The healers"): the fairness changes plus upward,
  character-linked lifts to the other heroes; never by pushing win rates down across the board.
- Heals stay conditional and character-linked: no new generic heal, at most one conditional self-heal per hero.
- desc == execute at every level; HUD previews, `DD.AI.estimate` and AutoPlay dry runs stay honest.
- A wind-up shows its marked tiles a turn ahead and a stun cancels it (the DM's existing `unstoppable` train and
  countdown stay as they are).
- The Table of Questionable Blessings is untouched. No stash or outfit work.
- Comedic, affectionate names / barks / flavour; exact mechanics text. Pronouns: she/her Ellaria, Sparrow, Kiri,
  Priscilla; he/him every other hero; Davimoto, Stepdave, Hjalmarino, Spooder "it"; generic texts "the wearer" / "a hero"
  / "an ally". Villains: Svammiel he, Galbraith he, the hags she, the Gardener it, the Rapping Goats he; the League:
  Kelek, Warduke, Zarak, Zargash he, Skylla she.
- Randomness only through RNG instances (`state.rng` for game logic).
- Machine load: at most 2 agents; Chrome only through `tools/test.sh` / `tools/shot.sh` / `tools/sim.sh` (scratch
  harnesses source `tools/chrome_slot.sh`); one run at a time per agent, never `&`; `.tmp/locks/max` stays 2; sim pages
  at most 100 seeds; seeds only from your block. The browser pane: never (debug=1 on any URL, never sound=1).
- Iterate with `tools/test.sh "suite=<x>&isolate=<your files>"`; finish with one full `bash tools/test.sh`: no failure
  from your files (the other lane's failures are named, not fixed), 0 swallowed "Error in" lines from your files.
- Scratch under `.tmp/bal-v37/<your label>/`. If the harness refuses a report / notes file, put it in your structured
  output.

## Owners, grants and seeds (same as ARCHITECTURE §1 "v3.7 fairness pass")

Each role edits only its grant. A one-line pin in another test file that YOUR change made stale may be updated (record
it under Deviations). DESIGN.md and ARCHITECTURE.md are shared: re-read just before each Edit and touch only your section.
Anything needed elsewhere goes under "Requests" in your notes AND your report.

| Role | Grant | Seeds |
|---|---|---|
| `v37:contract` (wave 0) | ARCHITECTURE (the v3.7 owner table after the h25 table; the §5.6 move-or-shoot placeholder; the Notes line), this file | - |
| **Lane A**, one step at a time: | | |
| A1 `v37:tooling` (W1) | `tests/sim/sim.js` (the opt-in `fair=1` section, the `tgmiss=` plumbing), `tests/sim/sim.html` only if needed, `js/engine/autoplay.js` (the telegraph-miss knob: one named block), `tests/autoplay_tests.js` (a named suite), `tests/docs_tests.js` (only a sim-tools pin the new section needs), ARCHITECTURE §10.1 / §10.3 lines for `fair=` and `tgmiss=`, `docs/notes/autoplay.md` (a v3.7 section), a pool script in `tools/` or the scratch dir | 410000-410999 |
| A2 `v37:heroes` (§2.5, W7) | `js/data/heroes/{slate,pebbles,rasma}.js`, `tests/content/hero_{slate,pebbles,rasma}.js`, `docs/notes/hero-{slate,pebbles,rasma}.md`, their DESIGN hero entries; `js/engine/autoplay.js` (Slate's throw candidates and landing values, ~1164-1240, only); `js/engine/targeting.js`, `js/engine/actions.js`, `js/render/fx_render.js` ONLY as named blocks if free aim or the arc flight needs an engine piece (each with an ARCHITECTURE §5 / §7 line) | 411000-411999 |
| A3 `v37:bosses-34` (§2.2, W5) | `js/data/bosses/{dm,svammiel}.js`, `js/data/svammiel_lines.js` (only lines the honest d20 needs), `tests/content/boss_{dm,svammiel}.js`, `docs/notes/boss-{dm,svammiel}.md`, their DESIGN sections | 412000-412999 |
| A4 `v37:doors` (§2.2, W6) | `js/data/bosses/{galbraith,goats,league,gardener,coven}.js`, `tests/content/boss_{galbraith,goats,league,gardener,coven}.js`, their `docs/notes/boss-*.md`, their DESIGN sections | 413000-413999 |
| **Lane B**, one step at a time: | | |
| B1 `v37:enemies-12` (§2.0, §2.1, W2) | `js/engine/ai.js` (the move-or-shoot guard: one named block, nothing else; it fills in the §5.6 placeholder), `tests/engine_tests.js` (the suite "engine: fromStand after a walk (v3.7)" only), `js/data/enemies/{act1,act2}.js`, `tests/content/enemies_act{1,2}.js`, `docs/notes/enemies-act{1,2}.md`, the act 1-2 enemy parts of DESIGN; `js/render/sprites.js` / `js/render/gallery.js` only as named blocks if a new kind's art needs it | 414000-414999 |
| B2 `v37:enemies-3` (§2.1, W3) | `js/data/enemies/act3.js`, `tests/content/enemies_act3.js`, `docs/notes/enemies-act3.md`, the act-3 enemy part of DESIGN; sprites / gallery named blocks as B1 | 415000-415999 |
| B3 `v37:bosses-12` (§2.2, W4) | `js/data/bosses/{grimble,ratking,lich,beholder}.js`, `tests/content/bosses_act{1,2}.js`, `docs/notes/bosses-act{1,2}.md`, their DESIGN sections | 416000-416999 |
| The tuner (W8; these files are his alone) | `js/data/balance.js` (every row: the boss damage rows, the act rows, brutal, the act-4 bands), `tests/balance_tests.js`, `docs/notes/balance.md`. A lane that wants a row changed writes it under Requests with the value it would set | iteration i: 420000 + 3000 x (i - 1) and the next 2999 (420000-439999) |
| `v37:integrate` (after both lanes) | its grant comes with its task | 417000-417999 |
| **The lift** (after integration, before the tuner; "The healers"): | | |
| `v37:lifts-plan` | read-only (its plan goes to its scratch dir / structured output) | 418000-418999 |
| `v37:lifts-a`, `v37:lifts-b` | the hero files of their group only: `js/data/heroes/<id>.js`, `tests/content/hero_<id>.js`, `docs/notes/hero-<id>.md`, that hero's DESIGN entry; never `ellaria.js` or `josiah.js` (nor their tests, notes or DESIGN entries) | named in their tasks |
| Later | QA lenses 450000-450999; first audit 440000-444999; second audit 445000-449999 (nobody else ever uses the audit blocks); grants come with their tasks | |

## The healers (the user's priority, Dec 7)

The user, verbatim: "To be honest I think the healers are outliers and that's a big problem we need to fix but i'd
rather bring other characters up rather than nerf winrate across the board". Plan §5.7 replaces the Josiah-only reading
of §5.4 and the 0.6x of §2.6.

- **From below.** The fairness changes (78% of no-healer losses are at bosses) plus the lift: one upward,
  character-linked lift for each of the 23 non-healer heroes (all but Ellaria and Josiah; Valdris included), under the
  healing-design rules (no new generic heal, at most one conditional self-heal per hero, desc == execute). Healer
  parties must not end below their v3.6 rates (the floor, G2). Ellaria and Josiah are neither lowered nor lifted.
  **Dec 13 (lead, after the user's direction): G2 is DROPPED.** Ellaria's and Josiah's kits are reworked in v3.8 (plan section 10), so their
  parties' rates are reported, not gated. G1 (the gap, closed from below) and the ~40% normal target stay.
- **The groups** (from each run's lineup): healer party = Ellaria or Josiah in it; no-healer party = neither (Valdris
  parties included); Ellaria / Josiah / Valdris parties = every party with her / him (a party with both healers counts in
  both, as the sim's `groupsOf`, `sim.js:1003`, and as the v3.6 floor values were measured).
- **The v3.6 baseline in these groups** (`.tmp/bal-fairness/m1/heroes/runs36.txt`, the h25 audit's 1,200 normal runs,
  seeds 313xxx / 320xxx): healer 46.2% (172/372, 41.2-51.3); no-healer 14.0% (116/828, 11.8-16.5) = **0.30x**; Ellaria
  53.5% (106/198), Josiah 42.7% (85/199), Valdris 23.4% (45/192); no-healer act-1 loss 33.5% (277/828, 30.3-36.7). The
  plan's 13.5% "none" / 36.4% "any" came from pages run with `healers=ellaria,josiah,valdris` ("none" left Valdris parties
  out, "any" put them in); its 52.3% / 41.4% (m1, 1,600 runs) are the floor values.
- **The arithmetic**: about 31% of random parties hold a healer. At no-healer = 0.75x healer, normal = 0.31 H + 0.69 x
  0.75 H, about 0.83 H: normal 40% means healer parties about 48% and no-healer about 36% (2.6x today). The floor puts
  healer parties at about 46%+, so normal about 38%+: the 37-43% band is reachable. If the floor and the gap hold only
  with normal above 43%, that goes to the user; it is never fixed by pushing everyone down.

## Code check (Dec 7, HEAD 23eecfe; "confirmed" or "differs")

**(a) fromStand.** Confirmed: the flag `ai.js:113`; enforced only in `AI.bestAttack` (`ai.js:650`: skipped from a walked
position or with `opts.walked`), `AI.reachableTargets` (`ai.js:701`: walked positions only; it has no `walked` option)
and the default turn (`ai.js:1336`, `:1343-1344` pass `walked`). `AI.useNow` (`ai.js:994`) and `api.act` (`ai.js:1384`)
never check it, and no per-turn walk record exists (`AI.act` keeps the turn-start tile only locally, `ai.js:1427`).
The plan's nine leaks confirmed: `act2.js:193` (`go` re-aim), `:207` (`defaultThen`), `:1509` (taPlan), `:1592`
(garyPlan), `act1.js:125` (`actSkill` re-aim), `act3.js:227` (`bestWithin` scores walked spots), `:260`, `:265`, `:497`.
**Differs: more.** `act1.js:1086-1108` (bugbearPlan scores `a1_bugbear_stool` from every walk spot itself and fires it
with `api.act` after `stepTo`: no `bestAttack` at all, so only a `useNow`-level guard catches it; the plan makes the
stool fromStand); `act3.js:522` (impPlan blinks, a teleport, then `plan({ noMove })`: B1 decides whether a blink is a
walk); `act3.js:1374`, `:1380`, `:1556`, `:1562` (dragon, Death Knight: `plan({ noMove })` after a walk; melee skills
today); `act1.js:1190` (cube slam after `stepTo`; not fromStand); bosses: `grimble.js:825` (papercut after walking to
a lever), `goats.js:1188`, `league.js:898`, `coven.js:907` (`doBest` re-aim after a cut-short walk), `goats.js:1236`
(Lil' Kid walks to a spot, then `bestAttack({ noMove })` for WHAT?!), `svammiel.js:1339` (`reachableTargets({ noMove })`
can follow a walk). The only fromStand skill today is `lg_tunnel` (`league.js:515`; `zarakTurn` `:974` uses it before
any walk). One guard in `useNow` covers every planner above; patching planners is the fallback.

**(b) Wind-ups.** Confirmed: `windupOnly: true` or the tag `'windup'` (`ai.js:112`) keeps a skill out of the default
planner, attacks of opportunity and reach (`ai.js:122`, `:1519`; `autoplay.js:404`); a planner calls `api.windUp`
(`ai.js:968`: marked tiles via `intentTiles`, the 'windup' FX marker, log, `windup:start`; refused for a unit stunned
during its own turn, `:973`); DD.Combat lands it at the owner's next turn start (`combat.js:1132` -> `AI.resolveWindups`
`ai.js:1277`); a stun-like or sheep cancels it (`ai.js:1298`) unless `data.unstoppable` (the DM's train `dm.js:267` and
countdown `:417`); the heroes always get a window (§5.6). Examples: act 1 `a1_mimic_slam` (`act1.js:850`, windupOnly;
planner `:977`), act 2 `a2_mama_stomp` (`act2.js:1344`; planner `:1378`), act 3 `a3_dragon_breath` (`act3.js:1241`,
windupOnly; `plan(opts.windUp)` `:274`), act 4 `svam_collapse` (`svammiel.js:1524`; `:1426`). **Differs:** (1) no
normal enemy winds up today (elites and bosses only): `a2_wisp_zap` (`act2.js:929`), `a3_eye_overtime` (`act3.js:772`),
`a3_golem_toss` (`act3.js:931`) and the act-3 charger will be the first. (2) `a2_mama_stomp` is not flagged windupOnly
and sits in her slots, so threat shading and AutoPlay read it as an instant 13 (its desc starts "⏳ Wind-up", so the
advisory `content_tests.js:823-855` misses it): B1's file. (3) The game says only bosses and a few elites wind up:
`DESIGN.md:20` and `:1218`, `js/data/narrator.js:474`, `js/ui/combat_hud.js:2509`, `js/ui/screens/title.js:21`, pinned by
`tests/docs_tests.js:197-199`, `tests/content/narrative.js:1759`, `tests/hud_tests.js:2588`, `tests/ui_tests.js:2255`. No
lane owns them (Request R1).

**(c) The boss damage rows.** **Differs (scope):** a row multiplies EVERY offensive enemy-side hit in the fight, the
wind-ups and the adds included, not only the generic hits: `actions.js:729` (`src.side === 'enemy'`, any cause but
status / surface / terrain / bump / fall / explosion, `actions.js:29`); `intentDmg` (`ai.js:1694`), reach (`ai.js:146`)
and AutoPlay (`autoplay.js:365`) read the same factor; `coven.js:76`/`96`, `dm.js:454`, `goats.js:98`, `league.js:141`/
`144`, `lich.js:118` and `act2.js:1292` apply it to their own custom damage. The factor is a product,
`B.scale(diff, act, 'boss', { encounter }).dmg` (`balance.js:196-214`) = act row x act.boss row x encounter row. At normal
today: Grimble 1.35, Rat King 1.35, Lich 1.5, Iris 1.45, DM 1.6, Galbraith 1.235, Goats 1.3, Coven 1.17, League 1.365,
Gardener 1.885, Svammiel 1.95 (act 4's x1.3, `balance.js:47`, stacks on every act-4 row). Cutting a row cuts the wind-ups
the plan wants to carry the threat too: the boss lanes raise wind-up numbers in their files and write the row they
would set under Requests (the tuner sets it).

**(d) The sim and the m1 probes.** Confirmed: `tests/sim/sim.js:1-67` (params `seeds from diff maxr timeout party route
stop acts start level gold order cameo bal verbose json healers dump raw`); no fairness metric, no `tgmiss`. A1 folds in
`.tmp/bal-fairness/m1/enemies/watch.js` (per act x fight kind: party HP lost before the first hero hit and in rounds 1-2;
per hero before his or her own first hit by basic range, melee = r1; the distance of every enemy hit d1 / d2-3 / d4-5 /
d6+; enemy turns closer / same / away; spawned units by reach class; per boss the damage by source x skill with wind-up
share, heroes per use, wind-up starts / landings / whiffs), the at-once vs mechanic classes of
`m1/enemies/boss_class.awk` / `boss_classes.md` (M / G1 / G2 / G3 / A / E: today an awk over the report, the gates need
them in it) and `m1/heroes/watch_heroes.js` (Slate's grab turns and the held foe's damage, throws by landing, line vs
free-aim landings; Rasma's AP use and distant-hit downs; damage taken adjacent / distant per hero; Pebbles' zoom end
tiles; `seat=a,b`). `m1/progression/prog.js` (level-ups, % bonuses, items) is v3.8 (W9a). **Differs:** the healer
groups (`sim.js:1003-1005`) follow `healers=` (one group per listed healer, else 'none'), and v3.6's baseline pages ran
with `healers=ellaria,josiah,valdris`, so the plan's "none" 13.5% left Valdris parties out and "any" 36.4% put them in.
`fair=1` prints the gate's groups from each run's lineup, whatever `healers=` says: healer (Ellaria or Josiah),
no-healer (neither; Valdris included), Ellaria, Josiah and Valdris parties, each with its win rate, Wilson interval, n
and act-1 loss (see "The healers").

**(e) AutoPlay's wind-up / danger model.** Confirmed: `threatModel` (`autoplay.js:645-720`) calls `addWindups`
(`:667`, `:726-757`), which puts each intent's hit on its marked tiles (`tm.wind`) or as a tracked shot (`tm.tracked`);
`exposure` (`:789-803`) and `othersCost` (`:926`) price them. The knob sits at the `addWindups` call / its top: on a
missed turn the hero plans as if the marked tiles were blank. Other intent reads: `:208` (a landing wind-up priced as
one), `:1229` and `:2064` (the stun / focus bonus on a winder): the plan's words cover the marked tiles only. The miss
must hold for a whole hero turn (dry runs rebuild `threatModel` many times) and must not draw from `state.rng` (dry runs
re-seed it, `:998`, `:1832-1872`): a hash of the fight seed, round and unit id, so `tgmiss=0` runs stay identical.
`autoplay.js` reads no `DD.params` today; if it reads `tgmiss` itself, §10.1 must list it (the docs suite scans for it).

**(f) Slate's throws.** **Differs (scope): no engine targeting type is needed.** The types are self / dir / unit / tile
(`targeting.js:65-300`); Hard Pass already free-aims (`slate.js:609-624`: `type: 'tile'`, no `straight`, Manhattan range
`[2, L.range]`, `los: false`, a `canTarget`). Personal Space (`:576-603`) and Air Mail (`:650-701`) differ only by
`straight: true` plus a direction pick of what flies (`throwThing` `:248-255`, `flight` along a line `:275-308`): dropping
`straight` and picking the thing by the plan's rule (the held foe first, else the adjacent liftable thing nearest the
landing) is content; the arc flight is existing FX (`DD.FX.jump` `:332`/`:690`, `DD.FX.projectile({ arc })` `:392`/
`:633`); landings use `Act.teleport` / `Act.fall` / `Act.damageObject` / `placeObject` as today. Rock Bottom (`:747-791`)
aims at the foe (unit, r1) and slams onto the tile behind him (`:767`); there is no two-click targeting, so its free aim
is one click (aim at the landing tile with a rule for the foe, or keep the foe click and pick the landing): A2 decides,
no engine piece. AutoPlay has no Slate code: `autoplay.js:1164-1175` is the generic `targetsFrom` (keeps the 14 valid
tiles nearest any unit, so pits / barrels / hazards away from units are pruned) and `:1181+` `quickScore`; landing
values can live in the skills' own `autoplayValue` (`autoplay.js:1141`; Hold Still has one, `slate.js:547`); a wider
candidate list is a named block in `targetsFrom` keyed on a skill flag, never on Slate's ids.

**(g) Pebbles.** Confirmed: `peb_zoomies` desc `pebbles.js:330`, execute `:335-346`, the end tile left out by the filter
at `:341`; `ignite` `:150-159` (no fire on liquid, pits, walls, blocking objects or an existing surface); `fineTiles`
`:166-172` (never the ice he stands on). The pin: `tests/content/hero_pebbles.js:394` ("no fire under his own feet").
`docs/notes/v2-digest.md:400` quotes the old desc (not pinned).

**(h) Rasma.** Confirmed: `ras_due_respect` `rasma.js:832` (2 AP, cd 1, 9 / 11 / 13, unit range [1, 1], desc `:836`,
execute `:838-846`); stats `rasma.js:1055` `{ hp: 32, ap: 3, mov: 4, armor: 0, init: -1 }`.

**(i) Enemy sprites.** Differs (minor): act 2 keeps a `SPR` table (`act2.js:668`, `sprite: SPR.intern`) with per-kind
overlay functions in the file; acts 1 and 3 write the SpriteSpec inline in each `registerEnemy` (`act1.js:1114`,
`act3.js:537`). Bases (humanoid, flyer, quadruped, blob, ...) are DD.Sprites' (§3.11). The gallery lists every
`DD.defs.enemies` entry from the registry (`gallery.js:50`, by act / tier / id): a new kind shows with no sprites.js /
gallery.js edit unless it needs a new base or shape. Dave Prime's skeleton exchange (`daveprime.js:370-371`) takes any
enemy tagged `'skeleton'` (the 'any' pool): the new skeleton kind gets it by its tag.

**(j) The boss skills of plan §2.2.** Confirmed, every line: `grimble.js` grim_levy `:634` (r7, LOS), grim_garnish `:646`
(r30, no LOS), grim_stamp `:694` (adjacent push, cd 1) at once; grim_audit `:675` (tag windup); Ill-Gotten Gains
`:124-130` (his at-once attacks). `ratking.js` rat_pile `:592`, rat_gavel `:652`, rat_tails `:667` at once; rat_gnaw
`:611`, rat_surge `:635` (tag windup); Swelling Ranks `:144` (at-once attacks; wind-ups opt out, `:619`). `lich.js` N
`:27` (notice 12, noticeRange 30), lich_overdue_notice `:244` (at once, no LOS, no cooldown), Late Fees `:128`; his
wind-ups lich_bookfall `:262`, lich_shhh / lich_quiet `:301-302`, lich_final_notice `:305` (planner-only, not in his
slots). `beholder.js` N.gaze 6 / gaze2 7 `:28`. `dm.js` dm_fudged_roll `:1062`, dm_secret_roll `:1067`, dm_plot_hook
`:1127`, dm_get_off `:1142` at once; dm_rocks_fall `:1073`, dm_railroad `:1091`, dm_tpk `:1157` windupOnly.
`svammiel.js` svam_pitchfork `:1494`, svam_nat20 `:1502` (cd 1), svam_buffet `:1511` at once; svam_collapse `:1524`,
svam_rain `:1541` windupOnly. `galbraith.js` gal_ray `:698`, gal_chain `:709` at once; meteor `:787`, pw `:804`, finale
`:819` windupOnly. `goats.js` rap_gruff `:761`, WHAT?! `:777` (no LOS) at once; bass `:791`, Bar None `:845` windupOnly.
`league.js` lg_missiles `:551` at once; fireball `:561`, theme `:578` windupOnly. `gardener.js` gard_shears `:678` at
once; mow `:775`, harvest `:825`, weedfeed `:841` windupOnly. `coven.js` at-once ranged: bedtime `:557`, terror `:590`,
greens `:631`, undertow `:672`; wind-ups pie `:719`, thread `:744`. **Differs:** `svam_nat20` is also the id of a PHASE
cheat ("Initiative? Natural 20.", `svammiel.js:683`, table `:573`): a snap cheat for the honest d20 needs its own id
(snap cheats exist: `svam_nat1` `:679`, Fudge tokens `:874-895`).

## Requests (no v3.7 lane owns these)

- **R1 (`v37:integrate`)**: once normal enemies wind up (B1 / B2), the "only bosses and a few elites wind up" texts
  are false: `docs/DESIGN.md:20`, `:1218`, `js/data/narrator.js:474`, `js/ui/combat_hud.js:2509`,
  `js/ui/screens/title.js:21` and their pins (`tests/docs_tests.js:197-199`, `tests/content/narrative.js:1759`,
  `tests/hud_tests.js:2588`, `tests/ui_tests.js:2255`). One writer, all at once; the lanes leave them alone.
- **R2 (lead / `v37:integrate`)**: plan §2.6 wants brutal's extra grunt to be a melee one; it is picked at random among
  the encounter's grunts in `js/engine/encounter.js:98-110` (MAPGEN's file, no v3.7 grant): a named block there, or the
  tuner keeps the random pick.
- **R3 (the tuner)**: the boss factors in (c) are products; the gate reads the product (below).

## The gate checklist (the tuner and the auditors)

Fresh seeds from the auditor's block; Wilson 95% intervals on every rate; normal difficulty unless named; the groups of
"The healers". A floor is a MISS if its point estimate is more than 3 points under it, or its whole 95% interval is.

| # | Gate | Today (v3.6) |
|---|---|---|
| G1 | **The healer gap (the user's priority, first)**: no-healer parties >= 0.75x healer parties (healer = Ellaria or Josiah; Valdris counts as a non-healer), on G4's normal pages; Ellaria's, Josiah's and Valdris's parties each reported (rate, interval, n) | 14.0% vs 46.2% (0.30x); Ellaria 52.3, Josiah 41.4, Valdris 20.8 (m1) |
| G2 | **DROPPED Dec 13 (report only).** The healer floor: Ellaria parties >= 52.3% and Josiah parties >= 41.4% (their v3.6 rates); a MISS below 49.3 / 38.4 or with the whole interval under | 52.3% (145/277), 41.4% (108/261) |
| G3 | No-healer act-1 loss <= 20% (of no-healer runs) | 33.5% (34.2% in m1's "none") |
| G4 | Normal four-act 37-43% (aim 40) on >= 600 runs. If G1 and G2 hold only with normal above 43%, report it for the user's call: never fixed by pushing everyone down | 24.0% (288/1,200) |
| G5 | Act clears (of the runs entering the act) about 82 / 82 / 78 / 77%; the auditor flags an act more than 5 points off | 73.7 / 71.6 / 63.8 / 71.3 |
| G6 | Act 4: each door ~98% of its fights; Svammiel 84-88% of arrivals (new bands; replace 91-98.5 / 80-85 in balance.md) | doors 97.9%, Svammiel 79.1% |
| G7 | Brutal 5-13% on >= 200 runs (its row re-tuned last; R2) | 5.0% (n 200) |
| G8 | Casual reported on >= 100 runs (no band) | 82% |
| G9 | Normal fights (acts 2 and 3 each; act 1 reported as the template): enemy damage to heroes dealt from 4+ tiles <= 30% | 45 / 45% |
| G10 | ... party HP lost before the first hero hit <= 2.5% of party max | 4.4 / 4.3% |
| G11 | ... party HP lost in rounds 1-2 <= 11% | 16.4 / 14.8% (act 1 11.9) |
| G12 | ... a melee hero's own HP lost before his or her first hit <= 8% of his or her max | 11.9 / 14.7% |
| G13 | Every boss (11), at `tgmiss=0.33`: at-once untelegraphed damage <= 30% of party max per fight (the boss's own units; adds reported apart, as m1 did) | 39-94% |
| G14 | Every boss: no single at-once skill above 15% of party max per fight | Lich notice 94%, Svammiel nat20 43% ... |
| G15 | Every boss: at least half of its damage from wind-ups, its puzzle or positional rules (Iris's Clinical Gaze counts) | wind-ups 1-18% |
| G16 | Boss damage rows <= x1.2. The rows stack (code check (c)), so the gate reads what multiplies a hit: `B.scale('normal', act, 'boss', { encounter }).dmg` <= 1.2 for every boss fight | 1.17-1.95 |
| G17 | Every boss measured with `tgmiss=0.33` (A1's knob); the `tgmiss=0` numbers reported beside them | - |
| G18 | Rasma >= 0.85x the median hero (run wins) | 0.76x |
| G19 | REPORTED for v3.8 (not a gate): the hero spread, non-healer melee vs ranged (aim within 3 points) and every hero vs the median (aim >= 0.85x) | 18.5% vs 24.5% |
| G20 | No hero number lowered: diff `js/data/heroes/` against 23eecfe (every level table, stats, item number); `git diff 23eecfe -- js/data/heroes/ellaria.js js/data/heroes/josiah.js` empty (neither lowered nor lifted); the Blessings table (`js/data/passives.js`) unchanged; at most one conditional self-heal per hero, no new generic heal | - |
| G21 | Every new or changed wind-up shows its marked tiles a turn ahead and a stun cancels it; desc == execute; full `tools/test.sh` green, 0 swallowed "Error in" | - |

Report only: the share of spawned units with a ranged attack per act (58 / 53% today; about 51 / 50% expected).
