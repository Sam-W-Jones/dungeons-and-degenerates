/* Dungeons and Degenerates — js/manifest.js
 * Ordered list of every game script. Used by js/loader.js for both index.html and tests/test.html.
 * Missing files are tolerated (reported in DD_MISSING), so planned files can be listed before they exist.
 * Add a new file here ONLY if your area owns it (see docs/ARCHITECTURE.md §1).
 * V3 (act 4, the 17th hero): the new files are listed in load order. heroes/benedick.js and bosses/goats.js ship as empty
 * stubs (their owners replace them); the other new V3 files do not exist until their owners land them (skipped meanwhile).
 * h19 (heroes 18-20, docs/notes/h19-contract.md): heroes/rasma.js, biz.js and gus.js load after benedick.js, in the
 * user's order; wave 0 ships them as empty stubs (their hero owners replace them).
 * h21 (heroes 21-22 and the quest piece, docs/notes/h21-contract.md): js/engine/quests.js (DD.Quests) loads in the engine
 * block after cameo.js and before autoplay.js; heroes/priscilla.js then dorkhai.js load right after gus.js (the user's
 * order). Wave 0 ships all three as empty stubs (QUESTS, HERO-PRISCILLA and HERO-DORKHAI replace them).
 * h23 (heroes 23-24, docs/notes/h23-contract.md): heroes/deckard.js then rael.js load right after dorkhai.js; wave 0 ships
 * both as empty stubs (HERO-DECKARD and HERO-RAEL replace them).
 * h25 (hero 25, docs/notes/h25-contract.md): heroes/daveprime.js (Dave Prime) loads right after rael.js; wave 0 ships it
 * as an empty stub (HERO-DAVEPRIME replaces it).
 */
window.DD_MANIFEST = [
  // core (lead)
  'js/core/namespace.js',
  'js/core/util.js',
  'js/core/rng.js',
  'js/core/events.js',
  'js/core/storage.js',
  'js/core/fx_core.js',

  // engine (rules)
  'js/engine/grid.js',
  'js/engine/targeting.js',
  'js/engine/hooks.js',
  'js/engine/actions.js',
  'js/engine/ai.js',
  'js/engine/combat.js',
  'js/engine/cameo.js',       // V3: DD.Cameo (Svammiel's cameos: triggers, budget, cheats, routing)
  'js/engine/quests.js',      // h21: DD.Quests (sidequests and jobs: records, dispatch, tracker rows, AutoPlay terms)
  'js/engine/autoplay.js',
  // engine (mapgen)
  'js/engine/mapgen.js',
  'js/engine/encounter.js',

  // render
  'js/render/iso.js',
  'js/render/sprites.js',
  'js/render/fx_render.js',
  'js/render/renderer.js',
  'js/render/input.js',
  'js/render/audio.js',
  'js/render/gallery.js',

  // core data (rules / mapgen)
  'js/data/statuses.js',
  'js/data/terrain.js',
  'js/data/balance.js',       // DD.Balance: the one place for global difficulty / Hype / economy knobs (balance phase)
  'js/data/themes.js',
  'js/data/wildmagic.js',
  'js/data/scars.js',
  'js/data/passives.js',

  // shared content
  'js/data/skills_generic.js',
  'js/data/items.js',
  'js/data/consumables.js',

  // heroes
  'js/data/heroes/zarathor.js',
  'js/data/heroes/syllamin.js',
  'js/data/heroes/marbles.js',
  'js/data/heroes/marwyn.js',
  'js/data/heroes/corelos.js',
  'js/data/heroes/josiah.js',
  'js/data/heroes/ellaria.js',
  'js/data/heroes/sparrow.js',
  'js/data/heroes/slate.js',
  'js/data/heroes/buga.js',
  'js/data/heroes/kiri.js',
  'js/data/heroes/betty.js',
  'js/data/heroes/basanos.js',
  'js/data/heroes/valdris.js',
  'js/data/heroes/hjalmar.js',
  'js/data/heroes/pebbles.js',
  'js/data/heroes/benedick.js',   // V3: the 17th hero (available from the start, acts 1-3 too)
  'js/data/heroes/rasma.js',      // h19: the 18th hero (wave 0 ships an empty stub; HERO-RASMA replaces it)
  'js/data/heroes/biz.js',        // h19: the 19th hero, with Hjalmarino and Spooder (stub first; HERO-BIZ)
  'js/data/heroes/gus.js',        // h19: the 20th hero, Phat Gus (stub first; HERO-GUS)
  'js/data/heroes/priscilla.js',  // h21: the 21st hero (wave 0 ships an empty stub; HERO-PRISCILLA replaces it)
  'js/data/heroes/dorkhai.js',    // h21: the 22nd hero, Master Dorkhai (stub first; HERO-DORKHAI)
  'js/data/heroes/deckard.js',     // h23: the 23rd hero, Deckard (stub first; HERO-DECKARD)
  'js/data/heroes/rael.js',        // h23: the 24th hero, Rai'el (stub first; HERO-RAEL)
  'js/data/heroes/daveprime.js',   // h25: the 25th hero, Dave Prime (stub first; HERO-DAVEPRIME)

  // enemies + encounters
  'js/data/enemies/act1.js',
  'js/data/enemies/act2.js',
  'js/data/enemies/act3.js',
  'js/data/bosses/grimble.js',
  'js/data/bosses/ratking.js',
  'js/data/bosses/lich.js',
  'js/data/bosses/beholder.js',
  'js/data/bosses/dm.js',
  // V3: act 4 "Under the Table" (the gauntlet's mini-bosses, the floor boss, then the fifth door)
  'js/data/bosses/gardener.js',
  'js/data/bosses/league.js',
  'js/data/bosses/galbraith.js',
  'js/data/bosses/coven.js',
  'js/data/bosses/svammiel.js',
  'js/data/bosses/goats.js',

  // narrative
  'js/data/events.js',
  'js/data/events_act4.js',   // V3: act-4 events (acts: [4], never a fight)
  'js/data/narrator.js',
  'js/data/svammiel_lines.js',   // V3: every svam_* line pool (cameo announcers, roasts, comebacks, quips, counters)

  // run layer
  'js/run/meta.js',
  'js/run/run.js',
  'js/run/runmap.js',
  'js/run/rewards.js',
  'js/run/passives.js',

  // ui
  'js/ui/ui.js',
  'js/ui/screens/title.js',
  'js/ui/screens/party_select.js',
  'js/ui/screens/map.js',
  'js/ui/screens/rewards.js',
  'js/ui/screens/levelup.js',
  'js/ui/screens/event.js',
  'js/ui/screens/shop.js',
  'js/ui/screens/tavern.js',
  'js/ui/screens/party.js',
  'js/ui/screens/gameover.js',
  'js/ui/screens/settings.js',
  'js/ui/screens/hall.js',
  'js/ui/combat_hud.js',

  // boot (must be last)
  'js/main.js',
];
