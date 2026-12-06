/* Dungeons and Degenerates — tests/content/integration.js
 * Integration suites ("integration: ..."): checks that only make sense with every content area loaded together
 * (hero unlocks vs. bosses, act coverage, loot reachability, display-name clashes, hero events), regression tests for
 * the integrator's surgical core fixes (see docs/notes/content-digest.md), and a whole-campaign AutoPlay smoke run with
 * real heroes. V3 (plan .tmp/v3/design.md §8.4 "Integrator"): act coverage to DD.finalAct() (act 4 = the registry's L
 * lanes + a finale), the twist line on the act-3 boss's board only with the gauntlet on, the DM's cameo pool, the
 * pronoun sweep across every act-4 text, four-act campaigns, determinism of cosmetic pools and the sim's shapeshift rule.
 * h19 (plan .tmp/h19/plan.md §2.3): Rasma, Biz and Phat Gus in the roster and the pronoun sweep (Biz's constructs "it"),
 * the sim keeping their keystones, determinism with Biz's robots and Phat Gus's whispers, and the cross-new-hero combos.
 * h25 (plan .tmp/h25/plan.md §2.3): Dave Prime in the roster and the sweep (his Daves "it", "Dave" as his name word), the
 * fifth determinism party, and his one-shot Daves beside the Blessings, jobs, errands and listeners they touch.
 * Suites that need the full roster skip themselves in isolated runs (&isolate=...).
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  function vals(o) { return Object.keys(o || {}).map(function (k) { return o[k]; }); }
  function isTest(id) { return /^(test_|mgt_|mg_|rt_|wm_|hudtest|vux|ui_)/.test(String(id)); }
  function realHeroes() { return Object.keys(DD.defs.heroes).filter(function (id) { return !isTest(id); }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  // v2: the heroes, all available from the start (DESIGN §3, user request), and the user's pronouns (SHE, the rest he).
  // V3: the roster itself is the registry (realHeroes()); the integrator adds a new hero here once he or she is
  // registered: Benedick, the 17th (he, the user, Nov 12); h19: Rasma, Biz and Phat Gus, the 18th-20th (all he/him, the
  // user, Nov 18), added once all three registered (an unregistered id here skips the whole cross-content suite); h21:
  // Priscilla (she/her) and Master Dorkhai (he/him), the 21st and 22nd (the user, Nov 19), added once both registered;
  // h23: Deckard and Rai'el (both he/him, the user, Nov 28-29), the 23rd and 24th, added once both registered; h25: Dave
  // Prime (he/him, the user, Dec 4), the 25th, added last once registered (his Davimoto and Stepdave are "it": CONSTRUCTS)
  const ALL = ['zarathor', 'syllamin', 'marbles', 'marwyn', 'ellaria', 'josiah', 'sparrow', 'corelos', 'slate', 'buga',
    'kiri', 'betty', 'basanos', 'valdris', 'hjalmar', 'pebbles', 'benedick', 'rasma', 'biz', 'gus', 'priscilla', 'dorkhai', 'deckard', 'rael',
    'daveprime'];
  // h25 (plan D7): the pronoun sweep names each hero by "id + the last word of the name"; a hero whose everyday name is
  // another word gets it here, additively (Dave Prime is "Dave" in most lines). Never a rebuild from the engine's name
  // words: that would add Professor, Mayor, Phat and Master ("Master" also matches the Dungeon Master)
  const EXTRA_WORDS = { daveprime: ['Dave'] };
  // h21 (plan D6, D8): Priscilla is she/her (the user, Nov 19); keyed, so harmless before she registers
  const SHE = { ellaria: 1, sparrow: 1, kiri: 1, priscilla: 1 };
  // h19 (plan D8): Biz's two constructs have no stated pronoun ("it" or none, never he / she, the user, Nov 18)
  // h23 (plan D6, D8): Rai'el's flaming orb is a construct too ("it"); keyed, so harmless before he registers
  // h25 (plan D6, D17): Dave Prime's one-shot Daves are constructs too ("it"); keyed, so harmless before he registers
  const CONSTRUCTS = { biz: ['biz_hjalmarino', 'biz_spooder'], rael: ['rae_orb_summon'], daveprime: ['dav_davimoto', 'dav_stepdave'] };
  // h25 (plan D6): each construct's own-skill floor (default 2: Biz's robots). Rai'el's orb has ONE skill by design (Scorch);
  // one-shot Daves have no skills of their own: Dave Prime's skill strikes
  const CONSTRUCT_MIN_SKILLS = { rael: 1, daveprime: 0 };
  function fullRoster() { return ALL.every(function (id) { return !!DD.getHero(id); }); }

  // ---- cross-content consistency ---------------------------------------------------------------------------------
  T.suite('integration: cross-content consistency (unlocks, acts, loot, names, hero events)', function (t) {
    if (!fullRoster() || !DD.getEnemy('dungeon_master')) { t.skip('needs every hero and boss file (isolated run)'); return; }
    // V3: the roster is the registry (a 17th, or an 18th, hero breaks no count); every hero below is checked, while ALL
    // stays the pronoun list (the integrator adds a new hero to it once he or she is registered)
    const REAL = realHeroes();
    // DESIGN §3 (v2): every hero is unlocked at the start and rolls initiative with stats.init (−2..+4)
    REAL.forEach(function (id) {
      const h = DD.getHero(id);
      t.eq(JSON.stringify(h.unlock || null), 'null', id + ': no unlock condition (v2)');
      t.ok(typeof h.stats.init === 'number' && h.stats.init >= -2 && h.stats.init <= 4, id + ': stats.init set in −2..+4 (' + h.stats.init + ')');
      const items = vals(DD.defs.items).filter(function (it) { return it.hero === id; });
      t.ok(items.length >= 3, id + ': three or more hero items (' + items.length + ')');
    });
    t.ok(REAL.length >= ALL.length && ALL.every(function (id) { return REAL.indexOf(id) >= 0; }), REAL.length + ' real heroes in the registry, every hero of the pronoun list among them');
    const unlisted = REAL.filter(function (id) { return ALL.indexOf(id) < 0; });
    if (unlisted.length) t.log('registered heroes not yet in the pronoun list ALL (integrator): ' + unlisted.join(', '));
    t.log(REAL.length + ' heroes in the registry (' + ALL.length + ' with the full h25 content): ' + REAL.join(', '));
    vals(DD.defs.items).forEach(function (it) { if (it.hero) t.ok(!!DD.getHero(it.hero), it.id + ': hero item names an existing hero'); });
    const encs = vals(DD.defs.encounters).filter(function (e) { return !isTest(e.id); });
    ['grimble', 'rat_king', 'lichtenstein', 'dr_iris', 'dungeon_master'].forEach(function (b) {
      const e = DD.getEnemy(b);
      t.ok(e && e.tier === 'boss', b + ' is a registered boss');
      t.ok(encs.some(function (en) { return en.kind === 'boss' && (en.enemies || []).some(function (x) { return x.id === b; }); }), b + ' has a boss encounter');
      if (DD.Meta.unlocksForBoss) t.eq(DD.Meta.unlocksForBoss(b).length, 0, b + ' unlocks nobody (v2: everyone starts unlocked)');
    });
    // every encounter's enemies (and waves) exist
    encs.forEach(function (e) {
      (e.enemies || []).forEach(function (x) { t.ok(!!DD.getEnemy(x.id), e.id + ': enemy ' + x.id + ' exists'); });
      (e.reinforcements || []).forEach(function (w) { (w.enemies || []).forEach(function (x) { t.ok(!!DD.getEnemy(x.id), e.id + ': wave enemy ' + x.id + ' exists'); }); });
    });
    // every act of the campaign (1..DD.finalAct()): the regular acts have normal, elite and boss fights (two bosses in
    // acts 1 and 2, the DM alone in act 3); a gauntlet act (V3 act 4) has L doors and one floor boss, L from the registry
    const BOSSES = { 1: ['grimble', 'rat_king'], 2: ['lichtenstein', 'dr_iris'], 3: ['dungeon_master'] };
    for (let act = 1; act <= DD.finalAct(); act++) {
      const of = function (kind) { return encs.filter(function (e) { return e.act === act && e.kind === kind; }); };
      const doors = encs.filter(function (e) { return e.act === act && e.gauntlet; });
      const finales = encs.filter(function (e) { return e.act === act && e.finale; });
      if (doors.length || finales.length) {
        const lanes = doors.map(function (e) { return e.gauntlet.lane; });
        t.ok(doors.length >= 1, 'act ' + act + ': a gauntlet of ' + doors.length + ' doors (' + lanes.join(', ') + ')');
        t.eq(lanes.filter(function (l, i) { return lanes.indexOf(l) === i; }).length, lanes.length, 'act ' + act + ': one door per lane');
        t.eq(finales.length, 1, 'act ' + act + ': one floor boss (finale)');
        t.eq(encs.filter(function (e) { return e.act === act && !e.gauntlet && !e.finale; }).length, 0, 'act ' + act + ': every fight is a door or the finale');
        doors.concat(finales).forEach(function (e) {
          t.ok(e.kind === 'boss' && e.weight === 0, e.id + ': a boss fight with weight 0 (only the gauntlet places it)');
          t.ok(typeof e.shortName === 'string' && e.shortName.length > 0 && e.shortName.length <= 24, e.id + ': a shortName for tight spots');
          if (e.map && e.map.theme) t.ok(!!(DD.Themes && DD.Themes[e.map.theme]), e.id + ': theme "' + e.map.theme + '" exists');
        });
        // L is the registry's: the run map's lanes are exactly these doors (real ones first, at most MAX_LANES)
        if (DD.RunMap && DD.RunMap.gauntletLanes) {
          const reg = DD.RunMap.gauntletLanes(act).map(function (l) { return l.id; }).filter(function (id) { return lanes.indexOf(id) >= 0; });
          t.eq(reg.slice().sort().join(','), lanes.slice().sort().join(','), 'act ' + act + ': the run map\'s gauntlet has the registry\'s ' + lanes.length + ' lanes (L = ' + lanes.length + '; 5 with the full V3 content)');
        }
        finales.forEach(function (e) {
          t.ok((e.enemies || []).some(function (x) { const d = DD.getEnemy(x.id); return d && d.tier === 'boss'; }), e.id + ': the floor boss is a boss-tier unit');
        });
        continue;
      }
      t.ok(of('normal').length >= 6, 'act ' + act + ': 6+ normal encounters (' + of('normal').length + ')');
      t.ok(of('elite').length >= 3, 'act ' + act + ': 3+ elite encounters (' + of('elite').length + ')');
      const bosses = of('boss').map(function (e) { return e.enemies.filter(function (x) { const d = DD.getEnemy(x.id); return d && d.tier === 'boss'; })[0].id; }).sort();
      t.eq(JSON.stringify(bosses), JSON.stringify(BOSSES[act].slice().sort()), 'act ' + act + ': boss lineup');
      of('normal').concat(of('elite'), of('boss')).forEach(function (e) {
        if (e.map && e.map.theme) t.ok(!!(DD.Themes && DD.Themes[e.map.theme]), e.id + ': theme "' + e.map.theme + '" exists');
      });
    }
    // player-facing names: hero/generic/summon skills, items, consumables, Blessings and scars never share a name
    const names = {};
    function add(kind, d, nm) { if (!d || isTest(d.id)) return; const k = norm(nm); (names[k] = names[k] || []).push(kind + ':' + d.id); }
    vals(DD.defs.skills).forEach(function (d) { if (d.owner !== 'enemy') add('skill', d, d.name); });
    vals(DD.defs.items).forEach(function (d) { add('item', d, d.name); });
    vals(DD.defs.consumables).forEach(function (d) { add('consumable', d, d.name); });
    vals(DD.defs.passives || {}).forEach(function (d) { add('passive', d, d.name); });
    vals(DD.defs.scars || {}).forEach(function (d) { add('scar', d, d.name); });
    Object.keys(names).forEach(function (k) { t.ok(names[k].length === 1, 'name "' + k + '" is used once: ' + names[k].join(', ')); });
    // loot: every consumable and generic skill can drop / be learned; every shared item can drop
    vals(DD.defs.consumables).filter(function (d) { return !isTest(d.id); }).forEach(function (d) {
      t.ok(!d.noDrop && (d.weight === undefined || d.weight > 0), d.id + ': can drop (rewards, shops)');
      t.ok(DD.Rewards.price('consumable', d.id) > 0, d.id + ': has a price');
    });
    vals(DD.defs.items).filter(function (d) { return !isTest(d.id); }).forEach(function (d) {
      t.ok(!d.noDrop && (d.weight === undefined || d.weight > 0), d.id + ': can drop (rewards, shops)');
    });
    const generic = vals(DD.defs.skills).filter(function (s) { return s.owner === 'generic' && !isTest(s.id); });
    t.ok(generic.length >= 12, '12+ generic skills (' + generic.length + ')');
    REAL.forEach(function (id) {
      const rh = DD.Combat.makeRunHero({ id: id, level: 1 });
      const learn = DD.Run.learnableFor(rh, { generic: true });
      t.ok(generic.every(function (g) { return learn.indexOf(g.id) >= 0; }), id + ': every generic skill is learnable from a tome');
      const own = DD.Run.learnableFor(rh, { generic: false });
      const pool = DD.getHero(id).skillPool.filter(function (s) { return DD.getHero(id).startingSkills.indexOf(s) < 0; });
      t.ok(pool.every(function (s) { return own.indexOf(s) >= 0; }), id + ': every pool skill is learnable');
    });
    // hero events: each hero has one, and they only name real heroes
    const evs = vals(DD.defs.events).filter(function (e) { return !isTest(e.id); });
    REAL.forEach(function (id) { t.ok(evs.some(function (e) { return e.hero === id; }), id + ': has a hero event'); });
    // V3 landing order (plan §4.12): NARRATIVE lands a new hero's event before the hero's file lands, so a hero the roster
    // is still waiting for is logged, not failed (any other unknown hero id still fails: a typo). Benedick has landed.
    // h19 (plan D5 / D6): the voice owner landed Rasma's, Biz's and Phat Gus's events from day one; all three hero files
    // have registered, so the list is empty again (a future hero's id goes here while his event lands first)
    // h21 (plan D5 / D6): H21-VOICE lands Priscilla's and Master Dorkhai's events before their hero files; the h21
    // integrator emptied this list once both had registered
    // h23 (plan D5 / D6): H23-VOICE lands Deckard's and Rai'el's events before their hero files; the h23 integrator empties this
    // list once both have registered
    // (emptied: both are registered)
    // h25 (plan D5 / D6): H25-VOICE lands Dave Prime's event (ev_dav_gloomy_crypt) before his hero file; the h25 integrator
    // empties this list once he has registered (emptied: he is registered)
    const PENDING_HEROES = [];
    evs.forEach(function (e) {
      if (!e.hero) return;
      if (!DD.getHero(e.hero) && PENDING_HEROES.indexOf(e.hero) >= 0) { t.log(e.id + ': names ' + e.hero + ', whose hero file has not landed yet'); return; }
      t.ok(!!DD.getHero(e.hero), e.id + ': names an existing hero');
    });
    // pronouns (the user's own campaign characters): in every hero's text (barks, blurb, skills, hero items) and the
    // narration, a sentence that names exactly one hero uses that hero's pronouns; a hero's own skill / item text that
    // names nobody refers to its owner
    const named = [], wordsBefore = [], wordsAfter = [];
    ALL.forEach(function (id) {
      const nm = DD.getHero(id).name.split(/\s+/);
      const base = [id.charAt(0).toUpperCase() + id.slice(1), nm[nm.length - 1]];
      // h25 (plan D7): EXTRA_WORDS adds, never replaces (Dave Prime: Daveprime|Prime|Dave)
      const words = base.concat((EXTRA_WORDS[id] || []).filter(function (w) { return base.indexOf(w) < 0; }));
      wordsBefore.push(id + '=' + base.join('|'));
      wordsAfter.push(id + '=' + words.join('|'));
      named.push({ id: id, re: new RegExp('\\b(' + words.join('|') + ')\\b') });
    });
    const changed = wordsAfter.filter(function (w, i) { return w !== wordsBefore[i]; });
    t.eq(changed.join(' ; '), Object.keys(EXTRA_WORDS).filter(function (id) { return ALL.indexOf(id) >= 0; }).map(function (id) { return wordsAfter[ALL.indexOf(id)]; }).join(' ; '),
      'the sweep\'s name words: only the EXTRA_WORDS heroes changed (' + changed.join(' ; ') + ')');
    t.log('sweep name words before (id + last word): ' + wordsBefore.join(', '));
    t.log('sweep name words after (+ EXTRA_WORDS): ' + wordsAfter.join(', '));
    const strings = [];
    function walkStr(o, owner, path, depth) {
      if (o === null || o === undefined || depth > 6) return;
      if (typeof o === 'string') { strings.push({ s: o, owner: owner, path: path }); return; }
      if (typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) { if (!/^(id|icon|sprite|color|tags|owner|hero|kind|skillPool|startingSkills|basic|signature)$/.test(k)) walkStr(o[k], owner, path + '.' + k, depth + 1); });
    }
    ALL.forEach(function (id) {
      const h = DD.getHero(id);
      walkStr({ blurb: h.blurb, epithet: h.epithet, barks: h.barks, role: h.role }, null, id, 0);
      vals(DD.defs.skills).filter(function (s) { return s.owner === id; }).forEach(function (s) {
        walkStr({ name: s.name, flavor: s.flavor }, id, s.id, 0);
        [1, 2, 3].forEach(function (lv) { strings.push({ s: DD.skillDesc(s, lv, null), owner: id, path: s.id + '.desc' }); });
      });
      vals(DD.defs.items).filter(function (it) { return it.hero === id; }).forEach(function (it) { walkStr({ name: it.name, desc: it.desc, flavor: it.flavor }, id, it.id, 0); });
    });
    walkStr(DD.defs.narration, null, 'narration', 0);
    // h21: the pools that live outside the barks (both sides of the Hjalmar exchanges; her master's notes and the
    // goblin-foe lines): a sentence naming exactly one hero keeps that hero's pronouns (no owner: nameless lines skip)
    if (DD.Dorkhai && DD.Dorkhai.HJ) walkStr(DD.Dorkhai.HJ, null, 'DD.Dorkhai.HJ', 0);
    // h23: Rai'el's side of the Pebbles pair (a sentence naming both heroes is skipped by the sweep: hand-read); Deckard's
    // custom pools (doubt, hush, deal, charm ...) live in his barks, which are walked above
    if (DD.Rael && DD.Rael.PEB) walkStr(DD.Rael.PEB, null, 'DD.Rael.PEB', 0);
    if (DD.Priscilla) walkStr({ replies: DD.Priscilla.REPLIES, early: DD.Priscilla.EARLY, fails: DD.Priscilla.FAILS, ps: DD.Priscilla.PS,
      blank: DD.Priscilla.BLANK_NOTE, goblins: DD.Priscilla.GOBLIN_LINES, grimble: DD.Priscilla.GRIMBLE_LINE, bosses: DD.Priscilla.BOSS_NOTES }, null, 'DD.Priscilla', 0);
    // h25 (plan §2.3): both sides of the skeleton-foe exchanges (the foe's line and Dave Prime's reply; nameless lines skip),
    // and his literal log lines (they live in code, not in a pool)
    if (DD.DavePrime && DD.DavePrime.SKEL) walkStr(DD.DavePrime.SKEL, null, 'DD.DavePrime.SKEL', 0);
    if (DD.getHero('daveprime')) {
      walkStr(['Davimoto sheathes the blade and walks away.', 'Stepdave falls apart, apologetically.', 'Davimoto and Stepdave hug Dave Prime on the way out.',
        'Dave Prime messages the Daves. Everyone replies with a thumbs-up.', 'Dave Prime high-fives everyone. Twice.'], 'daveprime', 'daveprime.log', 0);
      vals(DD.defs.summons).filter(function (sd) { return CONSTRUCTS.daveprime.indexOf(sd.id) >= 0; }).forEach(function (sd) { walkStr({ desc: sd.desc }, null, sd.id, 0); });
      ['dav_beaming', 'dav_huddled'].forEach(function (id) { const sd = DD.getStatus(id); if (sd) walkStr({ desc: typeof sd.desc === 'function' ? sd.desc({ stacks: 2, data: {} }) : sd.desc }, 'daveprime', id, 0); });
      const pas = DD.getHero('daveprime').passive;
      walkStr({ name: pas.name, desc: pas.desc, milk: typeof pas.liveDesc === 'function' ? pas.liveDesc({ items: ['dav_milk'] }) : '' }, 'daveprime', 'daveprime.passive', 0);
    }
    const HE =/\b(he|him|his|himself)\b/i, SHE_RE = /\b(she|her|hers|herself)\b/i;
    let checked = 0;
    strings.forEach(function (x) {
      String(x.s).split(/(?<=[.!?…])\s+|\n/).forEach(function (sent) {
        const ids = named.filter(function (n) { return n.re.test(sent); }).map(function (n) { return n.id; });
        const who = ids.length === 1 ? ids[0] : (!ids.length ? x.owner : null);
        if (!who) return;
        checked++;
        t.ok(!(SHE[who] ? HE : SHE_RE).test(sent), x.path + ': pronouns for ' + who + ' (' + (SHE[who] ? 'she/her' : 'he/him') + ') in "' + sent.slice(0, 120) + '"');
      });
    });
    t.ok(checked > 300, 'pronoun sweep saw the heroes\' text (' + checked + ' sentences)');
    // h25 (plan D8): a sentence that names Davimoto or Stepdave carries no he / him / his / she / her at all, wherever it is
    // (the sweep above would read it as about Dave Prime and pass a "his"); every such sentence is listed for the hand read
    const DAVES = /\b(Davimoto|Stepdave)\b/, GENDER_ANY = /\b(he|him|his|himself|she|her|hers|herself)\b/i;
    const daveSents = [];
    strings.forEach(function (x) {
      String(x.s).split(/(?<=[.!?…])\s+|\n/).forEach(function (sent) { if (DAVES.test(sent)) daveSents.push({ path: x.path, s: sent }); });
    });
    if (DD.getHero('daveprime')) {
      t.ok(daveSents.length >= 20, 'D8: ' + daveSents.length + ' sentences name Davimoto or Stepdave');
      daveSents.forEach(function (x) { t.ok(!GENDER_ANY.test(x.s), 'D8 ' + x.path + ': no gendered pronoun beside a Dave in "' + x.s.slice(0, 120) + '"'); });
      t.log('D8 hand read (' + daveSents.length + ' sentences naming a Dave): ' + daveSents.map(function (x) { return x.s; }).join(' || '));
    }
    // h19 (plan D8): the constructs' OWN texts carry no gendered pronoun at all: the summon defs (name, names, desc, barks)
    // and their skills (name, flavor, the desc at levels 1-3). A sentence of their owner's text or the narration that
    // names a construct keeps the owner rule above (Biz he/him: his passive's "who act on his turn" is about Biz)
    const GENDERED = /\b(he|him|his|himself|she|her|hers|herself)\b/i;
    const botBad = [];
    let botTexts = 0;
    Object.keys(CONSTRUCTS).forEach(function (owner) {
      const h = DD.getHero(owner);
      if (!h) { t.log(owner + ': not registered yet (h23: keyed, checked once his hero file lands)'); return; }
      t.eq((h.summons || []).slice().sort().join(','), CONSTRUCTS[owner].slice().sort().join(','), owner + ': his summons are exactly ' + CONSTRUCTS[owner].join(', '));
      CONSTRUCTS[owner].forEach(function (sid) {
        const sd = DD.getSummon(sid);
        if (!t.ok(!!sd, sid + ': a registered summon')) return;
        t.eq(sd.pronoun, 'it', sid + ' (' + (sd.names || [sd.name]).join(', ') + '): pronoun "it" (plan D8)');
        const texts = [];
        const add = function (s, path) { if (typeof s === 'string' && s) texts.push({ s: s, path: path }); };
        add(sd.name, sid + '.name');
        (sd.names || []).forEach(function (n, i) { add(n, sid + '.names[' + i + ']'); });
        add(typeof sd.desc === 'function' ? sd.desc(null) : sd.desc, sid + '.desc');
        Object.keys(sd.barks || {}).forEach(function (k) { [].concat(sd.barks[k] || []).forEach(function (b, i) { add(b, sid + '.barks.' + k + '[' + i + ']'); }); });
        // h23: Rai'el's orb has ONE skill by design (Scorch); Biz's two robots have at least two. h25: the floor is the
        // CONSTRUCT_MIN_SKILLS map (default 2); one-shot Daves have no skills of their own: Dave Prime's skill strikes
        const floor = CONSTRUCT_MIN_SKILLS[owner] !== undefined ? CONSTRUCT_MIN_SKILLS[owner] : 2;
        t.ok((sd.skills || []).length >= floor, sid + ': its own skills, at least ' + floor + ' (' + ((sd.skills || []).join(', ') || 'none') + ')');
        (sd.skills || []).forEach(function (kid) {
          const sk = DD.getSkill(kid);
          if (!t.ok(!!sk, sid + ': its skill ' + kid + ' is registered')) return;
          add(sk.name, kid + '.name');
          add(sk.flavor, kid + '.flavor');
          [1, 2, 3].forEach(function (lv) { add(DD.skillDesc(sk, lv, null), kid + '.desc' + lv); });
        });
        texts.forEach(function (x) { botTexts++; if (GENDERED.test(x.s)) botBad.push(x.path + ': "' + x.s.slice(0, 120) + '"'); });
      });
    });
    t.ok(botTexts >= 40, 'the construct sweep read ' + botTexts + ' texts of Hjalmarino, Spooder and their four skills');
    t.eq(botBad.length, 0, 'no he / him / his / she / her in a construct\'s own text: ' + botBad.slice(0, 8).join(' | '));
    t.ok(!GENDERED.test('*the key winds down*') && GENDERED.test('Spooder curls up his legs.') && GENDERED.test('Hjalmarino bangs her cymbals.'),
      'the construct sweep flags "his" and "her" and passes a pronoun-free bark');
    // narration: no line twice on the same key (several authors share keys like boss_start)
    Object.keys(DD.defs.narration).forEach(function (k) {
      const seen = {};
      DD.defs.narration[k].forEach(function (l) { const n = norm(l); t.ok(!seen[n], k + ': line used twice "' + l + '"'); seen[n] = 1; });
    });
  });

  // ---- core fix: a ×0 multiplier from charm / immunity also cancels flat bonuses -------------------------------------
  T.suite('integration: charm and element immunity also cancel flat damage bonuses (core fix)', function (t) {
    if (!DD.getHero('test_knight') || !DD.getEnemy('test_grunt')) { t.skip('needs tests/fixtures.js'); return; }
    const s = DD.Combat.sandbox({ w: 8, h: 6, seed: 'int-x0', noPlan: true,
      heroes: [{ id: 'test_knight', x: 2, y: 2 }], enemies: [{ id: 'test_grunt', x: 3, y: 2 }, { id: 'test_grunt', x: 4, y: 4 }] });
    const k = s.units.filter(function (u) { return u.defId === 'test_knight'; })[0];
    const foes = s.units.filter(function (u) { return u.defId === 'test_grunt'; });
    k.hooks = { modifyOutgoingDamage: function (d) { d.flat += 3; } };  // like a +3 flat weapon (Whetstone, Lance, …)
    const hp0 = foes[0].hp;
    t.eq(DD.Act.damage(k, foes[0], 5, {}), 8, 'baseline: 5 + 3 flat');
    foes[0].hp = hp0;
    DD.Act.addStatus(k, 'charmed', { turns: 1 }, foes[0]);
    t.eq(DD.Act.damage(k, foes[0], 5, {}), 0, 'charmed: nothing reaches the charmer, flat bonus included');
    t.eq(foes[0].hp, hp0, 'charmer untouched');
    t.ok(DD.Act.damage(k, foes[1], 5, {}) > 0, 'charmed: other foes still take the hit');
    DD.Act.removeStatus(k, 'charmed', { silent: true });
    foes[0].resist = { fire: 0 };
    t.eq(DD.Act.damage(k, foes[0], 5, { element: 'fire' }), 0, 'fire-immune foe: no damage, flat bonus included');
    t.eq(DD.Act.damage(k, foes[0], 5, {}), 8, 'immunity is per element (a physical hit lands)');
    foes[0].hp = hp0;
    // the content idiom "set the exact damage" (mult 0 + flat in a target hook, e.g. the Rat King's flush) still works
    foes[1].hooks = { modifyIncomingDamage: function (d) { d.mult = 0; d.flat = 7; } };
    const hp1 = foes[1].hp;
    t.eq(DD.Act.damage(null, foes[1], 30, { cause: 'fall' }), Math.min(7, hp1), 'a hook can still set an exact amount (mult 0 + flat)');
  });

  // ---- core fix: AutoPlay prices hazards crossed on the way ----------------------------------------------------------
  T.suite('integration: AutoPlay never walks across lava to save a step (core fix)', function (t) {
    if (!DD.getHero('test_knight') || !DD.getEnemy('test_grunt')) { t.skip('needs tests/fixtures.js'); return; }
    // a lava wall at x = 2 with a stone gap at the top; the foe far east: only the lava tile (2,2) leads east this turn
    const s = DD.Combat.sandbox({ w: 12, h: 5, seed: 'int-lava', noPlan: true,
      heroes: [{ id: 'test_knight', x: 0, y: 2 }], enemies: [{ id: 'test_grunt', x: 11, y: 2 }],
      terrain: function (tile) { if (tile.x === 2 && tile.y > 0) tile.t = 'lava'; } });
    const k = s.units.filter(function (u) { return u.kind === 'hero'; })[0];
    const hp0 = k.hp;
    const lavaPath = DD.Combat.reachable(k).get('3,2');
    t.ok(lavaPath && lavaPath.path.some(function (p) { return p.x === 2 && p.y === 2; }), 'premise: the way east crosses the lava');
    let stepped = false;
    k.hooks = { onEnterTile: function (u, tile) { if (!DD.Act.simulating && tile && tile.t === 'lava') stepped = true; } };
    DD.AutoPlay.takeTurn();
    t.ok(!stepped && DD.Grid.tile(k.x, k.y).t !== 'lava', 'AutoPlay never sets foot on the lava (ended on ' + k.x + ',' + k.y + ')');
    t.eq(k.hp, hp0, 'no self-inflicted burns');
    t.ok(k.x > 0 || k.y !== 2, 'it still moved toward the fight');
  });

  // ---- core fix: AutoPlay walks over to downed allies and helps them up ----------------------------------------------
  T.suite('integration: AutoPlay walks over to a downed ally and helps them up (core fix)', function (t) {
    if (!DD.getHero('test_knight') || !DD.getHero('test_cleric') || !DD.getEnemy('test_grunt')) { t.skip('needs tests/fixtures.js'); return; }
    const s = DD.Combat.sandbox({ w: 10, h: 6, seed: 'int-rescue', noPlan: true,
      heroes: [{ id: 'test_knight', x: 5, y: 2 }, { id: 'test_cleric', x: 2, y: 2 }], enemies: [{ id: 'test_grunt', x: 9, y: 5 }] });
    const k = s.units.filter(function (u) { return u.defId === 'test_knight'; })[0];
    const c = s.units.filter(function (u) { return u.defId === 'test_cleric'; })[0];
    c.block = 0;
    DD.Act.damage(null, c, 999, { cause: 'other' });
    t.ok(c.downed, 'premise: the cleric is down, three tiles from the knight');
    t.eq(k.ap, 3, 'premise: the knight has 3 AP (move 1 + Help Up 2)');
    DD.AutoPlay.takeTurn();
    t.ok(!c.downed && c.hp > 0, 'the knight walked over and helped the cleric up (cleric HP ' + c.hp + ')');
    t.eq(Math.abs(k.x - c.x) + Math.abs(k.y - c.y), 1, 'the knight stands next to the cleric');
    // no rescue when Help Up would not be affordable after the walk
    const s2 = DD.Combat.sandbox({ w: 10, h: 6, seed: 'int-rescue2', noPlan: true,
      heroes: [{ id: 'test_knight', x: 5, y: 2 }, { id: 'test_cleric', x: 2, y: 2 }], enemies: [{ id: 'test_grunt', x: 9, y: 5 }] });
    const k2 = s2.units.filter(function (u) { return u.defId === 'test_knight'; })[0];
    const c2 = s2.units.filter(function (u) { return u.defId === 'test_cleric'; })[0];
    c2.block = 0;
    DD.Act.damage(null, c2, 999, { cause: 'other' });
    k2.ap = 2;
    DD.AutoPlay.takeTurn();
    t.ok(c2.downed, 'with 2 AP (walk + no Help Up) it does not waste the turn on a half rescue');
  });

  // ---- core fix: the combat HUD shows the party gold ----------------------------------------------------------------
  T.suite('integration: the combat HUD shows the party gold and follows it live (core fix)', function (t) {
    if (!DD.UI || !DD.UI.screens || !DD.UI.screens.combat || !DD.HUD) { t.skip('combat HUD not loaded'); return; }
    if (!DD.getHero('test_knight') || !DD.getEnemy('test_grunt')) { t.skip('needs tests/fixtures.js'); return; }
    try {
      DD.UI.closeAllModals('test');
      DD.Combat.sandbox({ w: 8, h: 8, seed: 11, theme: 'cellar', gold: 77,
        heroes: [{ id: 'test_knight', x: 1, y: 3 }], enemies: [{ id: 'test_grunt', x: 6, y: 3 }] });
      DD.UI.show('combat');
      const r = DD.HUD.root();
      const g = r && r.querySelector('.hud-hype .hud-gold .hg-val');
      t.ok(!!g, 'gold chip next to the Hype meter');
      t.eq(g && g.textContent, '77', 'shows the party gold');
      DD.Act.gainGold(5); DD.Combat.changed(); // in play the skill's public action emits combat:changed
      t.eq(g && g.textContent, '82', 'follows gold gained mid-fight');
      DD.Act.loseGold(80); DD.Combat.changed();
      t.eq(g && g.textContent, '2', 'follows gold lost mid-fight (Levy, bribes)');
    } finally {
      DD.UI.closeAllModals('test');
      DD.UI.hideTooltip();
      if (DD.UI.current === 'combat') DD.UI.show('title');
    }
  });

  // ---- core fix: the rewards screen narrates a hero written out of the campaign ---------------------------------------
  T.suite('integration: the rewards screen gives a fallen hero the hero_death line (core fix)', function (t) {
    if (!DD.UI || !DD.UI.screens || !DD.UI.screens.rewards) { t.skip('rewards screen not loaded'); return; }
    const deaths = (DD.defs.narration.hero_death || []).slice();
    if (!deaths.length) { t.skip('no hero_death narration registered'); return; }
    const text = function () { const n = DD.UI.root && DD.UI.root.querySelector('.narration .narr-text'); return n ? n.textContent : ''; };
    try {
      DD.UI.show('rewards', { gold: 10, xp: 5, choices: [], kind: 'normal', deaths: [0], downed: [0], next: 'map' });
      t.ok(deaths.indexOf(text()) >= 0, 'a death shows a hero_death line: "' + text() + '"');
      DD.UI.show('rewards', { gold: 10, xp: 5, choices: [], kind: 'normal', deaths: [], next: 'map' });
      t.ok(text().length > 0 && deaths.indexOf(text()) < 0, 'a plain victory keeps the victory line');
      DD.UI.show('rewards', { gold: 10, xp: 5, choices: [], kind: 'normal', deaths: [0], text: 'Custom.', next: 'map' });
      t.eq(text(), 'Custom.', 'an explicit text (bosses, treasure) still wins');
    } finally {
      DD.UI.closeAllModals('test');
      DD.UI.show('title');
    }
    // the run layer writes the line into the rewards data when a hero is written out (third down in a won fight)
    if (!DD.getHero('test_knight') || !DD.Run || !DD.Combat) return;
    const savedUi = DD.Run.useUi, savedMeta = DD.util.deepClone(DD.Meta.data);
    DD.Run.useUi = false;
    try {
      DD.Run.newRun(['test_knight', 'test_mage', 'test_cleric', 'test_rogue'], 'normal', 'int-death');
      const run = DD.Run.state;
      run.party[0].downs = 2;
      const enc = Object.keys(DD.defs.encounters).map(function (k) { return DD.defs.encounters[k]; }).filter(function (e) { return /^test_/.test(e.id) && e.act === 1 && e.kind === 'normal'; })[0];
      t.ok(!!enc && !!DD.Run.startCombat(enc, 'normal'), 'premise: a run fight started');
      const cs = DD.Combat.state;
      const k = cs.units.filter(function (u) { return u.defId === 'test_knight'; })[0];
      k.block = 0;
      DD.Act.damage(null, k, 999, { cause: 'other' });
      t.ok(k.downed, 'premise: the knight (2 downs already) is down');
      DD.Act.endCombat('victory');
      if (DD.FX && DD.FX.flush) DD.FX.flush();
      if (DD.Run.inCombat()) DD.Run.finishCombat('victory', cs);
      const d = DD.Run.rewards();
      t.ok(d && d.deaths.indexOf(0) >= 0 && run.party[0].dead, 'the knight is written out of the campaign');
      t.ok(d && deaths.indexOf(d.text) >= 0, 'the rewards data carries a hero_death line: "' + (d && d.text) + '"');
    } finally {
      DD.Run.useUi = savedUi;
      DD.Run.state = null;
      DD.Storage.remove(DD.Run.SAVE_KEY);
      DD.Meta.data = savedMeta;
      DD.Meta.save();
      if (DD.FX && DD.FX.reset) DD.FX.reset();
    }
  });

  // ---- core fix: a lost objective with heroes standing is a lost fight, not a campaign-ending TPK ----------------------
  T.suite('integration: losing a protect objective loses the fight, not the campaign (core fix)', function (t) {
    if (!DD.getHero('test_knight') || !DD.getEncounter('test_a2_keg') || !DD.Run) { t.skip('needs tests/fixtures.js'); return; }
    const savedUi = DD.Run.useUi, savedMeta = DD.util.deepClone(DD.Meta.data);
    DD.Run.useUi = false;
    try {
      DD.Run.newRun(['test_knight', 'test_mage', 'test_cleric', 'test_rogue'], 'normal', 'int-protect');
      const run = DD.Run.state;
      const gold0 = run.gold;
      const node = DD.Run.availableNodes()[0];
      run.nodeId = node.id;
      t.ok(!!DD.Run.startCombat('test_a2_keg', 'normal', { nodeId: node.id }), 'premise: a protect fight started');
      const cs = DD.Combat.state;
      const keg = cs.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'keg'; })[0];
      t.ok(!!keg, 'premise: the keg is on the map');
      DD.Act.damageObject(null, keg.x, keg.y, 999);
      DD.Combat.checkEnd();
      if (DD.FX && DD.FX.flush) DD.FX.flush();
      t.eq(cs.result, 'defeat', 'the keg broke: the fight is lost');
      if (DD.Run.inCombat()) DD.Run.finishCombat(cs.result, cs);
      t.ok(!run.over, 'the campaign goes on (the party is alive)');
      const d = DD.Run.rewards();
      // v2: no XP any more; a lost fight grants no rotation level-up either
      t.ok(d && d.kind === 'failed' && d.choices.length === 0 && d.gold === 0 && !(d.levelUps && d.levelUps.length), 'an "Objective Failed" step with no loot, gold or level-up');
      t.eq(run.gold, gold0, 'no gold paid');
      t.ok(run.map.nodes[node.id].done && run.map.nodes[node.id].result === 'defeat', 'the node is done (lost)');
      DD.Run.skipRewards();
      DD.Run.next();
      t.ok(!run.over && DD.Run.availableNodes().length > 0, 'the map continues');
      // a lost boss fight still ends the run, even with heroes standing
      DD.Run.startCombat('test_a1_boss', 'boss');
      const bs = DD.Combat.state;
      DD.Act.endCombat('defeat');
      if (DD.FX && DD.FX.flush) DD.FX.flush();
      if (DD.Run.inCombat()) DD.Run.finishCombat('defeat', bs);
      t.eq(run.over, 'defeat', 'a lost boss fight is still game over');
    } finally {
      DD.Run.useUi = savedUi;
      DD.Run.state = null;
      DD.Storage.remove(DD.Run.SAVE_KEY);
      DD.Meta.data = savedMeta;
      DD.Meta.save();
      if (DD.FX && DD.FX.reset) DD.FX.reset();
    }
  });

  T.suite('integration: the HUD hands a lost objective to the "Objective Failed" rewards step (core fix)', async function (t) {
    if (!DD.UI || !DD.UI.screens || !DD.UI.screens.combat || !DD.HUD || !DD.getHero('test_knight') || !DD.Run) { t.skip('needs the HUD and tests/fixtures.js'); return; }
    const useUi = DD.Run.useUi, meta = DD.util.deepClone(DD.Meta.data);
    const s = DD.UI.settings(), unlock = s.unlockAll;
    try {
      DD.Run.useUi = true;
      s.unlockAll = true;
      DD.Run.newRun(['test_knight', 'test_mage', 'test_cleric', 'test_rogue'], 'normal', 778);
      s.unlockAll = unlock;
      DD.Run.startCombat('test_a1_normal', 'normal');
      t.eq(DD.UI.current, 'combat', 'premise: the HUD runs the fight');
      DD.Combat.finish('defeat');   // heroes standing: what a broken keg looks like to the HUD
      for (let i = 0; i < 4 && DD.UI.current === 'combat'; i++) await new Promise(function (r) { setTimeout(r, 5); });
      t.eq(DD.UI.current, 'rewards', 'the HUD hands off to the rewards screen, not game over');
      t.ok(!DD.Run.state.over && DD.Run.rewards() && DD.Run.rewards().kind === 'failed', 'the run goes on with an Objective Failed step');
    } finally {
      s.unlockAll = unlock;
      DD.Run.useUi = useUi;
      DD.Run.state = null;
      DD.Storage.remove(DD.Run.SAVE_KEY || 'run');
      DD.Meta.data = meta;
      if (DD.Meta.save) DD.Meta.save();
      DD.UI.closeAllModals('test');
      DD.UI.show('title');
    }
  });

  // ---- core fix (v2 integrator): screens owned by META-UI / RUN no longer talk about locks or telegraphs ------------
  T.suite('integration: v2 screens have no unlock cheat, unlock progress or telegraph talk (core fix)', function (t) {
    const UI = DD.UI;
    if (!UI || !UI.screens || !UI.screens.settings || !UI.screens.gameover || !UI.screens.title || !fullRoster()) { t.skip('needs the UI and every hero file'); return; }
    const V1 = /(?<!Nobody )telegraph|red tiles|what (?:it|they) will do|Unused AP turns into Block|Unlock every hero|Heroes unlocked|🔒 Next|Unlock more heroes|unlocked hero|Delete unlocks|all unlocks/i;
    function screenText() { const s = UI.root.querySelector('.ui-screens'); return s ? s.textContent : ''; }
    try {
      UI.init();
      t.tryRun('settings', function () { UI.show('settings'); });
      t.ok(/Reset progress/i.test(screenText()), 'premise: the settings screen is up');
      t.ok(!V1.test(screenText()), 'settings: no unlock cheat (every hero starts unlocked)');
      t.tryRun('game over', function () { UI.show('gameover', { summary: { result: 'defeat', act: 1, party: [], stats: {} } }); });
      t.ok(!/Heroes unlocked|🔒/.test(screenText()), 'game over: no unlock progress bar');
      for (let i = 0; i < 6; i++) {
        t.tryRun('title ' + i, function () { UI.show('title'); });
        t.ok(!V1.test(screenText()), 'title ' + i + ': tagline and tip are v2 ("' + screenText().replace(/\s+/g, ' ').slice(0, 90) + '…")');
      }
    } finally {
      UI.show('title');
    }
  });

  // ---- whole campaigns ------------------------------------------------------------------------------------------------
  /**
   * Play one whole run headlessly (random nodes, sensible picks), every fight by AutoPlay. Returns a report. V3:
   * opts.startAct fast-forwards the fresh run there (DD.Run.startAtAct, level opts.level); the report also lists the
   * acts entered, the twist (an act clear with twist: true) and the doors fought in order.
   */
  function playCampaign(seed, party, opts) {
    opts = opts || {};
    const r = DD.RNG('int-camp:' + seed);
    const rep = { fights: 0, capped: [], errors: [], steps: 0, bosses: [], log: [], acts: [], twist: false, doors: [] };
    const S = function () { return DD.Run.state; };
    DD.Run.newRun(party, 'normal', 'int-camp' + seed);
    if (opts.startAct) DD.Run.startAtAct(opts.startAct, { level: opts.level || 5, gear: 'auto', noShow: true });
    function levels() {
      for (let g = 0; g < 200; g++) {
        const q = DD.Run.levelQueue();
        if (q.length) {
          const ch = DD.Run.levelUpChoices(q[0]);
          if (!ch.length) return;
          const c = ch.filter(function (x) { return x.type === 'upgrade'; })[0] || ch[0];
          let res = DD.Run.applyLevelChoice(q[0], c);
          if (!res.ok && res.needsReplace) res = DD.Run.applyLevelChoice(q[0], c, -1);
          if (!res.ok) { rep.errors.push('level choice refused: ' + res.reason); return; }
          continue;
        }
        const l = DD.Run.pendingLearns();
        if (l.length) { DD.Run.resolveLearn(l[0].index, -1); continue; }
        return;
      }
    }
    while (S() && !S().over && rep.steps++ < 250) {
      levels();
      if (rep.acts.indexOf(S().act) < 0) rep.acts.push(S().act);
      const avail = DD.Run.availableNodes();
      if (!avail.length) { rep.errors.push('no reachable node in act ' + S().act); break; }
      DD.Run.travel(r.pick(avail).id);
      for (let g = 0; g < 16 && S() && !S().over && S().pending; g++) {
        const p = S().pending;
        if (p.type === 'combat') {
          const cs = DD.Combat.state;
          if (p.data.kind === 'boss') rep.bosses.push(p.data.encounterId);
          if (p.data.lane) rep.doors.push(p.data.lane);
          rep.fights++;
          const enc0 = p.data.encounterId, kind0 = p.data.kind;
          DD.AutoPlay.runBattle(40);
          if (DD.FX && DD.FX.flush) DD.FX.flush();
          if (DD.Run.inCombat()) { rep.capped.push(p.data.encounterId); DD.Run.finishCombat('defeat', cs); }
          rep.log.push(kind0.charAt(0) + ':' + enc0 + (cs.result === 'victory' ? '' : '!') + ':' + cs.round);
        } else if (p.type === 'rewards') {
          const d = p.data;
          if (d.actClear && d.actClear.twist) rep.twist = true;
          let took = false;
          for (let i = 0; i < d.choices.length && !took; i++) took = DD.Run.takeReward(i, { replaceIdx: -1 }).ok;
          if (!took) DD.Run.skipRewards();
          DD.Run.next();
        } else if (p.type === 'event') {
          const ev = DD.Run.currentEvent();
          const open = ev ? ev.choices.filter(function (c) { return !c.disabled; }) : [];
          if (open.length && !ev.resolved) DD.Run.chooseEventOption(r.pick(open).index);
          DD.Run.next();
        } else if (p.type === 'tavern') {
          DD.Run.tavernRest();
          DD.Run.next();
        } else DD.Run.next();
      }
      const s = S();
      if (s) s.party.forEach(function (h, i) {
        if (h.skills.length > 4) rep.errors.push('hero ' + i + ' socketed ' + h.skills.length + ' skills');
        if (!h.dead && (h.hp < 0 || h.hp > DD.Run.heroStats(h).maxHp)) rep.errors.push('hero ' + i + ' HP ' + h.hp);
      });
    }
    rep.over = S() ? S().over : null;
    rep.act = S() ? S().act : 0;
    rep.cleared = S() ? S().stats.actsCleared || 0 : 0;
    rep.summary = S() ? S().summary || null : null;
    rep.stats = S() ? DD.util.deepClone(S().stats) : {};
    rep.map = S() && S().map ? { shape: S().map.shape, rows: S().map.rows, lanes: (S().map.lanes || []).map(function (l) { return l.id; }) } : null;
    return rep;
  }

  // ---- v2 requests (Nov 3, user): barrels, heals on the downed, the turning map — across every content file ----------
  T.suite('integration: v2 requests — exploding objects are volatile, aimed heals get the downed up, no screen-direction words', function (t) {
    if (!fullRoster() || !DD.getEnemy('test_grunt')) { t.skip('needs every hero file and tests/fixtures.js (isolated run)'); return; }
    // 1. an object that explodes when destroyed says so (volatile): any hero's single-target damage skill can set it off
    vals(DD.defs.objects).forEach(function (o) {
      if (isTest(o.id) || typeof o.onDestroyed !== 'function' || !/\bexplode\s*\(/.test(String(o.onDestroyed))) return;
      t.ok(o.volatile === true, o.id + ': it explodes when destroyed, so it is volatile');
    });
    // 2. every single-target heal a hero can aim at a downed ally gets them back up (no early return on the downed)
    const Tg = DD.Targeting;
    function standIn(def) {
      const h = DD.getHero(def.owner);
      return { id: 'standin', kind: 'hero', side: 'hero', dead: false, flags: {}, statuses: [], basic: h ? { id: h.basic, level: 1 } : null };
    }
    const heals = vals(DD.defs.skills).filter(function (d) { return !isTest(d.id) && d.owner !== 'enemy'; })
      .concat(vals(DD.defs.consumables).filter(function (d) { return !isTest(d.id); }))
      .filter(function (d) { return Tg.revivesWith(standIn(d), d); });
    let up = 0;
    heals.forEach(function (d) {
      const cons = DD.getConsumable(d.id) === d;
      const owner = DD.getHero(d.owner) ? d.owner : 'marwyn';
      const mate = owner === 'slate' ? 'marwyn' : 'slate';
      const s = DD.Combat.sandbox({ w: 9, h: 9, seed: 'int-up:' + d.id, noPlan: true,
        heroes: [{ id: owner, x: 4, y: 4, level: 3, skills: [] }, { id: mate, x: 5, y: 4, level: 3, skills: [] }],
        enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
      const u = s.units.filter(function (x) { return x.kind === 'hero' && x.defId === owner; })[0];
      const ally = s.units.filter(function (x) { return x.kind === 'hero' && x.defId === mate; })[0];
      let ref;
      // the top level (some heals mend the downed only from a later level: Temper III)
      if (cons) { s.consumables = [d.id]; ref = d; } else { ref = DD.Act.makeSlot(d.id, Array.isArray(d.levels) ? d.levels.length : 1); u.skills = [ref]; }
      DD.Act.kill(ally, null);
      const at = Tg.validTargets(u, ref).filter(function (p) { return p.x === ally.x && p.y === ally.y; })[0];
      if (!t.ok(!!at && at.revive === true, d.id + ': a downed adjacent ally is a target (revive)')) return;
      const why = cons ? DD.Combat.canUseConsumable(u, 0) : DD.Combat.canUse(u, ref);
      if (why !== true) { t.log(d.id + ': not usable in this arena (' + why + ')'); return; }
      const pv = Tg.preview(u, ref, at), e = pv && pv.perUnit[ally.id], exact = !!pv && !pv.uncertain;
      const ok = cons ? DD.Combat.useConsumable(u, 0, ally.x, ally.y) : DD.Combat.useSkill(u, ref, ally.x, ally.y);
      t.ok(ok && !ally.downed && ally.hp >= 1 && (!exact || (!!e && e.revived && e.heal === ally.hp)),
        d.id + ': aimed at a downed ally, it gets them up with the HP its preview promised (' + ally.hp + ' HP, preview ' + JSON.stringify(e) + ')');
      if (!ally.downed) up++;
    });
    t.ok(up >= 9, up + ' of ' + heals.length + ' revive-capable heals got a downed ally up: ' + heals.map(function (d) { return d.id; }).join(', '));
    // 3. the map turns now: no player text names a grid direction by where it sits on the screen
    const SCREEN = /\b(?:top|bottom)[- ](?:left|right)\b|\b(?:up|down) the screen\b|\btoward the (?:top|bottom)\b|\bscreen[- ](?:left|right)\b/i;
    const texts = [];
    function add(id, s) { if (typeof s === 'string') texts.push([id, s]); }
    vals(DD.defs.skills).forEach(function (d) {
      const n = Array.isArray(d.levels) && d.levels.length ? d.levels.length : 1;
      for (let lv = 1; lv <= n; lv++) add(d.id, DD.skillDesc(d, lv, null));
    });
    ['items', 'consumables', 'statuses', 'objects', 'surfaces', 'terrain', 'enemies', 'summons', 'heroes', 'scars', 'passives'].forEach(function (k) {
      vals(DD.defs[k]).forEach(function (d) {
        add(d.id, d.desc);
        if (d.passive) add(d.id + ' passive', d.passive.desc);
        // Blessings: desc(L) per level (the only function descs here; skills went through DD.skillDesc above)
        if (k === 'passives' && typeof d.desc === 'function' && Array.isArray(d.levels)) d.levels.forEach(function (L, i) { add(d.id + ' L' + (i + 1), d.desc(L)); });
      });
    });
    vals(DD.defs.events).forEach(function (ev) {
      add(ev.id, ev.text);
      (ev.choices || []).forEach(function (c, i) { add(ev.id + ' choice ' + i, c.label); add(ev.id + ' hint ' + i, c.hint); });
    });
    Object.keys(DD.defs.narration).forEach(function (k) { (DD.defs.narration[k] || []).forEach(function (l) { add('narration ' + k, l); }); });
    if (DD.WildMagic && DD.WildMagic.list) DD.WildMagic.list().forEach(function (w) { add(w.id, w.text); add(w.id + ' quip', w.quip); });
    const bad = texts.filter(function (x) { return SCREEN.test(x[1]); });
    t.eq(bad.map(function (x) { return x[0] + ': "' + x[1] + '"'; }).join(' | '), '', 'no screen-direction words in ' + texts.length + ' player texts');
    t.ok(/south/.test(DD.WildMagic.get('wm_continental_drift').text) && /compass/.test(DD.WildMagic.get('wm_continental_drift').text),
      'Continental Drift says south by the compass, not by the screen');
    // 4. Smite (Wrong Address) electrifies the water its target stands in: a flying target stands in none
    [false, true].forEach(function (fly) {
      const s = DD.Combat.sandbox({ w: 7, h: 5, seed: 'int-smite', noPlan: true,
        heroes: [{ id: 'test_knight', x: 0, y: 0 }, { id: 'test_mage', x: 3, y: 2 }], enemies: [{ id: 'test_grunt', x: 2, y: 2 }],
        terrain: function (tl) { if (tl.y === 2 && tl.x >= 1 && tl.x <= 4) tl.t = 'water'; } });
      const g = s.units.filter(function (u) { return u.defId === 'test_grunt'; })[0];
      const m = s.units.filter(function (u) { return u.defId === 'test_mage'; })[0];
      g.flags.flying = fly;
      DD.Combat._action(function () { DD.WildMagic.apply('wm_smite', s.units[0], { source: 'test' }); });
      t.ok(g.hp < g.maxHp, 'Smite: the ' + (fly ? 'flying' : 'wading') + ' grunt is struck');
      t.eq(DD.Act.hasStatus(m, 'stun'), !fly, 'Smite: the mage in the same pool is ' + (fly ? 'not shocked (a flyer stands in no water)' : 'shocked'));
    });
  });

  // ---- rules run (Nov 6, user: "objects should be targetable to break them") — across every content file ----------
  // The core objects (js/data/terrain.js) are the engine's; everything else with HP was placed by a content author.
  const CORE_OBJECTS = ['crate', 'barrel', 'barrel_explosive', 'keg', 'pillar', 'rock', 'tree', 'dead_tree', 'bush', 'mushroom',
    'gravestone', 'coffin', 'statue', 'bookshelf', 'candles', 'd20', 'soda_can', 'pencil', 'gold_pile', 'bones', 'fence', 'pipe',
    'totem', 'spikes', 'pressure_plate', 'lever', 'valve', 'mirror', 'chest', 'fountain', 'brazier'];
  T.suite('integration: rules run — every breakable content object decides targetable, its desc says so, and the party\'s aim agrees', function (t) {
    if (!fullRoster() || !DD.getEnemy('dungeon_master') || !DD.getHero('test_mage')) { t.skip('needs every content file and tests/fixtures.js (isolated run)'); return; }
    const Tg = DD.Targeting;
    const own = vals(DD.defs.objects).filter(function (o) { return !isTest(o.id) && CORE_OBJECTS.indexOf(o.id) < 0; });
    const breakables = own.filter(function (o) { return Number(o.hp) > 0; });
    t.ok(breakables.length >= 10, breakables.length + ' breakable content objects: ' + breakables.map(function (o) { return o.id; }).join(', '));
    const targets = [], optOuts = [];
    breakables.forEach(function (o) {
      const desc = String(o.desc || '');
      if (o.volatile) {
        // the barrel rule (Nov 5): aimed at, it goes off; nothing to decide
        t.ok(/explode/i.test(desc), o.id + ': volatile, and its desc says it explodes');
        return;
      }
      if (!t.ok(o.targetable === true || o.targetable === false, o.id + ': states its targetable decision (' + o.targetable + ')')) return;
      t.ok(new RegExp('\\b' + o.hp + ' HP\\b').test(desc), o.id + ': its desc gives its ' + o.hp + ' HP');
      if (o.targetable) t.ok(/any single-target damage skill can break it/i.test(desc), o.id + ': its desc says any single-target damage skill can break it (D1)');
      else t.ok(/can't be aimed|never aimed|never aim/i.test(desc), o.id + ': its desc says attacks are never aimed at it');
      (o.targetable ? targets : optOuts).push(o.id);
      // in play: the test mage's 4-damage bolt (range 1-5), from next to it and from 3 tiles away
      [1, 3].forEach(function (d) {
        const s = DD.Combat.sandbox({ w: 7, h: 5, seed: 'int-break:' + o.id + ':' + d, noPlan: true,
          heroes: [{ id: 'test_mage', x: 0, y: 2 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
        const m = s.units.filter(function (u) { return u.defId === 'test_mage'; })[0];
        const label = o.id + ' ' + d + ' tile' + (d === 1 ? '' : 's') + ' away';
        if (!t.ok(!!DD.Act.placeObject(d, 2, o.id), label + ': placed')) return;
        const q = Tg.validTargets(m, m.basic).filter(function (p) { return p.x === d && p.y === 2; })[0];
        if (!o.targetable) { t.ok(!q, label + ': no target for the party (' + JSON.stringify(q || null) + ')'); return; }
        if (!t.ok(!!q && q.obj === o.id && q.dmg === 4 && q.breaks === (o.hp <= 4), label + ': a breakable target for the bolt\'s 4 (' + JSON.stringify(q || null) + ')')) return;
        const pv = Tg.preview(m, m.basic, q);
        const left = Math.max(0, o.hp - 4);
        t.ok(!!pv && !!pv.breaks && pv.breaks.left === left && pv.breaks.text.indexOf('Break: ' + o.name) === 0,
          label + ': the preview reads "' + (pv && pv.breaks && pv.breaks.text) + '"');
        if (d !== 3) return;
        const hit = DD.Combat.useSkill(m, m.basic, d, 2);
        const after = DD.Grid.tile(d, 2).obj;
        t.ok(!!hit && (left > 0 ? !!after && after.id === o.id && after.hp === left : !after || after.id !== o.id),
          label + ': the bolt does what the preview said (' + (after && after.id === o.id ? after.hp + ' HP left' : 'broken') + ')');
      });
    });
    t.log('content objects the party can aim at: ' + targets.join(', ') + ' · opted out: ' + optOuts.join(', '));
    // the decisions that make the puzzles: the DM's screen and the objects the party protects are no targets; the
    // destroy objectives and the Lich's shelves are
    ['dm_screen_panel', 'a2_coffee_machine', 'a3_snack_bowl'].forEach(function (id) { t.ok(optOuts.indexOf(id) >= 0, id + ' is opted out'); });
    ['a1_strike_fund', 'a2_chafing_dish', 'lich_shelf', 'grim_cabinet', 'a2_bone_pile'].forEach(function (id) { t.ok(targets.indexOf(id) >= 0, id + ' is a target'); });
  });

  T.suite('integration: whole campaigns with real heroes under AutoPlay (smoke)', function (t) {
    if (!fullRoster() || !DD.getEnemy('dungeon_master')) { t.skip('needs every hero and boss file (isolated run)'); return; }
    const savedUi = DD.Run.useUi, savedMeta = DD.util.deepClone(DD.Meta.data);
    DD.Run.useUi = false;
    try {
      const n = t.n || 2;
      for (let seed = 0; seed < n; seed++) {
        DD.Meta.reset(false);
        const party = DD.RNG('int-party:' + seed).shuffle(realHeroes()).slice(0, 4);
        t.ok(party.every(DD.Meta.isUnlocked), 'seed ' + seed + ': a fresh profile has every hero unlocked (v2)');
        const rep = t.tryRun('campaign ' + seed, function () { return playCampaign(seed, party); }) || { errors: ['threw'], capped: [] };
        t.eq(rep.errors.length, 0, 'seed ' + seed + ': no invariant violations ' + JSON.stringify(rep.errors.slice(0, 3)));
        t.ok(rep.over === 'victory' || rep.over === 'defeat', 'seed ' + seed + ': the run ends (' + rep.over + ' in act ' + rep.act + ')');
        // v2 is hard ("hard but fair") and this smoke picks nodes at random (elites at level 1 too): a run can end in act 1
        t.ok(rep.fights >= 2, 'seed ' + seed + ': real fights were played (' + rep.fights + ')');
        t.eq(rep.capped.length, 0, 'seed ' + seed + ': every fight finished under 40 rounds ' + JSON.stringify(rep.capped));
        if (rep.over === 'victory') t.eq(rep.cleared, DD.finalAct(), 'seed ' + seed + ': all ' + DD.finalAct() + ' acts cleared');
        t.log('seed ' + seed + ' [' + party.join(',') + ']: ' + rep.over + ' · act ' + rep.act + ' · ' + rep.fights + ' fights · ' + rep.log.join(' '));
      }
    } finally {
      DD.Run.useUi = savedUi;
      DD.Run.state = null;
      DD.Storage.remove(DD.Run.SAVE_KEY);
      DD.Meta.data = savedMeta;
      DD.Meta.save();
      if (DD.FX && DD.FX.reset) DD.FX.reset();
    }
  });

  // =====================================================================================================================
  // V3: act 4 "Under the Table" and the 17th hero (plan .tmp/v3/design.md §8.4 "Integrator")
  // =====================================================================================================================
  const A4_PREFIX = /^(gard_|lg_|gal_|cov_|svam_|rap_)/;
  /** The real act-4 encounters (doors and the finale), or [] before the act-4 content lands. */
  function act4Encounters() {
    return vals(DD.defs.encounters).filter(function (e) { return !isTest(e.id) && (e.gauntlet || e.finale); });
  }
  /** The act the gauntlet lives in (the act of the real act-4 content), or 0. */
  function gauntletAct() { const e = act4Encounters()[0]; return e ? e.act : 0; }
  /** Run fn with the campaign knob at `acts` (try / finally: the knob is restored even if fn throws). */
  function withActs(acts, fn) {
    const snap = DD.Balance.snapshot();
    try {
      DD.Balance.campaign.acts = acts;
      return fn();
    } finally { DD.Balance.restore(snap); }
  }
  /** A headless run lab: no UI, instant FX, Meta and the save restored afterwards. */
  function runLab(fn) {
    const savedUi = DD.Run.useUi, savedInstant = DD.FX.instant, savedMeta = DD.util.deepClone(DD.Meta.data);
    DD.Run.useUi = false;
    DD.FX.instant = true;
    try {
      return fn();
    } finally {
      DD.Run.useUi = savedUi;
      DD.FX.instant = savedInstant;
      DD.Run.state = null;
      DD.Storage.remove(DD.Run.SAVE_KEY);
      DD.Meta.data = savedMeta;
      DD.Meta.save();
      if (DD.FX && DD.FX.reset) DD.FX.reset();
    }
  }
  /** Travel to the current act's boss node and start that fight (the node before it gets a link to it). */
  function toBoss() {
    const s = DD.Run.state, boss = s.map.nodes[s.map.boss], before = s.map.layout[boss.row - 1][0];
    s.nodeId = before;
    s.map.nodes[before].links = [boss.id];
    return DD.Run.travel(boss.id);
  }
  function winFight() {
    DD.Act.endCombat('victory');
    if (DD.FX.flush) DD.FX.flush();
    if (DD.Run.inCombat()) DD.Run.finishCombat('victory', DD.Combat.state);
  }

  T.suite('integration: V3 — "I, SVAMMIEL, CONTROL ALL" plays on the act-3 boss\'s board with the gauntlet on, never without it', function (t) {
    const A4 = gauntletAct();
    if (!A4 || !fullRoster() || !DD.getCameo || !DD.getCameo('svammiel') || !DD.Run.startAtAct) { t.skip('needs every hero, the act-4 content and Svammiel\'s cameo (isolated run)'); return; }
    const party = realHeroes().slice(0, 4);
    const LINE = 'I, SVAMMIEL, CONTROL ALL';
    runLab(function () {
      [A4 - 1, A4].forEach(function (acts) {
        withActs(acts, function () {
          DD.Meta.reset(false);
          DD.Run.newRun(party, 'normal', 'int-twist-' + acts);
          DD.Run.startAtAct(A4 - 1, { level: 5, noShow: true });
          t.ok(toBoss(), 'acts ' + acts + ': the act-' + (A4 - 1) + ' boss fight starts');
          const cs = DD.Combat.state;
          t.ok((cs.encounter.enemies || []).some(function (x) { return x.id === 'dungeon_master'; }), 'acts ' + acts + ': it is the Dungeon Master (' + cs.encounter.id + ')');
          winFight();
          const said = cs.log.filter(function (l) { return String(l.text).indexOf(LINE) >= 0; });
          const run = DD.Run.state;
          if (acts < A4) {
            t.eq(said.length, 0, 'acts ' + acts + ': no "' + LINE + '" in his victory log');
            t.eq(run.over, 'victory', 'acts ' + acts + ': he ends the campaign');
            t.ok(!DD.Meta.isSeen('bosses', 'svammiel'), 'acts ' + acts + ': the spoiler gate stays shut');
          } else {
            t.ok(said.length >= 1 && said.some(function (l) { return l.cls === 'cameo' && l.speaker === 'Svammiel'; }), 'acts ' + acts + ': Svammiel says it on the DM\'s board (' + (said[0] && said[0].text) + ')');
            t.ok(!run.over && run.act === A4 && run.map.shape === 'gauntlet', 'acts ' + acts + ': the campaign goes on into the gauntlet (act ' + run.act + ', ' + run.map.shape + ')');
            const d = DD.Run.rewards();
            t.ok(!!d && !!d.actClear && d.actClear.twist === true, 'acts ' + acts + ': his loot comes with the twist act clear');
          }
        });
      });
    });
  });

  T.suite('integration: V3 — the DM\'s cameo pool never picks an act-4 enemy', function (t) {
    if (!DD.BossDM || typeof DD.BossDM.cameoPool !== 'function' || !gauntletAct()) { t.skip('needs dm.js and the act-4 content (isolated run)'); return; }
    const A4 = gauntletAct();
    const act4 = vals(DD.defs.enemies).filter(function (e) { return e.act >= A4; });
    t.ok(act4.some(function (e) { return e.tier === 'minion' && Array.isArray(e.skills) && e.skills.length && e.sprite; }),
      'premise: the act-4 content has minions the pool would otherwise take (' + act4.filter(function (e) { return e.tier === 'minion'; }).map(function (e) { return e.id; }).join(', ') + ')');
    [A4 - 1, A4].forEach(function (acts) {
      withActs(acts, function () {
        const pool = DD.BossDM.cameoPool();
        const ids = [];
        Object.keys(pool).forEach(function (a) { (pool[a] || []).forEach(function (id) { ids.push(id); }); });
        const bad = ids.filter(function (id) { const e = DD.getEnemy(id); return !e || e.act >= A4 || A4_PREFIX.test(id); });
        t.ok(ids.length > 0, 'acts ' + acts + ': the pool has ' + ids.length + ' enemies');
        t.eq(bad.join(','), '', 'acts ' + acts + ': none of them is an act-4 enemy');
        t.ok(Object.keys(pool).every(function (a) { return +a < A4; }), 'acts ' + acts + ': the pool lists acts ' + Object.keys(pool).join(', ') + ' only');
      });
    });
  });

  /**
   * The act-4 pronoun sweep (plan §0.2, §8.4): in every act-4 bark, desc, narration line, cameo line, event and line bank,
   * a sentence that names exactly one character (an act-4 villain, the DM or a hero) uses only that character's
   * pronouns; a sentence that names nobody in an enemy's own text (its barks, passive, desc, intro, its skills' descs)
   * uses that enemy's. Svammiel, Galbraith, Kelek, Warduke, Zarak, Zargash, Billy Bleatz, Lil' Kid, DJ Turnip, Ursa Verse
   * and the DM he; Skylla, the three hags (and Baba Yaga) she; the Gardener it. A speaker tag ("DM (whispering): ") is
   * not the sentence's subject and is dropped first.
   */
  T.suite('integration: V3 — pronoun sweep across every act-4 bark, desc, narration, cameo line and event', function (t) {
    const A4 = gauntletAct();
    if (!A4 || !fullRoster()) { t.skip('needs every hero and the act-4 content (isolated run)'); return; }
    const VILLAINS = [
      { id: 'svammiel', p: 'he', re: /\bSvamm(?:iel|y)\b/ },
      { id: 'gardener', p: 'it', re: /\bGardener\b/ },
      { id: 'kelek', p: 'he', re: /\bKelek\b/ },
      { id: 'warduke', p: 'he', re: /\bWarduke\b/ },
      { id: 'zarak', p: 'he', re: /\bZarak\b/ },
      { id: 'zargash', p: 'he', re: /\bZargash\b/ },
      { id: 'skylla', p: 'she', re: /\bSkylla\b/ },
      { id: 'galbraith', p: 'he', re: /\bGalbraith\b/ },
      { id: 'granny', p: 'she', re: /\b(?:Granny|Gristle)\b/ },
      { id: 'brine', p: 'she', re: /\bBrine\b/ },
      { id: 'mildred', p: 'she', re: /\bMildred\b/ },
      { id: 'billy', p: 'he', re: /\b(?:Billy|Bleatz)\b/ },
      { id: 'kid', p: 'he', re: /\bLil'? Kid\b/ },
      { id: 'turnip', p: 'he', re: /\bDJ Turnip\b|\bTurnip\b(?! the Bass)/ },
      { id: 'ursa', p: 'he', re: /\bUrsa\b|Paw-et Laureate/ },
      { id: 'dm', p: 'he', re: /\bDM\b|Dungeon Master/ },
      { id: 'baba', p: 'she', re: /\bBaba(?: Yaga)?\b/ },
      // named in the League's lines, with no pronoun given by the user: a sentence naming him is not checked
      { id: 'ringlerun', p: null, re: /\bRinglerun\b/ },
    ];
    const chars = VILLAINS.slice();
    realHeroes().forEach(function (id) {
      const nm = DD.getHero(id).name.split(/\s+/);
      chars.push({ id: id, p: SHE[id] ? 'she' : 'he', re: new RegExp('\\b(' + id.charAt(0).toUpperCase() + id.slice(1) + '|' + nm[nm.length - 1] + ')\\b') });
    });
    const OWNER = {   // an act-4 enemy def → its pronoun
    };
    const enemies = vals(DD.defs.enemies).filter(function (e) { return e.act === A4 && !isTest(e.id); });
    enemies.forEach(function (e) { OWNER[e.id] = e.pronoun || 'it'; });
    const HE = /\b(?:he|him|his|himself)\b/i, SHE_W = /\b(?:she|her|hers|herself)\b/i;
    const strings = [];
    function str(s, path, owner) { if (typeof s === 'string' && s) strings.push({ s: s, path: path, owner: owner || null }); }
    function walk(o, path, owner, depth) {
      if (o === null || o === undefined || depth > 7) return;
      if (typeof o === 'string') { str(o, path, owner); return; }
      if (typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) {
        if (/^(id|icon|sprite|color|colour|tags|owner|hero|kind|sting|music|palette|overlay|layout|legend|LAYOUT|LAYOUT_LEGEND|SPRITES|key|style|lane|theme)$/.test(k)) return;
        walk(o[k], path + '.' + k, owner, depth + 1);
      });
    }
    function call(fn, arg) { try { return fn(arg); } catch (e) { return null; } }
    // 1. act-4 enemies: name, desc, passive, barks, named lines, boss intro / defeat; their skills' descs
    const skillOwner = {};
    enemies.forEach(function (e) {
      str(e.desc, e.id + '.desc', e.id);
      if (e.passive) str(typeof e.passive.desc === 'function' ? call(e.passive.desc, null) : e.passive.desc, e.id + '.passive', e.id);
      // a mourning bark (mourn_<member>) is about that member, not the speaker
      Object.keys(e.barks || {}).forEach(function (k) {
        const m = /^mourn_(\w+)$/.exec(k);
        walk(e.barks[k], e.id + '.barks.' + k, m && chars.some(function (c) { return c.id === m[1]; }) ? m[1] : e.id, 0);
      });
      walk(e.named, e.id + '.named', e.id, 0);
      if (e.boss && typeof e.boss === 'object') walk({ intro: e.boss.intro, defeat: e.boss.defeat, title: e.boss.title }, e.id + '.boss', e.id, 0);
      (e.skills || []).forEach(function (sid) { const id = typeof sid === 'string' ? sid : sid && sid.id; if (id) skillOwner[id] = skillOwner[id] ? 'shared' : e.id; });
    });
    vals(DD.defs.skills).filter(function (s) { return A4_PREFIX.test(s.id) || skillOwner[s.id]; }).forEach(function (s) {
      const owner = skillOwner[s.id] && skillOwner[s.id] !== 'shared' ? skillOwner[s.id] : null;
      str(s.name, s.id + '.name', null);
      const n = Array.isArray(s.levels) && s.levels.length ? s.levels.length : 1;
      for (let lv = 1; lv <= n; lv++) str(call(function () { return DD.skillDesc(s, lv, null); }), s.id + '.desc' + lv, owner);
    });
    // 2. act-4 statuses, objects, terrains, surfaces and encounters (descs, objective texts, intros)
    ['statuses', 'objects', 'terrain', 'surfaces'].forEach(function (k) {
      vals(DD.defs[k]).filter(function (d) { return A4_PREFIX.test(d.id); }).forEach(function (d) {
        str(d.name, d.id + '.name');
        str(typeof d.desc === 'function' ? call(d.desc, null) : d.desc, d.id + '.desc');
      });
    });
    act4Encounters().forEach(function (e) {
      walk({ name: e.name, shortName: e.shortName, intro: e.intro, teaser: e.teaser, objective: e.objective && { text: e.objective.text, flavor: e.objective.flavor },
        gauntlet: e.gauntlet && { hint: e.gauntlet.hint } }, e.id, null, 0);
    });
    // 3. every narration pool (the act-4 keys, the @a4 variants and the cameo pools among them)
    Object.keys(DD.defs.narration).forEach(function (k) { (DD.defs.narration[k] || []).forEach(function (l, i) { str(l, 'narration ' + k + '[' + i + ']'); }); });
    // 4. act-4 events (texts, choices, hints)
    vals(DD.defs.events).filter(function (ev) { return (ev.acts || []).indexOf(A4) >= 0; }).forEach(function (ev) {
      str(typeof ev.text === 'function' ? call(ev.text, null) : ev.text, ev.id + '.text');
      (ev.choices || []).forEach(function (c, i) { str(c.label, ev.id + '.choice' + i); str(c.hint, ev.id + '.hint' + i); });
    });
    // 5. the fight files' line banks (banter, disses, named lines, codex)
    ['League', 'Goats', 'Coven', 'Galbraith', 'Gardener', 'BossSvammiel', 'SvammielLines'].forEach(function (m) {
      const mod = DD[m];
      if (!mod) return;
      ['BANTER', 'NAMED', 'DISS', 'CLOSE', 'BACK', 'FIGHT', 'MOMENTS', 'LINE', 'CODEX', 'CODEX_NOTE', 'COUNTER_DESC'].forEach(function (k) { if (mod[k]) walk(mod[k], 'DD.' + m + '.' + k, null, 0); });
    });
    // the sweep
    const TAG = /^(?:DM \((?:whispering|demoted)\)|[A-Z][\w'.]*(?: [A-Z][\w'.]*){0,3}):\s+/;
    let checked = 0, byVillain = 0;
    const bad = [];
    function pronounOf(id) {
      if (!id) return null;
      if (OWNER[id]) return OWNER[id];
      const c = chars.filter(function (x) { return x.id === id; })[0];
      return c ? c.p : null;
    }
    function sweep(x, bad) {
      // the subject carries over within a text: "Calls him Svammy. He hates it." (a sentence that names nobody refers to the
      // last one-character sentence before it, else to the text's owner; after a two-character sentence it is unknown);
      // in an enemy's own text its own pronouns are always fine too ("Zarak guards her" in Skylla's passive)
      let ctx = x.owner;
      const own = pronounOf(x.owner);
      String(x.s).split(/(?<=[.!?…])\s+|\n/).forEach(function (raw) {
        const sent = raw.replace(TAG, '');
        const who = chars.filter(function (c) { return c.re.test(sent); });
        let p = null, name = null;
        if (who.length === 1) { p = who[0].p; name = ctx = who[0].id; } else if (!who.length && ctx) { p = pronounOf(ctx); name = ctx; } else if (who.length > 1) ctx = null;
        if (!p) return;
        checked++;
        if (VILLAINS.some(function (v) { return v.id === name; }) || OWNER[name]) byVillain++;
        const ok = [p, own];
        const wrong = (HE.test(sent) && ok.indexOf('he') < 0) || (SHE_W.test(sent) && ok.indexOf('she') < 0);
        if (wrong) bad.push(x.path + ' (' + name + ': ' + p + '): "' + sent.slice(0, 140) + '"');
      });
    }
    // the checker itself: it catches a wrong pronoun for each kind of character, and leaves a carried subject alone
    const probes = [
      ['Skylla sharpens his wand.', true], ['The Gardener loses her sun hat.', true], ['Billy Bleatz drops her mic.', true],
      ['Ursa Verse, the Paw-et Laureate, clears her throat.', true], ['Granny Gristle stirs his pot.', true], ['Svammiel fixes her dice.', true],
      ['Benedick withdraws into her shell.', true], ['Kiri draws his bow.', true], ['Svammiel laughs. He cheats.', false],
      ['Calls him Svammy. He hates it.', false], ['The Gardener prunes. It beeps.', false], ['Zarak and Skylla argue. She wins.', false],
    ];
    probes.forEach(function (pr) {
      const b = [];
      sweep({ s: pr[0], path: 'probe', owner: null }, b);
      t.eq(b.length > 0, pr[1], 'the sweep ' + (pr[1] ? 'flags' : 'accepts') + ' "' + pr[0] + '"');
    });
    t.eq((function () { const b = []; sweep({ s: 'Who will roll her eyes at me now?', path: 'probe', owner: 'skylla' }, b); return b.length; })(), 0, 'a mourning bark is about the member it mourns');
    strings.forEach(function (x) { sweep(x, bad); });
    t.log('pronoun sweep: ' + strings.length + ' texts, ' + checked + ' sentences checked, ' + byVillain + ' of them about an act-4 villain or the DM');
    t.ok(strings.length > 500 && checked > 400 && byVillain > 150, 'the sweep read ' + strings.length + ' texts, ' + checked + ' sentences with one character (' + byVillain + ' about an act-4 villain or the DM)');
    t.eq(bad.length, 0, 'every sentence uses its character\'s pronouns: ' + bad.slice(0, 12).join(' | ') + (bad.length > 12 ? ' … +' + (bad.length - 12) : ''));
    // every named act-4 villain def states its pronoun (lead patch P4) as the user gave it
    const want = { svam_svammiel: 'he', gard_gardener: 'it', lg_kelek: 'he', lg_warduke: 'he', lg_zarak: 'he', lg_zargash: 'he', lg_skylla: 'she', gal_galbraith: 'he',
      cov_granny: 'she', cov_brine: 'she', cov_mildred: 'she', rap_billy: 'he', rap_kid: 'he', rap_turnip: 'he', rap_ursa: 'he' };
    Object.keys(want).forEach(function (id) {
      const e = DD.getEnemy(id);
      if (!e) { t.log(id + ': not registered (renamed?)'); return; }
      t.eq(e.pronoun, want[id], e.name + ' (' + id + '): pronoun ' + want[id]);
    });
  });

  T.suite('integration: V3 — four-act campaigns with real heroes under AutoPlay: the twist, the gauntlet, the floor boss (smoke)', function (t) {
    const A4 = gauntletAct();
    if (!A4 || !fullRoster() || !DD.getEnemy('dungeon_master') || !DD.Run.startAtAct) { t.skip('needs every hero, boss and act-4 file (isolated run)'); return; }
    const lanes = act4Encounters().filter(function (e) { return e.gauntlet; }).map(function (e) { return e.gauntlet.lane; });
    const n = t.n || 1;
    runLab(function () {
      withActs(Math.max(A4, DD.finalAct()), function () {
        const L = DD.RunMap.gauntletLanes(A4).length;
        for (let seed = 0; seed < n; seed++) {
          // a: from the DM's act at level 5 (the twist, if the party beats him); b: from act 4 (the whole gauntlet)
          [{ startAct: A4 - 1, tag: 'a' }, { startAct: A4, tag: 'b' }].forEach(function (o) {
            DD.Meta.reset(false);
            const party = DD.RNG('int-a4:' + o.tag + seed).shuffle(realHeroes()).slice(0, 4);
            const rep = t.tryRun('campaign ' + o.tag + seed, function () { return playCampaign(1000 + seed, party, { startAct: o.startAct, level: 5 }); }) || { errors: ['threw'], capped: [], acts: [], doors: [], log: [] };
            const label = o.tag + seed + ' [' + party.join(',') + ']';
            t.eq(rep.errors.length, 0, label + ': no invariant violations ' + JSON.stringify(rep.errors.slice(0, 3)));
            t.ok(rep.over === 'victory' || rep.over === 'defeat', label + ': the run ends (' + rep.over + ' in act ' + rep.act + ')');
            t.eq(rep.capped.length, 0, label + ': every fight finished under 40 rounds ' + JSON.stringify(rep.capped));
            if (o.startAct < A4) {
              const reached = rep.acts.indexOf(A4) >= 0;
              t.eq(reached, rep.twist, label + ': the run reached act ' + A4 + ' exactly when the DM fell, through the twist (' + (reached ? 'twist' : rep.over + ' in act ' + rep.act) + ')');
            }
            if (rep.acts.indexOf(A4) >= 0) {
              t.ok(rep.map && rep.map.shape === 'gauntlet' && rep.map.rows === 2 * L + 2 && rep.map.lanes.length === L, label + ': act ' + A4 + ' is the gauntlet (' + JSON.stringify(rep.map) + ')');
              t.eq(rep.doors.filter(function (l, i) { return rep.doors.indexOf(l) === i; }).length, rep.doors.length, label + ': no door fought twice (' + rep.doors.join(' > ') + ')');
              t.ok(rep.doors.every(function (l) { return lanes.indexOf(l) >= 0 || /^test_/.test(l); }), label + ': every door is a registered lane');
            }
            if (rep.over === 'victory') {
              const sum = rep.summary || {};
              t.ok(sum.acts === DD.finalAct() && sum.floorBoss === true && rep.cleared === DD.finalAct(), label + ': a four-act win (acts ' + sum.acts + ', floor boss ' + sum.floorBoss + ')');
              t.ok((sum.gauntlet || []).length === L && sum.gauntletLanes === L && rep.stats.miniBosses === L, label + ': every one of the ' + L + ' doors beaten (' + (sum.gauntlet || []).join(' > ') + ')');
            }
            t.log(label + ': ' + rep.over + ' · act ' + rep.act + ' · ' + rep.fights + ' fights · ' + rep.log.join(' '));
          });
        }
      });
    });
  });

  T.suite('integration: V3 — determinism: more lines in the cosmetic pools leave an act-4 AutoPlay fight bit-identical (h19: also with Biz\'s robots and Phat Gus\'s whispers)', function (t) {
    const A4 = gauntletAct();
    if (!A4 || !fullRoster() || !DD.Run.startAtAct || !DD.getCameo || !DD.getCameo('svammiel')) { t.skip('needs every hero and the act-4 content (isolated run)'); return; }
    function fill(ids) {
      const p = ids.filter(function (id) { return !!DD.getHero(id); });
      while (p.length < 4) p.push(realHeroes().filter(function (id) { return p.indexOf(id) < 0; })[0]);
      return p;
    }
    // V3's party, then h19's (plan §2.3): Biz (two summons on his turn, the Hjalmar gag with Hjalmar there) and Phat Gus
    // (cosmetic whispers on every meal), each fight played twice with every cosmetic pool it can draw from grown by a line
    // h21 (plan §2.3): the third party, Priscilla, Master Dorkhai, Hjalmar and Betty (her errand, his jobs and seals, the
    // Hjalmar exchanges, Betty's Nibble), with her master's replies, the red ink, the P.S. lines, the goblin-foe lines
    // and both sides of every Hjalmar exchange grown too; her drawn errand and every quest record must not move
    const PARTIES = [{ tag: 'v3', seed: 'int-determinism', party: fill(['betty', 'kiri', 'benedick', 'josiah']) },
      { tag: 'h19', seed: 'int-determinism-h19', party: fill(['biz', 'gus', 'hjalmar', 'josiah']) }];
    const H21 = !!(DD.getHero('priscilla') && DD.getHero('dorkhai') && DD.Priscilla && DD.Dorkhai);
    if (H21) PARTIES.push({ tag: 'h21', seed: 'int-determinism-h21', party: fill(['priscilla', 'dorkhai', 'hjalmar', 'betty']) });
    // h23 (plan §2.3): the fourth party, Deckard, Rai'el, Pebbles and Betty (the form, the doubt barks, the orb and its Wildfire,
    // the Pebbles exchanges), each fight played twice with every cosmetic pool they draw from grown: the Pebbles pool
    // (DD.Rael.PEB), both heroes' barks (the moment lines are barks), the orb's. Their own kits draw nothing on state.rng
    const H23 = !!(DD.getHero('deckard') && DD.getHero('rael') && DD.getHero('pebbles') && DD.Deckard && DD.Rael && DD.Rael.PEB);
    if (H23) PARTIES.push({ tag: 'h23', seed: 'int-determinism-h23', party: fill(['deckard', 'rael', 'pebbles', 'betty']) });
    // h25 (plan §2.3): the fifth party, Dave Prime, Slate, Kiri and Josiah (both one-shot calls, Beaming, Bring It In, the
    // Daves' spawn / strike / leave barks), each fight played twice with his barks, both summons' barks and both sides of every
    // skeleton-foe exchange (DD.DavePrime.SKEL) grown; his kit draws nothing on state.rng. The skeleton exchange's home is a
    // classic act-2 fight with Skeleton Interns (a2_unpaid_internship), played twice the same way
    const H25 = !!(DD.getHero('daveprime') && DD.DavePrime && DD.DavePrime.SKEL);
    if (H25) PARTIES.push({ tag: 'h25', seed: 'int-determinism-h25', party: fill(['daveprime', 'slate', 'kiri', 'josiah']) });
    const lane = act4Encounters().filter(function (e) { return e.gauntlet && e.gauntlet.lane === 'goats'; }).length ? 'goats' : (act4Encounters().filter(function (e) { return e.gauntlet; })[0] || { gauntlet: {} }).gauntlet.lane;
    let party = PARTIES[0].party, runSeed = PARTIES[0].seed;
    let lastLog = null;
    /** h21: the quest records a fight left (kinds, statuses, def-id claimants, progress: unit ids differ between plays). */
    function questPrint(cs) {
      if (!DD.Quests || DD.Quests.stub) return '';
      return DD.Quests.report(cs).records.map(function (r) { return [r.kind, r.status, r.holder, r.claimant, r.have + '/' + r.need].join(':'); }).join(' ');
    }
    /** h21: her drawn errand (the one quest draw on state.rng), or '' without her. */
    function errandOf(cs) {
      const p = cs.units.filter(function (u) { return u.defId === 'priscilla'; })[0];
      const q = p && DD.Priscilla ? DD.Priscilla.recordOf(p, cs) : null;
      return q ? q.kind + ' need ' + q.need : '';
    }
    /** h21: every literal fragment (≥ 10 characters between {placeholders}) of the cosmetic pools, to mask log lines. */
    let FRAGS = [];
    function collectFrags() {
      const out = [];
      function add(s) {
        if (typeof s !== 'string') return;
        // a couplet is 'bar one|bar two' (the goats): each bar is its own log line
        s.split('|').forEach(function (part) {
          const best = part.split(/\{[^}]*\}/).sort(function (x, y) { return y.length - x.length; })[0] || '';
          if (best.trim().length >= 10) out.push(best.trim());
          // a short line ("IT'S ON!") is masked only as a whole quoted speech: "<line>"
          else if (best.trim().length >= 3 && part.indexOf('{') < 0) out.push('"' + best.trim() + '"');
        });
      }
      function deep(o, d) {
        if (d > 6 || o === null || o === undefined) return;
        if (typeof o === 'string') { add(o); return; }
        if (typeof o === 'object') Object.keys(o).forEach(function (k) { deep(o[k], d + 1); });
      }
      deep(DD.defs.narration, 0);
      vals(DD.defs.heroes).forEach(function (h) { deep(h.barks, 0); });
      vals(DD.defs.summons).forEach(function (sd) { deep(sd.barks, 0); });
      vals(DD.defs.enemies).forEach(function (e) { deep(e.barks, 0); deep(e.named, 0); });
      if (DD.Priscilla) deep([DD.Priscilla.GOBLIN_LINES, DD.Priscilla.GRIMBLE_LINE, DD.Priscilla.REPLIES, DD.Priscilla.EARLY, DD.Priscilla.FAILS, DD.Priscilla.PS], 0);
      if (DD.Dorkhai) deep(DD.Dorkhai.HJ, 0);
      if (DD.Gus) deep(DD.Gus.WHISPERS, 0);
      if (DD.Biz) deep(DD.Biz.TIN_LINES, 0);
      if (DD.Goats) deep(DD.Goats, 0);
      if (DD.Rael) deep(DD.Rael.PEB, 0);
      if (DD.DavePrime) deep(DD.DavePrime.SKEL, 0);
      // a literal cosmetic log line outside any pool (dorkhai.js: 30% on DD.rng with the Admin Fee)
      out.push('The guild keeps ten percent. Of the glory.');
      return out;
    }
    /** h21: the log without its cosmetic lines (the narrator's and the cameos', any line holding a pool fragment: whether a line
     *  plays at all is a cosmetic DD.rng roll too): round · cls · text. */
    function maskedLog(cs) {
      // Dec 4 (tune fix): the cosmetic tails go BEFORE the fragment test. A mechanics line ending on a quip was dropped whole
      // when the quip held a pool fragment (Deckard's move bark 'Pardon me.' is inside the swap quip 'Pardon me. Excuse me.
      // Coming through.'), so whether "X swaps places with Y." was kept hung on a DD.rng pick: the h21 flake at line 147
      return cs.log.map(function (e) {
        // an object break ends on a cosmetic quip (actions.js BREAK_QUIPS / SPELL_BREAK_QUIPS, DD.rng): keep the numbers
        // a swap and a barrel shot / whack end on a cosmetic quip too (actions.js SWAP_QUIPS, DETONATE_QUIPS, cosmeticRng)
        const text = e.text.replace(/(: \d+ damage)\. .+$/, '$1.').replace(/( swaps places with [^.]+\.) .+$/, '$1')
          .replace(/( takes a shot at [^.]+\.| a good whack\.) .+$/, '$1');
        return { round: e.round, cls: e.cls, text: text };
      }).filter(function (e) {
        return !(e.cls === 'cameo' || e.cls === 'narrator' || /\b[Aa]n extra\b/.test(e.text) || FRAGS.some(function (f) { return e.text.indexOf(f) >= 0; }));
      }).map(function (e) { return e.round + '·' + e.cls + '·' + e.text; });
    }
    /** One act-4 door fought by AutoPlay from a fresh run; returns what the mechanics left behind. */
    function play() {
      DD.Meta.reset(false);
      DD.Run.newRun(party, 'normal', runSeed);
      DD.Run.startAtAct(A4, { level: 5, gear: 'auto', noShow: true });
      const S = DD.Run.state;
      for (let g = 0; g < 4; g++) {
        const avail = DD.Run.availableNodes();
        const door = avail.filter(function (nd) { return nd.type === 'miniboss' && nd.lane === lane; })[0];
        if (door) { DD.Run.travel(door.id); break; }
        DD.Run.travel((avail.filter(function (nd) { return nd.type === 'tavern'; })[0] || avail[0]).id);
        for (let k = 0; k < 6 && S.pending && S.pending.type !== 'combat'; k++) DD.Run.next();
      }
      const cs = DD.Combat.state;
      if (!cs || !cs.encounter || !cs.encounter.gauntlet) return null;
      const errand = errandOf(cs);
      DD.AutoPlay.runBattle(40);
      if (DD.FX.flush) DD.FX.flush();
      lastLog = maskedLog(cs);
      const out = {
        enc: cs.encounter.id, result: cs.result || 'open', round: cs.round, rng: cs.rng.getState(), hype: cs.hype,
        units: cs.units.map(function (u) { return [u.defId, u.hp, u.x, u.y, !!u.dead, !!u.downed].join(':'); }).join(' '),
        cheats: cs.rules.filter(function (r) { return r.cheat; }).map(function (r) { return r.id; }).join(','),
        cameos: (cs.stats && cs.stats.cameos) || 0,
        bots: cs.units.filter(function (u) { return u.kind === 'summon' && CONSTRUCTS.biz.indexOf(u.defId) >= 0; }).length,
      };
      if (party.indexOf('priscilla') >= 0 || party.indexOf('dorkhai') >= 0) { out.errand = errand; out.quests = questPrint(cs); }
      // h25: his real-fight kit counters (calls, doubles, Bring It In, lingered) must not move with the cosmetic pools
      if (party.indexOf('daveprime') >= 0 && DD.DavePrime) out.dav = JSON.stringify(DD.DavePrime.stats(cs));
      return out;
    }
    /** h21: a classic act-1 goblin fight (the goblin-foe gag's home) from a real encounter, AutoPlay to the end. h25: `gagLines`
     *  (optional) are the foe lines to count instead of her goblin lines (his skeleton-foe exchange). */
    function playClassic(encId, seed, gagLines) {
      const enc = DD.getEncounter(encId);
      if (!enc || !DD.Encounter) return null;
      const rhs = party.map(function (id) {
        const h = DD.getHero(id);
        return DD.Combat.makeRunHero({ id: id, level: 3, skills: h.startingSkills.map(function (sid) { return { id: sid, level: 2 }; }) });
      });
      const setup = DD.Encounter.build(enc, rhs, { rng: DD.RNG('int-h21-classic:' + seed), difficulty: 'normal', act: enc.act });
      DD.Combat.start(setup, { seed: seed, headless: true, difficulty: 'normal', kind: enc.kind });
      const cs = DD.Combat.state;
      const errand = errandOf(cs);
      const barks = [], bark0 = DD.Act.bark;
      DD.Act.bark = function (u, line) { if (u && u.side === 'enemy' && typeof line === 'string') barks.push(line); return bark0.apply(this, arguments); };
      let r = null;
      try { r = DD.AutoPlay.runBattle(30); } finally { DD.Act.bark = bark0; }
      if (DD.FX.flush) DD.FX.flush();
      lastLog = maskedLog(cs);
      const goblinLines = gagLines || (DD.Priscilla.GOBLIN_LINES || []).concat([DD.Priscilla.GRIMBLE_LINE]);
      const out = {
        enc: encId, result: (r && r.result) || cs.result || 'open', round: cs.round, rng: cs.rng.getState(), hype: cs.hype,
        units: cs.units.map(function (u) { return [u.defId, u.hp, u.x, u.y, !!u.dead, !!u.downed].join(':'); }).join(' '),
        errand: errand, quests: questPrint(cs),
        gag: barks.filter(function (l) { return goblinLines.indexOf(l) >= 0 || /extra (goblin|skeleton) line/.test(l); }).length,
      };
      if (party.indexOf('daveprime') >= 0 && DD.DavePrime) out.dav = JSON.stringify(DD.DavePrime.stats(cs));
      return out;
    }
    /** Push a line onto an array pool; the undo pops it. */
    function grow(arr, line, added) {
      if (!Array.isArray(arr)) return;
      arr.push(line);
      added.push(function () { arr.pop(); });
    }
    /** h21: two masked logs agree line for line; a mismatch names the first differing line of each. */
    function sameLog(t, got, want, msg) {
      let i = 0;
      while (i < Math.max(got.length, want.length) && got[i] === want[i]) i++;
      const same = i === got.length && i === want.length;
      t.ok(same, msg + (same ? '' : ': first difference at line ' + i + ': "' + want[i] + '" → "' + got[i] + '"'));
    }
    /** h21: the party's barks, the summons', her master's replies / red ink / P.S. / goblin-foe lines, every HJ exchange. */
    function growH21(added) {
      party.forEach(function (id) { const h = DD.getHero(id); Object.keys(h.barks || {}).forEach(function (k) { grow(h.barks[k], 'An extra hero bark (' + k + ').', added); }); });
      vals(DD.defs.summons).forEach(function (sd) { Object.keys(sd.barks || {}).forEach(function (k) { grow(sd.barks[k], 'An extra beep (' + k + ').', added); }); });
      const P = DD.Priscilla;
      grow(P.GOBLIN_LINES, 'An extra goblin line, for the determinism check.', added);
      grow(P.REPLIES, 'An extra reply from her master. Gold star.', added);
      grow(P.FAILS, 'An extra red-ink note.', added);
      if (P.PS && typeof P.PS === 'object') {
        Object.keys(P.PS).forEach(function (k) {
          const was = P.PS[k];
          P.PS[k] = was + ' (An extra P.S.)';
          added.push(function () { P.PS[k] = was; });
        });
      }
      Object.keys(DD.Dorkhai.HJ || {}).forEach(function (k) {
        grow(DD.Dorkhai.HJ[k], [['D', 'An extra exchange line, Hjalmar.'], ['H', 'An extra exchange reply!']], added);
      });
    }
    /** h23: the party's barks (Deckard's and Rai'el's moment lines are barks), the summons' (the orb), every Pebbles exchange. */
    function growH23(added) {
      party.forEach(function (id) { const h = DD.getHero(id); Object.keys(h.barks || {}).forEach(function (k) { grow(h.barks[k], 'An extra hero bark (' + k + ').', added); }); });
      vals(DD.defs.summons).forEach(function (sd) { Object.keys(sd.barks || {}).forEach(function (k) { grow(sd.barks[k], 'An extra beep (' + k + ').', added); }); });
      Object.keys(DD.Rael.PEB).forEach(function (k) {
        grow(DD.Rael.PEB[k], [['R', 'An extra line from the master of the house.'], ['P', 'An extra bark from the dog!']], added);
      });
    }
    /** h25: the party's barks (his draw / trip / hug / huddle ... lines are barks), the summons' (both Daves), and both sides of
     *  every skeleton-foe exchange (DD.DavePrime.SKEL). */
    function growH25(added) {
      party.forEach(function (id) { const h = DD.getHero(id); Object.keys(h.barks || {}).forEach(function (k) { grow(h.barks[k], 'An extra hero bark (' + k + ').', added); }); });
      vals(DD.defs.summons).forEach(function (sd) { Object.keys(sd.barks || {}).forEach(function (k) { grow(sd.barks[k], 'An extra beep (' + k + ').', added); }); });
      Object.keys(DD.DavePrime.SKEL).forEach(function (k) {
        grow(DD.DavePrime.SKEL[k], [['F', 'An extra skeleton line, for the determinism check.'], ['D', 'An extra Dave line! Hi!']], added);
      });
    }
    /** h25: the foe side of the skeleton-foe exchanges (counted as the gag in the classic fight). */
    function skelFoeLines() {
      const out = [];
      Object.keys(DD.DavePrime.SKEL).forEach(function (k) { DD.DavePrime.SKEL[k].forEach(function (pair) { pair.forEach(function (l) { if (l[0] === 'F') out.push(l[1]); }); }); });
      return out;
    }
    FRAGS = collectFrags();
    // Dec 4: a mechanics line keeps its place whatever quip it drew (the flake: a quip holding a pool fragment hid the line)
    const quipped = ['Master Dorkhai swaps places with Hjalmar. Pardon me. Excuse me. Coming through.', 'Betty swaps places with Master Dorkhai. Tag, you\'re it.'];
    t.eq(maskedLog({ log: quipped.map(function (s) { return { round: 12, cls: 'hero', text: s }; }) }).join(' | '),
      '12·hero·Master Dorkhai swaps places with Hjalmar. | 12·hero·Betty swaps places with Master Dorkhai.', 'the mask keeps a swap line, its quip cut, whichever quip it drew');
    runLab(function () {
      withActs(Math.max(A4, DD.finalAct()), function () {
        PARTIES.forEach(function (P) {
          party = P.party;
          runSeed = P.seed;
          const label = P.tag + ' [' + party.join(',') + ']';
          // h21: both plays start from the same cosmetic RNG state, so only the grown pools' picks can differ
          const cos0 = DD.rng.getState();
          const a = play();
          if (!t.ok(!!a, label + ': premise: the ' + lane + ' door was fought (' + (a && a.enc) + ', ' + (a && a.result) + ' in round ' + (a && a.round) + ')')) return;
          // add a line to every cosmetic pool the fight can draw from: Svammiel's pools, the goats' bars, every act-4 bark;
          // h19: the party's own barks, every summon's barks (Biz's robots), Phat Gus's whispers and the Hjalmar gag's lines
          const added = [];
          Object.keys(DD.defs.narration).forEach(function (k) {
            if (!/^(svam_|rap_|goats_|league_|galbraith_|gard|cov_)/.test(k)) return;
            grow(DD.defs.narration[k], 'An extra line for the determinism check (' + k + ').', added);
          });
          vals(DD.defs.enemies).filter(function (e) { return e.act === A4 && e.barks; }).forEach(function (e) {
            Object.keys(e.barks).forEach(function (k) { grow(e.barks[k], 'An extra bark (' + k + ').', added); });
          });
          const before = added.length;
          if (P.tag === 'h19') {
            party.forEach(function (id) { const h = DD.getHero(id); Object.keys(h.barks || {}).forEach(function (k) { grow(h.barks[k], 'An extra hero bark (' + k + ').', added); }); });
            vals(DD.defs.summons).forEach(function (sd) { Object.keys(sd.barks || {}).forEach(function (k) { grow(sd.barks[k], 'An extra beep (' + k + ').', added); }); });
            if (DD.Gus) grow(DD.Gus.WHISPERS, '...an extra whisper...', added);
            if (DD.Biz) grow(DD.Biz.TIN_LINES, 'An extra tin-double line.', added);
          }
          if (P.tag === 'h21') growH21(added);
          if (P.tag === 'h23') growH23(added);
          if (P.tag === 'h25') growH25(added);
          const logA = lastLog;
          let b = null;
          if (P.tag === 'h21' || P.tag === 'h23' || P.tag === 'h25') DD.rng.setState(cos0);
          try { b = play(); } finally { added.forEach(function (undo) { undo(); }); }
          t.ok(added.length > 50, label + ': ' + added.length + ' cosmetic pools got an extra line (' + (added.length - before) + ' of them the party\'s, the summons\' and the h19 / h21 pools)');
          t.eq(JSON.stringify(b), JSON.stringify(a), label + ': the same fight, bit for bit: the result, round, combat RNG state, Hype, every unit\'s HP and tile, the cheats' + (a.quests !== undefined ? ', her drawn errand and every quest record' : ''));
          t.ok(a.cameos > 0, label + ': Svammiel\'s cameo played in it (' + a.cameos + ' lines)');
          if (P.tag === 'h21') {
            sameLog(t, lastLog, logA, label + ': the same log, line for line (' + logA.length + ' mechanics lines; cosmetic lines left out)');
            t.ok(!!a.errand, label + ': her errand was drawn at the door (' + a.errand + ')');
            t.log(label + ': ' + a.enc + ' ' + a.result + ' in round ' + a.round + ' · errand ' + a.errand + ' · quests ' + a.quests);
            // the classic act-1 goblin fight: the goblin-foe gag's home (it never plays behind the act-4 doors)
            const classic = function () { return playClassic('a1_goblin_ambush', 21021); };
            const cos1 = DD.rng.getState();
            const ca = classic();
            if (t.ok(!!ca, label + ': premise: a1_goblin_ambush was fought (' + (ca && ca.result) + ' in round ' + (ca && ca.round) + ')')) {
              const clogA = lastLog;
              const more = [];
              growH21(more);
              let cb = null;
              DD.rng.setState(cos1);
              try { cb = classic(); } finally { more.forEach(function (undo) { undo(); }); }
              const gags = [ca.gag, cb && cb.gag];
              delete ca.gag;
              if (cb) delete cb.gag;
              t.eq(JSON.stringify(cb), JSON.stringify(ca), label + ' · a1_goblin_ambush: the same fight with ' + more.length + ' grown pools: result, round, RNG, Hype, units, her errand, every record');
              sameLog(t, lastLog, clogA, label + ' · a1_goblin_ambush: the same log, line for line (' + clogA.length + ' mechanics lines; cosmetic lines left out)');
              t.log(label + ' · a1_goblin_ambush: ' + ca.result + ' in round ' + ca.round + ' · errand ' + ca.errand + ' · goblin-foe lines barked ' + gags.join(' / ') + ' · quests ' + ca.quests);
            }
          }
          if (P.tag === 'h23') {
            sameLog(t, lastLog, logA, label + ': the same log, line for line (' + logA.length + ' mechanics lines; cosmetic lines left out)');
            t.ok(party.indexOf('deckard') >= 0 && party.indexOf('rael') >= 0 && party.indexOf('pebbles') >= 0, label + ': premise: Deckard, Rai\'el and Pebbles are all in it');
            t.log(label + ': ' + a.enc + ' ' + a.result + ' in round ' + a.round + ' · ' + a.units);
          }
          if (P.tag === 'h25') {
            sameLog(t, lastLog, logA, label + ': the same log, line for line (' + logA.length + ' mechanics lines; cosmetic lines left out)');
            const kit = JSON.parse(a.dav || 'null') || {};
            t.ok(party[0] === 'daveprime' && (kit.draws || 0) + (kit.trips || 0) > 0, label + ': premise: Dave Prime called a Dave in it (' + (kit.draws || 0) + ' Davimoto, ' + (kit.trips || 0) + ' Stepdave)');
            t.eq(kit.lingered || 0, 0, label + ': no Dave lingered');
            t.log(label + ': ' + a.enc + ' ' + a.result + ' in round ' + a.round + ' · kit ' + a.dav);
            // the skeleton exchange's home: a classic act-2 fight with Skeleton Interns, the same two plays
            const classic = function () { return playClassic('a2_unpaid_internship', 25025, skelFoeLines()); };
            const cos1 = DD.rng.getState();
            const ca = classic();
            if (t.ok(!!ca, label + ' · a2_unpaid_internship: premise: fought (' + (ca && ca.result) + ' in round ' + (ca && ca.round) + ')')) {
              const clogA = lastLog;
              const more = [];
              growH25(more);
              let cb = null;
              DD.rng.setState(cos1);
              try { cb = classic(); } finally { more.forEach(function (undo) { undo(); }); }
              const gags = [ca.gag, cb && cb.gag];
              delete ca.gag;
              if (cb) delete cb.gag;
              t.eq(JSON.stringify(cb), JSON.stringify(ca), label + ' · a2_unpaid_internship: the same fight with ' + more.length + ' grown pools: result, round, RNG, Hype, units, his kit counters');
              sameLog(t, lastLog, clogA, label + ' · a2_unpaid_internship: the same log, line for line (' + clogA.length + ' mechanics lines; cosmetic lines left out)');
              t.log(label + ' · a2_unpaid_internship: ' + ca.result + ' in round ' + ca.round + ' · skeleton-foe lines barked ' + gags.join(' / ') + ' · kit ' + ca.dav);
            }
          }
          if (P.tag === 'h19') {
            t.ok(party.indexOf('biz') < 0 || a.units.indexOf(CONSTRUCTS.biz[0]) >= 0 || a.units.indexOf(CONSTRUCTS.biz[1]) >= 0,
              label + ': Biz\'s robots were on the board (' + a.bots + ' standing or scrapped at the end)');
            t.log(label + ': ' + a.enc + ' ' + a.result + ' in round ' + a.round + ' · ' + a.units);
          }
        });
      });
    });
  });

  T.suite('integration: V3 — the campaign sim never forgets a shapeshift skill (Benedick\'s shell, Basanos\'s Transform, Ellaria\'s Wild Shape) nor, h19, one whose forgetWarning speaks', function (t) {
    const S = window.DD_SIM;
    if (!S || typeof S.replaceIdx !== 'function') { t.skip('tests/sim/sim.js not loaded'); return; }
    const shapes = vals(DD.defs.skills).filter(function (d) { return !isTest(d.id) && (d.tags || []).indexOf('shapeshift') >= 0; });
    t.ok(shapes.length >= 1, shapes.length + ' skills tagged shapeshift: ' + shapes.map(function (d) { return d.id; }).join(', '));
    if (DD.getHero('benedick')) t.ok(shapes.some(function (d) { return d.owner === 'benedick'; }), 'Benedick\'s shell is among them');
    const filler = vals(DD.defs.skills).filter(function (d) { return d.owner === 'generic' && (d.tags || []).indexOf('shapeshift') < 0; }).slice(0, 3).map(function (d) { return d.id; });
    shapes.forEach(function (d) {
      // the transform at level I in socket 0 (v2's rule — lowest level, ties to the first — forgot exactly this one)
      const rh = { skills: [{ id: d.id, level: 1 }].concat(filler.map(function (id, i) { return { id: id, level: 1 + (i % 2) }; })) };
      const i = S.replaceIdx(rh);
      t.ok(i > 0 && rh.skills[i].id !== d.id && rh.skills[i].level === 1, d.id + ': a new skill replaces ' + (rh.skills[i] ? rh.skills[i].id : i) + ', not the transform');
    });
    if (shapes.length) t.eq(S.replaceIdx({ skills: shapes.slice(0, 4).map(function (d) { return { id: d.id, level: 1 }; }) }), -1, 'with nothing but shapeshift skills the sim skips the new one (-1)');

    // h19 (plan .tmp/h19/plan.md D4): a skill whose forgetWarning resolves non-empty for that RunHero is never forgotten
    // either, read as the level-up forget picker reads it (DD.resolve(def.forgetWarning, null, rh, '')): Rasma's last
    // enchantment, Biz's Overclock. Three temporary test_ skills, removed after the check.
    if (!t.ok(typeof S.warns === 'function' && typeof S.isProtected === 'function', 'DD_SIM.warns and DD_SIM.isProtected exist (h19 D4)')) return;
    const KEY = 'test_h19_keystone', LAST = 'test_h19_last', OTHER = 'test_h19_other';
    function kindCount(rh) { return ((rh && rh.skills) || []).filter(function (s) { const d = DD.getSkill(s.id); return !!d && (d.tags || []).indexOf('test_h19_kind') >= 0; }).length; }
    function tmp(def) { return DD.registerSkill(Object.assign({ owner: 'test_knight', kind: 'utility', target: { type: 'self' }, execute: function () {} }, def)); }
    function withFiller(first) { return { skills: first.concat(filler.map(function (id, i) { return { id: id, level: 1 + (i % 2) }; })) }; }
    try {
      tmp({ id: KEY, name: 'Test Keystone (h19)', forgetWarning: 'Without it nothing works.' });
      tmp({ id: LAST, name: 'Test Last of Its Kind (h19)', tags: ['test_h19_kind'],
        forgetWarning: function (L, rh) { return kindCount(rh) === 1 ? 'The last of its kind.' : ''; } });
      tmp({ id: OTHER, name: 'Test Another of Its Kind (h19)', tags: ['test_h19_kind'] });
      // a string warning: kept at level I in socket 0 (where v2's rule would forget it), like a transform
      const rhKey = withFiller([{ id: KEY, level: 1 }]), iKey = S.replaceIdx(rhKey);
      t.ok(iKey > 0 && rhKey.skills[iKey].id !== KEY && rhKey.skills[iKey].level === 1, KEY + ' (a string forgetWarning): a new skill replaces ' + (rhKey.skills[iKey] ? rhKey.skills[iKey].id : iKey) + ', not it');
      t.ok(!S.isShapeshift(KEY) && S.warns(KEY, rhKey) && S.isProtected(KEY, rhKey), KEY + ': protected by its warning, not by a tag');
      // an (L, rh) => string warning speaks for the RunHero it is about: the last of its kind is kept, one of two is not
      const rhLast = withFiller([{ id: LAST, level: 1 }]), iLast = S.replaceIdx(rhLast);
      t.ok(iLast > 0 && rhLast.skills[iLast].id !== LAST, LAST + ': the last of its kind is kept (the new skill replaces ' + (rhLast.skills[iLast] ? rhLast.skills[iLast].id : iLast) + ')');
      t.eq(String(DD.resolve(DD.getSkill(LAST).forgetWarning, null, rhLast, '')), 'The last of its kind.', 'the forget picker would show the same words for that RunHero');
      const rhTwo = { skills: [{ id: LAST, level: 1 }, { id: OTHER, level: 1 }].concat(filler.slice(0, 2).map(function (id) { return { id: id, level: 2 }; })) };
      t.eq(S.warns(LAST, rhTwo), false, 'with another of its kind socketed the warning is silent');
      t.eq(S.replaceIdx(rhTwo), 0, '…so the sim may forget it (lowest level, ties to the first: socket 0)');
      t.eq(S.replaceIdx({ skills: [{ id: KEY, level: 1 }, { id: LAST, level: 1 }] }), -1, 'with nothing but protected skills the sim skips the new one (-1)');
      t.eq(S.warns(filler[0], rhKey), false, filler[0] + ' (no forgetWarning) is not protected');
    } finally {
      [KEY, LAST, OTHER].forEach(function (id) { delete DD.defs.skills[id]; });
    }
    t.ok(!DD.getSkill(KEY) && !DD.getSkill(LAST) && !DD.getSkill(OTHER), 'the temporary test_ skills are gone');
    // the protected set of the 17 shipped heroes (logged, not pinned): the forgetWarning rule adds none of theirs, since
    // today only Basanos's Transform and Benedick's shell carry a warning and both are tagged 'shapeshift'
    // h21: Priscilla and Master Dorkhai join the logged new kits (the "17" stay v3's seventeen)
    const NEW = ['rasma', 'biz', 'gus', 'priscilla', 'dorkhai', 'deckard', 'rael', 'daveprime'];
    const shipped = ALL.filter(function (id) { return NEW.indexOf(id) < 0 && !!DD.getHero(id); });
    const byTag = [], byWarn = [], added = [];
    shipped.forEach(function (hid) {
      const h = DD.getHero(hid);
      h.skillPool.concat(h.startingSkills.filter(function (s) { return h.skillPool.indexOf(s) < 0; })).forEach(function (sid) {
        const rh = { id: hid, level: 1, skills: [{ id: sid, level: 1 }] };
        const tag = S.isShapeshift(sid), warn = S.warns(sid, rh);
        if (tag) byTag.push(sid);
        if (warn) byWarn.push(sid);
        if (warn && !tag) added.push(sid);
      });
    });
    t.log(shipped.length + ' shipped heroes: protected by the tag ' + (byTag.join(', ') || 'none') + '; warned about ' + (byWarn.join(', ') || 'none') +
      '; added by the forgetWarning rule ' + (added.length ? added.join(', ') + ' (the protected set of the 17 CHANGED)' : 'none (the protected set of the 17 is unchanged)'));
    NEW.forEach(function (hid) {
      const h = DD.getHero(hid);
      if (!h) { t.log(hid + ': not registered yet (the wave-0 stub)'); return; }
      const own = h.skillPool.concat(h.startingSkills.filter(function (s) { return h.skillPool.indexOf(s) < 0; }));
      const warned = own.filter(function (sid) { return S.warns(sid, { id: hid, level: 1, skills: [{ id: sid, level: 1 }] }); });
      t.log(hid + ': skills a lone socket keeps by their forgetWarning: ' + (warned.join(', ') || 'none'));
    });
    // h19 integrator (plan D4): the rule keeps the real keystones of the new kits. Rasma's ONLY enchantment (the last of
    // its kind) at level I in socket 0, where v2's rule would forget it; with two enchantments socketed neither speaks;
    // Biz's Overclock always (a string warning); Phat Gus has no keystone to keep
    if (DD.getHero('rasma')) {
      const ENCH = ['ras_cold_shoulder', 'ras_shocking', 'ras_disarming'];
      t.ok(ENCH.every(function (id) { const d = DD.getSkill(id); return !!d && d.forgetWarning !== undefined; }), 'Rasma\'s three enchantments carry a forgetWarning');
      const rest = DD.getHero('rasma').skillPool.filter(function (id) { return ENCH.indexOf(id) < 0; }).slice(0, 3);
      ENCH.forEach(function (e) {
        const rh = { id: 'rasma', level: 1, skills: [{ id: e, level: 1 }].concat(rest.map(function (id, i) { return { id: id, level: 1 + (i % 2) }; })) };
        const i = S.replaceIdx(rh);
        t.ok(S.isProtected(e, rh) && i > 0 && rh.skills[i].id !== e && rh.skills[i].level === 1, e + ' (his only enchantment): kept; a new skill replaces ' + (rh.skills[i] ? rh.skills[i].id : i));
      });
      const two = { id: 'rasma', level: 1, skills: [{ id: ENCH[0], level: 1 }, { id: ENCH[1], level: 2 }].concat(rest.slice(0, 2).map(function (id) { return { id: id, level: 2 }; })) };
      t.ok(!S.isProtected(ENCH[0], two) && !S.isProtected(ENCH[1], two) && S.replaceIdx(two) === 0, 'with two enchantments neither is protected: the sim may forget the level-I one (socket 0)');
      t.eq(S.replaceIdx({ id: 'rasma', level: 1, skills: [{ id: ENCH[2], level: 1 }] }), -1, 'with his one enchantment the only socket, the sim skips the new skill (-1)');
    } else t.log('rasma: not registered (isolated run): his keystone check is skipped');
    if (DD.getHero('biz')) {
      const rest = DD.getHero('biz').skillPool.filter(function (id) { return id !== 'biz_overclock'; }).slice(0, 3);
      const rh = { id: 'biz', level: 1, skills: [{ id: 'biz_overclock', level: 1 }].concat(rest.map(function (id, i) { return { id: id, level: 1 + (i % 2) }; })) };
      const i = S.replaceIdx(rh);
      t.ok(!S.isShapeshift('biz_overclock') && S.warns('biz_overclock', rh) && i > 0 && rh.skills[i].id !== 'biz_overclock',
        'Biz\'s Overclock (his heal) is kept by its forgetWarning; a new skill replaces ' + (rh.skills[i] ? rh.skills[i].id : i));
    } else t.log('biz: not registered (isolated run): his keystone check is skipped');
    if (DD.getHero('gus')) {
      const g = DD.getHero('gus');
      t.eq(g.skillPool.filter(function (id) { return S.isProtected(id, { id: 'gus', level: 1, skills: [{ id: id, level: 1 }] }); }).join(','), '', 'Phat Gus: no protected skill (nothing for the sim to keep)');
    }
    // h21 integrator (plan §2.3): LOGGED, never pinned (their owners and balance may move them): Mage Hand-Me-Down's
    // string warning keeps it in any socket; Master Dorkhai's job skills speak only while one is his LAST job skill
    if (DD.getHero('priscilla') && DD.getSkill('pri_hand')) {
      const rh = { id: 'priscilla', level: 1, skills: [{ id: 'pri_hand', level: 1 }] };
      t.log('priscilla: Mage Hand-Me-Down\'s forgetWarning "' + String(DD.resolve(DD.getSkill('pri_hand').forgetWarning, null, rh, '')) + '" · protected ' + S.isProtected('pri_hand', rh));
    }
    if (DD.getHero('dorkhai') && DD.Dorkhai && Array.isArray(DD.Dorkhai.JOB_SKILLS)) {
      const JOBS = DD.Dorkhai.JOB_SKILLS.filter(function (id) { return !!DD.getSkill(id); });
      const lone = JOBS.map(function (id) {
        const rh = { id: 'dorkhai', level: 1, skills: [{ id: id, level: 1 }, { id: 'dor_old_habits', level: 1 }] };
        return id + (S.warns(id, rh) ? ' speaks' : ' silent');
      });
      const pair = JOBS.length >= 2 ? { id: 'dorkhai', level: 1, skills: [{ id: JOBS[0], level: 1 }, { id: JOBS[1], level: 1 }] } : null;
      t.log('dorkhai: ' + JOBS.length + ' job skills; as his only job skill: ' + lone.join(', ') +
        (pair ? '; with ' + JOBS[0] + ' + ' + JOBS[1] + ' socketed: ' + (S.warns(JOBS[0], pair) || S.warns(JOBS[1], pair) ? 'a warning speaks' : 'both silent') : '') +
        ' · "' + String(DD.resolve(DD.getSkill(JOBS[0]).forgetWarning, null, { skills: [{ id: JOBS[0] }] }, '')) + '"');
    }
    // h23 integrator (plan §2.3): LOGGED, never pinned: Drop the Smile's and Flaming Orb's forgetWarning (a string each, so a lone socket keeps them)
    // h25 integrator (plan §2.3): the same for Dave Prime's two calls (each carries a string forgetWarning)
    [['deckard', 'dec_drop_smile'], ['rael', 'rae_orb'], ['daveprime', 'dav_draw'], ['daveprime', 'dav_trip']].forEach(function (p) {
      const sd = DD.getSkill(p[1]);
      if (!DD.getHero(p[0]) || !sd) { t.log(p[0] + ': not registered (isolated run): ' + p[1] + ' twin skipped'); return; }
      const rh = { id: p[0], level: 1, skills: [{ id: p[1], level: 1 }] };
      t.log(p[0] + ': ' + p[1] + ' forgetWarning "' + String(DD.resolve(sd.forgetWarning, null, rh, '')) + '" · protected ' + S.isProtected(p[1], rh) + ' · shapeshift ' + S.isShapeshift(p[1]));
    });
    // review-contract (h19): the report's keep count names both kinds (the counter is still G.shapeshiftKept)
    if (typeof S.reportText === 'function' && typeof S.tally === 'function') {
      const kept = S.tally().shapeshiftKept;
      t.ok(new RegExp('skill replacements that kept a protected skill \\(shapeshift or forgetWarning, h19 D4\\) ' + kept + '(?!\\d)').test(S.reportText([])),
        'the sim report counts shapeshift and forgetWarning keeps under one label (' + kept + ' so far)');
    }
  });

  // =====================================================================================================================
  // h19: heroes 18-20 together (plan .tmp/h19/plan.md §2.3; D11 keeps each new hero's own suite free of the others)
  // =====================================================================================================================
  T.suite('integration: h19 — Biz\'s robots with Phat Gus: Cymbal Crash sets up the 7-damage bite, Fine, Have One hastes Spooder, and a robot next to him is no foe to stress-eat at', function (t) {
    if (!DD.getHero('biz') || !DD.getHero('gus') || !DD.Biz || !DD.Gus || !DD.getEnemy('test_grunt')) { t.skip('needs biz.js, gus.js and tests/fixtures.js (isolated run)'); return; }
    function arena(enemies) {
      DD.Combat.sandbox({ w: 9, h: 9, seed: 'int-h19', enemyAi: false, noPlan: true,
        heroes: [{ id: 'biz', x: 1, y: 4, level: 1, skills: [] }, { id: 'gus', x: 5, y: 4, level: 1, skills: [] }], enemies: enemies,
        objective: { type: 'custom', text: 'h19 together' }, encounter: { id: 'int_h19_arena', checkObjective: function () { return null; } } });
      const biz = DD.Combat.heroes().filter(function (u) { return u.defId === 'biz'; })[0];
      const gus = DD.Combat.heroes().filter(function (u) { return u.defId === 'gus'; })[0];
      return { biz: biz, gus: gus, hj: DD.Biz.constructOf(biz, 'hjalmarino'), sp: DD.Biz.constructOf(biz, 'spooder') };
    }
    function put(u, x, y) { return !!u && ((u.x === x && u.y === y) || DD.Act.teleport(u, x, y, { fx: false, noEnter: true })); }
    function slot(u, id) { return DD.Combat.slotsOf(u).filter(function (sl) { return sl.id === id; })[0] || null; }
    function use(u, sl, x, y, label) {
      const why = sl ? DD.Combat.canUse(u, sl) : 'no slot';
      const ok = why === true && DD.Combat.useSkill(u, sl, x, y);
      t.ok(ok, label + ' (@' + x + ',' + y + (why === true ? '' : ': ' + why) + ')');
      return ok;
    }
    function lifts(fn) {
      const list = [], orig = DD.Act.heal;
      DD.Act.heal = function (src, target, n, opts) {
        const got = orig.apply(this, arguments);
        if (!DD.Act.simulating && opts && /^lift:/.test(String(opts.via))) list.push(String(opts.via) + '>' + (target && target.defId));
        return got;
      };
      try { fn(); } finally { DD.Act.heal = orig; }
      return list;
    }
    // 1. Hjalmarino's Cymbal Crash on Biz's turn, then Phat Gus's Incisor Decision on his: 7 against the Confused grunt,
    //    5 against the plain one beside it
    let a = arena([{ id: 'test_grunt', x: 4, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 5 }]);
    if (!t.ok(!!(a.biz && a.gus && a.hj && a.sp), 'premise: Biz, Phat Gus and both robots are on the board')) return;
    const mad = DD.Grid.unitAt(4, 4), calm = DD.Grid.unitAt(6, 4);
    t.ok(put(a.hj, 4, 3), 'premise: Hjalmarino next to the first grunt');
    DD.Combat.giveTurnTo(a.biz);
    use(a.hj, slot(a.hj, 'biz_cymbal_crash'), 4, 4, 'Hjalmarino crashes its cymbals at the grunt');
    t.ok(DD.Act.hasStatus(mad, 'confused'), 'the grunt is Confused');
    DD.Combat.giveTurnTo(a.gus);
    const m0 = mad.hp, c0 = calm.hp;
    use(a.gus, a.gus.basic, 4, 4, 'Phat Gus bites the Confused grunt');
    use(a.gus, a.gus.basic, 6, 4, 'Phat Gus bites the plain grunt');
    t.eq(m0 - mad.hp, 7, 'Incisor Decision deals 7 to the foe Hjalmarino Confused');
    t.eq(c0 - calm.hp, 5, '…and 5 to one it did not');
    // 2. Fine, Have One on Spooder: Hasted, so it has 1 more AP on Biz's next turn
    a = arena([{ id: 'test_grunt', x: 8, y: 8 }]);
    t.ok(put(a.sp, 5, 5), 'premise: Spooder next to Phat Gus');
    DD.Combat.giveTurnTo(a.gus);
    DD.Gus.setCheeks(a.gus, 2);
    a.gus.skills = [DD.Act.makeSlot('gus_have_one', 1)];
    use(a.gus, a.gus.skills[0], 5, 5, 'Phat Gus gives Spooder an acorn (reluctantly)');
    t.ok(DD.Act.hasStatus(a.sp, 'haste'), 'Spooder is Hasted');
    for (let i = 0; i < 12 && DD.Combat.current() !== a.biz && !DD.Combat.state.result; i++) DD.Combat.endTurn();
    const spAp = a.sp.ap;
    t.eq(spAp, a.sp.maxAp + 1, 'Spooder has ' + (a.sp.maxAp + 1) + ' AP on Biz\'s next turn (' + spAp + ')');
    // 3. the robots are his allies: eating with only Hjalmarino next to him heals nothing; with a grunt there, 3
    a = arena([{ id: 'test_grunt', x: 5, y: 7, hpMult: 5 }]);
    t.ok(put(a.hj, 5, 3) && put(a.sp, 4, 4), 'premise: both robots next to Phat Gus, the grunt 3 tiles away');
    DD.Combat.giveTurnTo(a.gus);
    DD.Gus.setCheeks(a.gus, 2);
    a.gus.hp = a.gus.maxHp - 5;
    a.gus.skills = [DD.Act.makeSlot('gus_root_canal', 1)];
    let got = lifts(function () { use(a.gus, a.gus.skills[0], 5, 7, 'Root Canal with only robots next to him'); });
    t.eq(got.join(','), '', 'no stress eating: a robot next to him is no foe');
    const g = DD.Grid.unitAt(5, 7);
    t.ok(put(g, 6, 4), 'premise: the grunt walks up next to him');
    DD.Combat.giveTurnTo(a.gus);
    DD.Gus.setCheeks(a.gus, 2);
    a.gus.skills = [DD.Act.makeSlot('gus_root_canal', 1)];
    got = lifts(function () { use(a.gus, a.gus.skills[0], 6, 4, 'Root Canal with the grunt next to him'); });
    t.eq(got.join(','), 'lift:gus>gus', 'stress eating with the grunt next to him: one lift:gus on himself');
    t.log('h19 together: Cymbal Crash → bite ' + (m0 - mad.hp) + ' (plain ' + (c0 - calm.hp) + '), Spooder ' + spAp + ' AP after Fine, Have One');
  });
})();

// h19 QA fixes (QA FIXER, core cluster, Nov 20): the engine's preview names the AP Overclock gives (QA-BIZ-6) and the
// signature log line has one bang (QA-BIZ-8), on Biz's real kit.
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  T.suite('integration: h19 QA — Overclock\'s preview gives the robot "+N AP" (the level\'s grant, +1 with the Universal Remote) and the real use agrees; "Biz unleashes Spoodmarino!" has one bang', function (t) {
    if (!DD.getHero('biz') || !DD.Biz || !DD.getEnemy('test_grunt') || !DD.getSkill('biz_overclock')) { t.skip('needs biz.js and tests/fixtures.js (isolated run)'); return; }
    function arena(items) {
      DD.Combat.sandbox({ w: 9, h: 9, seed: 'int-h19-qa', enemyAi: false, noPlan: true,
        heroes: [{ id: 'biz', x: 1, y: 4, level: 1, skills: [], items: items || [] }], enemies: [{ id: 'test_grunt', x: 8, y: 8, hpMult: 5 }],
        objective: { type: 'custom', text: 'h19 qa' }, encounter: { id: 'int_h19_qa', checkObjective: function () { return null; } } });
      const biz = DD.Combat.heroes().filter(function (u) { return u.defId === 'biz'; })[0];
      return { biz: biz, sp: biz && DD.Biz.constructOf(biz, 'spooder'), hj: biz && DD.Biz.constructOf(biz, 'hjalmarino') };
    }
    // fix:balance B3 (Nov 21): N reads the level (1 since Overclock's 2 → 1), never a literal
    const grant = DD.getSkill('biz_overclock').levels[0].ap;
    [[[], grant], [['biz_universal_remote'], grant + 1]].forEach(function (c) {
      const a = arena(c[0]);
      const tag = c[0].length ? ' (Universal Remote)' : '';
      if (!t.ok(!!(a.biz && a.sp && a.hj), 'premise: Biz and both robots' + tag)) return;
      DD.Combat.giveTurnTo(a.biz);
      const sl = DD.Act.makeSlot('biz_overclock', 1);
      a.biz.skills = [sl];
      [a.sp, a.hj].forEach(function (robot) {
        sl.cd = 0; sl.usedThisTurn = false;
        a.biz.ap = Math.max(a.biz.ap || 0, 1);
        const p = DD.Combat.preview(a.biz, sl, robot.x, robot.y);
        const e = p.perUnit[robot.id];
        t.ok(!!e && e.ap === c[1] && !e.apNext && !p.uncertain && e.text.indexOf('+' + c[1] + ' AP') === 0,
          'aim at ' + robot.name + tag + ': ap ' + c[1] + ', "' + (e && e.text) + '"');
        t.ok(!p.perUnit[a.biz.id], 'no entry for Biz\'s own 1 AP' + tag);
        t.log('Overclock → ' + robot.name + tag + ': "' + (e && e.text) + '"');
        const ap0 = robot.ap;
        t.ok(DD.Combat.useSkill(a.biz, sl, robot.x, robot.y) && robot.ap === ap0 + c[1], 'the real Overclock gives ' + robot.name + ' ' + c[1] + ' AP' + tag);
      });
    });
    // the signature's log line: one bang
    const a = arena();
    if (!a.biz || !a.biz.signature) { t.ok(false, 'premise: Biz has his signature'); return; }
    const def = DD.getSkill(a.biz.signature.id);
    DD.Combat.giveTurnTo(a.biz);
    DD.Combat.state.hype = 100;
    a.biz.ap = Math.max(a.biz.ap || 0, 3);
    const pts = DD.Targeting.validTargets(a.biz, a.biz.signature);
    const n0 = DD.Combat.state.log.length;
    const ok = pts.length > 0 && DD.Combat.useSkill(a.biz, a.biz.signature, pts[0].x, pts[0].y);
    // h19:gate: match the skill's own name; the narrator's cosmetic signature pool (DD.rng) has an "unleashes" line too
    const line = DD.Combat.state.log.slice(n0).filter(function (l) { return l.text.indexOf(' unleashes ' + def.name) >= 0; })[0];
    t.ok(ok && !!line && line.text === a.biz.name + ' unleashes ' + def.name && !/!!/.test(line.text), 'logged "' + (line && line.text) + '"');
  });
})();

// h21 (plan .tmp/h21/plan.md §2.3; addendum-quests §15.4): Priscilla's sidequests and Master Dorkhai's jobs together on
// the ONE quest piece, with the cast their interplay rules name (Betty, Ellaria's corgis, Hjalmar). Real kits; each
// scenario is its own sandbox and skips when a file it needs is not loaded (isolated runs).
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;
  const A = function () { return DD.Act; };
  const Q = function () { return DD.Quests; };
  const S = function () { return DD.Combat.state; };

  function ready(t, more) {
    const ids = ['priscilla', 'dorkhai'].concat(more || []);
    const miss = ids.filter(function (id) { return !DD.getHero(id); });
    if (miss.length || !DD.Priscilla || !DD.Dorkhai || !DD.Quests || DD.Quests.stub || !DD.getEnemy('test_grunt') ||
      !DD.getQuestKind('pri_q_corpses') || !DD.getQuestKind('dor_q_bounty')) {
      t.skip('needs ' + (miss.join(', ') || 'the quest kinds and tests/fixtures.js') + ' (isolated run)');
      return false;
    }
    return true;
  }
  /** A sandbox with her errand pinned (Corpses unless cfg.errand); it ends once no foe stands. */
  function fight(cfg) {
    DD.Priscilla.force(cfg.errand || 'pri_q_corpses');
    try {
      DD.Combat.sandbox(Object.assign({
        w: 10, h: 10, seed: cfg.seed || 'int-h21', enemyAi: false, cameo: false, enemies: [],
        objective: { type: 'custom', text: 'h21 together' },
        encounter: { id: 'int_h21_arena', checkObjective: function (s) {
          return s.units.some(function (u) { return u.side === 'enemy' && !u.dead && !u.downed; }) ? null : 'victory';
        } },
      }, cfg, { heroes: (cfg.heroes || []).map(function (h) { return Object.assign({ level: 1, skills: [] }, h); }) }));
    } finally { DD.Priscilla.force(null); }
    return S();
  }
  function hero(defId) { return S().units.filter(function (u) { return u.defId === defId && u.kind === 'hero'; })[0] || null; }
  function foes() { return S().units.filter(function (u) { return u.side === 'enemy'; }); }
  function specimens() { return S().grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'pri_specimen'; }); }
  function slotOf(u, id) {
    let sl = (u.skills || []).filter(function (x) { return x.id === id; })[0];
    if (!sl) { sl = A().makeSlot(id, 1); u.skills.push(sl); }
    return sl;
  }
  /** Master Dorkhai posts a job with a skill of his (AP topped up, cooldowns reset: the post itself is what's tested). */
  function post(t, d, id, target) {
    d.ap = 9;
    A().resetCooldowns(d);
    const sl = slotOf(d, id), why = DD.Combat.canUse(d, sl);
    const ok = why === true && DD.Combat.useSkill(d, sl, target.x, target.y);
    t.ok(ok, 'Master Dorkhai posts ' + id + ' on ' + target.name + (why === true ? '' : ' (' + why + ')'));
    return ok;
  }
  function use(t, u, sl, target, label) {
    const why = sl ? DD.Combat.canUse(u, sl) : 'no slot';
    const ok = why === true && DD.Combat.useSkill(u, sl, target.x, target.y);
    t.ok(ok, label + (why === true ? '' : ' (' + why + ')'));
    return ok;
  }
  /** Every real lift:* heal while fn runs, as "via>defId +n". */
  function lifts(fn) {
    const list = [], orig = A().heal;
    A().heal = function (src, target, n, opts) {
      const got = orig.apply(this, arguments);
      if (!A().simulating && opts && /^lift:/.test(String(opts.via))) list.push(String(opts.via) + '>' + (target && target.defId) + ' +' + got);
      return got;
    };
    try { fn(); } finally { A().heal = orig; }
    return list;
  }
  /** Run fn with every cosmetic roll passing (DD.rng.next() = 0) and every bark recorded as "defId:key-or-line". */
  function barksWithRollsPassing(fn) {
    const out = [], bark0 = A().bark, next0 = DD.rng.next;
    A().bark = function (u, key) { const got = bark0.apply(this, arguments); if (got) out.push((u && u.defId) + ':' + key); return got; };
    DD.rng.next = function () { return 0; };
    try { fn(); } finally { A().bark = bark0; DD.rng.next = next0; }
    return out;
  }
  function sealsOn(u) { return DD.Dorkhai.sealsOf(u); }

  T.suite('integration: h21 — her sidequest and his jobs at once: two rows in two sections, his priscilla_job then her quest_given, one kill bags + pays the bounty to her + the Admin Fee, the final kill completes both, the fight-end pass closes the rest', function (t) {
    if (!ready(t)) return;
    const p0 = DD.problems.length;
    const s = fight({ seed: 'int-h21-a', order: ['dorkhai', 'priscilla', 'test_knight'],
      heroes: [{ id: 'dorkhai', x: 2, y: 4, hp: 20 }, { id: 'priscilla', x: 3, y: 4 }, { id: 'test_knight', x: 2, y: 7 }],
      enemies: [{ id: 'test_grunt', x: 4, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }, { id: 'test_grunt', x: 6, y: 3 }] });
    const d = hero('dorkhai'), p = hero('priscilla'), k = hero('test_knight'), g = foes();
    if (!t.ok(!!(d && p && k) && g.length === 3 && DD.Combat.current() === d, 'premise: his turn first, three grunts')) return;
    const side = DD.Priscilla.recordOf(p, s);
    t.ok(!!side && side.kind === 'pri_q_corpses' && side.status === 'open' && side.giverId === null, 'her sidequest: Corpses, open, from her absent master (no giver)');
    // the beat order: his priscilla_job line, then her quest_given reply (the piece's announce), nothing in between
    const beats = barksWithRollsPassing(function () { post(t, d, 'dor_days_work', p); });
    const iJob = beats.indexOf('dorkhai:priscilla_job'), iGiven = beats.indexOf('priscilla:quest_given');
    t.ok(iJob >= 0 && iGiven === iJob + 1, 'the beat order: his priscilla_job, then her quest_given (' + beats.join(', ') + ')');
    const work = Q().list(s, { kind: 'dor_q_work' })[0];
    t.ok(!!work && work.holder === p.id && work.status === 'open', 'A Day\'s Work on her (her sidequest never blocks one of his jobs)');
    // two rows that name her, one in each section: hers first (it started at combat start), then his jobs
    const rows = Q().rows(s);
    const keys = rows.map(function (r) { return r.group.key; }).filter(function (key, i, a) { return a.indexOf(key) === i; });
    t.ok(keys.length === 2 && /^pri:/.test(keys[0]) && /^dor:/.test(keys[1]), 'two sections, her sidequest\'s first (' + keys.join(' / ') + ')');
    t.eq(rows.filter(function (r) { return r.holder === p.id; }).map(function (r) { return r.kind; }).join(','), 'pri_q_corpses,dor_q_work', 'two rows name her: her errand, his job');
    // one kill: her own kill of the WANTED foe bags on the spot, the bounty pays her, his Admin Fee fires (once a round)
    post(t, d, 'dor_dead_alive', g[0]);
    const bounty = Q().list(s, { kind: 'dor_q_bounty' })[0];
    const have0 = side.have, hp0 = d.hp;
    const healed = lifts(function () { A().damage(p, g[0], 999); });
    t.eq(side.have, have0 + 1, 'her own kill: bagged on the spot (' + side.have + '/' + side.need + ')');
    t.ok(!!bounty && bounty.status === 'done' && bounty.claimant === p.id, 'the bounty paid to her');
    t.ok(work.status === 'done' && work.claimant === p.id, 'the same deed finished A Day\'s Work (999 damage)');
    t.eq(sealsOn(p), 2, 'two Guild Seals on her: one a job');
    t.eq(d.hp, Math.min(d.maxHp, hp0 + DD.Dorkhai.feeOf(d)), 'the Admin Fee once (' + hp0 + ' → ' + d.hp + '), not once a job');
    t.eq(healed.filter(function (h) { return /^lift:dorkhai>dorkhai/.test(h); }).length, 1, 'one lift:dorkhai, on himself (' + healed.join(', ') + ')');
    t.eq(healed.filter(function (h) { return !/^lift:(dorkhai>dorkhai|priscilla>priscilla)/.test(h); }).join(','), '', 'neither heals anybody else');
    // a kill that is not hers, far from her, drops a specimen out of her reach; then the final kill completes both
    A().damage(k, g[1], 999);
    t.eq(s.result || null, null, 'premise: one grunt still stands');
    post(t, d, 'dor_dead_alive', g[2]);
    post(t, d, 'dor_escort', k);
    const bounty2 = Q().list(s, { kind: 'dor_q_bounty' })[1], esc = Q().list(s, { kind: 'dor_q_escort' })[0];
    t.ok(!!bounty2 && !!esc && esc.status === 'open', 'premise: a second WANTED notice and an escort notice open');
    const doneEarly = side.status === 'done';
    A().damage(p, g[2], 999);
    t.eq(s.result, 'victory', 'the last kill ended the fight');
    t.eq(side.status, 'done', 'her sidequest done' + (doneEarly ? ' (already, need ' + side.need + ')' : ' by the final kill (' + side.have + '/' + side.need + ')'));
    t.ok(!!bounty2 && bounty2.status === 'done' && bounty2.claimant === p.id, 'the final kill paid the second bounty to her too');
    t.eq(esc && esc.status, 'over', 'the fight-end pass closed the escort notice nobody finished ("over")');
    t.eq(Q().list(s, { open: true }).length, 0, 'nothing open after the pass');
    t.ok(A().hasStatus(p, 'pri_gold_star') && sealsOn(p) === DD.Dorkhai.capOf(d), 'both rewards on her: the Gold Star and ' + sealsOn(p) + ' seals (the cap)');
    t.eq(DD.problems.slice(p0).filter(function (x) { return /Error in|quest/i.test(x); }).join(' | '), '', 'no swallowed error or quest warning');
  });

  T.suite('integration: h21 — her Gold Star and a Guild Seal on one turn: 4 AP and +1 a hit; report(cs) of that fight (records, uptime of both rewards, the seal tally)', function (t) {
    if (!ready(t)) return;
    const s = fight({ seed: 'int-h21-b', errand: 'pri_q_lunchbox', order: ['dorkhai', 'priscilla', 'test_knight'],
      heroes: [{ id: 'dorkhai', x: 1, y: 4 }, { id: 'priscilla', x: 3, y: 4 }, { id: 'test_knight', x: 1, y: 8 }],
      enemies: [{ id: 'test_grunt', x: 4, y: 4 }, { id: 'test_grunt', x: 5, y: 6, hpMult: 3 }] });
    const d = hero('dorkhai'), p = hero('priscilla'), g = foes();
    if (!t.ok(!!(d && p) && g.length === 2 && DD.Combat.current() === d, 'premise: his turn first, two grunts')) return;
    const side = DD.Priscilla.recordOf(p, s);
    t.eq(side && side.need, 1, 'two goblins: Goblin Lunchboxes needs 1 (the spare rule)');
    post(t, d, 'dor_dead_alive', g[0]);
    DD.Combat.giveTurnTo(p);
    t.eq(DD.Combat.current(), p, 'premise: her turn');
    const hp1 = g[1].hp;
    use(t, p, p.basic, g[1], 'Magic Missile (Singular) at the far grunt (no reward yet)');
    const base = hp1 - g[1].hp;
    const ap0 = p.ap;
    A().damage(p, g[0], 999);
    t.ok(side.status === 'done' && A().hasStatus(p, 'pri_gold_star'), 'her kill completed her errand: the Gold Star');
    t.eq(p.ap, ap0 + 1, '"+1 AP now" on her own turn');
    t.eq(sealsOn(p), 1, 'and the bounty\'s seal');
    // her next turn: the star's +1 AP at her turn start, the seal's +1 on her hit
    let guard = 0;
    DD.Combat.endTurn();
    while (DD.Combat.current() !== p && !s.result && guard++ < 12) DD.Combat.endTurn();
    t.eq(DD.Combat.current(), p, 'premise: her next turn');
    t.eq(p.ap, p.maxAp + 1, 'Gold Star + seal turn: ' + p.ap + ' AP (her ' + p.maxAp + ' + 1)');
    const hp2 = g[1].hp, tally0 = (Q().report(s).tally['dorkhai.sealDmg'] || 0);
    use(t, p, p.basic, g[1], 'Magic Missile (Singular) with a seal');
    t.eq(hp2 - g[1].hp, base + 1, 'the hit deals ' + (hp2 - g[1].hp) + ' (' + base + ' + 1 for the seal)');
    const rep = Q().report(s);
    t.eq(JSON.stringify(JSON.parse(JSON.stringify(rep))), JSON.stringify(rep), 'report(cs) is plain data');
    t.eq(rep.records.map(function (r) { return r.kind + ':' + r.status + ':' + r.claimant; }).join(' '), 'pri_q_lunchbox:done:priscilla dor_q_bounty:done:priscilla', 'report records (def ids)');
    const up = rep.uptime.priscilla || { turns: 0, held: {} };
    t.ok(up.turns >= 1 && up.held.pri_gold_star >= 1 && up.held.dor_seal >= 1, 'uptime: her turn starts held the Gold Star and a seal (' + JSON.stringify(up) + ')');
    t.eq((rep.tally['dorkhai.sealDmg'] || 0) - tally0, 1, 'tally dorkhai.sealDmg counts the seal\'s +1 (' + JSON.stringify(rep.tally) + ')');
    t.log('report(cs): ' + JSON.stringify({ records: rep.records.length, uptime: rep.uptime, tally: rep.tally }));
  });

  T.suite('integration: h21 — his Pest Control is paid by her Polymorph; her down withdraws his job and keeps her sidequest', function (t) {
    if (!ready(t)) return;
    const s = fight({ seed: 'int-h21-c', order: ['dorkhai', 'priscilla', 'test_knight'],
      heroes: [{ id: 'dorkhai', x: 1, y: 4 }, { id: 'priscilla', x: 3, y: 4 }, { id: 'test_knight', x: 1, y: 8 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }, { id: 'test_grunt', x: 8, y: 1 }] });
    const d = hero('dorkhai'), p = hero('priscilla'), g = foes();
    if (!t.ok(!!(d && p) && DD.Combat.current() === d, 'premise: his turn first')) return;
    const side = DD.Priscilla.recordOf(p, s);
    post(t, d, 'dor_pest', p);
    const pest = Q().list(s, { kind: 'dor_q_pest' })[0];
    DD.Combat.giveTurnTo(p);
    use(t, p, slotOf(p, 'pri_polymorph'), g[0], 'Polymorph (Newt-ish) on the near grunt');
    t.log('the grunt\'s statuses after Polymorph: ' + (g[0].statuses || []).map(function (x) { return x.id; }).join(', '));
    t.ok(!!pest && pest.status === 'done' && pest.claimant === p.id, 'Pest Control paid by her Polymorph (' + (pest && pest.status) + ')');
    t.eq(sealsOn(p), 1, 'one seal on her');
    // his next turn: a fresh job on her, then she goes down: his job comes down, her sidequest stays
    DD.Combat.giveTurnTo(d);
    post(t, d, 'dor_days_work', p);
    const work = Q().list(s, { kind: 'dor_q_work' })[0];
    A().damage(null, p, 999);
    t.ok(p.downed && !p.dead, 'premise: she is down');
    t.eq(work && work.status, 'withdrawn', 'his job on her: withdrawn');
    t.eq(side.status, 'open', 'her sidequest: still open (she bags again once she is up)');
    t.eq(sealsOn(p), 0, 'the down wiped her seal (a quest reward is lost when the hero goes down)');
  });

  T.suite('integration: h21 — Betty kills a WANTED foe that is also her corpse target: his leftovers heal him, the specimen is Nibbled, the bounty pays the killer', function (t) {
    if (!ready(t, ['betty'])) return;
    const s = fight({ seed: 'int-h21-d', order: ['dorkhai', 'betty', 'priscilla'],
      heroes: [{ id: 'dorkhai', x: 2, y: 4 }, { id: 'priscilla', x: 1, y: 8 }, { id: 'betty', x: 4, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }, { id: 'test_grunt', x: 8, y: 1 }] });
    const d = hero('dorkhai'), b = hero('betty'), p = hero('priscilla'), g = foes()[0];
    const side = DD.Priscilla.recordOf(p, s);
    post(t, d, 'dor_dead_alive', g);
    const bounty = Q().list(s, { kind: 'dor_q_bounty' })[0];
    b.hp = Math.max(1, b.maxHp - 10);
    const hp0 = b.hp, n0 = specimens().length;
    A().damage(b, g, 999);
    t.ok(b.hp > hp0, 'Betty\'s leftovers still heal him (' + hp0 + ' → ' + b.hp + ')');
    t.ok(!!bounty && bounty.status === 'done' && bounty.claimant === b.id, 'the bounty pays Betty, the killer');
    const spec = specimens().filter(function (tl) { return /\(Nibbled\)/.test(tl.obj.label || ''); })[0];
    t.ok(specimens().length === n0 + 1 && !!spec, 'her specimen dropped Nibbled (' + (spec && spec.obj.label) + ')');
    t.ok(side.status === 'open' && side.have === 0, 'it waits for her to bag it (it still counts)');
  });

  T.suite('integration: h21 — a corgi\'s kill of a WANTED foe pays Ellaria and drops her specimen', function (t) {
    if (!ready(t, ['ellaria']) || !DD.Ellaria) return;
    const s = fight({ seed: 'int-h21-e', order: ['dorkhai', 'ellaria', 'priscilla'],
      heroes: [{ id: 'dorkhai', x: 2, y: 4 }, { id: 'ellaria', x: 4, y: 3 }, { id: 'priscilla', x: 1, y: 8 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }, { id: 'test_grunt', x: 8, y: 1 }] });
    const d = hero('dorkhai'), e = hero('ellaria'), g = foes()[0];
    const corgi = s.units.filter(function (u) { return u.defId === DD.Ellaria.CORGI && e && u.ownerId === e.id && !u.dead; })[0];
    if (!t.ok(!!(d && e && corgi), 'premise: Ellaria\'s corgi is on the board')) return;
    post(t, d, 'dor_dead_alive', g);
    const bounty = Q().list(s, { kind: 'dor_q_bounty' })[0], n0 = specimens().length;
    A().damage(corgi, g, 999);
    t.ok(!!bounty && bounty.status === 'done' && bounty.claimant === e.id, 'the corgi\'s kill pays its owner, Ellaria (claimant ' + (bounty && bounty.claimant) + ')');
    t.ok(sealsOn(e) === 1 && sealsOn(corgi) === 0, 'the seal goes on Ellaria, never on the corgi');
    t.eq(specimens().length, n0 + 1, 'and the kill drops a specimen for Priscilla\'s errand');
    t.ok(Q().rows(s).every(function (r) { return r.holder !== corgi.id; }), 'no row names the corgi as a holder');
  });

  T.suite('integration: h21 — the Hjalmar exchanges play only with both of them (his hello at his first turn start; not without Hjalmar; skipped beside Biz)', function (t) {
    if (!ready(t, ['hjalmar'])) return;
    const HJ = DD.Dorkhai.HJ, lines = {};
    Object.keys(HJ).forEach(function (k) { HJ[k].forEach(function (pair) { pair.forEach(function (l) { lines[l[1]] = 1; }); }); });
    function hello(heroes, tag) {
      const said = barksWithRollsPassing(function () {
        fight({ seed: 'int-h21-hj-' + tag, order: heroes.map(function (h) { return h.id; }), heroes: heroes,
          enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
      });
      return said.filter(function (x) { return lines[x.slice(x.indexOf(':') + 1)]; });
    }
    const both = hello([{ id: 'dorkhai', x: 2, y: 4 }, { id: 'hjalmar', x: 3, y: 5 }, { id: 'priscilla', x: 1, y: 7 }], 'both');
    t.ok(both.some(function (x) { return /^hjalmar:/.test(x); }) && both.some(function (x) { return /^dorkhai:/.test(x); }), 'with both: the hello exchange plays, a line each (' + both.join(' | ') + ')');
    const alone = hello([{ id: 'dorkhai', x: 2, y: 4 }, { id: 'priscilla', x: 1, y: 7 }], 'alone');
    t.eq(alone.join(' | '), '', 'without Hjalmar: no exchange line at all');
    if (DD.getHero('biz')) {
      const biz = hello([{ id: 'dorkhai', x: 2, y: 4 }, { id: 'hjalmar', x: 3, y: 5 }, { id: 'biz', x: 1, y: 7 }], 'biz');
      t.eq(biz.join(' | '), '', 'with Biz beside them: the hello is skipped (one Hjalmar gag a fight start, D12)');
    }
  });
})();

