/* Dungeons and Degenerates — tests/core_tests.js
 * Suites "core: ..." for the V3 core (the lead's wave-0 contract, docs/notes/v3-contract.md): DD.finalAct() and the act
 * rows it drives (act 4 ships dark: an act-4 fight reads act 3's row and prices until the knob says 4), the gauntlet's
 * order scaling in DD.Balance.scale, DD.registerCameo and the DD.Cameo stand-in, the narration act variants
 * (key@a<act>: runs, sandbox fights and stale states) and the V3 load order of both manifests (with h19's twin: Rasma,
 * Biz and Phat Gus after Benedick, docs/notes/h19-contract.md; h21's twin: the quest piece, Priscilla and Master
 * Dorkhai, and the quest-kind registry with the DD.Quests stand-in, docs/notes/h21-contract.md; h23's twin: Deckard and Rai'el after Dorkhai, docs/notes/h23-contract.md).
 * Every knob change is undone in a finally (DD.Balance.snapshot / restore); no literal "last act" is assumed.
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  function B() { return DD.Balance; }
  /** Run fn with DD.Balance restored afterwards. */
  function withKnobs(fn) {
    const snap = B().snapshot();
    try { return fn(); } finally { B().restore(snap); }
  }

  T.suite('core: V3 DD.finalAct() clamps the campaign knob to 3..DD.MAX_ACT and the act rows follow it (act 4 ships dark)', function (t) {
    t.eq(DD.MAX_ACT, 4, 'DD.MAX_ACT: content may be written for acts 1-4');
    t.ok(!!B() && !!B().campaign, 'DD.Balance.campaign exists');
    const knob = Math.floor(Number(B().campaign.acts));
    t.eq(DD.finalAct(), Math.max(3, Math.min(DD.MAX_ACT, knob)), 'finalAct() is the knob (' + B().campaign.acts + '), clamped');
    withKnobs(function () {
      [[3, 3], [4, 4], [9, 4], [1, 3], [0, 3], [3.7, 3], ['4', 4], ['x', 3], [null, 3]].forEach(function (c) {
        B().campaign.acts = c[0];
        t.eq(DD.finalAct(), c[1], 'campaign.acts ' + JSON.stringify(c[0]) + ' → finalAct() ' + c[1]);
      });
      delete B().campaign;
      t.eq(DD.finalAct(), 3, 'no campaign row → 3 (the classic campaign)');
    });
    t.eq(DD.finalAct(), Math.max(3, Math.min(DD.MAX_ACT, knob)), 'restored');
    // the act row and the shop markup of an act-4 fight: act 3's while the knob is 3, act 4's once it is 4
    withKnobs(function () {
      B().act[4] = { hp: 2, dmg: 3 };
      B().priceAct[3] = 1.5;
      B().priceAct[4] = 2.5;
      B().campaign.acts = 3;
      const a3 = B().scale('normal', 3, 'boss'), a4 = B().scale('normal', 4, 'boss');
      t.ok(a4.hp === a3.hp && a4.dmg === a3.dmg, 'knob 3: an act-4 fight reads act 3\'s row (' + JSON.stringify(a4) + ')');
      t.eq(B().priceMultOf(4), 1.5, 'knob 3: act-4 prices read act 3\'s markup');
      B().campaign.acts = 4;
      const b4 = B().scale('normal', 4, 'boss');
      t.ok(Math.abs(b4.hp - a3.hp * 2) < 0.002 && Math.abs(b4.dmg - a3.dmg * 3) < 0.002, 'knob 4: act 4 reads its own row (' + JSON.stringify(b4) + ')');
      t.eq(B().priceMultOf(4), 2.5, 'knob 4: act-4 prices read act 4\'s markup');
      t.eq(B().priceMultOf(9), 2.5, 'an act past the campaign reads the last act');
    });
  });

  T.suite('core: V3 balance rows — campaign, act 4, gauntlet order scaling (via DD.Balance.scale), Bribe, markup, gauntlet stops, cameo budget', function (t) {
    const b = B();
    const pos = function (v) { return typeof v === 'number' && isFinite(v) && v > 0; };
    t.ok(b.act[4] && pos(b.act[4].hp) && pos(b.act[4].dmg), 'act[4] hp / dmg > 0');
    t.ok(b.gauntlet && b.gauntlet.hpPerBeaten >= 0 && b.gauntlet.dmgPerBeaten >= 0, 'gauntlet { hpPerBeaten, dmgPerBeaten } ≥ 0');
    t.ok(pos(b.prices.bribe) && pos(b.priceAct[4]), 'prices.bribe and priceAct[4] > 0');
    const NODE = ['shop', 'event', 'tavern'];
    ['lobby', 'between', 'last'].forEach(function (k) {
      const row = b.map.gauntlet && b.map.gauntlet[k];
      t.ok(Array.isArray(row) && row.length >= 1 && row.every(function (x) { return NODE.indexOf(x) >= 0; }), 'map.gauntlet.' + k + ': stop types ' + JSON.stringify(row));
    });
    t.ok(b.map.gauntlet.last.indexOf('tavern') >= 0 && b.map.gauntlet.between.indexOf('tavern') >= 0, 'a tavern between every pair of fights and before the floor boss');
    t.ok(b.cameo && pos(b.cameo.perFight) && pos(b.cameo.perRound) && b.cameo.minGap >= 0 && b.cameo.comeback >= 0 && b.cameo.comeback <= 1, 'cameo budget numbers');
    t.eq(b.cameo.off, 0, 'cameo.off 0: the shipped game plays every cameo (sims and debug pages switch them off with 1)');
    withKnobs(function () {
      t.eq(b.set('cameo.off', 1), 0, 'B.set reaches cameo.off (tools/sim.sh bal=cameo.off:1)');
      t.eq(B().cameo.off, 1, 'cameo.off set');
    });
    // the order scaling lives in one place: scale(…, { gauntlet: { index } }) — RULES' difficultyOf and MAPGEN's
    // difficultyInfo pass the door's gauntlet object (a run's fight multipliers come from Combat.start, not the setup)
    withKnobs(function () {
      b.campaign.acts = 4;
      b.gauntlet.hpPerBeaten = 0.1;
      b.gauntlet.dmgPerBeaten = 0.05;
      const base = b.scale('normal', 4, 'boss', { encounter: 'zz_no_such' });
      const two = b.scale('normal', 4, 'boss', { encounter: 'zz_no_such', gauntlet: { lane: 'x', index: 2, beaten: ['a', 'b'] } });
      t.ok(Math.abs(two.hp - base.hp * 1.2) < 0.002 && Math.abs(two.dmg - base.dmg * 1.1) < 0.002, 'index 2: HP × 1.2, damage × 1.1 (' + JSON.stringify(two) + ' vs ' + JSON.stringify(base) + ')');
      [{ index: 0 }, { index: 'junk' }, { index: -3 }, {}, null].forEach(function (g) {
        const s = b.scale('normal', 4, 'boss', { encounter: 'zz_no_such', gauntlet: g });
        t.ok(s.hp === base.hp && s.dmg === base.dmg, 'gauntlet ' + JSON.stringify(g) + ': no scaling');
      });
      const n = b.scale('normal', 4, 'boss', { neutral: true, gauntlet: { index: 3 } });
      const n0 = b.scale('normal', 4, 'boss', { neutral: true });
      t.ok(n.hp === n0.hp && n.dmg === n0.dmg, 'a sandbox (neutral) fight: no order scaling');
      b.gauntlet.hpPerBeaten = 0;
      b.gauntlet.dmgPerBeaten = 0;
      const off = b.scale('normal', 4, 'boss', { encounter: 'zz_no_such', gauntlet: { index: 4 } });
      t.ok(off.hp === base.hp && off.dmg === base.dmg, 'the knob at 0 (the shipped default): the order is free');
    });
  });

  T.suite('core: V3 DD.registerCameo defaults and the DD.Cameo API (the core stand-in until js/engine/cameo.js assigns the real one)', function (t) {
    const before = DD.problems.length;
    const id = 'zz_core_cameo';
    try {
      const c = DD.registerCameo({ id: id, name: 'Core Tester' });
      t.ok(DD.getCameo(id) === c && DD.defs.cameos[id] === c, 'registered: DD.getCameo / DD.defs.cameos');
      t.ok(c.title === '' && c.icon === '🎭' && c.color === '#c0213a' && c.enemy === null && c.situation === null &&
        c.roastPrefix === null && c.comebackPrefix === null, 'defaults: title, icon, color, enemy, situation, prefixes');
      t.ok(Array.isArray(c.triggers) && !c.triggers.length && c.cheats && !Object.keys(c.cheats).length, 'defaults: no triggers, no cheats');
      const c2 = DD.registerCameo({ id: id + '_2', name: 'Other' });
      t.ok(c2.triggers !== c.triggers && c2.cheats !== c.cheats, 'each def gets its own default lists');
      t.eq(DD.getCameo('zz_no_such_cameo'), null, 'an unknown id → null');
      t.eq(DD.problems.length, before, 'no registration warnings');
    } finally {
      delete DD.defs.cameos[id];
      delete DD.defs.cameos[id + '_2'];
    }
    const C = DD.Cameo;
    t.ok(!!C, 'DD.Cameo exists');
    ['fire', 'play', 'say', 'cheat', 'campaignGoesOn', 'present', 'history', 'budget'].forEach(function (k) {
      t.ok(C && typeof C[k] === 'function', 'DD.Cameo.' + k + '()');
    });
    t.ok(C && C.STYLES && typeof C.STYLES === 'object' && C.TOKENS && typeof C.TOKENS === 'object', 'DD.Cameo.STYLES / TOKENS');
    if (C && C.stub === true) {
      t.ok(C.fire('round:start', {}) === 0 && C.say('svammiel', 'svam_down') === '' && C.play('svammiel', 'x') === '' &&
        C.cheat('svammiel', 'svam_nepotism') === null && C.present({}, 'svammiel') === null, 'the stand-in plays and applies nothing');
      t.ok(Array.isArray(C.history({})) && C.budget({}).left === 0, 'the stand-in: empty history, no budget');
    } else t.log('js/engine/cameo.js has replaced the core stand-in (DD.Cameo.stub is ' + (C && C.stub) + ')');
    // campaignGoesOn: the cases the plan and the contract agree on (a run's act, or a sandbox fight of the act-3 boss)
    withKnobs(function () {
      B().campaign.acts = 3;
      t.eq(!!C.campaignGoesOn({ run: { act: 3 }, encounter: { act: 3 } }), false, 'knob 3: beating the act-3 boss ends the campaign');
      t.eq(!!C.campaignGoesOn({ run: null, encounter: { act: 3 } }), false, 'knob 3: a sandbox act-3 fight ends it too');
      B().campaign.acts = 4;
      t.eq(!!C.campaignGoesOn({ run: { act: 3 }, encounter: { act: 3 } }), true, 'knob 4: the act-3 boss is not the end (the twist)');
      t.eq(!!C.campaignGoesOn({ run: null, encounter: { act: 3 } }), true, 'knob 4: a sandbox act-3 fight goes on (debug twist=1)');
      t.eq(!!C.campaignGoesOn({ run: { act: 4 }, encounter: { act: 4 } }), false, 'knob 4: act 4 is the end');
    });
  });

  T.suite('core: V3 narration act variants — key@a<act> replaces the pool in its act (runs, sandbox fights, stale states)', function (t) {
    const savedC = DD.Combat.state, savedR = DD.Run.state;
    const rng = DD.RNG('core-narr');
    try {
      DD.registerNarration('zz_core_key', ['base {hero}']);
      DD.registerNarration('zz_core_key@a4', ['variant {hero}']);
      DD.registerNarration('zz_core_empty@a4', []);
      DD.registerNarration('zz_core_empty', ['only base']);
      t.eq(DD.narrationKey('zz_core_key', 4), 'zz_core_key@a4', 'narrationKey: the variant in its act');
      t.eq(DD.narrationKey('zz_core_key', 2), 'zz_core_key', 'narrationKey: the base key in another act');
      t.eq(DD.narrationKey('zz_core_empty', 4), 'zz_core_empty', 'narrationKey: an empty variant falls back to the base');
      t.eq(DD.narrationBaseKey('zz_core_key@a4'), 'zz_core_key', 'narrationBaseKey strips @a<act>');
      t.eq(DD.narrationBaseKey('victory'), 'victory', 'narrationBaseKey leaves a base key alone');
      DD.Combat.state = null;
      DD.Run.state = null;
      t.eq(DD.narrationAct(), 0, 'no fight, no run: act 0');
      t.eq(DD.narrate('zz_core_key', { hero: 'A' }, rng), 'base A', 'no fight, no run: the base pool');
      DD.Combat.state = { phase: 'player', run: null, encounter: { act: 4 } };
      t.eq(DD.narrationAct(), 4, 'a sandbox act-4 fight: its encounter act');
      t.eq(DD.narrate('zz_core_key', { hero: 'B' }, rng), 'variant B', 'a sandbox act-4 fight: the variant, base tokens filled');
      t.eq(DD.narrate('zz_core_empty', {}, rng), 'only base', 'a variant without lines: the base pool');
      DD.Combat.state.phase = 'over';
      t.eq(DD.narrationAct(), 4, 'the sandbox fight is over and no run exists: still its act');
      const run = { act: 2 };
      DD.Run.state = run;
      t.eq(DD.narrationAct(), 2, 'a run exists and the sandbox fight is over: the run\'s act');
      DD.Combat.state = { phase: 'player', run: null, encounter: { act: 4 } };
      t.eq(DD.narrationAct(), 4, 'a sandbox fight running while a run exists: the fight\'s act');
      DD.Combat.state = { phase: 'player', run: run, encounter: { act: 2 } };
      run.act = 4;
      t.eq(DD.narrationAct(), 4, 'a run\'s fight: the run\'s act');
      t.eq(DD.narrate('zz_core_key', { hero: 'C' }, rng), 'variant C', 'a run in act 4: the variant');
      DD.Combat.state = { phase: 'over', run: { act: 4 }, encounter: { act: 4 } };
      run.act = 1;
      t.eq(DD.narrationAct(), 1, 'a stale fight of an older run: the current run\'s act');
      t.eq(DD.narrate('zz_core_key', { hero: 'D' }, rng), 'base D', 'a new run\'s act 1 never draws @a4 lines');
      DD.Run.state = null;
      t.eq(DD.narrationAct(), 0, 'a stale run fight and no run: act 0');
    } finally {
      DD.Combat.state = savedC;
      DD.Run.state = savedR || null;
      ['zz_core_key', 'zz_core_key@a4', 'zz_core_empty', 'zz_core_empty@a4'].forEach(function (k) { delete DD.defs.narration[k]; });
    }
  });

  T.suite('core: V3 manifests list every new file once, in load order (cameo.js after combat.js, Benedick after Pebbles, act 4 after the DM)', function (t) {
    const M = window.DD_MANIFEST || [], X = window.DD_EXTRA_SCRIPTS || [];
    function at(list, p) { return list.indexOf(p); }
    function once(list, p) { return list.filter(function (q) { return q === p; }).length === 1; }
    function after(list, a, b) { return at(list, a) >= 0 && at(list, b) > at(list, a); }
    const game = [['js/engine/combat.js', 'js/engine/cameo.js'], ['js/data/heroes/pebbles.js', 'js/data/heroes/benedick.js'],
      ['js/data/bosses/dm.js', 'js/data/bosses/gardener.js'], ['js/data/bosses/gardener.js', 'js/data/bosses/league.js'],
      ['js/data/bosses/league.js', 'js/data/bosses/galbraith.js'], ['js/data/bosses/galbraith.js', 'js/data/bosses/coven.js'],
      ['js/data/bosses/coven.js', 'js/data/bosses/svammiel.js'], ['js/data/bosses/svammiel.js', 'js/data/bosses/goats.js'],
      ['js/data/events.js', 'js/data/events_act4.js'], ['js/data/narrator.js', 'js/data/svammiel_lines.js']];
    game.forEach(function (p) { t.ok(once(M, p[1]) && after(M, p[0], p[1]), p[1] + ' once, after ' + p[0]); });
    t.ok(after(M, 'js/engine/cameo.js', 'js/engine/autoplay.js') && after(M, 'js/data/bosses/goats.js', 'js/data/events.js'), 'cameo.js before autoplay.js; the bosses before the narrative files');
    const tests = [['tests/content/hero_pebbles.js', 'tests/content/hero_benedick.js'], ['tests/content/boss_dm.js', 'tests/content/boss_gardener.js'],
      ['tests/content/boss_gardener.js', 'tests/content/boss_league.js'], ['tests/content/boss_league.js', 'tests/content/boss_galbraith.js'],
      ['tests/content/boss_galbraith.js', 'tests/content/boss_coven.js'], ['tests/content/boss_coven.js', 'tests/content/boss_svammiel.js'],
      ['tests/content/boss_svammiel.js', 'tests/content/boss_goats.js'], ['tests/content/narrative.js', 'tests/content/svammiel_lines.js'],
      ['tests/content/svammiel_lines.js', 'tests/content/events_act4.js'], ['tests/content/events_act4.js', 'tests/content/integration.js']];
    tests.forEach(function (p) { t.ok(once(X, p[1]) && after(X, p[0], p[1]), p[1] + ' once, after ' + p[0]); });
    t.ok(once(X, 'tests/core_tests.js'), 'tests/core_tests.js is listed once');
    // a listed file that failed to load is reported by the loader, never an error
    t.ok(!(DD.errors || []).some(function (e) { return /cameo|benedick|goats|gardener|league|galbraith|coven|svammiel|events_act4/.test(e); }), 'no load error from a V3 file');
  });

  // h19 (heroes 18-20, docs/notes/h19-contract.md; plan .tmp/h19/plan.md D1, D2, D5): the three new heroes' files and
  // suites load once each, right after Benedick's, in the user's order (Rasma, Biz, Phat Gus); wave 0 ships them as
  // empty stubs, so they are only checked for loading, never for what they register
  T.suite('core: V3 manifests (h19) — Rasma, Biz and Phat Gus load once each, in the user\'s order, after Benedick', function (t) {
    const M = window.DD_MANIFEST || [], X = window.DD_EXTRA_SCRIPTS || [], missing = window.DD_MISSING || [];
    function at(list, p) { return list.indexOf(p); }
    function once(list, p) { return list.filter(function (q) { return q === p; }).length === 1; }
    const game = ['js/data/heroes/benedick.js', 'js/data/heroes/rasma.js', 'js/data/heroes/biz.js', 'js/data/heroes/gus.js'];
    const tests = ['tests/content/hero_benedick.js', 'tests/content/hero_rasma.js', 'tests/content/hero_biz.js', 'tests/content/hero_gus.js'];
    [[M, game, 'js/data/enemies/act1.js'], [X, tests, 'tests/content/shared.js']].forEach(function (c) {
      const list = c[0], files = c[1];
      for (let i = 1; i < files.length; i++) {
        t.ok(once(list, files[i]) && at(list, files[i]) === at(list, files[i - 1]) + 1, files[i] + ' once, right after ' + files[i - 1]);
      }
      t.ok(at(list, files[files.length - 1]) < at(list, c[2]), files[files.length - 1] + ' before ' + c[2] + ' (the hero block)');
    });
    game.slice(1).concat(tests.slice(1)).forEach(function (p) {
      t.ok(missing.indexOf(p) < 0, p + ' exists (a stub until its owner lands it)');
    });
    // by file path, not a bare word ("gus" is inside "fungus" and "disgust", "biz" inside "bizarre")
    const H19_FILE = /(?:heroes\/|hero_)(?:rasma|biz|gus)\.js/;
    t.ok(H19_FILE.test('SyntaxError @ file:///x/js/data/heroes/gus.js:3') && H19_FILE.test('x @ file:///x/tests/content/hero_biz.js:1') &&
      !H19_FILE.test('fungus is not defined @ file:///x/js/data/enemies/act1.js:9'), 'the load-error check matches an h19 file\'s path, not a word like "fungus"');
    t.ok(!(DD.errors || []).some(function (e) { return H19_FILE.test(e); }), 'no load error from an h19 file');
    t.log('h19 heroes registered so far: ' + (['rasma', 'biz', 'gus'].filter(function (id) { return !!DD.getHero(id); }).join(', ') || 'none (the stubs)'));
  });

  // h21 (heroes 21-22 and the quest piece, docs/notes/h21-contract.md; plan .tmp/h21/plan.md D1, D2, D4, D5): the quest
  // piece loads in the engine block after cameo.js and before autoplay.js; Priscilla and Master Dorkhai load right after
  // Phat Gus, in the user's order; wave 0 ships all of them as empty stubs, so only loading is checked here
  T.suite('core: V3 manifests (h21) - the quest piece, Priscilla and Master Dorkhai load once each, in order', function (t) {
    const M = window.DD_MANIFEST || [], X = window.DD_EXTRA_SCRIPTS || [], missing = window.DD_MISSING || [];
    function at(list, p) { return list.indexOf(p); }
    function once(list, p) { return list.filter(function (q) { return q === p; }).length === 1; }
    const Q = 'js/engine/quests.js', QT = 'tests/quests_tests.js';
    t.ok(once(M, Q) && at(M, Q) > at(M, 'js/engine/cameo.js') && at(M, Q) < at(M, 'js/engine/autoplay.js'),
      Q + ' once, in the engine block after cameo.js and before autoplay.js');
    t.ok(at(M, Q) < at(M, 'js/data/heroes/zarathor.js'), Q + ' before every hero file (the kinds register through core, the calls come at runtime)');
    t.ok(once(X, QT) && at(X, QT) === at(X, 'tests/content_tests.js') + 1, QT + ' once, right after tests/content_tests.js');
    const game = ['js/data/heroes/gus.js', 'js/data/heroes/priscilla.js', 'js/data/heroes/dorkhai.js'];
    const tests = ['tests/content/hero_gus.js', 'tests/content/hero_priscilla.js', 'tests/content/hero_dorkhai.js'];
    [[M, game, 'js/data/enemies/act1.js'], [X, tests, 'tests/content/shared.js']].forEach(function (c) {
      const list = c[0], files = c[1];
      for (let i = 1; i < files.length; i++) {
        t.ok(once(list, files[i]) && at(list, files[i]) === at(list, files[i - 1]) + 1, files[i] + ' once, right after ' + files[i - 1]);
      }
      t.ok(at(list, files[files.length - 1]) < at(list, c[2]), files[files.length - 1] + ' before ' + c[2] + ' (the hero block)');
    });
    [Q, QT].concat(game.slice(1), tests.slice(1)).forEach(function (p) {
      t.ok(missing.indexOf(p) < 0, p + ' exists (a stub until its owner lands it)');
    });
    // by file path, not a bare word ("quests" is in "requests", "dork" could be anywhere)
    const H21_FILE = /(?:heroes\/|hero_)(?:priscilla|dorkhai)\.js|engine\/quests\.js|quests_tests\.js/;
    t.ok(H21_FILE.test('SyntaxError @ file:///x/js/data/heroes/dorkhai.js:3') && H21_FILE.test('x @ file:///x/tests/content/hero_priscilla.js:1') &&
      H21_FILE.test('x @ file:///x/js/engine/quests.js:9') && H21_FILE.test('x @ file:///x/tests/quests_tests.js:2') &&
      !H21_FILE.test('v2 requests failed @ file:///x/tests/engine_tests.js:9'), 'the load-error check matches an h21 file\'s path, not a word like "requests"');
    t.ok(!(DD.errors || []).some(function (e) { return H21_FILE.test(e); }), 'no load error from an h21 file');
    t.ok(typeof DD.registerQuestKind === 'function' && typeof DD.getQuestKind === 'function' && !!DD.defs.questKinds,
      'DD.registerQuestKind, DD.getQuestKind and DD.defs.questKinds exist (core)');
    t.ok(!!DD.Quests && typeof DD.Quests === 'object', 'DD.Quests exists (' + (DD.Quests && DD.Quests.stub ? 'the core stand-in' : 'js/engine/quests.js') + ')');
    t.log('h21 heroes registered so far: ' + (['priscilla', 'dorkhai'].filter(function (id) { return !!DD.getHero(id); }).join(', ') || 'none (the stubs)') +
      '; quest kinds: ' + Object.keys(DD.defs.questKinds || {}).length);
  });

  // h23 (heroes 23-24, docs/notes/h23-contract.md; plan .tmp/h23/plan.md D1, D2, D5): Deckard and Rai'el load once each,
  // right after Master Dorkhai (before Benedick in the UI order, but the manifest order is file order); wave 0 ships them
  // as empty stubs, so only loading is checked here, never what they register
  T.suite('core: V3 manifests (h23) - Deckard and Rai\'el load once each, in order', function (t) {
    const M = window.DD_MANIFEST || [], X = window.DD_EXTRA_SCRIPTS || [], missing = window.DD_MISSING || [];
    function at(list, p) { return list.indexOf(p); }
    function once(list, p) { return list.filter(function (q) { return q === p; }).length === 1; }
    const game = ['js/data/heroes/dorkhai.js', 'js/data/heroes/deckard.js', 'js/data/heroes/rael.js'];
    const tests = ['tests/content/hero_dorkhai.js', 'tests/content/hero_deckard.js', 'tests/content/hero_rael.js'];
    [[M, game, 'js/data/enemies/act1.js'], [X, tests, 'tests/content/shared.js']].forEach(function (c) {
      const list = c[0], files = c[1];
      for (let i = 1; i < files.length; i++) {
        t.ok(once(list, files[i]) && at(list, files[i]) === at(list, files[i - 1]) + 1, files[i] + ' once, right after ' + files[i - 1]);
      }
      t.ok(at(list, files[files.length - 1]) < at(list, c[2]), files[files.length - 1] + ' before ' + c[2] + ' (the hero block)');
    });
    game.slice(1).concat(tests.slice(1)).forEach(function (p) {
      t.ok(missing.indexOf(p) < 0, p + ' exists (a stub until its owner lands it)');
    });
    // by file path, not a bare word ("rael" and "deckard" could sit inside any other word or message)
    const H23_FILE = /(?:heroes\/|hero_)(?:deckard|rael)\.js/;
    t.ok(H23_FILE.test('SyntaxError @ file:///x/js/data/heroes/rael.js:3') && H23_FILE.test('x @ file:///x/tests/content/hero_deckard.js:1') &&
      !H23_FILE.test('Israel is not defined @ file:///x/js/data/enemies/act1.js:9') && !H23_FILE.test('a deckard is not a file @ file:///x/tests/engine_tests.js:9'),
    'the load-error check matches an h23 file\'s path, not a word like "Israel" or "deckard"');
    t.ok(!(DD.errors || []).some(function (e) { return H23_FILE.test(e); }), 'no load error from an h23 file');
    t.log('h23 heroes registered so far: ' + (['deckard', 'rael'].filter(function (id) { return !!DD.getHero(id); }).join(', ') || 'none (the stubs)'));
  });

  // h25 (hero 25, docs/notes/h25-contract.md; plan .tmp/h25/plan.md D1, D2, D5): Dave Prime loads once, right after Rai'el
  // (before Benedick in the UI order, but the manifest order is file order); wave 0 ships an empty stub, so only loading is
  // checked here, never what he registers
  T.suite('core: V3 manifests (h25) - Dave Prime loads once, in order', function (t) {
    const M = window.DD_MANIFEST || [], X = window.DD_EXTRA_SCRIPTS || [], missing = window.DD_MISSING || [];
    function at(list, p) { return list.indexOf(p); }
    function once(list, p) { return list.filter(function (q) { return q === p; }).length === 1; }
    [[M, 'js/data/heroes/rael.js', 'js/data/heroes/daveprime.js', 'js/data/enemies/act1.js'],
      [X, 'tests/content/hero_rael.js', 'tests/content/hero_daveprime.js', 'tests/content/shared.js']].forEach(function (c) {
      const list = c[0];
      t.ok(once(list, c[2]) && at(list, c[2]) === at(list, c[1]) + 1, c[2] + ' once, right after ' + c[1]);
      t.ok(at(list, c[2]) < at(list, c[3]), c[2] + ' before ' + c[3] + ' (the hero block)');
      t.ok(missing.indexOf(c[2]) < 0, c[2] + ' exists (a stub until its owner lands it)');
    });
    // by file path, not a bare word ("dave" or "prime" could sit inside any other word or message)
    const H25_FILE = /(?:heroes\/|hero_)daveprime\.js/;
    t.ok(H25_FILE.test('SyntaxError @ file:///x/js/data/heroes/daveprime.js:3') && H25_FILE.test('x @ file:///x/tests/content/hero_daveprime.js:1') &&
      !H25_FILE.test('daveprime is not defined @ file:///x/js/data/enemies/act1.js:9') && !H25_FILE.test('a prime number @ file:///x/tests/engine_tests.js:9'),
    'the load-error check matches the h25 files\' paths, not a word like "daveprime" or "prime"');
    t.ok(!(DD.errors || []).some(function (e) { return H25_FILE.test(e); }), 'no load error from an h25 file');
    t.log('h25 hero registered so far: ' + (DD.getHero('daveprime') ? 'daveprime' : 'none (the stub)'));
  });

  // h21 (addendum-quests §3, §5, §16 Q0): the quest-kind registry and the DD.Quests stand-in. The stand-in answers every
  // call with nothing until js/engine/quests.js assigns the real piece; then only the registry is checked here
  T.suite('core: h21 DD.registerQuestKind defaults and the DD.Quests API (the core stand-in until js/engine/quests.js assigns the real one)', function (t) {
    const before = DD.problems.length;
    const id = 'qst_t_core_kind', id2 = 'qst_t_core_kind_2';
    try {
      const k = DD.registerQuestKind({ id: id, owner: 'test', source: 'sidequest', name: 'Core Errand' });
      t.ok(DD.getQuestKind(id) === k && DD.defs.questKinds[id] === k, 'registered: DD.getQuestKind / DD.defs.questKinds');
      t.ok(k.icon === '📜' && k.public === false && k.keep === false && k.hooks && !Object.keys(k.hooks).length,
        'defaults: icon 📜, public false, keep false, no hooks');
      const k2 = DD.registerQuestKind({ id: id2, owner: 'test', source: 'job', name: 'Other', icon: '📌', public: true, keep: true });
      t.ok(k2.hooks !== k.hooks && k2.icon === '📌' && k2.public === true && k2.keep === true, 'given fields win; each def gets its own hooks');
      t.eq(DD.getQuestKind('qst_t_no_such_kind'), null, 'an unknown id → null');
      t.eq(DD.problems.length, before, 'no registration warnings');
      const n = DD.problems.length;
      DD.registerQuestKind({ id: id + '_bad', name: 'No owner' });
      t.ok(DD.problems.length - n >= 2 && DD.problems.slice(n).some(function (p) { return /missing required field "owner"/.test(p); }) &&
        DD.problems.slice(n).some(function (p) { return /missing required field "source"/.test(p); }), 'owner and source are required (a warning each)');
      DD.problems.length = n;
      // review-contract: name is the third required field (the tracker's task text)
      DD.registerQuestKind({ id: id + '_nameless', owner: 'test', source: 'job' });
      const nameless = DD.problems.slice(n);
      t.ok(nameless.length === 1 && /questKinds "qst_t_core_kind_nameless" is missing required field "name"/.test(nameless[0]),
        'name is required too (exactly one warning: ' + nameless.join(' | ') + ')');
      DD.problems.length = n;
    } finally {
      [id, id2, id + '_bad', id + '_nameless'].forEach(function (x) { delete DD.defs.questKinds[x]; });
    }
    const Q = DD.Quests;
    t.ok(!!Q, 'DD.Quests exists');
    const CALLS = ['start', 'announce', 'progress', 'complete', 'close', 'closeAll', 'list', 'holding', 'pinnedOn', 'byUid',
      'anyOpen', 'unit', 'ownerOf', 'roundsLeft', 'rows', 'rowOf', 'marksOf', 'diff', 'gainOf', 'endValue', 'tally', 'report',
      'kind', 'registerKind'];
    CALLS.forEach(function (c) { t.ok(Q && typeof Q[c] === 'function', 'DD.Quests.' + c + '()'); });
    t.ok(Q && Q.ROUNDS && typeof Q.ROUNDS.normal === 'number' && typeof Q.ROUNDS.elite === 'number' && typeof Q.ROUNDS.boss === 'number',
      'DD.Quests.ROUNDS (normal / elite / boss)');
    t.ok(Q && Array.isArray(Q.STATUSES) && Array.isArray(Q.HOOKS), 'DD.Quests.STATUSES / HOOKS');
    if (!Q || Q.stub !== true) { t.log('js/engine/quests.js has replaced the core stand-in (DD.Quests.stub is ' + (Q && Q.stub) + ')'); return; }
    t.eq(Q.ROUNDS.normal + '/' + Q.ROUNDS.elite + '/' + Q.ROUNDS.boss, '5.5/7/9.5', 'the stand-in\'s ROUNDS: 5.5 / 7 / 9.5 (addendum-quests §10.1)');
    t.eq(Q.STATUSES.join(), 'open,done,failed,expired,void,withdrawn,over', 'the stand-in\'s STATUSES');
    // every call of addendum-quests §5, with plausible and with empty arguments: nothing happens, nothing throws
    const s = { round: 1, units: [], rules: [], data: {} }, q = { uid: 'q1', kind: id, status: 'open', need: 1, have: 0, data: {} };
    const u = { id: 'h_x_1', x: 1, y: 1 };
    const errs = [];
    function call(c, args) { try { return Q[c].apply(Q, args); } catch (e) { errs.push(c + ': ' + e); return 'threw'; } }
    const answers = {
      start: call('start', [s, { kind: id, holder: u.id, need: 2 }]), announce: call('announce', [q]),
      progress: call('progress', [q, 1, 'kill', u]), complete: call('complete', [q, u, 'kill']), close: call('close', [q, 'failed']),
      closeAll: call('closeAll', [s, { giverId: u.id }, 'expired']), list: call('list', [s, { open: true }]),
      holding: call('holding', [s, u.id, 'job']), pinnedOn: call('pinnedOn', [s, u.id]), byUid: call('byUid', [s, 'q1']),
      anyOpen: call('anyOpen', [s]), unit: call('unit', [s, u.id]), ownerOf: call('ownerOf', [u, s]), roundsLeft: call('roundsLeft', [s]),
      rows: call('rows', [s]), rowOf: call('rowOf', [q, s]), marksOf: call('marksOf', [u, s]), diff: call('diff', [s, s]),
      gainOf: call('gainOf', [s, s, u]), endValue: call('endValue', [u, 1, 1]), tally: call('tally', [s, 'test.x', 1]), report: call('report', [s]),
    };
    t.eq(errs.join(' | '), '', 'every call answers without throwing');
    const want = { start: null, announce: false, progress: false, complete: false, close: false, closeAll: 0, list: '[]', holding: '[]',
      pinnedOn: '[]', byUid: null, anyOpen: false, unit: null, ownerOf: null, roundsLeft: 0, rows: '[]', rowOf: null, marksOf: '[]',
      diff: '[]', gainOf: 0, endValue: 0, tally: 0, report: null };
    Object.keys(want).forEach(function (c) {
      const got = Array.isArray(answers[c]) ? (answers[c].length ? 'a list of ' + answers[c].length : '[]') : answers[c];
      t.eq(got, want[c], 'the stand-in: ' + c + '() → ' + JSON.stringify(want[c]));
    });
    const empty = [];
    CALLS.filter(function (c) { return c !== 'registerKind'; }).forEach(function (c) { call(c, empty); });
    t.eq(errs.join(' | '), '', 'every call with no arguments answers without throwing');
    t.ok(JSON.stringify(s) === JSON.stringify({ round: 1, units: [], rules: [], data: {} }) && q.status === 'open' && q.have === 0,
      'the stand-in touched neither the state nor the record (no state.data.quests, no qst_board rule)');
    // kind / registerKind: the runtime alias and the Q0 fallback write the same map as core's registry
    try {
      const k = Q.registerKind({ id: id, owner: 'test', source: 'job', name: 'Fallback Job' });
      t.ok(DD.defs.questKinds[id] === k && Q.kind(id) === k && DD.getQuestKind(id) === k && k.icon === '📜',
        'registerKind writes DD.defs.questKinds (with the defaults); kind(id) aliases DD.getQuestKind');
      t.eq(Q.kind('qst_t_no_such_kind'), null, 'kind(unknown) → null');
    } finally { delete DD.defs.questKinds[id]; }
    t.eq(DD.problems.length, before, 'no DD.warn from the stand-in');
  });
})();
