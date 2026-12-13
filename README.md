# Dungeons and Degenerates

An isometric, turn-based tactical roguelike about a fake D&D party of degenerates, built from real campaign
characters. Roll for initiative, pick four of your worst friends, and drag them through three acts of goblin tax
collectors, overdue liches, a beholder optometrist and, finally, the Dungeon Master himself.

> **Version 2:** initiative turns, threat shading instead of enemy telegraphs, slow shared leveling, attacks of
> opportunity and simple skills that get strong in combination. Hard but fair: the dice are not on your side.
>
> **Version 3:** a 17th hero pulls up a chair: Benedick the Inevitable, the snail knight. He apologises for being
> late. He is not sorry about the slime.
>
> **Version 3.3:** three more chairs at the table. Rasma the Monotaur, a monocled minotaur spellsword who enchants his
> sword and apologises for every swing; Biz the Subcontractor, a lizard-man artificer who lets Hjalmarino and Spooder,
> his mechanical monkey and spider, do the fighting; and Phat Gus, a very round squirrel whose weird eldritch forest
> powers run on acorns. Twenty heroes, all available from the start.
>
> **Version 3.4:** two more chairs, and both come with paperwork. Priscilla, a goblin apprentice wizard whose absent
> master sends her a new errand every fight (finish it and she gets a gold star); and Master Dorkhai, a grizzled old
> guildmaster who hands the party jobs, pays in Guild Seals and can still swing a sword when the paperwork runs out.
> Twenty-two heroes, all available from the start.
>
> **Version 3.5:** two more chairs, one of them slightly on fire. Deckard the Trustworthy, a fey-pact warlock whose Dread
> form makes foes flinch (he is almost certainly on your side); and Rai'el the Controlled, a wildfire druid who steers
> a flaming orb around the dungeon and is Pebbles's master. Twenty-four heroes, all available from the start.
>
> **Version 3.5.1:** in his Dread form Deckard now makes the foes he hurts flee in terror (bosses merely hit him
> softer), and he has a little more HP; Rai'el's flaming orb hits harder but burns out after three of his turns.
> Nobody else changed.
>
> **Version 3.6:** one more chair, and it rattles. Dave Prime, a happy skeleton with a sword and a smiley shield who
> calls Davimoto and Stepdave for one hit each; they turn up, strike once and are gone again. He is not one of the bad
> skeletons, and he would like everyone to know. The party select and the Hall now scroll. Twenty-five heroes, all
> available from the start.

## Play

- **In the browser:** https://sam-w-jones.github.io/dungeons-and-degenerates/
- **Locally:** download or clone the repo and open `index.html` in Chrome or Edge. No install, no build, no server.

## How it plays

- **Party:** pick 4 of 25 heroes, all available from the start: Zarathor, Syllamin, Professor Marbles, Marwyn the
  Magnificent, Ellaria, Josiah (and Onyx, his raven), Sparrow, Corelos, Slate, Mayor Buga, Kiri, Betty, Basanos,
  Valdris, Hjalmar, Pebbles, Rasma the Monotaur, Biz (with Hjalmarino and Spooder, his mechanical monkey and spider),
  Phat Gus, Priscilla (a goblin apprentice wizard who runs her master's errands), Master Dorkhai (an old guildmaster
  who pays his allies in Guild Seals for doing their jobs), Deckard (a fey-pact warlock whose Dread form makes foes
  flinch), Rai'el (a wildfire druid who steers a flaming orb, Pebbles's master), Dave Prime and Benedick the
  Inevitable. Dave Prime is a happy skeleton with a sword and a smiley shield who calls Davimoto and Stepdave for one
  hit each. Benedick is a courteous snail knight from the margins of old manuscripts
  who leaves a slime trail that stops monsters in their tracks and, given a turn in his shell, bursts out as a
  Dragonsnail. He is the slowest hero in the dungeon. He always gets there. Rasma enchants his sword with frost,
  lightning or charm and begs your pardon for every strike; Biz hides behind his robots, overclocks them and reboots
  them from the scrap; Phat Gus eats acorns, and the woods do the rest.