// h23 (plan .tmp/h23/plan.md §2.3, D19): Deckard and Rai'el beside the cast their interplay rules name: Pebbles (lines only, no
// bonus), Master Dorkhai (jobs and Guild Seals), Priscilla (errands) and each other. Real kits; each scenario is its own
// sandbox and skips when a file it needs is not loaded (isolated runs). Nothing here pins a number the hero suites own.
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;
  const A = function () { return DD.Act; };
  const Q = function () { return DD.Quests; };
  const S = function () { return DD.Combat.state; };

  function ready(t, more) {
    const ids = ['deckard', 'rael'].concat(more || []);
    const miss = ids.filter(function (id) { return !DD.getHero(id); });
    if (miss.length || !DD.Deckard || !DD.Rael || !DD.getEnemy('test_grunt')) {
      t.skip('needs ' + (miss.join(', ') || 'tests/fixtures.js') + ' (isolated run)');
      return false;
    }
    return true;
  }
  function questsReady(t) {
    if (!DD.getHero('dorkhai') || !DD.Dorkhai || !DD.Quests || DD.Quests.stub || !DD.getQuestKind('dor_q_work')) { t.skip('needs dorkhai.js and the quest piece (isolated run)'); return false; }
    return true;
  }
  /** A sandbox that never ends on its own; cfg.errand pins Priscilla's errand (Corpses) while she is in the party. */
  function fight(cfg) {
    const pri = DD.Priscilla && (cfg.heroes || []).some(function (h) { return h.id === 'priscilla'; });
    if (pri) DD.Priscilla.force(cfg.errand || 'pri_q_corpses');
    try {
      DD.Combat.sandbox(Object.assign({
        w: 12, h: 10, seed: cfg.seed || 'int-h23', enemyAi: false, cameo: false, enemies: [],
        objective: { type: 'custom', text: 'h23 together' }, encounter: { id: 'int_h23_arena', checkObjective: function () { return null; } },
      }, cfg, { heroes: (cfg.heroes || []).map(function (h) { return Object.assign({ level: 1, skills: [] }, h); }) }));
    } finally { if (pri) DD.Priscilla.force(null); }
    return S();
  }
  function hero(id) { return S().units.filter(function (u) { return u.defId === id && u.kind === 'hero'; })[0] || null; }
  function foes() { return S().units.filter(function (u) { return u.side === 'enemy' && !u.dead; }); }
  function orbOf() { return DD.Rael.orbOf(hero('rael')); }
  function has(u, id) { return A().hasStatus(u, id); }
  function burn(u) { const st = A().getStatus(u, 'burn'); return st ? st.stacks : 0; }
  function lost(u, fn) { const h = u.hp; fn(); return h - u.hp; }
  function specimens() { return S().grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'pri_specimen'; }); }
  /** The slot for a skill id on a unit at a level (added when missing; his signature with the Hype filled). */
  function slotOf(u, id, level) {
    if (/_signature$/.test(id)) { S().hype = 100; return u.signature; }
    if (/_basic$/.test(id)) return u.basic;
    let sl = (u.skills || []).filter(function (x) { return x.id === id; })[0];
    if (!sl) { sl = A().makeSlot(id, level || 1); u.skills.push(sl); }
    if (level) sl.level = level;
    sl.cd = 0; sl.fresh = false;
    return sl;
  }
  /** Use a skill with AP and cooldowns topped up; the target is a unit or a tile. */
  function cast(t, u, id, level, target, label) {
    u.ap = 9;
    A().resetCooldowns(u);
    const sl = slotOf(u, id, level), x = target ? target.x : u.x, y = target ? target.y : u.y;
    const why = DD.Combat.canUse(u, sl);
    const ok = why === true && DD.Combat.useSkill(u, sl, x, y);
    if (t) t.ok(ok, (label || id + ' L' + (level || 1)) + ' @' + x + ',' + y + (why === true ? '' : ' (' + why + ')'));
    return ok;
  }
  function post(t, d, id, target) { return cast(t, d, id, 1, target, 'Master Dorkhai posts ' + id + ' on ' + target.name); }
  function backTo(u) {
    for (let i = 0; i < 10; i++) { DD.Combat.endTurn(); if (DD.Combat.current() === u) return true; }
    return false;
  }
  /** Every bark tried while fn runs, the cosmetic roll passing (DD.rng.next() = 0), as "defId:line". */
  function barksPassing(fn) {
    const out = [], b = A().bark, rn = DD.rng.next;
    A().bark = function (u, key) { const got = b.apply(this, arguments); if (got) out.push((u && u.defId) + ':' + key); return got; };
    DD.rng.next = function () { return 0; };
    try { fn(); } finally { A().bark = b; DD.rng.next = rn; }
    return out;
  }
  function lifts(fn) {
    const list = [], orig = A().heal;
    A().heal = function (src, target, n, opts) {
      const got = orig.apply(this, arguments);
      if (!A().simulating && opts && /^lift:/.test(String(opts.via))) list.push(String(opts.via) + '>' + (target && target.defId) + ' +' + got);
      return got;
    };
    try { fn(); } finally { A().heal = orig; }
    return list;
  }
  function fear(f, by) { return A().addStatus(f, 'dec_fear', { turns: 1 }, by); }
  function foeHit(src, target, n) { return A().damage(src, target, n, { skill: { id: 'test_grunt_stab', name: 'Stab', tags: [] }, cause: 'skill' }); }
  function pebLines() {
    const m = {};
    Object.keys(DD.Rael.PEB).forEach(function (k) { DD.Rael.PEB[k].forEach(function (pair) { pair.forEach(function (l) { if (l[0] !== 'log') m[l[1]] = k; }); }); });
    return m;
  }

  // ---- Rai'el and Pebbles: lines only ----------------------------------------------------------------------------------
  T.suite('integration: h23 - Rai\'el with Pebbles: the pair\'s lines play only with both of them, and every number is the same with a stand-in fire ally', function (t) {
    if (!ready(t, ['pebbles', 'test_mage'])) return;
    const lines = pebLines();
    t.ok(Object.keys(lines).length >= 30, 'premise: the pair has its pool (' + Object.keys(lines).length + ' lines)');
    /** One scripted round of his, played beside `ally`; returns the numbers (never the log) and the pair lines said. */
    function board(ally) {
      let snap = null;
      const said = barksPassing(function () {
        fight({ seed: 'int-h23-pair', order: ['rael', ally], heroes: [{ id: 'rael', x: 2, y: 4 }, { id: ally, x: 2, y: 6 }],
          enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 8 }, { id: 'test_grunt', x: 6, y: 5, hpMult: 8 }, { id: 'test_grunt', x: 9, y: 4, hpMult: 8 }] });
        const r = hero('rael');
        cast(null, r, 'rae_orb', 2, { x: 5, y: 4 });
        const o = orbOf();
        if (o) { o.ap = 2; cast(null, o, 'rae_scorch', 1, o); }
        cast(null, r, 'rae_stick', 2, foes()[0]);
        cast(null, r, 'rae_wildfire', 2, { x: 7, y: 5 });
        cast(null, r, 'rae_signature', 1, o || r);
        const s = S(), surf = [];
        for (let x = 0; x < 12; x++) for (let y = 0; y < 10; y++) { const tl = DD.Grid.tile(x, y); if (tl && tl.surface) surf.push(x + ',' + y + ':' + tl.surface.id); }
        snap = JSON.stringify({
          u: s.units.filter(function (u) { return u.defId !== ally; }).map(function (u) {
            return [u.defId, u.hp, u.x, u.y, u.ap, u.block, (u.statuses || []).map(function (x) { return x.id + x.stacks + ':' + x.turns; }).join('+')];
          }), hype: s.hype, rng: s.rng.getState(), surf: surf });
      });
      return { snap: snap, said: said.filter(function (x) { return lines[x.slice(x.indexOf(':') + 1)]; }) };
    }
    const withPeb = board('pebbles'), withMage = board('test_mage');
    t.ok(withPeb.said.length >= 2, 'with Pebbles the exchanges play (' + withPeb.said.length + ' lines)');
    t.ok(withPeb.said.some(function (x) { return /^rael:/.test(x); }) && withPeb.said.some(function (x) { return /^pebbles:/.test(x); }), 'a line from each of them');
    t.eq(withMage.said.join(' | '), '', 'beside a stand-in fire ally not one pair line plays');
    t.eq(withPeb.snap, withMage.snap, 'every number of the round (HP, tiles, AP, statuses, Hype, Wildfire, the state.rng stream) is identical with Pebbles or a stand-in');
    // without any ally: no line either; and with Pebbles DOWN the only line is his pdown one
    const alone = barksPassing(function () { fight({ seed: 'int-h23-pair-alone', heroes: [{ id: 'rael', x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 8 }] }); cast(null, hero('rael'), 'rae_orb', 1, { x: 4, y: 4 }); });
    t.eq(alone.filter(function (x) { return lines[x.slice(x.indexOf(':') + 1)]; }).join(' | '), '', 'alone: no pair line');
    fight({ seed: 'int-h23-pair-down', order: ['rael', 'pebbles'], heroes: [{ id: 'rael', x: 2, y: 4 }, { id: 'pebbles', x: 2, y: 6 }], enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 8 }] });
    const said = barksPassing(function () { A().damage(null, hero('pebbles'), 999, { cause: 'other' }); });
    const pair = said.filter(function (x) { return lines[x.slice(x.indexOf(':') + 1)]; });
    t.ok(hero('pebbles').downed && pair.every(function (x) { return lines[x.slice(x.indexOf(':') + 1)] === 'pdown'; }), 'Pebbles down: only pdown lines (' + pair.join(' | ') + ')');
    const after = barksPassing(function () { cast(null, hero('rael'), 'rae_orb', 1, { x: 4, y: 4 }); });
    t.eq(after.filter(function (x) { return lines[x.slice(x.indexOf(':') + 1)] === 'orb'; }).join(' | '), '', 'and with Pebbles down the orb exchange stays silent');
  });

  // ---- Master Dorkhai's jobs on Rai'el --------------------------------------------------------------------------------
  T.suite('integration: h23 - A Day\'s Work on Rai\'el counts the orb\'s damage for him; a Guild Seal adds +1 to his own hits and never to the orb\'s', function (t) {
    if (!ready(t) || !questsReady(t)) return;
    const s = fight({ seed: 'int-h23-work', order: ['dorkhai', 'rael'], heroes: [{ id: 'dorkhai', x: 2, y: 5 }, { id: 'rael', x: 3, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 12 }, { id: 'test_grunt', x: 6, y: 5, hpMult: 12 }, { id: 'test_grunt', x: 10, y: 8 }] });
    const d = hero('dorkhai'), r = hero('rael');
    if (!t.ok(!!(d && r) && DD.Combat.current() === d, 'premise: his turn first')) return;
    post(t, d, 'dor_days_work', r);
    const work = Q().list(s, { kind: 'dor_q_work' })[0];
    t.ok(!!work && work.holder === r.id && work.status === 'open', 'A Day\'s Work posted on Rai\'el');
    DD.Combat.giveTurnTo(r);
    cast(t, r, 'rae_orb', 1, { x: 5, y: 4 });
    const o = orbOf();
    if (!t.ok(!!o, 'premise: the orb is out')) return;
    t.eq(Q().ownerOf(o, s), r, 'the quest piece folds the orb into Rai\'el');
    o.ap = 2;
    const have0 = work.have, f1 = foes()[0], f2 = foes()[1];
    const d1 = lost(f1, function () { cast(t, o, 'rae_scorch', 1, o, 'the orb Scorches'); });
    const d2 = f2.maxHp - f2.hp;
    // the live numbers (the Dec 2 tune moved Scorch I 3 -> 5 and Strike a Match 4 -> 3): read, never pinned
    const SC = DD.skillLevel(DD.getSkill('rae_scorch'), 1).dmg, MATCH = DD.skillLevel(DD.getSkill('rae_basic'), 1);
    t.eq(d1, SC, 'the orb\'s Scorch deals ' + SC + ' (Scorch I) to a foe');
    t.eq(work.have - have0, d1 + d2, 'the job counts the orb\'s damage for Rai\'el (' + (work.have - have0) + ' = ' + d1 + ' + ' + d2 + ')');
    // a seal on Rai'el: his own hit +1 a seal, the orb's Scorch (next turn) unchanged. Since Scorch I is 5 the two Scorches
    // finish the job (8), which already paid him a seal: read his seals rather than assume one
    A().addStatus(r, 'dor_seal', { stacks: 1 }, d);
    const seals = DD.Dorkhai.sealsOf(r);
    t.ok(seals >= 1, 'premise: Rai\'el holds ' + seals + ' Guild Seal(s) (the job ' + work.status + ')');
    const base = lost(f1, function () { cast(t, r, 'rae_basic', 1, f1, 'Strike a Match with a seal'); });
    t.eq(base, MATCH.dmg + seals, 'his own hit: ' + MATCH.dmg + ' + ' + seals + ' for the seal(s)');
    t.ok(backTo(r), 'back to Rai\'el');
    const sealed = lost(f2, function () { cast(t, o, 'rae_scorch', 1, o, 'the orb Scorches with a seal on Rai\'el'); });
    t.eq(sealed, SC, 'the orb\'s Scorch with a seal on Rai\'el: still ' + SC + ' (the seal is on the hero, never on the orb)');
    t.eq(DD.Dorkhai.sealsOf(o), 0, 'the orb holds no seal');
  });

  // ---- Master Dorkhai's jobs on Deckard ---------------------------------------------------------------------------------
  T.suite('integration: h23 - Frightened never pays Pest Control while Charm and Confuse do; the form and a Guild Seal on one hit (+2 and +1)', function (t) {
    if (!ready(t) || !questsReady(t)) return;
    const s = fight({ seed: 'int-h23-pest', order: ['dorkhai', 'deckard'], heroes: [{ id: 'dorkhai', x: 2, y: 5 }, { id: 'deckard', x: 3, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 12 }, { id: 'test_grunt', x: 6, y: 5, hpMult: 12 }, { id: 'test_grunt', x: 6, y: 3, hpMult: 12 }] });
    const d = hero('dorkhai'), k = hero('deckard');
    if (!t.ok(!!(d && k) && DD.Combat.current() === d, 'premise: his turn first')) return;
    t.ok(DD.Dorkhai.CONTROL.indexOf('dec_fear') < 0 && !A().isStunLike('dec_fear'), 'Frightened is in neither Pest Control\'s list nor stun-like');
    post(t, d, 'dor_pest', k);
    const pest = Q().list(s, { kind: 'dor_q_pest' })[0];
    DD.Combat.giveTurnTo(k);
    A().addStatus(k, 'dec_dread', { turns: 9 }, k);
    const f1 = foes()[0];
    cast(t, k, 'dec_example', 2, f1, 'Make an Example frightens a foe (the form)');
    t.ok(has(f1, 'dec_fear'), 'premise: the foe is Frightened');
    t.eq(pest && pest.status, 'open', 'Frightened pays nothing: Pest Control is still open');
    cast(t, k, 'dec_sweet', 1, foes()[1], 'Sweet Nothings charms a foe');
    t.ok(!!pest && pest.status === 'done' && pest.claimant === k.id, 'Charm pays it (to Deckard)');
    t.eq(DD.Dorkhai.sealsOf(k), 1, 'one Guild Seal on him');
    // a second job, paid by Confused (Fair Trade)
    DD.Combat.giveTurnTo(d);
    post(t, d, 'dor_pest', k);
    const pest2 = Q().list(s, { kind: 'dor_q_pest' })[1];
    DD.Combat.giveTurnTo(k);
    cast(t, k, 'dec_trade', 1, foes()[2] || f1, 'Fair Trade confuses a foe');
    t.ok(!!pest2 && pest2.status === 'done', 'Confused pays it too (' + (pest2 && pest2.status) + ')');
    // the form (+2) and the seals (+1 each) on ONE skill hit: Wicked Glamour I, 8
    const seals = DD.Dorkhai.sealsOf(k);
    const g = foes()[2] || f1;
    g.hp = g.maxHp;
    const hit = lost(g, function () { cast(t, k, 'dec_glamour', 1, g, 'Wicked Glamour in the form with ' + seals + ' seal(s)'); });
    t.eq(hit, 8 + 2 + seals, 'Wicked Glamour: 8 + 2 (the form) + ' + seals + ' (the seals) = ' + (8 + 2 + seals));
    t.ok(has(g, 'dec_fear'), 'and the same hit frightens it');
  });

  // ---- fear on a boss, a stun-immune foe, an immovable foe; Dread Dividend on anyone's kill ---------------------------------
  T.suite('integration: h23 - Deckard\'s fear: a boss and an immovable foe stay put but hit him for half, a stun-immune foe is still Frightened and flees; a kill by Rai\'el pays Dread Dividend', function (t) {
    if (!ready(t)) return;
    fight({ seed: 'int-h23-fear', order: ['deckard', 'rael'], heroes: [{ id: 'deckard', x: 2, y: 4 }, { id: 'rael', x: 2, y: 6 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 3, hpMult: 12 }, { id: 'test_grunt', x: 5, y: 4, hpMult: 12 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 12 }, { id: 'test_grunt', x: 9, y: 9 }] });
    const k = hero('deckard'), r = hero('rael'), g = foes();
    const DIV = DD.Deckard.DIV;   // the live Dread Dividend (Dec 2 tune: 4 -> 5)
    g[0].isBoss = true;
    g[1].flags = Object.assign({}, g[1].flags, { immovable: true });
    g[2].flags = Object.assign({}, g[2].flags, { stunImmune: true });
    A().addStatus(k, 'dec_dread', { turns: 9 }, k);
    cast(t, k, 'dec_glamour', 1, g[0], 'Wicked Glamour on the boss');
    cast(t, k, 'dec_glamour', 1, g[1], 'Wicked Glamour on the immovable foe');
    cast(t, k, 'dec_glamour', 1, g[2], 'Wicked Glamour on the stun-immune foe');
    t.ok(g.slice(0, 3).every(function (f) { return has(f, 'dec_fear'); }), 'all three are Frightened (fear is not a stun)');
    g.slice(0, 3).forEach(function (f) { f.hp = f.maxHp; });
    const at = g.slice(0, 3).map(function (f) { return f.x + ',' + f.y; });
    g.slice(0, 3).forEach(function (f) { DD.Hooks.fire('onTurnStart', f, f); });
    t.eq(g[0].x + ',' + g[0].y, at[0], 'the boss stands its ground');
    t.eq(g[1].x + ',' + g[1].y, at[1], 'the immovable foe stands its ground');
    t.ok(g[2].x >= 7 && g[2].y === 5, 'the stun-immune foe flees from him (' + at[2] + ' -> ' + g[2].x + ',' + g[2].y + ')');
    // the boss and the immovable foe hit him for half (8 -> 4); the foe that fled this turn leaves him alone (0); a calm foe hits for 8 (the form is off here)
    A().removeStatus(k, 'dec_dread', { silent: true });
    [[g[0], 4, 'the boss hits him for half (8 -> 4)'], [g[1], 4, 'the immovable foe hits him for half (8 -> 4)'],
      [g[2], 0, 'the stun-immune foe, on the turn it fled, deals him nothing (8 -> 0)']].forEach(function (c) {
      k.hp = k.maxHp;
      t.eq(lost(k, function () { foeHit(c[0], k, 8); }), c[1], c[2]);
    });
    k.hp = k.maxHp;
    t.eq(lost(k, function () { foeHit(g[3], k, 8); }), 8, 'a calm foe hits him for the full 8');
    // Dread Dividend: a Frightened foe killed by RAI'EL's hit heals Deckard (DIV, once a round), nobody else
    k.hp = 10;
    const f = g[2];
    f.hp = 1;
    fear(f, k);
    const got = lifts(function () { A().damage(r, f, 999, { cause: 'skill', skill: { id: 'rae_basic', name: 'Strike a Match', tags: ['fire'] } }); });
    t.eq(got.join(','), 'lift:deckard>deckard +' + DIV, 'a kill by Rai\'el of a foe Deckard Frightened: Dread Dividend, +' + DIV + ', to him alone (' + got.join(', ') + ')');
    t.eq(k.hp, 10 + DIV, 'Deckard 10 -> ' + (10 + DIV));
    // fleeing never kills: a Frightened foe at 1 HP flees and lives (no heal)
    const h = g[3];
    h.hp = 1; fear(h, k);
    const got2 = lifts(function () { DD.Hooks.fire('onTurnStart', h, h); });
    t.ok(!h.dead && h.hp === 1 && got2.length === 0, 'fleeing never kills (the foe lives at 1 HP, no Dread Dividend)');
  });

  // ---- Priscilla's errand with both ---------------------------------------------------------------------------------
  T.suite('integration: h23 - Priscilla\'s errand: a Wildfire kill drops a specimen like any kill (Marshmallow Break pays Rai\'el once); a flight never kills, so no specimen from it', function (t) {
    if (!ready(t, ['priscilla']) || !DD.Priscilla || !DD.Quests || DD.Quests.stub || !DD.getQuestKind('pri_q_corpses')) { t.skip('needs priscilla.js and the quest piece (isolated run)'); return; }
    const s = fight({ seed: 'int-h23-pri', order: ['rael', 'deckard', 'priscilla'], heroes: [{ id: 'rael', x: 2, y: 4 }, { id: 'deckard', x: 2, y: 6 }, { id: 'priscilla', x: 1, y: 8 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4 }, { id: 'test_grunt', x: 9, y: 8, hpMult: 6 }, { id: 'test_grunt', x: 9, y: 2, hpMult: 6 }] });
    const r = hero('rael'), k = hero('deckard'), p = hero('priscilla'), side = DD.Priscilla.recordOf(p, s);
    if (!t.ok(!!(r && k && p && side) && DD.Combat.current() === r, 'premise: Rai\'el first, her errand drawn')) return;
    t.eq(side.kind, 'pri_q_corpses', 'her errand: Corpses');
    const f = foes()[0];
    f.hp = 1;
    r.hp = 12;
    const n0 = specimens().length, have0 = side.have;
    const got = lifts(function () {
      cast(t, r, 'rae_wildfire', 1, f, 'Wildfire under a foe at 1 HP');
      backTo(r);
    });
    t.ok(f.dead, 'the foe burned to death (' + f.hp + ')');
    t.eq(specimens().length + (side.have - have0), n0 + 1, 'its death left one specimen for her (on the floor or bagged: ' + specimens().length + ' there, have ' + side.have + ')');
    t.ok(got.every(function (x) { return x.indexOf('lift:rael>rael') === 0; }) && got.length <= 1, 'whatever healed, it was Rai\'el\'s Marshmallow Break on Rai\'el, once (' + got.join(', ') + ')');
    t.log('Wildfire kill: lifts ' + (got.join(', ') || 'none') + '; specimens ' + specimens().length + ', her have ' + side.have + '/' + side.need);
    // a flight: a Frightened foe at 1 HP flees; nothing dies of it and nothing drops
    const g = foes()[0];
    g.hp = 1;
    fear(g, k);
    const n1 = specimens().length, have1 = side.have;
    DD.Hooks.fire('onTurnStart', g, g);
    t.ok(!g.dead && specimens().length === n1 && side.have === have1, 'fleeing kills nobody and drops no specimen');
    // a kill of a Frightened foe by anyone pays both: Dread Dividend to Deckard and a specimen for her
    k.hp = 10;
    const got2 = lifts(function () { A().damage(r, g, 999, { cause: 'other' }); });
    t.ok(got2.indexOf('lift:deckard>deckard +' + DD.Deckard.DIV) >= 0, 'the kill of a Frightened foe: Dread Dividend (' + got2.join(', ') + ')');
    t.eq(specimens().length + (side.have - have1), n1 + 1, 'and a specimen for her');
  });

  // ---- Deckard and Rai'el together ------------------------------------------------------------------------------------------
  T.suite('integration: h23 - Deckard and Rai\'el in one round, allies and the orb all around the blast: Fairy Lights on the orb\'s ring, both signatures, zero ally harm', function (t) {
    if (!ready(t, ['test_knight', 'test_cleric'])) return;
    const s = fight({ seed: 'int-h23-both', order: ['deckard', 'rael', 'test_knight', 'test_cleric'],
      heroes: [{ id: 'deckard', x: 3, y: 4 }, { id: 'rael', x: 4, y: 6 }, { id: 'test_knight', x: 5, y: 3 }, { id: 'test_cleric', x: 4, y: 5 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 6, y: 5, hpMult: 20 }, { id: 'test_grunt', x: 6, y: 3, hpMult: 20 }, { id: 'test_grunt', x: 5, y: 6, hpMult: 20 }] });
    const k = hero('deckard'), r = hero('rael'), kn = hero('test_knight'), cl = hero('test_cleric');
    function mark(u) { return [u.hp, u.x, u.y, u.block || 0, (u.statuses || []).map(function (x) { return x.id + x.stacks; }).join('+')].join(':'); }
    DD.Combat.giveTurnTo(r);
    cast(t, r, 'rae_orb', 3, { x: 5, y: 4 });
    const o = orbOf();
    if (!t.ok(!!o, 'premise: the orb is out')) return;
    o.ap = 2;
    const bystanders = [kn, cl, o];
    const before = bystanders.map(mark);
    const hpK = k.hp, hpR = r.hp;
    DD.Combat.giveTurnTo(k);
    cast(t, k, 'dec_drop_smile', 1, k, 'Drop the Smile');
    cast(t, k, 'dec_lights', 3, foes()[0], 'Fairy Lights, Darling on the foe at the orb\'s ring');
    cast(t, k, 'dec_example', 3, foes()[1], 'Make an Example');
    cast(t, k, 'dec_glamour', 3, foes()[2], 'Wicked Glamour');
    cast(t, k, 'dec_signature', 1, k, 'Entirely Without Malice');
    DD.Combat.giveTurnTo(r);
    cast(t, o, 'rae_scorch', 3, o, 'the orb Scorches');
    cast(t, r, 'rae_backdraft', 3, r, 'Backdraft around the orb');
    cast(t, r, 'rae_haze', 3, r, 'Heat Haze around the orb');
    cast(t, r, 'rae_wildfire', 3, { x: 6, y: 4 }, 'Wildfire in the middle of them');
    cast(t, r, 'rae_signature', 1, r, 'Nature\'s Reset Button');
    t.eq(bystanders.map(mark).join(' | '), before.join(' | '), 'the knight, the cleric and the orb: not one HP, tile, Block or status changed (' + before.join(' | ') + ')');
    t.eq(k.hp, hpK, 'Deckard lost nothing (he is never afraid and pays nothing near foes)');
    t.eq(r.hp, hpR, 'Rai\'el lost nothing');
    t.ok(foes().filter(function (f) { return f.hp < f.maxHp; }).length >= 3, 'the foes were hit (' + foes().map(function (f) { return f.hp + '/' + f.maxHp; }).join(', ') + ')');
    t.ok(foes().some(function (f) { return has(f, 'dec_fear'); }) && foes().some(function (f) { return burn(f) > 0; }), 'fear on some, Burn on some');
    t.eq(DD.Deckard.stats(s).allyHarm + ',' + DD.Rael.stats(s).allyHarm, '0,0', 'the kit counters agree: allyHarm 0 and 0');
  });

  // ---- a job and an errand never make a desc lie ---------------------------------------------------------------------------------
  T.suite('integration: h23 - a Dorkhai job and a Priscilla errand on each new hero change no desc, and previews equal the real hit with Guild Seals on', function (t) {
    if (!ready(t, ['priscilla']) || !questsReady(t) || !DD.Priscilla) return;
    const s = fight({ seed: 'int-h23-desc', order: ['dorkhai', 'deckard', 'rael', 'priscilla'],
      heroes: [{ id: 'dorkhai', x: 1, y: 5 }, { id: 'deckard', x: 3, y: 3 }, { id: 'rael', x: 3, y: 5 }, { id: 'priscilla', x: 1, y: 8 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 30 }, { id: 'test_grunt', x: 9, y: 8, hpMult: 30 }] });
    const d = hero('dorkhai'), k = hero('deckard'), r = hero('rael'), p = hero('priscilla');
    const IDS = {
      deckard: ['dec_basic', 'dec_signature', 'dec_drop_smile', 'dec_sweet', 'dec_trade', 'dec_glamour', 'dec_lights', 'dec_strings', 'dec_example', 'dec_exit', 'dec_lovely'],
      rael: ['rae_basic', 'rae_signature', 'rae_orb', 'rae_stick', 'rae_wildfire', 'rae_flashover', 'rae_fan', 'rae_backdraft', 'rae_cinder_step', 'rae_potato', 'rae_haze', 'rae_scorch'],
    };
    function descs(u, ids) {
      const out = [];
      ids.forEach(function (id) { const sd = DD.getSkill(id); for (let lv = 1; lv <= sd.levels.length; lv++) out.push(id + lv + ': ' + DD.skillDesc(sd, lv, u)); });
      return out;
    }
    const before = { k: descs(k, IDS.deckard), r: descs(r, IDS.rael) };
    post(t, d, 'dor_days_work', k);
    DD.Combat.giveTurnTo(d);
    post(t, d, 'dor_days_work', r);
    A().addStatus(k, 'dor_seal', { stacks: 2 }, d);
    A().addStatus(r, 'dor_seal', { stacks: 2 }, d);
    A().addStatus(k, 'pri_gold_star', { turns: 2 }, p);
    A().addStatus(r, 'pri_gold_star', { turns: 2 }, p);
    const after = { k: descs(k, IDS.deckard), r: descs(r, IDS.rael) };
    t.eq(after.k.join('\n'), before.k.join('\n'), 'Deckard: every desc at every level reads the same with a job, two seals and a Gold Star on him (' + before.k.length + ' texts)');
    t.eq(after.r.join('\n'), before.r.join('\n'), 'Rai\'el: the same (' + before.r.length + ' texts)');
    // previews equal the real hit with the seals on (the +1 per seal is in both)
    [[k, 'dec_basic', 1], [k, 'dec_glamour', 2], [r, 'rae_basic', 1], [r, 'rae_stick', 2]].forEach(function (row) {
      const u = row[0], f = foes()[0];
      f.hp = f.maxHp;
      DD.Combat.giveTurnTo(u);
      u.ap = 9; A().resetCooldowns(u);
      const sl = slotOf(u, row[1], row[2]);
      const pv = DD.Targeting.preview(u, sl, { x: f.x, y: f.y });
      const predicted = pv && pv.perUnit && pv.perUnit[f.id] && pv.perUnit[f.id].dmg;
      const real = lost(f, function () { cast(t, u, row[1], row[2], f, row[1] + ' L' + row[2] + ' with seals'); });
      t.eq(predicted, real, row[1] + ' L' + row[2] + ': the preview (' + predicted + ') equals the real damage (' + real + ')');
    });
  });
})();

