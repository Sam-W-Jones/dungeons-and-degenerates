# HERO-DORKHAI — Master Dorkhai, the 22nd hero (h21)

Owner: HERO-DORKHAI (`h21:hero-dorkhai`, wave 2, Nov 24). Spec (normative for his content): `.tmp/h21/addendum-dorkhai.md`;
the shared quest piece `.tmp/h21/addendum-quests.md` (normative for everything shared); plan `.tmp/h21/plan.md` §1.5;
contract `docs/notes/h21-contract.md`. He/him, human; not Priscilla's master ("No, someone else"); with Hjalmar familiar,
how left vague ("Leave it vague").

## Files and run commands
- `js/data/heroes/dorkhai.js` (the kit, his four quest kinds, the Hjalmar exchanges `DD.Dorkhai.HJ`, the painters),
  `tests/content/hero_dorkhai.js` (27 suites `hero_dorkhai: …`), this file.
- `tools/test.sh "suite=hero_dorkhai&isolate=heroes/dorkhai,hero_dorkhai"` (the quest piece in `js/engine` always loads).
- With the cast (exchanges, combos): `&isolate=heroes/dorkhai,hero_dorkhai,heroes/hjalmar,heroes/priscilla,heroes/betty,
  heroes/biz,heroes/gus,heroes/ellaria,heroes/valdris,heroes/basanos`.
- zz sim: `tools/test.sh "suite=hero_dorkhai: zz&sim=1"`.
- Sanity sims (seed block 90400 + 100·k): `bash tools/sim.sh "debug=1&raw=1&seeds=30&from=<S>&stop=2&party=dorkhai,…"`.

## Summary and the user's brief
"And also add Master Dorkhai, a grizzled, grey-haired guildmaster. His gameplay should focus around giving quests to other
party members that provide them buffs, though he can handle himself in close combat if needed. He should have lines with
Hjalmar indicating that the two are familiar" (Nov 19). Answers: not Priscilla's master; Hjalmar: leave it vague; Human.

Master Dorkhai the Grizzled, Human Guildmaster, `Quest-giver · pays in seals · still swings`, 32 HP (+4; L4 44), AP 3,
move 4, armor 1, init +1, ★★, `#a3423a`, `pronoun: 'he'`, `flags: {}`, `unlock: null`. He GIVES jobs to allies (his skill
bar is the job board); the ally that finishes one before his next turn earns a Guild Seal (+1 damage a hit, 2 from his level 5, rest of the
fight, cap 3). He still swings: Old School, Old Habits, You're Fired!, Seen It All Before.

## Kit (level by level)
| skill | kind / AP / cd | I | II | III |
|---|---|---|---|---|
| Old School (basic) | attack, 1 / 0 | 6 to an adjacent foe (his attacks of opportunity) | | |
| Dead or Alive (starter) | utility, 1 / 1 | WANTED foe within 6 (not a minion / boss), no sight | within 7 | within 7, Marked 3 |
| A Day's Work (starter) | buff, 1 / 1·1·0 | an ally within 4: damage to foes + healing of others ≥ 8 | within 5 | cd 0 |
| Escort Mission | buff, 1 / 2·1·1 | an ally within 4 or himself: the first other ally ending its turn beside it with a foe within 3 (`DANGER`) | within 5, cd 1 | + 5 Block for the guard |
| Pest Control | buff, 1 / 2·1·1 | an ally within 4: Stun, Root, Slow, Taunt, Charm or Confuse a foe (sleep, frozen, Slipped, sheep count) | within 5, cd 1 | within 6 |
| Sweeten the Deal | utility, 0 / 3·3·2 | one open job of his on a unit within 6 pays 1 more seal | within 7 | cd 2 |
| Morning Briefing | utility, 2 / 3·3·2 | a day's work (10) for every ally within 2 not on his jobs | within 3 | need 8, cd 2 |
| Old Habits | attack, 2 / 1 | 7, 10 if he hasn't moved | 9 / 12 | 11 / 15 |
| You're Fired! | attack, 1 / 2 | 4 + knockback 2 | 5 | 6, drops a (cancellable) wind-up |
| Seen It All Before | buff, 1 / 2·1·1 | the first hit a foe lands before his next turn deals half | cd 1 | the first two hits |
| PAYDAY! (signature) | buff, 1 AP, 100 Hype | every active ally hero earns a seal (anywhere), and so does he | | |

