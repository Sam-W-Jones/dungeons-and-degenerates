# Dungeons and Degenerates — Game Design

> *"A tactical roguelike for people who should be doing their homework."*

An isometric, turn-based tactical roguelike. You draft a party of four "degenerates" — a fake D&D party built from the
player's real campaign characters — and drag them through **The Campaign**: three acts of branching encounters, each
ending in a boss, with **The Dungeon Master** himself as the final boss. Or so the players are told: V3 adds a secret
fourth act, *Under the Table*, that only shows itself once the DM falls (§3; a spoiler for anyone who has not reached
it, so nothing a player sees before then mentions it). Combat is tactical (v2: everyone acts in
rolled initiative order and enemies act without telegraphs; positioning, pushes, terrain, control and timing
matter). It is **not** D&D: no d20 to-hit rolls, no spell slots, no saving throws — the only d20 is initiative —
just clean, deterministic tactics with a little wild-magic chaos on top.

Technical contract: `docs/ARCHITECTURE.md`. This doc is the design intent + content guidance.

---------------------------------------------------------------------------------------------------------------------

## 1. Pillars
1. **Initiative and improvisation (v2).** Everyone rolls initiative and acts in turn order, heroes and monsters
   alike. Enemies act without warning (only bosses and a few other enemies wind up their biggest attacks), so you
   read the board — threat ranges, positioning, terrain — not a script. Fights are hard: no free Block, no Guard. Losing a hero
   should feel like *your* mistake. Bosses are puzzles with patterns, not damage sponges.
2. **Build your degenerates.** Slow, shared levels, 4 socketed skills (I → II → III upgrades, replacing to learn new
   ones), items, scars, random Blessings, Hype-powered signature moves. **Skills are simple; combinations are strong**
   — synergy between heroes is the fun.
3. **Comedy everywhere.** Skill names, barks, enemy names, items, events, narration, death screens — every surface
   gets a joke, but mechanics text stays crystal clear.
