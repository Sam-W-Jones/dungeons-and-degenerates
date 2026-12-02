# HERO-DECKARD: Deckard the Trustworthy, the 23rd hero (h23)

Human Fey Warlock, he/him, `deckard` (prefix `dec_`), available from the start. Spec: `.tmp/h23/addendum-deckard.md` (normative for
his content), plan D9 / D17 / D18 / D19, contract `docs/notes/h23-contract.md`, the user's words and the correction
`.tmp/h23/request.md`.

**The user's correction (binding, plan D17):** "The dread form is buffing him, rather than him being afraid. It is the enemies who
fear." The Dread form BUFFS Deckard; ENEMIES FEAR HIM. He is never afraid, never weakened, nothing about the form costs him
anything near foes. His doubt is about BETRAYAL only (barks and logs); he never betrays.

## Files and run commands
- `js/data/heroes/deckard.js`, `tests/content/hero_deckard.js` (14 suites `hero_deckard: ...`, no apostrophe in a title), this file,
  the scratch harness `.tmp/h23/harness/deckard/{probe.html,run.sh,deckard.js}` (scripts `form`, `fear`; `SHOT=<abs png>`).
- `bash tools/test.sh "suite=hero_deckard&isolate=deckard"` (+ `,heroes/dorkhai` for the combo suite).
- Sanity sims (blocks 160300 / 160400): `bash tools/sim.sh "debug=1&raw=1&seeds=30&from=160300&stop=2&party=deckard,betty,kiri,josiah" out.txt`.
- Probe: `bash .tmp/h23/harness/deckard/run.sh "p=deckard.js&script=form&q=debug%3D1%26fixtures%3D1%26isolate%3Ddeckard" out.json 20000`.

## Summary and the user's brief
"The next character will be Deckard (male) a human warlock of the fae" / "He's extremely sinister and it's never entirely clear if he's
going to betray the rest of the party. He has a 'form of dread', and otherwise is quite beguiling." Built as the addendum says:
24 HP (+4; level 4 = 36, above the act-3 floor 29), AP 3, move 4, armor 0, init +2, complexity 2, colour `#6a4c9c`, role
`Beguiler · Dread form · ranged control`. His patron is unnamed ("my patron", no pronoun). Fey, never infernal (no contract, fine
print, sign here, debt, clause).

## Kit (level by level)
| id | Name (kind) | AP / cd | I | II | III |
|---|---|---|---|---|---|
| `dec_basic` | Courtesy Bolt (attack) | 1 / 0 | 5, range 4 | | |
| `dec_drop_smile` | Drop the Smile (buff, starter, `forgetWarning`) | 1 / **5, 4, 5** | form 2 turns | cd 4 | form 3 turns |
| `dec_sweet` | Sweet Nothings (spell, starter) | 1 / 4, 3, 3 | Charm 1 turn, range 4, not bosses | range 5 | + Marked 3 |
| `dec_trade` | Fair Trade (spell) | 1 / 3, 2, 2 | swap with a foe, Confused 1, range 4 | range 5 | + 4 Block |
| `dec_glamour` | Wicked Glamour (spell) | 2 / 1 | 8 + Dazzled 1 | 10 | 12 |
| `dec_lights` | Fairy Lights, Darling (attack) | 2 / 2 | 4 each + Marked 2 | 5 | 6 + Marked 3 |
| `dec_strings` | No Strings Attached (buff, `hpCost` 3, 2, 2) | 1 / 2 | ally Empowered, range 4 | range 5 | + 3 Block |
| `dec_example` | Make an Example (attack) | 2 / 1 | 5 (+4 if Frightened), range 3 | 6 (+5), 4 | 7 (+6) |
| `dec_exit` | Gracious Exit (move) | 1 / 3, 3, 2 | up to 3 tiles | 4 | 4 |
| `dec_lovely` | Lovely Hair, Honestly (buff) | 1 / 3, 2, 2 | Inspired 2 | | Inspired 3 |
| `dec_signature` | Entirely Without Malice (attack, 100 Hype) | 2 | the form (3 turns), then 8 (+2) to every foe within 4, Frightened | | |

Statuses: `dec_dread` (Dread Form, buff on him: +2 damage with every skill hit, 1 less damage from every skill hit he takes, and his
skills, the basic excepted, Frighten every foe they hit; counts his casting turn; `skipFresh: false`) and `dec_fear` (Frightened,
a FOE-held debuff, 1 turn, not stun-like, no quest flag: at the start of its turn the foe backs off 2 tiles from him, and its hits on
him deal half damage; bosses and immovable foes stay put but still deal half; `estimateDealt` mirrors the halving).
Items: The Gentleman's Cane (legendary weapon, +10% damage, the form 1 turn longer), Silk Waistcoat of Unlimited Confidence (rare
armor, +4 HP, Dread Dividend 6), The Very Nice Ring (rare trinket, Sweet Nothings and Fair Trade +1 range, No Strings 1 less HP, min 1).
Spells (Silence / Counterspell): Sweet Nothings, Fair Trade, Wicked Glamour only. Tips: 3.

