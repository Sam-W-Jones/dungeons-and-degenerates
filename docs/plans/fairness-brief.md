# Queued: the big fairness balance pass (to be run by Opus when tokens reset)

User, Nov 29 2026 (verbatim): "I also think we should queue up a big balance pass, but we will let opus do it when tokens reset.
IN general, I find the game to feel a bit too unfair, even though it is winnable. The main offenders are: After act 1, every
enemy has ranged attacks and they are relentless - the party is halfway dead by the time they've approached, and enemies
always outrange the party (with the exception of Kiri). This is why the healers feel mandatory. Bosses do FAR too much damage
that is separate to their mechanics and instead is just multi-attack undodgeable aoe"

## The three complaints (what to measure first, then fix)
1. RANGED ENEMIES FROM ACT 2: nearly every enemy after act 1 has a ranged attack and uses it relentlessly; enemy ranges beat the
   heroes' (only Kiri outranges them). The party is "halfway dead by the time they've approached".
   Measure: per act, the share of enemy kinds / spawned units with a ranged skill; each enemy's range vs the heroes' range
   distribution (hero basics and skills); damage taken by the party BEFORE the first hero attack lands (sim: HP lost in rounds
   1-2 by act); how often enemies stay at range vs close in (AI style: kite / hold / approach).
   Levers (design, not numbers only): give act 2-4 enemy rosters real melee / brute / charger kinds and mixed ranges;
   shorten enemy ranges or add a closing cost (move-then-shoot only with a penalty; ranged units that must stand still to
   fire); cover / line-of-sight use; deploy distances and first-round initiative; telegraphs for ranged volleys.
2. HEALERS FEEL MANDATORY: a symptom of (1) and (3). Target: no-healer parties much closer to healer parties (the sim's
   healer-less rows: act-1 loss 30.8% at v3.3; no-healer shapes in docs/notes/balance.md). Do NOT lower the healers; lower the
   incoming damage that forces them (Ellaria stays untouched; the conditional-heal rules of memory healing-design stand).
3. BOSS DAMAGE IS MECHANIC-LESS: bosses deal "FAR too much" damage that is multi-attack, undodgeable AoE instead of their
   mechanics. Measure: per boss, the share of damage dealt by generic multi-attack / unavoidable AoE vs by its signature
   mechanics; damage per round vs party HP; how much can be dodged / blocked / interrupted. Levers: cut the generic damage,
   make the mechanics the main threat (telegraphed, avoidable, counterable), keep fights winnable by play rather than by HP.

## Constraints (standing)
- Difficulty targets (memory difficulty-targets): normal four-act about 25% - the fairness changes must move HOW the party loses
  (less attrition from unavoidable ranged and boss AoE) while re-tuning enemy HP / counts toward ~40%; casual may be easy;
  brutal 5-13%. Never lower a hero; Ellaria untouched (her parties are near the 52% stop-and-report line: report them).