4. **One more run.** Short runs (~45–75 min), branching maps, random rewards, all 25 heroes from the first run (V3:
   Benedick joined the sixteen of v2; h19: Rasma, Biz and Phat Gus make twenty; h21: Priscilla and Master Dorkhai make
   twenty-two; h23: Deckard and Rai'el make twenty-four; h25: Dave Prime makes twenty-five; every count of heroes is read from the registry, so another hero breaks nothing).

## 2. Tone & comedy guide
- Voice: an affectionate roast of tabletop gaming. The narrator is **The DM** — snarky, sleep-deprived, secretly
  proud of the players, fudges dice, eats Cheetos, threatens "rocks fall" whenever annoyed.
- Comedy sources: tabletop in-jokes (rules lawyers, natural 1s, the bard seducing things, session zero, snacks,
  "I check for traps", murderhobos, the party splitting, the DM's pet NPC), character personality, puns,
  bureaucratic monsters (tax goblins, union kobolds, overdue-library liches), mundane problems in a fantasy world.
- Keep it PG-13. Mild innuendo OK; no slurs, no punching down, no real-world politics. The heroes (sixteen in v2,
  seventeen with V3's Benedick, twenty with h19's Rasma, Biz and Phat Gus, twenty-two with h21's Priscilla and Master
  Dorkhai, twenty-four with h23's Deckard and Rai'el, twenty-five with h25's Dave Prime) are the player's real campaign characters — roast them **affectionately**; never make them pathetic or
  mean-spirited.
- Pronouns are exact: **she/her** for Ellaria, Sparrow, Kiri and h21's **Priscilla**; **he/him** for everyone else
  (Zarathor, Syllamin, Professor Marbles, Marwyn, Josiah, Corelos, Slate, Mayor Buga, Betty, Basanos, Valdris, Hjalmar,
  Pebbles, V3's **Benedick**, h19's **Rasma**, **Biz** and **Phat Gus**, h21's **Master Dorkhai**, h23's **Deckard** and **Rai'el**, and h25's **Dave Prime**). Biz's two
  mechanical summons, **Hjalmarino** (a monkey) and **Spooder** (a spider), have no stated pronoun: "it", or no pronoun
  at all, never he or she. Priscilla's master has no name and no pronoun (and is not Master Dorkhai); write around it
  ("her master", always lower case). In Master Dorkhai's own texts an ally is "the ally" or "it", never he or she.
  Rai'el's flaming orb (a mechanical summon) has no stated pronoun: "it", or no pronoun at all, never he or she.
  Deckard's patron has no name and no pronoun (always "my patron"). In either h23 hero's own texts an ally or a foe is
  "an ally" / "a foe" / "it", never he or she. Rai'el is written with the straight apostrophe (U+0027) everywhere, and
  Pebbles's master is Rai'el's lower-case "master" (a capital Master names Master Dorkhai). Dave Prime's two one-shot
  skeleton summons, **Davimoto** and **Stepdave** (capital S), have no stated pronoun: "it", or no pronoun at all, never a
  gendered one (their own barks may say "I"). In Dave Prime's texts no sentence that names either summon carries a gendered
  pronoun, and an ally or a foe is "an ally" / "a foe" / "it". "Dave" is always capitalised; "prime" stays lower case
  unless it names him (a capital Prime names Dave Prime), and a line about him says "Dave" or "Prime"; the two summons'
  names do not name Dave Prime. How the Daves are related is never said. Lines that only get a hero's
  name from the engine (`{hero}`) use no pronoun for them.
- **Act 4's cast (V3; the user's answers)**: Svammiel **he**; the Gardener **it** (a machine); the League of Villainy's
  Kelek, Warduke, Zarak and Zargash **he**, Skylla **she**; Grand Magister Galbraith **he**; the Coven's Granny Gristle,
  Auntie Brine and Cousin Mildred **she**; the Rapping Goats (Herd Mentality) Billy Bleatz, Lil' Kid, DJ Turnip and
  the bear lyricist Ursa Verse, the Paw-et Laureate **he**; the act-3 DM **he**. Galbraith and the hags speak in first
  person or by name; every named villain def sets its `pronoun` so the engine's rule texts get it right.
- **Svammiel's voice vs the DM's**: the DM narrates (snarky, sleep-deprived, secretly proud of the players; in act 4
  demoted and whispering counters from the kids' table: `DM (whispering): "…"`). Svammiel is the DM's DM: loud, smug,
  ALL-CAPS when he is pleased with himself, cheats out loud "for no reason" (every cheat states its exact effect and a
  "Reason:" that is never a reason), heckles a hero's proudest quirk and never a permanent death. **Zarak** is an orc
  everyone (Svammiel included) calls a dwarf, and he furiously insists he's an orc. The Rapping Goats' bars are
  original (no real lyrics or artists) and aim at the party's quirks in battle-rap form (call and response, finishing
  each other's bars, the hype man, the mic drop), never at fur colour, never in dialect or a coded costume; Betty (a
  goatfolk warrior) gets the goat-on-goat gag.
- Mechanics text is plain and exact ("Deal 8 fire damage. Push 2."). Jokes go in names, `flavor`, barks and narration.
- Lines are short. Barks ≤ 70 characters. Flavor ≤ 120. Event text 2–5 sentences.

## 3. Run structure & meta progression
- **Party select**: choose 4 of the 25 heroes + difficulty (Casual / Normal / Brutal). "Roll for Party" randomizes.
- **Starting kit**: every run starts with a Bucket of Ice Water in the pockets (`DD.Balance.start`: a revive for a
  downed ally). There is no generic starting heal (the user, Nov 12, D9): sustain comes from the heroes themselves (§6).
- **Acts** (three regular acts, then V3's secret fourth below): each regular act is a branching map of 7 rows + a boss
  row. Node types: ⚔ Combat, 💀 Elite, ❓ Event, 🛒 Shop, 🍺 Tavern, 💰 Treasure, 👑 Boss (act 4 adds 😈 Mini-boss).
  Row 0 is always combat; row 6 is always taverns (rest before the boss);
  elites only from row 2; two shops per act map (a few maps only have room for one), at most one per row. Moving is
  always forward along links.
  - Act 1 — *The Leaky Flagon's Basement* (cellar, sewers, goblin warrens).
  - Act 2 — *The Hauntwood & the Necromancy Academy (Accredited)* (forest, graveyard, haunted library).
  - Act 3 — *Behind the DM Screen* (hellscape, dragon hoard, the DM's actual table).
  - **Act IV — *Under the Table*** (V3, the user's request; a secret until reached). Beating the act-3 DM no longer ends
    the run (always, as a twist): as he concedes ("Fine. FINE. You win. Same time next—"), **Svammiel**, the winged
    demon who is the dungeon's "floor boss" and the DM's own DM, bursts up through the table: "You thought this was
    over? I, SVAMMIEL, CONTROL ALL." The DM's loot is paid, the act-clear heal lands, the Twist panel lists the cast,
    and act 4 begins. **Every act-4 fight is a mini-boss**: the map is a **gauntlet** of doors, one per mini-boss
    (five today: the Gardener, the League of Villainy, Grand Magister Galbraith, the Coven, the Rapping Goats; the
    count is the registry's, §9), which the party beats **in any order it chooses**, with a stop between fights (a
    tavern, a shop and an event to pick from; the lobby has a shop and an event, the last stop a tavern and a shop),
    then **Svammiel** himself. A won door is sealed; losing a door ends the run like any boss fight. Svammiel heckles
    the start of every act-4 fight (a short cameo with one small, announced cheat) and pops in now and then; he cheats
    blatantly and for no reason, always out loud and always answerable. A full campaign win now needs his defeat; a
    normal four-act campaign should be won about 25% of the time (the user's answer).
  - **Ship dark**: act 4 is built while the campaign still has three acts (`DD.Balance.campaign.acts`, read through
    `DD.finalAct()`); the integrator flips it to four last. Until a player first reaches it (the twist sets the
    `seen.bosses.svammiel` gate), the title, party select, tips, the Hall's codex and the README keep saying three
    acts: the lie is the setup. Benedick is not a secret: he is an ordinary hero from the start.
  - **Act-4 progression** (V3): one hero levels up per won fight as everywhere (a party meets Svammiel around level 6);
    each door pays mini-boss gold (the boss row × the encounter's `goldMult`) and guarantees a rare item (never a
    legendary); act-4 shops charge "Svammiel's markup" (×1.25) and sell **Bribe the Floor Boss** (Svammiel skips his
    cheat in your next fight). Act-4 events never start a fight.
- **After combat**: gold, **one hero levels up** (below), then **pick 1 of 3 rewards** (item / skill tome for a hero /
  consumable / gold pile / skill upgrade). Elites always offer a rare item; bosses a legendary.
- **Leveling is slow and shared (v2, user request).** There is no XP. After every won fight exactly **one** living
  hero gains a level. The rotation is fair and random: the hero is drawn at random from those with the **lowest**
  level, so every hero reaches level N before anyone reaches N+1 (a party of 4 each levels about once per 4 fights).
  The rewards screen announces who it is ("The DM rolls a d4... Marwyn levels up!"). Events/treasures that "grant
  experience" grant extra level-ups through the same rotation (or to a named hero). Recruits join at the party's
  lowest level. Dead heroes are skipped. Max level 10 (a long run ends around level 5–6).
- **Level-ups**: +HP growth, a **roll on the Table of Questionable Blessings** (random passive, see
  §7.1), then choose 1 of 3: *learn a new skill* (from that hero's pool), *upgrade a socketed skill* (+1 level,
  max III) or a *perk* (+4 max HP / +5% damage / +1 move once at L5+).
  Heroes socket **4 skills max**: learning a 5th forces you to **replace** one (the replaced skill is forgotten —
  "Professor Marbles forgot it. He forgets things.") or skip. Heroes also hold **4 random passives max** (§7.1),
  on top of their own built-in passive.
- **Shop** (*Ye Olde Overpriced Shoppe*): 3 items, 2 skill tomes, 2 consumables, services (heal 30%, remove a scar).
- **Tavern**: choose one — *Rest* (heal 35% max HP, remove 1 scar), *Train* (upgrade one skill), or *Recruit*
  (swap a party member — dead or alive — for any hero not in the party; recruits join at the lowest level among the
  heroes who stay).
- **Death**: a downed hero revives after combat at 1 HP with a **Scar** (comedic permanent debuff, e.g.
  "Trick Knee: −1 move", "Bruised Ego: −5% damage"). The **third** down in a run kills them permanently
  ("written out of the campaign"). All heroes downed in combat = **TPK** → game over.
- **Unlocks (v2, user request): all 25 heroes are available from the start** (V3's Benedick, h19's Rasma, Biz and
  Phat Gus, h21's Priscilla and Master Dorkhai, h23's Deckard and Rai'el and h25's Dave Prime included) — every hero def has `unlock: null`.
  The unlock machinery (`unlock: { act }` / `{ boss }`, DD.Meta unlock lists, the act-clear unlock banner, the
  "I'm the DM's Favorite" toggle) stays in the code for possible future use but unlocks nothing today.
  (Previously: Josiah after Act 1, Sparrow after Act 2, Corelos after the DM, Mayor Buga after Grimble, Slate after
  Lich-tenstein.)
- Hall of Fame: records (runs, wins, best act, kills, deaths), every hero's campaign record, the enemy codex, the
  Table of Questionable Blessings (entries never rolled show as ???) and past runs. V3, once act 4 has been seen: an
  Act IV codex group, "Campaigns won (of which classic: N)" (a v2 win is "Won (classic, 3 acts)"), "The DM defeated",
  "Floor bosses beaten", and act-4 runs in the history ("Act IV · N / M floor bosses", M = that run's door count).

## 4. Combat
### 4.1 Flow — initiative and individual turns (v2, user request)
1. **Deployment** — heroes may swap and reposition freely in the green start zone.
2. **Roll for initiative!** Every hero and enemy rolls **d20 + its initiative modifier** (`init`; heroes and enemies
   each have one — quick faeries and goblins high, golems and gelatinous cubes low). Ties: higher modifier, then
   heroes, then a coin flip. The order is shown on the **initiative tracker** and stays fixed for the fight (a
   dramatic dice moment + DM line). Units that join later (reinforcements, enemy summons) roll on arrival and act
   from the next round. Hero summons (corgis, the raven, imps, ducks) act during their owner's turn.
3. **Rounds** — every unit takes one turn in initiative order; when the last one is done a new round starts
   (round-based effects, surfaces, reinforcements and "survive N rounds" count rounds).
   - **Hero turn**: that hero (and its summons) gets 3 AP — move, skills, consumables, interactions — then End
     Turn. **Unused AP is lost: there is no Guard.**
   - **Enemy turn**: the enemy decides and acts at once (move + attack). **No telegraphs** — read the board: the
     inspect panel shows each enemy's move, reach and abilities, and a hold-to-show **threat shading** marks every
     tile enemies could hit before your hero's next turn.
   - **Wind-ups (bosses and a few other enemies)**: a boss's few biggest attacks, at most one signature move per elite
     and (v3.7) one move of a few act 2-3 normal enemies (§8), announce themselves when it begins them (banner, marked tiles, ⏳) and land at the start of its next turn —
     your window to dodge, shove, stun or work the puzzle. The marked tiles always show where it will really land.
     Dazzle or Confuse its owner and the wind-up goes off course (1 tile off, or a quarter turn, rolled once when the
     status lands): the marked tiles move only if the Dazzle or Confuse lasts until the wind-up lands; one that wears
     off first leaves them where they were (the inspect panel: "✨ Dazzled, but it wears off before this lands: it hits
     the tiles marked now.").
4. **Block** only comes from skills (and a few items/passives used mid-fight). Nobody starts a fight with Block;
   Block lasts until the start of its owner's next turn.

Positioning still matters: enemies act from where they stand, so pushing a goblin out of reach, rooting the
charger, stunning the caster before its turn or killing the archer first all change what happens next. And since
walking away from a melee fighter provokes an **attack of opportunity** (§4.2) and enemies weigh that cost, melee
heroes **hold the line**: a goblin next to the barbarian keeps swinging at the barbarian instead of strolling past him
to the wizard.

### 4.2 Actions
- **Move** (1 AP): up to `mov` path cost. Several moves per turn are allowed if AP remains.
- **Moving through allies** (v2, user request: heroes got "congested when terrain is around"; the user is fine with
  both sides doing it). Every unit walks **through its own side** — heroes and their summons through heroes, monsters
  through monsters — but **never through a foe**, and **never ends a move on an occupied tile**. The tiles it crosses
  count as usual (path cost, climbing, hazards, plates, webs; an attack of opportunity on the way is aimed at
  the walker, never the friend). In move mode the range runs through allies, the path preview passes over them and a
  click on a reachable tile behind a hero's sprite moves there.
- **Swap places** (v2, user request: "Yes, add swap"). A hero or a hero-side summon can, **as its move**, swap places
  with an **adjacent ally** on the heroes' side: the AP of one move (a Confused hero pays 2); the ally pays nothing and
  keeps its own turn. Both must be able to stand on the other's tile (terrain, objects, the climbing rule both ways,
  the step within the mover's move). Not with a **downed** ally (that is Help Up), a stunned / asleep / frozen, rooted /
  held or immovable one, nor when the mover is rooted, stunned or out of AP. **Enemies never swap.** The mover
  **provokes attacks of opportunity as if it walked the step** (one that downs, stuns, roots or moves it cancels the
  swap; the move is spent); the displaced ally provokes nothing. Both feel their new tiles (flyers excepted); Bleed and
  on-move effects are the mover's only. While a move is aimed, hover an adjacent ally (⇄) for "⇄ Swap with <name>" and
  click to swap; outside move aiming a click on an ally still selects it. Undo (Z) works as for a move.
- **Immovable units** (lead decision D2). **Immovable units can start a swap but can't be swapped**: a swap Slate
  starts is his own move (he steps onto the ally's tile, the ally takes his), but nobody can move him — pushes, pulls
  and an ally's swap all fail. The refusal reads "Slate is immovable: he can start a swap, you can't move him." Allies
  still walk through him. The same rule holds for every immovable hero-side unit (Ellaria as the Absolute Unit;
  nobody can swap with Zarathor's Statue of Me either).
- **Basic attack** (usually 1 AP) — always available, themed per hero.
- **4 socketed skills** (1–3 AP, cooldowns, some HP costs).
- **Signature** (100 Hype + AP) — one dramatic, comedic ultimate per hero.
- **Consumables** (1 AP, party inventory of 3). **Interact** (levers, chests, fountains: usually 1 AP).
  **Help Up** a downed adjacent ally (2 AP → revive at 25% HP).
- **Heals bring the downed back up** (v2, user request). A single-target heal (a skill or a consumable: Mostly Medicine,
  Carrot Toss, a Red Drink…) can be **aimed at a downed ally**: it gets back on its feet with the healed amount as HP
  (after healing bonuses; at least 1, at most its max HP), with 0 AP, and acts on its own initiative slot as usual (if
  its slot already passed this round, next round). The preview shows "UP! 7 HP". Area heals, regeneration, lifesteal,
  passives, Blessings and round-end heals don't revive anyone — you have to mean it. Help Up and revive skills
  (Smelling Salts) work as before.
- **Shoot the barrel** (v2, user request). Any single-target damage skill — basic attacks and consumables thrown at a
  foe included — can be **aimed at a volatile object** (an explosive barrel, Mayor Buga's Pork Barrel) within its
  normal range and line of sight: it **detonates** outright, and the blast is yours (kills, Hype, gold). It costs the
  skill's AP and cooldown; the skill's own riders don't happen (there is nothing to poison). The preview shows the
  whole blast. The enemies never do this on purpose — barrels are a hero tool. Adjacent heroes can still Smash
  objective objects.
- **Break things** (v2, user request: "objects should be targetable to break them"; lead decision D1). **Any
  single-target damage skill can break it**: every single-target skill that deals damage — attack or spell, a hero's or
  a hero-side summon's, basic attacks and thrown consumables included — can be aimed at a **breakable object** (one with
  HP: crates, barrels, kegs, totems, Spore Pods, Strike Funds, bone piles, filing cabinets, Restricted Section
  shelves…) in range and line of sight, on a tile nobody stands on. It deals its **listed damage** (the number on the
  card, with Weak, Inspired and item damage bonuses; no high ground, Empowered not spent) and the object **breaks at 0
  HP** with everything that comes with it (smoke, oil, spores, gold, a puzzle step, an objective), credited to the
  attacker. Volatile objects still detonate outright. The preview reads "Break: Crate − 4 damage, 2 HP left" / "… —
  breaks!". A few skills opt out because the grab, the throw, the dash or the gold is the point (`target.objects: false`;
  their tooltips have no 🔨 line): Fetch!, Throw Money At It, Pounce, Arrow from Beyond, Vein Glory, Head Over Heels,
  The Inevitable, and Slate's Hold Still, Rock Bottom and Stress Ball.
- **No riders on objects** (lead decision D4). On an object a skill deals its damage and nothing else: no statuses,
  pulls or pushes, lifesteal, stolen gold or heals, and no item, status or passive riders either (the Electric Lute's
  water shock, the Echo Chamber Blessing's second hit, on-hit statuses). What counts the use itself does not change:
  AP, cooldowns, charges and Hype for using a skill still count (so do Phat Gus's acorns: an eater aimed at a crate
  still eats, with no stress eating). Previews and AutoPlay's dry runs match.
- **Stealth and objects** (lead decision D3). Attacking an object ends Stealth exactly as attacking a unit does (the
  same exceptions: hazards, surfaces, bumps, falls, explosions and Thorns don't count as attacking). Whacking a crate
  is not subtle.
- **Not targets**: objects that say `targetable: false` — the DM's laminated screen panels (Smash them from next to
  them, or blast them), Rocky the Pet Rock — and whatever the party protects (the Last Keg, the Coffee Machine, the
  Snack Bowl); explosions, bumps and throws still hit them (attacks aimed at a tile — the Family Hammer, Hard Pass —
  leave them alone too). Enemies never aim at objects on purpose (only their own scripts do: hounds chewing the Snack
  Bowl).
- **No Guard** (v2): unused AP is simply lost.
- **Attacks of opportunity** (v2, user request: melee should be able to hold the line). When a unit uses a **Move**
  action and leaves a tile next to an opposing unit that has a **melee basic attack**, that unit makes **one free
  basic attack** on it as it leaves ("Attack of opportunity!"): heroes with their basic attack if it is melee (range
  1), enemies and summons with their first ready melee skill; normal damage rules, no AP, no cooldown. It works both
  ways (heroes punish enemies that walk away from them, on the enemy's turn).
  - Each unit makes **at most one per round**. Stunned / asleep / frozen / polymorphed / downed units can't, nor can
    Dazzled or Confused enemies, nor an enemy taunted by someone else (it only strikes its taunter).
  - **Never provoke**: pushes, pulls, knockbacks, teleports, swapping skills (The Ol' Switcheroo), throws, jumps, and
    skill-based dashes, charges and leaps — that is what makes mobility skills valuable — plus deployment swaps.
    Stealthed units slip away. The **swap move** is a step: its mover provokes like a walker; the ally it displaces
    doesn't.
  - If the hit downs, stuns, puts to sleep, freezes, roots or moves the mover, **its walk ends there**. Several
    adjacent foes each strike once (each step off a tile next to a foe leaves its reach; with 4-way adjacency every
    step off such a tile does).
  - Paths avoid provoking when a route within the move exists; the move preview shows "⚔ provokes N" with who and
    how hard. A move that provoked can't be undone.
  - Content can opt in: "can't be opportunity-attacked" (mover), "never makes them" (attacker), "+N damage on attacks
    of opportunity" (hooks `modifyOpportunity` / `onOpportunityAttack`, flags `noProvoke` / `noOpportunity`).
  - The fine print: a **melee** skill reaches 1 tile at most and is never tagged `ranged` (an area skill counts only if
    it is tagged `melee`), so Josiah's 2-tile cane and every archer never strike walkers. Nobody on the heroes' side
    strikes a **charmed** enemy (it is on loan). The strike is aimed at the mover even while it passes over a friend's
    tile, and a mover downed there is moved off onto a free tile. A fight rule's opportunity hooks run once per attack.
    Between two routes of the same length, the walk takes the less harmful one.
- **Deployment**: before initiative is rolled, heroes may be freely swapped within the green start zone.
- **Undo move**: the current hero's last move (or swap) can be undone if nothing else happened since (not one that
  provoked an attack of opportunity).

### 4.3 Battlefield
- **Elevation** 0–4. Climbing costs +1 per level, max +1 per step (Professor Marbles hops +2; flyers ignore).
  Attacking from higher ground: **+25% damage**. Tall terrain blocks line of sight. (v3.7) An enemy wind-up lands the
  number its marked tiles show, from high ground too: no +25% on a landing.
- **Terrain**: floors per theme · walls · water (cost 2, makes Wet, puts out Burn) · deep water · mud (cost 2) ·
  ice (pushed units slide 1 extra) · lava (8 fire damage + Burn on entry) · pits (pushed non-boss enemies die
  instantly — "YEET"; heroes/bosses take 25% max HP and climb out) · rubble.
- **Objects**: crates/barrels (destructible cover: any single-target damage skill can break one, §4.2 "Break things"),
  explosive barrels (fire explosion r1; aim any single-target damage skill at one to set it off, §4.2), pillars/trees/rocks
  (block movement + LOS), bushes, spikes (damage on entry), pressure plates, levers (puzzle wiring), chests
  (interact: bonus loot), fountains (interact: heal), braziers (knock over → fire), totems (objective targets),
  bookshelves, mirrors (boss puzzle), giant dice (DM table).
- **Surfaces** (temporary tile layers): fire, poison, water, oil, ice, blood, web (root on entry), steam/smoke
  (block LOS), holy ground (heals heroes), cheeto dust (DM table, comedic slow).
- **Elements**: fire ignites oil, evaporates water into steam, burns webs, melts ice, detonates barrels; frost
  freezes water; lightning electrifies whole water bodies (damage + stun everyone standing in them); water
  extinguishes fire and cools lava to stone. Push enemies into hazards — **environmental kills** grant big Hype.
- **Flyers ignore the floor** (v2, user request). A flying unit (by nature — Syllamin, Onyx the raven, the imp, wisps, the
  Beholder, the Lich — or thanks to an item, a Blessing or a status) ignores **everything on the floor, good and bad**:
  terrain effects (lava, water, ice slides, mud…), surfaces (fire, poison, oil, ice, water, blood, webs, holy ground,
  live current, cheeto dust, every trail and crumb a hero leaves), ground objects and traps (bear traps, runes, banana
  peels — and **a flyer never presses a pressure plate**), anything that ticks for "standing in it", and the
  floor's element reactions (a lit oil slick doesn't burn the flyer above it). What still hits a flyer: attacks and
  spells aimed at it or its area, an explosion's blast, auras around a unit, and **clouds and gases** (steam, smoke,
  Plague Miasma). Previews, enemy paths and AutoPlay know it (no fire warning for a flyer), and in the same way a
  hazard that can't hurt a unit isn't one for it (Pebbles strolls through fire; poison-proof slimes cross poison).
  Puzzles stay solvable by walkers.
- **Loot is not a floor effect** (Nov 5 design call). Picking something up is a choice, not the floor happening to
  you, so a flyer still swoops down for the money: loot objects (gold piles, a dragon's Hoard Piles) are pocketed by
  whoever enters their tile, flying or not — a hero (or a hero's summon: Onyx has never once resisted a gold pile)
  flying over one pockets it, with everything that comes with it (fly off with the dragon's gold and it calls you a
  Thief). Everything else on the floor stays below a flyer. Both are flagged `loot`: Syllamin, Onyx or anyone holding
  the Bundle of Party Balloons who flies over a Hoard Pile pockets it ("Flyers swoop down for it too: gold is not a
  floor effect, it is a lifestyle."), and AutoPlay values it for flyers too.

### 4.4 Status semantics (normative; `js/data/statuses.js`)
| id | Effect |
|---|---|
| burn | End of its turn: take `stacks` fire damage, then stacks −1. Removed by water/Wet. |
| poison | Start of its turn: take `stacks` poison damage (ignores Block), then stacks −1. |
| bleed | Each move action or forced movement (push/pull): take `stacks` damage and leave blood. Stacks −1 at its turn end. |
| stun | Loses its next turn (heroes: 0 AP) and any wind-up it was charging is interrupted. Removed at the end of that turn. `stunImmune` ignores. |
| root | Can't take move actions (can still be pushed). |
| weak | Deals 25% less damage. |
| vulnerable | Takes 25% more damage. |
| taunt | (enemy) On its next turn it must attack the taunter if it can (no other attacks). (hero) −50% damage vs anyone but the taunter. |
| haste | Heroes/summons +1 AP at turn start; enemies +2 move. |
| slow | Heroes/summons −1 AP (min 1); enemies −2 move (min 1). |
| regen | Start of its turn: heal `stacks`. |
| stealth | Can't be targeted by enemy single-target skills; AI ignores it. Broken when it deals damage or attacks an object (D3). |
| marked | The next damage it takes is increased by `stacks`; then removed. |
| dazzled | (enemy) Its attacks land 1 tile off in a random direction. (hero) −1 max range. |
| confused | (enemy) Its attacks turn a random quarter turn (may hit friends). (hero) Moving costs 2 AP. |
| charmed | (enemy) On its next turn it fights for the other side. (hero) Can't damage the charmer; −1 AP. |
| inspired | Deals 25% more damage. |
| wet | Can't Burn; takes +50% lightning damage; frost makes it Frozen. |
| silenced | Can't use `kind: 'spell'` skills; a spell wind-up fizzles. |
| sleep | Like stun, but wakes when damaged. |
| invulnerable | Takes no damage. |
| frozen | Like stun; takes +50% physical damage; fire damage thaws it. |
| thorns | When an adjacent attacker damages it, deal `stacks` damage back. |
| empowered | Its next damaging skill deals +50% (consumed). |
| sheep | Polymorphed: can only move (mov 2), no skills; interrupts wind-ups. "Baa." |

v2 (initiative, no telegraphs): durations count the **owner's own turns** — `turns` ticks at the end of the
owner's turn, so a debuff with `turns: 1` applied to an enemy covers that enemy's next turn, and a hero buff with
`turns: 1` lasts until the end of that hero's next turn. So stun / sleep / frozen = it skips its next turn; taunt,
dazzled, confused, charmed and silenced cover its next turn; sheep = it can only move. Enemies keep no plans between
turns (no telegraphs): only wind-ups (bosses and a few other enemies) wait, and a stun, sleep, freeze or sheep interrupts them.

### 4.5 Hype & signatures
Party Hype 0–100 (starts at 0 + items). +8 per kill, +20 per environmental kill, +4 when one hero skill hits 2+
foes; passives add more (Syllamin, Marwyn). A signature costs 100 Hype — roughly one per fight if you play well.
Signatures should feel like a set-piece: banner text, big FX, a bark.

### 4.6 Objectives
Kill all (default) · Kill the boss · Survive N rounds · Destroy N objects (e.g. summoning totems: Smash them, or aim
any single-target damage skill at them, §4.2 "Break things") · Protect an object (e.g. "Protect the Last Keg": the party's
attacks are never aimed at it, its blasts are not so polite) · Custom (boss puzzles). Optional chests on the map give
bonus loot.

### 4.7 Quests
**Quests (v3.4).** Two heroes deal in quests, through one quest system and one quest tracker (right side, under the
combat log). *Sidequests* are Priscilla's own: at the start of every fight a paper bird brings her one errand from her
absent master; the wanted things appear on the board as specimens where qualifying foes die, objects break or her master
marked the floor, and she collects them on or next to her, by defeating the foe herself, or with her skills. Finishing
earns HER a Gold Star (+1 AP now and at the start of each of her later turns) and a heal; missing it costs nothing but a
red-ink "See me.". *Jobs* are Master Dorkhai's: he GIVES them to allies (a WANTED foe, a day's work, pest control, an
escort); every job comes down at the start of his next turn, and the ally that finishes it earns a Guild Seal (+1 damage,
2 once he is level 5, with every hit for the rest of the fight); a job that fails costs nothing, and its skill is ready
again. A summon's work counts for its owner's job; summons never hold a quest. Priscilla can hold her sidequest and one
of his jobs at once: one deed can count for both, and the two rewards stack. Quest rewards last the rest of the fight,
can be dispelled like any buff and are lost when the hero goes down.

## 5. Numbers & balance targets
| | Act 1 | Act 2 | Act 3 |
|---|---|---|---|
| Minion HP / hit | 6–9 / 2–4 | 10–14 / 4–6 | 14–18 / 6–8 |
| Normal HP / hit | 12–20 / 4–6 | 20–30 / 6–8 | 28–40 / 8–11 |
| Elite HP / hit | 45–70 / 7–10 | 80–110 / 10–13 | 120–150 / 12–16 |
| Boss HP / hit / big wind-up | 150–200 / 8–12 / 18–25 | 260–320 / 10–14 / 22–30 | 420–520 (phases) / 12–16 / 25–35 |
| Enemies per normal fight | 3–5 | 4–6 | 4–6 |

**Act 4 (V3, *Under the Table*: every fight a mini-boss; plan §3.0.5).** Mini-bosses may wind up like bosses; regular
enemies never telegraph.
| | Act 4 |
|---|---|
| Minion HP / hit (vines, imps) | 18–20 / 6–7 |
| Squad member HP / hit (the League, the Coven, the Rapping Goats: elites) | 60–115 / 7–11, at most one wind-up each (v3.7 *Fair Fights*: the squads' at-once hits sit under the band on purpose, 3–7, and their wind-ups and rules carry them; the Coven's Hex Thread 14 is a positional rule above it, snapping only on lines the party saw a turn ahead. v3.7 doors fix: no squad wind-up takes a full-HP act-4 hero to 0 on its own, and Bar None and a full Theme Song stay under ~60% of one at a ×1.2 row) |
| Squad total HP | 320–365 (the Coven 320; the League 365 + two revivals; the goats 285 + the bear 110) |
| Solo mini-boss HP / hit / big wind-up (the Gardener, Galbraith) | 300–340 (+ a puzzle) / 10–14 (v3.7: Galbraith's ray a 9 cantrip) / 20–26 (v3.7: Galbraith's Chain Lightning an 18 wind-up) |
| Final boss HP / hit / wind-up (Svammiel) | 360 (3 phases) / 3–10 (v3.7: Pitchfork 6, Wing Buffet 3, Natural Twenty 10 as a snap cheat) / the honest d20 (half a d20, 0–10, announced a turn ahead), Hellfire Rain 26, plus floor drops (a fall costs a hero 30% of max HP) |
| Party level at the fight | about 4.7 at the first door, +0.25 a door; about 6 at Svammiel (one level-up per won fight) |
| Targets (normal, campaign sims) | the plan's bands: each door 91–95%, Svammiel 80–85%, a four-act campaign about 25% (the user's answer); against the shipped 3-act rate the last one asks for easier doors (`docs/notes/v3-contract.md` P6: open for the lead) |

- v2 note: the enemy numbers in the table above predate initiative order, the removal of Guard and the slower
  leveling; the v2 balance passes kept the content numbers and tuned whole fights with the balance rows below (the
  user's ask: "hard but fair", a well-played party beats the first boss about 60-70% of the time).
- The bosses' content numbers as shipped in v2 (§9; their notes list the knobs; the balance rows below scale them in
  a campaign; acts 1-2 as v3.7 "Fair Fights" re-cut them, most of their damage moved into wind-ups): **Grimble** 160
  HP, two turns a round, hits of 2–7 (Garnish Wages takes 20 gold for its 4), wind-ups: the Audit 29 (+ Ill-Gotten
  Gains, up to +8) and the Rubber Stamp 16 · **the Rat King** 200 HP, two turns a round, hits of 1–3, wind-ups 16–20
  plus his swarm (up to +6; they also collapse the floor, flush the channel or bring the gavel down on a 3x3) ·
  **Lich-tenstein** 380 HP, a 4 notice every other turn, wind-ups 17–35 plus Late Fees (+1 damage each, at most 12) ·
  **Dr. Iris** 220 HP, hits of 5–9 (her gaze, her cone), wind-ups 14 (Disintegrate 32) · **the Dungeon Master**
  **400 HP**, Fudged Rolls of 7 (v3.7; behind the screen his roll is a 20-damage wind-up a falling panel spoils), a
  Plot Hook 4, Get Off My Table 4, wind-ups 33–36 and the phase-3 doom (75); one action and one wind-up a turn, two
  actions a turn in phase 3.
- **Balance rows** (`js/data/balance.js`, `DD.Balance`; measured with the whole-campaign sims, `docs/notes/balance.md`).
  Each multiplies the content numbers on top of the others:
  - Act 1 (`act[1]`): regular fights ×1.15 HP / ×1.3 damage, elites ×1.05 HP / ×1.2 damage, bosses ×0.9 HP / ×1.35
    damage. Acts 2 and 3 have no act rows.
  - Single encounters (`encounters`): the Rat King ×0.9 HP, damage unchanged (balance audit, Nov 14: with act 1's boss
    row he has 162 HP in a campaign (v3.7: 200 content HP, was 150 → 122); Grimble 144); Lich-tenstein ×1.3 HP / ×1.5 damage, Dr. Iris ×1.1 HP / ×1.45
    damage, the Dungeon Master ×1.35 HP / ×1.6 damage (damage-heavy rows: at ×1 a campaign party won them 95-100%;
    the Lich's row scales his notices and wind-ups, his Late Fees stay flat; finish run, Nov 14: his fees stop at 12 and his row
    went from ×1.25 to ×1.3 HP to keep him where he was; Dr. Iris went from ×1.2 to ×1.1 HP with her closing time
    moved from round 14 to round 10, so her fights stop being 13-round dodge-slogs at the same win rate).
  - Act 4 (V3, as landed after the balance audit, Nov 17; Svammiel re-fit by the conditional-healing pass, Nov 18):
    `act[4]` ×1.3 damage, HP ×1, for every act-4 fight; on top of it each door's own row (`encounters`): the Gardener
    ×0.75 HP / ×1.45 damage, the League ×1.05 damage, Galbraith ×0.95 damage, the Coven ×0.9 damage, the Rapping Goats
    ×0.8 HP with no damage row (×1: the Radio Edit is paid back on their own row; their 285 HP read 228 in a campaign,
    the bear's 110 read 88), and Svammiel ×1.15 HP / ×1.5 damage (×1.95 damage in all with `act[4]`; his 360 HP read
    414 in a campaign; Nov 18: the 16 heroes' conditional heals had put him at ~91% and the campaign at ~33%, and his
    damage barely moved him: ×1.3 → ×1.5 damage read 91 → 90%, ×1.15 HP 80%). No order scaling
    (`gauntlet.hpPerBeaten` / `dmgPerBeaten` 0: the door order stays a free choice).
  - Difficulty (`difficulty`, `extraEnemies`): Casual ×0.8 HP / ×0.8 damage · Normal ×1 · Brutal ×1.15 HP / ×1.05
    damage, plus one extra enemy in every regular fight.
  - Where that lands (the balance audit, normal unless stated): the act 1 bosses are won ~70%, the campaign ~33%
    (casual ~77-80%, brutal ~10%). With act 4, the 16 heroes' conditional heals and Svammiel's re-fit row (Nov 18,
    `docs/notes/balance.md` "Conditional healing pass"): the four-act campaign ~25%, Svammiel ~80%, the doors 96-100%
    (casual ~74%, brutal ~9%).
- Heroes L1: HP 20–36, AP 3, move 3–5 (V3's Benedick: move 2 on purpose, the slowest hero, with armor 2; his
  Dragonsnail flies with +3 move), initiative modifier −2..+4. Growth +3–5 HP/level. With one level-up per won
  fight (v2) a party is about level 2 at the Act 1 boss, 3–4 at the Act 2 boss and 5 at the DM.
- Hero basic attack 4–6. Skill (L1): single target 7–10 for 2 AP, AoE 4–6 per target for 2 AP, cooldown 1–3.
  Level II ≈ +25%, level III ≈ +50% or one added rider. Signature: 15–25 damage or a game-changing effect.
- h19's three outside these bands on purpose (level I; their notes carry the reasons): Biz's basic, *Rivet Gun*, deals
  3, below the basic band (he is weak in a straight fight: his robots fight for him), and Biz is complexity 3 (the
  second after Benedick: three bodies a turn); Rasma's initiative −1 sits on a melee hero (his manners: "after you").
  The above-band hits are each priced by their own resource: Biz's *Big Red Button* deals 8 to each foe next to one of
  his robots for 1 AP, once a fight and at the cost of that robot (it is scrapped); Phat Gus's *The Hollow Hungers*
  deals 12 (and Roots) for 2 AP and 2 acorns, and his *All You Can Eat* 3 per acorn eaten to each adjacent foe (9 with
  full cheeks) for 2 AP and every acorn he holds; Rasma's *Do Keep the Change* deals up to 15 for 2 AP with a full
  blade (6, +2 per charge left, and the enchantment's own +3; it spends every charge), cooldown 3.
- h21's two outside these bands on purpose (level I; their notes carry the reasons): Priscilla's *Show and Tell* deals 5
  psychic +2 for each specimen she bagged this fight (up to 11 at I, 17 at III): its top end sits above the single-target
  band and is priced by collecting (the jar holds at most her errand's need); her *Magic Missile (Plural)* deals 3 a
  missile (three unaimed missiles, 9 spread over up to 3 foes), below the area band; her signature *Into the Jar!* is
  an execute (15 to every foe on or next to a tile within 5; a non-boss foe left with 10 HP or less is jarred, a goblin
  sent home instead). Master Dorkhai's job descs run up to 40 words (the desc is the job card, against the "about 12
  words" guideline of §6) and *Sweeten the Deal* costs 0 AP (one open job pays 1 more Guild Seal). His move 4 and armor
  1 sit inside the bands.
- h23's outside-the-bands notes (level I; the numbers are the balance pass's, the notes carry the reasons): Rai'el's
  flaming orb Scorches for 5 / 6 / 6 + Burn 1 every turn it stands beside a foe, off the single-target and area bands on
  purpose: that damage is paid by a 2-AP cast, a cooldown and a killable 10-14 HP body that burns out after 3 of his turns (the Corgi and Raven precedent), and
  its first knob is the Scorch number. Deckard's *Drop the Smile* is a 1-AP buff on a cooldown of 4 at level I (5 before the h23 balance pass), inside the
  cooldown-4 charm precedent; the form itself is bought with those cooldown turns, not with HP, and
  needs no exception.
- h25's outside-the-bands notes (level I; the numbers are the balance pass's, the notes carry the reasons): Dave Prime's
  *Dave Group Chat* has a cooldown of 4 at level I, above the 1-3 band (the Deckard cooldown-4 precedent: it refreshes
  both of his calls). *Beaming* (+2 per Dave arrival, at most +4, on his next sword, shield or skull attack) lifts *Up
  Top!* to 9 (the basic band is 4-6) and *Big Friendly Swing* to 9 to EACH adjacent foe (the 2-AP area band is 4-6): both
  above their bands on purpose, priced by the call turn before (the calls' AP and cooldowns). *Davimoto, Draw!* and
  *Davalanche!* ignore Block and armor (the Kiri arrow precedent), inside their bands. His HP 32, move 4 and init +1 sit
  inside the bands.
- Fights last 4–7 rounds. Expect to take damage every round; positioning, control and healing keep it fair.
- No XP (v2): one hero levels up per won fight (§3).
- Gold: start 60. Normal fight 12–20, elite 35–50, boss 50–70 (no per-act growth). Prices: common item 40, rare 80,
  legendary 150, consumable 20–35, skill tome 60, scar removal 45, heal 30 (the same in every act).

## 6. Heroes
Every hero file (`js/data/heroes/<id>.js`) registers: the hero, its passive (with hooks), a basic attack, a
signature, a pool of **9–10 skills** (2 of them starting), any custom statuses/summons it needs, a distinctive
SpriteSpec, and 3–6 barks per key. Requirements for every kit:
- A clear role, tools that control enemy turns (stun, sleep, root, taunt, charm, push out of reach) and positioning
  (push, pull, teleport, terrain, surfaces). At least 2 skills that create combos with *other* heroes.
- **Simplicity (v2, user request: "skills are too overcomplicated, doing too much each — simplify them so that it's
  the combinations of effects that feel strong")**:
  - **One verb per skill**: a primary effect (damage, heal, move, buff, debuff, summon, terrain) plus **at most one**
    simple rider (one status, one push/pull, or one surface). No if/else chains, no hidden extra clauses, no
    "and then also", no per-skill mini-systems. The desc reads in one breath (about 12 words + numbers).
  - **Levels**: II = bigger numbers; III = bigger numbers or ONE added simple rider.
  - **Combos carry the power**: shared statuses (oil → fire, Marked, Vulnerable, Rooted, Stunned, the hero's own
    signature status; Wet foes for frost or lightning — Rasma's enchanted sword deals both (The Cold Shoulder freezes
    a Wet foe, Positively Shocking hits it 50% harder), the Thunder Jar, the Frost Flask and Syllamin's Electric Lute
    pay it off too, and a Wet foe can't Burn), positioning (pull into a cleave, push into
    pits/lava/allies), surfaces and Hype. Each hero has 2–3 clear setup or payoff skills that pair with other heroes.
  - **Passive**: one clear rule, still the character's comedic core.
  - Pool of **9–10 skills** (2 starting): fewer, sharper skills beat many fiddly ones. Comedy stays in names,
    flavor and barks — not in rules text.
  - **Display names are unique per side**: an enemy or boss skill never borrows a hero-side name (hero, hero summon or
    generic skill), so the log and the codex never confuse the hell hound's leap with Basanos' Pounce. V3 reserves
    Benedick's names from the day he is planned (act-4 enemies never use them): Fourteen Thousand Teeth, Slow Burn,
    Coming Out of My Shell, Slime Line, I'll Wait, Lettuce Pray, Shellacking, Spit Shine, Snail Mail, Morning Breath,
    Wing It, Riddle Me This, The Inevitable, A Sticky Situation, Snail Slime, In His Shell, Dragonsnail. h19 reserves
    its three kits' names the same way (no enemy or boss skill ever uses them). Rasma's: *Pardon Me*, *The Cold
    Shoulder*, *Positively Shocking*, *Most Disarming*, *With All Due Respect*, *Sweeping Bow*, *Sending My
    Regards*, *Do Keep the Change*, *Touché*, *Tea, Anyone?*, *A Disapproving Look*, *A Thousand Pardons*, *Enchanté*,
    *Frosty Blade*, *Shocking Blade*, *Disarming Blade*, *En Garde*, *Rapier Wit*, *Bespoke Waistcoat*, *The Spare
    Monocle*. Biz's: *Rivet Gun*, *Duct Tape*, *Overclock*, *Turn It Off and On
    Again*, *Big Red Button*, *Nothing to See Here*, *Firmware Update*, *World Wide Web*, *Zip Line*, *Synergy*,
    *Spoodmarino!*, *Monkey Wrench*, *Cymbal Crash*, *Pew Pew*, *Thwip!*, *Batteries Included*, *Overclocked*,
    *Updated*, *Rebuilding*, *Booting Up*, *Scrap Heap*, *Hjalmarino*, *Spooder*, *Mechanical Monkey*, *Mechanical Spider*,
    *Universal Remote*, *Extended Warranty*, *Spare Tail*. Phat Gus's (his name too): *Phat Gus*, *Incisor Decision*,
    *Don't Listen to the Trees*, *Root Canal*, *The Hollow Hungers*, *All You Can Eat*, *Down the Squirrel Hole*, *Too
    Many Eyes*, *The Tree That Isn't There*, *Hangry*, *Fine, Have One*, *The Acorn That Should Not Be*, *The Woods
    Provide*, *Cheekful of Acorns*, *The Nom-Nom-Nomicon*, *Cheeks of Holding*, *Winter Coat (Built In)*. h21 reserves
    its two kits' names the same way. Priscilla's (her name too): *Priscilla*, *Magic Missile (Singular)*, *Mage
    Hand-Me-Down*, *Ray of Frost (Mild Chill)*, *Magic Missile (Plural)*, *Polymorph (Newt-ish)*, *Grease (Kitchen
    Grade)*, *Snowball Swarm (Practice Size)*, *Misty Step (Damp)*, *Show and Tell*, *Label Maker*, *Into the Jar!*,
    *Sidequest!*, *Gold Star*, *Labelled*, *Specimen*, *Wand of Extra Credit*, *Graded on a Curve*, *Robe With a Biscuit
    Pocket*, and her fourteen errands: *Corpses of Enemies*, *Tails (The Long Kind)*, *A Pair of Femurs*, *Ooze,
    Scooped*, *Something Leafy*, *One (1) Spare Eyeball*, *Brimstone, Fresh*, *Spare Parts*, *Goblin Lunchboxes*,
    *Flash-Frozen*, *Splinters of Something*, *Floor Samples*, *A Souvenir From the Big One*, *One Acorn
    (Squirrel-Sourced)*. Master Dorkhai's (his name too): *Master Dorkhai*, *Old School*, *Dead or Alive*, *A Day's
    Work*, *Escort Mission*, *Pest Control*, *Sweeten the Deal*, *Morning Briefing*, *Old Habits*, *You're Fired!*,
    *Seen It All Before*, *PAYDAY!*, *The Guild Pays*, *Admin Fee*, *Guild Seal*, *Wanted*, *On the Job*, *Under
    Escort*, *The Grandfather Clause*, *Moth-Eaten Guild Coat*, *The Good Pen*, *Employee of the Month*, *Unimpressed*
    (Seen It All Before's status). h23 reserves its two kits' names the same way. Deckard's (his name too): *Deckard*,
    *Courtesy Bolt*, *Drop the Smile*, *Sweet Nothings*, *Fair Trade*, *Wicked Glamour*, *Fairy Lights*, *Darling*, *No
    Strings Attached*, *Make an Example*, *Gracious Exit*, *Lovely Hair*, *Honestly*, *Entirely Without Malice*, *Dread
    Form*, *Frightened*, *Dread Dividend*, *The Gentleman's Cane*, *Silk Waistcoat of Unlimited Confidence*, *The Very Nice
    Ring*. Rai'el's (his name too, with the straight apostrophe): *Rai'el*, *Strike a Match*, *Flaming Orb*, *Flaming
    Stick*, *Wildfire*, *Flashover*, *Fan the Flames*, *Backdraft*, *Cinder Step*, *Hot Potato*, *Heat Haze*, *Nature's
    Reset Button*, *Scorch*, *Controlled Burn*, *Marshmallow Break*, *Kindled*, *The Eternal Pilot Light*, *Flame-Retardant
    Robe (Allegedly)*, *Marshmallow on a Stick*. h25 reserves Dave Prime's kit names the same way (the hero's name too):
    *Dave Prime*, *Davimoto*, *Stepdave*, *Up Top!*, *Davimoto, Draw!*, *Stepdave, No!*, *Huddle Up!*, *Shield Boop*,
    *Heads Up!*, *Big Friendly Swing*, *You Got This!*, *Dave Group Chat*, *Pull Yourself Together*, *Davalanche!*,
    *Proud of My Daves*, *Bring It In*, *Beaming*, *Huddled*, *The Original Sword (Probably)*, *Hi-Vis Tabard*, *Big
    Carton of Milk*.
- **Sustain (D9 and Nov 18, the user: "linked to the characters themselves ... without overloading each character with
  a self-heal"; "I want everyone else brought up but by conditional healing").** No party gets a generic heal (§3).
  Healing others belongs to the healers: Ellaria, Josiah and Valdris, whose Forge Armor hammers the dents out of armor
  that soaked a hit (part-time: Marbles' Carrot Toss, Pebbles' Emotional Support Dog, Sparrow's Blood Drive and her
  Juice Box shared with a hurt friend when the foe was Bleeding). Every other hero heals on a condition that grows out
  of his or her own verbs, one source each, spread across delivery types: starting skills (Basanos' Transform, +2 per
  adjacent foe; Slate's Hold Still, at each turn end while he holds a foe; Marbles' Walking Stick Whack, when the push
  slams into something; Kiri's Ethereal Step, out of melee; Corelos' Glyph of Warding, when a burst hits two foes or a boss;
  h19: Biz's Overclock, when he ends that turn next to the robot he overclocked), passives (Buga's applause when an
  ally kills; Betty's leftovers; Pebbles' Hot Dog, also next to a Burning foe; Hjalmar's pratfall laughs, with Canned
  Laughter adding 4; Benedick's slime, each foe that enters it once a round (v3.7: not only the stuck ones), with the
  Snail Mucin Serum adding 3; h19: Rasma's afterglow, when a sword
  strike spends his enchantment's last charge; Phat Gus's stress eating (once a turn, an Eat skill with a foe next to
  him, never on an object hit), with the Winter Coat (Built In) adding 2; h21: Priscilla's Gold Star biscuit (her
  sidequest done, once a fight: 6 + her level), with the Robe With a Biscuit Pocket adding 3; Master Dorkhai's Admin Fee
  (once a round, when an ally finishes one of his jobs: 4), with the Moth-Eaten Guild Coat adding 3; h23: Deckard's Dread Dividend (once a round, when a foe he
  Frightened is defeated: 5; 7 with the Silk Waistcoat of Unlimited Confidence, which adds 2), and Rai'el's Marshmallow Break (once a
  round, when a foe his fire set Burning dies or his orb's Scorch hits a foe: 3), with Marshmallow on a Stick adding 2; h25: Dave Prime's Bring It In (each Dave that strikes hugs him, once per Dave per turn: 3; 4 with the Big Carton of Milk; self only; v3.7: was 4 on a turn both struck); Marwyn's surge, +2
  per foe he Taunted; Josiah's samples from Poisoned deaths) and hero items (Zarathor's Loyalty Card, Syllamin's Jar of
  Tears). Pool skills and items add more of the same verbs (Stress Ball, Savage Bite, Five-Second Rule, Keg Stand,
  Leeches, the Bib, the Dog Bed). Each of h19's three, Priscilla, Deckard, Rai'el and Dave Prime heals only himself / herself (Biz never restores HP
  to a living robot: he tapes, scraps and reboots them); Master Dorkhai heals only himself and never heals an ally; Deckard, Rai'el and Dave Prime never heal an ally (the healers of others stay Ellaria,
  Josiah and Valdris).
  Death-saves aside, no heal reads an HP threshold (Hair Trigger only changes Basanos' form), none is a combat-start
  shield, and none of these is an aimed heal: they never revive or cleanse. Ellaria is unchanged (D11).
- Mix of AP costs (1–3), cooldowns and one or two "big" skills with charges/long cooldowns.
- Three meaningful levels per skill (numbers and/or a new rider at III). `desc` always exact for the level.
- The passive is the character's comedic core and must change how you play them.

Every brief below matches the registered kit (`js/data/heroes/<id>.js`; level-by-level texts in
`docs/notes/v2-digest.md` §2 and each hero's notes, which win if this section ever drifts). Numbers are level I unless
a range is shown. All 25 heroes are available from the start (§3; V3 added Benedick, h19 Rasma, Biz and Phat Gus, h21
Priscilla and Master Dorkhai, h23 Deckard and Rai'el and h25 Dave Prime, the last nine below).

### Zarathor the Bedazzled — Tiefling Warlock (he/him)
Fire-wielding tiefling obsessed with wild magic and **bling**: gold chains, rings, a gold tooth, sunglasses indoors.
Thinks fire looks better with sequins. Role: ranged fire, bling and wild magic. 24 HP (+4/level), move 4, init +1.
- Passive *Drip Check*: at the start of each of his turns, +10% damage for every 50 gold the party holds (max +30%).
- Basic *Eldritch Bling* (5 fire, range 4; +2 against a Burning foe). Starters: *Gold-Plated Fireball* (fire in
  radius 1; ignites oil, webs and explosive barrels) and *Throw Money At It* (spend 5 gold: 8 damage and Dazzle).
- Pool: Tacky Hex (Vulnerable), Bedazzle (an ally's next damaging skill +4 per foe hit), Hellish Rebuke (a ward:
  attackers take fire), Bling Lasso (line pull), Fabulous Strut (a straight dash that leaves fire behind), Gold Plating
  (spend gold: Block), Statue of Me (a gold statue that Taunts, once per fight), Wild Card (set off a Wild Surge on
  purpose: his wild magic lives here now, not in the passive).
- Signature *Bling Supernova*: 18 fire to every foe within 2 of the target; the survivors are Dazzled.
- Combos: Hex and Bedazzle before an ally's big hit; Lasso foes into the Fireball; Burning foes feed Valdris and
  Pebbles. Every coin he throws (Throw Money At It, Gold Plating) is a coin his Drip Check no longer counts.
- Hero item *Loyalty Card (Platinum Pending)* (common trinket): whenever he pays for one of his skills with gold, he
  heals 4 HP (once per turn; v3.7 lift, was 3: item only, the strongest get little).

### Syllamin the Roastmaster General — Faerie Bard (he/him)
Tiny, flying, foul-mouthed faerie (Syllamin is male) who **trash-talks** everything, lute in hand. Role: support,
debuffs, crowd control. 22 HP (+3/level; v3.7 lift: was 20), move 5, init +4, flying.
- Passive *Heckler*: his damaging skills Roast each foe they hit. At 3 Roasted the foe suffers *Emotional Damage*:
  the stacks clear, it is Stunned (elites and bosses: Weakened for 2 turns instead) and the party gains 6 Hype.
- Basic *Your Mom Joke* (5 psychic, range 4). Starters: *Heckle* (psychic damage and Charm: on its next turn the foe
  fights for your side) and *Power Ballad* (he and allies within 2 are Inspired).
- Pool: Hype Man (an ally gains AP and is Empowered), Discordant Shriek (cone push), Glitter Bomb (Dazzle and
  slippery glitter), Lullaby of Mediocrity (Sleep), Encore! (reset an ally's cooldowns), Fae Blink (teleport an ally
  next to him, with Block), Mosh Pit (pull foes together), Mic Drop (a big hit and Stun, once per fight).
- Signature *Diss Track*: three verses of 4 psychic damage to every foe, each verse Roasting.
- Sustain (Nov 18): his common hero trinket *Jar of Tears (Theirs)*: whenever a foe suffers Emotional Damage from his
  roasts, he drinks its tears and heals 3 HP (once per turn).
- Combos: any of his hits Roasts, so area skills (Mosh Pit, Shriek, Diss Track) stack Emotional Damage fast; Hype Man
  and Encore! on the party's big hitter; Mosh Pit bunches foes for fireballs and cleaves.

### Professor Marbles the Forgetful Fist — Rabbitfolk Monk (he/him)
Ancient, doddering rabbitfolk monk — forgetful, mumbling, naps mid-fight — and terrifyingly good at kung fu.
Spectacles, walking cane, one floppy ear. Role: mobile melee skirmisher / control. 31 HP (+4/level; v3.7 lift, was 28), move 4, init +2,
`hop` (climbs 2 levels a step).
- Passive *Absent-Minded Mastery*: at the start of each of his turns he suddenly remembers one random ready socketed
  skill: its first use that turn costs 0 AP.
- Basic *Doddering Jab* (5, adjacent). Starters: *Walking Stick Whack* (hit and push 2; if the push slams the foe into
  something, he heals 5–7 HP, by level) and *Marble Scatter* (loose marbles: grounded foes on them slip and are
  Vulnerable).
- Pool: Rabbit Punch (hit and Stun), Flurry of Paws (three quick hits), Back In My Day... (Block and Taunt adjacent
  foes), Lecture (adjacent foes fall Asleep), Carrot Toss (heal, 3 carrots a fight), Hare-Brained Leap (leap over
  anything), Vaudeville Hook (yank a foe next to him), Wax On, Wax Off (an ally is Empowered).
- Signature *Forgot I Was Retired*: every foe within 3 takes 8 damage and is Stunned.
- Combos: pushes into pits, lava and allies' traps; his marbles hand the party Vulnerable targets; the Hook drags an
  archer into a cleave.

### Marwyn the Magnificent — Human Barbarian (he/him)
Huge ginger barbarian with wild-magic outbursts who refers to himself as **MAGNIFICENT** — often in the third person,
often in capitals. Enormous beard, furs, greataxe. Role: tank / bruiser / taunts. 35 HP (+5/level), move 3, init 0.
- Passive *MAGNIFICENCE*: each of his skills that reaches a foe adds 1 MAGNIFICENCE. At 5, his next skill also unleashes
  a **MAGNIFICENT SURGE** (random good wild magic, +10 party Hype, and he heals 10 HP, +2 for each foe he has Taunted,
  max +6) and the meter resets. (v3.7 lift: the surge heal 8 -> 10.)
- Basic *Ginger Snap* (5, adjacent). Starters: *LOOK AT MARWYN!* (Taunt every foe within 2 / 2 / 3 and gain 6 / 8 / 10
  Block; v3.7 lift, was 4 / 6 / 8) and *YEET*
  (throw an adjacent friend or foe 3 tiles; on a crash it and what it hits take damage).
- Pool: Glorious Cleave (the 3 tiles in front), Use Your Head (hit and Stun; costs him 2 HP), Hero Landing (leap,
  then Taunt the foes next to him), Gun Show (Root adjacent foes and gain Thorns), Ginger Rage (hits deal less to him;
  +2 MAGNIFICENCE), Center of Attention (pull foes in, then Taunt them), Keg Stand (heal and splash water: Wet).
- Signature *BEHOLD, MARWYN!*: EVERY enemy is Taunted and he gains 15 Block.
- Combos: YEET foes into pits and lava (or a friend out of trouble); Center of Attention bunches foes for area skills;
  Keg Stand's splash puts out a Burning ally and leaves the foes around him Wet for a Thunder Jar or a Frost Flask
  (not right before Pebbles or Valdris: Wet foes can't Burn).

### Ellaria the Corgi Whisperer — Elf Druid (she/her)
Serene elf druid who solves every problem by **summoning corgis**. Flower crown, leafy robe. Role: corgi summoner /
healer / control. 26 HP (+4/level), move 4, init +1.
- Passive *Pack Leader*: she starts each fight with a corgi. A fallen corgi Inspires the party for their next turn
  ("AVENGE BISCUIT!").
- Corgis (`ell_corgi`): HP 8 + her level, a melee Bite 3 (so they make attacks of opportunity), a Bark that taunts,
  random names (Biscuit, Waffles, Sir Fluffington III, Nugget, Captain Loaf…), up to 3, acting on her turn.
- Basic *Thorn Whip* (4 and pull 1). Starters: *Summon Corgi* and *Healing Spring* (heal herself and allies in radius
  1; puddles fill the rest of the area).
- Pool: Entangling Roots (brambles: damage and Root), Barkskin (Block and Thorns), Who's a Good Boy? (heal and
  Empower), Fetch! (the nearest corgi bites a foe and drags it toward her), Zoomies (foes next to her corgis take
  damage and are pushed away), The Ol' Switcheroo (swap places with a corgi), Wild Shape: Absolute Unit (once per
  fight: an immovable giant corgi whose basic attack is Chomp).
- Signature *Release the Corgis*: a corgi pounces beside each of up to 6 foes, bites it for 6 and Taunts it.
- Combos: corgis hold the line and soak hits; Healing Spring's puddles leave foes Wet for a Thunder Jar, a Frost Flask
  or Syllamin's Electric Lute (and put out their Burns); Fetch! and Thorn Whip pull foes into allies' cleaves and traps.

### Josiah the Medically Dubious — Human Plague Doctor (he/him)
Beaked plague doctor who brews questionable potions and commands a raven named **Onyx** (user request: always Onyx,
re-summoned or not). Long coat, wide hat, smoke from the beak. Role: poison healer and raven wrangler. 26 HP
(+4/level), move 4, init 0. His cane reaches 2 tiles, so he makes no attacks of opportunity.
- Passive *Unlicensed Apothecary*: he starts each fight with Onyx. Poison is contagious: when a Poisoned foe dies,
  adjacent foes catch all of its Poison, and he takes a sample: he heals 2 HP (once per round). +1 consumable slot. (His
  old post-fight brewing lives on the Portable Alembic.)
- Basic *House Call* (a cane poke up to 2 tiles away: 4, or 6 against a Poisoned foe). Starters: *Plague Flask*
  (poison in radius 1) and *Mostly Medicine* (heal an ally within 3, or himself).
- Pool: Raven Dive (Onyx swoops in and pecks), Prescribe Leeches (drain), Plague Miasma (a flammable poison cloud),
  Quarantine (Root and Vulnerable), Vaccinate (cleanse and a short debuff immunity), Volatile Brew (a fire bomb that
  pushes everyone outward, allies too), Murder of Crows (Onyx's flock hits every foe around the raven), Smelling Salts
  (revive at range, once per fight).
- Signature *Pandemic*: every foe takes 8 poison damage and is Poisoned 4.
- Combos: contagious Poison rewards area kills; Quarantine marks a Vulnerable target for the party; the Brew pushes
  foes into hazards; fire turns his Miasma into a bonfire.

### Sparrow the Hemogoblin — Goblin Blood Mage (she/her)
Small, scrappy, edgy goblin who pays for her spells **in blood** — hers, ideally someone else's. Daggers, red runes on
her skin. Role: high-risk bleed assassin. 25 HP (+4/level; v3.7 lift: was 22, +3), move 5, init +3.
- Passive *Blood Price*: her skills' HP costs are paid by a Bleeding foe within 2 tiles instead of her, when there is
  one (v3.7 lift: was adjacent only; the Organ Donor Card still reaches 3).
- Basic *Shiv Happens* (4 and Bleed 1, adjacent). Starters: *Hemo-Glob* (2 HP: a ranged hit and Bleed) and *Juice
  Box* (drain a foe within 3: more damage per Bleed on it, and she heals the damage dealt; if it was Bleeding, the most
  hurt ally within 2 of her, heroes first, also heals half of that, rounded up).
- Pool: Thousand Paper Cuts (area Bleed), Say It, Don't Spray It (cone and Dazzle), Scab Armor (HP for Block), Goblin
  Mode (teleport and Stealth), Blood Puppet Show (drag every Bleeding foe), Evil Twin (a taunting Blood Clone), Blood
  Drive (heal an ally and Empower it), Vein Glory (dart in and gut a foe).
- Signature *Crimson Tide*: costs half her current HP; every foe within 3 takes 16 damage and Bleeds 3.
- Combos: Bleeding foes take damage every time they move or get pushed, so every shove in the party hurts more;
  Blood Puppet drags foes into hazards and traps; a Bleeding foe close to her pays her bills.

### Corelos the Undersigned — Human (Mostly) Runic Sorcerer (he/him)
Sorcerer whose skin and staff glow with runes, with a terrible habit of **making dark bargains** — he signs anything.
Role: rune traps and dark bargains. 26 HP (+4/level; v3.7 lift: was 24), move 4, init +1.
- Passive *Collateral Damage*: his bargains cost Debt, paid in HP at the start of his next turn. Every foe that dies
  before then pays off 4 of it.
- Basic *Rune Bolt* (4; his runes on or next to the target burst). Starters: *Glyph of Warding* (a rune, max 3: when
  a foe steps on it, foes on and next to it take damage; a burst that hits a boss or 2 or more foes is a class action
  that heals him 3–4 HP by level, once per round; v3.7 lift: suing a boss counts) and *Dark Bargain* (0 AP: gain 2 AP,
  take Debt).
- Pool: Runic Detonation (all his runes burst at once), You've Been Served (line pull), Restraining Order (push
  adjacent foes away), Cease & Desist (Stun), Sign Here, Please (Charm a non-boss; Debt), Soul Contract (Block for
  Debt), Infernal Lawyer (a flying imp lawyer: Billable Poke, and Objection! taunts; once per fight), Collect Debt
  (damage plus his Debt).
- Signature *Read the Fine Print*: every foe is Stunned (it skips its next turn).
- Combos: runes punish the paths enemies walk on their own turns, and allies' pushes and pulls drop foes onto them;
  kills pay his Debt, so he bargains right before the party's big turn.

### Slate the Unamused — Stone Golem Guardian (Retired) (he/him)
User's brief: *a grumpy golem (pale blue stone + runes) who can rage to flare his runes. He throws things and grapples
things.* Ancient pale-blue stone golem covered in carved runes that stay dull until he gets angry — and he is always
getting angry (noise, being touched, being healed "without consent", kids these days). Talks in grunts and short
complaints ("Hmph." "No." "Get off my lawn."). Role: grappler / thrower / bruiser. 32 HP (+4/level), move 4, armor 1,
init −2, `immovable` (pushes and pulls don't budge him).
- Passive *Short Fuse*: he gains 1 Rage (max 5) whenever someone else hits him, heals him or gives him a buff status
  (Block doesn't count). At 3+ Rage his runes flare: his skills deal +2 damage and he takes 1 less damage from every
  skill hit (v3.7 lift; attacks of opportunity and wind-ups included, Burn, Bleed and falls not).
- Basic *Love Tap* (5, adjacent). Starters: *Hold Still* (grab an adjacent foe: it is Grappled until the end of his next
  turn — it can't move or attack and is dragged along when he walks; v3.7: every skill of its that deals damage or moves
  it is refused, only an elite can still hit him, never anyone else; bosses (boss tier, or a squad the boss fight names)
  are exempt from the lock (lead, Dec 8): held as in v3.6, they can't walk but still attack — and he heals 5–6 HP (v3.7
  lift: was 4–5) at the end of each of his turns while he holds it, except a turn he squeezes it with Stress Ball) and
  *Personal Space*
  (throw an adjacent foe or object, the one he holds first, onto any tile in sight up to 3–4 tiles away (v3.7 free aim:
  over units and low clutter); it and what it lands on take damage — a foe there takes it too and the thrown one drops
  on the nearest free tile, a barrel goes off, a pit swallows, a hazard burns).
- Pool: Hard Pass (lob a boulder over walls), Air Mail (throw an ally onto any safe empty tile in sight; foes next to the
  landing take damage), Putting My Foot Down (cone stomp and push), Get Off My Lawn (Taunt foes within 2 and gain
  Block), Rock Bottom (slam an adjacent foe, the one he holds first, onto any tile next to him — aimed at that foe,
  behind him, if there's room — it and what it lands on take damage), Blow a Gasket (vent all his Rage around him), Get
  Over Here (rune-chain pull, still a straight line), Stress Ball (squeeze the foe he is holding: damage, and he heals;
  his own heal never gives him Rage).
- Signature *Tectonic Tantrum*: every foe within 2 takes 15 damage and is knocked 2 tiles away; then his Rage maxes out.
- Combos: throws and slams into pits, lava and allies' traps; Air Mail drops a melee ally into the fight; the party's
  heals and buffs feed his Rage (he hates it); grab, then squeeze, drag or throw it on his next turn.
- Sprite: big `construct` golem in pale blue-grey stone (#9fb7c9-ish) with cyan rune lines; rune aura only while raging.

### Mayor Buga the Toast of the Town — Toast (Sourdough) Mayor (he/him)
User's brief: *an anthropomorphic piece of toast who is all about the loot and manipulating allies.* A slice of lightly
buttered toast with tiny arms and legs, a mayor's sash, chain of office, top hat and the soul of a small-town
politician: shameless, greedy, smiling for the cameras, taking credit for everything. Role: support, manipulator,
loot. 24 HP (+4/level), move 4, init 0.
- Passive *Skimming Off the Top*: whenever an ally (or a foe he bribed) defeats an enemy while Buga stands, he takes
  the credit: +2 gold, and the applause heals him 3 HP (v3.7 lift, was 2).
- Basic *Campaign Pamphlet* (4, range 4). Starters: *Delegate* (point at a foe: the best-placed ally makes a free basic
  attack on it) and *Loitering Fine* (a hit that pockets gold).
- Pool: Campaign Promise (an ally gains AP on its next turn), Human Shield (swap places with an ally; it gains Block),
  Bribe (pay gold to Charm a non-boss), Butter Up (an ally is Empowered), Red Tape (pull a foe and Root it), Photo Op
  (nearby allies are Inspired), Pork Barrel (plant a barrel that explodes at round end, or when hit or lit), Crumb Trail
  (flammable crumbs that Slow grounded foes).
- Signature *Toast of the Town*: point at a foe within 6; every ally who can hit it makes 2 free basic attacks on it.
- Combos: Delegate and the Toast spend the party's basic attacks (and their riders) on his target; Butter Up or a
  Campaign Promise right before an ally's big skill; shoot his Pork Barrel or light it; Red Tape pulls foes into cleaves.
- Sprite: `custom` painter — toast slice (golden-brown body, darker crust rim, butter pat on top), dot eyes, big grin,
  stubby limbs, top hat, sash, gold chain (bling).

### Kiri the Half-There — Half-Elf Ranger (she/her)
User's brief: *Kiri (female) half-elven ranger. Can send her arrows into the ethereal plane and move ethereally.*
Dry, competent, slightly spooky ranger whose arrows (and occasionally she herself) slip into the ethereal plane; tired
of being asked whether she's "the elf or the human one". Role: ranged precision and ethereal mobility. 26 HP
(+4/level; v3.7 lift, was 24), move 4, init +3.
- Passive *Between Worlds*: her own skills ignore line of sight — walls, pillars, trees and smoke don't stop her.
- Basic *Ghost Arrow* (5, range 5). Starters: *Phase Shot* (every foe in a straight 5-tile line, through walls and
  units) and *Ethereal Step* (teleport up to 3 tiles in a straight line, through walls and units; if a foe was next
  to her when her turn started, she ghosts it and heals 5–7 HP, by level).
- Pool: Spirit Mark (the foe's next damage taken is bigger), Pinning Shot (hit and Root), Banishing Shot (hit and push
  2), Haunted Volley (radius 1), Arrow from Beyond (lands at the start of her next turn, wherever the foe went), Fade
  Out (Stealthed until the end of her next turn), Mist Opportunity (ghost mist that blocks everyone's sight but hers).
- Signature *Rain from the Other Side*: 16 damage to every foe within 2 of a tile within 6, ignoring Block and armor.
- Combos: Marked and Rooted setups for allies' big hits; Phase Shot down the lines allies' pulls create; her mist
  blinds the enemy archers while she shoots through it.
- Sprite: half-elf (short pointed ears), hooded green-grey ranger cloak, longbow, quiver, ghostly violet-blue glow on
  her arrows and steps.

### Betty the G.O.A.T. — Goatfolk Warrior (he/him)
User's brief: *Betty (goat-man warrior).* A big goatfolk warrior named Betty ("It's a family name."): horns, beard,
hooves, a breastplate stamped "BETTY", the family hammer. Bleats mid-sentence ("BAAAttle!"), calls everyone "kid",
eats anything (the loot, the map, the DM's notes). Role: frontline charger, knockback, holds the line. 32 HP
(+4/level), move 4, init +1, `hop` (goats climb).
- Passive *Eats Anything*: whenever Betty kills a foe or one of his skills breaks an object, he eats it and heals 4 HP.
  A foe that dies next to him at someone else's hands is leftovers: he heals 3 HP. Don't ask.
- Basic *The Family Hammer* (5 to an adjacent foe or breakable object). Starters: *Ramming Speed!* (charge up to 3
  tiles in a straight line: the first foe in the way takes damage and is pushed 2) and *Butt Out* (hit and Stun).
- Pool: Head Over Heels (flip a foe over him: Vulnerable), Bleat of Defiance (Taunt foes within 2), Stomping Grounds
  (the 8 tiles around him, and Slow), Goat Yoga (Block for him or an adjacent ally), Five-Second Rule (eat something
  off the floor: heal), Mountain Goat (leap, any height), Kick 'Em While They're Down (double damage against a Stunned
  or Rooted foe), You Shall Not Pasture! (until his next turn his attacks of opportunity hit harder and Root).
- Signature *G.O.A.T.*: charge up to 6 tiles in a straight line, right through every foe in the way: 15 damage each
  and Stunned.
- Combos: rams into pits, lava, traps and Corelos' runes; anyone's Stun or Root sets up Kick 'Em; You Shall Not
  Pasture! turns him into a wall the party hides behind.

### Basanos the Mostly Housebroken — Human (Werewolf) Monster Hunter (he/him)
User's brief: *Basanos, human who can transform into a werewolf.* An apologetic, scruffy monster-hunter who IS the
monster once things get bad ("I'm not a dog." "Sorry about the sheep."). Role: melee in both forms (user: "in melee
form should be a melee fighter") — as a man a disciplined swordsman, as a werewolf a savage, fast skirmisher. His
skills are tagged human or wolf; the other form's skills are greyed out. 30 HP (+4/level; v3.7 lift: was 28), move 4,
init +2. The werewolf's hide (v3.7 lift): in wolf form every skill hit on him deals 1 less (attacks of opportunity and
wind-ups included; Burn, Bleed and falls not).
- Passive *Hair Trigger*: when damage leaves him below half HP, he turns into the werewolf for free (+2 move, 1 less
  damage from every skill hit, the Claw basic attack, wolf skills). Sorry in advance.
- Basic *Silvered Sword* (5, adjacent) as a man, *Claw* (4–5 and Bleed 1–2, by his Transform level) as the wolf.
  Starters: *Transform* (1 AP: switch forms; his first Transform each turn heals him 2–4 HP, by level, +2 per adjacent
  foe, max +4 — Hair Trigger and Blood Moon never heal) and *Shoulder Check* (human: hit and push).
- Human pool: Silver Slash (a big hit and Vulnerable), Hold the Line (Taunt foes within 2 and gain Block), Step In
  (swap places with an ally and gain Block). Wolf pool: Rend (Bleed), Pounce (leap next to a foe and Stun it), Howl (he
  and allies within 2 are Inspired), Savage Bite (heals him on a kill), Frenzy (every adjacent foe, and Bleed).
- Signature *Blood Moon*: he becomes the werewolf (a huge dire wolf for that turn) and mauls every foe within 2: 14
  damage and 3 Bleed each.
- Combos: his Bleed feeds Sparrow's Juice Box and every shove; Step In pulls a squishy ally out of trouble; Pounce
  stuns the caster before its turn comes up.
- Sprite: human swordsman (worn coat over mail, silvered sword, stubble) and a werewolf form via the sprite override
  (grey fur, snout, ears, claws, a little bigger).

### Valdris the Well-Conditioned — Human Forge Cleric (he/him)
User's brief: *Valdris (male), a human forge cleric with long blonde hair. Focuses on forging weapons and armour.*
A devout smith-priest of the forge god who tempers steel with prayer and is very, very protective of his long, golden,
somehow soot-free hair ("Mind the hair."). Role: forge support / frontline buffer. 31 HP (+4/level; v3.7 lift: was
28), move 3, armor 1, init 0.
- Passive *Strike While the Iron's Hot*: Valdris deals +3 damage to Burning foes, attacks of opportunity included.
- Basic *Percussive Maintenance* (5, adjacent). Starters: *Flame-Forged Edge* (an ally's, or his own, next damaging
  skill sets each foe it hits Burning) and *Forge Armor* (Block for him or an ally; if its Block soaked a foe's hit,
  it is Dented, and he hammers the dents out: it heals 7–9 HP, by level).
- Pool: Forge Weapon (an ally deals +2 damage with every hit until the end of its next turn), Spiked Pauldrons
  (Thorns), Temper (shed every debuff), Hammer of Faith (hit and push 2), Molten Spray (fire cone and Burn), Anvil Drop
  (a heavy hit and Stun), Hair Flip (Dazzle the foes around him).
- Signature *Divine Forge*: Valdris and every ally deal +3 damage with every hit until the end of their next turn, and
  gain 8 Block.
- Combos: buff the party's big hitters (Marwyn, Betty, Basanos) right before their turn; Flame-Forged Edge on an area
  skill sets a crowd Burning for his passive and Pebbles' Bark-B-Q.
- Sprite: armored human cleric with long flowing blonde hair, forge apron over chainmail, a big smithing hammer, a
  holy-symbol anvil charm, ember-orange glow.

### Hjalmar the Menace — Monkey Trickster (he/him)
User's brief: *Hjalmar (male), a monkey. Very mischievous, focuses on comedic traps.* A small, gleeful menace of a monkey
who steals hats, rigs everything and laughs at his own pranks. Role: trapper and trickster. 26 HP (+4/level; v3.7 lift,
was 22 +3/level), move 5, init +4, `hop` (climbs everything).
- Passive *Monkey Business*: every time a foe springs one of his traps, the party gains 5 Hype and he laughs so hard
  he heals 7 HP (v3.7 lift, was 5). The crowd loves a pratfall.
- Basic *Coconut Toss* (4, range 4). Starters: *Banana Peel* (the first foe to step on it slips: it can't act until the
  end of its turn) and *Bear Trap* (damage and Root).
- Traps, one verb each, set within 3 (the first foe to step on one springs it): Whoopee Cushion (Taunted by Hjalmar),
  Paint Bucket (Dazzled), Firecracker Bundle (fire damage to every foe within 1), Spring Glove (knocked away from him).
  Plus Pickpocket (steal gold and Weaken), Swing Away (leap to a tile he can see) and Bait and Switch (swap places with
  a foe).
- Signature *Prank War*: every foe within 2 of a tile within 5 takes 8 damage and slips.
- Combos: allies' pushes and pulls (and his own Bait and Switch) put foes on his traps; trapped, Rooted foes feed
  Betty's Kick 'Em. Traps lie on the floor, so flyers float over them.
- Hero item *Canned Laughter* (rare trinket): whenever a foe springs one of his traps, he heals 4 HP more (11 in all).
- Sprite: small monkey (brown fur, pale face and belly, long curly tail), a tiny fez or vest, a huge grin, a sack of
  props.

### Pebbles the Goodest Boy — Fire Dog (he/him)
User's brief: *Pebbles (male), a dog made of fire. A good boy.* A living bonfire in the shape of a happy dog: wags his
tail and sets the carpet on fire, brings back sticks that are now torches, loves everyone. Role: melee skirmisher and
fire control. 26 HP (+4/level), move 5, init +3; fire can't hurt him (fire resist 0, immune to Burn).
- Passive *Hot Dog*: Pebbles is made of fire: fire damage and Burn can't hurt him, and ending his turn on fire, on lava
  or next to a Burning foe heals him 3 HP.
- Basic *Spicy Nibble* (4 and Burn 1, adjacent). Starters: *Hot Zoomies* (dash up to 4 tiles, leaving fire on every
  tile his paws touch — v3.7: the tile he stops on too, with This Is Fine's guard (not on ice), so Hot Dog pays there —
  except under allies) and *Fetch Quest* (a fire hit that pulls the foe toward him).
- Pool: Chew Toy (hit and Root), Big Wag (adjacent foes take fire damage and are pushed), Bork! (Taunt foes within 2),
  Emotional Support Dog (an adjacent ally heals and is Inspired), This Is Fine (sets the floor around him on fire),
  Bark-B-Q (fire damage to every Burning foe within 3), Puppy Eyes (Charm a non-boss).
- Signature *Hot Diggity Dog!*: 16 damage to every foe within 2; Pebbles and every ally are Inspired until the end of
  their next turn.
- Combos: oil plus his fire; Burning foes for Valdris' passive and Bark-B-Q; pulls into allies' cleaves. Wet foes
  can't Burn (mind Ellaria's puddles and Marwyn's keg).
- Sprite: quadruped dog made of flames (orange-yellow body, darker ember core, flickering flame aura, glowing eyes, a
  little collar tag reading "PEBBLES").

### Benedick the Inevitable — Snail (Dragon, Allegedly) Knight of the Margins (he/him)
V3, the 17th hero (the user, Nov 12; normative spec `.tmp/v3/addendum-benedick.md`). Available from the start and
playable in every act; not an act-4 spoiler.
User's brief: *Benedick - a snail, who can transform into a "dragonsnail".* A courteous, unhurried snail knight from the
margins of old manuscripts, where the snail always beats the knight: a tiny bucket helm with holes for his eyestalks, a
lance strapped to his shell. He always gets there. He fears salt and anyone who says "garlic butter". Give him a turn
in his shell and he comes out of it (way out) as a fire-breathing, flying, very pompous DRAGONSNAIL who still wants
lettuce. Role: slow shell tank; a flying fire-breather in bursts. 30 HP (+4/level; v3.7 lift, was 28), move 2, armor 2,
init −2.
- Passive *A Sticky Situation*: at the end of his turn the tiles he crawled off become Snail Slime (3 rounds); grounded
  foes, bosses and spiders aside, that walk onto it stop there. Each grounded foe that enters it (walked, pushed,
  pulled or swapped in; bosses and spiders too) heals him 5 HP, once per foe per round (v3.7 lift: v3.6 healed only on
  a stop).
- Basic *Fourteen Thousand Teeth* (5, adjacent; 10 against a plant) as a snail, *Slow Burn* (4-6 fire + Burn 1, range 3,
  by his shell's level) as the Dragonsnail. Starters: *Coming Out of My Shell* (spend all AP: half damage until his next
  turn, then the Dragonsnail for 2 turns: flying, +3 move, Slow Burn; III bursts out for 6 fire) and *Slime Line* (hit
  and pull).
- Pool, either form: I'll Wait (Taunt one foe and Block), Lettuce Pray (Block for him and nearby allies), Shellacking (a
  big hit and Dazzled), Spit Shine (a Snail Slime patch at range), Snail Mail (a parcel that bursts at the start of his
  next turn). Dragonsnail only: Morning Breath (fire cone and Weak), Wing It (push every adjacent foe), Riddle Me This
  (ranged Stun).
- Signature *The Inevitable*: he appears next to any foe on the battlefield: 18 damage and Stunned.
- Sustain (D9, Nov 18 and the v3.7 lift): each foe that enters his slime heals him 5, once per foe per round (his
  passive; a party shove, pull or swap into it counts, and its preview shows the heal); his hero item *Snail Mucin
  Serum* adds 3 more (8 in all); the transform never heals.
- Combos: I'll Wait drags a foe across his slime (it stops short and loses the attack); Slime Line pulls into cleaves and
  traps; Snail Mail on Rooted, Stunned, Grappled or stuck foes; Slow Burn feeds Valdris and Bark-B-Q; Wing It shoves
  into pits, lava and traps; Riddle Me This sets up Betty's Kick 'Em.
- Sprite: a putty-olive snail with a caramel spiral shell, a pennant lance and a bucket helm with eyestalks through the
  top; a sealed shell with a BRB sign and glowing cracks; an ember-shelled Dragonsnail with green bat wings, horns,
  smoking nostrils and the helm askew on one horn, still dangling a slimy foot.

### Rasma the Monotaur — Minotaur Spellsword (he/him)
h19, the 18th hero (the user, Nov 18; normative spec `.tmp/h19/addendum-rasma.md`). Available from the start.
User's brief: *Rasma, a monocle-wearing monotaur who speaks in formal, polite english. He is a spellsword (he enchants
his sword with magical effects to deal damage).* A seven-foot minotaur with a gold monocle (one lens: hence, he insists,
a monotaur), a cravat, a mustard waistcoat under a claret tailcoat and the finest manners in the dungeon. He apologises
for every strike, lets everyone else go first and fights with a sword in one hand and a bone-china teacup in the other;
he has never spilled a drop. Role: melee spellsword; enchant, then strike. 32 HP (+4/level), move 4, armor 1 (v3.7: 0 →
1), init −1.
- Passive *Enchanté*: his sword holds one enchantment at a time; each sword strike that hits a foe (attacks of
  opportunity and ripostes too) uses one of its charges; the strike that uses the last heals him 5 HP.
- Basic *Pardon Me* (5, adjacent). Starters: *The Cold Shoulder* (a frost enchantment, 3 charges: +3-4 and Slow; Wet
  foes freeze) and *With All Due Respect* (9-13, a foe within 2: v3.7's lunge steps 1 tile in first when needed, a
  skill dash, so no attack of opportunity).
- Pool: Positively Shocking (a lightning enchantment: +3-4, +50% against Wet foes, each strike arcs 2-4 to another foe),
  Most Disarming (a charm enchantment: +3-4 and Weak), Sweeping Bow (every adjacent foe), Sending My Regards (a sword
  strike at range 4), Do Keep the Change (a strike that cashes in every charge left), Touché (until his next turn the
  first adjacent foe to hit him takes a sword strike back), Tea, Anyone? (a foe or ally is Wet), A Disapproving Look
  (Silence a non-boss).
- Signature *A Thousand Pardons*: every foe within 2 takes three strikes of 6: lightning, then frost, then plain steel
  (a Wet foe takes 24 and is Frozen).
- Sustain (D9 and Nov 18): his afterglow (the passive) is his only heal: 5 HP when a sword strike spends his
  enchantment's last charge.
- Combos: Ellaria's puddles, Marwyn's Keg Stand, water and his own Tea leave foes Wet for his frost (Frozen: allies'
  physical hits +50%, Betty's Kick 'Em) and his lightning (+50%), and for the Thunder Jar, the Frost Flask and the
  Electric Lute; Most Disarming and the Look blunt a dangerous foe's next turn.
- Sprite: a chestnut bull head with ivory horns and a gold monocle on a chain (it pops out when he is hurt), a white
  cravat, a mustard waistcoat, a claret tailcoat; a sword glowing ice-blue, yellow or rose by enchantment with charge
  pips on the guard; a cup and saucer, always level.

### Biz the Subcontractor — Lizardfolk Artificer (he/him)
h19, the 19th hero (the user, Nov 18; normative spec `.tmp/h19/addendum-biz.md`). Available from the start.
User's brief: *Biz, a lizard-man artificer who relies on his mechanical summons, Hjalmarino (a monkey) and Spooder (a
spider) to fight for him.* A cheerful lizardfolk tinkerer who does not fight: he has people for that, robot people.
Hjalmarino is a mechanical cymbal monkey in a teal knockoff fez (Hjalmar calls it a knockoff; Biz calls it an homage);
Spooder is a small blue-steel spider-bot with two big googly eyes and a toy blaster. Biz overclocks them, tapes them up,
blows them up and reboots them, then basks on their hot engines. Role: robot commander who hides behind his bots. 24 HP
(+3/level; v3.7 lift: was 22), move 4, init −1, complexity 3.
- Passive *Batteries Included*: he starts each fight with Hjalmarino and Spooder, who act on his turn with their own AP.
  A scrapped one leaves a Scrap Heap and reboots there at the start of his third turn after, with a third of its HP, and
  sits that turn out, booting up (no actions; Overclock can't target a robot that came back this turn).
  Their models follow his level: Mk II from level 4, Mk III from 7.
- Hjalmarino (HP 4 + twice Biz's level, no armor, climbs): Monkey Wrench (2-4; it also hits foes that walk away) and
  Cymbal Crash (Confused; not bosses). Spooder (HP 3 + twice Biz's level, can't be Rooted): Pew Pew (2-3 within 3)
  and Thwip! (Rooted).
- Basic *Rivet Gun* (3, within 3: the weakest basic in the game).
- Starters: *Duct Tape* (Block for him or a robot) and *Overclock* (a robot gains 1 AP now and runs hot).
- Pool: Turn It Off and On Again (reboot a robot at its Scrap Heap now, full HP; it boots up that turn, III acts at
  once), Big Red Button (once a fight a robot self-destructs on the foes next to it), Nothing to See Here (Stealth his
  robots' hits don't break), Firmware Update (a robot's hits +1-2 for the fight), World Wide Web (every foe next to
  Spooder Rooted), Zip Line (Spooder reels him or an ally to it), Synergy (a hit that grows with every robot next to the
  foe).
- Signature *Spoodmarino!*: scrapped robots reboot at full HP (booting up), then every foe within 2 of one takes 12 and
  is Rooted.
- Sustain (D9 and Nov 18): Overclock's robot runs hot; if Biz ends that turn next to it, he basks and heals 3-4 HP. No
  skill restores HP to a living robot (he reboots or tapes them).
- Combos: Thwip! and World Wide Web pin foes for Kick 'Em, Snail Mail and traps; Cymbal Crash makes a foe swing at its
  friends and turns a wind-up; Zip Line delivers or rescues an ally; the Big Red Button pays off any pull or Taunt that
  gathered foes around Hjalmarino; a robot can swap Biz out of melee without him provoking.
- Sprite: a chartreuse gecko in blueprint-blue coveralls with goggles, a wrench, a blueprint and a blinking antenna; a
  tin cymbal monkey in a teal fez with a turning key and a spring tail; a blue-steel spider-bot with wobbling googly
  eyes, a toy blaster and a spool of silk.

### Phat Gus the Unfathomable — Squirrel (Mostly Cheeks) Snackromancer (he/him)
h19, the 20th hero (the user, Nov 18; normative spec `.tmp/h19/addendum-gus.md`). Available from the start.
User's brief: *Phat Gus, a fat squirrel with weird eldritch forest powers who eats food.* The user's answers (Nov 18):
"Phat Gus" is his full name; he is an actual squirrel (an animal, like Pebbles and Benedick, never a squirrel-person:
paws, cheeks and mouth, the beanie his only garment), never called a druid, russet, with an acorn-cap beanie, and he
doesn't climb; the size jokes are his own, and villains never aim at his body ("fat" is his word only; a squirrel or a
rodent is just what he is). A very round, very mellow squirrel with a direct line to something ancient and hungry in
the deep woods, which he mostly uses to get snacks. Acorns fall into his cheeks from a tree that isn't there; every one
he eats lets the woods whisper, bite and stare through him. He has standards (acorns, not chairs) and does not share
(usually). Role: eldritch control that runs on acorns. 30 HP (+4/level), move 4, init +2.
- Passive *The Woods Provide*: an acorn falls into his cheeks at the start of each of his turns (they hold 3; he starts
  each fight with 1; a full cheek makes it bonk off). Skills that say "Eat" eat them. Stress eating: once per turn, if a
  foe is next to him after he eats, he heals 4 HP (v3.7 lift, was 3; a meal at full HP heals nothing and leaves the
  turn's heal unused; an eater aimed at an object still eats, and nothing rides on it).
- Basic *Incisor Decision* (5, adjacent; 7 against a Confused foe). Starters: *Don't Listen to the Trees* (eat 1: foes
  within 2 take 4 psychic damage and are Confused) and *Root Canal* (eat 1: roots hit a foe within 4, no sight needed:
  5 damage and Weakened).
- Pool: The Hollow Hungers (eat 2: the floor bites a foe for 12 and Roots it), All You Can Eat (eat every acorn: 3
  psychic damage per acorn to each adjacent foe), Down the Squirrel Hole (eat 1: tunnel within 4, no sight; foes by the
  hole are Confused), Too Many Eyes (eat 1: Mark every foe around a tile), The Tree That Isn't There (acorns rain on an
  area for 4; +1 acorn if there's room), Hangry (0 AP, empty cheeks only: Empowered), Fine, Have One (give an ally an acorn: Hasted,
  +1 AP).
- Signature *The Acorn That Should Not Be*: a colossal acorn with too many eyes lands within 5: 16 damage to every foe
  within 2 of it, Confused; then his cheeks fill up.
- Sustain (D9 and Nov 18): stress eating (his passive); his hero item *Winter Coat (Built In)* adds 2 (6 in all). Never
  on a kill, an object or a death (Betty's), never on leaving melee (Kiri's), never a button, never a threshold.
- Combos: Confused crowds swing at each other after a pull-in (Mosh Pit, Center of Attention); the Hollow's Root sets up
  Kick 'Em; Too Many Eyes Marks a crowd for the party's area hits; Root Canal Weakens the brute before it swings; Fine,
  Have One gives a big hitter a fourth AP.
- Sprite: a near-spherical russet squirrel whose cheeks puff with every acorn held, buck teeth, an acorn-cap beanie and
  an emergency acorn in his paws, a huge bushy tail with three eyes in the fur, dark leaves drifting upward around him
  and a green-violet murk with blinking eyes underfoot.

### Priscilla the Fetching — Goblin Wizard (Apprentice) (she/her)
h21, the 21st hero (the user, Nov 19; normative spec `.tmp/h21/addendum-priscilla.md`, the quest piece
`.tmp/h21/addendum-quests.md`). Available from the start.
User's brief: *a female goblin wizard. Every encounter she has a "sidequest": she is an apprentice wizard tasked by her
master to collect certain things (corpses of enemies, etc.), and she gets a buff on completing the quest.* Her master is
someone else (not Master Dorkhai): never named, never seen, never given a pronoun, always "her master" in lower case. A
small, eager goblin in a wizard hat three sizes too big; every fight a paper bird brings her master's errand, and she
lives for the gold star at the end. She is still learning her spells; she is excellent at fetching. Role: frost caster
and errand runner. 24 HP (+4/level), move 4, init +2.
- Passive *Sidequest!*: every fight a paper bird brings one errand from her master (14: corpses, tails, femurs, ooze,
  something leafy, a spare eyeball, brimstone, spare parts, goblin lunchboxes, flash-frozen specimens, splinters, floor
  samples, a souvenir off the boss, an acorn from Phat Gus). Wanted specimens appear where qualifying foes die, objects
  break or her master marked the floor; she bags them on or next to her (within 2 when the party wins), or by defeating
  the foe herself; goblins leave their lunchbox. Done: a *Gold Star* (+1 AP now and at the start of each of her later
  turns, for the rest of the fight) and she heals 6 + her level (v3.7 lift: was 4 + her level). Failed: "See me."
  Nothing else.
- Basic *Magic Missile (Singular)* (5, within 4). Starters: *Mage Hand-Me-Down* (1 AP, no cooldown, no sight: fetch the
  wanted specimens on or next to a tile within 5 and flick a foe there for 3) and *Ray of Frost (Mild Chill)* (7 frost
  within 5 and Slowed; a Wet foe freezes).
- Pool: Magic Missile (Plural) (3 unaimed missiles of 3 at the nearest awake foes within 5), Polymorph (Newt-ish) (a
  non-boss foe is a Sheep for its next turn), Grease (Kitchen Grade) (an Oil Slick; foes in it Slowed), Snowball Swarm
  (Practice Size) (4 frost around a tile), Misty Step (Damp) (teleport 3, a Puddle where she stood), Show and Tell (5
  psychic, +2 per specimen bagged), Label Maker (FRAGILE: Vulnerable, and it counts as any kind of foe for her errand).
- Signature *Into the Jar!*: 15 to every foe on or next to a tile within 5 (no sight); each non-boss foe there left with
  10 HP or less is jarred (a goblin is sent home instead).
- Sustain (D9 and Nov 18): the Gold Star's biscuit (her sidequest done, once a fight); the Robe With a Biscuit Pocket
  adds 3. Never on a kill, a death or a broken object (Betty's), never a button, never a threshold.
- Combos: Wet foes (Rasma's Tea, Anyone?, puddles, her Misty Step) freeze under her frost; her Grease is fuel for every
  fire in the party; per-hit buffs (Valdris' Forge Weapon) add to every missile; the party's kills drop her specimens.
- Sprite: a small mint-green goblin in an indigo robe and a floppy wizard hat (both too big), round glasses, two braids,
  a wand, a satchel and a specimen jar that fills as she bags; a paper bird perches on her hat until the errand is done,
  and a gold-star sticker replaces it.

### Master Dorkhai the Grizzled — Human Guildmaster (he/him)
h21, the 22nd hero (the user, Nov 19; normative spec `.tmp/h21/addendum-dorkhai.md`, the quest piece
`.tmp/h21/addendum-quests.md`). Available from the start.
User's brief: *a grizzled, grey-haired guildmaster whose gameplay focuses on giving quests to other party members that
provide them buffs, though he can handle himself in close combat if needed; lines with Hjalmar showing the two are
familiar (how, left vague).* An old adventurer who runs the guild now and came along "to supervise". Not Priscilla's
master. Role: quest-giver support who still swings. 32 HP (+4/level), move 4, armor 1, init +1.
- Passive *The Guild Pays*: allies who finish his jobs earn **Guild Seals** (+1 damage with every hit per seal, 2 from his
  level 5, attacks of opportunity too, for the rest of the fight; up to 3: Copper, Silver, Gold). A use whose jobs all
  come down unfinished costs nothing: the skill is ready again. *Admin Fee*: once a round, a finished job heals him 4 HP.
- Every job comes down at the start of his next turn, so each ally gets one turn at it. Jobs go to heroes only; a
  summon's work counts for its owner. Staff can't claim: his own kill voids his bounty.
- Basic *Old School* (6, adjacent). Starters: *Dead or Alive* (a WANTED foe that isn't a minion or a boss: whoever
  defeats it earns a seal) and *A Day's Work* (an ally whose damage to foes plus healing of others reaches 8 earns one).
- Pool: Escort Mission (the first other ally to end its turn next to the client with a foe near is paid), Pest Control
  (Stun, Root, Slow, Taunt, Charm or Confuse a foe; sleep, freeze, slip and sheep count too), Sweeten the Deal (0 AP: a
  job pays 1 more), Morning Briefing (a day's work for every ally within 2), Old Habits (7, 10 if he hasn't moved),
  You're Fired! (4 and knocked back 2; III drops a wind-up), Seen It All Before (the next hit on him deals half; its
  status is *Unimpressed*).
- Signature *PAYDAY!*: every ally hero earns a Guild Seal, and so does he.
- Combos: a bounty focuses the party (and can be Priscilla's specimen); Phat Gus's Haste on a job holder; Valdris' Forge
  Weapon stacks with seals; Encore! lets him post again; Escort Mission on himself plus Old Habits standing still.
- Hero items: The Grandfather Clause (seals go to 4: Employee of the Month), Moth-Eaten Guild Coat (the fee heals 3 more, 7 in all; v3.7 lift: was 2),
  The Good Pen (his first job each fight is free).
- Sprite: a stocky, grizzled grey-haired human in a sealing-wax red guild coat with a brass badge, an old sword, his
  ledger and a little notice board strapped to his back.

### Deckard the Trustworthy - Human Fey Warlock (he/him)
h23, the 23rd hero (the user, Nov 28-29; normative spec `.tmp/h23/addendum-deckard.md`). Available from the start.
User's brief: *a human warlock of the fae; extremely sinister, and it is never entirely clear whether he will betray the
party; a "form of dread" (the user's correction: the form BUFFS him, and it is the enemies who fear); otherwise quite
beguiling.* The doubt is barks and logs only: he never betrays (no friendly fire, nothing of his hurts or moves an ally).
His pact is fey (words: deal, terms, favour, gift, glamour), never infernal; his patron has no name and no pronoun.
Extremely sinister and extremely polite, and it is never clear whose side he is on (he is on yours). Sweet Nothings charms, Fair
Trade swaps places with a foe and Confuses it, Wicked Glamour Dazzles, Fairy Lights, Darling Marks a circle, Make an Example
punishes the Frightened. **Drop the Smile** puts him in Dread form for two turns: +2 damage with every skill hit, 2 less damage from
every skill hit (v3.7 lift: was 1 less), and every foe his skills damage (Courtesy Bolt included; the user, Dec 2) is Frightened; a Frightened foe FLEES on its turn
(the user's "Flee", Dec 2: its full move away from him over safe ground, then no further walking) and never attacks him that turn (it aims nothing at him: no attack, skill or status; Dec 4); its other
hits on him deal half. Dread Dividend heals him 5 once a round when a foe he Frightened is defeated. No Strings Attached costs him
HP to give an ally Empowered. Entirely Without Malice (Hype): the form, then 8 to every foe within 4, all Frightened.
**Role** beguiler · Dread form · ranged control. **Stats** 26 HP (+4; 24 before the Dec 2 tune), AP 3, move 4, armor 0, init +2. **Basic** Courtesy Bolt (5, range 4; in the form it Frightens too). **Start** Drop the Smile, Sweet Nothings. **Pool** Drop the Smile (1 AP, cooldown 4 / 3 / 4, the form for 2 turns, 3 at III), Sweet Nothings (Charm, not bosses), Fair Trade, Wicked Glamour, Fairy Lights, Darling, No Strings Attached, Make an Example, Gracious Exit, Lovely Hair, Honestly. **Signature** Entirely Without Malice. **Passive** Form of Dread with **Dread Dividend** (his one conditional heal: 5 HP once a round, 7 with the Silk Waistcoat of Unlimited Confidence, self only). **Items** The Gentleman's Cane (the form 1 turn longer), the Silk Waistcoat of Unlimited Confidence, The Very Nice Ring. Bosses and immovable foes stand their ground but still deal half damage; Frightened is not stun-like (it never pays Master Dorkhai's Pest Control); a fleeing foe crosses safe ground only (no hazard, ledge, object, surface or trigger tile), so a fear never sets off anything that could hurt an ally. **Sustain**: Deckard: Dread Dividend 5 (7 with the waistcoat), self only; the healers of others stay Ellaria, Josiah, Valdris.

### Rai'el the Controlled - Elf Wildfire Druid (he/him)
h23, the 24th hero (the user, Nov 29; normative spec `.tmp/h23/addendum-rael.md`). Available from the start. Written Rai'el
with the straight apostrophe (U+0027) everywhere. User's brief: *a male elven wildfire druid, Pebbles's master; pretty much
ranged fire spells, including a flaming orb, an AoE damage orb he can move around; in the same party as Pebbles they
have lots of interactions (but no gameplay bonus).*
*An elf who has watched forests burn and grow back for centuries and calls fire gardening. Pebbles's master; the dog disputes the wording.*
**Role** ranged fire · steers a flaming orb · wildfire. **Stats** 26 HP (+4; v3.7 lift: was 24), AP 3, move 4, armor 0, init 0. **Basic** Strike a Match (3 fire + Burn 1, range 4). **Start** Flaming Orb, Flaming Stick. **Pool** Flaming Orb, Flaming Stick, Wildfire, Flashover, Fan the Flames, Backdraft, Cinder Step, Hot Potato, Heat Haze. **Signature** Nature's Reset Button (10 fire + Burn 2 to every foe within 3 of the orb, the ground burns as Wildfire, plain ground only). **Passive** Controlled Burn (a foe he set Burning dies while still Burning: the fire jumps, foes next to it Burn 2) with **Marshmallow Break** (his one conditional heal: 3 HP once a round, self only; v3.7 lift: a Scorch of his orb that hits a foe toasts one too, under the same once-a-round gate). **The orb**: a flying summon (10 / 12 / 14 HP) that rides his turn with 2 AP of its own, moves 3, never provokes, is fire-proof, and Scorches every foe beside it (5 / 6 / 6 + Burn 1) once a turn; it burns out at the end of the third of his turns after the one it is conjured on (the user, Dec 2: a lifetime; the status Short Wick shows the turns left), and can be destroyed sooner; one at a time; foes only are ever hurt, and a foe his Backdraft pushes into an object never breaks it (no brazier splashes real fire on an ally). **Pebbles**: when both are in the party they talk to each other (barks and a log, no numbers). **Sustain**: Rai'el: Marshmallow Break 3 (5 with Marshmallow on a Stick), self only; the healers of others stay Ellaria, Josiah, Valdris. **Items** The Eternal Pilot Light (+10% damage; the first destroyed orb of a fight refunds Flaming Orb's cooldown; an orb that burns out is not destroyed), Flame-Retardant Robe (Allegedly), Marshmallow on a Stick. Scorch once a turn (no cooldown, a gate); Flaming Orb cooldown 3 / 3 / 2 (ready again about when the orb burns out). Dec 2 tune (lead decisions R1-R3): Scorch 3 / 4 / 4 -> 5 / 6 / 6, the orb 8 / 10 / 12 -> 10 / 12 / 14 HP, Strike a Match 4 -> 3, the orb's lifetime, AutoPlay terms; the numbers in docs/notes/hero-rael.md "Tune (Dec 2)".
**Pebbles** pair lines live in his file only: `DD.Rael.PEB` (9 moments, 35 exchanges), played with both active, never in a sim, no number reads the other.

### Dave Prime the Original - Skeleton Fighter (he/him)
h25, the 25th hero (the user, Dec 4; normative spec `.tmp/h25/addendum-daveprime.md`, "the addendum" below). Available from the start.
*A skeleton who is delighted to be here, and "here" in general. Swings a sword, hides behind a smiley-faced shield, and calls in his fellow Daves for one hit each.*

**Role** sword & shield · calls in the Daves.
**Stats** 32 HP (+4), AP 3, move 4, armor 1 (v3.7 lift, was 0: the smiley-face shield), init +1.
**Basic** Up Top! (5, then gain 2 Block).
**Start** Davimoto, Draw!, Stepdave, No!.
**Pool** Davimoto, Draw!, Stepdave, No!, Huddle Up!, Shield Boop, Heads Up!, Big Friendly Swing, You Got This!, Dave Group Chat, Pull Yourself Together.

**The Daves**: each call is its own skill on its own cooldown, and both fit in one turn (2 + 1 AP).
- Davimoto, a samurai skeleton, appears beside a foe within 4 and cuts it for 8 / 10 / 12, ignoring Block and armor (2 AP, cooldown 2).
- Stepdave, a shambling dork, trips onto a foe within 3: 4 / 5 / 5 and Vulnerable 1 turn; III adds Rooted (1 AP, cooldown 2).
- Each Dave strikes once and vanishes inside the skill. A Dave's hit is Dave Prime's own.

**Signature** Davalanche! (every foe within 2: 10 ignoring Block and armor, then Vulnerable 1 turn).
**Passive** Proud of My Daves: each Dave arrival makes him Beaming, so his next sword, shield or skull attack deals +2 per Beaming (max 2). **Bring It In** is his one conditional heal: each Dave that strikes hugs him on the way out for 3 HP, once per Dave per turn (6 on a turn both strike), self only (v3.7 lift: v3.6 healed 4, only on a turn both struck).
**The shield**: 2 Block on every Up Top!, plus Huddle Up! (he and allies within 1 / 2 / 2 take half damage from single-target hits by foes not next to them, until the start of his next turn or his down; III also gives him 3 Block).
**No friendly fire**: no skill of his hits an ally at any level. Shield Boop pushes only the foe it hits; a foe pushed
into an ally stops there with the generic push bump on both (the push rule for every pusher, not a hit of his; the sim
counts it apart as `boopBump`).
**Sustain**: Bring It In 3 a Dave, 6 a double turn (4 / 8 with the Big Carton of Milk), self only. The healers of others stay Ellaria, Josiah and Valdris.
**6.1 overlaps**: the "Dave Prime (h25)" bullet of 6.1 below (the addendum's section 10). **Reserved names**: the h25
sentence of this section's reserved names (the addendum's section 11).

**QA shots** (`tools/shot.sh`, `debug=1`, never `sound=1`, one at a time):
- Dave Prime beside a Skeleton Intern at rot 0 / 90 / 200 (he reads as a hero).
- Davimoto's dash, cut and walk-off, and Stepdave's hop, trip and collapse, at three yaws.
- A double turn with the hug and three bubbles.
- Huddle Up! rings on him and two allies.
- The Davalanche! banner.
- The HUD party column during a call.
- The campfire seat.
- 25 cards in party select (scrolled and not) and the Hall.

### 6.1 Design notes — open overlaps (documented, not redesigned)
Skills from the user's briefs that ended up doing nearly the same job. They are fine in play (different heroes,
different forms); a later design pass may differentiate them. Nothing here changes the game.
- **Fabulous Strut** (Zarathor) ≈ **Hot Zoomies** (Pebbles): a 1-AP dash that leaves fire on the tiles behind it
  (Strut: a straight line of 3–5; Zoomies: any route of 4–6 that spares tiles under allies).
- **Butt Out** (Betty) ≈ **Use Your Head** (Marwyn): a 2-AP adjacent hit that Stuns, cooldown 3 → 2 (Marwyn's hits a
  little harder and costs him 2 HP).
- **Get Off My Lawn** (Slate) ≈ **LOOK AT MARWYN!** (Marwyn) ≈ **Hold the Line** (Basanos, human form): 1 AP, Taunt
  every foe within 2 (3 at level III) and gain Block. Bleat of Defiance (Betty) and Bork! (Pebbles) are the same taunt
  without the Block.
- **Power Ballad** (Syllamin) = **Howl** (Basanos, wolf form): the same text — he and allies within 2 are Inspired for
  1 turn (III: within 3, for 2 turns); Howl has the longer cooldown (3 vs 2).
- **Hjalmar's traps ≈ Corelos' glyphs**: Firecracker Bundle and Bear Trap are floor traps that hurt the first foe to
  step on them, like Glyph of Warding (which also bursts next to it, can be detonated, and Roots at level III like the
  Bear Trap).
- **Benedick (V3)**: Riddle Me This ≈ Cease & Desist / Butt Out (a single Stun; his is ranged and dragon-only) ·
  Wing It ≈ Big Wag (adjacent damage + push) · Snail Mail ≈ Arrow from Beyond (delayed; his hits a tile area, hers
  follows the foe) · Snail Slime ≈ Web / Cheeto Dust (snags: slime stops a walk without Root or Slow) · Spit Shine ≈
  Buga's Crumb Trail (a ranged floor patch: his stops walks, Buga's Slows) · Lettuce Pray ≈ Divine Forge's Block (small
  radius, no damage buff) · I'll Wait is the only single-target ranged taunt. His transform shares Basanos's shape on
  paper only: delayed, timed, cooldown-gated, protective and ranged, and it never heals.
- **Rasma (h19)**: Touché ≈ Spiked Pauldrons / Barkskin / Gun Show (Thorns): his is one riposte (two at III) that
  carries his enchantment · Sweeping Bow ≈ Frenzy / Wing It / Big Wag (every adjacent foe; its rider comes from his
  blade) · his enchantments ≈ Freshly Forged / Flame-Forged Edge / Empowered (weapon buffs): his are on himself only,
  one at a time, elemental, counted in charges, on attacks of opportunity too, never fire (not Pebbles' fire, not
  Valdris' forge, not Corelos' glyphs; no transform, so not Basanos either) · Tea, Anyone? ≈ Keg Stand's splash (Wet;
  his is aimed, single, no heal) · A Disapproving Look is the hero side's only Silence.
- **Biz (h19)**: Nothing to See Here ≈ Goblin Mode's Stealth (no teleport) · Zip Line ≈ Air Mail / The Ol' Switcheroo
  (moving an ally; Spooder reels, no damage) · Turn It Off and On Again ≈ Summon Corgi (a re-summon, only of a scrapped
  robot, at its heap) · World Wide Web ≈ Zoomies' shape (an owner skill centred on a pet; Root, no damage) · Thwip! ≈
  Chew Toy / Bear Trap (a single Root, here a robot's; Biz lays nothing a foe springs, so not Hjalmar's traps). Near
  shapes against the other heroes' summons: Ellaria's corgis (one at the start, up to three, random names, beasts that
  bite and bark a Taunt) and Josiah's Onyx (one raven at every fight start, called back by Raven Dive) ≈
  Batteries Included's start (exactly two machines from the start, never more, fixed names, two different jobs, no
  taunt; a scrapped one reboots at its Scrap Heap) · Corelos' Infernal Lawyer (an imp summoned once a fight that pokes
  and Taunts), Zarathor's Statue of Me (an immovable gold statue that Taunts) and Sparrow's Evil Twin (a Blood Clone
  that Taunts) ≈ a robot as a body on the board: Biz's never taunt, act on his turn with their own skills (Confused,
  Rooted) and come back. A first on the hero side: the Big Red Button's sacrifice.
- **Phat Gus (h19)**: Don't Listen to the Trees ≈ Hair Flip (a status around the hero): his is Confused (attacks turn,
  may hit friends), deals psychic damage and costs an acorn · Down the Squirrel Hole ≈ Ethereal Step (a teleport): his
  ignores sight, costs an acorn and Confuses the foes he left; it never heals on leaving · Hangry ≈ Liquid Courage
  (Empowered): his needs empty cheeks · Too Many Eyes ≈ Murder of Crows III (Josiah) / Lullaby of Mediocrity III
  (Syllamin), which add Marked 3 to their areas: his Marks at every level, for 1 AP and an acorn, with no damage and no
  Sleep · Fine, Have One ≈ Campaign Promise (Mayor Buga) / Hype Man (Syllamin): an ally gains 1 AP on its next turn;
  his is the Haste status (the only Haste a hero hands an ally; a wild surge's Caffeine Surge Hastes only the surger, at
  random), costs 1 AP and an acorn, and reaches 1 / 2 / 3 tiles · The Hollow Hungers ≈ Entangling Roots (Ellaria: damage + Rooted): his is one foe, a floor that bites for 12 (no bramble surface, no area,
  no plant), for 2 acorns; Root Canal's roots never Root (they Weaken). He eats his own acorns, never on a kill, an
  object or a death (not Betty's Eats Anything), is never called a druid (not Ellaria) and never transforms (not
  Basanos or Benedick).
- **Confused on the hero side (h19, plan D7)**: Phat Gus's status (three skills) and Hjalmarino's Cymbal Crash (one
  adjacent foe, never a boss). Two kits share it on purpose: a cross-hero combo (Cymbal Crash sets up Phat Gus's
  Incisor Decision), not a duplicate skill. A wild surge's Confused Duck (at random, no hero's skill) also honks a foe Confused.
- **Priscilla (h21)** (near shapes, each distinct by its stated rider): Priscilla ≈ Sparrow (both goblin casters,
  she/her): Sparrow pays HP, Bleeds and stabs; Priscilla runs errands, freezes and fetches; opposite looks (hood and blood
  aura vs wizard hat, glasses and jar) and voices · Misty Step (Damp) ≈ Ethereal Step / Goblin Mode / Down the Squirrel
  Hole / Fae Blink (teleports): hers leaves a Puddle · Polymorph (Newt-ish): the first hero skill that Sheeps (a
  consumable and wild surges do it at random); near Cease & Desist (Stun): a Sheep can still walk · Grease (Kitchen
  Grade): the first hero skill that lays oil (a wild surge spills some at random); near Stomping Grounds (an area
  Slow): hers leaves fuel · Magic Missile (Plural) ≈ Haunted Volley: hers targets the nearest awake foes, can't be
  aimed and ignores sight; Magic Missile (Singular) is a cheap spell · Ray of Frost (Mild Chill) ≈ The Cold Shoulder
  (Rasma's frost sword): hers is a ranged spell with Slowed; both freeze Wet foes (the engine's frost rule) · Snowball
  Swarm (Practice Size) ≈ Gold-Plated Fireball (an area at range): frost, no surface · Show and Tell: psychic like
  Syllamin's jokes and Phat Gus's whispers; it scales with her jar · Label Maker ≈ Tacky Hex (Vulnerable): hers is 1
  turn at I, and the label steers her sidequest · Mage Hand-Me-Down ignores sight like Kiri's arrows, for 3 damage: its
  job is fetching · the Gold Star's +1 AP ≈ Haste (Phat Gus's Fine, Have One) / Campaign Promise / Hype Man: hers is her
  own, earned, for the rest of the fight · specimens vs Betty's Eats Anything and leftovers, and Phat Gus's eating: she
  collects, never eats, never heals on a death; a specimen next to Betty is Nibbled and still counts · her sidequest vs
  his jobs (Master Dorkhai's): one engine piece; hers comes from her absent master, one a fight, she collects, the buff is
  hers; his are given to allies, who earn the reward.
- **Master Dorkhai (h21)** (near shapes, each distinct by its stated rider): Guild Seals ≈ Freshly Forged / Updated (+N
  every hit): his are earned by the ally's deed, +1 a seal, all fight, on hero allies; they stack with Forge Weapon ·
  jobs ≈ Delegate (Buga spends an ally's basic now; a job asks for a deed on the ally's own turn) · You're Fired! ≈
  Walking Stick Whack / Hammer of Faith (a hit + push 2): no heal, III drops a wind-up · Seen It All Before ≈ In His
  Shell (half damage): one or two hits, no AP spent beyond 1, no shell · Old Habits ≈ With All Due Respect (a big single
  melee hit): his pays for standing still · PAYDAY! ≈ Divine Forge (party damage per hit): +1, all fight, no Block.
- **Deckard (h23)** (near shapes, each distinct by its stated rider): Deckard ≈ Zarathor (the other warlock: Zarathor is a
  tiefling who pays gold and fire for bling; Deckard beguiles and, after one dropped smile, frightens) · Corelos binds with
  runes, Debt and the Infernal Lawyer (Deckard's pact is fey: deals, favours, glamour, never paperwork) · Sweet Nothings is
  one of the roster's charms (Pebbles, Corelos, Buga, Syllamin; Syllamin's charm comes with insults and damage) and Fair
  Trade is the first "swap with a foe" (it Confuses) · Basanos's form is a body, Deckard's is an aura of fear on his own
  skill hits (and a buff on him: foes flee, he never does) · Priscilla / Marbles: none.
- **Rai'el (h23)** (near shapes, each distinct by its stated rider): Rai'el ≈ Ellaria (the other druid): one non-animal
  summon, no heals of others, no roots · Pebbles (the fire dog): Rai'el is ranged, leaves no trails and has no "next to a
  Burning foe" payoff; his orb is fire-proof, he is not; the two talk when both are in the party, and nothing of either
  reads the other · Zarathor: no tile-aimed circle, no gold, an area he steers · Corelos / Marbles: no contract, no wild
  magic · Valdris enables Burn for others, Rai'el spreads his own · Josiah: a ring around a summon too, but the orb moves,
  hits every turn and has HP · Rasma: no enchants. Wildfire is its own surface that hurts only the other side.
- **Dave Prime (h25)** (near shapes, each distinct by its stated rider): vs the persistent summoners (Ellaria's corgis,
  Josiah's Onyx, Biz's robots, Corelos's Lawyer, Sparrow's clone and Zarathor's statue persist and must be protected or
  steered; Rai'el's orb lives three turns and is steered): the Daves exist only inside the skill that calls them, with no
  body, no AP, no upkeep and one move each; Release the Corgis and Raven Dive leave or keep a unit, the Daves always leave
  · vs the Taunt + Block tanks and sword users: Marwyn, Slate, Basanos, Benedick and Betty Taunt and gain Block, Dave Prime
  never Taunts; Benedick's shell halves every hit on Benedick alone, Huddle Up! halves single-target hits from foes not next
  to the holder, until his next turn, on Dave Prime AND his allies; Master Dorkhai halves his own next one or two hits;
  Valdris and Benedick give allies Block, Dave Prime gives Block only to himself; Rasma ripostes, Basanos transforms and
  swap-guards, Buga's Human Shield swaps; Hjalmar is a trapper, not a tank; no other hero carries a shield sprite · vs the skeleton foes (Skeleton
  Intern, Work-Study Skeleton, Skeletal Backup Dancer, Skeleton Mini, Death Knight): a lime tabard, an orange scarf, a
  yellow smiley shield, sky-blue eyes (bluer than the Intern's cyan) and a wide open grin, against bone, grey, a flat
  teeth bar and red or cyan eyes. Nothing of his reads another hero.
- **Quests (h21)**: Priscilla's sidequests vs Master Dorkhai's jobs: one quest system, two verbs. Hers come from her
  absent master, one a fight; she collects, the Gold Star is hers. His are given to allies, due at his next turn; the
  ally earns the Guild Seal.
- Other open calls: Zarathor's starters (Throw Money At It + Wild Card would put his wild magic in his hands from
  turn 1; the ui suite's POOL list moves with them); the Plot Armor Blessing keeps a walk going at 1 HP where the
  Phoenix Feather ends it.

## 7. Shared content
- **Generic skills** (`owner: 'generic'`, 12, learnable by anyone via tomes): Throw Chair, Second Wind, Dodge
  Roll, Rude Shove, Rally the Troops, First Aid, Sand in Your Eye, Come At Me, Bro, Sucker Punch, Barrel Toss, Power
  Nap, and **Tactical Retreat** — the generic Disengage: walk up to 3 tiles (5 at level III) without provoking attacks
  of opportunity.
- **Items** (51 shared: 20 common, 16 rare, 7 legendary, 8 cursed; plus 3 hero items per hero, Josiah and Hjalmar 4;
  the First-Aid Fanny Pack is ordinary common loot since D9, §3): weapons
  (damage riders), armor (max HP, **armor** — each point takes 1 off every attack, down to a minimum of 1 damage —
  retaliation and resistances),
  trinkets (weird hooks; an `init` bonus lives here). **No item gives Block at combat start** — nobody starts a fight
  with Block (§4.1); Block only comes from skills and a few mid-fight effects. Cursed items have big upsides and
  hilarious, mechanically real downsides.
- **Consumables** (15): Red Drink (heal), Big Red Drink, Bucket of Ice Water (revive a downed ally within 2 at 50%;
  every party starts with one), Flask of Bad Decisions (fire AoE), Smoke Bomb, **Energy
  Drink (+2 AP**: you now, or an adjacent ally on its next turn), Antidote, Liquid Courage, Scroll of Yeet, Bag of d4s,
  Holy Water, Frost Flask, Thunder Jar, Pocket Sand (Family Size), Mystery Potion.
- **Wild magic** (~24 surges, mostly beneficial, some chaotic): gold shower, swap places with a random unit,
  turn a random enemy into a sheep, accidental fireball, summon a confused duck, everyone pushed 1 tile south,
  heal everyone (enemies too), grow huge (+50% damage), bees, rain (extinguish + water), etc.
- **Scars** (~12): small permanent debuffs with funny names; removable at shops/taverns.

### 7.1 Random passives — *The Table of Questionable Blessings* (user request: "very random", 4 slots)
Every hero keeps their built-in passive (their identity) and ALSO collects up to **4 random passives** rolled on a
big d100 table. The table is the most chaotic thing in the game: some entries are clean stat boosts, many are
weird, conditional, proc-based or two-edged, a few are build-defining legendaries, and the cursed ones are huge
upsides with hilarious, mechanically real downsides.
- **Earning**: every level-up rolls once (before the skill choice); at the start of a run every hero rolls once
  ("Session Zero character quirks", never cursed). Events can grant extra rolls; the shop sells a re-roll.
- **The roll** is shown as a d100 (the number maps to the entry's slice of the weighted table) with a rarity-coloured
  result card. Rolling a passive you already own **upgrades** it (I → II → III, like skills); maxed ones can't
  be rolled. With a free slot the new passive is socketed; with all 4 slots full you **replace** one (it's gone)
  or **discard** the roll.
- **Rarity** (default weights): common 10, uncommon 6, rare 3, legendary 1, cursed 4. 79 entries: 33 common,
  18 uncommon, 11 rare, 6 legendary, 11 cursed. Mostly hero-agnostic; some only appear for heroes they suit
  (`requires`: summoners, flyers, HP-payers, gold-spenders...).
- **Power budget**: a common ≈ a third of a skill level (+1 armor, +2 damage in a niche, a small proc); rare ≈ a
  strong item; legendary changes how the hero plays; cursed = legendary upside + a real cost. Levels II/III
  scale ≈ +50% / +100% or add a rider.
- **Very random** means: random procs (10–30% chances), wild magic triggers, ducks, teleports, weird conditions
  (adjacent to a wall, on high ground, at exactly 1 HP, on odd rounds, when an ally says something...), run-layer
  effects (gold, shop prices, healing, a heavier weight in the level-up roll — there is no XP), and pure chaos — always
  exact in the text, always tested.
- Examples: *Lucky Socks* (crits... sort of), *Main Character Syndrome* (+Hype from your kills, allies get less),
  *Plot Armor* (once per fight, a lethal hit leaves you at 1 HP), *Allergic to Goblins*, *Pet Rock*, *Spicy Blood*
  (attackers catch fire), *Haunted by a Ghost Accountant* (+gold, sometimes Confused), *Sleepwalker*, *Coin Magnet*,
  *Overcaffeinated* (+2 initiative, +1 AP in round 1, −1 AP in round 3: the crash), *Quantum Pockets* (random
  consumable some fights),
  *Emotional Support Duck* (summons a duck), *Cursed: Glass Cannon*, *Cursed: Kleptomaniac*, *Cursed: Loud Eater*.

## 8. Enemies
Design rules: every enemy has a **readable gimmick** shown in its tooltip/inspect panel and visible in how it
behaves; 1–3 skills; an AI style; an initiative modifier; a strong silhouette (SpriteSpec); 2–4 barks per key; a
codex `desc` joke. v2: enemies act on their initiative turn without telegraphs (only bosses and a few other enemies wind
up their biggest attacks: "Elite wind-ups" below).
Each act ships ~8 normal/minion enemies + 3 elites + 8–12 encounters (normal + elite) using its themes.
- **Targeting (v2, user request: "mobs seem to prioritize the lowest health hero irrespective of range, and melee
  characters feel very weak")**: enemies attack what they can actually **reach this turn** (walk cost, line of sight,
  the attacks of opportunity a walk would provoke count as a cost). Brutes **stick to the hero next to them**
  (engaged), then weigh threat (how hard a hero hits) and damage; low HP is only a tiebreak, though a sure kill still
  tempts an unengaged enemy. Ranged enemies keep their distance and shoot what is in range (a melee hero next to an
  archer pins it). Taunt still forces: a taunted enemy walks to its taunter through attacks of opportunity. Only
  **sneaky types dive the weakest hero**: give rogues, flyers, imps and assassins the `'assassin'` (alias
  `'skirmisher'`) AI style — they go for kills, the wounded and the squishy and shrug off attacks of opportunity
  (though never a lethal one). Nobody walks into an attack of opportunity that would drop it.
- **Divers** (the `'assassin'` / `'skirmisher'` style, one kind per act so the act's fights stay readable): the
  **Cellar Spider** (act 1), the **Will-o'-the-Wisp** and the **Gargoyle** (act 2), the **Imp Influencer** (act 3).
  Everyone else sticks to whoever is next to them or keeps its distance.
- **Elite wind-ups**: each elite announces at most one signature move (⏳, lands at the start of its next turn, a stun
  interrupts it): the Mimic's **Lid Slam** (act 1's only one), Mama Owlbear's **Earth-Shaking Stomp** and (v3.7) Flesh
  Golem Gary's **Gary Throw** (act 2; v3.7 also makes the Will-o'-the-Wisp's **Swamp Gas Zap** a wind-up, act 2's
  one normal enemy that winds up), the Young Red Dragon's **Hoard Breath**, the Death Knight's **Villain Monologue** (silence or 20+ damage also
  stop it) and the Pit Fiend's **Hostile Audit** (act 3; v3.7 also makes three act-3 normal enemies wind up: the Floating
  Eyeball Intern's **Unpaid Overtime Beam**, the Natural 1 Golem's **Throw the Bones** and the Minotaur Middle Manager's
  **Bull Market**). Everything else happens at once.
- **Act 1**: Dire-ish Rat (packs, Bleed), Goblin Grunt (a spear that reaches 2 tiles), Goblin Slingshot Kid (line
  shot), Kobold Union Rep (Strike Action!: allies Inspired), Sewer Slime (splits on death), Spore Bro (walks up and
  explodes into poison), Cellar Spider (webs and Root; the diver), Bandit Bard Critic ("Bad Review": Weak). Elites:
  Mimic (Disappointed) (Gold Digger swallows party gold; the Lid Slam), Bugbear Bouncer (throws heroes), Gelatinous
  Cube (engulfs).
  *v3.7 Fair Fights (move or shoot, plan §2.0-2.1)*: act 1 reaches at most 5 tiles. Rock Toss is 4 tiles in line of
  sight; Bar Stool Toss and Spit Out Previous Adventurer need line of sight; all three go off only from where the
  thrower stands (never after a walk). Bad Review and Strongly Worded Memo reach 5 (were 6); the Slingshot is a 5-tile line.
- **Act 2**: Skeleton Intern (reassembles unless finished properly), Zombie (Unpaid) (yanks a hero in and Roots it),
  Cultist of the Forbidden Brunch (heals with mimosas, serves Hollandaise Horrors), Will-o'-the-Wisp (blinks, chain
  lightning; a diver), Owlbear Cub (charge), Banshee (Wants to Speak to the Manager) (cone Stun), Gargoyle (dives from
  its perch, then Stone Form; a diver), Pixie Swarm (Fairy Dust-Up: Dazzle; single-target hits deal half). Elites:
  Mama Owlbear (leaps and mauls; the Stomp), Necromancer TA (raises dead, bone walls), Flesh Golem Gary (lightning heals
  him; throws; Tesla Coils).
  *v3.7 Fair Fights (move or shoot, plan §2.0-2.1)*: act 2's at-once shots reach at most 4 tiles (the TA's Red Pen of
  Doom 5; the gargoyle's dive and Mama's pounce are 5-tile leaps from where they stand).
  Coffee Run (3 tiles, cooldown 2), Fairy Dust-Up, One-Star Review, Scalding Latte (4) and Red Pen of Doom (5) go off
  only from where the unit stands, in line of sight (Arc Discharge needs line of sight too). The wisp's Swamp Gas Zap
  (4, in line of sight) and the Gary Throw (2-6 tiles, sight not needed) are wind-ups: their tiles glow a turn ahead. Two melee kinds replace a shooter in five normal fights (Unpaid Internship, Don't
  Follow the Lights, Graveyard Shift, The Last Coffee, Bottomless Brunch): the **Tenured Mummy** (slow and armored;
  Required Reading slams the 2 tiles in front, Tied Up in Committee Roots a hero up to 2 tiles away; can't be fired,
  fire disagrees) and the **Hall Monitor Skeleton** (lines up on a hero, then No Running in the Halls!: a 3-tile
  charge from where it stands, 8 damage and Slowed).
- **Act 3**: Imp Influencer (blinks, livestreams; the diver), Hell Hound (fire breath, Lap Dog leap, Ankle Biter),
  Mind Flayer Life Coach (charm, psychic cone), Floating Eyeball Intern (piercing beam, then passes out), Rules Lawyer
  (Devil, Esq.) (OVERRULED!: every buff gone and Silenced; Motion to Dismiss shoves), Natural 1 Golem (d20 attacks),
  Kobold Dragonshield (Shield Wall), Succubus Dating Coach, Skeletal Backup Dancer. Elites: Young Red Dragon (Hoarder:
  guards its Hoard Piles), Death Knight (Very Dramatic), Pit Fiend Accountant (Infernal Debt).
  *v3.7 Fair Fights (move or shoot, plan §2.0-2.1)*: act 3's at-once shots reach at most 6 tiles, in line of sight
  (the Pit Fiend's Itemized Invoice 6, was 8). The Eyeball Intern's Piercing Stare (5), the succubus's Terrible Pickup
  Line (4, was 6) and the imp's Go Live! (4, was 6) go off only from where the unit stands: an imp that blinks can't go
  live that turn; its Hot Take is now point-blank ("in your DMs", 1 tile: it blinks in to deliver it; no attack of
  opportunity). Unsolicited
  Life Advice (5), OVERRULED! (6), the Death Knight's Come Hither, Darling (2-6; the pull stays) and the Invoice need
  line of sight. The eyeball's
  Unpaid Overtime Beam (an 8-tile line) and the golem's Throw the Bones (up to 7, lobbed over walls) are wind-ups: their
  tiles glow a turn ahead. Two new normal kinds: the **Bearded Devil from HR** (a reach-2 brute: Exit Interview sweeps
  the 2 tiles in front for 8 + Bleed 2; Can I See You in My Office? hooks a hero 2-3 tiles away and pulls 1, from where
  he stands) and the **Minotaur Middle Manager** (Let's Touch Base, 9; Bull Market: a wind-up 4-tile lane, then he
  charges the first unit on it, 12 + pushed 2, and is winded that turn; moved off his tile, Rooted or held, he calls it
  off). Intern Orientation now brings 2 eyeballs and a
  hell hound (the minotaur crashes it at round 3); the Self-Help Seminar 1 succubus and the HR devil.
- Enemy skill names never reuse a hero-side name (§6 "Display names are unique per side").

## 9. Bosses (each its own file, handcrafted arena, phases, puzzle)
v2: bosses act on their initiative turn like everyone else (a boss may have two initiative entries if its design
needs it), without telegraphs — except **wind-ups**: the 1–3 signature attacks below that were "telegraphed" or
"delayed" are announced when the boss begins them (banner, marked tiles, ⏳) and land at the start of its next turn.
The puzzles hang off these wind-ups and the arena objects.
Every boss's inspect panel names what it does on its turn and what comes next. Each shrugs off further stuns for a
little while after one lands (Appeal Pending, Recess, Speed-Reading, Squinting, the DM's stun guard); the stun that
lands interrupts the wind-up it was charging (the DM's phase-3 doom is only pushed back). Numbers: §5; knobs: each
boss's notes.
1. **Grimble, Goblin Tax Collector** (Act 1, tax office/vault; 160 HP, **two turns a round**, init +2). Each turn ONE
   action: he raises the Rubber Stamp of Denial over the 8 tiles around him when a hero stands there (v3.7: a wind-up
   that lands one round later; he doesn't walk while it is raised), else his docket — *Levy* (a light hit that steals
   party gold, gains Block; needs line of sight: filing cabinets are cover), *Please Hold* (Root anywhere), *Levy*,
   *Hire Intern* — then he winds up an *Audit* (a paperwork barrage down a whole row or column, one round later: his
   main damage). Gold he holds makes his next Audit hit harder (Ill-Gotten Gains, v3.7: the Audit only). Puzzle: three
   Tax Loophole levers; pulling all three drops the vault door on the DROP ZONE (huge damage, Stun, his Block gone, the
   gold back). Phase 2 *Hostile Takeover* (below half HP, or from round 10): crossing Audits, Garnish Wages (any range,
   still in sight; it takes more gold than HP), Hasted interns, and he leaves the desk.
2. **The Rat King & the Rat Bar Association** (Act 1, sewer junction; 200 HP, 162 in a campaign (act 1's boss row and
   his own ×0.9 HP row, §5), **two turns a round**, init +2, immovable). A crowned swarm of conjoined rats whose wind-ups
   grow stronger every round (Swelling Ranks, up to +6; v3.7); Tangled Tails reels a hero in and Roots them (a light
   hit), and a Rat Pile hits everyone around him (never two turns running); wind-ups *Gnaw* (collapses rotten floor
   into pits), *Sewer Surge* (washes a channel into the drain) and *Order in the Court!* (v3.7: the gavel comes down on
   a 3x3 around a marked hero). Splits into Rat Lawyers (Strike That!, Temporary Injunction) at 66% and 33%. Puzzle:
   two sluice valves flush a channel on your terms — wash the King (30, Stunned, his swarm reset) and his lawyers down
   the drain.
3. **Lich-tenstein, the Overdue Librarian** (Act 2, haunted library; 380 HP, one turn a round). A small Overdue Notice
   to the nearest hero every other turn (no line of sight: it's mail), *Late Fees* on his wind-ups that grow every turn
   up to 12 (v3.7: the wind-ups only; the fine print has a ceiling; shredding a phylactery resets them), and one
   wind-up at a time: *Bookfall* (checkerboard) and its *Second Printing*, *SHHHH!* (Silence), skeleton interns; phase
   2 *FINAL NOTICE* (whole rows, QUIET!!!). Puzzle: three phylactery "overdue books" hidden in the deepest shelves
   (some shelves are mimics; Card Catalogs point the way); while any remain, the lich reforms from his bones.
4. **Dr. Iris, Beholder Optometrist** (Act 2, clinic; 220 HP, one turn a round). *Eye Exam* (an eye-chart "E"
   wind-up: the gaps are safe), the anti-magic cone (Silence), *Disintegrate* (a 2-turn wind-up that tracks its
   target), Optic Rays in a rotating lighthouse pattern, and a Clinical Gaze on every hero she can see at her turn end
   (except right next to her; v3.7: 5, 6 in phase 2; a positional rule: cover, mirrors, hugging her or a stun counter
   it). Puzzle: turn the Exam Mirrors so a charged ray bounces back into her (each mirror once);
   pillars give cover — until closing time: from round 10 nothing hides you from the Gaze and it deals 2 more each
   round, so no fight stalls behind a pillar (finish run, Nov 14: was round 14).
5. **The Dungeon Master** (Act 3 final, the DM's table: felt floor, giant dice, a Mountain Dew can tower, Cheeto
   dust; **400 HP**, one turn a round, init +2). Each turn: **one action** (a **Fudged Roll** of 7 at a hero he can
   see, Get Off My Table (4, push 2), a Random Encounter of cameo minis, a Plot Hook (4, pull 3) on a hero hiding from
   him) and **one wind-up**; **two actions** a turn in phase 3. *House rules* (a random global rule each round). Phase 1
   *Session Zero*: invulnerable behind the DM Screen until its panels fall (then it collapses on him); his roll there is
   the **Roll Behind the Screen** (v3.7), a wind-up on one hero (20 when it lands; a screen panel falling first spoils
   it); *Rocks Fall* wind-ups (36). Phase 2 *The Railroad*: trains (33) thunder down the pencilled lanes; a Track
   Switch sends one through his own row. Phase 3 *Rocks Fall, Everyone Dies*: a doom (75) that lands in 3 of his
   turns (stuns only delay it) unless the heroes cite all three Player's Handbooks to
   rules-lawyer back. He never moves and makes no attacks of opportunity (his cameo minis hold the line for him).
   Whole-fight rule *Fudged in Your Favour* (a rule chip): a roll of his (Fudged Roll, Roll Behind the Screen) never
   takes a hero with 75%+ of their HP straight to 0; at worst it leaves 1 HP.
   Defeat line: "Fine. FINE. You win. Same time next week?" (V3: while the campaign goes on it ends at "Same time
   next—": the twist cuts him off.)

**Act IV — *Under the Table* (V3; a secret in the game until reached).** Every act-4 fight is a mini-boss (a boss
fight: wind-ups allowed, boss rewards) on a hand-made arena, placed only by the gauntlet map. Solo mini-bosses are
`tier: 'boss'` with `boss.mini` (no sheep or charm, falls cost 25% max HP, a stun guard on the DM's pattern); squads are
elites (charm, sleep, sheep and stuns work on them: charming the barbarian into his own cleric is the anti-party joke),
they never die to a fall (they take a fixed amount and climb out), and the encounter names the squad
(`objective.bossIds`). Every fight opens with **Svammiel's cameo**: a banner with his announcer line, a roast of one
hero (that hero may answer back), then **one small, announced cheat** that previews a finale cheat (a 😈 rule chip
with the exact text; a Bribe skips it): Green Thumb at the Gardener (two extra Strangler Vines), Nepotism at the League
(+3 initiative each), That's a 1 Now at Galbraith (the first 10+ hit on him deals 1), The Floor Is Lava at the Coven
(the approach to the cauldron is lava until the end of round 3) and the **Radio Edit** at the Rapping Goats (the
party's highest-level damage skill — never a basic, a signature, a transform, a revive or a skill that heals (D9: a
hero's heal is his own sustain) — is bleeped: it can't be used for the whole fight). Mid-fight he interjects at most 3 times (1 a round, 2 rounds apart). No act-4 mechanic
relies on enemies blocking each other (both sides walk through their own side); heroes still block enemies, and the
swap move is part of several answers. Normative specs: `.tmp/v3/design.md` §3 and the goats' addendum.
6. **The Gardener** (it; *The Overgrown Conservatory*, a 14 × 12 greenhouse; 320 HP, init +1, large). A giant
   mechanical spider-gardener that heals 4 per plant at its turn start (Photosynthesis, at most 16), spits seeds that
   sprout Strangler Vines (20 HP, immobile, they act on its turn and Root), plants Pump-kabooms (volatile gourds) and
   winds up *Mow the Lawn* (26 to each grounded unit in a 3-wide lane, objects destroyed) and *Harvest Festival* (every
   gourd bursts). Puzzle: weed the garden (fire cooks plants), bait the mow over a **Garden Gnome** (it never looks: 20
   damage and Stunned, three jams a fight), blow a **Weed-B-Gone Drum** next to it (Corroded: armor 0, +25% damage
   taken). Phase 2 *Overgrowth Mode* at 160 HP. A Rooted hero can't be swapped out: pull or teleport them.
   v3.7 *Fair Fights*: Pruning Shears 14 → 10 (its biggest at-once hit), Weed and Feed 16 → 18; the wind-ups you step
   out of carry it.
7. **The Lllllllllleeeeeeeeeeeaaaaaaaaaaaaguuuuuuuuuuuuueeeeeeeee of Villainy** ("The League of Villainy" where space is
   tight; *The League's Clubhouse*, 15 × 13). The anti-party, five over-the-top evil elites on their own initiative
   (365 HP in all): **Kelek** (wizard, he, the rapacious leader forever after his rival Ringlerun's Staff of Power;
   Evil Missiles, the Unspeakable Fireball wind-up; half damage while Warduke stands next to him), **Warduke**
   (barbarian, he, a heartless mercenary whose face stays under his dread helm; Skull Splitter, Hero Punt; Unreasonable
   below half HP), **Skylla** (warlock, she, pact with Baba Yaga, the Mother of all Witches; Eldritch Blah pulls, a Hex;
   Expendable Friends: once a fight a killing blow kills the nearest other member instead), **Zarak** (rogue, he, an orc
   assassin everyone calls a dwarf, which he furiously denies; immovable, Tunnel Ambush, Sneak Attack (Audible)) and
   **Zargash** (cleric of Orcus, he; heals, and prays a fallen member back up from its **body** twice a fight). Villain
   Hype builds to **The Theme Song** (psychic damage per singer within 4; the podium counts double). Puzzle: break the
   bodies, kill order (Kelek off Warduke, then Zargash), charm the anti-party, the Trapdoor Lever drops the podium into
   the Shark Tank (never a kill: 20 and Bleed, then they climb out), Evil Powder Kegs, hold the side door.
   v3.7 *Fair Fights*: the at-once hits are small (Evil Missiles 3 at up to 2 foes he can see, Skull Splitter 5, Shin
   Splitter 4, Eldritch Blah 4 with a cooldown, Smite 5, Tunnel Ambush 7); the Unspeakable Fireball (26, radius 2) can
   be wound up every other turn (cooldown 1 from the wind-up; it was every third), and a turn Kelek winds it up he fires
   no missiles; Villain Hype +25 a round. The fireball, the song and the kill order carry the fight. Doors fix (the
   lead, Dec 9): the Theme Song is 9 + 3 per further singer (a full choir 24) and always leaves every
   hero an unmarked tile within its move. Re-check (Dec 9): no wind-up of theirs takes a full-HP hero to 0 at a ×1.2
   row, not even a 32-HP level-5 one (a full choir 31; the Fireball 28 → 26, and no high-ground bonus from the podium).
8. **Grand Magister Galbraith** (he; *Galbraith's Grand Observatory*, 13 × 13 over the starry void; 340 HP, flying,
   init +3). The only creature down here who still uses spell slots, and he shows them (9; spells cost slots; at 2 or
   fewer he rests a whole turn at +50% damage taken). *Galbraith's Counterspell* eats the first hero spell a round aimed
   at him (bait it; swords, arrows and corgis go straight through). Wind-ups *Meteoric Displeasure* (three meteors) and
   *Power Word: Ouch* (26, follows the hero, fizzles out of his sight). Three **Focus Crystals** refill his slots (break
   them). Phase 2 *Encore* at 100 HP: no slots, +50% damage taken, two rays a turn and the *Grand Finale*. Not
   Lich-tenstein: no minions, no phylactery, no reform.
   v3.7 *Fair Fights*: *Chain Lightning (Abridged)* is a 3-slot wind-up (18; it marks a hero he can see and follows it,
   and when it lands it jumps to up to 2 more foes within 2 of that hero: spread out, hide or stun him); the Frostbite
   Ray is a 9 cantrip; meteors and the Grand Finale 26. With nobody in his sight after his walk he teleports to an
   audience (not two turns running), and in the Encore the crystals never heal him past 100 HP (the lone-survivor
   stalls of the h25 audit). Doors re-check (Dec 9): his wind-ups land the number they show, with no
   high-ground bonus from the rim (it made a 26 into 39 at a ×1.2 row: a one-shot).
9. **The Coven** (she; *Tea with the Coven*, the bog garden of a gingerbread cottage, 14 × 13; three hags, 320 HP, one
   turn). **Cousin Mildred** (night hag, holds the Eye and runs the Coven's turn; sleeps and Night Terrors), **Granny
   Gristle** (green hag, the bruiser; Cheek Pinch roots, Eat Your Greens bogs the ground) and **Auntie Brine** (sea hag,
   the puller; Undertow, I Was Beautiful Once confuses). A hag next to the **Family Cauldron** stirs; at Brew 5 the
   Coven winds up *Family Recipe: Hero Pie* (26 to every hero and Slowed). **Hex Threads** join hags who can see each
   other within 8 (14 psychic and Weakened on a thread, at the start of the Coven's turn). Puzzle: hold the four
   Stirring Spots (enemies can't end on a hero; swap a hurt spot-holder out and the spot never frees), tip the cauldron,
   break their line of sight, kill Mildred first to split the turn. Skylla's patron Baba Yaga is family.
   v3.7 *Fair Fights* and the doors fix (the lead, Dec 9): the hits are small and the ranged ones every other turn
   (Night Terror 4, 9 on a sleeper; Undertow 5; Cheek Pinch 5, Eat Your Greens 5); the threads (14, above the hit band)
   and the pie carry the fight. The threads are a telegraph: they snap at the START of the Coven's turn, before any hag
   moves, and only on lines the party saw at the end of its own turn (a line the hags walk into place shows at once and
   snaps next turn). Step off the purple, break the sight between two hags, or put a hag out of action.
10. **The Rapping Goats** (he, all four; *The Barn Burner*, 15 × 14; the fifth door, the user's Nov 12 request). Three
    rapping black goats, crew name **Herd Mentality**: **Billy Bleatz** (the MC, holds the Golden Mic), **Lil' Kid**
    (the hype goat; v3.7: his WHAT?! needs line of sight like every diss) and **DJ Turnip** (eats his records; *Turnip
    the Bass* hits one colour of the dance floor while a Speaker Stack stands; the marked squares wash in the colour the
    hint names); 285 HP between them (campaign row ×0.8 HP, no damage row: 228, §5), each on his own initiative. **The
    Verse**: a diss at the Called-Out hero starts a bar, a different goat finishes it; three bars and the Golden Mic
    drops **Bar None** (22 psychic + Weakened on the tile that hero stood on when it was marked: step off it). Clap
    back at the **Mic Stand** to take the heat, hide the hero from the next goat, shut the finisher up, interrupt the
    mic. At half the crew's combined HP the
    snoring hay wakes: **Ursa Verse, the Paw-et Laureate**, a bear lyricist (110 HP; 88 in a campaign) who takes the
    mic (Bar None 25). When Betty is in the party, the first verse is about him. Every bar is original; the comedy is
    goat puns and battle-rap form, never the fur colour. v3.7 *Fair Fights*: the disses are words (3-5, they build the
    verse), the melee hits 6-7; Turnip the Bass (24) and Bar None carry the verse.
11. **Svammiel, the Floor Boss** (he; *The Last Floor*, the linoleum under the DM's table, 17 × 14 over the void; 360
    HP in three phases, flying until caught, init +4; campaign row ×1.15 HP / ×1.5 damage, ×1.95 damage with `act[4]`:
    414 HP in a campaign, §5). The DM's DM, an original character: a winged demon who owns every floor tile down there
    and cheats blatantly, for no reason, out loud. One **Round Cheat** a round, announced a round ahead (the floor is
    lava, the Tilt, a Skill Ban, New Seating Chart, Moving Costs Extra — the swap move included —, Bring a Friend…),
    **Snap Cheats** while he holds Fudge tokens, phase cheats at phase changes (I Go Twice; You Can't Skip My
    Cutscenes). The party's answers: **Rulings** from the demoted DM at the kids' table (interact: cancel a cheat, 10
    damage), breaking his **Rigged Dice**. Phase 3 *FINE. NO MORE FLOOR.*: outer panels drop for good and he pencils
    damage away until the party breaks his three **Master Dice** (12 HP each): **CAUGHT CHEATING** (grounded over the
    void he made, an honest d20, every fall costs him 30). Defeat: the floor gives way under him.
    v3.7 *Fair Fights*: his at-once hits are small (Pitchfork 6, Wing Buffet 3 and its push); **Natural Twenty
    (Allegedly)** (10) is a Snap Cheat that costs a Fudge token. His everyday roll is **the honest d20, announced a turn
    ahead**: he names a hero within 12 he can see, and when it lands he rolls out loud (half the roll, rounded down; the
    roll in the log and over his head, a line in his voice); out of range by then, or a stun, and it goes nowhere. Most
    of his threat is the floor and his wind-ups: Floor Collapse (on his floor a hero's fall costs 30% of max HP, the
    rule chip *It's a Long Way Down*) and Hellfire Rain (26 on crosses around up to 4 heroes).

## 10. Map themes
| Theme | Act | Look | Features |
|---|---|---|---|
| cellar | 1 | wood planks, stone walls, barrels, kegs | crates, explosive barrels, ale puddles (water) |
| sewer | 1 | wet stone, grates, green water channels | water channels, slime (poison), pipes |
| warren | 1 | dirt, roots, mushrooms | pits, rocks, spore puffs |
| hauntwood | 2 | dark grass, twisted trees, fog | trees, bushes, mud, gravestones |
| academy | 2 | crypt tiles, bookshelves, candles | braziers, bookshelves, pits, magic circles |
| graveyard | 2 | dirt, graves, iron fences | gravestones, mud, coffins |
| hellscape | 3 | obsidian, lava rivers, brimstone | lava, rocks, fire vents |
| hoard | 3 | gold piles, treasure, marble | chests, gold piles (difficult), pillars |
| dm_table | 3 | green felt / graph paper, giant dice, snacks | d20 pillars, soda cans, pencils, cheeto dust |
| a4_conservatory | 4 | *The Overgrown Conservatory* (the Gardener): lawn, gravel mow lanes, terracotta planters, cracked brass-framed glass, topiary, gnomes | the sprinkler pond (water), compost (mud) |
| a4_lair | 4 | *The League's Clubhouse*: black marble, a purple carpet runway, the War Room dais and the podium, five thrones, a trophy wall of stolen hero stuff | the Shark Tank, Evil Powder Kegs |
| a4_observatory | 4 | *Galbraith's Grand Observatory*: white marble with gold star-chart inlays, brass orrery columns | the starry void |
| a4_cottage | 4 | *Tea with the Coven*: mossy ground, bog, pools, the gingerbread cottage on chicken legs, gnarled trees, a judging black cat | bog, pools |
| a4_barn | 4 | *The Barn Burner* (the Rapping Goats): worn planks, the hayloft stage and the DJ dais, a gold / pink checkerboard dance floor, barn-red walls, the crowd (three chickens, a cow, a sheep) | hay bales that burn; no pits |
| a4_underfloor | 4 | *The Last Floor* (Svammiel): black-and-gold linoleum panels under the DM's table, giant table legs, the boulder d20 throne | the void |

Act-4 themes (V3) are hand-made arenas (every act-4 fight has a layout) with procedural fallbacks so the map suites can
build them; every prop is round, radial or `yawAware` (the map turns), and painted words use `g.text`. Colour pairs:
the Gardener brass + leaf green · the League violet + acid green · Galbraith midnight blue + gold · the Coven bog green +
teal + plum · the Rapping Goats hay gold + neon magenta over barn red (colour is never the only signal) · Svammiel
crimson + gold with graph-paper cream.

## 11. Events & narration
44 events in acts 1-3 (27 hero events and 17 generic, with V3's, h19's, h21's, h23's and h25's; 2–3 choices each, at least one with a
risk/reward trade; none grants XP — a level-up goes through the DM's rotation, and a named level-up is rare and costs
something). **Every hero has a hero event** (only when that hero
is in the party; Slate and Mayor Buga have two): Zarathor and a bling merchant (Glimmerjaw); Syllamin's rap battle;
Professor Marbles' lost marbles; Marwyn and a MAGNIFICENT mirror; Ellaria and a lost corgi; Josiah's Plague-Rat Union;
Sparrow's blood bank; Corelos' patron's fine print; Slate and the noisy kids, or a sculptor who wants to "fix" him;
Mayor Buga's re-election campaign, or a toaster cult that worships him; Kiri's ethereal lost and found; the Betty
family reunion; Basanos and the mystery of who ate Dolly; Valdris and a forge god who wants to trim his hair; Hjalmar
and the Prank King of the Underdark; Pebbles at a dog show. Generic (17): The Dice Goblin (gamble), A Wizard Did It,
Session Cancelled (Real Life), Fountain of Questionable Youth, Cursed Ring Clearance Sale, Bracket & Bracket (Rules
Lawyers), Snack Run, Retcon, I Check for Traps, Mimics Anonymous, the Infernal DMV…
Narrator lines for every key in ARCHITECTURE §3.10 (8+ lines each), plus 30+ loading-screen tips (79 today), each one
mechanically true.
**V3**: Benedick's hero event *Le Bistro Escargot* (acts 1-3, like every hero event). **h19**: Rasma is begged to
teach the evening class at a goblin finishing school (*The Finishing School*), Biz goes through a scrap pile left out
for him (*Free to a Good Home*), and Phat Gus finds a picnic laid out by the woods (*A Picnic for One (Squirrel)*);
**h21**: a paper bird brings Priscilla an urgent shopping list from her master (*An URGENT Paper Bird*), and Master
Dorkhai finds a notice board buried in jobs nobody took (*Help Wanted*); **h23**: a polite figure in a hedge offers
Deckard's party a feast and one small favour (*A Very Reasonable Offer*), and a farmer hands Rai'el a field of stubble, a grudge against a hedge and a permit nobody can
read (*A Controlled Burn*); acts 1-3, like every hero event, each with one
free choice and one risk / reward trade. **Act-4 events**
(`js/data/events_act4.js`, `acts: [4]`, never a fight; enough for every event stop of the gauntlet): The DM's Support
Group, Svammiel's Suggestion Box, League Recruitment Drive, The Coven's Bake Sale, Galbraith's Book Signing, The
Gardener's Compost Heap (optionally Herd Mentality's Merch Table). **Narration in act 4**: the DM narrates demoted and
nervous through `@a4` variants of the usual keys (`boss_start`, `victory`, `defeat`, `shop_greet`, `tavern_greet`,
`map_enter`, `gameover_title`, `victory_title`…), plus `act_intro_4`, the twist (`act_clear_twist`, `twist_loot`),
`campaign_won` and `svam_defeat`. **Svammiel's cameo lines** (`js/data/svammiel_lines.js`): an announcer pool per door,
6 roasts and 3 comebacks for every registered hero (the coverage test reads the registry), one twist reaction per hero,
situational roasts, interjections, sulks, cheat quips and the DM's whispered counter to every cheat; no line repeats
within a run. Bubble lines ≤ 70 characters, narration ≤ 160. Act-4 tips (`tips_act4`) join the loading tips only after
the twist has been seen; every one is true in the final build.

## 12. Visual & audio direction
- Isometric, chunky, readable. Procedural canvas art only (no image files): diamond tiles with subtle per-tile
  noise, darker side faces for elevation, animated water/lava/fire. Chibi units (big heads, bold dark outline,
  idle bob, squash on hit, white hit-flash, lunge on attack, fade + tumble on death).
- The camera turns (middle-drag to any angle, Q / R quarter turns, Home resets): art must read from every side.
- v2: the **initiative tracker** (portraits in turn order, current turn highlighted, rolls shown) and **wind-ups**
  (bosses and a few other enemies: red pulsing tiles with hatching + ⏳) must be unmissable; hold-to-show threat shading for
  enemy reach.
  No per-enemy telegraphs.
- UI: dark tavern wood + parchment panels + gold trim; fantasy display font (e.g. Google "Cinzel"/"MedievalSharp"
  with Georgia fallback) and a clean readable body font. Big readable numbers. Every interactive thing has a tooltip.
- Audio: procedural WebAudio blips/whooshes/thuds; corgi yips; raven caws; mute + volume in settings.
- **Svammiel's cameos (V3)** must be brief and skippable. The twist **entrance** (≤ 4.5 s Full, 2 s Short): the table
  shakes, he bursts up through the DM's tile, the banner "YOU THOUGHT THIS WAS OVER?", his bubble "I, SVAMMIEL,
  CONTROL ALL.", a hero reacts, he sinks back. The start-of-fight **swoop** (≤ 3.3 s with a cheat card): he dives in,
  hovers over the enemy side with his announcer banner and a roast bubble, the cheat card slides in under it, then he
  sinks through the floor. Interjections are non-blocking **bubbles** (a bust at the top of the board) or a **quip** (log
  and caption only). Everything is screen-space, so it reads at every map angle; Space / Enter / Esc / a click skip it;
  Settings offers Full / Short / Log only; AutoPlay plays it at 35%. In his own fight every line is a bark on his unit.
  His art: graph-paper bat wings doodled with the party, a cape made from his old DM screen, a crown of gold d4s, a gold
  d20 that always shows 20, a "DM" lanyard; a grounded look with a red "CAUGHT" paper clip after he is caught.