## D9 statement (the one conditional heal)
**Dread Dividend**: once a round, when a foe he Frightened (a `dec_fear` whose source is him, still on the dead foe: `die()` keeps a
dead enemy's statuses) is defeated by anyone, he heals himself 4 (6 with the waistcoat) through
`DD.Act.heal(u, u, n, { via: 'lift:deckard' })` after an `active(u)` check. Self only; the round is spent only if the heal is > 0;
no HP-threshold read (4 at 1 HP and at full), never a button, a revive, a cleanse or a combat-start shield. The healers of others stay
Ellaria, Josiah and Valdris; Ellaria is untouched. `WORN['lift:deckard'] = 'dec_waistcoat'` (`tests/sim/sim.js`). Suite "Dread
Dividend" pins all of it.

## Stats counters (`DD.Deckard.stats(cs)`, plan D18)
`turns, formEntries, formTurns, fearApplied, flinches, halvedHits, halvedSaved, formDmg, takenSaved, charms, trades, examples,
exampleBonusHits, divFires, divHp, allyHarm`; pure, JSON-safe, real fights only (`u.data.dec.c`; nothing counted while
`Act.simulating`). Definitions: `formTurns` counts the turns spent in the form, the casting turn included (so uptime can reach
turns / (cooldown + 1) x the form length); `halvedSaved` is about as much HP as the halved hits still dealt (the engine gives no
unhalved number); `allyHarm`: a hit of one of his skills on a non-foe (`cause: 'skill'`) or anything a flinch he caused sets off.
It is NOT fed by a barrel the player aims at (the engine's object rule), a consumable he throws, or the effects of a random
blessing he carries: three sim fights tripped a broader count with exactly those (a blessing's Wild Magic surge, a `con_bad_decisions`
fire bomb, an aimed barrel). Zero in every sim fight.

## Deviations
- **Drop the Smile's cooldown is 5 / 4 / 5** (request.md and the lead's decision), not the addendum's section 4 "5 / 4 / 4".
- Start bark `Nobody panic. I'm on your side. Today.` became **`Nobody worry. I'm on your side. Today.`**: the addendum's own voice
  lint (`/panic/`) fails any line, so its own bark could not pass.
- **The flinch backs off over plain tiles only** (free, flat, no object, no surface, no hazard, no drop, no terrain `onEnter`) and with
  `slide: false`: it moves 0-2 tiles. The addendum (section 4) kept the engine push so a flinch into lava or off a ledge was
  "honest"; the first sim blocks showed a flinch (credited to him) setting off a barrel or a surge that hurt allies, which the
  hard rule (no ally is ever harmed by anything of his) forbids. So no hazard kills by flinch; Dread Dividend is unaffected (it
  reads the fear, any killer). Fair Trade likewise refuses an object on EITHER tile (`Something is in the way.`).
- AutoPlay price of the form (`smileScore`): needs 1 AP left after the cast (the addendum said 2: AutoPlay walks first and the form
  was never cast), foes within 5 after one move (`dist <= 5 + mov`), a basic-only price when he holds no damaging skill, and
  eager constants (`thisTurn * 1.8 + 14`, cap 32): AutoPlay compares gross values and the form lost to every move and to Sweet
  Nothings. `fearScore` (3 a foe, only in the form) is added to Wicked Glamour, Fairy Lights and Make an Example (the dry run prices
  neither the flinch nor the half damage). Never shown to the player. Make an Example's Frightened bonus stays a quick-pass term.
- Gracious Exit targets a TILE (like Hot Zoomies) rather than `self`: the player picks where he lands; the same route search
  (fewest hurtful tiles, passes allies, never foes, never provokes).
- Drop the Smile has a text preview card (`Dread form: +2 damage, 1 less taken, his skills Frighten`); every other preview is the
  engine's default dry run, which already shows the form's +2 and the Frightened badge (`-6 · Frightened · Marked 2` in the probe).
- The signature banner is `ENTIRELY WITHOUT MALICE` with a flash and a shake; the "tall pale antlered silhouette" of the patron for one
  frame is not painted (cosmetic; the antler shadows are on his overlay in the form).
- Tests: the engine's Undo covers moves only, so "Undo" is pinned as "a cast cannot be undone".

## Requests
- **h23:integrate** (`tests/content/integration.js`, `shared.js`): add `'deckard'` to `ALL` and `REAL` (LAST), `'dec'` to
  `HERO_PREFIX`, empty `PENDING_HEROES` once Ra'el is in, keep `WORN['lift:deckard']`; README line "Deckard (a fey-pact warlock)".
- **h23:balance**: the sim shows the kit well under plan 3.3 T7 / T10 on acts 1-2 (see "Numbers"): the cause is the AutoPlay / loadout
  (the 2-AP skills are learned late and AutoPlay prefers the 1-AP basic and Sweet Nothings), not a rule bug. Knobs, in order, from
  addendum section 15 (form cooldown, form +2, Marks, the fear half damage, Dread Dividend 4, HP 24); a design lever that is NOT in
  the addendum and would raise fear without AutoPlay (the basic frightening too) was deliberately left alone.
- **h23:seats / title**: nothing from this file.

## Numbers (sanity sims, normal, 30 seeds each; one run at a time)
- `party=deckard,betty,kiri,josiah` from 160300 stop=2 (final code): 26 of 30 runs won; 281 fights; form entry 48% of fights (regular 41%,
  elite 44%, boss 72%); form uptime 19% of his turns; fear applied per fight 0.19; flinches 0.03; Dread Dividend 0.07 fires and 0.2 HP a
  fight (the lift:deckard row); **allyHarm 0 in every fight**; 0 DD.warn lines.
- `party=deckard,betty,corelos,josiah` from 160400 stop=2 (earlier AutoPlay term): 21 of 30 won, form entry 31%, allyHarm 0, 0 DD.warn.
- Full campaign `deckard,betty,kiri,josiah` from 160500 (before the fear price): 12 of 30 runs won (40%), run-win share x1 of the median;
  form entry 55%, uptime 20%, Dividend 0.05 fires a fight.
- Targets T7 / T10 (form entry 65-95%, uptime 25-50%, 3-10 foes Frightened a fight, Dividend 0.5-1.2 fires) are NOT met: reported, not
  hidden. A fight is about 5.5 of his turns, the form is ready once a fight at best, and in acts 1-2 he mostly holds only his two
  starters plus the basic.

## DESIGN section 6 brief (h23)
(no deviation from the brief the contract pasted; the doubt, the form, fear and Dread Dividend read the same)

## READY
READY: hero-deckard

## Review (h23)
Adversarial review of the landed Deckard (run by the reviewer; code fixes with regression tests in `tests/content/hero_deckard.js`).
- **Fixed:** the forget warning of Drop the Smile read "Without it he has no fear and no buff" (the addendum's own text): next to the
  user's correction it can be read as "he has no fear" (fearless). Now: "His Dread form. Without it he has no buff and nothing frightens his
  foes." Pinned by the suite "review h23 - DD.AI.estimate is honest ...".
- **Probed and confirmed (3 new suites, 48 assertions):** an attack of opportunity and a wind-up (the Test Overlord's Meteor) on him deal 1 less
  in the form and about half from a Frightened foe / boss (real engine path, not a hand-made hit); previews equal the real hit at every
  level of the Courtesy Bolt, Wicked Glamour, Make an Example (also on an already Frightened foe) and Fairy Lights, form on and off;
  `DD.AI.estimate` of a Frightened foe's hit on him is half, unchanged on an ally, and equals the real hit with fear and the form together;
  Dread Dividend fires on a burn-tick death (any killer); a flinch blocked by an ally never touches the ally.
- **Combos** (`isolate=deckard,heroes/dorkhai,heroes/priscilla,heroes/corelos,heroes/zarathor`): 17 suites green, the Pest Control combo
  suite runs (fear never pays it; charm and confuse do).
- **Mutation:** FEAR_MULT 0.5 -> 0.6 and TAKEN -1 -> 0 fail 6 assertions in 3 suites (restored).
- **Sims (blocks 161000 / 161100, normal, stop=2, 30 seeds):** `deckard,dorkhai,priscilla,ellaria` 26/30 won; `deckard,corelos,zarathor,slate`
  (no healer) 16/30. 0 errors, 0 DD.warn, ALLY HARM 0 in every fight. Form entry 44% of fights, uptime 17%, fear applied 0.13-0.14 a fight,
  Dread Dividend 0.01-0.04 fires a fight: the same shortfall against T7 / T10 the owner reported (AutoPlay holds only the basic plus two
  starters in acts 1-2; the form buys +2 a basic shot and frightens nothing). A balance matter, not a rule bug.
- **Open for the lead (not changed):** (1) the flinch moves over plain tiles only, so "a flinch into lava or off a ledge" (the lead's brief and addendum
  section 4) never happens; the owner's reason is the no-ally-harm rule (a flinch setting off barrels and surges). Restoring it only for
  hazard tiles with no ally or object within 2 would be a small change in `plainStep`. (2) Shots read at 1280x720 only; the sprite is
  too small there to judge the antlers: look at the 24-seat campfire after both heroes register.

## QA fixer (content) - dk-1/2/4/5/6, V5
- dk-4/dk-1: descs (passive, status, Drop the Smile) now say "damaging skills (not the basic) Frighten every foe they damage" and Drop the Smile adds that Sweet Nothings and Fair Trade deal no damage. The starting kit (basic + Sweet Nothings) still frightens nobody: that is a design call left open (see report knownIssues), no balance number moved.
- dk-2: the fear log and the flinch log are keyed by unit id ("3 foes remember urgent appointments elsewhere."). dk-5: the Dividend heal is silent, his own "enjoys the moment" line is the one log line; the fear bark is dropped there (the DM's overkill bubble covered it). dk-6: tip 1 names Drop the Smile first.
- V5: "I'll remember it. Gently.", "list of favours", the decline hint says "pleased".