Passive **The Guild Pays** (`onCombatStart`, `onTurnStart`, `onMove`, `onDowned`, `onCombatEnd`, `modifyCost`, `onCostPaid`),
desc with live numbers (`liveDesc`: the Grandfather Clause's cap 4, the coat's fee 6, the level-5 seal: +2 a hit per seal).

## The quest-giving system (jobs, posting, deadlines, Guild Seals, refunds) and its hooks
- **One piece**: every job is a `DD.Quests` record (`source: 'job'`, `giverId` = his unit). Kinds registered at load with
  core's `DD.registerQuestKind`: `dor_q_bounty` (public, subject the foe), `dor_q_work`, `dor_q_pest` (holder the ally),
  `dor_q_escort` (public, subject the client). No `dor_board` rule, no state of his own for quests.
- **Posting** (`post`): `DD.Quests.start(s, { kind, holder | subject, giverId, need, pay: 1, data: { use, skill, sweet, block,
  refund } })`, then the mark status (`dor_wanted` / `dor_job` / `dor_escort`, silent, `data.uid` = the record), the notice
  FX, the log, his bark (`priscilla_job` / `gus_job` / Hjalmar B first when they apply), then `DD.Quests.announce(q)`.
  An Echo Chamber echo posts nothing (`ctx.rpEcho`). No `state.rng` anywhere.
- **Refusals** (`canTarget`, in order): summon → "Not a member." → downed → `Already on a job: <name>.` (only HIS personal
  jobs: `DD.Quests.holding(s, id, 'job')` filtered by `giverId`, so her sidequest never blocks one) → minion → boss →
  `Already wanted.` → `Already under escort.`.
- **Kind hooks** (dispatched by the piece's rule): bounty `onAnyDeath` (pay `ownerOf(d.credit)` when an ally hero ≠ him;
  void for his own kill `how: 'staff'`, a foe-side kill, no credit) and `onStatusRemoved` (Wanted cleansed → void);
  A Day's Work `onTakeDamage` (`dealt + blocked + overkill` on a base-side-enemy unit credited to the holder or its summon)
  and `onHealed` (HP restored to another hero-side unit by the holder's work), `onDowned` / cleansed `dor_job` → withdrawn;
  Pest Control `onStatusApplied` (stun-like or root / slow / taunt / charmed / confused / sheep, source owned by the holder);
  Escort `onTurnEnd` (a unit whose owner is an ally hero ≠ client ≠ him, beside the client, a foe within `DANGER` 3), client down /
  cleansed → void.
- **The pay** (`onDone`): `addSeals(claimant, q.pay, giver)` (never lowers, cap `capOf(giver)`, never a summon), Escort
  III's Block, the stamp FX / log / barks (cosmetic, skipped while simulating), the mark off, then the Admin Fee.
- **Deadline**: his passive's `onTurnStart` calls `DD.Quests.closeAll(s, { giverId: u.id }, 'expired', 'deadline')` (also
  stunned / asleep / a sheep); his `onDowned` → `closeAll(…, 'withdrawn', 'medical')` + one log line; the piece's fight-end
  pass closes the rest `over`.
- **Refund** (`onClose`): when the last record of a use closes and none is `done` (and none `over`), `setCooldown(him, skill,
  0)`; at his turn start this lands before the cooldown tick, so the skill is usable that turn. `q.data.refund` = 1.