// h25 (plan .tmp/h25/plan.md §2.3, D17, D19): Dave Prime beside the cast his calls touch. A Dave exists only inside the
// skill that calls it and strikes as Dave Prime, so every reader of "his" damage, kills and summons must stay true: Proud
// Pet Parent (made honest in his file), Revenge Arc and the death hooks (a Dave leaves, it never dies), Master Dorkhai's
// jobs and Guild Seals, Priscilla's errands, Buga's and Betty's foe-gated listeners, Dog Treats, Huddle Up! on another
// hero's summon, the skeleton-foe exchange, and no friendly fire. Real kits; each scenario is its own sandbox and skips when
// a file it needs is not loaded (isolated runs). Nothing here pins a number his own suite or the balance pass owns: the
// live numbers are read from the defs.
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;
  const A = function () { return DD.Act; };
  const Q = function () { return DD.Quests; };
  const S = function () { return DD.Combat.state; };
  const DAVES = ['dav_davimoto', 'dav_stepdave'];
  const STAB = { id: 'test_grunt_stab', name: 'Stab', tags: [] };

  function ready(t, more) {
    const ids = ['daveprime'].concat(more || []);
    const miss = ids.filter(function (id) { return !DD.getHero(id); });
    if (miss.length || !DD.DavePrime || !DD.getEnemy('test_grunt')) {
      t.skip('needs ' + (miss.join(', ') || 'tests/fixtures.js') + ' (isolated run)');
      return false;
    }
    return true;
  }
  function questsReady(t) {
    if (!DD.getHero('dorkhai') || !DD.Dorkhai || !DD.Quests || DD.Quests.stub || !DD.getQuestKind('dor_q_work')) { t.skip('needs dorkhai.js and the quest piece (isolated run)'); return false; }
    return true;
  }
  /** A sandbox that never ends on its own; cfg.errand pins Priscilla's errand while she is in the party. */
  function fight(cfg) {
    const pri = DD.Priscilla && (cfg.heroes || []).some(function (h) { return h.id === 'priscilla'; });
    if (pri) DD.Priscilla.force(cfg.errand || 'pri_q_corpses');
    try {
      DD.Combat.sandbox(Object.assign({
        w: 12, h: 10, seed: cfg.seed || 'int-h25', enemyAi: false, cameo: false, enemies: [],
        objective: { type: 'custom', text: 'h25 together' }, encounter: { id: 'int_h25_arena', checkObjective: function () { return null; } },
      }, cfg, { heroes: (cfg.heroes || []).map(function (h) { return Object.assign({ level: 1, skills: [] }, h); }) }));
    } finally { if (pri) DD.Priscilla.force(null); }
    return S();
  }
  function hero(id) { return S().units.filter(function (u) { return u.defId === id && u.kind === 'hero'; })[0] || null; }
  function foes() { return S().units.filter(function (u) { return u.side === 'enemy' && !u.dead; }); }
  function daves(all) { return S().units.filter(function (u) { return DAVES.indexOf(u.defId) >= 0 && (all || (!u.dead && !u.downed)); }); }
  function lost(u, fn) { const h = u.hp; fn(); return h - u.hp; }
  function kit(u) { return (DD.DavePrime.peek(u) || {}).kit || {}; }
  function specimens() { return S().grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'pri_specimen'; }); }
  function lv(id, L) { return DD.skillLevel(DD.getSkill(id), L); }
  /** The slot for a skill id on a unit at a level (added when missing; the signature with the Hype filled). */
  function slotOf(u, id, level) {
    if (/_signature$/.test(id)) { S().hype = 100; return u.signature; }
    if (/_basic$/.test(id)) return u.basic;
    let sl = (u.skills || []).filter(function (x) { return x.id === id; })[0];
    if (!sl) { sl = A().makeSlot(id, level || 1); u.skills.push(sl); }
    if (level) sl.level = level;
    sl.cd = 0; sl.fresh = false;
    return sl;
  }
  /** Use a skill with AP and cooldowns topped up (on the user's turn); the target is a unit or a tile. */
  function cast(t, u, id, level, target, label) {
    if (DD.Combat.current() !== u) DD.Combat.giveTurnTo(u);
    u.ap = 9;
    A().resetCooldowns(u);
    const sl = slotOf(u, id, level), x = target ? target.x : u.x, y = target ? target.y : u.y;
    const why = DD.Combat.canUse(u, sl);
    const ok = why === true && DD.Combat.useSkill(u, sl, x, y);
    if (t) t.ok(ok, (label || id + ' L' + (level || 1)) + ' @' + x + ',' + y + (why === true ? '' : ' (' + why + ')'));
    return ok;
  }
  function post(t, d, id, target) { return cast(t, d, id, 1, target, 'Master Dorkhai posts ' + id + ' on ' + target.name); }
  function backTo(u) {
    for (let i = 0; i < 12; i++) { DD.Combat.endTurn(); if (DD.Combat.current() === u) return true; }
    return false;
  }
  /** Every real lift:* heal while fn runs, as "via>defId +n". */
  function lifts(fn) {
    const list = [], orig = A().heal;
    A().heal = function (src, target, n, opts) {
      const got = orig.apply(this, arguments);
      if (!A().simulating && opts && /^lift:/.test(String(opts.via))) list.push(String(opts.via) + '>' + (target && target.defId) + ' +' + got);
      return got;
    };
    try { fn(); } finally { A().heal = orig; }
    return list;
  }
  /** Every death hook fired while fn runs (onDeath / onAllyDeath / onAnyDeath through any Hooks entry point) as "hook:deadDefId", and the unit:died count. */
  function deathHooks(fn) {
    const H = DD.Hooks, list = [], saved = {};
    ['fire', 'fireOwn', 'fireRules'].forEach(function (k) {
      if (typeof H[k] !== 'function') return;
      saved[k] = H[k];
      H[k] = function (name) {
        if (/^on(Ally|Any)?Death$/.test(name) && !A().simulating) {
          const dead = name === 'onDeath' ? arguments[1] : arguments[3];
          list.push(name + ':' + (dead && dead.defId));
        }
        return saved[k].apply(this, arguments);
      };
    });
    let died = 0;
    const off = DD.Events && DD.Events.on ? DD.Events.on('unit:died', function () { if (!A().simulating) died++; }) : null;
    try { fn(); } finally {
      Object.keys(saved).forEach(function (k) { H[k] = saved[k]; });
      if (typeof off === 'function') off();
    }
    return { hooks: list.filter(function (x, i) { return list.indexOf(x) === i; }), died: died };
  }
  /** Every bark said while fn runs, the cosmetic roll passing (DD.rng.next() = 0), as { who: defId, line }. */
  function barksPassing(fn) {
    const out = [], b = A().bark, rn = DD.rng.next;
    A().bark = function (u, key) { const got = b.apply(this, arguments); if (got) out.push({ who: u && u.defId, line: String(key) }); return got; };
    DD.rng.next = function () { return 0; };
    try { fn(); } finally { A().bark = b; DD.rng.next = rn; }
    return out;
  }
  function skelLines() {
    const m = {};
    Object.keys(DD.DavePrime.SKEL).forEach(function (k) { DD.DavePrime.SKEL[k].forEach(function (pair) { pair.forEach(function (l) { m[l[1]] = l[0]; }); }); });
    return m;
  }

  // ---- Proud Pet Parent: the Blessing's +% reaches a one-shot Dave, and the preview agrees ------------------------------
  T.suite('integration: h25 - Proud Pet Parent I on Dave Prime: Davimoto, Draw! I deals round(8 x 1.1) = 9 to a bare foe and the preview says 9; the arriving Dave gets the +HP', function (t) {
    if (!ready(t)) return;
    if (!DD.getPassive || !DD.getPassive('rp_proud_pet_parent')) { t.skip('passives.js not loaded'); return; }
    const pet = DD.getPassive('rp_proud_pet_parent').levels[0];
    fight({ seed: 'int-h25-pet', heroes: [{ id: 'daveprime', x: 2, y: 4, passives: [{ id: 'rp_proud_pet_parent', level: 1 }] }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
    const u = hero('daveprime'), f = foes()[0];
    if (!t.ok(!!u && !!f && (f.armor || 0) === 0 && (f.block || 0) === 0, 'premise: a bare, armourless foe (armor ' + (f && f.armor) + ', Block ' + (f && f.block) + ')')) return;
    const base = lv('dav_draw', 1).dmg, want = Math.round(base * (1 + pet.pct / 100));
    t.eq(want, 9, 'the arithmetic: round(' + base + ' x ' + (1 + pet.pct / 100) + ') = 9');
    DD.Combat.giveTurnTo(u);
    u.ap = 9;
    A().resetCooldowns(u);
    const sl = slotOf(u, 'dav_draw', 1);
    const pv = DD.Targeting.preview(u, sl, { x: f.x, y: f.y });
    const predicted = pv && pv.perUnit && pv.perUnit[f.id] && pv.perUnit[f.id].dmg;
    t.eq(predicted, want, 'the preview says ' + want);
    const real = lost(f, function () { cast(t, u, 'dav_draw', 1, f, 'Davimoto, Draw! I with Proud Pet Parent I'); });
    t.eq(real, want, 'the real cut deals ' + want);
    // the Blessing's +HP is given on arrival (his adopt); the dismissed unit keeps its max HP on the list
    const made = daves(true)[0];
    t.ok(!!made && made.dismissed && made.maxHp === 1 + pet.hp, 'the Dave arrived with the Blessing\'s +' + pet.hp + ' max HP (' + (made && made.maxHp) + ')');
    t.eq(daves().length, 0, 'and it is gone again');
  });

  // ---- a Dave leaves; it never dies ----------------------------------------------------------------------------------
  T.suite('integration: h25 - a Dave leaving fires no onAllyDeath / onAnyDeath and no unit:died (Revenge Arc on an ally: 0 Block), through Act.dismiss and through the in-file fallback; a foe\'s death still does', function (t) {
    if (!ready(t, ['test_knight'])) return;
    if (!DD.getPassive || !DD.getPassive('rp_revenge_arc')) { t.skip('passives.js not loaded'); return; }
    [false, true].forEach(function (fallback) {
      const path = fallback ? 'fallback (no Act.dismiss)' : 'Act.dismiss';
      ['dav_draw', 'dav_trip', 'dav_signature'].forEach(function (id) {
        fight({ seed: 'int-h25-rip', order: ['daveprime', 'test_knight'],
          heroes: [{ id: 'daveprime', x: 2, y: 4, passives: [{ id: 'rp_revenge_arc', level: 1 }] }, { id: 'test_knight', x: 2, y: 6, passives: [{ id: 'rp_revenge_arc', level: 1 }] }],
          enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 4, y: 5, hpMult: 20 }] });
        const u = hero('daveprime'), k = hero('test_knight');
        const kb0 = k.block;
        const orig = A().dismiss;
        if (fallback) A().dismiss = undefined;
        let got = null;
        try { got = deathHooks(function () { cast(t, u, id, 1, id === 'dav_signature' ? u : foes()[0], path + ': ' + id); }); } finally { A().dismiss = orig; }
        t.ok(daves(true).length >= 1 && daves().length === 0, path + ' · ' + id + ': a Dave came and went (' + daves(true).length + ' listed, 0 active)');
        t.eq(got.hooks.join(', ') + ' / died ' + got.died, ' / died 0', path + ' · ' + id + ': no death hook and no unit:died');
        t.eq(k.block, kb0, path + ' · ' + id + ': Revenge Arc on the knight gave 0 Block (' + kb0 + ' -> ' + k.block + ')');
      });
    });
    // the positive control: a foe's death fires the hooks (the spy works)
    fight({ seed: 'int-h25-rip-ctl', heroes: [{ id: 'daveprime', x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4 }, { id: 'test_grunt', x: 9, y: 9 }] });
    const g = foes()[0];
    const ctl = deathHooks(function () { A().damage(hero('daveprime'), g, 999, { cause: 'other' }); });
    t.ok(ctl.died === 1 && ctl.hooks.some(function (x) { return x === 'onAnyDeath:test_grunt'; }), 'control: a foe\'s death fires onAnyDeath and unit:died (' + ctl.hooks.join(', ') + ')');
  });

  // ---- Master Dorkhai's jobs and seals on Dave strikes ----------------------------------------------------------------
  T.suite('integration: h25 - Master Dorkhai: A Day\'s Work counts Dave strikes for Dave Prime, a Guild Seal adds +1 to each Dave strike, Dead or Alive is met by a Davimoto kill; no Dave holds a job or a seal', function (t) {
    if (!ready(t) || !questsReady(t)) return;
    const s = fight({ seed: 'int-h25-work', order: ['dorkhai', 'daveprime'], heroes: [{ id: 'dorkhai', x: 2, y: 6 }, { id: 'daveprime', x: 2, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 3, y: 6, hpMult: 20 }, { id: 'test_grunt', x: 6, y: 4 }] });
    const d = hero('dorkhai'), u = hero('daveprime');
    if (!t.ok(!!(d && u) && DD.Combat.current() === d, 'premise: his turn first')) return;
    post(t, d, 'dor_days_work', u);
    const work = Q().list(s, { kind: 'dor_q_work' })[0];
    t.ok(!!work && work.holder === u.id && work.status === 'open', 'A Day\'s Work posted on Dave Prime');
    const f1 = foes()[0], f2 = foes()[1];
    const have0 = work.have;
    // Stepdave first (3 of the 8 the job needs), then Davimoto finishes it
    const trip = lost(f2, function () { cast(t, u, 'dav_trip', 1, f2, 'Stepdave, No! I'); });
    t.eq(work.have - have0, trip, 'the job counts Stepdave\'s strike for Dave Prime (' + (work.have - have0) + ' of ' + work.need + ')');
    const cut = lost(f1, function () { cast(t, u, 'dav_draw', 1, f1, 'Davimoto, Draw! I'); });
    t.eq(cut, lv('dav_draw', 1).dmg, 'Davimoto\'s cut: ' + lv('dav_draw', 1).dmg);
    t.eq(trip, lv('dav_trip', 1).dmg, 'Stepdave\'s trip: ' + lv('dav_trip', 1).dmg);
    t.ok(work.status === 'done' && work.claimant === u.id, 'Davimoto\'s cut finished A Day\'s Work, paid to Dave Prime (' + work.have + '/' + work.need + ', ' + work.status + ', claimant ' + work.claimant + ')');
    const byId = function (id) { return S().units.filter(function (x) { return x.id === id; })[0] || {}; };
    t.ok(daves(true).length === 2 && daves(true).every(function (o) { return DD.Dorkhai.sealsOf(o) === 0; }) &&
      Q().rows(s).every(function (r) { return DAVES.indexOf(byId(r.holder).defId) < 0; }), 'no Dave holds a seal or names a row');
    // a Guild Seal (or more) on him: each Dave strike +1 a seal
    A().addStatus(u, 'dor_seal', { stacks: 1 }, d);
    const seals = DD.Dorkhai.sealsOf(u);
    t.ok(seals >= 1, 'premise: Dave Prime holds ' + seals + ' Guild Seal(s) (the job ' + work.status + ')');
    A().removeStatus(f1, 'vulnerable', { silent: true });
    t.eq(lost(f1, function () { cast(t, u, 'dav_draw', 1, f1, 'Davimoto, Draw! I with seals'); }), lv('dav_draw', 1).dmg + seals, 'Davimoto with ' + seals + ' seal(s): ' + lv('dav_draw', 1).dmg + ' + ' + seals);
    A().removeStatus(f2, 'vulnerable', { silent: true });
    t.eq(lost(f2, function () { cast(t, u, 'dav_trip', 1, f2, 'Stepdave, No! I with seals'); }), lv('dav_trip', 1).dmg + seals, 'Stepdave with ' + seals + ' seal(s): ' + lv('dav_trip', 1).dmg + ' + ' + seals);
    // Dead or Alive: a Davimoto kill pays Dave Prime
    const g = foes()[2];
    post(t, d, 'dor_dead_alive', g);
    const bounty = Q().list(s, { kind: 'dor_q_bounty' })[0];
    g.hp = 1;
    const kills0 = A().statOf(u).kills;
    cast(t, u, 'dav_draw', 1, g, 'Davimoto, Draw! on the WANTED foe at 1 HP');
    t.ok(g.dead, 'the WANTED foe fell');
    t.ok(!!bounty && bounty.status === 'done' && bounty.claimant === u.id, 'the bounty pays Dave Prime (claimant ' + (bounty && bounty.claimant) + ')');
    t.eq(A().statOf(u).kills - kills0, 1, 'the kill is his on the stat row');
    t.ok(daves(true).every(function (o) { const st = A().statOf(o); return !st || (st.kills === 0 && st.dmg === 0); }), 'the Daves\' rows stay zero');
  });

  // ---- Priscilla's errands: a Dave kill is his kill; a Dave leaving drops nothing ----------------------------------------
  T.suite('integration: h25 - Priscilla\'s errand: a Dave kill drops a specimen like any kill and is credited to Dave Prime; a Dave leaving drops none', function (t) {
    if (!ready(t, ['priscilla']) || !DD.Priscilla || !DD.Quests || DD.Quests.stub || !DD.getQuestKind('pri_q_corpses')) { t.skip('needs priscilla.js and the quest piece (isolated run)'); return; }
    const s = fight({ seed: 'int-h25-pri', order: ['daveprime', 'priscilla'], heroes: [{ id: 'daveprime', x: 2, y: 4 }, { id: 'priscilla', x: 1, y: 8 }],
      enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 6, y: 4 }, { id: 'test_grunt', x: 9, y: 8, hpMult: 6 }] });
    const u = hero('daveprime'), p = hero('priscilla'), side = DD.Priscilla.recordOf(p, s);
    if (!t.ok(!!(u && p && side) && side.kind === 'pri_q_corpses', 'premise: her errand is Corpses')) return;
    const f = foes()[0], g = foes()[1];
    const n0 = specimens().length, have0 = side.have;
    cast(t, u, 'dav_draw', 1, f, 'Davimoto on a sturdy foe (no kill)');
    cast(t, u, 'dav_trip', 1, f, 'Stepdave on it (no kill)');
    t.ok(!f.dead && daves(true).length === 2, 'premise: both Daves came and went, the foe stands');
    t.eq(specimens().length + (side.have - have0), n0, 'the Daves leaving dropped no specimen');
    g.hp = 1;
    const kills0 = A().statOf(u).kills;
    cast(t, u, 'dav_draw', 2, g, 'Davimoto on a foe at 1 HP');
    t.ok(g.dead, 'it fell');
    t.eq(specimens().length + (side.have - have0), n0 + 1, 'its death left one specimen for her (' + specimens().length + ' on the floor, have ' + side.have + '/' + side.need + ')');
    t.eq(A().statOf(u).kills - kills0, 1, 'the kill is credited to Dave Prime');
  });

  // ---- Buga's credit and Betty's leftovers stay foe-gated --------------------------------------------------------------
  T.suite('integration: h25 - Buga\'s credit and Betty\'s leftovers: two Daves leaving next to them pay nothing; a Dave kill of a foe beside them pays as any ally\'s kill', function (t) {
    if (!ready(t, ['buga', 'betty'])) return;
    fight({ seed: 'int-h25-listen', order: ['daveprime', 'betty', 'buga'],
      heroes: [{ id: 'daveprime', x: 2, y: 4 }, { id: 'betty', x: 5, y: 5 }, { id: 'buga', x: 4, y: 7 }],
      enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 9, y: 9, hpMult: 6 }] });
    const u = hero('daveprime'), b = hero('betty'), m = hero('buga');
    b.hp = Math.max(1, b.maxHp - 10);
    m.hp = Math.max(1, m.maxHp - 10);
    const gold = [], g0 = A().gainGold;
    A().gainGold = function (n) { if (!A().simulating) gold.push(n); return g0.apply(this, arguments); };
    let quiet = [], paid = [];
    try {
      quiet = lifts(function () {
        cast(t, u, 'dav_draw', 1, foes()[0], 'Davimoto on the sturdy foe');
        cast(t, u, 'dav_trip', 1, foes()[0], 'Stepdave on the sturdy foe');
      });
      t.eq(daves(true).length, 2, 'premise: both Daves came and went');
      t.eq(quiet.filter(function (x) { return /^lift:(betty|buga)/.test(x); }).join(', ') + ' / gold ' + gold.join(','), ' / gold ', 'two Daves leaving: no leftovers, no credit, no gold');
      const g = foes()[1];
      g.hp = 1;
      paid = lifts(function () { cast(t, u, 'dav_draw', 1, g, 'Davimoto kills the foe next to Betty'); });
    } finally { A().gainGold = g0; }
    t.eq(foes().length, 2, 'premise: the foe fell');
    t.ok(paid.some(function (x) { return /^lift:betty>betty \+[1-9]/.test(x); }), 'Betty\'s leftovers: a foe died next to him at Dave Prime\'s hands (' + paid.join(', ') + ')');
    t.ok(paid.some(function (x) { return /^lift:buga>buga \+[1-9]/.test(x); }) && gold.length === 1 && gold[0] > 0, 'Buga takes the credit for Dave Prime\'s kill: the applause heal and ' + gold.join(',') + ' gold');
    t.eq(quiet.concat(paid).filter(function (x) { const m = /^lift:(\w+)>(\w+) /.exec(x); return !m || m[1] !== m[2]; }).join(', '), '', 'every lift went to its own owner (' + quiet.concat(paid).join(', ') + ')');
  });

  // ---- no friendly fire -----------------------------------------------------------------------------------------------
  T.suite('integration: h25 - no friendly fire from any of his skills at any level (allies beside him and beside the foe untouched, allyHarm 0); Boop\'s bump on an ally is the generic push rule, counted apart as boopBump', function (t) {
    if (!ready(t, ['test_knight', 'test_cleric'])) return;
    const h = DD.getHero('daveprime');
    const ids = [h.basic, h.signature].concat(h.skillPool);
    let runs = 0;
    function mark(x) { return [x.hp, x.x, x.y, x.block || 0].join(':'); }
    ids.forEach(function (id) {
      const sd = DD.getSkill(id);
      for (let L = 1; L <= sd.levels.length; L++) {
        // him at 4,4; the foe beside him at 5,4 (its push lane 6..8,4 kept clear); a knight beside him, a cleric beside the foe
        fight({ seed: 'int-h25-ff', order: ['daveprime', 'test_knight', 'test_cleric'],
          heroes: [{ id: 'daveprime', x: 4, y: 4 }, { id: 'test_knight', x: 4, y: 5 }, { id: 'test_cleric', x: 5, y: 3 }],
          enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 6, y: 6, hpMult: 20 }] });
        const u = hero('daveprime'), k = hero('test_knight'), c = hero('test_cleric'), f = foes()[0];
        const before = [mark(k), mark(c)];
        if (id === 'dav_group_chat') {
          // Group Chat needs a call cooling: Davimoto first, then the chat
          cast(t, u, 'dav_draw', 1, f, 'Davimoto before the chat');
          u.ap = 9;
          const sl = slotOf(u, 'dav_group_chat', L);
          A().setCooldown(u, 'dav_draw', 2);
          const why = DD.Combat.canUse(u, sl);
          t.ok(why === true && DD.Combat.useSkill(u, sl, u.x, u.y), 'dav_group_chat L' + L + (why === true ? '' : ' (' + why + ')'));
        } else {
          const tgt = sd.target.type === 'self' ? u : id === 'dav_cheer' ? k : id === 'dav_reassemble' ? { x: 3, y: 2 } : f;
          cast(t, u, id, L, tgt, id + ' L' + L);
        }
        runs++;
        t.eq([mark(k), mark(c)].join(' | '), before.join(' | '), id + ' L' + L + ': the knight and the cleric lost nothing and did not move');
        t.eq((kit(u).allyHarm || 0) + ',' + (kit(u).boopBump || 0), '0,0', id + ' L' + L + ': allyHarm 0, boopBump 0');
        t.eq(daves().length, 0, id + ' L' + L + ': no Dave left standing');
      }
    });
    t.ok(runs >= 25, runs + ' skill levels used');
    // Shield Boop pushes the foe into an ally: the engine's generic push bump, never a hit of his; reported apart
    fight({ seed: 'int-h25-boop', order: ['daveprime', 'test_knight'], heroes: [{ id: 'daveprime', x: 4, y: 4 }, { id: 'test_knight', x: 6, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
    const u = hero('daveprime'), k = hero('test_knight');
    const kl = lost(k, function () { cast(t, u, 'dav_boop', 1, foes()[0], 'Shield Boop into the knight'); });
    t.ok(kl > 0, 'the knight took the bump (' + kl + ')');
    t.eq((kit(u).boopBump || 0) + '/' + (kit(u).allyHarm || 0), kl + '/0', 'counted as boopBump ' + kl + ', allyHarm stays 0 (DESIGN: the generic push rule)');
  });

  // ---- the skeleton-foe exchange ----------------------------------------------------------------------------------------
  T.suite('integration: h25 - the skeleton-foe exchange plays only with Dave Prime and a skeleton foe (not without him, not without one)', function (t) {
    if (!ready(t, ['test_knight'])) return;
    if (!DD.getEnemy('a2_skeleton_intern')) { t.skip('act2.js not loaded (isolated run)'); return; }
    const lines = skelLines();
    function said(heroes, enemies, tag) {
      return barksPassing(function () { fight({ seed: 'int-h25-skel-' + tag, order: heroes.map(function (x) { return x.id; }), heroes: heroes, enemies: enemies }); })
        .filter(function (x) { return lines[x.line]; });
    }
    const both = said([{ id: 'daveprime', x: 2, y: 4 }], [{ id: 'a2_skeleton_intern', x: 6, y: 4 }], 'both');
    t.ok(both.length === 2 && both[0].who === 'a2_skeleton_intern' && lines[both[0].line] === 'F' && both[1].who === 'daveprime' && lines[both[1].line] === 'D',
      'Dave Prime and a Skeleton Intern: the foe\'s line, then his (' + both.map(function (x) { return x.who + ': ' + x.line; }).join(' | ') + ')');
    t.eq(said([{ id: 'test_knight', x: 2, y: 4 }], [{ id: 'a2_skeleton_intern', x: 6, y: 4 }], 'nodave').length, 0, 'a Skeleton Intern without him: no exchange line');
    t.eq(said([{ id: 'daveprime', x: 2, y: 4 }], [{ id: 'test_grunt', x: 6, y: 4 }], 'noskel').length, 0, 'him without a skeleton foe: no exchange line');
  });

  // ---- Huddle Up! on another hero's summon; Dog Treats ------------------------------------------------------------------
  T.suite('integration: h25 - Huddle Up! covers another hero\'s summon (a corgi): a foe\'s hit from 2+ tiles is halved; Dog Treats never find a Dave at his turn start', function (t) {
    if (!ready(t, ['ellaria']) || !DD.Ellaria) return;
    fight({ seed: 'int-h25-corgi', order: ['daveprime', 'ellaria'], heroes: [{ id: 'daveprime', x: 4, y: 4, items: ['dog_treat_bandolier'] }, { id: 'ellaria', x: 2, y: 6 }],
      enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 6, y: 5, hpMult: 20 }] });
    const u = hero('daveprime'), e = hero('ellaria');
    const corgi = S().units.filter(function (x) { return x.defId === DD.Ellaria.CORGI && e && x.ownerId === e.id && !x.dead; })[0];
    if (!t.ok(!!(u && e && corgi), 'premise: Ellaria\'s corgi is on the board')) return;
    t.ok(A().teleport(corgi, 4, 5, { noEnter: true, fx: false }) !== false && corgi.x === 4 && corgi.y === 5, 'the corgi stands next to Dave Prime');
    corgi.armor = 0;
    const far = foes()[0];
    function hit() { corgi.hp = corgi.maxHp; corgi.block = 0; return lost(corgi, function () { A().damage(far, corgi, 6, { skill: STAB, cause: 'skill' }); }); }
    const plain = hit();
    cast(t, u, 'dav_huddle', 1, u, 'Huddle Up! I');
    t.ok(A().hasStatus(corgi, 'dav_huddled'), 'the corgi is Huddled');
    const halved = hit();
    t.eq(plain + ' -> ' + halved, '6 -> 3', 'a foe\'s single-target hit from ' + (Math.abs(far.x - corgi.x) + Math.abs(far.y - corgi.y)) + ' tiles: 6 -> 3');
    // Dog Treats: both Daves called, then round to his next turn start: no Dave there to feed (the text stays true)
    cast(t, u, 'dav_draw', 1, foes()[1], 'Davimoto');
    cast(t, u, 'dav_trip', 1, foes()[1], 'Stepdave');
    const fed = [], h0 = A().heal;
    A().heal = function (src, target) { if (!A().simulating && target && DAVES.indexOf(target.defId) >= 0) fed.push(target.defId); return h0.apply(this, arguments); };
    let back = false;
    try { back = backTo(u); } finally { A().heal = h0; }
    t.ok(back, 'premise: back to his turn');
    t.eq(daves().length + ' / ' + fed.join(','), '0 / ', 'at his turn start no Dave stands, and Dog Treats heal none');
  });
})();
