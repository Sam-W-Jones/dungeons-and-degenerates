/* Dungeons and Degenerates — tests/content/svammiel_lines.js
 * Suites "svammiel_lines: …" for js/data/svammiel_lines.js (V3, plan .tmp/v3/design.md §5.2, §8.4 NARRATIVE): Svammiel's
 * cameo pools. The twist line is exactly the user's; every hero of the registry (and of the V3 roster) has roasts,
 * comebacks and a twist reaction, so a new hero fails loudly until it gets its own; every door lane, situation,
 * interjection, sulk, bribe, reason and cheat has its pool; bubbles ≤ 70 characters, the DM's counters ≤ 160; tokens only
 * where the cameo trigger fills them; the party filter's lint (a line about a hero names exactly that hero in exact case,
 * every other line names none, "Mayor" and "Professor" included); pronouns for the heroes and every act-4 villain; the
 * goats' tone guard; the svammiel cameo def finds a pool for each of its triggers, cheats and doors; a run of start
 * cameos never repeats a line (the real DD.Cameo, every door, the finale, every hero rotated); act-4 display names are
 * unique against the hero side, the classic enemies and Benedick's reserved names.
 * Works in isolation (core + fixtures + this pack): missing heroes are stood in by fixture clones under their real names.
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  // the V3 roster (plan §0.2): every hero needs pools from day one; DD.defs.heroes adds any later hero
  const ROSTER = {
    zarathor: 'Zarathor', syllamin: 'Syllamin', marbles: 'Professor Marbles', marwyn: 'Marwyn', ellaria: 'Ellaria', josiah: 'Josiah',
    sparrow: 'Sparrow', corelos: 'Corelos', slate: 'Slate', buga: 'Mayor Buga', kiri: 'Kiri', betty: 'Betty', basanos: 'Basanos',
    valdris: 'Valdris', hjalmar: 'Hjalmar', pebbles: 'Pebbles', benedick: 'Benedick',
    // h19 (plan D5): their pools land before their hero files
    rasma: 'Rasma', biz: 'Biz', gus: 'Phat Gus',
    // h21 (plan D5): the same, for heroes 21-22
    priscilla: 'Priscilla', dorkhai: 'Master Dorkhai',
    // h23: the same, for heroes 23-24 (the apostrophe is one word for the party filter)
    deckard: 'Deckard', rael: 'Rai\'el',
    // h25: the same, for hero 25 ("Davimoto" / "Stepdave" are not his words: \bDave\b)
    daveprime: 'Dave Prime',
  };
  const SHE_HEROES = ['ellaria', 'sparrow', 'kiri', 'priscilla'];   // h21: Priscilla is she/her (plan D6)
  // the plan's five doors (§2.2); the registry's lanes are added when their encounters are loaded
  const PLAN_LANES = ['gardener', 'league', 'galbraith', 'coven', 'goats'];
  // svammiel.js situation(): the 19 situations it can name (plan §4.1, V §6.2), and the token each one fills
  const SITS = { fallen: ['name'], recruit: ['hero'], first: [], last_mini: [], debt: ['hero'], downed_last: ['hero'], mvp: ['hero'], flawless: [],
    from_tavern: [], from_shop: [], from_event: [], hurt: [], fresh: [], rich: [], broke: [], scarred: ['hero'], swapped: [], brutal: [], casual: [] };
  // the cheats of the plan (§3.0.2 and §3.5), by svammiel.js id: each has quips and the DM's counter from day one
  const PLAN_CHEATS = ['svam_green_thumb', 'svam_nepotism', 'svam_cameo_one', 'svam_cameo_lava', 'svam_cameo_radio', 'svam_lava', 'svam_bonus',
    'svam_no_healing', 'svam_ban', 'svam_tilt', 'svam_rule_zero', 'svam_panel_swap', 'svam_moving_costs', 'svam_swap', 'svam_wander',
    'svam_no_signatures', 'svam_hype_tax', 'svam_reroll', 'svam_nat1', 'svam_nat20', 'svam_go_twice', 'svam_scheduling', 'svam_no_more_floor',
    'svam_retcon', 'svam_real_dice'];
  // the tokens each trigger fills (js/engine/cameo.js TOKENS, narrowed to what every call passes)
  const TRIGGER_TOKENS = { start: ['enemy', 'n'], comeback: [], heroDowned: ['hero', 'enemy', 'n'], kill: ['enemy', 'n'], signature: ['hero', 'enemy', 'n'],
    windupCancel: ['enemy', 'n'], round: ['n', 'enemy'], victory: ['enemy', 'n'], none: [] };
  // the environmental kill always has a hero killer (its trigger's `when`), so it may name {hero}
  const KEY_TOKENS = { svam_env_kill: ['hero', 'enemy', 'n'] };
  // Benedick's lines, the Benedick addendum §19.2 (verbatim)
  const BENEDICK = {
    roast: ['Benedick! I started this fight last Tuesday. Glad you could make it.', 'A dragon, Benedick? You\'re a snail with a business card.',
      'I salted the floor for you, Benedick. ...Kidding. Or AM I?', 'Two-turn wings, Benedick? Mine are permanent. Read the fine print.',
      'You carry your house everywhere, Benedick. I OWN the floor it\'s on.', 'Benedick, I\'ve seen glaciers with more initiative.'],
    back: ['I\'m not slow. I\'m inevitable. There\'s a difference.', 'You own the floor. I\'ve slimed it. We\'ll call it even.',
      'Keep talking. I\'ll get to you. I always get there.'],
    react: ['Another boss? Splendid. I\'d only just arrived for this one.'],
  };
  // the goats addendum §15 (verbatim): the announcer, the Radio Edit, the bear's entrance, the sulk, the R4 callback
  const GOATS = {
    svam_cameo_goats: ['Give it up for my house band! Three goats, one mic, zero chill.', 'Live from under the table: HERD! MENTALITY!',
      'They wrote a verse about each of you. Lots of rhymes for \'dead\'.', 'I\'m the host, the judge AND the crowd. Guess who wins tonight?',
      'Tonight\'s topic: you. Every bar is about you. Enjoy.', 'The judges are ready. The judge is me. I scored it this morning.',
      'Welcome to the barn. The goats run it. I take the door money.', 'Whatever you do, don\'t wake what\'s in the hay. Trust me.'],
    svam_quip_svam_cameo_radio: ['Radio edit! That skill had language in it.', 'Bleep! Your best move is off the air. Family show.'],
    svam_counter_svam_cameo_radio: ['DM (whispering): "One move is off the air for this fight. Play the rest of the set."'],
    svam_phase_goats: ['A BEAR? Who booked a bear? ...Me. I\'m a big fan.', 'FEATURE! I booked him with your money!'],
    svam_sulk_goats: ['My house band! Who\'s going to play my birthday now?', 'Herd Mentality is on hiatus. Creative differences. With you.'],
  };
  const R4_CALLBACK = 'Another bleep! You loved the radio edit, so I made a remix.';
  const BRIBE = ['Gold? For ME? ...This changes nothing. It changes one thing.', 'Bribery! My love language. Fine. No rule this time.',
    'I\'ll allow it. I\'m also pocketing it.'];
  // Benedick's reserved display names (plan §4.12): no act-4 def reuses one
  const RESERVED = ['Fourteen Thousand Teeth', 'Slow Burn', 'Coming Out of My Shell', 'Slime Line', 'I\'ll Wait', 'Lettuce Pray', 'Shellacking',
    'Spit Shine', 'Snail Mail', 'Morning Breath', 'Wing It', 'Riddle Me This', 'The Inevitable', 'A Sticky Situation', 'Snail Slime', 'In His Shell',
    'Dragonsnail',
    // h19: Rasma's, Biz's and Phat Gus's reserved names (addendum-rasma §19.5, addendum-biz §19.5, addendum-gus §20.5)
    'Pardon Me', 'The Cold Shoulder', 'Positively Shocking', 'Most Disarming', 'With All Due Respect', 'Sweeping Bow', 'Sending My Regards',
    'Do Keep the Change', 'Touché', 'Tea, Anyone?', 'A Disapproving Look', 'A Thousand Pardons', 'Enchanté', 'Frosty Blade', 'Shocking Blade',
    'Disarming Blade', 'En Garde', 'Rapier Wit', 'Bespoke Waistcoat', 'The Spare Monocle',
    'Rivet Gun', 'Duct Tape', 'Overclock', 'Turn It Off and On Again', 'Big Red Button', 'Nothing to See Here', 'Firmware Update', 'World Wide Web',
    'Zip Line', 'Synergy', 'Spoodmarino!', 'Monkey Wrench', 'Cymbal Crash', 'Pew Pew', 'Thwip!', 'Batteries Included', 'Overclocked', 'Updated',
    'Rebuilding', 'Scrap Heap', 'Hjalmarino', 'Spooder', 'Mechanical Monkey', 'Mechanical Spider', 'Universal Remote', 'Extended Warranty', 'Spare Tail',
    'Phat Gus', 'Incisor Decision', 'Don\'t Listen to the Trees', 'Root Canal', 'The Hollow Hungers', 'All You Can Eat', 'Down the Squirrel Hole',
    'Too Many Eyes', 'The Tree That Isn\'t There', 'Hangry', 'Fine, Have One', 'The Acorn That Should Not Be', 'The Woods Provide', 'Cheekful of Acorns',
    'The Nom-Nom-Nomicon', 'Cheeks of Holding', 'Winter Coat (Built In)',
    // h21: Priscilla's and Master Dorkhai's reserved names (addendum-priscilla §20.5, addendum-dorkhai §20.5)
    'Priscilla', 'Magic Missile (Singular)', 'Mage Hand-Me-Down', 'Ray of Frost (Mild Chill)', 'Magic Missile (Plural)', 'Polymorph (Newt-ish)',
    'Grease (Kitchen Grade)', 'Snowball Swarm (Practice Size)', 'Misty Step (Damp)', 'Show and Tell', 'Label Maker', 'Into the Jar!', 'Sidequest!',
    'Gold Star', 'Labelled', 'Specimen', 'Wand of Extra Credit', 'Graded on a Curve', 'Robe With a Biscuit Pocket', 'Corpses of Enemies',
    'Tails (The Long Kind)', 'A Pair of Femurs', 'Ooze, Scooped', 'Something Leafy', 'One (1) Spare Eyeball', 'Brimstone, Fresh', 'Spare Parts',
    'Goblin Lunchboxes', 'Flash-Frozen', 'Splinters of Something', 'Floor Samples', 'A Souvenir From the Big One', 'One Acorn (Squirrel-Sourced)',
    'Master Dorkhai', 'Old School', 'Dead or Alive', 'A Day\'s Work', 'Escort Mission', 'Pest Control', 'Sweeten the Deal', 'Morning Briefing',
    'Old Habits', 'You\'re Fired!', 'Seen It All Before', 'PAYDAY!', 'The Guild Pays', 'Admin Fee', 'Guild Seal', 'Wanted', 'On the Job',
    'Under Escort', 'The Grandfather Clause', 'Moth-Eaten Guild Coat', 'The Good Pen', 'Employee of the Month',
    // h23: Deckard's and Rai'el's reserved names (addendum-deckard §16, addendum-rael §11)
    'Deckard', 'Courtesy Bolt', 'Drop the Smile', 'Sweet Nothings', 'Fair Trade', 'Wicked Glamour', 'Fairy Lights', 'Darling', 'No Strings Attached',
    'Make an Example', 'Gracious Exit', 'Lovely Hair', 'Honestly', 'Entirely Without Malice', 'Dread Form', 'Frightened', 'Dread Dividend',
    'The Gentleman\'s Cane', 'Silk Waistcoat of Unlimited Confidence', 'The Very Nice Ring',
    'Rai\'el', 'Strike a Match', 'Flaming Orb', 'Flaming Stick', 'Wildfire', 'Flashover', 'Fan the Flames', 'Backdraft', 'Cinder Step', 'Hot Potato',
    'Heat Haze', 'Nature\'s Reset Button', 'Scorch', 'Controlled Burn', 'Marshmallow Break', 'Kindled', 'The Eternal Pilot Light',
    'Flame-Retardant Robe (Allegedly)', 'Marshmallow on a Stick',
    // h25: Dave Prime's reserved names (addendum-daveprime §11), the two Daves included
    'Dave Prime', 'Davimoto', 'Stepdave', 'Up Top!', 'Davimoto, Draw!', 'Stepdave, No!', 'Huddle Up!', 'Shield Boop', 'Heads Up!',
    'Big Friendly Swing', 'You Got This!', 'Dave Group Chat', 'Pull Yourself Together', 'Davalanche!', 'Proud of My Daves', 'Bring It In',
    'Beaming', 'Huddled', 'The Original Sword (Probably)', 'Hi-Vis Tabard', 'Big Carton of Milk'];
  // the act-4 families (ids): Svammiel, the Gardener, the League, Galbraith, the Coven, the Rapping Goats
  const A4_ID = /^(svam|gard|lg|gal|cov|rap)_/;
  // the act-4 cast and their pronouns (plan §0.2): a sentence naming exactly one of them never uses the other gender
  const HE = ['he', 'him', 'his', 'himself'], SHE = ['she', 'her', 'hers', 'herself'];
  const VILLAINS = [
    { who: 'Svammiel', re: /\bSvammiel\b/, bad: SHE }, { who: 'the Gardener', re: /\bGardener\b/, bad: HE.concat(SHE) },
    { who: 'Galbraith', re: /\bGalbraith\b/, bad: SHE }, { who: 'Skylla', re: /\bSkylla\b/, bad: HE },
    { who: 'Kelek', re: /\bKelek\b/, bad: SHE }, { who: 'Zarak', re: /\bZarak\b/, bad: SHE }, { who: 'Warduke', re: /\bWarduke\b/, bad: SHE },
    { who: 'Zargash', re: /\bZargash\b/, bad: SHE }, { who: 'Granny Gristle', re: /\bGranny\b/, bad: HE },
    { who: 'Auntie Brine', re: /\bAuntie Brine\b|\bBrine\b/, bad: HE }, { who: 'Cousin Mildred', re: /\bMildred\b/, bad: HE },
    { who: 'Billy Bleatz', re: /\bBilly\b/, bad: SHE }, { who: 'Lil\' Kid', re: /\bLil' Kid\b/, bad: SHE },
    { who: 'DJ Turnip', re: /\bTurnip\b/, bad: SHE }, { who: 'Ursa Verse', re: /\bUrsa\b/, bad: SHE }, { who: 'the DM', re: /\bthe DM\b|\bThe DM\b/, bad: SHE },
  ];
  // the goats' tone guard (addendum §3): no dialect markers, never the fur colour
  const DIALECT = /\b(?:yo|ain't|homie|dawg|bruh|finna|gonna)\b/i;
  const V1_TALK = /\bXP\b|experience points?|telegraph|(?:enemy|their|its) intents?\b|intent tiles|(?<!no )\bGuard\b|red tiles|what (?:it|they) will do/i;
  const BAD_PUNCT = /[!?…]\.|\.\.\.\./;

  function SL() { return DD.SvammielLines; }
  function pool(k) { return DD.defs.narration[k] || []; }
  function realIds() { return Object.keys(DD.defs.heroes).filter(function (id) { return !/^test_/.test(id); }); }
  /** The V3 roster plus every registered (non-test) hero. */
  function allHeroIds() { return Object.keys(ROSTER).concat(realIds().filter(function (id) { return !ROSTER[id]; })); }
  function nameOf(id) { const d = /^test_/.test(id) ? null : DD.getHero(id); return d && d.name ? d.name : ROSTER[id] || id; }
  /** The party filter's words for a name (actions.js heroNameTests): capitalised, 3+ letters, not "The". */
  function wordsOf(name) { return String(name).split(/[^A-Za-z']+/).map(function (w) { return w.replace(/^'+|'+$/g, ''); }).filter(function (w) { return w.length >= 3 && /^[A-Z]/.test(w) && w !== 'The'; }); }
  let NAME_RES = null;
  function nameRes() {
    const ids = allHeroIds();
    if (NAME_RES && NAME_RES.n === ids.length) return NAME_RES.list;
    // h23: a name with no word (words.length 0) is skipped: an empty alternation \b()\b matches every line
    NAME_RES = { n: ids.length, list: ids.map(function (id) { return { id: id, words: wordsOf(nameOf(id)) }; }).filter(function (h) { return h.words.length; })
      .map(function (h) { return { id: h.id, re: new RegExp('\\b(' + h.words.join('|') + ')\\b') }; }) };
    return NAME_RES.list;
  }
  /** Hero ids a line names (case-sensitive, whole words: what DD.Act.partyLines sees). */
  function heroesIn(line) { return nameRes().filter(function (h) { return h.re.test(String(line)); }).map(function (h) { return h.id; }); }
  function sentences(text) { return String(text).replace(/\.\.\./g, '…').split(/(?<=[.!?…]["”)']?)\s+/); }
  function lowerStarts(line) {
    const s = String(line).replace(/\.\.\./g, '…').replace(/[!?](["”])(?=\s+[a-z])/g, '$1');
    return (s.match(/(?:^|[.!?]["”)']?\s+)[a-z]\w*/g) || []).map(function (m) { return m.trim(); });
  }
  function tokensOf(line) { const out = []; String(line).replace(/\{(\w+)\}/g, function (m, k) { if (out.indexOf(k) < 0) out.push(k); return m; }); return out; }
  function fill(line, vars) { return String(line).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? String(vars[k]) : m; }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ''); }
  /** Words after `re`'s match in each sentence that are in `bad` (a wrong pronoun for whoever the sentence names). */
  function wrongAfter(text, re, bad) {
    const out = [];
    sentences(text).forEach(function (sen) {
      const m = re.exec(sen);
      if (!m) return;
      const words = sen.slice(m.index + m[0].length).toLowerCase().match(/[a-z]+/g) || [];
      if (words.some(function (w) { return bad.indexOf(w) >= 0; })) out.push(sen);
    });
    return out;
  }
  /** Every key this file owns, with its kind ('bubble' | 'log') and the tokens its lines may use. */
  function catalogue() {
    const C = SL();
    const out = [];
    const tokensFor = function (k) {
      if (KEY_TOKENS[k]) return KEY_TOKENS[k];
      const m = /^svam_sit_(.+)$/.exec(k);
      if (m) return (SITS[m[1]] || []);
      if (/^svam_hero_/.test(k)) return ['hero'];
      return TRIGGER_TOKENS[C.TRIGGER[k]] || [];
    };
    C.all().forEach(function (k) { out.push({ key: k, kind: C.KEYS.counter.indexOf(k) >= 0 ? 'log' : 'bubble', tokens: tokensFor(k) }); });
    return out;
  }
  /** Real hero ids missing from the registry get a fixture clone under that id and name. Returns a restore fn. */
  function standIns() {
    const tpl = DD.getHero('test_knight') ? 'test_knight' : Object.keys(DD.defs.heroes).filter(function (id) { return /^test_/.test(id); })[0];
    const made = [];
    Object.keys(ROSTER).forEach(function (id) {
      if (DD.defs.heroes[id] || !tpl) return;
      DD.defs.heroes[id] = Object.assign({}, DD.defs.heroes[tpl], { id: id, name: ROSTER[id], unlock: null });
      made.push(id);
    });
    return function () { made.forEach(function (id) { delete DD.defs.heroes[id]; }); };
  }
  /** The door lanes: the registry's real gauntlet lanes (by gauntlet.order), else the plan's five. */
  function doorLanes() {
    const encs = Object.keys(DD.defs.encounters).map(function (id) { return DD.defs.encounters[id]; })
      .filter(function (e) { return e && e.act === 4 && e.gauntlet && e.gauntlet.lane && !/^test_/.test(e.id); })
      .sort(function (a, b) { return (a.gauntlet.order || 0) - (b.gauntlet.order || 0) || (a.id < b.id ? -1 : 1); });
    const lanes = encs.map(function (e) { return e.gauntlet.lane; });
    return lanes.length ? lanes : PLAN_LANES.slice();
  }

  // ---- the twist ----------------------------------------------------------------------------------------------------
  T.suite('svammiel_lines: the twist is exactly the user\'s line, and every hero can react to it', function (t) {
    if (!t.ok(SL(), 'DD.SvammielLines (js/data/svammiel_lines.js)')) return;
    t.eq(JSON.stringify(pool('svam_twist')), JSON.stringify(['You thought this was over? I, SVAMMIEL, CONTROL ALL.']),
      'svam_twist: exactly one line, the user\'s words (plan §5.1)');
    t.ok(pool('svam_twist_panel').length >= 3, 'svam_twist_panel: his Twist-panel lines (V §4.3 step 7)');
    allHeroIds().forEach(function (id) {
      const r = pool('svam_twist_react_' + id);
      t.ok(r.length >= 1, id + ': a twist reaction (' + r.length + ')');
      r.forEach(function (l) { t.eq(heroesIn(l).filter(function (h) { return h !== id; }).join(','), '', id + ': the reaction names no other hero ("' + l + '")'); });
    });
    const def = DD.getCameo ? DD.getCameo('svammiel') : null;
    if (def) {
      const tw = (def.triggers || []).filter(function (tr) { return tr && tr.key === 'svam_twist'; })[0];
      t.ok(!!tw && tw.on === 'victory' && tw.style === 'entrance', 'the svammiel cameo plays svam_twist at the act-3 victory (entrance)');
    } else t.log('svammiel.js not loaded: the twist trigger check skipped');
  });

  // ---- heroes -------------------------------------------------------------------------------------------------------
  T.suite('svammiel_lines: every hero (the V3 roster and the registry) has 6+ roasts, 3+ comebacks and a reaction; named in exact case', function (t) {
    const ids = allHeroIds();
    t.ok(ids.length >= Object.keys(ROSTER).length, ids.length + ' heroes: the V3 roster and every registered hero');
    realIds().forEach(function (id) { t.ok(pool('svam_hero_' + id).length > 0, id + ' (registered): Svammiel has lines for this hero (a new hero needs its own)'); });
    ids.forEach(function (id) {
      const name = nameOf(id);
      const roast = pool('svam_hero_' + id), back = pool('svam_back_' + id);
      t.ok(roast.length >= 6, id + ': ' + roast.length + ' roasts (>= 6)');
      t.ok(back.length >= 3, id + ': ' + back.length + ' comebacks (>= 3)');
      roast.forEach(function (l) {
        const named = heroesIn(l);
        t.ok(named.length === 1 && named[0] === id, id + ': the roast names ' + name + ' (exact case) and nobody else: "' + l + '" (' + named.join(',') + ')');
        t.ok(!/\{\w+\}/.test(l), id + ': a roast spells the name out (no token): "' + l + '"');
      });
      back.forEach(function (l) { t.eq(heroesIn(l).filter(function (h) { return h !== id; }).join(','), '', id + ': the comeback names no other hero ("' + l + '")'); });
      // the hero's own pronouns, in roasts about them
      const bad = SHE_HEROES.indexOf(id) >= 0 ? HE : SHE;
      const re = new RegExp('\\b(' + wordsOf(name).join('|') + ')\\b');
      roast.forEach(function (l) { t.eq(wrongAfter(l, re, bad).join(' | '), '', id + ': ' + (bad === HE ? 'she/her' : 'he/him') + ' in "' + l + '"'); });
    });
    // Benedick, from day one (his hero file may land later)
    t.eq(JSON.stringify(pool('svam_hero_benedick')), JSON.stringify(BENEDICK.roast), 'svam_hero_benedick: the addendum §19.2 roasts');
    t.eq(JSON.stringify(pool('svam_back_benedick')), JSON.stringify(BENEDICK.back), 'svam_back_benedick: his comebacks');
    t.eq(JSON.stringify(pool('svam_twist_react_benedick')), JSON.stringify(BENEDICK.react), 'svam_twist_react_benedick: his reaction');
    // the Marvin gag lives in Marwyn's roasts only, and Marwyn gets the last word
    const marvin = Object.keys(DD.defs.narration).filter(function (k) { return /^svam_/.test(k) && k !== 'svam_hero_marwyn' && k !== 'svam_back_marwyn' && pool(k).some(function (l) { return /\bMarvin\b/.test(l); }); });
    t.eq(marvin.join(','), '', '"Marvin" only in Marwyn\'s own pools');
  });

  // ---- doors, situations, interjections, cheats ----------------------------------------------------------------------
  T.suite('svammiel_lines: the doors, situations, interjections, sulks, bribes, reasons, quips and counters (counts and exact lines)', function (t) {
    const lanes = PLAN_LANES.concat(doorLanes().filter(function (l) { return PLAN_LANES.indexOf(l) < 0; }));
    lanes.forEach(function (lane) {
      t.ok(pool('svam_cameo_' + lane).length >= 6, lane + ': ' + pool('svam_cameo_' + lane).length + ' announcer lines (>= 6)');
      t.ok(pool('svam_sulk_' + lane).length >= 2, lane + ': ' + pool('svam_sulk_' + lane).length + ' sulks (>= 2)');
    });
    PLAN_LANES.forEach(function (lane) { t.eq(pool('svam_cameo_' + lane).length, 8, lane + ': 8 announcer lines (plan §5.2)'); });
    // every registered door names a pool that exists (its cameo.start), and its cheat
    Object.keys(DD.defs.encounters).map(function (id) { return DD.defs.encounters[id]; })
      .filter(function (e) { return e && e.act === 4 && (e.gauntlet || e.finale) && !/^test_/.test(e.id); }).forEach(function (e) {
        const c = e.cameo;
        if (!c || typeof c.start !== 'string') return;
        t.ok(pool(c.start).length >= (e.finale ? 1 : 6), e.id + ': its announcer pool ' + c.start + ' has ' + pool(c.start).length + ' lines');
        if (c.cheat) t.ok(PLAN_CHEATS.indexOf(c.cheat) >= 0 || pool('svam_quip_' + c.cheat).length >= 2, e.id + ': its cheat ' + c.cheat + ' has quips');
      });
    // the goats' pools (addendum §15) and the R4 callback, verbatim
    Object.keys(GOATS).forEach(function (k) { t.eq(JSON.stringify(pool(k)), JSON.stringify(GOATS[k]), k + ': the goats addendum §15, verbatim'); });
    t.ok(pool('svam_quip_svam_ban').indexOf(R4_CALLBACK) >= 0, 'the R4 Skill Ban quips call back to the Radio Edit');
    // situations: every one svammiel.js can name, 1-3 lines
    Object.keys(SITS).forEach(function (k) {
      const n = pool('svam_sit_' + k).length;
      t.ok(n >= 1 && n <= 3, 'svam_sit_' + k + ': ' + n + ' lines (1-3)');
    });
    t.eq(pool('svam_generic').length, 8, 'svam_generic: 8 lines');
    // [review V3] an interjection that can fire in every fight of the act (svam_long plays in most: act-4 fights run long)
    // needs a line per fight, or the run's memory resets the pool and repeats it (a 2-line svam_long repeated in 11 of 12
    // simulated runs); the squad interjection needs one per squad door. Counts come from the registry (doors + the finale).
    const doors = Object.keys(DD.defs.encounters).map(function (id) { return DD.defs.encounters[id]; })
      .filter(function (e) { return e && e.act === 4 && e.gauntlet && !/^test_/.test(e.id); });
    const fights = Math.max(PLAN_LANES.length, doors.length) + 1;
    const squads = Math.max(3, doors.filter(function (e) { return e.objective && Array.isArray(e.objective.bossIds) && e.objective.bossIds.length > 1; }).length);
    ['svam_phase', 'svam_down', 'svam_env_kill', 'svam_signature', 'svam_long', 'svam_countered'].forEach(function (k) {
      t.ok(pool(k).length >= fights, k + ': ' + pool(k).length + ' interjections (>= ' + fights + ', one per fight of the act)');
    });
    t.ok(pool('svam_member_down').length >= squads, 'svam_member_down: ' + pool('svam_member_down').length + ' lines (>= ' + squads + ' squad doors)');
    // the bubble can land after an instant revive (onDowned hooks run before unit:downed): a line is about the fall
    t.eq(pool('svam_down').filter(function (l) { return /\b(?:is|are) (?:napping|down|lying|asleep)\b|\bstill\b|\bStay\.$/.test(l); }).join(' | '), '',
      'svam_down: no line says the hero is still lying there');
    // his own fight routes these to his barks: a wind-up line never names whose it was (he would name himself)
    t.eq(pool('svam_countered').filter(function (l) { return /\{enemy\}/.test(l); }).join(' | '), '', 'svam_countered: no {enemy} (his own wind-up in his fight)');
    t.eq(JSON.stringify(pool('svam_bribe')), JSON.stringify(BRIBE), 'svam_bribe: the plan §5.2 lines');
    t.eq(pool('svam_reason').length, 16, 'svam_reason: 16 reasons (V §7.1)');
    t.ok(pool('svam_reason').every(function (l) { return l.length <= 40 && !/[.]$/.test(l) && !/^Reason/i.test(l); }), 'reasons are fragments: the cheat line adds "Reason: " and the period');
    // cheats: two quips and the DM's counter each (the plan's list, and anything svammiel.js adds)
    const def = DD.getCameo ? DD.getCameo('svammiel') : null;
    const cheats = PLAN_CHEATS.concat(def ? Object.keys(def.cheats || {}).filter(function (id) { return PLAN_CHEATS.indexOf(id) < 0; }) : []);
    cheats.forEach(function (id) {
      t.ok(pool('svam_quip_' + id).length >= 2, id + ': ' + pool('svam_quip_' + id).length + ' quips (>= 2)');
      const c = pool('svam_counter_' + id);
      t.ok(c.length === 1 && /^DM \(whispering\): ".+"$/.test(c[0]), id + ': the DM\'s counter whisper ("' + c[0] + '")');
    });
  });

  // ---- shape --------------------------------------------------------------------------------------------------------
  T.suite('svammiel_lines: shape (bubbles ≤ 70, counters ≤ 160, tokens their trigger fills, uppercase starts, no v1 talk, no repeats)', function (t) {
    if (!SL()) { t.skip('js/data/svammiel_lines.js not loaded'); return; }
    const longest = allHeroIds().map(nameOf).sort(function (a, b) { return b.length - a.length; })[0] || 'Professor Marbles';
    const cat = catalogue();
    t.ok(cat.length > 100, cat.length + ' pools');
    cat.forEach(function (c) {
      const lines = pool(c.key);
      t.ok(lines.length > 0, c.key + ': registered');
      t.eq(lines.filter(function (l, i) { return lines.indexOf(l) !== i; }).length, 0, c.key + ': no duplicate lines');
      lines.forEach(function (l) {
        const max = c.kind === 'log' ? 160 : 70;
        t.ok(typeof l === 'string' && l.trim() === l && l.length >= 2 && l.length <= max, c.key + ': ' + l.length + ' characters (max ' + max + '): "' + l + '"');
        const filledLong = fill(l, { hero: longest, name: longest, enemy: 'The League of Villainy', n: 12 });
        t.ok(c.kind === 'log' || filledLong.length <= 92, c.key + ': filled with the longest names it still fits two bubble lines (' + filledLong.length + ')');
        const bad = tokensOf(l).filter(function (k) { return c.tokens.indexOf(k) < 0; });
        t.eq(bad.join(','), '', c.key + ': only the tokens its trigger fills ' + JSON.stringify(c.tokens) + ' in "' + l + '"');
        if (c.key === 'svam_reason') return;   // fragments after "Reason: "
        const f = fill(l, { hero: 'Xx', name: 'Xx', enemy: 'Xx', n: 3 });
        t.eq(lowerStarts(f).join(','), '', c.key + ': sentences start uppercase ("' + f + '")');
        t.ok(!V1_TALK.test(l) && !BAD_PUNCT.test(l) && !/undefined|NaN/.test(l), c.key + ': no v1 talk or doubled punctuation in "' + l + '"');
        // a hero named through a token gets no pronoun
        sentences(l).forEach(function (sen) {
          const at = sen.search(/\{(hero|name)\}/);
          if (at < 0) return;
          const words = sen.slice(at).toLowerCase().match(/[a-z]+/g) || [];
          t.eq(words.filter(function (w) { return HE.indexOf(w) >= 0 || SHE.indexOf(w) >= 0 || /^(they|them|their)$/.test(w); }).join(','), '',
            c.key + ': no pronoun for a token-named hero in "' + sen + '"');
        });
      });
    });
    // no line twice across Svammiel's pools (a run would repeat it): every svam_* key, other owners' included
    const seen = {};
    const dups = [];
    Object.keys(DD.defs.narration).filter(function (k) { return /^svam_/.test(k); }).forEach(function (k) {
      pool(k).forEach(function (l) {
        const n = norm(l);
        if (n.length < 12) return;   // reasons and one-word fragments
        if (seen[n] && seen[n] !== k) dups.push(k + ' / ' + seen[n] + ': "' + l + '"');
        else seen[n] = k;
      });
    });
    t.eq(dups.join(' | '), '', 'no line appears in two svam_* pools');
    // no count of doors or heroes (they come from the registry)
    const counted = [];
    cat.forEach(function (c) { pool(c.key).forEach(function (l) { if (/\b(?:four|five|six|sixteen|seventeen|eighteen|nineteen|twenty(?:-(?:one|two|three|four|five|six|seven|eight|nine))?|thirty(?:-(?:one|two|three|four|five|six|seven|eight|nine))?) (?:mini-?bosses|doors|rooms|heroes|toys|favourites)\b|\b(?:three|four|five) down\b/i.test(l)) counted.push(c.key + ': "' + l + '"'); }); });
    t.eq(counted.join(' | '), '', 'no count of doors or heroes');
  });

  // ---- the party filter --------------------------------------------------------------------------------------------
  T.suite('svammiel_lines: the party filter — lines about a hero name that hero; every other line names nobody ("Mayor", "Professor" included)', function (t) {
    if (!SL()) { t.skip('js/data/svammiel_lines.js not loaded'); return; }
    const C = SL();
    const own = C.KEYS.roast.concat(C.KEYS.back, C.KEYS.react);
    C.all().filter(function (k) { return own.indexOf(k) < 0; }).forEach(function (k) {
      pool(k).forEach(function (l) {
        t.eq(heroesIn(l).join(','), '', k + ': names no hero ("' + l + '")');
        t.ok(!/\b(?:Mayor|Professor)\b/.test(l), k + ': no "Mayor" / "Professor" ("' + l + '")');
      });
    });
    // in a fight: DD.Act.partyLines keeps a hero's roasts only while that hero is in it; the rest always pass
    if (!DD.Combat || !DD.Act || !DD.getHero('test_knight') || !DD.getEnemy('test_grunt')) { t.skip('needs the engine and tests/fixtures.js'); return; }
    const restore = standIns();
    try {
      DD.Combat.sandbox({ w: 6, h: 6, seed: 'svl:filter', cameo: false, enemyAi: false, noPlan: true,
        heroes: [{ id: 'kiri', x: 1, y: 1 }, { id: 'betty', x: 1, y: 2 }], enemies: [{ id: 'test_grunt', x: 4, y: 4 }] });
      t.eq(DD.Act.partyLines(pool('svam_hero_marwyn')).length, 0, 'no Marwyn: none of his roasts');
      t.eq(DD.Act.partyLines(pool('svam_hero_kiri')).length, pool('svam_hero_kiri').length, 'Kiri is here: all of hers');
      t.eq(DD.Act.partyLines(pool('svam_hero_buga')).length, 0, 'no Mayor Buga: none of his ("Buga" and "Mayor" both count)');
      ['svam_generic', 'svam_cameo_league', 'svam_sit_first', 'svam_bribe', 'svam_quip_svam_ban', 'svam_counter_svam_lava'].forEach(function (k) {
        t.eq(DD.Act.partyLines(pool(k)).length, pool(k).length, k + ': every line passes the party filter');
      });
    } finally { restore(); }
  });

  // ---- pronouns and tone ---------------------------------------------------------------------------------------------
  /** Every line V3's narrative owns: Svammiel's pools, the act-4 narration keys and variants, the act-4 events. */
  function v3Texts() {
    const out = [];
    if (SL()) SL().all().forEach(function (k) { pool(k).forEach(function (l) { out.push([k, l]); }); });
    const N = DD.Narrator;
    if (N && N.V3_KEYS) N.V3_KEYS.forEach(function (k) { (N.LINES[k] || []).forEach(function (l) { out.push([k, l]); }); });
    if (N && N.VARIANTS) Object.keys(N.VARIANTS).forEach(function (k) { N.VARIANTS[k].forEach(function (l) { out.push([k, l]); }); });
    Object.keys(DD.defs.events).filter(function (id) { return /^ev_a4_/.test(id); }).forEach(function (id) {
      const ev = DD.getEvent(id);
      out.push([id, ev.title], [id, typeof ev.text === 'function' ? DD.safe('event text', ev.text, ev, [null]) : ev.text]);
      ev.choices.forEach(function (c) { out.push([id, c.label], [id, c.hint]); });
    });
    return out;
  }
  T.suite('svammiel_lines: pronouns — Svammiel he, the Gardener it, Skylla and the hags she, the League, Galbraith, the goats and the bear he', function (t) {
    const texts = v3Texts();
    t.ok(texts.length > 300, texts.length + ' V3 texts');
    let named = 0;
    texts.forEach(function (x) {
      sentences(x[1]).forEach(function (sen) {
        const who = VILLAINS.filter(function (v) { return v.re.test(sen); });
        const heroes = heroesIn(sen);
        if (who.length !== 1 || heroes.length) return;   // one character, or the pronouns could be anyone's
        named++;
        t.eq(wrongAfter(sen, who[0].re, who[0].bad).join(''), '', x[0] + ': pronouns for ' + who[0].who + ' in "' + sen + '"');
      });
    });
    t.ok(named > 30, named + ' sentences name one act-4 character');
    // other owners' act-4 pools: advisory (their own suites and the integrator's sweep hold them)
    const theirs = [];
    Object.keys(DD.defs.narration).filter(function (k) { return /^(gard|league|lg|gal|cov|goats|rap)_/.test(k); }).forEach(function (k) {
      pool(k).forEach(function (l) {
        sentences(l).forEach(function (sen) {
          const who = VILLAINS.filter(function (v) { return v.re.test(sen); });
          if (who.length === 1 && !heroesIn(sen).length && wrongAfter(sen, who[0].re, who[0].bad).length) theirs.push(k + ': "' + sen + '"');
        });
      });
    });
    if (theirs.length) t.log('advisory — other act-4 pools with a pronoun to check: ' + theirs.slice(0, 5).join(' | '));
  });

  T.suite('svammiel_lines: tone — original lines, no dialect markers, never the goats\' fur colour; Zarak is the dwarf (he says orc)', function (t) {
    const texts = v3Texts();
    texts.forEach(function (x) {
      t.ok(!DIALECT.test(x[1]), x[0] + ': no dialect markers in "' + x[1] + '"');
      t.ok(!/\bblack\b/i.test(x[1]), x[0] + ': never the word "black" in "' + x[1] + '"');
    });
    // the user's running gag (Nov 6): everyone, Svammiel included, calls Zarak the dwarf; he insists he is an orc
    const zarak = texts.filter(function (x) { return /\bZarak\b/.test(x[1]); });
    t.ok(zarak.some(function (x) { return /dwarf/.test(x[1]); }) && zarak.some(function (x) { return /\borc\b|ORC/.test(x[1]); }), 'Zarak: the dwarf, says everyone; an orc, says Zarak');
    t.ok(!texts.some(function (x) { return /\b(?:Maleficio|Thorgrim|Kragg|Hexanne|Vileheart)\b/.test(x[1]); }), 'the League has the user\'s names (no draft names left)');
  });

  // ---- the cameo def finds every pool --------------------------------------------------------------------------------
  T.suite('svammiel_lines: the svammiel cameo finds a pool for each of its triggers, cheats, situations and doors', function (t) {
    const def = DD.getCameo ? DD.getCameo('svammiel') : null;
    if (!def) { t.skip('js/data/bosses/svammiel.js (C5) not loaded'); return; }
    t.eq(def.roastPrefix, 'svam_hero_', 'roastPrefix');
    t.eq(def.comebackPrefix, 'svam_back_', 'comebackPrefix');
    if (DD.Cameo && !DD.Cameo.stub && typeof DD.Cameo.keyOf === 'function') {
      ['generic', 'bribe', 'reason'].forEach(function (n) { t.eq(DD.Cameo.keyOf('svammiel', n), 'svam_' + n, 'DD.Cameo.keyOf: ' + n + ' → svam_' + n); });
    }
    (def.triggers || []).forEach(function (tr, i) {
      if (!tr) return;
      if (typeof tr.key === 'string') t.ok(pool(tr.key).length > 0, 'trigger ' + (tr.id || i) + ' (' + tr.on + '): ' + tr.key + ' has lines');
      if (typeof tr.keyOf === 'function' && tr.on === 'victory' && tr.act === 4) {
        doorLanes().forEach(function (lane) {
          const k = DD.safe('sulk keyOf', tr.keyOf, tr, [{ encounter: { act: 4, gauntlet: { lane: lane } } }, { result: 'victory' }]);
          t.ok(typeof k === 'string' && pool(k).length >= 2, 'the victory quip at the ' + lane + ' door: ' + k);
        });
      }
    });
    Object.keys(def.cheats || {}).forEach(function (id) {
      t.ok(pool('svam_quip_' + id).length >= 2 && pool('svam_counter_' + id).length === 1, id + ': quips and the counter whisper');
    });
    Object.keys(SITS).forEach(function (k) { t.ok(pool('svam_sit_' + k).length > 0, 'svam_sit_' + k + ' (the situation can fire)'); });
  });

  // ---- a run never repeats a line ------------------------------------------------------------------------------------
  T.suite('svammiel_lines: a run of start cameos never repeats a line (every door, the finale, every hero rotated)', function (t) {
    if (!DD.Cameo || DD.Cameo.stub || !DD.getCameo('svammiel') || !DD.Combat || !DD.Act) { t.skip('needs js/engine/cameo.js and the svammiel cameo (svammiel.js)'); return; }
    if (!DD.getHero('test_knight') || !DD.getEnemy('test_grunt')) { t.skip('needs tests/fixtures.js'); return; }
    const restore = standIns();
    const savedRun = DD.Run ? DD.Run.state : null;
    const realBark = DD.Act.bark;
    const savedRng = DD.rng;
    let barks = [];
    DD.Act.bark = function (unit, text) { if (typeof text === 'string' && !/^[a-z][a-z0-9_]*$/.test(text)) barks.push(text); return realBark.apply(DD.Act, arguments); };
    try {
      if (DD.Run) DD.Run.state = null;
      const heroes = Object.keys(ROSTER).concat(realIds().filter(function (id) { return !ROSTER[id]; })).filter(function (id) { return !!DD.getHero(id); });
      // the registry's doors, plus the plan's five while some are still missing (a partial build would test one door)
      const lanes = doorLanes().concat(PLAN_LANES.filter(function (l) { return doorLanes().indexOf(l) < 0; }));
      const runs = Math.max(6, Math.ceil(heroes.length / 4) + 2);
      const roasted = {};
      let fights = 0;
      for (let r = 0; r < runs; r++) {
        DD.rng = DD.RNG('svl:run:' + r);
        // even runs are quiet (few situations: the hero roasts get the airtime), odd runs are busy (every situation can fire)
        const busy = r % 2 === 1;
        const party = [0, 1, 2, 3].map(function (i) { return heroes[(r * 4 + i) % heroes.length]; });
        const out = heroes.filter(function (id) { return party.indexOf(id) < 0; });
        const run = { act: 4, flags: { cameo: {} }, consumables: [], gold: busy ? [20, 300][r % 4 === 1 ? 0 : 1] : 120,
          difficulty: busy ? ['brutal', 'casual'][(r >> 1) % 2] : 'normal',
          party: party.map(function (id, i) { return { id: id, dead: false, hp: 10, scars: !busy ? [] : i === 1 ? ['scar_a', 'scar_b'] : i === 2 ? ['scar_owes_the_dm'] : [] }; }),
          fallen: busy ? [out[0]] : [], map: { lanes: lanes.map(function (l) { return { id: l }; }), beaten: [] } };
        const said = [];
        lanes.concat(['']).forEach(function (lane, k) {
          const fin = !lane;
          run.flags.lastStop = !busy ? null : k === 1 ? { type: 'tavern', used: 'recruit', heroId: party[3] } : ['tavern', 'shop', 'event'][(k + r) % 3];
          run.flags.lastFight = busy && k ? { downed: [party[k % 4]], mvp: party[(k + 1) % 4], flawless: k === 2, swaps: k === 3 ? 1 : 0 } : undefined;
          const enc = { id: 'zz_svl_' + (fin ? 'finale' : lane), act: 4, kind: 'boss', name: 'Test ' + (lane || 'floor'), shortName: 'Test ' + (lane || 'floor'),
            objective: { type: 'killAll' }, cameo: { actor: 'svammiel', start: fin ? 'svam_finale_open' : 'svam_cameo_' + lane, cheat: null } };
          if (fin) enc.finale = true; else enc.gauntlet = { lane: lane, order: k + 1 };
          barks = [];
          DD.Combat.sandbox({ w: 9, h: 7, seed: 'svl:' + r + ':' + k, encounter: enc, run: run, enemyAi: false, noPlan: true,
            heroes: party.map(function (id, i) { return { id: id, x: 1, y: 1 + i }; }), enemies: [{ id: 'test_grunt', x: 7, y: 3 }] });
          const s = DD.Combat.state;
          const lines = s.log.filter(function (l) { return l.cls === 'cameo' && !l.cheat && !l.bribe; }).map(function (l) { return l.text; });
          t.ok(fin || pool('svam_cameo_' + lane).indexOf(lines[0]) >= 0, 'run ' + r + ', the ' + (lane || 'finale') + ' door: the announcer line first ("' + lines[0] + '")');
          t.ok(lines.length >= (fin && !pool('svam_finale_open').length ? 1 : 2), 'run ' + r + ', ' + (lane || 'finale') + ': an announcer line and a roast (' + lines.length + ')');
          said.push.apply(said, lines.concat(barks));
          fights++;
          if (!fin) { run.map.beaten.push(lane); run.flags.gauntlet = run.map.beaten.slice(); }
        });
        (run.flags.cameo.heroes || []).forEach(function (id) { roasted[id] = true; });
        const dup = said.filter(function (x, i) { return said.indexOf(x) !== i; });
        t.eq(dup.join(' | '), '', 'run ' + r + ' (' + party.join(', ') + '): ' + said.length + ' lines, none twice');
        t.ok((run.flags.cameo.situations || []).length >= 2, 'run ' + r + ': situations fired (' + (run.flags.cameo.situations || []).join(', ') + ')');
      }
      t.log(fights + ' start cameos over ' + runs + ' runs; heroes roasted: ' + Object.keys(roasted).length + ' of ' + heroes.length);
      t.ok(Object.keys(roasted).length >= Math.min(heroes.length, 8), 'the rotation roasts most of the roster (' + Object.keys(roasted).length + ')');
    } finally {
      DD.Act.bark = realBark;
      DD.rng = savedRng;
      if (DD.Run) DD.Run.state = savedRun;
      restore();
    }
  });

  // ---- display names -------------------------------------------------------------------------------------------------
  T.suite('svammiel_lines: act-4 display names are unique (the hero side, the classic enemies, other doors, Benedick\'s reserved names)', function (t) {
    const a4 = [];       // { fam, id, name }
    const others = {};   // norm(name) -> where
    function other(name, where) { const n = norm(name); if (n && !others[n]) others[n] = where; }
    ['skills', 'statuses', 'objects', 'surfaces', 'enemies', 'summons', 'items', 'consumables', 'passives', 'scars'].forEach(function (reg) {
      Object.keys(DD.defs[reg] || {}).forEach(function (id) {
        const d = DD.defs[reg][id];
        if (!d || /^test/.test(id) || /^test/.test(String(d.owner || ''))) return;
        if (A4_ID.test(id)) a4.push({ fam: id.split('_')[0], id: reg + ' ' + id, name: d.name });
        else other(d.name, reg + ' ' + id);
      });
    });
    Object.keys(DD.defs.heroes).forEach(function (id) {
      if (/^test_/.test(id)) return;
      const h = DD.getHero(id);
      other(h.name, 'hero ' + id);
      if (h.passive && h.passive.name) other(h.passive.name, 'hero ' + id + ' passive');
    });
    RESERVED.forEach(function (n) { other(n, 'a hero-side reserved name (Benedick, h19, h21)'); });
    const def = DD.getCameo ? DD.getCameo('svammiel') : null;
    if (def) Object.keys(def.cheats || {}).forEach(function (id) { a4.push({ fam: 'svam', id: 'cheat ' + id, name: def.cheats[id].name }); });
    const famOf = {};
    a4.forEach(function (x) { const n = norm(x.name); if (!n) return; (famOf[n] = famOf[n] || []).push(x); });
    const clashes = [];
    a4.forEach(function (x) {
      const n = norm(x.name);
      if (!n) return;
      if (others[n]) clashes.push(x.id + ' "' + x.name + '" = ' + others[n]);
      const cross = famOf[n].filter(function (y) { return y.fam !== x.fam; });
      if (cross.length) clashes.push(x.id + ' "' + x.name + '" = ' + cross.map(function (y) { return y.id; }).join('/'));
    });
    t.log(a4.length + ' act-4 names checked against ' + Object.keys(others).length + ' others');
    t.eq(clashes.filter(function (c, i) { return clashes.indexOf(c) === i; }).join(' | '), '', 'no act-4 display name reuses another\'s');
  });

  // ---- QA (Nov 17): counters match their cards; none speaks of "this round" before the round it means ----------------------
  T.suite('svammiel_lines: QA voice-1 / FIGHTS-05 — the counters match their cards and their timing', function (t) {
    // voice-1: That's a 1 Now at Galbraith turns the first big hit ON him into a 1, not his own
    const one = pool('svam_counter_svam_cameo_one')[0] || '';
    t.ok(/first big hit on him this fight/.test(one) && !/his first big hit/.test(one), 'That\'s a 1 Now (cameo): "' + one + '"');
    // FIGHTS-05: a counter whispered at the announcement (a round ahead) never says "this round" / "before the round ends"
    const B = DD.BossSvammiel;
    if (!B) { t.skip('svammiel.js not loaded'); return; }
    Object.keys(B.CHEATS).forEach(function (id) {
      const def = B.CHEATS[id];
      if (def.snap || def.phase) return;
      const line = pool('svam_counter_' + id)[0] || def.counter || '';
      if (def.whisper === 'live') t.ok(!!line, id + ': whispered as its round starts: "' + line + '"');
      else t.ok(!/this round|before the round ends|before the round turns|you had a round/i.test(line), id + ': whispered at the announcement, timeless: "' + line + '"');
    });
    // the Coven's lava cameo: the counter tells the party it spares the hags (FIGHTS-06)
    t.ok(/never burns a hag/.test(pool('svam_counter_svam_cameo_lava')[0] || ''), 'the lava cameo counter: it spares the hags');
  });

  // ---- h19 review:shared (Nov 19): Rasma's courtesy is his own; the other villains never retell Svammiel's roasts --------
  T.suite('svammiel_lines: h19 review — Rasma\'s own lines (sir only to Svammiel, none of Benedick\'s phrases); the act-4 villains\' named lines for Rasma, Biz and Phat Gus never retell Svammiel\'s roasts of him', function (t) {
    // addendum-rasma §3 rule 3-4: "sir" only where the listener is known to be he (Svammiel); and not Benedick ("No rush",
    // "Mind the slime", "After you … I insist", "Splendid", and his twist-reaction frame "I'd only just …")
    const BENEDICK = /\b(?:no rush|mind the slime|after you|i insist|splendid|i'd only just)\b/i;
    const own = { svam_back_rasma: true, svam_twist_react_rasma: false, rap_back_rasma: false };
    Object.keys(own).forEach(function (k) {
      const ls = pool(k);
      t.ok(ls.length > 0, k + ': has lines');
      ls.forEach(function (l) {
        t.ok(!BENEDICK.test(l), k + ': Rasma\'s courtesy, not Benedick\'s: "' + l + '"');
        if (!own[k]) t.ok(!/\b(?:sir|madam)\b/i.test(l), k + ': no sir / madam: "' + l + '"');
      });
    });
    // the act-4 villains' optional named lines for the three (Gardener, Galbraith, Granny Gristle, the League): never
    // Svammiel's opening words for the same hero, never one of the jokes the split gives him (boss_goats: HERO-7)
    const SVAM_JOKES = { rasma: [/monotaur/i, /apologi[sz]/i, /smudge/i], biz: [/warrant/i, /reboot|off and on/i, /hid(?:e|ing) behind/i, /cold-blooded/i, /recall/i],
      gus: [/storage/i, /\brent\b/i],
      // h21 (addendum-priscilla §20.2, addendum-dorkhai §18)
      priscilla: [/gold star/i, /eat apprentices/i, /armies/i, /dignity/i, /bigger wizard/i, /what's in the jar/i],
      dorkhai: [/post me as a quest/i, /survive/i, /notice board/i, /grey hair/i, /jurisdiction/i, /final one/i],
      // h23 (addendum-deckard §17, addendum-rael §15): the jokes Svammiel keeps; the goats keep the rest
      deckard: [/haunted house/i, /second page/i, /patron/i, /pyramid/i, /trust me/i, /shadow/i],
      rael: [/hypocrite/i, /dungeon/i, /lights/i, /fire brigade/i, /reset button/i, /matches/i, /centuries/i, /marshmallow/i],
      // h25 (addendum-daveprime §15): the smile-fixing, the bulk burial, underground, "stop smiling" and the gaps. The hi-vis
      // is his against the goats only: the League's HR line is a dress-code joke (addendum §15, verbatim)
      daveprime: [/fix one/i, /\bbulk\b/i, /underground/i, /stop smiling/i, /\bgaps\b/i] };
    const opener = function (l) { return String(l).toLowerCase().replace(/[^a-z' ]+/g, ' ').trim().split(/\s+/).slice(0, 3).join(' '); };
    const named = [];
    const pairs = function (who, list) { (list || []).forEach(function (p) { named.push({ who: who, id: p[0], line: p[1] }); }); };
    if (DD.Gardener) pairs('the Gardener', DD.Gardener.NAMED);
    if (DD.Galbraith) pairs('Galbraith', DD.Galbraith.NAMED);
    if (DD.Coven) Object.keys(DD.Coven.NAMED).forEach(function (k) { pairs(k, DD.Coven.NAMED[k]); });
    if (DD.League) Object.keys(DD.League.NAMED).forEach(function (k) { pairs(k, DD.League.NAMED[k]); });
    if (!named.length) { t.skip('no act-4 villain file loaded'); return; }
    let seen = 0;
    Object.keys(SVAM_JOKES).forEach(function (id) {
      const svam = pool('svam_hero_' + id);
      const openers = svam.map(opener);
      named.filter(function (n) { return n.id === id; }).forEach(function (n) {
        seen++;
        t.ok(openers.indexOf(opener(n.line)) < 0, n.who + ' on ' + id + ': not Svammiel\'s opening words ("' + opener(n.line) + '"): "' + n.line + '"');
        SVAM_JOKES[id].forEach(function (re) { t.ok(!re.test(n.line), n.who + ' on ' + id + ': ' + re + ' is Svammiel\'s joke: "' + n.line + '"'); });
      });
    });
    t.log(seen + ' villain lines about Rasma, Biz, Phat Gus, Priscilla and Master Dorkhai checked');
  });

  // ---- h21 review:shared (Nov 24): every line the shared files carry for Priscilla and Master Dorkhai ------------------
  T.suite('svammiel_lines: h21 review — the shared lines for Priscilla and Master Dorkhai: her master lower-case and pronoun-free, the two never named together, Dorkhai never with Hjalmar, Svammiel\'s wings are graph paper', function (t) {
    // every text of the voice cluster about the two: Svammiel's pools and named barks, the goats' bars and banter, the
    // act-4 villains' named lines and the two hero events (text, labels, hints and the outcome strings in resolve)
    const texts = [];
    const add = function (where, l) { if (l) texts.push({ where: where, line: String(l) }); };
    ['priscilla', 'dorkhai'].forEach(function (id) {
      ['svam_hero_', 'svam_back_', 'svam_twist_react_', 'rap_diss_', 'rap_close_', 'rap_back_'].forEach(function (p) {
        pool(p + id).forEach(function (l) { add(p + id, l); });
      });
    });
    const sv = DD.getEnemy('svammiel');
    ((sv && sv.barks && sv.barks.named) || []).forEach(function (l) { if (/Priscilla|Dorkhai/.test(l)) add('svammiel named', l); });
    if (DD.Goats && DD.Goats.BANTER) DD.Goats.BANTER.forEach(function (b) { if (b.hero === 'priscilla' || b.hero === 'dorkhai') b.lines.forEach(function (l) { add('goats banter ' + b.hero, l[1]); }); });
    const named = function (who, list) { (list || []).forEach(function (p) { if (p[0] === 'priscilla' || p[0] === 'dorkhai') add(who + ' on ' + p[0], p[1]); }); };
    if (DD.Gardener) named('the Gardener', DD.Gardener.NAMED);
    if (DD.Galbraith) named('Galbraith', DD.Galbraith.NAMED);
    if (DD.Coven) Object.keys(DD.Coven.NAMED).forEach(function (k) { named(k, DD.Coven.NAMED[k]); });
    if (DD.League) Object.keys(DD.League.NAMED).forEach(function (k) { named(k, DD.League.NAMED[k]); });
    ['ev_pri_urgent_bird', 'ev_dor_help_wanted'].forEach(function (id) {
      const ev = DD.getEvent ? DD.getEvent(id) : null;
      if (!ev) return;
      add(id + ' title', ev.title);
      add(id + ' text', ev.text);
      ev.choices.forEach(function (c, i) {
        add(id + ' choice ' + i, c.label);
        add(id + ' hint ' + i, c.hint);
        // the outcome's string literals (the joined sentences): what the player reads once it resolves
        (String(c.resolve).match(/'(?:[^'\\]|\\.)*'/g) || []).forEach(function (q) { add(id + ' outcome ' + i, q.slice(1, -1).replace(/\\'/g, '\'')); });
      });
    });
    if (!pool('svam_hero_priscilla').length) { t.skip('svammiel_lines.js not loaded'); return; }
    const about = function (re) { return texts.filter(function (x) { return re.test(x.where + ' ' + x.line); }); };
    // her master: lower-case, nameless, pronoun-free (no he / she / they word in a sentence that has the master in it
    // besides Priscilla's own "her"); a capital "Master" would name Master Dorkhai (the party filter, plan D7)
    about(/priscilla|ev_pri/i).forEach(function (x) {
      t.ok(!/\bMaster\b/.test(x.line), x.where + ': no capital "Master" in a Priscilla line: "' + x.line + '"');
      x.line.split(/(?<=[.!?:])\s+/).forEach(function (sen) {
        if (/\bmaster/i.test(sen)) t.ok(!/\b(?:he|him|his|himself|they|them|their|theirs|themselves|themself)\b/i.test(sen), x.where + ': no pronoun for her master: "' + sen + '"');
      });
    });
    // the two are named together only inside their own files (plan D11); Master Dorkhai's lines never name Hjalmar
    // here (the exchanges live in dorkhai.js, the goats never pair them, plan D12 / §1.3)
    texts.forEach(function (x) {
      t.ok(!(/Priscilla/.test(x.line) && /Dorkhai/.test(x.line)), x.where + ': never names Priscilla and Master Dorkhai together: "' + x.line + '"');
      if (/dorkhai|ev_dor/i.test(x.where)) t.ok(!/Hjalmar/.test(x.line), x.where + ': no Hjalmar: "' + x.line + '"');
    });
    // Svammiel's wings are graph paper (Wings (Graph Paper)): a line to his face asks for paper, never feathers
    texts.forEach(function (x) { if (/^svam_/.test(x.where)) t.ok(!/feather/i.test(x.line), x.where + ': Svammiel has no feathers: "' + x.line + '"'); });
    t.ok(texts.length >= 60, texts.length + ' lines for the two checked');
  });

  // ---- h23 review:shared (Nov 29): every line the shared files carry for Deckard and Rai'el -----------------------------
  T.suite('svammiel_lines: h23 review — the shared lines for Deckard and Rai\'el: Rai\'el never with Pebbles, "master" lower-case, Deckard never afraid and never infernal, his patron nameless, one hero per line', function (t) {
    const texts = [];
    const add = function (where, l) { if (l) texts.push({ where: where, line: String(l) }); };
    const IDS = ['deckard', 'rael'];
    IDS.forEach(function (id) {
      ['svam_hero_', 'svam_back_', 'svam_twist_react_', 'rap_diss_', 'rap_close_', 'rap_back_'].forEach(function (p) {
        pool(p + id).forEach(function (l) { add(p + id, l); });
      });
    });
    const sv = DD.getEnemy('svammiel');
    ((sv && sv.barks && sv.barks.named) || []).forEach(function (l) { if (/Deckard|Rai'el/.test(l)) add('svammiel named', l); });
    if (DD.Goats && DD.Goats.BANTER) DD.Goats.BANTER.forEach(function (b) { if (IDS.indexOf(b.hero) >= 0) b.lines.forEach(function (l) { add('goats banter ' + b.hero, l[1]); }); });
    const named = function (who, list) { (list || []).forEach(function (p) { if (IDS.indexOf(p[0]) >= 0) add(who + ' on ' + p[0], p[1]); }); };
    if (DD.Gardener) named('the Gardener', DD.Gardener.NAMED);
    if (DD.Galbraith) named('Galbraith', DD.Galbraith.NAMED);
    if (DD.Coven) Object.keys(DD.Coven.NAMED).forEach(function (k) { named(k, DD.Coven.NAMED[k]); });
    if (DD.League) Object.keys(DD.League.NAMED).forEach(function (k) { named(k, DD.League.NAMED[k]); });
    if (!pool('svam_hero_deckard').length) { t.skip('svammiel_lines.js not loaded'); return; }
    const outsideFiles = texts.length;
    // the two events (text, labels, hints and the outcome strings in resolve): Pebbles may appear in Rai'el's, the pair's own
    const evTexts = [];
    ['ev_dec_reasonable_offer', 'ev_rae_controlled_burn'].forEach(function (id) {
      const ev = DD.getEvent ? DD.getEvent(id) : null;
      if (!ev) return;
      const adde = function (where, l) { if (l) evTexts.push({ where: where, line: String(l) }); };
      adde(id + ' title', ev.title);
      adde(id + ' text', ev.text);
      ev.choices.forEach(function (c, i) {
        adde(id + ' choice ' + i, c.label);
        adde(id + ' hint ' + i, c.hint);
        (String(c.resolve).match(/'(?:[^'\\]|\\.)*'/g) || []).forEach(function (q) { adde(id + ' outcome ' + i, q.slice(1, -1).replace(/\\'/g, '\'')); });
      });
    });
    const all = texts.concat(evTexts);
    const about = function (id) { return all.filter(function (x) { return id === 'deckard' ? /deckard|ev_dec/i.test(x.where) : /rael|ev_rae/i.test(x.where); }); };
    // Rai'el is never named with Pebbles in a villain line (the pair's lines live in rael.js)
    texts.forEach(function (x) { t.ok(!(/Rai'el/.test(x.line) && /Pebbles/.test(x.line)), x.where + ': never names Rai\'el and Pebbles together: "' + x.line + '"'); });
    texts.forEach(function (x) { t.ok(!(/Deckard/.test(x.line) && /Rai'el/.test(x.line)), x.where + ': never names Deckard and Rai\'el together: "' + x.line + '"'); });
    // Rai'el's only word for himself: lower-case "master" (a capital Master names Master Dorkhai for the party filter)
    about('rael').forEach(function (x) {
      t.ok(!/\bMaster\b/.test(x.line), x.where + ': no capital "Master": "' + x.line + '"');
      t.ok(x.line.indexOf('’') < 0, x.where + ': straight apostrophes only: "' + x.line + '"');
    });
    // Deckard is never afraid (plan D17: the doubt is betrayal only) and never infernal (Corelos's lane); his patron is unnamed
    about('deckard').forEach(function (x) {
      t.ok(!/\b(?:afraid|scared|terrified|trembl\w*|cowers?|cowering|flees?|fled|dread(?:s|ed)? (?:of|him|the))\b/i.test(x.line), x.where + ': Deckard is never afraid: "' + x.line + '"');
      t.ok(!/\b(?:contract|fine print|sign here|debt|clause|devil|infernal|hell)\b/i.test(x.line), x.where + ': fey, not infernal: "' + x.line + '"');
      x.line.split(/(?<=[.!?:])\s+/).forEach(function (sen) {
        if (/\bpatron/i.test(sen)) t.ok(!/\b(?:he|him|his|himself|she|her|hers|herself|they|them|their)\b/i.test(sen), x.where + ': his patron is unnamed, no pronoun: "' + sen + '"');
      });
    });
    // he / him for both (an ally or a foe is never he / she in their texts: no she / her at all in a line about either)
    about('deckard').concat(about('rael')).forEach(function (x) {
      if (/^svam_|^rap_|svammiel named|goats banter/.test(x.where)) return;
      t.ok(!/\b(?:she|hers|herself)\b/i.test(x.line), x.where + ': no she: "' + x.line + '"');
    });
    // the jokes Svammiel keeps stay out of the other villains' lines (the same split as h19 / h21)
    const SPLIT_JOKES = { deckard: [/haunted house/i, /second page/i, /pyramid/i, /trust me/i, /shadow/i], rael: [/hypocrite/i, /dungeon/i, /fire brigade/i, /reset button/i, /matches/i, /centuries/i, /marshmallow/i] };
    texts.forEach(function (x) {
      if (/^svam_|svammiel named/.test(x.where)) return;
      IDS.forEach(function (id) { if (new RegExp(id === 'rael' ? 'rael' : 'deckard', 'i').test(x.where)) SPLIT_JOKES[id].forEach(function (re) { t.ok(!re.test(x.line), x.where + ': ' + re + ' is Svammiel\'s joke: "' + x.line + '"'); }); });
    });
    t.ok(outsideFiles >= 30, outsideFiles + ' villain lines for the two checked');
  });

  // ---- h25 review: every line the voice files carry for Dave Prime -------------------------------------------------
  T.suite('svammiel_lines: h25 review — the shared lines for Dave Prime: his name in exact case, no capital "Prime" elsewhere, the Daves "it", never sad, skeleton jokes affectionate, one hero per line, vague by lint', function (t) {
    if (!pool('svam_hero_daveprime').length) { t.skip('svammiel_lines.js not loaded'); return; }
    const texts = [];
    const add = function (where, l) { if (l) texts.push({ where: where, line: String(l) }); };
    ['svam_hero_', 'svam_back_', 'svam_twist_react_', 'rap_diss_', 'rap_close_', 'rap_back_'].forEach(function (p) {
      pool(p + 'daveprime').forEach(function (l) { add(p + 'daveprime', l); });
    });
    const sv = DD.getEnemy('svammiel');
    ((sv && sv.barks && sv.barks.named) || []).forEach(function (l) { if (/\b(?:Dave|Prime)\b/.test(l)) add('svammiel named', l); });
    if (DD.Goats && DD.Goats.BANTER) DD.Goats.BANTER.forEach(function (b) { if (b.hero === 'daveprime') b.lines.forEach(function (l) { add('goats banter daveprime', l[1]); }); });
    const named = function (who, list) { (list || []).forEach(function (p) { if (p[0] === 'daveprime') add(who + ' on daveprime', p[1]); }); };
    if (DD.Gardener) named('the Gardener', DD.Gardener.NAMED);
    if (DD.Galbraith) named('Galbraith', DD.Galbraith.NAMED);
    if (DD.Coven) Object.keys(DD.Coven.NAMED).forEach(function (k) { named(k, DD.Coven.NAMED[k]); });
    if (DD.League) Object.keys(DD.League.NAMED).forEach(function (k) { named(k, DD.League.NAMED[k]); });
    const villainLines = texts.length;
    // his event: title, text, labels, hints and the outcome strings of resolve
    const ev = DD.getEvent ? DD.getEvent('ev_dav_gloomy_crypt') : null;
    if (ev) {
      add('ev_dav title', ev.title);
      add('ev_dav text', ev.text);
      ev.choices.forEach(function (c, i) {
        add('ev_dav choice ' + i, c.label);
        add('ev_dav hint ' + i, c.hint);
        (String(c.resolve).match(/'(?:[^'\\]|\\.)*'/g) || []).forEach(function (q) { add('ev_dav outcome ' + i, q.slice(1, -1).replace(/\\'/g, '\'')); });
      });
    }
    const VAGUE = /\d{3,}|\byears?\b|\bborn\b|\bcousins?\b|\bbrothers?\b|\bsisters?\b|\bfather\b|\bmother\b|\bmarriage\b|\bfamil(?:y|ies)\b|\bcrypt of\b|\bremember when\b|\bused to\b/i;
    const CONTEMPT = /\b(?:traitor|dropout|freak|ugly|stupid|filthy|vermin|runt|ugh|pathetic|disgusting|gross|creepy)s?\b/i;
    const SAD = /\b(?:sad(?:ly|der)?|sorry|cr(?:y|ies|ied|ying)|tears?|sob(?:s|bed|bing)?|gloomy|glum|miserable|upset|depressed|lonely|sulk\w*|mop(?:e|es|ed|ing))\b/i;
    const GENDERED = /\b(?:he|him|his|himself|she|her|hers|herself)\b/i;
    texts.forEach(function (x) {
      const l = x.line;
      t.ok(l.split('|').every(function (h) { return h.length <= 70; }) || /^ev_dav (?:text|hint|outcome)/.test(x.where), x.where + ': a bubble ≤ 70: "' + l + '"');
      // every line about him names him in exact case ("Davimoto" / "Stepdave" do not), "Dave" never lower-case
      if (/^svam_hero_|^rap_diss_|^rap_close_|on daveprime$|svammiel named/.test(x.where)) t.ok(/\b(?:Dave|Prime)\b/.test(l), x.where + ': names Dave or Prime in exact case: "' + l + '"');
      t.ok(!/\bdave\b|\bDAVE\b/.test(l), x.where + ': "Dave" is always capitalised: "' + l + '"');
      // no other hero named (the party filter's words)
      const who = heroesIn(l).filter(function (id) { return id !== 'daveprime'; });
      t.eq(who.join(','), '', x.where + ': names no other hero: "' + l + '"');
      // how the Daves are related is never said nor denied; no invented past
      t.ok(!VAGUE.test(l.replace(/\b206 bones\b/g, '')), x.where + ': vague by lint: "' + l + '"');
      // skeleton jokes are affectionate: no contempt word
      t.ok(!CONTEMPT.test(l), x.where + ': no contempt: "' + l + '"');
      // the Daves are "it": a sentence naming Davimoto or Stepdave carries no gendered pronoun
      sentences(l).forEach(function (sen) {
        if (/Davimoto|Stepdave/.test(sen)) t.ok(!GENDERED.test(sen), x.where + ': Davimoto / Stepdave are "it": "' + sen + '"');
      });
      // he/him for him: no she / her in a line about him
      if (!/^ev_dav text/.test(x.where)) t.ok(!/\b(?:she|hers|herself)\b/i.test(l), x.where + ': he / him: "' + l + '"');
    });
    // he is never sad: his own replies (comebacks, the twist reaction, the goats comebacks) and every event outcome (the
    // event text's sad skeletons are the premise; each branch ends with them cheering up)
    texts.filter(function (x) { return /^svam_back_|^svam_twist_react_|^rap_back_|^ev_dav outcome/.test(x.where); }).forEach(function (x) {
      t.ok(!SAD.test(x.line), x.where + ': Dave Prime is never sad: "' + x.line + '"');
    });
    // "Prime" (capital) and "Dave" name nobody else: no other hero's line, no generic or act-4 pool line outside his
    let foreign = 0;
    Object.keys(DD.defs.narration).forEach(function (k) {
      if (!/^(?:svam|rap)_/.test(k) || /daveprime/.test(k)) return;
      (DD.defs.narration[k] || []).forEach(function (l) {
        if (typeof l !== 'string') return;
        foreign++;
        t.ok(!/\bPrime\b/.test(l) && !/\bDave\b/.test(l), k + ': no capital "Prime" / "Dave" in another hero\'s or a generic Svammiel / goats pool: "' + l + '"');
      });
    });
    ((sv && sv.barks && sv.barks.named) || []).forEach(function (l) {
      if (!/\b(?:Dave|Prime)\b/.test(l)) return;
      t.eq(heroesIn(l).join(','), 'daveprime', 'svammiel named: a line with Dave / Prime names him alone: "' + l + '"');
    });
    const otherNamed = [];
    [DD.Gardener && DD.Gardener.NAMED, DD.Galbraith && DD.Galbraith.NAMED].forEach(function (list) { (list || []).forEach(function (p) { if (p[0] !== 'daveprime') otherNamed.push(p); }); });
    [DD.Coven, DD.League].forEach(function (M) { if (M && M.NAMED) Object.keys(M.NAMED).forEach(function (k) { M.NAMED[k].forEach(function (p) { if (p[0] !== 'daveprime') otherNamed.push(p); }); }); });
    otherNamed.forEach(function (p) { t.ok(!/\bPrime\b|\bDave\b/.test(p[1]), p[0] + ': no capital "Prime" / "Dave" in another hero\'s named line: "' + p[1] + '"'); });
    // the split: the jokes Svammiel keeps stay out of the goats' bars (boss_goats SPLIT has both directions)
    const SVAM_KEEPS = [/fix one/i, /\bbulk\b/i, /hi-vis/i, /underground/i, /stop smiling/i, /\bgaps\b/i];
    texts.filter(function (x) { return /^rap_/.test(x.where); }).forEach(function (x) {
      SVAM_KEEPS.forEach(function (re) { t.ok(!re.test(x.line), x.where + ': ' + re + ' is Svammiel\'s joke: "' + x.line + '"'); });
    });
    // 10 of Svammiel's + 1 named bark, 8 bars, 3 banter lines and 4 villain lines when every act-4 file is loaded
    const full = !!(DD.Goats && DD.Gardener && DD.Galbraith && DD.Coven && DD.League && sv);
    t.ok(villainLines >= (full ? 26 : 10), villainLines + ' villain lines for Dave Prime checked (' + foreign + ' other pool lines swept' + (full ? '' : '; an isolated run') + ')');
    t.ok(!ev || texts.length >= villainLines + 8, 'his event read too (' + (texts.length - villainLines) + ' texts)');
  });
})();