- Heroes shipped through v3.4 (and v3.5 if Deckard / Ra'el ship first) keep their numbers; this is an ENEMY and BOSS pass:
  js/data/enemies*.js, bosses, balance.js rows, encounter compositions, AI styles. New enemy kinds need art / barks / tests
  (comedic names; desc == execute) - budget for that.
- Act 4 (Svammiel and the doors) has its own bands (docs/notes/balance.md); re-check them.
- Machine load: <= 3 agents, <= 2 headless Chromes; the user wants token efficiency. Run it on Opus. Start with a measurement
  workflow (read-only sims, one page at a time), show the user the numbers and the proposed redesign BEFORE building.
- Suggested shape: (a) measure (2-3 agents), (b) design (per act: enemy roster / range plan; per boss: damage-vs-mechanic
  plan) + a critic, (c) user check-in on the plan, (d) build per act and per boss with adversarial reviewers, (e) balance
  iterations on fresh seeds, (f) audit, QA, release gate.

## Addition (Dec 6 2026): progression and items must feel exciting - this widens the pass beyond enemies and bosses
User, Dec 6 2026 (verbatim): "I have some additional, thoughts for the big balance patch afterwards as well. In general, skill
progression feels quite flat and not exciting. For example, +1 damage on a skill is... meh, given how rarely characters level
up. Really skills should probably have 3 ranks or so, maybe 4, with the skill greatly levelling up in terms of functionality
with each iteration. Additionally, many items feel "meh", things like 5% damage scale poorly with low damage (5% of 5 damage
hits is meaningless); level ups and items should feel really cool - it is OK if some combinations are game-breaking, that is
the fun of roguelikes. The table of questionable blessings is fine"

What this means for the pass (lead's reading, confirm at the check-in):
4. SKILL RANKS: every skill gets 3 ranks (maybe 4), and each rank changes what the skill DOES (new rider, extra target,
   area, chain, a second effect, a cooldown change that changes play) - not "+1 damage". Rank-ups are rare, so each one must
   be felt. This touches all 25 heroes' skill rows (upgrades only - never weaker than today at any rank; Ellaria's kit only
   upward and only with the user's OK since she is the balance anchor). desc == execute at every rank.
5. ITEMS: rework the "meh" items - small percentages on small numbers (5% of a 5-damage hit) are invisible. Prefer flat,
   rule-changing or build-defining effects that read as cool; synergies that break the game are ALLOWED ("that is the fun of
   roguelikes"). Measure first: every item's real effect per fight in sims, flag the ones under a visible threshold.
6. KEEP: the Table of Questionable Blessings is fine as it is - do not rework it.
Consequence: the "heroes keep their numbers / ENEMY and BOSS pass" constraint below is superseded for skills and items -
heroes may be raised (never lowered). Stronger heroes and items mean enemies can be tuned up to hold the ~40% normal target.

## Addition (Dec 6 2026, later): two specific hero fixes for the same pass
User (verbatim): "There are a few minor things like Slate's grapple being meaningless (better just to kill the foe) and Pebbles
should create fire on the tile he finishes on with hot zoomies"
7. SLATE'S GRAPPLE (Hold Still -> Grappled, js/data/heroes/slate.js): holding a foe is worth less than just hitting it. Make
   the grab itself worth an AP and a turn: e.g. the held foe can't act or attack (not just can't move), takes extra damage
   from the whole party, works as a body shield / thrown weapon with real payoff, or grabbing deals the damage itself. Measure
   first: in sims, grab turns vs plain attack turns (damage and kills per AP). Upward only; keep the "It Is Not a Hug" heal
   within the one-conditional-self-heal rule.
8. PEBBLES' HOT ZOOMIES (peb_zoomies, js/data/heroes/pebbles.js): the fire trail should include the tile he ends on (today
   only tiles he leaves burn). He is fireproof and ending his turn on fire already pays him (passive Hot Dog), so this is a
   straight upgrade. Update the desc ("on every tile Pebbles leaves" -> include where he stops) and the tests.
"A few minor things like" - more may follow; collect them here.
9. SLATE'S THROWS ARE "FREE AIM" (user, Dec 6, verbatim): "In general I think slate's ability to throw and reposition foes
   should also be a "free aim" within range things so he can toss them into barrels, etc. The "line" is a bit limited".
   Today Personal Space (sla_personal_space) and Air Mail (sla_air_mail) aim with `straight: true` (a line from him), and
   Rock Bottom (sla_rock_bottom) also throws. Make his throws / repositions land on ANY tile within range (Manhattan or
   path range, still over units and low clutter), so he can drop foes into barrels, hazards, fire, chasms, onto other foes.
   Check: the landing-collision rules (barrel / object hits, a unit already there), the AI's and AutoPlay's tile choice, the
   aim preview, descs ("in a line" wording), tests. Get Over Here (a pull) may stay a line - ask if unsure.
10. RASMA (he/him - the user corrected a slip on Dec 6): his pooled four-act rate read 12.2% at v3.6 against 19.1% at v3.5.1
   (not driven by Dave Prime: 13.2% without him; within noise of the old reading, z about 1.5). Measure him in the first
   read-only pass and lift him if it holds.
