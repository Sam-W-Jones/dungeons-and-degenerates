# v3.7 THE LIFT: plan (v37:lifts-plan, Dec 9; read-only on the repo)

Inputs: plan `.tmp/bal-fairness/plan.md` (§5.7 the healers), contract `docs/notes/v37-contract.md` (G1-G3, G19),
digest `docs/notes/v37-digest.md`, memory healing-design. Scratch: this folder (`P_*.txt`, `Q_*.txt` pages,
`runsP.txt` / `runsQ.txt` per-run lines, `poolP.txt` / `poolQ.txt` / `poolA.txt` / `poolB.txt` fair pools,
`table.txt`, the awk scripts `nohealer.awk`, `dep.awk`, `herostat.awk`). Seeds used: 418000-418199.

---------------------------------------------------------------------------------------------------------------------

## 1. Measure: where parties without a healer lose now

### 1.1 Pages

The integration pages run at 65% (A, today's rows) and 82% (B, the requested damage rows). At those rates the healer gap is
squeezed out (0.92x / 1.02x) and says little about the tuned game (~40%). So this role ran its two pages at B's rows
plus one uniform enemy-HP knob that puts the campaign near the target (a stand-in for the tuner's HP rows):
`seeds=100 diff=normal fair=1 tgmiss=0.33 raw=1 verbose=1 healers=ellaria,josiah,valdris bal=<B rows>,difficulty.normal.hp:X`
in chunks of 25-38 seeds (3-4.5 minutes each), one Chrome at a time. 0 errors, 0 stalls.

| page | rows | all | healer (E or J) | no healer | ratio | Ellaria | Josiah | no-healer act-1 loss | act clears 1/2/3/4 |
|---|---|---|---|---|---|---|---|---|---|
| A (integrate) | today's | 65.0% | 69.2% (18/26) | 63.5% (47/74) | 0.92x | 61.5% (8/13) | 81.3% (13/16) | 1.4% | 98 / 81 / 92 / 89 |
| B (integrate) | requested dmg | 82.0% | 80.8% | 82.4% | 1.02x | 84.6% | 81.3% | 5.4% | 95 / 87 / 99 / 100 |
| **P** (418000-099) | B + HP x1.35 | **54.0%** (44.3-63.4) | 53.8% (14/26) | 54.1% (40/74) | 1.00x | 63.6% (7/11) | 50.0% (8/16) | 9.5% | 92 / 71 / 88 / 95 |
| **Q** (418100-199) | B + HP x1.55 | **43.0%** (33.7-52.8) | 51.4% (19/37, 35.9-66.6) | 38.1% (24/63, 27.1-50.4) | **0.74x** | 45.0% (9/20) | 52.6% (10/19) | **19.0%** (healer 5.4%) | 86 / 63 / 87 / 92 |
| P+Q pooled | | 48.5% | 52.4% (33/63) | 46.7% (64/137) | 0.89x | | | 13.9% | |
| v3.6 baseline (runs36, n 3,000) | | 23.4% | 45.9% | 13.6% | 0.30x | | | 34.5% | |

Reading: the fairness changes closed most of the v3.6 gap (0.30x -> 0.74-1.0x). It reopens as the game gets harder: from
P to Q the healer parties fell 2.4 points and the no-healer parties 16 (n small, but it is the direction balance.md
already recorded in v3.2: "boss damage costs parties with a healer more than parties without one, boss HP the other way
round": longer fights reward the healer). At the tuned difficulty the gate (no-healer >= 0.75x) sits on the line (Q:
0.74x), G3 sits on its line (19.0% vs 20%), and Ellaria's parties (45.0%, n 20) sit under her floor (52.3%). Q's
uniform HP knob over-weights act 2 (63% cleared, target 82%); the tuner will put more of it on acts 1, 3 and 4.

### 1.2 Where the no-healer runs end (P+Q, 137 no-healer runs, 73 losses)

- 92% of the losses are boss fights: Dr. Iris 29, Grimble 12, Lich-tenstein 8, the DM 7, the Rat King 6, the Gardener 4,
  regular / elite fights 7. Runs lost by act: 13.9 / 29.9 / 5.8 / 3.6% of the runs.
- Boss fights lost, no healer vs healer: **Dr. Iris 63% vs 45%**, **Grimble 18% vs 8%**, **Rat King 9% vs 0%**, Lich 12 vs
  11%, DM 9 vs 17%; act 4 is near 0 for both. The gap lives in the act-1 bosses and Dr. Iris.
- Dr. Iris is the top killer of 21 of the 23 non-healers (Betty: tied with Grimble; Valdris: the DM and Grimble). Her damage (page A, share of party
  max per fight): wind-ups 38%, Clinical Gaze 37% (cause 'status': it ignores armor, Block soaks it, every hero she sees,
  every turn, +2 a round from round 10), adds 13.5%, at once 8%. That is a long chip-damage fight: a healer's fight.
- What the healer brings (P+Q, per fight he or she starts): Josiah heals others **16.1 HP** (9,010 / 558), Ellaria **10.0**
  (+3.8 on summons); Valdris 3.5. Roughly 16 HP a fight of party sustain is worth the ~13 points between healer and
  no-healer parties at Q.
- Act 1: at Q the no-healer act-1 loss is 19.0% against 5.4% with a healer, at hero levels 1-2. Lifts must work from
  level 1 (stats, passives, starting skills), not from pool skills or rare items.

### 1.3 Per hero (the 23 non-healers)

v36nh = win rate in no-healer parties in v3.6 (runs36.txt, n 331-402 each; median 12.6%), v36dep = that rate over the
hero's own rate in healer parties (low = leans on the healer). v37share = mean run-win share over the median on pages A,
B, P, Q (n 50-84 runs each pooled). v37nhPQ = win rate in no-healer parties on P+Q (median 46.4%; n in brackets).
taken / downs / selfheal / block per fight started (A+B+P+Q, 750-1,445 fights each). ownheal = the hero's labelled
conditional heal (`heal.lift:<id>`), all fights / boss and door fights.

```
hero       v36nh(xmed)   v36dep  v37share  v37nhPQ(n)  taken/f  downs/f  selfheal/f  block/f  ownheal/f  ownheal/boss
basanos    12.7%(1.01)   0.34    0.89      33.3%(18)   19.1     0.204    7.26        6.79     6.85       8.68
benedick   11.2%(0.89)   0.34    0.85      42.3%(26)   11.1     0.173    1.09        6.49     0.91       0.62
betty      11.6%(0.92)   0.23    1.38      68.0%(25)   17.7     0.127    6.37        6.03     2.03       1.83
biz        20.2%(1.60)   0.34    1.14      48.1%(27)   11.9     0.207    2.31        12.42    1.73       2.47
buga       14.3%(1.13)   0.32    1.14      52.2%(23)   13.1     0.181    4.35        4.90     4.02       3.68
corelos    11.4%(0.90)   0.29    1.15      45.0%(20)   11.5     0.194    2.06        3.67     1.68       1.04
daveprime  11.3%(0.90)   0.30    0.80      33.3%(18)   14.3     0.170    1.45        8.59     1.17       1.40
deckard    15.0%(1.19)   0.35    1.04      54.5%(22)   12.1     0.184    1.70        3.77     1.35       1.26
dorkhai    12.6%(1.00)   0.38    1.07      60.9%(23)   16.5     0.133    7.06        3.34     6.72       8.93
gus        14.2%(1.13)   0.30    1.03      57.9%(19)   14.8     0.164    3.89        4.09     3.78       5.91
hjalmar     8.8%(0.70)   0.22    0.73      36.0%(25)   11.6     0.225    3.51        3.71     3.33       2.95
kiri       15.6%(1.24)   0.28    1.10      50.0%(26)   10.4     0.119    1.39        2.95     0.99       1.25
marbles    11.7%(0.93)   0.30    1.02      46.4%(28)   21.2     0.241    6.88        5.12     5.35       6.48
marwyn      8.7%(0.69)   0.19    0.98      37.5%(24)   20.1     0.141    7.78        16.05    5.98       9.33
pebbles    15.3%(1.21)   0.36    1.01      50.0%(26)   16.7     0.168    7.62        4.74     7.36       10.84
priscilla  14.1%(1.12)   0.27    0.96      52.6%(19)   10.5     0.139    2.91        3.22     2.88       3.32
rael       12.3%(0.98)   0.26    0.95      31.8%(22)   11.1     0.164    3.00        4.66     2.90       3.30
rasma       9.0%(0.71)   0.26    1.04      43.8%(32)   19.6     0.198    5.93        3.23     5.63       7.67
slate      10.6%(0.84)   0.24    0.76      41.7%(24)   17.6     0.189    4.00        5.76     3.46       5.18
sparrow    10.5%(0.83)   0.30    0.85      41.4%(29)   12.3     0.302    9.05*       4.01     -          -
syllamin   20.3%(1.61)   0.29    1.08      43.5%(23)    9.6     0.196    0.53        4.31     0.22       0.32
valdris    15.2%(1.21)   0.32    1.00      47.8%(23)   14.8     0.209    3.07        9.87     2.41       3.07
zarathor   25.9%(2.06)   0.37    1.01      53.8%(26)   10.9     0.144    0.59        4.06     0.23       0.29
* Sparrow's self-heal is Juice Box's drain (her 'lift:sparrow' label is the ally share).
```

Tiers (the three win signals averaged; v3.6 has the big n, v3.7 the current game; the per-hero v3.7 n is small, so no
single page decides):
- **Big** (bottom of both versions or of the hard pages): Hjalmar (0.70 / 0.73 / 0.78), Slate (0.84 / 0.76 / 0.90, after
  A2), Dave Prime (0.90 / 0.80; 0.55x and 0.48x on P / Q; downs 0.31 a fight on P+Q), Marwyn (v3.6 worst, 0.69; the most
  healer-dependent, 0.19; 37.5% no-healer), Sparrow (0.83 / 0.85; 0.30 downs a fight, the most), Basanos (0.89 v3.7, 33.3%
  no-healer), Rai'el (31.8% no-healer, the lowest; 0.60x on Q), Benedick (0.89 / 0.85; his heal fires 0.29 times a fight
  and 0.62 HP in boss fights: it barely exists).
- **Medium**: Marbles (most damage taken, 21.2 a fight; downs 0.24), Corelos (24 HP; his heal 1.04 a boss fight), Valdris
  (Valdris-without-a-healer 30.8% on Q).
- **Small**: Syllamin (20 HP, the least sustain in the game: 0.53 a fight), Priscilla, Kiri, Buga, Deckard (0.80x on A /
  B), Phat Gus.
- **Little**: Biz, Master Dorkhai (60.9% no-healer, the least healer-dependent: 0.38), Zarathor (v3.6's 2.06x is gone,
  1.01x now; still 53.8% no-healer, the least dependent with Dorkhai).
- **None**: Betty (the strongest hero now: 1.38x, 68.0% no-healer). Rasma and Pebbles (A2 already lifted them; 1.04x /
  1.01x, no-healer 43.8% / 50.0%: the numbers do not ask for more; each has a written reserve lift, §3).

---------------------------------------------------------------------------------------------------------------------

## 2. Size

Arithmetic (contract §5.7): normal ~0.31 x healer + 0.69 x no-healer. With Ellaria pinned at 52.3% and Josiah at 41.4%
(healer group ~48%), 0.75x means no-healer ~36% and normal ~40%: the three gates only meet at the edge. A better ratio at
the floor lifts normal (0.85x: no-healer ~41%, normal ~43%), which the user accepts ("never push everyone down").

Lift size: every lift also helps healer parties (they hold three non-healers), but sustain overlaps with the healer's own
heals there (overheal), so sustain lifts pay more without a healer. Target: **~+8 points for no-healer parties and ~+4
for healer parties at Q's rows** (ratio 0.74x -> ~0.82x before the tuner re-hardens), i.e. ~10 EHP a fight for a
no-healer party (Josiah's 16 a fight is worth ~13 points). Per hero that is ~2.5 effective HP a fight on average:
big lifts ~4-6, medium ~2.5-3, small ~1-1.5, little ~0.1-1.5, none 0. Sum of the table below: ~55 EHP a fight over 23
heroes (2.4 each): ~9.5 for a no-healer party, ~7 nominal (~5 after overheal) for a healer party.

Delivery (healing-design): stats (max HP, armor: every fight, boss fights too, from level 1, no AutoPlay work), the hero's
ONE conditional heal bigger or firing more often (no new heal anywhere), and defensive riders on the passive / form
through the engine's `takenFlat` (actions.js:665; DD.AI.estimate reads it at ai.js:239, so previews stay honest, as
Deckard's Dread form, deckard.js:110). No pool-skill lift (they arrive late and at random), no new heal button, no
HP-threshold trigger, no combat-start shield, no revive, no heal of others. Dr. Iris's gaze ignores armor (cause
'status'): max HP, Block and heals are the levers there; armor and `takenFlat` riders work against everything else.

Ellaria and Josiah: untouched (files, numbers, items, texts). Valdris: a non-healer; his lift is self-only (no more heal
of others).

---------------------------------------------------------------------------------------------------------------------

## 3. The lifts (23 heroes; all upward; desc == execute at every level)

Line numbers are the working tree on Dec 9 (after integrate). Each builder also updates: the hero's test file (the pins of
the old numbers; a new suite per lift that proves the new rule and its desc, at levels I-III where levels exist), the
hero's notes (a "v3.7 lift" section), the hero's DESIGN §6 entry, and that hero's clause in the DESIGN §6 **Sustain**
paragraph (docs/DESIGN.md ~:511-533: one shared paragraph, re-read just before the Edit and touch only your hero's
clause). Pronouns: Sparrow and Priscilla she / her, every other hero here he / him.