- **Combat:** deploy your party, then **roll for initiative**. Every hero and monster acts in turn order. On a
  hero's turn you get 3 AP for moving, skills, consumables and interactions; unused AP is lost. Enemies act
  without warning (hold Alt to shade every tile they could reach); only bosses and a few elites wind up their
  biggest attacks a turn early. Push enemies into pits and lava, combine effects (Wet + lightning, oil + fire),
  and fill the Hype meter to unleash a signature move. Aim any single-target damage skill at an explosive barrel
  to set it off, or at anything else with HP (crates, totems, that Strike Fund) to break it; aim a heal at a
  downed friend to get them back up, and remember that flyers float over everything on the floor (but not
  clouds), though they still swoop down for gold. Friends never block each other: walk straight through an ally
  (you just can't stop on one), or click an adjacent ally to swap places as your move (Slate is immovable: he
  can start a swap, but nobody can swap him). Monsters walk through other monsters the same way, but nobody
  walks through a foe.
- **Runs:** three acts of branching maps with fights, elites, events, shops, taverns, treasure and bosses. After
  every won fight one hero levels up, rotating fairly so nobody pulls ahead. A level-up brings a new skill or an
  upgrade (4 skill sockets, upgrades I–III) and a roll on the **Table of Questionable Blessings**, a very random
  table of passives (4 slots). Downed heroes get scars; the third down writes them out of the campaign.

## Controls

| Input | Action |
| --- | --- |
| Click a hero / tile / target | Select / move / use the armed skill (the tile behind a farther ally's sprite counts as the tile) |
| Click an adjacent ally (while moving) | Swap places: costs your move, the ally pays nothing |
| Shift + click an ally | Swap with a summon of this turn (a plain click selects it) |
| `1` · `2`–`5` · `6` | Basic attack · socketed skills · signature |
| `7`–`0` | Consumables |
| `E` | Interact (levers, chests, Help Up a downed ally) |
| `Tab` | Next unit acting this turn (e.g. your summons) |
| `Space` | Roll initiative / end turn / skip animations |
| `Z` | Undo the last move |
| Hold `Alt` (or `T` to toggle) | Threat shading (dotted orange tiles: where enemies could hit you) |
| Right-click / `Esc` | Cancel · menu |
| `Enter` | Use the armed skill on the hovered tile |
| `W` `A` `S` `D` (or arrows) / mouse wheel (or `+` `-`) | Pan / zoom the camera |
| Right or left drag | Pan the camera |
| Middle drag (hold the mouse wheel) | Rotate the map to any angle (it stays there) |
| `Q` / `R` | Turn the map 90° counter-clockwise / clockwise |
| Shift + wheel / sideways swipe · two-finger twist | Rotate the map (mouse without a middle button · touch) |
| `Home` / the compass button | Reset the view |
| `F` | Recenter the board (it fits beside the HUD panels at any angle) |

## Development

- **Working on it from another computer?** Start with `docs/HANDOVER.md` (setup, where the work stands, the roadmap)
  and `docs/DEVLOG.md` (dated log).
- Vanilla JavaScript and canvas, no dependencies and no build step. `js/loader.js` loads the classic scripts listed
  in `js/manifest.js`, so the game runs straight from `file://`.
- `docs/DESIGN.md` is the game design, `docs/ARCHITECTURE.md` the technical contract (APIs, data schemas, rules),
  and `docs/notes/` holds per-area notes.
- Tests: `bash tools/test.sh` runs the whole suite in headless Chrome (`bash tools/test.sh "suite=<name>"` to
  filter). Screenshots: `bash tools/shot.sh "debug=1&screen=…" out.png`.
- Debug URL parameters, e.g. `index.html?debug=1&screen=combat&party=kiri,betty,basanos,slate&encounter=boss_grimble`
  (see ARCHITECTURE §10.1). Debug pages are silent and expose `DDdbg` helpers in the console.
