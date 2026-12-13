# C6 — The Rapping Goats (the fifth act-4 door)

Owner C6. Files: `js/data/bosses/goats.js`, `tests/content/boss_goats.js`, this note. Normative spec:
`.tmp/v3/addendum-goats.md` (plan `.tmp/v3/design.md` §3.7 summarises it and wins only on the §7.1 bands).

Run:
- `tools/test.sh "suite=boss_goats&isolate=goats"` (fixture party; the Radio Edit suite skips without `svammiel`)
- `tools/test.sh "suite=boss_goats&isolate=goats,svammiel,syllamin,betty"` (+ the Radio Edit, Syllamin's clap, Betty first)
- author sims: `tools/test.sh "suite=boss_goats: AutoPlay&isolate=goats,heroes&real=1&n=50&verbose=1&seed=<s>"`;
  probes `hp=billy:110,kid:85`, `mov=billy:4`, `lv=rap_gruff.dmg:10,rap_bar_none.dmg2:26`, `knobs=punch:4`, `hpx=1.1`,
  `cameo=1` (with Svammiel's start cameo), `fights=1` (one line a fight), `trace=1` (the first fight's log).

## Summary

The user (Nov 12): *"three rapping black goats. They should spin lines together and diss the party, and at half health
summon a bear lyricist who joins them."* Encounter `boss_goats` **The Rapping Goats** 🐐, lane `goats`, order 5, theme
`a4_barn` "The Barn Burner" (15 × 14), `banner: false`, cameo `svam_cameo_goats` + the **Radio Edit** (C5's cheat),
objective `{ type: 'boss', bossIds: [the four] }`, reward `{ goldMult: 0.9, itemRarity: 'rare' }` (lead patch P5).
The crew **Herd Mentality** (all he, `pronoun: 'he'`): Billy Bleatz (the MC, Golden Mic), Lil' Kid (the hype goat),
DJ Turnip (the DJ), and at the goats' combined half HP the bear **Ursa Verse, the Paw-et Laureate**. Every member is
`tier: 'elite'`, tag `goats`, on his own initiative entry, with **no `boss` field**; the squad fall rule
(`preventDeath` on `cause: 'fall'`: 25% of max HP, climb out) is on every member. No crew healing at all (D9).

## Kit (shipped numbers; `DD.Goats.N`)

| Unit | HP | Armor | Move | Init | Skills (slots) |
|---|---|---|---|---|---|
| Billy Bleatz `rap_billy` | 110 | 1 | 4 | 0 | Catchy Hook 9 + knockback 2 (AoO); Gruff Talk 10 psychic, range 5, sight (diss); Headliner +2 next to the Mic Stand |
| Lil' Kid `rap_kid` | 85 | 0 | 5 | +3 | WHAT?! 8 psychic, range 6, **no sight** (diss); Kid Stuff 9 (AoO) |
| DJ Turnip `rap_turnip` | 90 | 0 | 4 | +1 | Scratch That 9 psychic, range 5, sight (diss); Turnip the Bass ⏳ 10 on one colour (not a slot) |
| Ursa Verse `rap_ursa` (large) | 110 | 1 | 4 | −1 | Writer's Block 11 + Root (AoO); Big Words 11 psychic, range 5, sight, cd 1 (a whole bar alone) |
| the Golden Mic holder | | | | | Bar None ⏳ 22 (I) / 26 (II, the bear) psychic + Weakened 1, range 1-30, no sight, tracks (not a slot) |

Goats 285 (half 142), with the bear 395. Punchline +3 (`modifyOutgoingDamage` flat, mirrored in `estimateDealt`);
Headliner +2 the same way (and as Bar None's `telegraphFlat`). Every desc reads its numbers from `L` (P3: the HUD scales
them), passives read `DD.AI.fightLevel`.

## The Verse (`state.data.rap`, rule `rap_verse`)

State: `{ verse, mark, open: { by, line }, holder, pending, landed, missed, dealt, clapRound, bear, used, moments, banter,
stats }` (plain data: previews copy it; cosmetic fields are never read by logic). The rule's live `name` / `desc` and
`state.objective.flavor` are rewritten on every change (`sync`, the E7 fallback: `renderTop` hashes the flavour), plus a
spotlight zone `state.data.zones` (`id: 'rap_spotlight'`, P10 / E8) on the Called-Out hero.

- A diss (`tags` has `diss`, Big Words excepted) that **delivers** (HP or Block lost) at the Called-Out hero while the
  Verse has room starts a bar (no open bar), finishes another member's (+3 already in the hit, +1 bar), or does nothing
  (his own bar). Big Words: +1 bar alone. Charmed members: nothing. `dissKind` is computed before the hit.
- Rule hooks, in the order they matter:
  - `onTurnStart(unit)`: the open bar's starter → it **hangs** (stunned turns too).
  - `onTurnEnd(unit)`: the holder with `pending` and no Bar None intent left → the Verse resets (`fizzled`, and
    `missed` for a skewed landing on nobody); then the holder at Verse 3, nothing pending, not stunned / asleep / frozen /
    sheep / charmed → `DD.AI.windUp(… 'rap_bar_none', mark, { anchor: 'unit', level: 1 | 2 })`.
  - `onStatusApplied`: a crew member whose pending Bar None is gone (a stun-like or sheep cancelled it) → `cut`, Verse 0;
    a stealthed hero while Bar None is pending → re-sync (the chip says "→ nobody"); hero moments (Basanos's wolf,
    the Dragonsnail).
  - `onStatusRemoved`: the 🗣️ / 🎙️ tokens come back at once unless the rule removed them (reason `'rap'`).
  - `onTakeDamage`: the damage tally for the next call-out (a summon's for its owner), the bear check.
  - `onDowned`: the Called-Out hero down → Verse 0, call out the next (the pending Bar None fizzles at its landing).
  - `onAnyDeath` (rules fire once): a crew member falls → his open bar hangs; his pending Bar None resets the Verse;
    the bear check; the **Tribute** (+1, cap 3, never while pending); the mic passes; the last one / the defeat line.
  - `preventDeath`: the last goat can't fall before the bear's entrance (the entrance runs first; if the spawn fails,
    "Not before the feature!" keeps him at 1 HP until the round-start retry).
- Bar None `execute`: the hero on the landing tile takes 22 / 26 + Weakened; Verse 0; then the new call-out (most
  damage to the crew since the last call-out; ties most max HP, then party order), unless the hit downed the
  Called-Out hero (the down already called out the next). A landing on nobody is a miss. "A hero" is the hero SIDE,
  not `G().hostile`: a holder charmed after winding up still lands it as marked (wind-ups ignore charm, the engine's
  rule, as the bass does).
- While Bar None is pending the chip is re-read at every turn start and end and when stealth comes off (a Help Up fires
  no hook), so it never says "→ nobody" about a hero it will hit.
- Call-outs: Betty first when he is in the party (Billy's line), else the most max HP. Only heroes.

## The Clap Back, the bass, the bear

- Mic Stand interact (1 AP, adjacent, `available`: a hero, not the Called-Out one, once a round for the party, a verse
  going): the clapper is called out, the open bar hangs, a pending Bar None is re-pointed (`DD.AI.redirectIntent`),
  +10 Hype (`gainHype`), Syllamin's clap deals 6 psychic to each crew member with sight to him.
- Turnip the Bass: a custom cooldown `unit.data.bassCd` (2 at the wind-up, −1 at his turn start: every other turn),
  explicit tiles (every square of the colour), crew never hit, a pending bass lands after the speakers break.
- The bear: combined goat HP ≤ ⌊live max × 0.5⌋ in `onTakeDamage` / `onAnyDeath` (and `preventDeath`); the stir at
  ⌊× 0.65⌋ once; the entrance removes the Hay Mounds and the Snoring Lump, `DD.Act.spawn('rap_ursa', 1, 1)` (he joins
  the order next round), the banner FEAT. URSA VERSE, the mic, `DD.Cameo.say('svammiel', 'svam_phase_goats')`
  (budgeted), narration `goats_feat`. Fallback `bear: 'due'` retried at `encounter.onRoundStart`.

## Voice

All pools are registered with `DD.registerNarration` (`rap_diss_<hero>` "setup|punchline" ×4, `rap_close_<hero>` ×2,
`rap_back_<hero>` ×2 for all 17 heroes incl. Benedick, `_generic` pools, `rap_hang / rap_windup / rap_cut / rap_clapped /
rap_bear_chant / rap_lump`, `goats_stir / goats_feat / goats_death / goats_tip`); barks on the defs (named lines are
party-filtered keys); banter sets gated by bear state / hero; four moments; the one-off lines in `DD.Goats.LINE`.
Picks use `DD.rng` (never `state.rng`), skipped in dry runs; every bubble is logged as `<name>: "<line>"`.
The voice suite lints: bubbles ≤ 70 (`{hero}` = the longest name), each couplet's setup names its hero, no other hero's
word, generic pools nameless, he/him vs she/her per hero, the dialect list, the word "black" only in the intro, named
barks name one hero, banter names only behind its gate, codex ≤ 120, narration ≤ 160, names unique (incl. the reserved
Mic Drop / Diss Track / Hype Man / Slow Burn / I'll Wait / Shellacking …). I read every line myself as well: all are
the addendum's (§17) original lines; the few I wrote (the speaker lines, "I have the mic?") are farm / stagecraft jokes.

## AutoPlay

Speaker Stack `autoplay` 6 (the last 12) while DJ Turnip lives; Hay Bales 0; the Mic Stand `clapValue` (30 / 10 / 4,
−10 on a pink bass). Known gaps (as the addendum §20): AutoPlay doesn't hide the Called-Out hero on purpose, doesn't
target the would-be finisher, doesn't time kills around the Tribute; it dodges every bass (0.5-1 hits a fight).

## Author sims (L5.5, random real parties, no items, `cameo` off)

| build | fights | won | rounds | downs | notes |
|---|---|---|---|---|---|
| addendum as written (105/70/80/110, hits 8/6/7/10, Bar None 18/22, move 3) | 50 + 30 | 100% | 13.5-14.2 | 1.2-1.3 | ~125 damage a fight; Lil' Kid dead in ~3 turns; the bass hits 0.7 heroes a fight |
| + Kid hides, DJ basses only with a hero on the floor | 30 | 100% | 13.9 | 1.7 | |
| + hits 10/8/9/9/11, Bar None 22/26 | 40 | 93% | 14.6 | 2.1 | |
| + move 4 (Billy, Turnip, Ursa) | 40 | 85% | 14.7 | 3.4 | |
| **shipped**: + HP Billy 110, Kid 85, Turnip 90 | 3 × 50 (seeds 1-3) | 68 / 72 / 80% = **73%** | 14.3-15.2 | 3.9-4.4 | in the band 66-74% |

Engagement a fight (shipped): bars started 6.3, finished 3.1, hung 4.4, tributes 2.3, Bar None landed 0.5-0.6, cut
0.2, fizzled 0.1, claps 1.3, Big Words bars 1.1, bass wound up 3.1 / landed 2.7 / heroes hit 0.5-1, speakers broken 0.3;
the bear at round ~7 in 149 / 149 fights that reached half. Damage to heroes a fight: Gruff Talk ~56, WHAT?! ~38,
Scratch That ~28, Big Words ~19, Writer's Block ~15, Bar None ~10, Catchy Hook ~9, Kid Stuff ~5, the bass ~3.
0 timeouts. Fixture party (2 fights): smoke only.

## Tests (`tests/content/boss_goats.js`, 18 suites)

Registry (exact descs, slots, tokens, terrains, objects, encounter fields, theme) · arena (39-square checkerboard 23 / 16,
stage heights, objects, deploy 20 tiles 7+ away, cover hides) · skills desc == execute (hook + knockback, Headliner
estimate = preview = result, sight, WHAT?! through a post, Writer's Block + Root, Big Words, the bass colour-only and
crew-safe, Bar None I / II = the marked number + Weakened) · bars (start / finish +3 with preview = estimate = result,
high ground, a Weakened finisher, no self-rhymes, Block counts, Invulnerable doesn't, caps, charm, taunt) · hangs ·
Bar None (wind-up, chip, tracking, landing, call-out by damage with summon credit, ties, never by a silenced holder,
his own third bar; interrupted ×4 with `windup:cancel`, stealth fizzle, the chip after stealth broken / a Help Up
(review), downed mark, Dazzled miss, a holder charmed after the wind-up lands as marked (review), holder killed →
Tribute → the mic passes) · call-outs (tokens survive a cleanse, the spotlight zone, Betty first) · Clap Back · Tribute ·
the bear (stir once, entrance inside the crossing hit, full round of notice, level I stays, level II, mic back, brutal
live max, an area wipe, the null-spawn fallback) · the bass (colour by count / tie / none, every other turn, speakers,
the holder list, AutoPlay hints) · honesty (previews leave no trace, threat shading counts the punchline, `state.rng`
untouched, the couplet pair) · the Radio Edit at this door (needs `svammiel.js`: the §15.1 pick, the exact chip ≤ 90,
refused rounds 1 / 5 / 10 and after a cooldown reset, honest crew estimates, AutoPlay never uses it, the Bribe) · voice ·
sprites (4 × 4 poses × 3 times × 5 yaws, props, the bear the biggest) · robustness (each member alone, the area watch) ·
AutoPlay battles (band 45-90% at `real=1`, engagement asserts).

## Deviations (from the addendum, with reasons)

- **Retuned numbers** (the author sims; plan §7.1 band 66-74% at L5.5): the addendum's numbers won 100% (table above).
  HP Billy 105 → 110, Lil' Kid 70 → 85, DJ Turnip 80 → 90 (goats 255 → 285, half 127 → 142); Gruff Talk 8 → 10, WHAT?!
  6 → 8 (no longer an under-band poke: Lil' Kid is the verse's starter and died in three turns), Scratch That 7 → 9,
  Kid Stuff 8 → 9, Big Words 10 → 11, Bar None 18 / 22 → 22 / 26 (the big-wind-up band top); move 3 → 4 for Billy,
  Turnip and the bear (they spent a quarter of their turns walking). Every hit stays in the act-4 band (7-11); the squad
  total (395 with the bear) is above the 320-365 row, but the goats heal nothing (the League's effective HP is ~415 with
  revivals and Mend). `bearAt` stays 0.5: "at half health" is the user's.
- **Lil' Kid yells from cover**: his planner picks, among the tiles in WHAT?! range of the chosen target, the one the
  fewest heroes can see or stand next to ("Can't see me? Can still HEAR me!"); addendum §13 only said keepDistance 2.
- **DJ Turnip basses only with a hero (or hero summon) on the dance floor** (else Scratch That): with nobody on the
  floor the colour choice is empty; his passive says so ("while a Speaker Stack stands and a hero is on the dance floor").
- **Bar None calls out after every landing** (the addendum's rule 2), also when a skew landed it on another hero; only a
  hit that downs the Called-Out hero leaves the call-out to the down.
- **The chip of a pending Bar None names whom it tracks** ("→ nobody" once the hero is stealthed or down) instead of the
  Called-Out hero, so it never names a hero it will not hit.
- **The corner bales** (13,0), (14,0), (14,1) hide nothing walkable from the dais or Billy's start (the map edge is behind
  them): the arena test checks the other six bales and four posts; the layout stays the addendum's.
- **Speaker lines**: "Not the speakers! ...Not BOTH speakers!" played when the FIRST speaker fell; now "My speaker!
  ...I still have the other one. Don't look at it." (first) and "Not BOTH speakers! ...Fine. I'll just hum it." (last).
- **Object descs** say "Destructible (N HP): any single-target damage skill can break it" (lower-case, the kit suite's
  D1 wording) instead of "Any single-target damage skill can break it (N HP)".
- The banner sub at the entrance comes from Lil' Kid first (he yells it), then Billy, then Turnip.
- Extra `DD.Goats` exports for tests / QA: `LINE`, `LAYOUT_LEGEND`, `pendingOn` is internal.

## Requests

- **Lead (DESIGN §5 band row, §9 entry 10)**: the goats' numbers moved (Deviations): §5 "the goats' WHAT?! at 6 is a
  deliberate under-band poke" → WHAT?! is 8 now (drop the note); "the goats 255 + the bear 110" → 285 + 110 = 395 (no
  crew healing); §9 entry 10 "255 HP between them", "Bar None 18" / "(Bar None 22)" → 285, 22, 26.
- **BAL**: campaign target 91-95% for this door; the author sims are at ~73% (L5.5, items off). Levers in order (the
  addendum's, re-based): Bar None 22 → 18, Ursa 110 → 95, HP (Kid 85 → 75 first), move 4 → 3, `tribute` 1 → 0. Never
  `bearAt` (the user's "half health") and never the Radio Edit's duration (lead decision: the whole fight). Measure the
  Radio Edit's cost with `cameo=0` vs on (`cameo=1` in this suite's sims); `clapHype` 10 → 5 if claps reach ≥ 4 a fight.
- **Integrator (sims)**: the goats' engagement columns are `DD.Goats.stats(state)` (bars, started, hung, barNone, cut,
  fizzled, missed, claps, tributes, words, bass, bassLanded, bassHits, speakers, bearRound, bear).
- **RENDER-SPRITES (optional)**: a `bleat` voice for the goats' barks (`def.voice`), not used yet.
- **The Gardener (C1)**: the kit suite "finish D1 — object texts …" also lists `gard_gourd`, `gard_drum` (their descs
  need the lower-case "any single-target damage skill" wording); the goats' two are fixed here.

## Review (V3)

Adversarial review, Nov 15 (owner of this file, `goats.js` and `boss_goats.js` from here on). Checked against the
addendum, plan §3.0 / §3.7 / §7.1, the USER OVERRIDES and the lead decisions (whole-fight Radio Edit, E13).

**Method.** The 18 suites (isolated with Svammiel, Syllamin, Betty, Benedick and Basanos, and in the full run), plus a
scratch harness (`.tmp/review-goats/run.sh` + `review.js`: a copy of `tests/test.html` that adds one script and takes
a Chrome slot). It plays WHOLE fights through `DD.AutoPlay.runBattle` (the Combat API: `useSkill`, `move`, `interact`,
`endTurn`) and checks these invariants live:
- every diss against what the chip showed just before it (start / finish +3 / nothing), with the estimate and the HUD
  preview equal to the hit;
- an open bar never survives its starter's turn start, and the holder at 3 bars always winds up;
- Bar None hits the number marked at the last hero turn end;
- the bass marks one colour, only while a Speaker Stack stands, and hits only marked hero-side units;
- a Clap Back moves the call-out, re-points a pending Bar None and pays the Hype;
- the bear spawns inside the hit that crosses combined half, exactly once, and first acts the round after;
- no member is a boss;
- the Radio Edit's skill is refused at every turn of its hero and never used.

Seven parties × 5 seeds, cameo on:
- Betty (betty, syllamin, marwyn, ellaria)
- no control (zarathor, sparrow, corelos, valdris)
- Syllamin (syllamin, slate, kiri, pebbles)
- mixed (josiah, basanos, hjalmar, buga)
- Marbles + Betty
- two Benedick parties (benedick, slate, sparrow, josiah; benedick, syllamin, betty, pebbles; his file landed during
  the review)

Totals: 703 disses (274 starts, 108 finishes, 55 Big Words bars), 24 Bar None landings, 95 basses, 47 Clap Backs
(21 re-points), 35 bears. The Radio Edit was refused 458 times and never used. Every result matched what the chip had
shown, and every estimate equalled its hit. Determinism holds: the same seed replays the same fight, and a different
cosmetic RNG stream changes nothing. A scripted check drives the Clap Back through `Combat.move` + `Combat.interact` on
the hero's own turn: 1 AP, Bar None re-pointed, +10 Hype, then unavailable for the rest of the round.

**Fixed** (most severe first; each has a regression test in `boss_goats.js`):
1. **A charmed Golden Mic holder's Bar None lied.** Charm the holder after he winds up (Syllamin's Heckle, Corelos's
   Sign Here, Please, Buga's Bribe, Pebbles' Puppy Eyes). The chip, the board and `DD.AI.windups()` kept showing
   "22 → the hero", but `execute` asked `G().hostile(holder, hero)`, which is false for a charmed enemy. So Bar None
   landed on nobody and counted as a miss. It happened twice in 30 playthroughs. The engine's rule is that wind-ups
   ignore charm (`actions.js` addStatus; DESIGN §4.4: only stun, sleep, freeze or sheep interrupt them), and the bass
   already hits by side. Fix: Bar None and its Headliner telegraph look for the hero SIDE, so it lands exactly as marked.
   Test: "charmed AFTER the wind-up" in the Bar None interrupt suite.
2. **The chip could say "BAR NONE ⏳ → nobody" about a hero it was going to hit.** If stealth broke on an attack, or a
   downed tracked hero was helped up before the landing, the engine tracks them again, but the chip only re-read on
   stealth gained or on a down. Fix: it re-reads on stealth removal and at every turn start and end while Bar None is
   pending. A revive fires no hook, so the chip can still be stale for the rest of the reviving hero's turn; the
   board's own wind-up marker is live meanwhile. Test: "the chip follows the tracked hero back".
3. A skewed miss left the chip on the old hero until the holder's turn end. It re-reads at once now.

**Checked, fine:**
- desc == execute for every skill, at both Bar None levels.
- The punchline and Headliner flats show in the estimate and threat shading, also with high ground and a Weakened
  goat.
- Hangs, the Tribute, the stir and the bear's entrance, the spawn fallback, brutal live max HP and the area wipe.
- The bass and the speakers; the holder order (never Turnip); the tokens survive a cleanse.
- The Radio Edit:
  - The pick follows the §15.1 tie-breaks: at debug L1 it picks Throw Money At It (8) over Gold-Plated Fireball (5),
    as the rule says.
  - The chip is ≤ 90 characters.
  - The Bribe buys it off, and AutoPlay never uses the bleeped skill.
- Nothing relies on enemies blocking each other.
- Objects as shipped: the speakers (12 HP) and bales (6 HP) are aimable with the D1 words; the Mic Stand, the mounds and
  the lump are not.
- No boss field on any member, `pronoun: 'he'` on all four, and the P2-P5 and P10 contract items are in.
- Ship dark: everything is `act: 4`, the encounter is weight 0 with a gauntlet lane, and the lines only play in this
  fight.
- Benedick's couplets, closers, comebacks, banter and the Dragonsnail moment work with his real file (`ben_dragon` is
  the id it registers).

**Voice and tone** (every pool in `goats.js` read line by line against addendum §17, not just linted):
- The lines are the addendum's, verbatim, plus the owner's few farm and stage lines. Each couplet hits that hero's own
  blurb or kit.
- No dialect spelling, and the whole word "black" appears only in the intro. No fur-colour joke and no coded costume:
  - Billy: gold-rimmed sunglasses, gold horn rings, a cowbell on a chain, a neckerchief;
  - Lil' Kid: a sweatband, a foam finger, a feed-funnel megaphone;
  - DJ Turnip: turnip headphones, a bitten record;
  - Ursa: a beret, a turtleneck, glasses, a notebook.
- No real lyrics or artists, no slurs.
- Self-harm: Sparrow's lines are about her blood-magic kit; her own text says she "pays for every spell in blood" and
  "She opened a vein". "That's not blood magic, Sparrow. That's a paper cut!" and "Bleeding's not how you join" mock the
  size and price of her spells, not self-harm. The one line that did read as self-harm was already replaced by
  plan:review. Kept, but flagged for the user's playtest ear (each is a one-line swap).
- "Four acts in" (a generic couplet) states this fight's act, not "the last act", and only plays here.

**Art** (every PNG Read; `.tmp/review-goats/shots/`):
- The arena at rot 0 / 90 / 180 / 270 / 37.5: the checkerboard reads at every yaw, the stage and dais step up, and the
  speakers, posts, bales and the hay corner with its drifting "Z" sit where the layout puts them. Nothing is mirrored.
- The gallery (Billy, Lil' Kid, DJ Turnip, Ursa): the goats are charcoal, never Betty's colours.
- The bear (`bosshp=0.52`, AutoPlay, rot 90): Ursa is the biggest unit, the chip reads "Ursa Verse holds the Golden
  Mic", and the bass marks only the pink squares.
- Not drawn yet: the 🗣️ spotlight in `state.data.zones` (RENDER-WORLD's E8).
- Nit, kept: the notebook's "RHYMES" overhangs the book, in the 128 px gallery view only.

**Sims after the fixes** (L5.5, random real parties, Benedick now in the pool, 50 fights each):
- Seed 1: 72% (36/50). Seed 3: 72% (36/50). Both inside the 66-74% band.
- The bear arrived in all 95 fights that reached half.
- Engagement stays above 0: about 4.5 bars hung, 1.2 Clap Backs and 0.25 Bar None cut or fizzled a fight.
- Radio Edit cost (`cameo=1`, seed 1, the same 50 parties): 66% against 72%, about 6 points in one paired batch. That
  is above the plan's ≤ 3 target. BAL takes it back on the goats' own numbers; the ban stays whole-fight.

**Full run** (`bash tools/test.sh`, Nov 15, Benedick landing in parallel): 1259 suites, 149,127 assertions ok, 25
failures in 13 suites, none in this area. All 18 `boss_goats` suites pass, and no "Error in" lines come from these files.
The 13 failing suites belong to other owners:
- 8 `hero_benedick` suites (his work in progress);
- `kit` ×2 (`ben_breath` reuses a generic skill's icon; `ben_inevitable` is not in the D1 opt-out list);
- `docs` D1 (The Inevitable is missing from DESIGN §4.2);
- `ui` ×2 (the 17-card party select at 1600×900 overflows, 734 / 725; an Armor chip pokes out at 1024×768).

### Requests (review)
- **BAL**: the Radio Edit costs about 6 points at L5.5 here (72% → 66%, one paired 50-fight batch, seed 1).
  Re-measure in campaign sims, `cameo=0` against the default. The levers are the goats' own numbers, Bar None 22 → 18
  first (lead: never the ban's length).
- **C2 / its reviewer**: `league.js intentVictim` and any execute that picks victims with `G().hostile` break when a
  member is charmed after his wind-up: it shows a number, then hits nobody or his own side. Wind-ups ignore charm, so
  land by side, as the goats now do.
- **RULES (optional)**: `AI.intentDmg` is the raw hit for every wind-up in the game: it ignores the target's armor,
  Block and Benedick's shell. That is fine as a convention, but the wind-up tooltip should say so if players read the
  number as exact.
- **RENDER-WORLD**: draw `state.data.zones` (E8). The goats write their 🗣️ spotlight there on every sync.

## QA fixes (Nov 17, QA FIXER content cluster; the full list: docs/notes/boss-svammiel.md "QA fixes (Nov 17)")
- **FIGHTS-09**: Ursa Verse gets the status Mic Check (`rap_mic_check`, 1 turn) when his rolled place next round comes
  before a hero who has not had a turn since he walked in; his first turn is then a mic check (a line, no action). Fixed
  initiative modes put a joiner last: never. Suite "QA FIGHTS-09 / voice-2".
- **voice-2**: with Billy gone the bear enters with `LINE.featureSolo` ("Who woke me? ...Ah. A verse needs finishing.").
- **voice-8** (a lead / user call, done as the QA hint suggested): Syllamin #3 and the Marbles closer #2 softened (no jab at
  his mother; forgetful, never forgettable). **HERO-7**: the Benedick bar no longer repeats Svammiel's "last Tuesday".
  Suite "QA voice-8 / HERO-7". Deviation: these three lines differ from addendum §17 (the lead may restore voice-8).
  **Decided (Nov 18, the user): "Keep them"** - the softened voice-8 lines stay as shipped; nothing to restore.

## v3.7 "Fair Fights" (v37:doors, Dec 8; plan `.tmp/bal-fairness/plan.md` §2.2 / W6, gates `docs/notes/v37-contract.md`)
The plan: rap_gruff about -40%, WHAT?! needs line of sight, Turnip the Bass and Bar None carry the verse.
- **WHAT?! needs sight** (`js/data/bosses/goats.js` :783: `los: true`; desc "Yell at a foe within 6 he can see: 3
  psychic damage. …"). Lil' Kid's planner (`kidTurn`, :1234-1241) now walks to the least exposed tile that still sees
  his mark (it used to yell from cover); his inspect line (:1743) says so. The bark "Can't see me? Can still HEAR me!"
  became "Look at me! LOOK AT ME! ...WHAT?!" (:1750): the old one described the rule that is gone.
- **Numbers** (`N`, :46-50; header :5-18): the disses are words that build the verse, Gruff Talk 10 → **4**, WHAT?! 8 →
  **3**, Scratch That 9 → **4**, Big Words 11 → **5**; the melee hits Catchy Hook 9 → **6**, Kid Stuff 9 → **6**,
  Writer's Block 11 → **7**; the wind-ups carry the verse: Turnip the Bass 10 → **24**, Bar None 22 / 26 → **32 / 36**.
  Every desc and inspect line reads `N`. The +3 bar finish, the Headliner +2, the verse, the Clap Back and the bear are
  unchanged.

### Numbers (v3.7; `tools/sim.sh` start=4, normal, `fair=1&tgmiss=0.33`, 50-seed pages pooled with `tools/fair_pool.sh`)
Overrides on every page: `bal=encounters.boss_galbraith.dmg:0.92,encounters.boss_goats.dmg:0.92,
encounters.boss_league.dmg:0.92,encounters.boss_gardener.dmg:0.92,encounters.boss_svammiel.dmg:0.92` (the goats' new
damage row 0.92: ×1.196 with `act[4]`). Shares of party max a fight (~191). Caveat: start=4 parties are weaker than
real arrivals.

| page (seeds) | numbers | n | at once | biggest | wind-up | mechanic share | rounds | won |
|---|---|---|---|---|---|---|---|---|
| sv7 baseline (412600-699; no damage row) | v3.6 | 80 | 56.3% ✗ | Gruff Talk 18.6% ✗ | 13.2% | 19.0% ✗ | 10.7 | 95% (76/80) |
| d2 (413000-099) | disses 5/4/5/6, melee 6/6/7, bass 18, Bar None 32/36 | 97 | 23.3% | Gruff Talk 6.0% | 21.0% | 47.4% ✗ | 9.0 | 100% (97/97) |
| d3 (413100-199) | disses 4/4/4/5, bass 20 | 96 | 19.0% | Gruff Talk 5.3% | 23.3% | 54.9% | 8.7 | 100% (96/96) |
| d4 (413200-299) | same | 98 | 19.5% | Gruff Talk 4.8% | 20.1% | 50.6% | 8.7 | 100% (98/98) |
| **d5 (413300-399)** | **as landed: WHAT?! 3, bass 24** | **96** | **19.3%** | **Gruff Talk 5.3%** | **20.3%** | **51.2%** | **8.6** | **100% (96/96)** |

d5: all of the crew's damage 40.2% of party max a fight (70.6% in v3.6); per fight Bar None landed 0.69-0.79 (0.78),
bass hits 1.02-1.06 (1.01), Clap Backs 1.2-1.7, bars hung 2.2-2.3; the bear in every fight, round ~4. G15 sits close to
the line (50.6-54.9% over three pages): Bar None is wound up ~0.8 times a fight and the bass lands on ~1 hero a fight, so
the shares swing with how often the verse closes.
**For the tuner**: a walkover at start=4 (100%); the lever is `encounters.boss_goats.hp` (today ×0.8).

### Deviations
- Gruff Talk -60% (plan: about -40%) and every other diss and melee hit cut too: with Gruff alone at -40% the crew's
  at-once damage stayed far over G13's 30%.
- The disses (3-5) and the melee hits (6-7) sit under the squad hit band 7-11 on purpose; DESIGN's band row says so.
- Two Lil' Kid texts changed with the rule (the bark above, the inspect line).
- `tests/content/narrative.js:2796` (not my file): the one-line pin "WHAT?! needs no sight" now checks `los === true`
  ("v3.7: Lil' Kid's WHAT?! needs sight, like Billy's Gruff Talk"); my change made it stale.

### Requests
- **tuner (js/data/balance.js)**: add `encounters.boss_goats.dmg` **0.92** (keep hp 0.8): ×1.3 × 0.92 = ×1.196 ≤ 1.2
  (G16); the numbers above are measured with it.
- **v37:integrate (js/data/narrator.js:609)**: the tip "The goats need to see who they diss. Hay bales and barn posts
  hide you. Lil' Kid just yells, though." is now false; suggested: "The goats need to see who they diss. Hay bales and
  barn posts hide you, even from Lil' Kid." The tip is pinned by a regex at `tests/content/narrative.js:2787` (update it
  with the text).
- **tuner / DOCS**: DESIGN §5 "Balance rows" bullet (`docs/DESIGN.md` :399-400, "the Rapping Goats ×0.8 HP with no
  damage row") needs the new row.

### Tests (`tests/content/boss_goats.js`)
- New suite "boss_goats: v3.7 — Lil' Kid's WHAT?! needs sight: from behind a post he steps to a spot that sees his mark,
  then yells" (every WHAT?! comes from a tile that sees its target within 6).
- Updated: the WHAT?! desc pin, "every diss needs sight" (WHAT?!, Gruff Talk, Scratch That), the skills suite's post
  check (no target through the post; from a tile in sight it hits for 3), the bass test refills the knight first (24
  could outweigh what he had left).

## v3.7 review (v37:doors:review, Dec 9)
- **Risk for the tuner (no change)**: Bar None at 32 / 36 is a tracked wind-up that needs no sight, so its hero can't
  walk out of it (the counters: stun, charm or drop the mic holder, the Clap Back moves it onto the clapper, stealth).
  At today's act-4 row (×1.3) it is 42 / 47, and in a probe (seeds 413960-969, random real parties at L5.5, `tgMiss`
  0.33) it took a hero from full HP to 0 at least once in 10 fights and dealt 22.6% of party max a fight. The bass at 24
  (31 at ×1.3) peaked at 70.5% of its victim's max HP. Bar None stays a one-shot for the lower-HP heroes at the requested
  ×1.196 too (38 / 43). The tuner's HP lever leaves it unchanged; if the doors get harder via HP, Bar None II stays the
  spike.

## v3.7 doors fix (v37:doors:fix, Dec 9; the lead's decisions on the review)
- **Bar None is a ground wind-up now, not a tracked hit (the lead's decision 2).** The Golden Mic marks the Called-Out
  hero's TILE (`anchor: 'ground'`, the chip "Bar None → <name>'s tile"); next turn the verse lands there: the hero on it
  takes the damage and is Weakened, an empty tile is a miss ("Bar None lands on an empty tile."), and either way the
  Verse resets. Stepping off it is the counter, with the old ones (the Clap Back now moves the pending mark onto the
  clapper's tile; stun, charm or drop the mic holder). Stealth no longer helps on the mark (the rule's stealth re-sync is
  gone; it re-reads the chip on `onEnterTile`). Every text follows: header, the skill desc ("Wind-up: marks the
  Called-Out hero's tile. Next turn the verse lands there … Nobody on the tile: it misses."), Called Out, the Mic Stand,
  the verse lines.
- **Bar None 32 / 36 → 22 / 25** (Billy / the bear): at ×1.2 that is 26 / 30, under ~60% of a typical act-4 hero's max
  HP (~50) and never a one-shot from full for the lightest (~37); the bass (24) is 28.8 at ×1.2.

### Numbers (the fix page pair: `tools/sim.sh` start=4, normal, `fair=1&tgmiss=0.33`, seeds 413700-799, two 50-seed pages pooled)
Same overrides as the builder's d-pages. Shares of party max a fight (189). Caveat: start=4 parties are weaker than real
arrivals.

| page | n | at once (G13 ≤ 30%) | biggest (G14 ≤ 15%) | wind-up | mechanic share (G15 ≥ 50%) | rounds | won |
|---|---|---|---|---|---|---|---|
| d5 (builder, tracked Bar None 32/36) | 96 | 19.3% | Gruff Talk 5.3% | 20.3% | 51.2% | 8.6 | 100% (96/96) |
| **fix (413700-799)** | **100** | **20.1% ✓** | **Gruff Talk 5.1% ✓** | **7.4%** | **26.8% ✗** | **8.8** | **100% (100/100)** |

Per fight: bars hung 2.1, Clap Backs 1.3-1.4, Bar None landed **0.06-0.16** (0.78 before), stepped off / missed 0.54-0.76,
interrupted 0.24-0.34, bass hits 0.9-1.1, the bear in every fight (round ~4.2). HP lost 8-10% of party max a fight.

### Deviations
- **G15 misses badly (26.8%)**: an honest Bar None on one tile is dodged almost always (AutoPlay leaves the tile unless
  it misses the telegraph, and often even then, because it moves to attack). The two wind-ups (Bar None, the bass) can't
  carry half the goats' damage while the disses and the melee (at once 20%) stay. The lead's call; levers, none taken:
  (a) the disses down to pure words (1-2 damage; est. ~38%), (b) Bar None marks the hero's tile and its neighbours (the
  crowd gets roasted too; est. +5 points), (c) the bass every turn instead of every other (est. +2-3 points), (d) accept
  the miss: the goats are the dodge-the-mic door. Even (a)+(b)+(c) stays near the line.

### Requests
- **tuner (js/data/balance.js)**: a walkover at start=4 (100%, HP lost 8-10%); the lever stays `encounters.boss_goats.hp`
  (today ×0.8). Keep the dmg row ≤ ×1.2 with `act[4]` (the 60% math for Bar None assumes it).
- **lead**: the G15 question above.

### Tests (`tests/content/boss_goats.js`, 21 suites PASS isolated)
- The lead's pin: "Bar None misses a hero who left the marked tiles" (the fizzle suite, scene 55: the hero steps off,
  Bar None lands on an empty tile, missed 1, the log line). Also: the mark stays on the tile when the hero walks (the chip
  says "→ nobody"), a stealthed hero on the mark is still hit, the Clap Back moves the mark to the clapper's tile, the
  registry pins `anchor: 'ground'` and the new descs.

## v3.7 doors re-check (v37:doors:recheck, Dec 9) — checked; one text fix, no number changed
- Probe (`.tmp/bal-v37/doors-recheck/probe.js`, random real parties at L5.5, tgMiss 0.33, 12 fights, seeds 413620-631,
  the requested ×1.196): 16 Bar None wind-ups; at the landing turn the marked hero had stayed on the mark 4 times; 3
  landed, every one on the tiles marked at the landing (2 of them on a clapper's tile after a Clap Back moved the mark),
  10 missed an empty tile, 3 were cut. Biggest hits on a hero: Bar None 30, the bass 29; no one-shot from full (the
  lightest level-5 hero has 32). At today's row (×1.3) the bear's Bar None is 33: it needs the requested row.
- Re-check page (`tools/sim.sh` start=4 `fair=1&tgmiss=0.33`, seeds 413500-549, the builder's rows; n 47): at once 19.3% ✓,
  biggest Gruff Talk 5.5% ✓, wind-up 9.6%, mechanic share 33.2% ✗ (the lead's G15 call stands), won 100%.
- Text fix: Bar None's desc said "psychic damage to the hero on it", but `execute` hits any hero-side unit on the mark (a
  hero summon too, as the bass does). It now reads "to the hero or hero summon on it"; the exact-desc pin follows.

### v3.7 integrate (`v37:integrate`, Dec 9)
- Done: narrator tip (`narrator.js` :609) "The goats need to see who they diss. Hay bales and barn posts hide you, even
  from Lil' Kid." and its two pins (`tests/content/narrative.js`).