### BIG

**Hjalmar** (hjalmar.js) - (1) **Max HP 22 -> 26, growth 3 -> 4 per level** (:934-935): level 1 26, level 5 42 (was 34).
(2) **Monkey Business heals 7 (was 5)**: `LAUGH_HEAL` 5 -> 7 (:22); the passive desc (:941-944), the tip (:984) and Canned
Laughter's "(11 in all)" (:921) read the constant.
Why: the weakest hero in both versions (0.70x v3.6 no-healer, 0.73x v3.7, 36.0% no-healer on P+Q), the most healer-dependent
ranged hero (0.22); 22 HP with 0.225-0.29 downs a fight; Dr. Iris ended 9 of his 16 no-healer losses (her gaze ignores
armor: HP and heals are what work). Expected: ~+3 EHP a fight from HP (more by level 5), ~+1.1 HP a fight from the laugh
(3.3 -> ~4.4 realized): ~+4 a fight; he should rise to ~0.85-0.9x.

**Slate** (slate.js; on top of A2) - (1) **Short Fuse hardens him: at 3+ Rage he also takes 1 less damage from every skill
hit**. The Rage status (:626-633) gets `takenFlat: function (st, unit, d) { return st && st.stacks >= FLARE && d &&
d.cause === 'skill' ? -1 : 0; }` (the engine rule Deckard's form uses); the status desc (:631) and the passive desc
(:1434-1437) add "and he takes 1 less damage from every skill hit". (2) **It Is Not a Hug heals 5 / 6 / 6 (was 4 / 5 / 5)**:
`HUG` (:41; Hold Still's levels :827 and hugOf :194 read it).
Why: 0.76x on v3.7 pages (0.71x on B and Q) after A2's lock and free aim; 0.84x v3.6; healer dependence 0.24; 17.6 damage
taken a fight. Expected: about half his skill hits land at 3+ Rage: ~-2 a normal fight, ~-5 a boss fight; hug +1 x 1.3
holds a fight: ~+3.5 a fight overall, ~+6 in boss fights.

**Dave Prime** (daveprime.js) - (1) **Bring It In on every Dave: each Dave that strikes on his turn hugs him for 3 HP (4
with the Big Carton of Milk), so a turn when both strike still heals 6 (8)** (was 4 / 6, only on a turn both strike).
`HUG` / `HUG_MILK` (:32) become per-Dave 3 / 4; `struck()` (:269-279) calls the hug for every strike; `bringItIn()`
(:305-320) keeps one hug per Dave per turn (a per-kind record instead of `healTurn`); `passiveDesc` (:389-393); the Milk's
desc (:1191: "Bring It In heals 4 HP per Dave instead of 3"); the 'lift:daveprime' label and its WORN entry stay. Still
his one heal, self only. AutoPlay: the double's hold term (`HOLD_PAIR`, :37) stays; add the single hug's worth to a call
only if the builder's review sees the sim value it wrongly. (2) **Armor 0 -> 1** (:1205): the smiley-face shield. The
Hi-Vis Tabard's +1 stacks (2).
Why: bottom of the hard pages (0.55x P, 0.48x Q; 33.3% no-healer, n 18), 0.80x over the four pages, 0.90x v3.6; downs 0.31
a fight on P+Q, the second highest; his heal fires 0.42 times a fight (1.17 HP). Expected: the hug ~1.2 -> ~3.5 HP a fight;
armor ~+4 a regular fight, ~+10 a boss fight (rays, Fudged Rolls and the Rat King's gavel are skill hits): ~+6 a fight.

**Marwyn** (marwyn.js) - (1) **LOOK AT MARWYN! gives 6 / 8 / 10 Block (was 4 / 6 / 8)** (mrw_war_cry levels :356; the desc
reads `L.block`). (2) **The MAGNIFICENT SURGE heals 10 (was 8), +2 per foe he Taunted, max +6**: `SURGE_HEAL` 8 -> 10 (:19;
`ovationHeal` :120, `ovationText` :122 and the tip :823 read it).
Why: the most healer-dependent hero (0.19: 45.7% with a healer, 8.7% without in v3.6), 0.69x v3.6 no-healer, 37.5% no-healer
on P+Q; a taunting tank who takes 20.1 a fight that nobody heals without a healer. Expected: +2 Block x ~1.8 cries a fight
~+3.5; surge +2 x ~0.8 a fight ~+1.6: ~+5 a fight, spent holding taunts off the squishies.

**Sparrow** (sparrow.js) - (1) **Max HP 22 -> 25, growth 3 -> 4** (:591-592): level 5 41 (was 34). (2) **Blood Price
reaches 2 tiles**: `DONOR_RANGE` 1 -> 2 (:17); the passive desc (:607) "an adjacent Bleeding foe" -> "a Bleeding foe within
2 tiles"; the file header (:3) too. The Organ Donor Card stays 3 (still +1 over the base).
Why: the most downs in the game (0.30 a fight), 22 HP and every pool skill costs her 2-4 HP; 0.83x v3.6, 0.85x v3.7, 41.4%
no-healer. Without a healer the blood price is paid from her own 22 HP. Expected: HP ~+2.5 a fight (more by level 5); the
donor in reach for her range-3-5 skills more often: ~+1.5 a fight: ~+4.

**Basanos** (basanos.js) - (1) **Werewolf hide: in werewolf form he takes 1 less damage from every skill hit**. The WOLF
status (:374-378) gets `takenFlat: function (st, unit, d) { return d && d.cause === 'skill' ? -1 : 0; }`; its desc (:377),
Transform's desc and Hair Trigger's text name it. Hair Trigger's free change at half HP (unchanged) makes it his
comeback. (2) **Max HP 28 -> 30** (:760).
Why: 0.89x v3.7, 33.3% no-healer (n 18); 19.1 damage taken a fight with 0.20 downs; his Transform heal is already strong
(6.9 a fight), so the lift is damage taken, not more heal. (Transform's mend is pinned in tests/docs_tests.js :372-376 and
v2-digest §2: left alone on purpose.) Expected: about half his turns in wolf form: ~-2 a fight; HP ~+1.5: ~+3.5.

**Rai'el** (rael.js) - (1) **Marshmallow Break also fires when his Flaming Orb's Scorch hits a foe** ("he toasts one on
the orb"): still once a round, 3 HP (5 with Marshmallow on a Stick), self only. In `rae_scorch`'s execute (:952-967) call
`marshmallow(r)` after the hits when `hits > 0` (the once-a-round gate in `marshmallow()` :383-398 stays); passiveDesc
(:332-335) "... Marshmallow Break: that, or a Scorch of his orb that hits a foe, heals Rai'el 3 HP, once a round."
(2) **Max HP 24 -> 26** (:1019).
Why: 31.8% no-healer on P+Q (the lowest, n 22), 0.60x on Q; his heal needs a Kindled foe to die Burning, which a boss
almost never does; the orb Scorches ~0.9-1.5 times a fight, in boss fights too. Expected: ~+2.5 HP a fight from the
marshmallow, ~+1.5 from HP: ~+4.

**Benedick** (benedick.js) - (1) **His slime heals him whenever a foe enters it**: every foe that enters his Snail Slime -
walking, pushed or pulled, bosses too - heals him 5 (8 with the Snail Mucin Serum), once per foe per round; grounded
non-boss walkers (spiders aside) still stop there as today. The surface's `onEnter` (:952, today `cause === 'move' &&
sticks(unit)` only) heals any hostile, grounded foe (a per-foe-per-round record) and stops only when `cause === 'move' &&
sticks(unit)`; split the heal out of `stuck()` (:254-276). Passive desc (:1279-1281) and the Serum (:1424) follow.
(2) **Max HP 28 -> 30** (:1366).
Why: his heal fires 0.29 times a fight (0.91 HP; 0.62 in boss fights: bosses never stop in it, and enemy paths detour
around it, T8); 0.89x v3.6 / 0.85x v3.7. Expected: the heal ~1 -> ~2.5 HP a fight (Slime Line, Wing It, his allies'
shoves and the bosses that walk his trail now count); HP ~+1.5: ~+3.

### MEDIUM

**Professor Marbles** (marbles.js) - **Max HP 28 -> 31** (:591).
Why: the most damage taken of any hero (21.2 a fight) with 0.24-0.28 downs; 0.93x v3.6, 1.02x v3.7, 46.4% no-healer (the
median). His heal (the Whack's slam) needs a push into something, which immovable bosses refuse. Expected: ~+2.5 a fight.

**Corelos** (corelos.js) - (1) **Suing a boss is a class action**: a rune burst that hits a boss, or 2 or more foes, heals
him 3 / 4 / 4 (once per round, as today). The check at :175 (`hits.length >= CLASS_SIZE`) gains `|| hits.some(function (h) { return A().isBoss(h.unit); })` (`hits` holds `{ unit, dealt }`; a Rune Bolt
next to a rune bursts it onto the boss, so it fires against bosses that never step on a rune);
AutoPlay's rune term (:390, `near >= CLASS_SIZE`) the same; Glyph's desc (:415). (2) **Max HP 24 -> 26** (:744).
Why: his heal falls to 1.04 a boss fight (bosses come alone); Debt costs him HP and bosses rarely die to pay it; 0.90x v3.6,
45.0% no-healer. Expected: ~+1.5 in boss fights from the heal, ~+1.5 from HP: ~+2.5.

**Valdris** (valdris.js) - **Max HP 28 -> 31** (:651). Self only: his Forge Armor dents stay as they are (no more healing of
others: he stays a non-healer).
Why: "Valdris, no healer" 30.8% on Q (4/13), 58.8% on A; move 3 frontliner, 0.21 downs a fight; 1.00x. Expected: ~+2.5.

### SMALL

**Syllamin** (syllamin.js) - **Max HP 20 -> 22** (:644). The lowest HP and the least sustain in the game (0.53 a fight);
43.5% no-healer though 1.08x overall. Expected: ~+1.5.

**Priscilla** (priscilla.js) - **The Gold Star biscuit heals 6 + her level (was 4 + her level)**: `HEAL_BASE` 4 -> 6 (:29;
`healOf` :143 and her passive desc read it; the Robe still adds 3). Once a fight, her sidequest done. Why: 0.96x v3.7
(0.48x on Q, n 10), 1.12x v3.6, 52.6% no-healer. Expected: ~+1.5 a fight where the errand is done.

**Kiri** (kiri.js) - **Max HP 24 -> 26** (:570). Why: 1.10x, but 50.0% no-healer and a ghosting heal that fires 0.21 times
a fight (no lever there). Expected: ~+1.5.

**Mayor Buga** (buga.js) - **The applause heals him 3 per credit (was 2)**: `APPLAUSE_HEAL` 2 -> 3 (:20; the passive desc
:853 reads it). Why: 1.14x; healer dependence 0.32; his heal (4.0 a fight) is his whole sustain. Expected: ~+1.5.

**Deckard** (deckard.js) - **His Dread form takes 2 less damage from every skill hit (was 1)**: `TAKEN` -1 -> -2 (:32);
the Dread status desc (:105) hard-codes "1 less damage": make it read the constant; DESIGN's entry says "1 less" too.
Why: 0.80x / 0.81x on A / B, 1.04x over four pages, 54.5% no-healer; 12.1 taken a fight. Expected: ~+1.5 a fight (the form
holds ~40% of his turns).

**Phat Gus** (gus.js) - **Stress eating heals 4 (was 3)**: `STRESS_HEAL` 3 -> 4 (:24; `stressOf` :93, the passive desc and
the Winter Coat's "(6 in all)" :1160 read it). Why: 1.03x, 57.9% no-healer; small. Expected: ~+1.

### LITTLE

**Biz** (biz.js) - **Max HP 22 -> 24** (:1601). The joint-lowest HP; 1.14x now (1.60x v3.6). Expected: ~+1.5.

**Master Dorkhai** (dorkhai.js) - **The Moth-Eaten Guild Coat adds 3 to the Admin Fee (was 2)**: `COAT_FEE` 2 -> 3 (:32;
the coat's desc :1488 "(7 in all)"). Item only: he is the strongest no-healer hero now (60.9%) and the least
healer-dependent (0.38). Expected: ~0.1 a fight overall.

**Zarathor** (zarathor.js) - **The Loyalty Card heals 4 (was 3)**: `CARD_HEAL` 3 -> 4 (:29; `cardClause` :43 reads it). Item
only: the task's "little" (v3.7 has him at 1.01x and 53.8% no-healer). Expected: ~0.1.

### NONE (written reserves, used only if the post-lift check asks)

**Betty** - no lift: the strongest hero in v3.7 (1.38x; 68.0% no-healer; P 1.43x, Q 1.71x).
**Rasma** - no lift beyond A2 (1.04x; G18 0.91-1.15x). Reserve: Enchanté's afterglow 5 -> 6 (`AFTERGLOW`, rasma.js:24) if
the post-lift check puts him under 0.9x.
**Pebbles** - no lift beyond A2 (1.01x; 50.0% no-healer). Reserve: Hot Dog heals 4 (`COZY_HEAL` 3 -> 4, pebbles.js:27; the
Dog Bed stays 5) if he falls under 0.9x.

### Expected all together

~+8 points for no-healer parties and ~+4 for healer parties at Q's rows (0.74x -> ~0.82x); act-1 no-healer loss down
(19% at Q: every lift is live from level 1). Ellaria's and Josiah's parties rise a little with their partners (the floor
gains). The bottom eight move ~0.1x up the spread (G19). Melee and ranged lifts are about even (melee: Slate, Dave Prime,
Marwyn, Sparrow, Basanos, Benedick, Marbles, Valdris, Gus, Dorkhai; ranged: Hjalmar, Rai'el, Corelos, Syllamin, Priscilla,
Kiri, Buga, Deckard, Biz, Zarathor); P / Q's melee-ranged gap is 2.0 / 1.4 points.

---------------------------------------------------------------------------------------------------------------------

## 4. Split (two builders at once; about equal work)

Work units: a stat or constant change 0.5; a new takenFlat rider or a trigger change 1-1.5; Dave Prime's per-Dave hug 2.
Each hero also carries its tests, notes and DESIGN entry.

| | heroes | units |
|---|---|---|
| **groupA** (v37:lifts-a) | daveprime (2.5), benedick (2), hjalmar (1.5), marwyn (1.5), marbles (0.5), kiri (0.5), buga (0.5), gus (0.5), zarathor (0.5), betty (0), pebbles (0) | ~10.5, 11 heroes |
| **groupB** (v37:lifts-b) | slate (2), rael (2), corelos (2), sparrow (1.5), basanos (1.5), deckard (1), priscilla (0.5), valdris (0.5), syllamin (0.5), biz (0.5), dorkhai (0.5), rasma (0) | ~12.5, 12 heroes |

No lift needs js/engine/autoplay.js, tests/sim/sim.js or another hero's file; AutoPlay terms that move (Corelos :390, Dave
Prime's call values) sit in the hero's own file. The only shared texts are DESIGN §6 (each hero's entry and his or her
clause in the Sustain paragraph, ~:511-533).

---------------------------------------------------------------------------------------------------------------------

## 5. Requests, checks, notes

- **Lead (grants):** docs/notes/v2-digest.md §2 holds generated kit lines for the 16 v2 heroes (HP lines, passives, skill
  texts; integrate regenerated Slate's and Pebbles' the same way with `kits=1`). Changes here touch the lines of Hjalmar,
  Marwyn, Sparrow, Slate, Basanos, Corelos, Marbles, Valdris, Syllamin, Kiri, Buga, Zarathor. Either grant each builder its
  heroes' §2 lines, or the lift integrator regenerates them once (`tools/test.sh "suite=docs: v2-digest&kits=1&verbose=1"`).
  The docs test pins only costs, Juice Box's reach, Transform's mend and Forge Armor's name (docs_tests.js :351-377), none of
  which this plan changes.
- **Lead (seeds):** the builders have no seed block. This role used 418000-418199; it hands 418200-418599 to lifts-a and
  418600-418999 to lifts-b if the lead agrees.
- **Check after both land (lift integrator or reviewer):** re-run this role's two pages with the SAME seeds and query
  (P: 418000-099 at HP x1.35, Q: 418100-199 at HP x1.55, B's rows; chunks of 25-38) for a paired before / after. Pass if
  no-healer / healer >= 0.8x on Q and no-healer act-1 loss < 15% on Q; report each hero's share and no hero's own rate
  down. Then the tuner.
- **Tuner (note):** HP rows widen the gap (P -> Q: healer -2.4, no-healer -16 points) and Dr. Iris is the gap's fight (63%
  vs 45% lost; her gaze is ~37% of party max a fight, cause 'status', every hero she sees). The healer floor binds before
  40%: at Q Ellaria's parties are at 45.0% (n 20). Prefer act 1, 3 and 4 rows over act 2 / Iris HP.
- **Pins outside the hero test files** that a lift may make stale (HP in a UI or Hall test, a passive text in narrative or
  integration tests): one-line updates allowed, recorded under Deviations (the task's rule).
- **Deviations (this role):** the pages carried `difficulty.normal.hp` 1.35 / 1.55 on top of B's rows (a stand-in for the
  tuner, to measure the gap near 40-55%, not 65-82%) and `verbose=1` (per-run lineups for the per-hero no-healer split);
  4 pages-worth of seeds were used as 2 pages of 100 (6 chunks). No repo file was changed.