- **Guild Seal** `dor_seal` (`quest: 'reward'`): `modifyOutgoingDamage` on own skill hits on a hostile target (`d.flat`),
  `modifyOpportunity` (`o.flat`, pure: the AI's AoO estimate reads it once), `telegraphFlat`, `onDealDamage` tallies
  `dorkhai.sealDmg` (real only), `onRemove` 'cleansed' → "Seals confiscated!" + his bark + `dorkhai.confiscated`.
- Tallies (`DD.Quests.tally`, real only): `dorkhai.sealDmg`, `dorkhai.payday`, `dorkhai.confiscated`, `dorkhai.ready` (a refund that put a skill back early; renamed from `dorkhai.refund` in review),
  `dorkhai.gold`. Kinds' `report(q)` = `{ seals, refund }`.

## The Admin Fee (the D9 statement)
His ONE conditional heal and his only HP gain. It grows out of his verb: when an ally finishes one of his jobs (any kind),
his kinds' `onDone` calls `adminFee(giver)`: behind `active(him)`, once a round (`feeRound === s.round`), `DD.Act.heal(him,
him, 4 (+2 with the Moth-Eaten Guild Coat), { via: 'lift:dorkhai' })`. It heals nobody else. Never on expiry, void,
withdrawal, Sweeten, PAYDAY! or while downed; no skill of his heals by itself; no HP threshold (the same call at 1 HP and at
full HP, where it heals 0); never a revive or a cleanse; combat start does nothing to HP or Block. Ellaria, Josiah and
Valdris stay the healers of others; Ellaria's files are untouched. The suite pins each point (`hero_dorkhai: the Admin
Fee …`).

## Items
- The Grandfather Clause (weapon, legendary): +10% damage; his seals cap at 4 (Employee of the Month); `capOf` reads it.
- Moth-Eaten Guild Coat (armor, rare): +5 max HP; the fee 6 (`feeOf`); `WORN['lift:dorkhai'] = 'dor_guild_coat'`.
- The Good Pen (trinket, rare): the first job post each fight costs 0 AP (the passive's `modifyCost`, pure; `onCostPaid`
  marks it used); Briefing included; never Sweeten (no `job` tag) or PAYDAY!.

## The Hjalmar exchanges (`DD.Dorkhai.HJ`; vague by lint)
Both sides live in `dorkhai.js` (D12: `hjalmar.js` frozen). Moments: A hello (his first turn start, 60%, once, skipped
when Biz is an active hero), B a job for Hjalmar (60%, replaces `post`; Briefing too), B' Hjalmar the escort client (always),
C Hjalmar paid (70%, replaces `paid`), D Hjalmar's job comes down (60%, replaces `expired`), E Dorkhai goes down (60%,
Hjalmar's line), F the staff rule (70%, replaces `void`). Barked with `Act.bark(unit, literal)` on each speaker in order,
cosmetic `DD.rng`, never while simulating, only with both active; each moment at most once a fight (`u.data.dor.moments`).
The lint (suite 21) over every HJ line and every bark of his naming Hjalmar: no digit; none of year, owe, debt, war,
remember when, back when we, when we were, used to, partner, apprentice, boss, job at; no proper noun but Dorkhai /
Hjalmar / Master; Hjalmar never says "Master", never she/her, never sorry.

## AutoPlay hooks and known gaps
- Prices (pure, read the state they are given): `sealWorth(u, n, giver, s) = 0.9 × k × hitsPerTurn(u) ×
  DD.Quests.roundsLeft(s)`; `feeWorth`; each kind's `chance(q, s)` (§13.2); `worth` = the seal only; the bounty's
  `closeCost('void') = 0.5 × chance × worth`; the escort's `endValue` (worth for a guard ending beside a threatened client,
  the threat cached per `s.mutations`).
- His choices: every post's `autoplayValue` = `chance × (worth + feeWorth)` of the record it would post (Briefing: the
  sum); Sweeten = the best open record's marginal seal; PAYDAY! = Σ `sealWorth` over ally heroes + his own; You're Fired!
  III `aiScore` +4 against a cancellable wind-up. A1 is live (`statusGain` 0 for `quest` statuses), so the posting value does
  not subtract the generic 1.5.
- Any holder pursues through A2 / A3 (QUESTS-GRANTS; suite 19 probes them with spies and asserts the WANTED pull and the
  guard's end tile).
- Known gaps (accepted): no planning of two posts against the turn order; reach = one move + range; a bounty's claimant
  for pricing is the ally with the best turn on it.

## Sprite and painters
Stock humanoid (`stocky`, `coat`, short grey hair and beard, frown, sword, book) + `dorOverlay`: the cork notice board on
his back (beyond his back edge, below the head: review) with three notices (one flutters; the top one lifts off in `cast`), the brass badge (a glint from `sin`), the ledger
tint with brass corners, a quill behind the ear, heavy grey brows with a scar. Marks (`paintMark`): `notice` (holder),
`wanted` (foe), `client` (brass ring at the feet) + `pennant` (head). FX painters: notice flight (a custom projectile),
PAID stamp, Old Habits' slash, "came down". Shapes only, no `g.text`, no `Math.random` (suite 23 spies both).

## Barks and custom keys
13 standard keys (idle 6: two name Hjalmar, one Betty, one Phat Gus, one Priscilla; none in `select`), 3 swap lines with
`{ally}`; custom keys `post`, `bounty`, `escort`, `escort_self`, `pest`, `briefing`, `paid`, `gold`, `overqualified`,
`expired`, `void`, `fee`, `habits`, `fired`, `parry`, `sweeten`, `confiscated`, `opportunity`, `subcontract`,
`paid_summon`, `priscilla_job`, `gus_job`, `betty_bounty`. Longest bubble 59. Three loading tips.

## Tests
27 suites (the addendum's 24 + AutoPlay split into prices and battles + the two review suites): definition; posting; the deadline; refunds; Dead
or Alive; A Day's Work; Pest Control; Escort Mission; Sweeten; Morning Briefing; Guild Seals; the Admin Fee (D9); the old
sword; PAYDAY!; items; HUD previews; the piece for his kinds; v2 edge cases; AutoPlay prices and choices (A2 / A3
probed); AutoPlay battles; combos with the cast; the Hjalmar exchanges; Priscilla; sprite and painters; zz sim (`sim=1`).

## DESIGN §6 brief (h21)
The pasted brief stands. Two small differences for the integrator: Seen It All Before's status is named **Unimpressed**
(🥱; the skill keeps its name), and the reserved-names line gains "Unimpressed".

## Deviations
1. **The parry's status is "Unimpressed"**, not "Seen It All Before": a status and a skill sharing a display name fail the
   registry-wide unique-names gate. Its stacking is `refresh` (max 2), not `stack`, so an Encore! re-use the same turn
   never gives I / II two halved hits.
2. **Old Habits' level keys** are `{ dmg, still }` with `still` the whole standing-still hit (10 / 12 / 15), not the bonus
   (+3 / +3 / +4): the generic content suite flags a base damage that isn't one of the level's numbers. Same numbers, same
   desc.
3. **A Day's Work counts overkill** (`dealt + blocked + overkill`): the addendum says "overkill counts (it is damage
   dealt)", and `d.dealt` alone stops at the foe's HP.
4. **The passive desc is 53 words** (the addendum's 49-word text, its "40 words" miscounts, plus h21:balance's level-5 seal clause at it3); the suite's cap is 53.
5. **Escort row text** uses the piece's short name (`Escort: Dorkhai` when he is the client, as addendum-quests §8.4), and
   bounty rows clip `WANTED: <foe>` to 30 characters.
6. **Each Hjalmar moment plays at most once a fight** (addendum-dorkhai §12.4's rule), the hello included; a later B / C / D
   falls back to his ordinary bark.
7. **Wanted / job / escort cleanses close through the kinds' `onStatusRemoved`** (dispatched by the piece), not a status
   `onRemove`: one path, no double close.
8. **The tracker's tooltip** (`tip`) returns an array of plain-text lines (condition, pay, the footer).
9. **The Admin Fee needs an ally-hero claimant** (`onDone` checks `isAllyHero(claimant)`): a `complete` with no claimant
   never pays the fee. A claimant that is down when its summon finishes the job gets no seal (the log says so).
10. **The chance tiers (§13.2) are calibrated down** after the first sanity read (Results): A Day's Work 0.75 / 0.35 / 0.1,
   bounty × 0.8 clamped 0.05-0.85, Escort 0.6 / 0.25 / 0.05, Pest Control 0.7 / 0.1. AutoPlay terms only (plan §3.4 step 1).

## Requests (addendum-dorkhai §18's cross-owner rows)
- **h21 integrator**: `ALL` / `REAL` += `'dorkhai'` (last); `HERO_PREFIX` + `dor`; the determinism third party grows
  `DD.Dorkhai.HJ`; the forget-rule twin logs his five job skills' `forgetWarning` (it speaks only for his last job skill);
  the cross-hero suite (addendum-quests §15.4); DESIGN §6 reserved names + "Unimpressed" (Deviation 1).
- **QUESTS (review:quests)**: nothing blocking. For information: his kinds' `tip` returns an array of lines; his row's
  closing labels come from `row()` (`✅ PAID (Silver)`, `Came down · no charge`, `VOID`, `Withdrawn`).
- **RENDER-SPRITES (optional, D14)**: a `stamp` sound; the fallback `hit` 0.5 plays.

## Public API
`DD.Dorkhai = { HERO, CAP, CAP_GRANDFATHER, FEE, COAT_FEE, DANGER, SEAL_LEVEL, SEAL_HI, TIER, CONTROL, HJ, HJ_CHANCE, DOR_SPRITE, PASSIVE, KINDS,
JOB_SKILLS, LAST_JOB_WARNING, FOOTER, capOf, feeOf, perOf, sealsOf, addSeals, adminFee, sealWorth, feeWorth, postValue, chance,
worth, jobsOf, jobRefusal, briefable, hitsPerTurn, bestTurn, passiveDesc, forgetWarning, peek, tierOf, moment, exchange,
painters: { dorOverlay, paintMark, drawNoticeFlight, drawStamp, drawSlash, drawCameDown } }`.

## Results
Grants state for every number below: **`READY: quests grants` was in `docs/notes/quests.md`** (A1-A3 live: suite 19's spy
probe saw `gainOf` and `endValue` called), so the sanity sims read against plan §3.3 T8 / T9 / T10.

| sanity sim (30 seeds, `stop=2`, normal) | posts a fight | paid share | seals a fight | seal dmg | `lift:dorkhai` |
|---|---|---|---|---|---|
| 90400 `dorkhai,betty,kiri,josiah` (chance tiers as the addendum) | 5.0 | 48% (work 52, bounty 46, escort 32, pest 29) | 2.5 | 12.4 | 2.02 fires, 4.4 HP |
| 90500 `dorkhai,betty,kiri,hjalmar` (chance tiers calibrated, below) | 4.7 | 42% (work 43, bounty 42, escort 55, pest 23) | 2.0 | 8.6 | 1.71 fires, 4.0 HP |

- T8 posts ≥ 2.5: met (4.7-5.0, just under the 5.0 "report" line). T10 `lift:dorkhai` ≥ 0.8 fires and 2.4-9 HP: met.
  Seals 2-4 normal and seal damage 8-25: met. Uptime (T9 is a boss-fight gate; these are all kinds): Kiri 37-48%, Betty
  20-21%, Josiah 21%, Hjalmar 14%.
- **T8 paid share is under** (42-48% vs 55-75%): most failures are `expired` (40-67%), i.e. the holder doesn't reach the
  quota in its one turn. The 90400 read showed the addendum's chance tiers promised far more than happened (A Day's Work
  priced at 0.85 when it paid 52%), so I calibrated them (AutoPlay term, the first lever, plan §3.4): A Day's Work 0.85 /
  0.5 / 0.15 → 0.75 / 0.35 / 0.1, bounty `clamp(0.8 × pool / (hp + block), 0.05, 0.85)` (was × 1, 0.9), Escort 0.75 / 0.35 →
  0.6 / 0.25, Pest Control 0.8 → 0.7. The 90500 read (a different, healer-less party) moved posts 5.0 → 4.7 but not the
  paid share: posts are cheap (1 AP, refunded on failure), so pricing alone barely filters them. **Lever for BAL** (his
  knob list, never a hero number of mine): A Day's Work need 10 → 8 at I (the first weak knob; A Day's Work is ~60% of his
  posts), then the escort's danger clause 2 → 3. Seeds used: 90400-90429, 90500-90529 (my block).
- `tools/test.sh "suite=hero_dorkhai&isolate=…the cast…"`: 25 suites, 1264 assertions, 0 failures (zz skipped).
- Full `bash tools/test.sh` (Nov 24, after the calibration): 1488 suites, 188016 ok, 6 failures in 2 sections, none from
  his files: `content: descriptions at every level` (Priscilla's `pri_gold_star` / `pri_labelled` status descs throw
  `fn.apply is not a function`: the 4 swallowed "Error in" lines) and `svammiel_lines: a run of start cameos never repeats
  a line` (her goblin line "Oi! Is that Priscilla? …" repeats in run 5). Both are HERO-PRISCILLA's file, still in flight.
  All 24 hero_dorkhai suites pass; 0 "Error in" and 0 advisories from his files.

## Review (h21)
Reviewer `h21:review-dorkhai` (Nov 24; owns this file, `js/data/heroes/dorkhai.js`, `tests/content/hero_dorkhai.js` for the
run). Start check: HEAD aaa9a6c (v3.3), no h19 work in flight. request.md read at the start and before finishing: no new
answers. Seeds: my block 91300 + 100·k only.

**Checked by running code** (suites with the cast loaded, a harness of AutoPlay battles through `DD.AutoPlay.runBattle`,
three forced-party sims, shots):
- 24 real-cast battles (Hjalmar / Kiri / Betty; Priscilla / Gus / Betty; Biz / Ellaria / Hjalmar; Slate / Corelos / Marwyn,
  no healer; six encounters incl. an elite, act 3 and the Rat King) with invariants hooked in: after every turn start of
  his, none of his jobs open; every holder an ally hero (never a summon, never him); every bounty on a non-boss non-minion
  foe; every client a hero; no orphan mark and no open record without its mark at any turn start; seals only on ally
  heroes, 1-4; every `lift:dorkhai` call self-only, one a round; no other heal from him; `state.rng` unchanged by every
  job post, Sweeten and PAYDAY!; nothing open after the fight; no warning; no hello with Biz present. All held (157
  posts, 73 paid, 55 fees, 15 Hjalmar lines). Kept as the suite "review — invariants over AutoPlay battles".
- The deadline, refunds, Dead or Alive's credit and staff rule, A Day's Work's counting, Pest Control's list, the escort's
  guard rule, seals (cap 3 / 4, never on a summon, lost on a down, confiscated), the Admin Fee (D9), previews, the
  exchanges, pronouns, the forbidden-word and act-4 greps: as the owner's suites say; read against the code and the
  addendum, no defect found.
- Mutations in place (restored byte for byte, `cmp`): `FEE = 4` → 8 failures in 3 suites; `taunt` dropped from `CONTROL`
  → 2 failures (Pest Control).

**Fixed**
1. **The notice board covered his face.** `dorOverlay` drew the cork board at head height (`by = shY - 8`); the overlay
   paints over the body, so in the gallery and on the board the board sat across his head. It now sits beyond his back
   edge below the head (`bx = -14, by = shY - 1.5`, 8.5 × 10; Biz's backpack precedent), the strap runs to the front
   shoulder; the quill is shorter (it poked out of his hair like a stick). Regression: the review suite measures the board
   against the real `g.head` (fails at 0.10 head radii with the old placement, passes at ~0.94).
2. **"== quests extras" double-counted refunds.** The sim adds a kind's `report()` fields and the owner's tallies by name;
   `report().refund` (uses the rule refunded) and the tally `dorkhai.refund` shared the name, so `refund` read twice (6.03
   a fight on 91300; the owner's "about 5 a fight" was this). The tally is now `dorkhai.ready` (refunds that put a skill
   back early). Seen in a real sim (91500: `ready 2.6 · refund 2.61`). Regression: no tally shares a report() field name
   (fails with the old name).
3. **Suite 23's painter spies could be vacuous in a full run**: the sprite module caches a normalised spec per object, so
   patching `DOR_SPRITE.overlay` after another suite drew him never ran the spy. The direct draws now use a spec copy, and
   the suite asserts the overlay really ran (≥ 70 calls).
4. **New coverage**: a real attack of opportunity with two seals lands 5 + 2 once (the old test used a synthetic `o`), and
   the AI's "provokes" estimate says 7.

**Sims** (30 seeds, `stop=2`, normal, grants live; `.tmp/h21/review-dorkhai/sim_9{13,14,15}00.txt`)
| page | wins (to act 2) | posts / fight | paid: bounty · work · escort · pest | seals · seal dmg | `lift:dorkhai` | his dmg / party median |
|---|---|---|---|---|---|---|
| 91300 `dorkhai,hjalmar,corelos,slate` (no healer) | 1/30 (3%, CI 1-17%) | 5.0 | 48 · 32 · 25 · 30% | 1.92 · 5.6 | 1.54 fires, 3.7 HP | 19.0 / 38.4 (49%) |
| 91400 `dorkhai,josiah,kiri,marwyn` | 16/30 (53%, CI 36-70%) | 4.9 | 43 · 54 · 36 · 47% | 2.48 · 11.4 | 2.10 fires, 3.9 HP | 26.0 / 32.0 (81%) |
| 91500 `dorkhai,priscilla,gus,betty` | 10/30 (33%, CI 19-51%) | 5.1 | 41 · 48 · 25 · 32% | 2.28 · 10.6 | 1.87 fires, 4.0 HP | 24.2 / 31.9 (76%) |
0 errors, 0 `DD.warn`, 0 stalls on all three. T10 (≥ 0.8 fires, 2.4-9 HP) and "his melee is real" (≥ 40%) hold; heals to
others 0. **Paid share stays under T8** (about 37-49% vs 55-75%; escorts 25-36% vs ≥ 45%): mostly `expired`. BAL's knobs
(A Day's Work need 10 → 8 at I, the escort's danger clause 2 → 3); I moved no number.

**Shots** (`.tmp/h21/review-dorkhai/shots/`, every URL `debug=1`): `gallery.png` (before: the board over his face),
`gallery3.png` (after), `combat_{0,90,200,375}.png` + crops (party Priscilla / Dorkhai / Kiri / Betty through the quests
harness `script=posts`). At every yaw he reads as the grey-haired, grey-bearded human in the red guild coat with the
sword and the board on his back, unlike every goblin on the map. **Marks**: the notice over Priscilla shows above her
hat; the notice over Kiri and the WANTED poster over the grunt are hidden under the HP bar and the status chip at all
four yaws (the piece places the marks: passed to review:quests, below).

**Requests done** (owners' requests that fall in these files): VOICE asked review:dorkhai to re-check `flags: {}` (no
hop, not immovable, no `consumableSlots`) and the exact name `Master Dorkhai`: both hold. QUESTS' notes for the hero
owners (hook signatures, `DD.Quests.unit`, cosmetic only when not simulating): followed by his kinds.

**Passed on**
- review:quests / QUESTS (`js/engine/quests.js` `drawMarks`): marks over the head sit under the unit's HP bar and status
  chip, so a holder's notice and a WANTED poster are mostly invisible in play (Priscilla's tall hat is the exception).
- h21:balance: T8's paid share (above); AutoPlay sometimes posts nothing in a whole fight when every ally is unhurt and
  his chance tiers read low (a1_mimic_hoard with Biz / Ellaria / Hjalmar: Old School every action). PAYDAY! is used
  0.01-0.03 a fight (Hype reaches 100 late, when `roundsLeft` is small), like the other signatures in those pages.
- The owner's requests to the integrator, HERO-PRISCILLA and RENDER-SPRITES stand (above).

## Balance pass (h21:balance, Nov 25)
Numbers moved by the balance owner (plan §3.5 weak list, all six, two a reading; the record is `docs/notes/balance.md`
"h21 pass"): A Day's Work I need 10 → 8; the Admin Fee 3 → 4 (coat 6); Dead or Alive I range 5 → 6; Escort's danger
clause within 2 → 3 (`DANGER`); a seal adds 2 a hit from his level 5 (`SEAL_LEVEL`, `SEAL_HI`, `perOf`; the passive's
`liveDesc`, the tooltip, `telegraphFlat`, attacks of opportunity, the `dorkhai.sealDmg` tally and `sealWorth` follow);
HP 30 → 32. Suites updated with them (a new one: "Guild Seals from his level 5"). He is still a T5n miss (forced R 0.51,
pool 0.61×): the lead's call; the probe that moved him most was beyond the list (Old School 6 and move 4).

## QA fixes (content fixer, Nov 28)
- DOR-1 `move:undone` restores `movedTurn` (walk and swap); DOR-2 texts now say "skill hit" ("skill-hit damage per seal", status desc: not traps, poison or summons), no number changed; DOR-4 pay logs use taskText;
  DOR-5 the paid tier is stored in `q.data.tier`; DOR-6/V5 the stamp-theft gag is gone from the Hjalmar lines; DOR-7/V2 "before Master Dorkhai's next turn"; DOR-8 a fee that heals 0 does not use up the round (so a second payout in a round after he is hurt can now heal);
  DOR-9 bigger, higher wax stamp and the quill moved behind the ear; Q3 job tips say what a seal does; V1 Svammiel's and the goats' lines say "Master Dorkhai".
- DOR-3 (Old Habits vs two Old School swings) left as a balance finding.

## Lead tuning (Nov 28, the user: "buff him a bit")
Old School 5 -> 6 and move 3 -> 4 (beyond the addendum knob list; the audit read his forced R_H 0.61). Guild name: Solhaven (the user, Nov 28; the blurb says "from Solhaven"). Not yet re-measured by the full gate.

## v3.7 lift (THE HEALERS, Dec 13; v37:lifts-b, lift plan `.tmp/bal-v37/lifts/plan.md` §3)
Why: the strongest no-healer hero now (60.9% on P+Q) and the least healer-dependent (0.38): a little, item only.
### What changed
- **The Moth-Eaten Guild Coat adds 3 to the Admin Fee** (was 2): `COAT_FEE` 2 -> 3 (`js/data/heroes/dorkhai.js` 32).
  The coat's desc (1488) reads it: "+5 max HP. The Admin Fee heals Master Dorkhai 3 more HP (7 in all)."; `feeOf` (164)
  and the live passive text say 7 with the coat. The Admin Fee itself stays 4.
### Expected (plan)
About 0.1 a fight overall (the coat is one item of three).
### Tests
`tests/content/hero_dorkhai.js`: the coat desc (298), the Admin Fee suite (855: `feeOf` 7, the live passive "heals him 7
HP", a 7 heal with the coat; its title says 7), the items suite title (1014: the fee 7).
