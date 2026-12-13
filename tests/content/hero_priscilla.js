/* Dungeons and Degenerates — tests/content/hero_priscilla.js
 * Suites "hero_priscilla: …" for js/data/heroes/priscilla.js (owner: HERO-PRISCILLA; spec .tmp/h21/addendum-priscilla.md
 * §19, the shared piece .tmp/h21/addendum-quests.md): the hero def and her three text rules, the draw (one state.rng
 * call, eligibility, the spare rule, the blank note), specimens (drops, placement, bagging, re-placement, stuck), every
 * errand's condition, the Gold Star and the biscuit (the D9 guard), the last kill / victory lap / "See me." / the
 * report card, every skill at every level, the signature, the items, HUD previews, interplay (Betty, Phat Gus, Master
 * Dorkhai, goblin foes; skipped when a file isn't loaded), v2 edge cases, AutoPlay, the sprite and painters at every
 * yaw, and the zz sim (sim=1 only).
 * Run: bash tools/test.sh "suite=hero_priscilla&isolate=heroes/priscilla,hero_priscilla"
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  const HERO = 'priscilla';
  const POOL = ['pri_hand', 'pri_frost', 'pri_missiles', 'pri_polymorph', 'pri_grease', 'pri_snowball', 'pri_misty', 'pri_show_tell', 'pri_label'];
  const ALL = ['pri_missile', 'pri_jar'].concat(POOL);
  const ITEMS = ['pri_extra_credit', 'pri_curve', 'pri_biscuit_robe'];
  const KINDS = ['pri_q_corpses', 'pri_q_tails', 'pri_q_femurs', 'pri_q_ooze', 'pri_q_leafy', 'pri_q_eyeball', 'pri_q_brimstone', 'pri_q_parts',
    'pri_q_lunchbox', 'pri_q_frozen', 'pri_q_splinters', 'pri_q_floor', 'pri_q_souvenir', 'pri_q_acorn', 'pri_q_blank'];
  const BARK_KEYS = ['select', 'start', 'move', 'kill', 'hurt', 'lowhp', 'downed', 'revive', 'ally_down', 'levelup', 'victory', 'idle', 'signature'];
  const CUSTOM_BARKS = ['note', 'bag', 'goldstar', 'fail', 'nibbled', 'sheep', 'acorn', 'quest_given', 'lost', 'confiscated', 'goblin_hello', 'goblin_lunch', 'label', 'misty'];
  const RESERVED = ['Priscilla', 'Magic Missile (Singular)', 'Mage Hand-Me-Down', 'Ray of Frost (Mild Chill)', 'Magic Missile (Plural)', 'Polymorph (Newt-ish)',
    'Grease (Kitchen Grade)', 'Snowball Swarm (Practice Size)', 'Misty Step (Damp)', 'Show and Tell', 'Label Maker', 'Into the Jar!', 'Sidequest!', 'Gold Star',
    'Labelled', 'Specimen', 'Wand of Extra Credit', 'Graded on a Curve', 'Robe With a Biscuit Pocket'];
  const CONTEMPT = /\b(traitor|dropout|freak|ugly|stupid|filthy|vermin|runt|pest)\b/i;
  const ACT4 = /Svammiel|Galbraith|Gardener|Gristle|Kelek|Warduke|Zarak|Zargash|Skylla|Rapping|\bAct IV\b|\bact 4\b|fourth act|Under the Table/i;
  const DORKHAI_LINE = 'Master Dorkhai, do guildmasters give gold stars? Asking for me.';

  // ---- helpers -----------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function P() { return DD.Priscilla; }
  function Q() { return DD.Quests; }
  function S() { return DD.Combat.state; }
  function ready(t) {
    if (!DD.getHero(HERO) || !P()) { t.skip('priscilla.js not loaded'); return false; }
    if (!Q() || Q().stub) { t.skip('DD.Quests not loaded'); return false; }
    return true;
  }
  /**
   * Sandbox that never ends on its own, 9×9 stone, heroes first; enemies pass unless cfg.enemyAi. Her errand: cfg.errand
   * (a kind id), 'draw' (the real weighted draw), else the blank note (no specimens in skill tests).
   */
  function fight(cfg) {
    cfg = cfg || {};
    const heroes = (cfg.heroes || [{ x: 2, y: 4 }]).map(function (h) { return Object.assign({ id: HERO, level: 1, skills: [] }, h); });
    P().force(cfg.errand === 'draw' ? null : cfg.errand || 'pri_q_blank');
    try {
      DD.Combat.sandbox(Object.assign({
        w: 9, h: 9, seed: 7, enemyAi: false, enemies: [],
        objective: { type: 'custom', text: 'Priscilla test' }, encounter: { id: 'pri_test_arena', checkObjective: function () { return null; } },
      }, cfg, { heroes: heroes }));
    } finally { P().force(null); }
    return S();
  }
  function Pr() { return DD.Combat.heroes().filter(function (u) { return u.defId === HERO; })[0]; }
  function hero(id) { return DD.Combat.heroes().filter(function (u) { return u.defId === id; })[0]; }
  /** Every enemy-side unit in spawn order, the dead included (stable indexes across kills). */
  function foes() { return S().units.filter(function (u) { return u.side === 'enemy'; }); }
  function has(u, id) { return A().hasStatus(u, id); }
  function rec(u) { return P().recordOf(u || Pr()); }
  function words(s) { return String(s).split(/\s+/).filter(Boolean).length; }
  function norm(s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function specs() { const out = []; S().grid.tiles.forEach(function (t) { if (t.obj && t.obj.id === 'pri_specimen') out.push(t); }); return out; }
  function objAt(x, y) { const t = DD.Grid.tile(x, y); return t && t.obj; }
  function give(u, id, level) {
    if (id === 'pri_jar') { S().hype = 100; return u.signature; }
    if (id === 'pri_missile') return u.basic;
    const sl = DD.Act.makeSlot(id, level || 1);
    u.skills = [sl];
    return sl;
  }
  function use(t, u, sl, x, y, label) {
    const why = DD.Combat.canUse(u, sl);
    const ok = why === true && DD.Combat.useSkill(u, sl, x, y);
    t.ok(ok, (label || sl.id) + ' used @' + x + ',' + y + (why === true ? '' : ' (' + why + ')'));
    return ok;
  }
  function toHerTurn(u) {
    for (let i = 0; i < 10; i++) {
      DD.Combat.endTurn();
      if (DD.Combat.current() === u || S().result) return true;
    }
    return false;
  }
  function desc(id, level, user) { return DD.skillDesc(DD.getSkill(id), level, user || null); }
  /** Every DD.Act.heal call made while fn runs. */
  function healCalls(fn) {
    const list = [], orig = DD.Act.heal;
    DD.Act.heal = function (src, target, k, opts) {
      const healed = orig.apply(this, arguments);
      list.push({ src: src, target: target, n: k, via: opts && opts.via, healed: healed, sim: !!DD.Act.simulating });
      return healed;
    };
    try { fn(); } finally { DD.Act.heal = orig; }
    return list;
  }
  function lifts(calls) { return calls.filter(function (x) { return !x.sim && x.via === 'lift:priscilla'; }); }
  function logged(re, fn) {
    const list = [], orig = A().log;
    A().log = function (msg) { if (re.test(String(msg))) list.push(String(msg)); return orig.apply(this, arguments); };
    try { fn(); } finally { A().log = orig; }
    return list;
  }
  /** state.rng draws made while fn runs. */
  function rngDraws(s, fn) {
    let n = 0;
    const r = s.rng, nx = r.next, it = r.int;
    r.next = function () { n++; return nx.apply(r, arguments); };
    r.int = function () { n++; const k = n; const v = it.apply(r, arguments); n = k; return v; };
    try { fn(); } finally { r.next = nx; r.int = it; }
    return n;
  }
  /** Clear this fight's records and the rule, then draw again (the real weighted draw). */
  function redraw(u) {
    const s = S();
    s.data.quests = null;
    A().removeRule('qst_board');
    return P().draw(u);
  }
  function textOf(h) {
    const parts = [h.blurb, h.role, h.epithet, h.race, h.cls, h.passive.name, h.passive.desc, P().passiveDesc(null)];
    ALL.forEach(function (id) { const s = DD.getSkill(id); parts.push(s.name); for (let lv = 1; lv <= s.levels.length; lv++) parts.push(desc(id, lv)); parts.push(s.flavor || '', s.forgetWarning || ''); });
    ITEMS.forEach(function (id) { const it = DD.getItem(id); parts.push(it.name, it.desc, it.flavor || ''); });
    ['pri_gold_star', 'pri_labelled'].forEach(function (id) { const st = DD.getStatus(id); parts.push(st.name, typeof st.desc === 'function' ? st.desc({}) : st.desc); });
    parts.push(DD.getObject('pri_specimen').desc);
    Object.keys(h.barks).forEach(function (k) { Array.prototype.push.apply(parts, h.barks[k]); });
    parts.push.apply(parts, P().REPLIES.concat(P().FAILS, [P().EARLY, P().BLANK_NOTE], Object.keys(P().PS).map(function (k) { return P().PS[k]; })));
    parts.push.apply(parts, notes());
    Object.keys(P().BOSS_NOTES).forEach(function (k) { const b = P().BOSS_NOTES[k]; parts.push(b.name, b.label, b.note[0], b.note[1]); });
    KINDS.forEach(function (id) { const k = DD.getQuestKind(id); parts.push(typeof k.name === 'string' ? k.name : ''); });
    parts.push.apply(parts, myTips());
    return parts;
  }
  function notes() {
    const out = [];
    KINDS.forEach(function (id) { [1, 2, 3].forEach(function (n) { out.push(P().noteFor(id, n, [])); }); });
    [1, 2, 3].forEach(function (n) { out.push(P().noteFor('pri_q_souvenir', n, [{ defId: 'x' }, { defId: 'y' }])); });
    [1, 2, 3].forEach(function (n) { out.push(P().noteFor('pri_q_souvenir', n, [{ defId: 'x', tags: ['goblinoid'] }])); });
    return out;
  }
  function myTips() { return (DD.defs.narration.tips || []).filter(function (l) { return /Priscilla/.test(l); }); }
  function sentences(s) { return String(s).split(/(?<=[.!?…])\s+|\n|:\s/); }
  function heroWords() {
    const out = [];
    Object.keys(DD.defs.heroes).forEach(function (id) {
      if (/^test_/.test(id) || id === HERO) return;
      String(DD.getHero(id).name).split(/[^A-Za-z]+/).forEach(function (w) { if (w.length >= 3 && /^[A-Z]/.test(w) && w !== 'The') out.push(w); });
    });
    return out;
  }

  // ---- 1. definition ----------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: definition, pool, statuses, object, 15 quest kinds, items, barks, the three text rules, names, the gates', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    t.ok(h.name === 'Priscilla' && h.epithet === 'the Fetching' && h.race === 'Goblin' && h.cls === 'Wizard (Apprentice)', 'Priscilla the Fetching, Goblin, Wizard (Apprentice)');
    t.eq(h.role, 'Frost & errands · a sidequest every fight', 'role (41 characters)');
    t.eq(h.complexity, 2, 'complexity ★★');
    t.eq(h.color, '#4f5bd5', 'homework-ink indigo');
    t.eq(h.unlock, null, 'available from the start');
    t.eq(h.pronoun, 'she', 'pronoun she (the user: "a female goblin wizard")');
    t.eq(JSON.stringify(h.stats), JSON.stringify({ hp: 24, ap: 3, mov: 4, armor: 0, init: 2 }), '24 HP / 3 AP / move 4 / armor 0 / init +2');
    t.eq(h.growth.hp, 4, '+4 HP a level');
    t.ok(h.stats.hp + 3 * h.growth.hp === 36 && 36 >= 29, 'level 4: 36 HP (the act-3 floor is 29)');
    t.eq(JSON.stringify(h.flags), '{}', 'flags {}: no hop, not immovable, no pocket slot (the narrator tips stay true)');
    t.eq(h.basic, 'pri_missile', 'basic: Magic Missile (Singular)');
    t.eq(h.signature, 'pri_jar', 'signature: Into the Jar!');
    t.eq(DD.getSkill('pri_jar').hype, 100, 'the signature costs 100 Hype');
    t.eq(JSON.stringify(h.startingSkills), JSON.stringify(['pri_hand', 'pri_frost']), 'starters: Mage Hand-Me-Down + Ray of Frost (Mild Chill)');
    t.eq(JSON.stringify(h.skillPool.slice().sort()), JSON.stringify(POOL.slice().sort()), 'a pool of 9');
    t.ok(h.skillPool.indexOf(h.basic) < 0 && h.skillPool.indexOf(h.signature) < 0, 'basic and signature never socketed');
    const own = Object.keys(DD.defs.skills).filter(function (k) { return DD.defs.skills[k].owner === HERO; }).sort();
    t.eq(JSON.stringify(own), JSON.stringify(ALL.slice().sort()), '11 skills owned by priscilla');
    t.eq(JSON.stringify(h.summons), '[]', 'no summons');
    const gs = DD.getStatus('pri_gold_star'), lb = DD.getStatus('pri_labelled');
    t.ok(gs && gs.type === 'buff' && gs.decay === 'never' && gs.defaultTurns === -1 && gs.stacking === 'none' && gs.quest === 'reward' && gs.icon === '⭐', 'pri_gold_star: a rest-of-fight buff, quest: reward');
    t.ok(lb && lb.type === 'debuff' && lb.decay === 'never' && lb.icon === '🏷️', 'pri_labelled: a debuff for the fight');
    const od = DD.getObject('pri_specimen');
    t.ok(od && od.blocksMove === false && od.blocksLos === false && od.hp === 0 && od.targetable === false && !od.loot && typeof od.draw === 'function' && typeof od.autoplay === 'function',
      'pri_specimen: non-blocking, see-through, hp 0, untargetable, not loot, its painter and hint');
    // 15 quest kinds, through the core registry, each passing the piece's static checks
    const kinds = Object.keys(DD.defs.questKinds).filter(function (k) { return DD.defs.questKinds[k].owner === HERO; }).sort();
    t.eq(JSON.stringify(kinds), JSON.stringify(KINDS.slice().sort()), '15 quest kinds (14 errands + pri_q_blank)');
    const allowed = Q().HOOKS.concat(['onObjectDestroyed']);
    KINDS.forEach(function (id) {
      const k = DD.getQuestKind(id);
      t.ok(k.source === 'sidequest' && k.public === false && k.keep === true && typeof k.name === 'string' && k.name.length <= 30, id + ': sidequest, private, kept, name ≤ 30');
      t.eq(Object.keys(k.hooks).filter(function (x) { return allowed.indexOf(x) < 0; }).join(), '', id + ': only dispatched hooks');
      ['group', 'row', 'tip', 'onDone', 'onFightEnd', 'stuck', 'potential', 'worth', 'endValue', 'marks', 'paintMark', 'report'].forEach(function (f) { t.ok(typeof k[f] === 'function', id + '.' + f); });
    });
    t.eq(DD.getQuestKind('pri_q_corpses').name, 'Corpses of Enemies', 'the user\'s own example is an errand');
    t.ok(!/qst_/.test(Object.keys(DD.defs.questKinds).filter(function (k) { return DD.defs.questKinds[k].owner === HERO; }).join()), 'her kinds use her prefix');
    // items
    const its = ITEMS.map(function (id) { return DD.getItem(id); });
    t.eq(its.map(function (it) { return it.hero + ':' + it.slot + '/' + it.rarity; }).join(','), 'priscilla:weapon/legendary,priscilla:trinket/rare,priscilla:armor/rare', 'legendary weapon, rare trinket, rare armor');
    t.eq(DD.getItem('pri_extra_credit').desc, '+10% damage. When Priscilla completes her sidequest, her cooldowns reset.', 'Wand desc');
    t.eq(DD.getItem('pri_curve').desc, 'Priscilla\'s sidequests need one fewer thing (at least 1).', 'Curve desc');
    t.eq(DD.getItem('pri_biscuit_robe').desc, '+5 max HP. Her Gold Star\'s biscuit heals 3 more HP.', 'Robe desc');
    t.ok(its.every(function (it) { return !it.stats.block && !it.stats.heal; }), 'no starting Block, no healing stat');
    // skills: levels, tags, pure descs, word caps
    ALL.forEach(function (id) {
      const s = DD.getSkill(id), tags = s.tags || [];
      if (POOL.indexOf(id) >= 0) t.eq(s.levels.length, 3, id + ': 3 levels');
      t.ok(tags.indexOf('fire') < 0 && tags.indexOf('heal') < 0 && s.kind !== 'heal', id + ': no fire / heal tag, not kind heal');
      for (let lv = 1; lv <= s.levels.length; lv++) {
        const d = desc(id, lv);
        t.ok(!/undefined|NaN|\[object/.test(d) && d.length > 10, id + ' L' + lv + ' desc pure with user === null');
        const cap = id === 'pri_jar' ? 43 : 34;   // the signature: 41 words by the addendum's count (numbers aside), 43 by whitespace
        t.ok(words(d) <= cap, id + ' L' + lv + ' desc ≤ ' + cap + ' words (' + words(d) + ')');
      }
    });
    const pd = h.passive.desc;
    t.eq(pd, 'Each fight her master sends a sidequest: collect things. She bags them on or next to her (within 2 tiles of her when the fight is won), or by defeating the foe herself. ' +
      'Done: a Gold Star (+1 AP now and each later turn) and she heals 7 HP.', 'passive desc, word for word');
    t.ok(words(pd) <= 50, 'passive ≤ 50 words (' + words(pd) + ')');
    t.eq(h.passive.name, 'Sidequest!', 'passive: Sidequest!');
    t.eq(JSON.stringify(Object.keys(h.passive.hooks).sort()), JSON.stringify(['onCombatEnd', 'onCombatStart', 'onEnterTile', 'onStatusApplied', 'onTurnStart']),
      'passive hooks (all on the known list; onCombatEnd only reads her record for the report card)');
    t.ok(typeof h.passive.autoplayEnd !== 'function', 'no passive autoplayEnd: the piece\'s A3 term is the one rest-value source');
    t.eq(desc('pri_hand', 1), 'A spectral hand reaches a tile within 5 (no sight needed): it fetches every wanted specimen on or next to it, and flicks a foe standing there for 3 damage.', 'Mage Hand I word for word');
    t.eq(desc('pri_frost', 1), 'Deal 7 frost damage to a foe within 5 and Slow it for 1 turn (−2 move). A Wet foe freezes solid.', 'Ray of Frost I word for word');
    t.eq(desc('pri_jar', 1), 'A giant specimen jar slams down on a tile within 5 (no sight needed): every foe on or next to it takes 15 damage, then each non-boss foe there with 10 HP ' +
      'or less is defeated: jarred (a goblin is sent home instead).', 'Into the Jar! word for word');
    // barks
    BARK_KEYS.forEach(function (k) { t.ok((h.barks[k] || []).length >= 3 && h.barks[k].length <= 6, 'barks.' + k + ': 3-6 lines'); });
    CUSTOM_BARKS.forEach(function (k) { t.ok((h.barks[k] || []).length >= 2, 'custom barks.' + k + ': 2+ lines'); });
    let longest = 0;
    Object.keys(h.barks).forEach(function (k) { h.barks[k].forEach(function (l) { longest = Math.max(longest, l.length); t.ok(l.length > 0 && l.length <= 70, 'bubble ≤ 70: ' + JSON.stringify(l)); }); });
    P().GOBLIN_LINES.concat([P().GRIMBLE_LINE]).forEach(function (l) { t.ok(l.length <= 70, 'goblin line ≤ 70: ' + l); });
    t.log('the longest bubble: ' + longest);
    notes().concat(Object.keys(P().BOSS_NOTES).reduce(function (a, k) { return a.concat(P().BOSS_NOTES[k].note); }, [])).forEach(function (n) { t.ok(n.length <= 90, 'note ≤ 90: ' + n); });
    const hw = heroWords();
    t.ok(h.barks.swap.length >= 2 && h.barks.swap.every(function (l) {
      return /\{ally\}/.test(l) && !hw.some(function (w) { return new RegExp('\\b' + w + '\\b').test(l); });
    }), '2+ swap barks with {ally}, naming no hero');
    t.ok(h.barks.select.every(function (l) { return !hw.some(function (w) { return new RegExp('\\b' + w + '\\b').test(l); }); }), 'no select line names a hero (the pick toast is unfiltered)');
    t.ok(h.barks.quest_given.every(function (l) { return !hw.some(function (w) { return new RegExp('\\b' + w + '\\b').test(l); }); }), 'her quest_given replies name nobody');
    // THE THREE TEXT RULES
    const parts = textOf(h);
    const caps = parts.filter(function (p) { return /\bMaster\b/.test(p); });
    t.eq(JSON.stringify(caps), JSON.stringify([DORKHAI_LINE]), 'rule 1: the only capital "Master" is the idle line naming Master Dorkhai');
    const pron = [];
    parts.forEach(function (p) { sentences(p).forEach(function (sn) { if (/\bmaster\b/i.test(sn) && /\b(he|she|they|him|them|his|their|hers|theirs)\b/i.test(sn.replace(/Master Dorkhai/g, ''))) pron.push(sn); }); });
    t.eq(JSON.stringify(pron), '[]', 'rule 2: no pronoun in any sentence about her master');
    t.ok(!parts.some(function (p) { return /master/i.test(p) && /Dorkhai/.test(p) && p !== DORKHAI_LINE; }), 'no line ties her master to Master Dorkhai');
    t.eq(parts.filter(function (p) { return CONTEMPT.test(p); }).join(' | '), '', 'rule 3: no contempt words anywhere (goblins are a people)');
    t.ok(!parts.some(function (p) { return /goblin/i.test(p) && /\b(corpse|femur|tail|eyeball|part)s?\b/i.test(p) && !/lunchbox/i.test(p) && /goblin (corpse|femur|tail|part)/i.test(p); }), 'no goblin body part anywhere');
    t.ok(!parts.some(function (p) { return /\b(he|him|his|himself)\b/i.test(p); }), 'no he/him/his anywhere in her texts');
    t.eq(parts.filter(function (p) { return ACT4.test(p); }).join(' | '), '', 'no act-4 villain or act-4 word in her file');
    t.ok(!parts.some(function (p) { return /\b(Rasma|Biz|Hjalmarino|Spooder)\b/.test(p); }), 'no line names Rasma, Biz or a construct');
    if (DD.getHero('dorkhai')) t.ok(h.barks.idle.indexOf(DORKHAI_LINE) >= 0 && DD.getHero('dorkhai').name === 'Master Dorkhai', 'the Master Dorkhai idle line (D11) with him registered');
    else t.log('dorkhai.js not loaded: the Master Dorkhai idle line is not checked');
    // names, gates
    const names = {};
    function add(kind, id, nm) { if (/^test_|^qst_t_/.test(id)) return; const k = norm(nm); (names[k] = names[k] || []).push(kind + ':' + id); }
    Object.keys(DD.defs.skills).forEach(function (k) { add('skill', k, DD.defs.skills[k].name); });
    Object.keys(DD.defs.items).forEach(function (k) { add('item', k, DD.defs.items[k].name); });
    Object.keys(DD.defs.consumables || {}).forEach(function (k) { add('consumable', k, DD.defs.consumables[k].name); });
    Object.keys(DD.defs.passives || {}).forEach(function (k) { add('passive', k, DD.defs.passives[k].name); });
    Object.keys(DD.defs.statuses || {}).forEach(function (k) { add('status', k, DD.defs.statuses[k].name); });
    Object.keys(DD.defs.enemies).forEach(function (k) { add('enemy', k, DD.defs.enemies[k].name); });
    Object.keys(DD.defs.summons || {}).forEach(function (k) { add('summon', k, DD.defs.summons[k].name); });
    Object.keys(DD.defs.objects || {}).forEach(function (k) { add('object', k, DD.defs.objects[k].name); });
    Object.keys(DD.defs.heroes).forEach(function (k) { add('hero', k, DD.defs.heroes[k].name); const p = DD.defs.heroes[k].passive; if (p && p.name) add('hero passive', k, p.name); });
    RESERVED.forEach(function (nm) { const list = names[norm(nm)] || []; t.eq(list.length, 1, 'reserved name "' + nm + '" used once (' + list.join(', ') + ')'); });
    const chip = ALL.map(function (id) { return (DD.getSkill(id).name + ' (' + h.name + ') is bleeped: it can\'t be used this fight.').length; }).sort(function (a, b) { return b - a; })[0];
    t.eq(chip, 83, 'the Radio Edit chip: 83 ≤ 90 (Snowball Swarm (Practice Size))');
    Object.keys(P().BOSS_NOTES).forEach(function (k) {
      if (DD.getEnemy(k)) t.ok(DD.getEnemy(k).tier === 'boss' || !!DD.getEnemy(k).boss, 'BOSS_NOTES.' + k + ' is a registered boss');
      else t.log('BOSS_NOTES.' + k + ': its boss file is not loaded (isolated run)');
    });
    t.eq(myTips().length, 3, 'three loading tips name Priscilla');
    myTips().forEach(function (l) { t.ok(l.length <= 101, 'tip ≤ 101: ' + l); });
    const probs = T.contentHelpers && T.contentHelpers.spriteProblems;
    if (probs) t.eq(probs(h.sprite).length, 0, 'sprite spec valid ' + JSON.stringify(probs(h.sprite)));
    t.ok(h.sprite.base === 'humanoid' && h.sprite.head.hat === 'wizard' && h.sprite.head.face === 'glasses' && h.sprite.outfit === 'robe' && typeof h.sprite.overlay === 'function',
      'stock humanoid: wizard hat, glasses, robe, an overlay');
  });

  // ---- 2. the draw ----------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: the draw — one errand at combat start, exactly one state.rng call (+3 for Floor Samples), deterministic, eligibility, the spare rule, the Curve, no repeat, bosses, waves, the blank note', function (t) {
    if (!ready(t)) return;
    const MIX = [{ id: 'test_grunt', x: 6, y: 2 }, { id: 'test_grunt', x: 6, y: 4 }, { id: 'test_minion', x: 6, y: 6 }, { id: 'test_minion', x: 7, y: 6 },
      { id: 'test_web_spinner', x: 7, y: 2 }, { id: 'test_web_spinner', x: 7, y: 4 }, { id: 'test_bomber', x: 8, y: 2 }, { id: 'test_bomber', x: 8, y: 4 }];
    let s = fight({ errand: 'draw', enemies: MIX });
    let u = Pr();
    t.eq(Q().list(s, { source: 'sidequest' }).length, 1, 'exactly one errand at combat start');
    t.ok(rec(u).holder === u.id && rec(u).giverId === null && rec(u).source === 'sidequest', 'hers: holder her, no giver (her absent master), source sidequest');
    // one state.rng call (three more for Floor Samples' Xs)
    const counts = {};
    for (let i = 0; i < 40; i++) {
      s = fight({ errand: 'draw', enemies: MIX, seed: 100 + i });
      u = Pr();
      let q = null;
      const n = rngDraws(s, function () { q = redraw(u); });
      t.ok(!!q && n === (q.kind === 'pri_q_floor' ? 4 : 1), 'seed ' + (100 + i) + ': ' + (q && q.kind) + ' with ' + n + ' state.rng call(s)');
      counts[q.kind] = (counts[q.kind] || 0) + 1;
    }
    t.log('40 seeds: ' + JSON.stringify(counts));
    t.ok(Object.keys(counts).length >= 5, '40 seeds spread over the eligible pool (' + Object.keys(counts).length + ' kinds)');
    // deterministic: same seed, party and run state → same errand and Xs
    const sig = function () { const q = rec(); return q.kind + JSON.stringify(q.data.xs) + q.need; };
    fight({ errand: 'draw', enemies: MIX, seed: 31 });
    const a = sig();
    fight({ errand: 'draw', enemies: MIX, seed: 31 });
    t.eq(sig(), a, 'same seed and party: the same errand (' + a + ')');
    // growing the cosmetic pools never changes it
    const R = P().REPLIES, n0 = R.length;
    R.push('Test reply.');
    fight({ errand: 'draw', enemies: MIX, seed: 31 });
    R.splice(n0);
    t.eq(sig(), a, 'growing a cosmetic pool changes nothing');
    // eligibility per fight
    function elig(cfg, tagsFn) {
      fight(Object.assign({ errand: 'pri_q_blank' }, cfg));
      if (tagsFn) tagsFn(foes());
      const e = P().eligibleFor(S(), Pr());
      const out = {};
      e.list.forEach(function (o) { out[o.id] = o.need; });
      return out;
    }
    let e = elig({ enemies: [{ id: 'test_grunt', x: 6, y: 2 }, { id: 'test_grunt', x: 6, y: 4 }, { id: 'test_grunt', x: 6, y: 6 }] });
    t.ok(!e.pri_q_tails && e.pri_q_corpses === 2 && e.pri_q_lunchbox === 2, 'three goblins: Corpses 2, Lunchboxes 2, no Tails ' + JSON.stringify(e));
    t.ok(!e.pri_q_frozen, 'no frost source: no Flash-Frozen');
    e = elig({ heroes: [{ x: 2, y: 4, skills: ['pri_frost'] }], enemies: [{ id: 'test_grunt', x: 6, y: 2 }, { id: 'test_grunt', x: 6, y: 4 }] });
    t.eq(e.pri_q_frozen, 1, 'Ray of Frost socketed, 2 foes: Flash-Frozen need 1');
    e = elig({ enemies: [{ id: 'test_grunt', x: 6, y: 2 }, { id: 'test_grunt', x: 6, y: 4 }] }, function (f) { f.forEach(function (x) { x.tags = ['ooze']; }); });
    t.eq(e.pri_q_ooze, 1, '2 slimes: Ooze need 1 (the spare rule)');
    e = elig({ enemies: [{ id: 'test_grunt', x: 6, y: 2 }, { id: 'test_grunt', x: 6, y: 4 }] }, function (f) { f[0].tags = ['ooze']; });
    t.ok(!e.pri_q_ooze, '1 slime: Ooze ineligible');
    e = elig({ enemies: [{ id: 'test_web_spinner', x: 6, y: 2 }, { id: 'test_web_spinner', x: 6, y: 4 }, { id: 'test_web_spinner', x: 6, y: 6 }] });
    t.eq(e.pri_q_tails, 2, '3 beasts: Tails need 2');
    const six = [2, 3, 4, 5, 6, 7].map(function (y) { return { id: 'test_mortar', x: 7, y: y }; });
    e = elig({ enemies: six });
    t.eq(e.pri_q_corpses, 2, 'K = 6: Corpses need 2 (always 2: h21:balance it3)');
    e = elig({ heroes: [{ x: 2, y: 4, items: ['pri_curve'] }], enemies: six });
    t.eq(e.pri_q_corpses, 1, 'Graded on a Curve: 2 → 1');
    e = elig({ heroes: [{ x: 2, y: 4, items: ['pri_curve'] }], enemies: [{ id: 'test_web_spinner', x: 6, y: 2 }, { id: 'test_web_spinner', x: 6, y: 4 }] });
    t.eq(e.pri_q_tails, 1, 'the Curve never goes below 1');
    e = elig({ enemies: [{ id: 'test_grunt', x: 6, y: 2 }, { id: 'test_grunt', x: 6, y: 4 }] });
    t.ok(!e.pri_q_corpses, 'K = 2: no Corpses (the spare rule needs K ≥ 3)');
    e = elig({ objects: [{ x: 5, y: 1, id: 'crate' }], enemies: [{ id: 'test_grunt', x: 6, y: 2 }] });
    t.ok(!e.pri_q_splinters, '1 breakable: no Splinters');
    e = elig({ objects: [{ x: 5, y: 1, id: 'crate' }, { x: 5, y: 7, id: 'crate' }, { x: 7, y: 7, id: 'crate' }], enemies: [{ id: 'test_grunt', x: 6, y: 2 }] });
    t.eq(e.pri_q_splinters, 2, '3 breakables: Splinters need 2');
    t.ok(!e.pri_q_acorn, 'no Phat Gus: no Acorn');
    t.ok(!e.pri_q_souvenir, 'a normal fight: never the Souvenir');
    // waves counted
    e = elig({ enemies: [{ id: 'test_grunt', x: 6, y: 2 }], reinforcements: [{ round: 3, enemies: [{ id: 'test_minion', n: 2 }], edge: 'N' }] });
    t.eq(e.pri_q_femurs, 1, 'two undead in a later wave: Femurs need 1');
    // boss fights: the Souvenir weighs 6; a classic boss's bespoke note; a squad needs 3
    fight({ errand: 'pri_q_blank', kind: 'boss', objective: { type: 'boss' }, enemies: [{ id: 'test_boss', x: 6, y: 4 }, { id: 'test_minion', x: 7, y: 2 }] });
    let el = P().eligibleFor(S(), Pr());
    const sv = el.list.filter(function (o) { return o.id === 'pri_q_souvenir'; })[0];
    t.ok(sv && sv.w === 6 && sv.need === 2, 'a boss fight: the Souvenir weighs 6, need 2');
    t.ok(!el.list.some(function (o) { return o.id === 'pri_q_corpses'; }), 'the boss never counts as a corpse (one minion: no Corpses)');
    foes().filter(function (f) { return f.defId === 'test_boss'; })[0].defId = 'grimble';
    let q = redraw(Pr());
    for (let i = 0; i < 12 && q.kind !== 'pri_q_souvenir'; i++) { S().rng.next(); q = redraw(Pr()); }
    t.ok(q.kind === 'pri_q_souvenir' && q.name === 'A Souvenir From Grimble' && /tax code/.test(q.data.note), 'a classic boss: its own souvenir and note (' + q.name + ')');
    fight({ errand: 'pri_q_souvenir', kind: 'boss', objective: { type: 'boss', bossIds: ['test_brute'] }, enemies: [{ id: 'test_brute', x: 6, y: 2 }, { id: 'test_brute', x: 6, y: 6 }] });
    q = rec();
    t.ok(q.need === 3 && q.name === 'A Souvenir From the Big One' && /Three souvenirs off any of the big ones/.test(q.data.note) && Object.keys(q.data.targets).length === 2,
      'an act-4-like squad: need 3, the runtime note (' + q.data.note + ')');
    fight({ errand: 'pri_q_blank', kind: 'elite', enemies: [{ id: 'test_brute', x: 6, y: 4 }, { id: 'test_minion', x: 7, y: 2 }] });
    el = P().eligibleFor(S(), Pr());
    t.ok(el.list.some(function (o) { return o.id === 'pri_q_souvenir' && o.w === 2; }), 'an elite fight: the Souvenir weighs 2 (the biggest elite)');
    // no repeat of last fight's errand with 2+ eligible
    const party = fight({ errand: 'pri_q_blank', enemies: MIX });
    let repeats = 0;
    for (let i = 0; i < 20; i++) {
      Pr().runHero.priReport = { quests: 1, stars: 0, last: 'pri_q_corpses' };
      S().rng.next();
      if (redraw(Pr()).kind === 'pri_q_corpses') repeats++;
    }
    t.eq(repeats, 0, 'priReport.last: never last fight\'s errand twice in a row');
    t.ok(!!party, 'party fight');
    // the blank note: nothing eligible → no state.rng draw, a pri_q_blank record
    fight({ errand: 'pri_q_blank', w: 3, h: 3, heroes: [{ x: 0, y: 1 }], enemies: [{ id: 'test_grunt', x: 2, y: 1 }] });
    u = Pr();
    q = null;
    const nb = rngDraws(S(), function () { q = redraw(u); });
    t.ok(q && q.kind === 'pri_q_blank' && q.need === 0 && nb === 0, 'a lone foe on a tiny map: the blank note, no state.rng draw (' + nb + ')');
    t.ok(q.stuck === true, 'the blank note is always stuck (never a star)');
    const row = Q().rows(S())[0];
    t.ok(row && row.text === 'No sidequest this fight' && row.progress === '—' && row.tone === 'grey', 'the tracker reads "No sidequest this fight · —"');
  });

  // ---- 3. drops ----------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: drops — a qualifying death drops one (anyone\'s kill), placement rules, falls lost, bosses and fleeing units drop nothing, goblin lunchboxes, Labelled foes, the object', function (t) {
    if (!ready(t)) return;
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 },
      { id: 'test_mortar', x: 6, y: 6 }, { id: 'test_grunt', x: 8, y: 8 }, { id: 'test_boss', x: 8, y: 0 }] });
    const u = Pr(), k = hero('test_knight'), f = foes(), q = rec();
    t.ok(q.kind === 'pri_q_corpses', 'Corpses of Enemies');
    A().kill(f[0], k);
    let o = objAt(6, 2);
    t.ok(o && o.id === 'pri_specimen' && o.data.q === q.uid && o.data.look === 'corpse' && /a corpse \(Test Mortar\)/.test(o.label), 'the knight\'s kill drops a corpse on its tile: ' + (o && o.label));
    t.eq(q.data.spots.length, 1, 'the record knows the spot');
    // the foe's own tile taken: the first solid floor in ring order
    A().placeObject(6, 4, 'crate', { blocksMove: false });
    A().kill(f[1], k);
    o = objAt(6, 3);
    t.ok(o && o.id === 'pri_specimen', 'its tile taken (a crate): the first neighbour in (y, x) order, (6, 3)');
    t.eq(JSON.stringify(P().spotFor(6, 4)), JSON.stringify({ x: 5, y: 4 }), 'spotFor walks the ring: up taken, so left');
    // falls are lost, even her own kill
    const lost0 = q.data.lost;
    A().kill(f[2], u, { cause: 'fall' });
    t.ok(q.data.lost === lost0 + 1 && !objAt(6, 6) && q.have === 0, 'a fall: lost (nothing drops, nothing bagged)');
    // the boss drops nothing; a fleeing unit drops nothing
    const n0 = specs().length;
    A().kill(f[4], k);
    t.eq(specs().length, n0, 'a boss-objective unit drops no corpse');
    // goblins leave a lunchbox
    const gl = logged(/never jars a goblin/, function () { A().kill(f[3], k); });
    o = objAt(8, 8);
    t.ok(o && o.data.look === 'lunchbox' && /a goblin lunchbox/.test(o.label) && !/corpse/.test(o.label), 'a goblin leaves its lunchbox, never a corpse');
    t.eq(gl.length, 1, 'the lunchbox line, once a fight');
    // her own kill bags on the spot (no object)
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    const n1 = specs().length;
    A().kill(foes()[0], Pr());
    t.ok(rec().have === 1 && specs().length === n1, 'her own kill: bagged on the spot, no object');
    // no solid floor within 2: lost
    fight({ errand: 'pri_q_corpses', w: 9, h: 9, heroes: [{ x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 2, y: 8 }, { id: 'test_mortar', x: 4, y: 8 }],
      terrain: function (tl) { if (Math.abs(tl.x - 6) + Math.abs(tl.y - 4) <= 2 && !(tl.x === 6 && tl.y === 4)) tl.t = 'pit'; } });
    A().placeObject(6, 4, 'crate', { blocksMove: false });
    A().kill(foes()[0], null);
    t.ok(rec().data.lost === 1 && rec().data.spots.length === 0, 'no solid floor within 2: lost');
    // Labelled foes count for the kind errands
    fight({ errand: 'pri_q_tails', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_web_spinner', x: 6, y: 2 }, { id: 'test_web_spinner', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    A().kill(foes()[2], null);
    t.eq(specs().length, 0, 'Tails: a kobold drops nothing');
    fight({ errand: 'pri_q_tails', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_web_spinner', x: 6, y: 2 }, { id: 'test_web_spinner', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    A().addStatus(foes()[2], 'pri_labelled', {}, Pr());
    A().kill(foes()[2], null);
    o = objAt(6, 6);
    t.ok(o && /a tail \(Labelled\)/.test(o.label) && rec().data.ps.indexOf('labelled') >= 0, 'a Labelled kobold drops "a tail (Labelled)" and the reply gets its P.S.');
    // the object never breaks, never a target
    t.eq(A().damageObject(null, 6, 6, 50), false, 'damage leaves a specimen alone (hp 0)');
    t.ok(objAt(6, 6) && !DD.Combat.smashable(objAt(6, 6)), 'never a 🔨 target');
    A().explode(null, 6, 6, { r: 1, dmg: 10 });
    t.ok(!!objAt(6, 6) && objAt(6, 6).id === 'pri_specimen', 'a blast leaves it on the board');
  });

  // ---- 4. bagging --------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: bagging — on or next to her on every tile she enters, at her turn start, the moment one lands next to her; never by another unit; downed bags nothing; stunned still bags; Mage Hand fetches; completion clears the rest', function (t) {
    if (!ready(t)) return;
    const cfg = { errand: 'pri_q_corpses', heroes: [{ x: 1, y: 4 }, { id: 'test_knight', x: 0, y: 0 }],
      enemies: [{ id: 'test_mortar', x: 4, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 8, y: 8 }, { id: 'test_mortar', x: 8, y: 0 }] };
    fight(cfg);
    let u = Pr(), q = rec();
    q.need = 4;   // room to bag several
    A().kill(foes()[0], null);
    A().kill(foes()[1], null);
    t.eq(specs().length, 2, 'two specimens on the board');
    // a walk along y = 3 bags the one at (4, 2) on the way past, and the one at (6, 4) at the end next to it
    const path = [{ x: 2, y: 4 }, { x: 3, y: 4 }, { x: 3, y: 3 }, { x: 4, y: 3 }, { x: 5, y: 3 }, { x: 6, y: 3 }];
    A().moveAlong(u, path, {});
    t.ok(q.have === 2 && specs().length === 0, 'a walk past both bags both (' + q.have + ')');
    // another unit never bags
    fight(cfg);
    u = Pr(); q = rec(); q.need = 4;
    const k = hero('test_knight');
    A().kill(foes()[0], null);
    A().teleport(k, 4, 3);
    t.ok(q.have === 0 && specs().length === 1, 'the knight next to it bags nothing');
    // teleport (Misty Step's path) and a landing next to her
    A().teleport(u, 5, 2);
    t.eq(q.have, 1, 'a teleport landing next to it bags it');
    A().teleport(u, 6, 3);
    A().kill(foes()[1], null);
    t.ok(q.have === 2 || q.status === 'done', 'a specimen that lands next to her is bagged at once');
    // downed: nothing; revived: bags at the next turn start
    fight(cfg);
    u = Pr(); q = rec(); q.need = 4;
    A().damage(foes()[3], u, 200, { cause: 'other' });
    t.ok(u.downed, 'downed');
    A().kill(foes()[0], null);
    A().teleport(foes()[1], 1, 5);
    A().kill(foes()[1], null);
    t.ok(q.have === 0 && q.status === 'open', 'downed: nothing bagged, the errand stays open');
    A().revive(u, 0.5);
    toHerTurn(u);
    t.ok(q.have >= 1, 'revived: her turn start bags what lies next to her (' + q.have + ')');
    // stunned / asleep / a sheep at her turn start still bags
    ['stun', 'sleep', 'sheep'].forEach(function (st) {
      fight(cfg);
      const v = Pr(), r = rec();
      r.need = 4;
      A().teleport(foes()[1], 2, 4);
      A().kill(foes()[1], null);
      A().removeObject(2, 4);
      r.data.spots = [];
      A().placeObject(2, 3, 'pri_specimen', { data: { q: r.uid, idx: 99, look: 'corpse', label: 'a test corpse' } });
      r.data.spots.push({ x: 2, y: 3, idx: 99, label: 'a test corpse', look: 'corpse' });
      A().addStatus(v, st, { turns: 2 }, foes()[0]);
      toHerTurn(v);
      t.ok(r.have >= 1, st + ' at her turn start: still bags (' + r.have + ')');
    });
    // Mage Hand-Me-Down fetches on or next to a tile within 5 / 5 / 6 (h21:balance it2: I 4 -> 5), without sight
    [[1, 5], [2, 5], [3, 6]].forEach(function (c) {
      fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: c[1] + 1, y: 4 }, { id: 'test_mortar', x: 8, y: 8 }, { id: 'test_mortar', x: 8, y: 0 }],
        terrain: function (tl) { if (tl.x === 2 && tl.y === 4) tl.t = 'wall'; } });
      const v = Pr(), r = rec();
      r.need = 3;
      A().kill(foes()[0], null);
      v.ap = 3;
      use(t, v, give(v, 'pri_hand', c[0]), c[1], 4, 'Mage Hand L' + c[0] + ' at ' + c[1] + ' (behind a wall)');
      t.eq(r.have, 1, 'L' + c[0] + ': fetched from ' + c[1] + ' away, no sight needed');
    });
    // completion clears the rest; undo refused after a bag
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 3, y: 2 }, { id: 'test_mortar', x: 3, y: 6 }, { id: 'test_mortar', x: 1, y: 4 }, { id: 'test_mortar', x: 8, y: 8 }] });
    u = Pr(); q = rec();
    A().kill(foes()[0], null);
    A().kill(foes()[1], null);
    t.eq(specs().length, 2, 'two on the board, need 2');
    A().kill(foes()[2], u);
    t.ok(q.have === 1 && q.status === 'open', 'her kill: 1/2');
    u.ap = 3;
    use(t, u, give(u, 'pri_hand', 1), 3, 3, 'Mage Hand at (3, 3)');
    t.ok(q.status === 'done' && specs().length === 0, 'done: the rest puff (no specimen left on the board)');
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 3, y: 3 }, { id: 'test_mortar', x: 7, y: 7 }, { id: 'test_mortar', x: 8, y: 8 }] });
    u = Pr();
    A().kill(foes()[0], null);
    t.ok(DD.Combat.move(u, 2, 3) && rec().have === 1, 'a move that bags');
    t.ok(!DD.Combat.canUndo(), 'and it can\'t be undone (like a gold pile)');
  });

  // ---- 5. each kind's condition ---------------------------------------------------------------------------------------
  T.suite('hero_priscilla: each errand\'s condition (kinds by tag and Label, Flash-Frozen, Splinters, Floor Samples\' Xs, Souvenir chunks, the Acorn)', function (t) {
    if (!ready(t)) return;
    const TAGS = { pri_q_tails: 'beast', pri_q_femurs: 'undead', pri_q_ooze: 'slime', pri_q_leafy: 'fungus', pri_q_eyeball: 'aberration', pri_q_brimstone: 'demon',
      pri_q_parts: 'construct', pri_q_lunchbox: 'goblinoid' };
    Object.keys(TAGS).forEach(function (id) {
      fight({ errand: id, heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
      foes()[0].tags = [TAGS[id]];
      A().kill(foes()[1], null);
      t.eq(specs().length, 0, id + ': a kobold drops nothing');
      A().kill(foes()[0], null);
      t.eq(specs().length, 1, id + ': a ' + TAGS[id] + ' drops one (' + (specs()[0] && specs()[0].obj.label) + ')');
      t.ok(P().noteFor(id, rec().need, []).length > 10, id + ': its note');
    });
    // Flash-Frozen: frost damage, or Frozen when it dies
    fight({ errand: 'pri_q_frozen', heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    let f = foes();
    A().kill(f[0], hero('test_knight'));
    t.eq(specs().length, 0, 'a plain kill: nothing');
    A().damage(hero('test_knight'), f[1], 200, { element: 'frost' });
    t.ok(specs().length === 1 && /a frozen specimen/.test(specs()[0].obj.label), 'a frost kill drops a frozen specimen');
    A().addStatus(f[2], 'frozen', { turns: 1 }, null);
    A().kill(f[2], null);
    t.eq(specs().length, 2, 'Frozen when it dies: counts');
    // Splinters: a hero's skill, a blast, fire; the protect object never; later breakables stamped
    fight({ errand: 'pri_q_splinters', heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 0 }],
      objects: [{ x: 4, y: 1, id: 'crate' }, { x: 4, y: 7, id: 'crate' }, { x: 7, y: 7, id: 'crate' }], enemies: [{ id: 'test_mortar', x: 8, y: 4 }] });
    let q = rec();
    t.ok(q.kind === 'pri_q_splinters' && q.data.snap.length === 3, 'three breakables stamped');
    A().destroyObject(4, 1, hero('test_knight'));
    P().scanBreakables(q, S());
    t.ok(specs().length === 1 && objAt(4, 1) && /a splinter/.test(objAt(4, 1).label), 'a broken crate: a splinter on its tile');
    A().placeObject(1, 1, 'crate');
    P().scanBreakables(q, S());
    t.eq(q.data.snap.length, 3, 'a crate placed later is stamped too');
    A().damageObject(null, 4, 7, 100, { cause: 'explosion' });
    DD.Combat.endTurn();
    t.ok(q.status === 'done' || specs().length >= 1, 'a blast\'s break is found at the next turn end');
    // Floor Samples: three Xs 4-8 from the deploy zone, ≥ 3 apart; widening; ineligible
    for (let i = 0; i < 6; i++) {
      fight({ errand: 'pri_q_floor', seed: 50 + i, heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 5 }], enemies: [{ id: 'test_mortar', x: 8, y: 4 }] });
      q = rec();
      const xs = q.data.xs, hs = [Pr(), hero('test_knight')];
      t.ok(xs.length === 3 && xs.every(function (x) { const d = Math.min.apply(null, hs.map(function (h) { return Math.abs(h.x - x.x) + Math.abs(h.y - x.y); })); return d >= 4 && d <= 8; }) &&
        Math.abs(xs[0].x - xs[1].x) + Math.abs(xs[0].y - xs[1].y) >= 3 && Math.abs(xs[2].x - xs[1].x) + Math.abs(xs[2].y - xs[1].y) >= 3 && Math.abs(xs[2].x - xs[0].x) + Math.abs(xs[2].y - xs[0].y) >= 3,
        'seed ' + (50 + i) + ': three Xs 4-8 from the heroes, 3+ apart ' + JSON.stringify(xs));
    }
    fight({ errand: 'pri_q_blank', w: 3, h: 3, heroes: [{ x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 2, y: 2 }] });
    t.ok(!P().xFeasible(S()), 'a 3×3 room: no room for three Xs (ineligible)');
    fight({ errand: 'pri_q_blank', w: 7, h: 7, heroes: [{ x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 6, y: 6 }] });
    t.ok(!!P().xFeasible(S()), 'a 7×7 room: three Xs fit (widening to 3-10 when needed)');
    // Souvenir: a chunk at each quarter of the starting max HP, cumulative, ≤ 3, beside the target toward her
    fight({ errand: 'pri_q_souvenir', kind: 'boss', objective: { type: 'boss' }, heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 0, y: 0 }],
      enemies: [{ id: 'test_boss', x: 6, y: 4 }] });
    q = rec();
    const b = foes()[0], step = Math.ceil(b.maxHp / 4);
    t.eq(q.data.targets[b.id].step, step, 'step = a quarter of the starting max HP (' + step + ')');
    A().damage(hero('test_knight'), b, step - 1, { cause: 'other', ignoreArmor: true });
    t.eq(specs().length, 0, 'not yet a quarter: nothing');
    A().damage(hero('test_knight'), b, 2, { cause: 'other', ignoreArmor: true });
    t.ok(specs().length === 1 && specs()[0].x === 5 && specs()[0].y === 4, 'a quarter lost: a chunk beside it, toward her (5, 4)');
    A().heal(b, b, 50);
    A().damage(hero('test_knight'), b, step, { cause: 'other', ignoreArmor: true });
    t.ok(q.have + specs().length >= 2, 'heals never undo it: the second quarter drops another');
    A().damage(hero('test_knight'), b, step * 3, { cause: 'other', ignoreArmor: true });
    t.ok(q.data.targets[b.id].chunks <= 3, 'at most 3 chunks a target (' + q.data.targets[b.id].chunks + ')');
    // the Acorn: only from Phat Gus's Haste
    if (DD.getHero('gus')) {
      fight({ errand: 'pri_q_acorn', heroes: [{ x: 2, y: 4 }, { id: 'gus', x: 3, y: 4, skills: ['gus_have_one'] }], enemies: [{ id: 'test_mortar', x: 8, y: 4 }] });
      q = rec();
      A().addStatus(Pr(), 'haste', { turns: 1 }, foes()[0]);
      t.eq(q.have, 0, 'Haste from anyone else: nothing');
      const g = hero('gus');
      A().addStatus(Pr(), 'haste', { turns: 1 }, g);
      t.eq(q.status, 'done', 'Fine, Have One\'s Haste with Phat Gus as the source: the acorn is in the jar');
    } else t.log('gus.js not loaded: the Acorn errand is checked in the interplay suite only');
  });

  // ---- 6. re-placement and stuck ------------------------------------------------------------------------------------
  T.suite('hero_priscilla: re-placement and stuck — an overwritten specimen bounces at the next turn start, a moved one is found, every can\'t-be-finished case, and it clears', function (t) {
    if (!ready(t)) return;
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    const q = rec();
    A().kill(foes()[0], null);
    A().placeObject(6, 2, 'crate');
    const lines = logged(/A specimen bounced/, function () { DD.Combat.endTurn(); });
    t.ok(lines.length === 1 && q.data.spots.length === 1 && q.data.replaced === 1 && objAt(q.data.spots[0].x, q.data.spots[0].y).id === 'pri_specimen', 'overwritten: re-placed at the next turn start (logged)');
    const sp = q.data.spots[0], o = A().removeObject(sp.x, sp.y);
    DD.Grid.tile(1, 1).obj = o;
    DD.Combat.endTurn();
    t.ok(q.data.spots[0].x === 1 && q.data.spots[0].y === 1 && q.data.replaced === 1, 'moved by someone else: found where it went');
    // stuck: the qualifying foes gone (death errands)
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    let r = rec();
    A().kill(foes()[0], null, { cause: 'fall' });
    A().kill(foes()[1], null, { cause: 'fall' });
    DD.Combat.endTurn();
    t.ok(r.stuck && Q().rows(S())[0].progress === '✗ can\'t finish', 'two lost down a pit, one left, need 2: stuck (✗ can\'t finish)');
    // it clears with a wave
    fight({ errand: 'pri_q_tails', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_web_spinner', x: 6, y: 2 }, { id: 'test_web_spinner', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    r = rec();
    r.need = 2;
    A().kill(foes()[0], null, { cause: 'fall' });
    DD.Combat.endTurn();
    t.ok(r.stuck, 'Tails: one beast left, need 2: stuck');
    A().addStatus(foes()[2], 'pri_labelled', {}, Pr());
    DD.Combat.endTurn();
    t.ok(!r.stuck, 'a Label clears it (the kobold counts now)');
    // Floor: Xs gone
    fight({ errand: 'pri_q_floor', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 8, y: 4 }] });
    r = rec();
    r.data.spots.slice(0, 2).forEach(function (p) { A().removeObject(p.x, p.y); });
    r.data.spots = r.data.spots.slice(2);
    DD.Combat.endTurn();
    t.ok(r.stuck, 'Floor: one X left, need 2: stuck');
    t.ok(P().stuck({ kind: 'pri_q_blank', status: 'open', data: {} }, S()), 'the blank note: always stuck');
  });

  // ---- 7. the Gold Star -----------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: the Gold Star — +1 AP now on her live turn, banked off her turn, +1 AP at each later turn start (4; Slowed 3), none while stunned, one a fight, dispelled by a cleanse, wiped by a down', function (t) {
    if (!ready(t)) return;
    const cfg = { errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }, { id: 'test_mortar', x: 8, y: 8 }] };
    fight(cfg);
    let u = Pr();
    t.ok(DD.Combat.current() === u && u.ap === 3, 'her turn: 3 AP');
    A().kill(foes()[0], u);
    A().kill(foes()[1], u);
    t.ok(rec().status === 'done' && has(u, 'pri_gold_star'), 'done on her live turn: ⭐');
    t.eq(u.ap, 4, '+1 AP now (4)');
    toHerTurn(u);
    t.eq(u.ap, 4, 'her next turn: 3 + 1 = 4');
    A().addStatus(u, 'slow', { turns: 2 }, foes()[2]);
    toHerTurn(u);
    t.eq(u.ap, 3, 'Slowed: 2 + 1 = 3');
    A().removeStatus(u, 'slow');
    A().addStatus(u, 'stun', { turns: 1 }, foes()[2]);
    // a stunned hero's turn is skipped at once: read her AP inside her turn start, after the star's hook (rules fire last)
    const seen = [];
    A().addRule({ id: 'pri_ap_probe', name: 'AP probe', silent: true, hooks: { onTurnStart: function (x) { if (x === u) seen.push(x.ap); } } });
    try { toHerTurn(u); } finally { A().removeRule('pri_ap_probe'); }
    t.eq(seen[0], 0, 'stunned: 0 (the star adds nothing)');
    // off her turn: banked
    fight(cfg);
    u = Pr();
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === hero('test_knight'), 'the knight\'s turn');
    A().kill(foes()[0], u);
    A().kill(foes()[1], u);
    t.ok(rec().status === 'done' && u.apBank === 1, 'done off her turn: +1 AP banked');
    toHerTurn(u);
    t.eq(u.ap, 5, 'her next turn: 3 + 1 banked + 1 star = 5');
    // one star a fight; a buff cleanse confiscates it (bark), the errand stays done
    const before = A().getStatus(u, 'pri_gold_star');
    t.ok(!!before, 'starred');
    const keys = [], b = A().bark;
    A().bark = function (who, key) { if (who === u) keys.push(String(key)); return b.apply(this, arguments); };
    try { A().cleanse(u, 'buff', 9); } finally { A().bark = b; }
    t.ok(!has(u, 'pri_gold_star') && keys.indexOf('confiscated') >= 0 && rec().status === 'done', 'a buff cleanse: confiscated (bark), the errand stays done');
    toHerTurn(u);
    t.eq(u.ap, 3, 'no star: 3 AP again (no second star)');
    // wiped by a down
    fight(cfg);
    u = Pr();
    A().kill(foes()[0], u);
    A().kill(foes()[1], u);
    A().damage(foes()[2], u, 300, { cause: 'other' });
    t.ok(u.downed && !has(u, 'pri_gold_star') && rec().status === 'done', 'a down wipes the star; the errand stays done');
    // done at her turn start's sweep: +1 now, the star not twice
    fight(cfg);
    u = Pr();
    const q = rec();
    A().kill(foes()[0], u);
    A().teleport(foes()[1], 0, 5);
    DD.Combat.endTurn();
    A().kill(foes()[1], null);
    t.ok(q.have === 2 || q.status === 'done', 'next to her: bagged at once');
    fight(cfg);
    u = Pr();
    const q2 = rec();
    A().kill(foes()[0], u);
    DD.Combat.endTurn();
    A().placeObject(1, 4, 'pri_specimen', { data: { q: q2.uid, idx: 50, look: 'corpse', label: 'a test corpse' } });
    q2.data.spots.push({ x: 1, y: 4, idx: 50, label: 'a test corpse', look: 'corpse' });
    toHerTurn(u);
    t.ok(q2.status === 'done' && u.ap === 4, 'done by her turn start\'s sweep: 3 + 1 now = 4 (the star does not add a second)');
  });

  // ---- 8. the biscuit ---------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: the biscuit, her one conditional heal (D9) — 6 + level (v3.7 lift) (+3 Robe) via lift:priscilla, exactly once, only on completion, only while active; never a button, a threshold, a revive or combat start', function (t) {
    if (!ready(t)) return;
    [[1, [], 7], [3, [], 9], [6, [], 12], [1, ['pri_biscuit_robe'], 10]].forEach(function (c) {
      fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, level: c[0], items: c[1] }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
      const u = Pr();
      t.eq(P().healOf(u), c[2], 'L' + c[0] + (c[1].length ? ' + Robe' : '') + ': the biscuit heals ' + c[2]);
      u.hp = 1;
      const calls = healCalls(function () { A().kill(foes()[0], u); A().kill(foes()[1], u); });
      const l = lifts(calls);
      t.ok(l.length === 1 && l[0].src === u && l[0].target === u && l[0].n === c[2] && l[0].healed === c[2] && u.hp === 1 + c[2], 'exactly one heal of ' + c[2] + ', on herself, via lift:priscilla');
      t.eq(calls.filter(function (x) { return !x.sim; }).length, 1, 'no other heal call');
    });
    // the same at full HP (no threshold) and never another unit
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    let u = Pr();
    hero('test_knight').hp = 1;
    let calls = healCalls(function () { A().kill(foes()[0], u); A().kill(foes()[1], u); });
    t.ok(lifts(calls).length === 1 && lifts(calls)[0].n === 7 && lifts(calls)[0].healed === 0 && hero('test_knight').hp === 1, 'at full HP the call is made (0 healed); the hurt knight gets nothing');
    // every use that leaves the errand open leaves her HP unchanged; combat start HP- and Block-neutral
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, hp: 10 }], enemies: [{ id: 'test_mortar', x: 3, y: 4, hpMult: 9 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    u = Pr();
    t.ok(u.hp === 10 && u.block === 0, 'combat start: HP and Block unchanged');
    const hp0 = u.hp;
    calls = healCalls(function () {
      POOL.concat(['pri_missile']).forEach(function (id) {
        const sl = give(u, id, 1);
        u.ap = 5;
        const tg = DD.Targeting.validTargets(u, sl)[0];
        if (tg && DD.Combat.canUse(u, sl) === true) DD.Combat.useSkill(u, sl, tg.x, tg.y);
        sl.cd = 0;
      });
    });
    t.ok(lifts(calls).length === 0 && u.hp <= hp0, 'every skill with the errand open: no heal');
    // downed: no heal when the errand completes (e.g. an ally's kill next to nobody)
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    u = Pr();
    const q = rec();
    A().damage(foes()[2], u, 300, { cause: 'other' });
    calls = healCalls(function () { Q().complete(q, u.id, 'test'); });
    t.ok(u.downed && lifts(calls).length === 0 && !calls.some(function (x) { return x.target === u && !x.sim; }), 'downed: never a revive, never a heal');
  });

  // ---- 9. the last kill and the fight end -------------------------------------------------------------------------------
  T.suite('hero_priscilla: the last kill and the fight end — her final kill completes; the victory lap within 2, nearest first; "See me."; a defeat says nothing; the report card on her RunHero survives a save / load; grades', function (t) {
    if (!ready(t)) return;
    const base = { errand: 'pri_q_corpses', objective: { type: 'killAll' }, encounter: null, heroes: [{ x: 0, y: 4 }, { id: 'test_knight', x: 0, y: 0 }],
      enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] };
    fight(base);
    let u = Pr(), q = rec();
    A().kill(foes()[0], u);
    A().kill(foes()[1], null);
    A().kill(foes()[2], u);
    t.ok(S().result === 'victory' && q.status === 'done', 'her own final kill completes it');
    // the lap: within 2 of her
    fight(base);
    u = Pr(); q = rec();
    A().teleport(foes()[0], 2, 4);
    A().kill(foes()[0], null);
    A().teleport(foes()[1], 0, 6);
    A().kill(foes()[1], null);
    const calls = healCalls(function () { A().kill(foes()[2], hero('test_knight')); });
    t.ok(S().result === 'victory' && q.status === 'done' && q.how === 'lap' && lifts(calls).length === 1, 'the victory lap bags both (within 2) and completes: the biscuit carries out of the fight');
    t.eq(Q().report(S()).records[0].extra.lap, 1, 'report: a lap completion');
    // "See me." otherwise
    fight(base);
    u = Pr(); q = rec();
    const red = logged(/red ink/, function () { A().kill(foes()[0], null); A().kill(foes()[1], null); A().kill(foes()[2], null); });
    t.ok(q.status === 'failed' && red.length === 1 && Q().rows(S())[0].progress === 'See me.' && Q().rows(S())[0].tone === 'bad', 'still short after the lap: failed, "See me." in red ink, the row kept');
    // not when downed
    fight(base);
    u = Pr(); q = rec();
    A().teleport(foes()[0], 1, 4);
    A().damage(foes()[2], u, 300, { cause: 'other' });
    A().kill(foes()[0], null);
    A().kill(foes()[1], null);
    A().kill(foes()[2], null);
    t.ok(q.status === 'failed', 'downed at the end: no lap');
    // a defeat: nothing
    fight({ errand: 'pri_q_corpses', objective: { type: 'killAll' }, encounter: null, heroes: [{ x: 0, y: 4 }], enemies: base.enemies });
    q = rec();
    const quiet = logged(/red ink|Report card/, function () { A().kill(Pr(), null); });
    t.ok(S().result === 'defeat' && q.status === 'over' && quiet.length === 0, 'a defeat: closed "over", no note');
    // the report card: real runs only (never a sandbox), survives a save / load
    fight(Object.assign({}, base, { run: { gold: 0, consumables: [], maxConsumables: 3 } }));
    A().kill(foes()[0], Pr()); A().kill(foes()[1], Pr()); A().kill(foes()[2], null);
    t.ok(!Pr().runHero.priReport, 'a sandbox fight writes no report card');
    t.eq(P().grade(9, 10), 'A+', 'grade A+');
    t.eq(P().grade(3, 4), 'A', 'grade A');
    t.eq(P().grade(3, 5), 'B', 'grade B');
    t.eq(P().grade(1, 2), 'C', 'grade C');
    t.eq(P().grade(1, 4), 'See me', 'grade See me');
    if (DD.Run && typeof DD.Run.newRun === 'function' && DD.getEncounter('test_a1_normal')) {
      const savedUi = DD.Run.useUi, savedMeta = DD.util.deepClone(DD.Meta.data);
      DD.Run.useUi = false;
      try {
        DD.Run.newRun([HERO, 'test_knight', 'test_cleric', 'test_mage'], 'normal', 'pri-card-run');
        t.ok(!!DD.Run.startCombat('test_a1_normal', 'normal'), 'a real fight of a run');
        const s = S();
        const pu = s.units.filter(function (x) { return x.defId === HERO; })[0];
        const pq = rec(pu);
        t.ok(!!pq, 'her errand: ' + (pq && pq.kind));
        if (pq && pq.need > 0) { Q().progress(pq, pq.need, 'test', pu.id); }
        DD.Act.endCombat('victory');
        if (DD.FX && DD.FX.flush) DD.FX.flush();
        const rep = pu.runHero.priReport;
        t.ok(!!rep && rep.quests === (pq.need > 0 ? 1 : 0) && rep.last === (pq.need > 0 ? pq.kind : undefined) || (!rep && pq.kind === 'pri_q_blank'), 'the report card: ' + JSON.stringify(rep));
        if (DD.Run.inCombat()) DD.Run.finishCombat('victory', s);
        t.ok(DD.Run.save(), 'saved');
        DD.Run.state = null;
        t.ok(DD.Run.load(), 'loaded');
        const back = DD.Run.state.party.filter(function (h) { return h.id === HERO; })[0];
        t.eq(JSON.stringify(back && back.priReport), JSON.stringify(rep), 'the report card survives a save / load');
        t.ok(/Report card: /.test(P().liveDesc(back)) || !rep, 'the passive tooltip carries it: ' + P().liveDesc(back));
      } finally {
        DD.Run.useUi = savedUi;
        DD.Run.state = null;
        DD.Storage.remove(DD.Run.SAVE_KEY);
        DD.Meta.data = savedMeta;
      }
    } else t.log('no DD.Run or fixture encounter: the run round trip is not checked');
  });

  // ---- 10-18. the skills at every level ---------------------------------------------------------------------------------
  T.suite('hero_priscilla: Magic Missile (Singular) 5, crates and barrels; Mage Hand-Me-Down (refusal, flick 3 / 4 / 4 (h21:balance it2), fetch then flick, a flick kill bags, cd 0)', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }], objects: [{ x: 2, y: 7, id: 'crate' }] });
    let u = Pr();
    const f = foes()[0];
    use(t, u, u.basic, 5, 4, 'Magic Missile');
    t.eq(f.hp, 14 - 5, '5 damage');
    const crate = objAt(2, 7), hp0 = crate.hp;
    use(t, u, u.basic, 2, 7, 'Magic Missile at a crate');
    t.eq((objAt(2, 7) ? objAt(2, 7).hp : 0), Math.max(0, hp0 - 5), 'a crate takes 5 (D1)');
    // Mage Hand: refusal; flick
    [[1, 3], [2, 4], [3, 4]].forEach(function (c) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 5, y: 4, hpMult: 3 }] });
      u = Pr();
      const sl = give(u, 'pri_hand', c[0]);
      t.ok(DD.Combat.canUse(u, sl) === true, 'L' + c[0] + ' usable');
      t.eq(DD.Targeting.validTargets(u, sl).filter(function (p) { return p.x === 2 && p.y === 1; }).length, 0, 'an empty tile is not a target');
      use(t, u, sl, 5, 4, 'flick L' + c[0]);
      t.eq(foes()[0].maxHp - foes()[0].hp, c[1], 'flick for ' + c[1]);
      t.eq(sl.cd, 0, 'cd 0');
      u.ap = 3;
      t.ok(use(t, u, sl, 5, 4, 'twice a turn'), 'twice a turn');
    });
    // fetch first, then the flick; a flick that kills is her kill (bags on the spot)
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 4, y: 3 }, { id: 'test_mortar', x: 4, y: 4, hpMult: 0.2 }, { id: 'test_mortar', x: 8, y: 8 }] });
    u = Pr();
    const q = rec();
    A().kill(foes()[0], null);
    use(t, u, give(u, 'pri_hand', 1), 4, 4, 'Mage Hand on the foe beside the specimen');
    t.ok(q.status === 'done', 'fetched (1) then the flick kills (her kill, 2): done');
    const refuse = DD.Targeting.validTargets(u, give(u, 'pri_hand', 1));
    t.ok(Array.isArray(refuse), 'targets listed after completion');
  });

  T.suite('hero_priscilla: Ray of Frost (Mild Chill) 7 / 9 / 10, Slowed 1 / 1 / 2 for exactly the foe\'s turns, a Wet foe freezes; Snowball Swarm 4 / 5 / 6 frost on or next to a tile; Magic Missile (Plural) targets', function (t) {
    if (!ready(t)) return;
    [[1, 7, 1], [2, 9, 1], [3, 10, 2]].forEach(function (c) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 4, hpMult: 3 }] });
      const u = Pr(), f = foes()[0];
      use(t, u, give(u, 'pri_frost', c[0]), 6, 4, 'Ray L' + c[0]);
      t.ok(f.maxHp - f.hp === c[1] && has(f, 'slow') && A().getStatus(f, 'slow').turns === c[2], 'L' + c[0] + ': ' + c[1] + ' frost, Slowed ' + c[2]);
    });
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 4, hpMult: 3 }] });
    let u = Pr(), f = foes()[0];
    A().addStatus(f, 'wet', { turns: 2 }, u);
    use(t, u, give(u, 'pri_frost', 1), 6, 4, 'Ray on a Wet foe');
    t.ok(has(f, 'frozen'), 'a Wet foe freezes solid');
    [[1, 4], [2, 5], [3, 6]].forEach(function (c) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 4, hpMult: 3 }, { id: 'test_mortar', x: 6, y: 5, hpMult: 3 }, { id: 'test_mortar', x: 8, y: 8, hpMult: 3 }] });
      u = Pr();
      use(t, u, give(u, 'pri_snowball', c[0]), 6, 4, 'Snowball L' + c[0]);
      const fs = foes();
      t.ok(fs[0].maxHp - fs[0].hp === c[1] && fs[1].maxHp - fs[1].hp === c[1] && fs[2].hp === fs[2].maxHp, 'L' + c[0] + ': ' + c[1] + ' to each foe on or next to the tile, nobody else');
    });
    // Magic Missile (Plural): nearest awake within 5 without sight, ties by HP + Block then position, spares go round, sleepers skipped
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 4, y: 4, hpMult: 3 }, { id: 'test_mortar', x: 2, y: 6, hpMult: 2 }, { id: 'test_mortar', x: 6, y: 4, hpMult: 3 }, { id: 'test_mortar', x: 2, y: 1, hpMult: 3 }],
      terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'wall'; } });
    u = Pr();
    const fs = foes();
    A().addStatus(fs[3], 'sleep', { turns: 2 }, u);
    const tg = P().missileTargets(u, 5).map(function (x) { return x.id; });
    t.eq(JSON.stringify(tg), JSON.stringify([fs[1].id, fs[0].id, fs[2].id]), 'nearest first, the lower HP on a tie, the sleeper skipped, no sight needed');
    const hp = fs.map(function (x) { return x.hp; });
    const hy = S().hype;
    use(t, u, give(u, 'pri_missiles', 3), u.x, u.y, 'Missiles III');
    t.ok(hp[1] - fs[1].hp === 8 && hp[0] - fs[0].hp === 4 && hp[2] - fs[2].hp === 4 && fs[3].hp === hp[3], 'III: four missiles of 4: the nearest twice (spares go round), the sleeper untouched');
    t.ok(S().hype > hy, 'Hype on 2+ foes');
    fight({ heroes: [{ x: 0, y: 0 }], enemies: [{ id: 'test_mortar', x: 8, y: 8 }] });
    t.eq(DD.Combat.canUse(Pr(), give(Pr(), 'pri_missiles', 1)), 'No awake foe within 5.', 'refused with nobody near');
  });

  T.suite('hero_priscilla: Polymorph (Newt-ish), Grease (Kitchen Grade), Misty Step (Damp), Show and Tell, Label Maker at every level', function (t) {
    if (!ready(t)) return;
    // Polymorph
    [[1, 4, 3], [2, 5, 3], [3, 5, 2]].forEach(function (c) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 2 + c[1], y: 4 }, { id: 'test_boss', x: 8, y: 8 }] });
      const u = Pr(), sl = give(u, 'pri_polymorph', c[0]);
      use(t, u, sl, 2 + c[1], 4, 'Polymorph L' + c[0] + ' at ' + c[1]);
      t.ok(has(foes()[0], 'sheep') && A().getStatus(foes()[0], 'sheep').turns === 1 && sl.cd === c[2], 'L' + c[0] + ': a Sheep for its next turn, cd ' + c[2]);
      const boss = foes()[1];
      const ctx = DD.Targeting.buildCtx(u, sl, boss);
      t.eq(DD.getSkill('pri_polymorph').target.canTarget(ctx), 'Too big to polymorph. She checked.', 'a boss: refused');
    });
    // Grease
    [[1, 1], [3, 2]].forEach(function (c) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 5, y: 4 }, { id: 'test_mortar', x: 5, y: 5 }] });
      const u = Pr();
      use(t, u, give(u, 'pri_grease', c[0]), 5, 4, 'Grease L' + c[0]);
      const tl = DD.Grid.tile(5, 4);
      t.ok(tl.surface && tl.surface.id === 'oil' && tl.surface.turns === 5 && DD.Grid.tile(4, 4).surface && DD.Grid.tile(5, 5).surface, 'L' + c[0] + ': an Oil Slick for 5 turns on the tile and its neighbours');
      t.ok(foes().every(function (f) { return A().getStatus(f, 'slow') && A().getStatus(f, 'slow').turns === c[1]; }), 'foes in it Slowed ' + c[1]);
    });
    // Misty Step
    [[1, 3, false], [2, 4, false], [3, 4, true]].forEach(function (c) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 2, y: 5 }, { id: 'test_mortar', x: 8, y: 8 }], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'wall'; } });
      const u = Pr();
      use(t, u, give(u, 'pri_misty', c[0]), 2 + c[1], 4, 'Misty Step L' + c[0] + ' through a wall');
      t.ok(u.x === 2 + c[1] && DD.Grid.tile(2, 4).surface && DD.Grid.tile(2, 4).surface.id === 'water', 'L' + c[0] + ': teleported ' + c[1] + ', a Puddle where she stood');
      t.eq(has(foes()[0], 'wet'), c[2], 'L' + c[0] + ': ' + (c[2] ? 'III wets the foe next to her old tile' : 'no Wet on the foe'));
    });
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 8, y: 8 }] });
    A().addStatus(Pr(), 'root', { turns: 1 }, foes()[0]);
    t.eq(DD.Combat.canUse(Pr(), give(Pr(), 'pri_misty', 1)), 'Rooted. Even the mist won\'t take you.', 'Rooted: refused');
    // Show and Tell
    [[1, 5, 2], [2, 6, 3], [3, 8, 3]].forEach(function (c) {
      fight({ errand: 'pri_q_corpses', heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 5, y: 4, hpMult: 4 }, { id: 'test_mortar', x: 7, y: 1 }, { id: 'test_mortar', x: 7, y: 7 }, { id: 'test_mortar', x: 8, y: 4 }] });
      const u = Pr();
      rec().need = 3;
      A().kill(foes()[1], u);
      t.eq(desc('pri_show_tell', c[0], u), 'Show a foe within 4 your specimen jar: ' + c[1] + ' psychic damage, +' + c[2] + ' for each specimen you bagged this fight. (now: ' + (c[1] + c[2]) + ')', 'L' + c[0] + ': the live desc');
      const f = foes()[0], hp0 = f.hp;
      use(t, u, give(u, 'pri_show_tell', c[0]), 5, 4, 'Show and Tell L' + c[0]);
      t.eq(hp0 - f.hp, c[1] + c[2], 'L' + c[0] + ': ' + c[1] + ' + ' + c[2] + ' × 1 jar');
    });
    // Label Maker
    [[1, 1, 2], [2, 2, 2], [3, 2, 1]].forEach(function (c) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 5, y: 4 }] });
      const u = Pr(), sl = give(u, 'pri_label', c[0]);
      use(t, u, sl, 5, 4, 'Label L' + c[0]);
      const f = foes()[0];
      t.ok(A().getStatus(f, 'vulnerable').turns === c[1] && has(f, 'pri_labelled') && sl.cd === c[2], 'L' + c[0] + ': Vulnerable ' + c[1] + ', Labelled, cd ' + c[2]);
    });
  });

  // ---- 19. signature ----------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: Into the Jar! — any tile within 5 without sight, 15 on or next to it, then non-boss foes at 10 or less jarred (her kills, bagged on the spot); goblins sent home; bosses never; 100 Hype; Silence doesn\'t stop it', function (t) {
    if (!ready(t)) return;
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 1, y: 4 }], enemies: [{ id: 'test_mortar', x: 5, y: 4, hpMult: 2 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 1.5 }, { id: 'test_mortar', x: 6, y: 4, hpMult: 3 },
      { id: 'test_boss', x: 5, y: 3 }, { id: 'test_mortar', x: 8, y: 8 }], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'wall'; } });
    const u = Pr(), f = foes(), q = rec();
    q.need = 5;
    A().addStatus(u, 'silenced', { turns: 1 }, f[4]);
    const sl = give(u, 'pri_jar', 1);
    t.eq(DD.Combat.canUse(u, sl), true, 'Silenced: still usable (not a spell)');
    const texts = [], tx = DD.FX.text;
    DD.FX.text = function (w, s) { texts.push(String(s)); return tx.apply(this, arguments); };
    try { use(t, u, sl, 5, 4, 'Into the Jar!'); } finally { DD.FX.text = tx; }
    t.ok(f[0].dead && f[1].dead, 'the 12-HP kobold and the 21-HP goblin left at 10 or less: defeated');
    t.ok(!f[2].dead && f[2].maxHp - f[2].hp === 15, 'a 36-HP foe: 15, still up');
    t.ok(!f[3].dead, 'the boss: never jarred');
    t.ok(texts.indexOf('JARRED!') >= 0 && texts.indexOf('SENT HOME!') >= 0, 'JARRED! for the kobold, SENT HOME! for the goblin');
    t.eq(q.have, 2, 'both her kills: bagged on the spot (the goblin\'s lunchbox counts)');
    S().hype = 99;
    t.ok(DD.Combat.canUse(u, give(u, 'pri_jar', 1)) !== true || S().hype === 100, '100 Hype needed (99 is not enough)');
    // Invulnerable survives
    fight({ heroes: [{ x: 1, y: 4 }], enemies: [{ id: 'test_mortar', x: 5, y: 4 }] });
    A().addStatus(foes()[0], 'invulnerable', { turns: 1 }, null);
    use(t, Pr(), give(Pr(), 'pri_jar', 1), 5, 4, 'Into the Jar! on an Invulnerable foe');
    t.ok(!foes()[0].dead, 'Invulnerable: survives');
  });

  // ---- 20. items ---------------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: items — the Wand (+10%; cooldowns reset on completion, not at the lap), the Curve (−1, min 1, the tooltip), the Robe (+5 HP, biscuit +3, the passive desc)', function (t) {
    if (!ready(t)) return;
    const enemies = [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }];
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, items: ['pri_extra_credit'] }], enemies: enemies });
    let u = Pr();
    const sl = give(u, 'pri_frost', 1);
    sl.cd = 2;
    A().kill(foes()[0], u); A().kill(foes()[1], u);
    t.eq(sl.cd, 0, 'Wand: completion resets her cooldowns');
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, items: ['pri_curve'] }], enemies: enemies.concat([{ id: 'test_mortar', x: 8, y: 1 }, { id: 'test_mortar', x: 8, y: 3 }, { id: 'test_mortar', x: 8, y: 5 }]) });
    t.ok(rec().need === 1 && Q().byUid(S(), rec().uid).data.curve, 'Curve: need 2 → 1');
    t.ok(DD.getQuestKind('pri_q_corpses').tip(rec(), S()).indexOf('(graded on a curve)') >= 0, 'the tooltip says so');
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, items: ['pri_biscuit_robe'] }], enemies: enemies });
    u = Pr();
    t.ok(u.maxHp === 29 && P().healOf(u) === 10 && /heals 10 HP\.$/.test(P().passiveDesc(u)), 'Robe: 29 HP, the biscuit 10 (v3.7 lift: was 8), the passive desc prints it');
  });

  // ---- 21. previews ---------------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: HUD previews match reality for every skill × level, with and without an open errand; a completing Mage Hand previews the heal and the ⭐; nothing leaks', function (t) {
    if (!ready(t)) return;
    const fp = T.contentHelpers && T.contentHelpers.fingerprint;
    ALL.forEach(function (id) {
      const def = DD.getSkill(id);
      for (let lv = 1; lv <= def.levels.length; lv++) {
        ['pri_q_blank', 'pri_q_corpses'].forEach(function (errand) {
          fight({ errand: errand, heroes: [{ x: 2, y: 4, hp: 15 }], enemies: [{ id: 'test_mortar', x: 4, y: 4 }, { id: 'test_mortar', x: 4, y: 5 }, { id: 'test_grunt', x: 5, y: 4 }, { id: 'test_mortar', x: 8, y: 8 }] });
          const u = Pr();
          if (errand !== 'pri_q_blank') A().kill(foes()[1], null);
          const sl = give(u, id, lv);
          u.ap = 5;
          const tg = DD.Targeting.validTargets(u, sl).filter(function (p) { return Math.abs(p.x - 4) + Math.abs(p.y - 4) <= 1; })[0] || DD.Targeting.validTargets(u, sl)[0];
          if (!tg) { t.log(id + ' L' + lv + ': no target'); return; }
          const s = S(), f0 = fp ? fp(s) : null, before = {};
          s.units.forEach(function (o) { before[o.id] = { hp: o.hp, dead: !!o.dead, downed: !!o.downed }; });
          const prev = DD.Combat.preview(u, sl, tg.x, tg.y);
          if (fp) t.eq(fp(s), f0, id + ' L' + lv + ' (' + errand + '): the preview changed nothing');
          if (!prev || DD.Combat.canUse(u, sl) !== true || !DD.Combat.useSkill(u, sl, tg.x, tg.y)) return;
          s.units.forEach(function (o) {
            const b = before[o.id];
            if (!b || b.dead) return;
            const e = prev.perUnit[o.id];
            t.eq(b.hp - o.hp, e ? (e.dmg || 0) - (e.heal || 0) : 0, id + ' L' + lv + ' (' + errand + '): ' + o.name + ' HP = preview');
          });
        });
      }
    });
    // a completing Mage Hand: the heal and the ⭐ on the preview, nothing on the real state
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, hp: 10 }], enemies: [{ id: 'test_mortar', x: 4, y: 3 }, { id: 'test_mortar', x: 4, y: 5 }, { id: 'test_mortar', x: 8, y: 8 }] });
    const u = Pr(), q = rec();
    A().kill(foes()[0], null); A().kill(foes()[1], null);
    const sl = give(u, 'pri_hand', 1);
    const n0 = specs().length;
    const prev = DD.Combat.preview(u, sl, 4, 4);
    const e = prev && prev.perUnit[u.id];
    t.ok(e && e.heal === 7 && e.statuses.indexOf('pri_gold_star') >= 0, 'the preview shows +7 (v3.7 lift: 6 + level 1) and ⭐: ' + (e && e.text));
    t.ok(q.status === 'open' && q.have === 0 && specs().length === n0 && !has(u, 'pri_gold_star') && u.hp === 10, 'the real state untouched');
  });

  // ---- 22. interplay ------------------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: interplay — Betty\'s Nibble, Phat Gus\'s acorn, a Master Dorkhai job held with her sidequest, the goblin-foe gag, combos (skipped when a file isn\'t loaded)', function (t) {
    if (!ready(t)) return;
    if (DD.getHero('betty')) {
      fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }, { id: 'betty', x: 5, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }, { id: 'test_grunt', x: 4, y: 4 }] });
      const b = hero('betty'), q = rec();
      b.hp = 5;
      const nib = logged(/nibble of it/, function () { A().kill(foes()[0], null); });
      const o = objAt(6, 4) || specs()[0].obj;
      t.ok(nib.length === 1 && /\(Nibbled\)/.test(o.label) && o.data.nibbled && q.data.ps.indexOf('nibbled') >= 0, 'next to Betty: Nibbled, logged once, the P.S.');
      t.ok(b.hp > 5, 'Betty\'s leftovers still heal him (' + b.hp + ')');
      A().kill(foes()[2], null);
      t.ok(q.data.ps.indexOf('pudding') >= 0, 'a nibbled lunchbox: "Where is the pudding?"');
    } else t.log('betty.js not loaded');
    if (DD.getHero('gus')) {
      fight({ errand: 'draw', heroes: [{ x: 2, y: 4 }, { id: 'gus', x: 3, y: 4, skills: ['gus_have_one'] }], enemies: [{ id: 'test_mortar', x: 8, y: 4 }] });
      t.ok(P().eligibleFor(S(), Pr()).list.some(function (o) { return o.id === 'pri_q_acorn'; }), 'Phat Gus with Fine, Have One: the Acorn is eligible');
      fight({ errand: 'pri_q_acorn', heroes: [{ x: 2, y: 4 }, { id: 'gus', x: 3, y: 4, skills: ['gus_have_one'] }], order: ['gus', HERO], enemies: [{ id: 'test_mortar', x: 8, y: 4 }] });
      const g = hero('gus');
      DD.Gus.setCheeks(g, 2);
      t.ok(DD.Combat.current() === g, 'Phat Gus first');
      use(t, g, g.skills[0], 2, 4, 'Fine, Have One on her');
      t.ok(rec().status === 'done' && Pr().apBank >= 1, 'the acorn completes her errand (+1 AP banked)');
      toHerTurn(Pr());
      t.eq(Pr().ap, 6, 'her next turn: 3 + Haste 1 + banked 1 + star 1 = 6');
    } else t.log('gus.js not loaded');
    if (DD.getHero('dorkhai') && DD.getQuestKind('dor_q_work')) {
      fight({ errand: 'pri_q_corpses', heroes: [{ x: 2, y: 4 }, { id: 'dorkhai', x: 3, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
      const d = hero('dorkhai');
      const job = Q().start(S(), { kind: 'dor_q_work', holder: Pr().id, giverId: d.id, need: 10 });
      const rows = Q().rows(S());
      t.ok(!!job && rows.length === 2 && rows[0].group.key !== rows[1].group.key, 'her sidequest and his job: two rows in two sections');
      t.eq(P().jar(Pr()), 0, 'Show and Tell\'s jar reads only her sidequest');
    } else t.log('dorkhai.js not loaded');
    // the goblin gag: only a non-boss non-cameo goblin, once, never simulating
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    const u = Pr();
    const barks = [], b0 = A().bark, rn = DD.rng.next;
    A().bark = function (who, key) { barks.push([who.defId, String(key)]); return b0.apply(this, arguments); };
    DD.rng.next = function () { return 0; };
    let g = null;
    try { g = P().goblinGag(u, S()); } finally { A().bark = b0; DD.rng.next = rn; }
    t.ok(g && P().GOBLIN_LINES.indexOf(g.line) >= 0 && barks.length === 2 && barks[0][0] === 'test_grunt' && barks[1][1] === 'goblin_hello', 'a goblin foe recognises her; she answers');
    t.ok(P().GOBLIN_LINES.every(function (l) { return /Priscilla|wizard kid/.test(l) && !CONTEMPT.test(l); }), 'the lines name only Priscilla, never contempt');
    foes()[0].tags = ['goblin', 'cameo'];
    t.eq(P().goblinGag(u, S()), null, 'a DM cameo mini: no gag');
    A().simulating = true;
    try { foes()[0].tags = ['goblin']; t.eq(P().goblinGag(u, S()), null, 'never while simulating'); } finally { A().simulating = false; }
    S().data.gauntlet = { lane: 'test', index: 0, beaten: [] };
    t.eq(P().goblinGag(u, S()), null, 'never behind an act-4 door');
    delete S().data.gauntlet;
    // combos: Wet + frost freezes; oil + fire ignites
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_mage', x: 2, y: 2 }], enemies: [{ id: 'test_mortar', x: 6, y: 4, hpMult: 3 }] });
    A().setSurface(6, 4, 'oil', 5);
    A().applyElement(6, 4, 'fire', hero('test_mage'));
    t.ok(DD.Grid.tile(6, 4).surface && DD.Grid.tile(6, 4).surface.id === 'fire', 'her oil burns when fire meets it');
  });

  // ---- 23. v2 edge cases --------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: v2 edge cases — Silence (spells refused; walking, Show and Tell, Label Maker, the signature work), stun, 0 AP, not her turn, null targets; she makes no attacks of opportunity; Misty Step never provokes', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 4, y: 4 }] });
    const u = Pr();
    A().addStatus(u, 'silenced', { turns: 1 }, foes()[0]);
    ['pri_missile', 'pri_hand', 'pri_frost', 'pri_missiles', 'pri_polymorph', 'pri_grease', 'pri_snowball'].forEach(function (id) {
      t.ok(DD.Combat.canUse(u, give(u, id, 1)) !== true, id + ': refused while Silenced');
    });
    ['pri_show_tell', 'pri_label', 'pri_jar'].forEach(function (id) { t.eq(DD.Combat.canUse(u, give(u, id, 1)), true, id + ': usable while Silenced'); });
    A().removeStatus(u, 'silenced');
    u.ap = 0;
    t.ok(DD.Combat.canUse(u, give(u, 'pri_frost', 1)) !== true, '0 AP: refused');
    u.ap = 3;
    ALL.forEach(function (id) {
      const def = DD.getSkill(id);
      t.tryRun(id + ' execute with null targets', function () { def.execute({ user: u, skill: def, L: def.levels[0], target: null, targetUnit: null, foes: [], tiles: [], units: [], friends: [] }); });
    });
    t.ok(!DD.getSkill('pri_missile').tags.some(function (x) { return x === 'melee'; }), 'a ranged basic: no attacks of opportunity from her');
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    const hp0 = Pr().hp;
    use(t, Pr(), give(Pr(), 'pri_misty', 1), 2, 1, 'Misty Step away from a foe');
    t.eq(Pr().hp, hp0, 'Misty Step never provokes');
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === hero('test_knight') && DD.Combat.canUse(Pr(), give(Pr(), 'pri_frost', 1)) !== true, 'not her turn: refused');
  });

  // ---- 24. AutoPlay ---------------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: AutoPlay — starWorth / bagWorth on DD.Quests.roundsLeft, her kinds\' worth / potential / endValue, the object hint, round-1 fetch, a stuck errand ignored, one rest-value source', function (t) {
    if (!ready(t)) return;
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }, { id: 'test_mortar', x: 8, y: 8 }] });
    let u = Pr(), q = rec();
    t.eq(Q().roundsLeft(S()), 5.5, 'round 1 of a normal fight: 5.5 rounds');
    t.eq(P().starWorth(u, S()), 16.5, 'the star at round 1: 3 × 5.5 = 16.5');
    t.eq(DD.getQuestKind('pri_q_corpses').worth(q, S()), 16.5, 'her kind\'s worth = starWorth');
    t.eq(P().bagWorth(u, q, 1, false, S()), 8.25, 'a specimen: 8.25 (need 2)');
    A().kill(foes()[0], null);
    t.eq(DD.getQuestKind('pri_q_corpses').potential(q, S()), 1, 'potential: one specimen on the board');
    const o = specs()[0].obj;
    t.eq(P().specimenHint(u, o, specs()[0], S()), 8.25, 'the object hint for her: 8.25');
    t.eq(P().specimenHint(foes()[1], o, specs()[0], S()), 0, 'for anyone else: 0');
    t.ok(Q().endValue(u, 5, 2) > 0 && Q().endValue(u, 6, 2) === 0, 'endValue: next to it counts, on it not (the step hint does)');
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, items: ['pri_extra_credit'] }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    t.eq(P().starWorth(Pr(), S()), 18.5, 'the Wand: +2');
    fight({ errand: 'pri_q_souvenir', kind: 'boss', objective: { type: 'boss' }, heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_boss', x: 6, y: 4 }] });
    t.eq(P().starWorth(Pr(), S()), 28.5, 'a boss fight: 28.5');
    // stuck: worth nothing
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    q = rec();
    q.stuck = true;
    t.eq(P().bagWorth(Pr(), q, 1, true, S()), 0, 'a stuck errand: 0');
    // round 1: a specimen in Mage Hand reach → she fetches it
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4, skills: ['pri_hand', 'pri_frost'] }], enemies: [{ id: 'test_mortar', x: 3, y: 2 }, { id: 'test_mortar', x: 8, y: 4, hpMult: 3 }, { id: 'test_mortar', x: 8, y: 7, hpMult: 3 }] });
    u = Pr(); q = rec();
    A().kill(foes()[0], null);
    t.tryRun('AutoPlay turn', function () { DD.AutoPlay.takeTurn(); });
    t.ok(q.have >= 1, 'round 1: AutoPlay bags the specimen (' + q.have + ')');
    const passive = DD.getHero(HERO).passive;
    t.ok(typeof passive.autoplayEnd !== 'function', 'one rest-value source: the piece\'s endValue (A3), never her passive too');
  });

  T.suite('hero_priscilla: AutoPlay battles at levels 1 / 3 / 5 (fixture party, items at 5): errands done, a lift:priscilla heal, no errors; deterministic', function (t) {
    if (!ready(t) || !DD.Encounter) return;
    const PLANS = [
      { enc: 'test_a1_normal', level: 1, skills: ['pri_hand', 'pri_frost'] },
      { enc: 'test_a1_elite', level: 1, skills: ['pri_hand', 'pri_frost'] },
      { enc: 'test_a1_normal', level: 3, skills: ['pri_hand', 'pri_frost', 'pri_missiles'] },
      { enc: 'test_a2_normal', level: 3, skills: ['pri_hand', 'pri_frost', 'pri_misty'] },
      { enc: 'test_a1_boss', level: 3, skills: ['pri_hand', 'pri_frost', 'pri_show_tell'] },
      { enc: 'test_a2_elite', level: 3, skills: ['pri_hand', 'pri_label', 'pri_snowball'] },
      { enc: 'test_a2_elite', level: 5, skills: ['pri_hand', 'pri_frost', 'pri_polymorph', 'pri_grease'], items: ['pri_extra_credit'] },
      { enc: 'test_a3_normal', level: 5, skills: ['pri_hand', 'pri_frost', 'pri_missiles', 'pri_label'], items: ['pri_curve'] },
      { enc: 'test_a2_boss', level: 5, skills: ['pri_hand', 'pri_misty', 'pri_show_tell', 'pri_snowball'], items: ['pri_biscuit_robe'] },
    ];
    function battles(plans, tag) {
      const tot = { fought: 0, wins: 0, timeouts: 0, problems: 0, done: 0, drawn: 0, heals: 0, prints: [] };
      plans.forEach(function (p, i) {
        const enc = DD.getEncounter(p.enc);
        if (!enc) return;
        const sl = p.level >= 5 ? 3 : p.level >= 3 ? 2 : 1;
        const party = [HERO, 'test_knight', 'test_cleric', 'test_mage'].map(function (id) {
          if (id === HERO) return DD.Combat.makeRunHero({ id: id, level: p.level, items: p.items || [], skills: p.skills.map(function (sid) { return { id: sid, level: sl }; }) });
          return DD.Combat.makeRunHero({ id: id, level: p.level, skills: DD.getHero(id).startingSkills.map(function (sid) { return { id: sid, level: sl }; }) });
        });
        const setup = DD.Encounter.build(enc, party, { rng: DD.RNG('pri-ap-' + (tag || '') + i + ':' + t.seed), difficulty: 'normal', act: enc.act });
        DD.Combat.start(setup, { seed: 700 + i, headless: true, difficulty: 'normal', kind: enc.kind });
        const p0 = DD.problems.length;
        let r = null;
        const calls = healCalls(function () { t.tryRun(p.enc + ' L' + p.level, function () { r = DD.AutoPlay.runBattle(30); }); });
        tot.problems += DD.problems.length - p0;
        tot.heals += lifts(calls).length;
        if (!r) return;
        tot.fought++;
        if (r.result === 'victory') tot.wins++;
        if (r.timeout) tot.timeouts++;
        const rep = Q().report(DD.Combat.state);
        rep.records.filter(function (x) { return x.owner === HERO && x.kind !== 'pri_q_blank'; }).forEach(function (x) { tot.drawn++; if (x.status === 'done') tot.done++; });
        const s = DD.Combat.state;
        tot.prints.push([r.result, r.rounds, s.units.map(function (o) { return o.defId + ':' + o.hp + ':' + o.x + ',' + o.y; }).join('|'), JSON.stringify(rep.records.map(function (x) { return x.kind + x.status + x.have; }))].join('/'));
        t.log(p.enc + ' L' + p.level + ' → ' + r.result + ' in ' + r.rounds + ' rounds; errand ' + JSON.stringify(rep.records.map(function (x) { return x.kind + ':' + x.status + ' ' + x.have + '/' + x.need; })));
      });
      return tot;
    }
    const res = battles(PLANS);
    t.log('wins ' + res.wins + '/' + res.fought + ' · errands done ' + res.done + '/' + res.drawn + ' · biscuits ' + res.heals);
    t.eq(res.timeouts, 0, 'no timeouts');
    t.eq(res.problems, 0, 'no warnings or swallowed errors');
    t.ok(res.done >= Math.ceil(res.drawn * 0.5), '≥ 50% of errands done over the batch (' + res.done + '/' + res.drawn + ')');
    t.ok(res.heals > 0, 'a lift:priscilla heal somewhere (' + res.heals + ')');
    const a = battles(PLANS.slice(0, 2), 'det'), b = battles(PLANS.slice(0, 2), 'det');
    t.eq(JSON.stringify(a.prints), JSON.stringify(b.prints), 'two seeded runs are bit-identical');
  });

  // ---- 25. sprites and painters ------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: sprite and painters — every pose × jar 0-3 × star × bird at five yaws, the portrait, the pins follow FX playback, the FX painters, the specimen looks, the marks', function (t) {
    if (!ready(t) || !DD.Sprites) return;
    const spec = P().PRI_SPRITE, p0 = DD.problems.length;
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 140;
    const ctx = cv.getContext('2d');
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    const u = Pr();
    [0, 1, 2, 3].forEach(function (k) {
      u.vis = { priJar: k, priBird: k % 2 === 0, priStar: k > 1 };
      ['idle', 'attack', 'cast', 'hurt', 'downed'].forEach(function (pose) {
        [1, -1].forEach(function (fc) {
          [{}, { still: true }, { walk: 0.3 }, { lying: 1 }, { poseT: 0.7 }].forEach(function (o) {
            t.tryRun('pose ' + pose + ' jar ' + k, function () { DD.Sprites.draw(ctx, spec, 80, 120, 2, Object.assign({ pose: pose, t: 1.3 + k, facing: fc, unit: u }, o)); });
          });
        });
      });
    });
    t.tryRun('portrait', function () { const pt = DD.Sprites.portrait(spec, 64); t.ok(!!pt && pt.width > 0, 'a portrait'); });
    t.eq(P().jarShown({}), 1, 'the gallery draws a jar with 1');
    if (DD.Render && typeof DD.Render.renderTo === 'function') {
      const board = document.createElement('canvas');
      board.width = 320; board.height = 220;
      A().kill(foes()[0], null);
      [0, 90, 180, 270, 37.5].forEach(function (yaw) {
        t.tryRun('board at yaw ' + yaw, function () { DD.Render.renderTo(board, { state: S(), width: 320, height: 220, yaw: yaw }); });
      });
    }
    // the jar pin: the sprite shows the old fill until playback reaches the bag; never sticks after a flush
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    const v = Pr();
    v.vis = v.vis || {};
    const inst = DD.FX.instant;
    try {
      DD.FX.instant = false;
      DD.FX.reset();
      A().kill(foes()[0], v);
      t.ok(DD.FX.busy() && P().jarShown({ unit: v }) === 0 && P().jar(v) === 1, 'queued FX: the jar still shows 0');
      DD.FX.flush();
      t.ok(!DD.FX.busy() && P().jarShown({ unit: v }) === 1, 'playback caught up: 1');
      v.vis.priJar = 3;
      DD.FX.reset();
      t.eq(P().jarShown({ unit: v }), 1, 'a stale pin never sticks');
    } finally { DD.FX.instant = inst; DD.FX.reset(); }
    // the FX painters at every yaw and five moments
    const PT = P().painters;
    ['birdIn', 'birdBack', 'redInk', 'drawHand', 'bagHop', 'showJar', 'giantJar'].forEach(function (name) {
      [0, 90, 180, 270, 37.5].forEach(function (yaw) {
        DD.Iso.withYaw(yaw, function () {
          const view = { zoom: 1.5, width: 320, height: 220, local: function (a, b) { return DD.Iso.local(a, b); } };
          [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { t.tryRun(name + ' yaw ' + yaw + ' p ' + p, function () { PT[name](ctx, 80, 90, p, view, {}); }); });
        });
      });
    });
    // the specimen painter × looks × nibbled × labelled; the marks
    const g = DD.Iso.painter(ctx, { t: 1 });
    P().LOOKS.forEach(function (look) {
      [false, true].forEach(function (nb) {
        t.tryRun('specimen ' + look + (nb ? ' nibbled labelled' : ''), function () { PT.drawSpecimen(g, { id: 'pri_specimen', data: { look: look, nibbled: nb, labelled: nb } }, 1.7); });
      });
    });
    const texts = [];
    const gt = g.text;
    g.text = function () { texts.push(1); return gt.apply(this, arguments); };
    ['jar', 'gift', 'acorn'].forEach(function (m) { t.tryRun('mark ' + m, function () { PT.paintMark(g, 1, { mark: m }, { x: 0, y: -40, bob: 0.5 }); }); });
    t.eq(texts.length, 0, 'marks are shapes only (no g.text)');
    t.eq(DD.problems.length - p0, 0, 'no DD.safe warning' + (DD.problems.length > p0 ? ': ' + DD.problems.slice(p0, p0 + 3).join(' | ') : ''));
  });

  // ---- 26. review (h21) -------------------------------------------------------------------------------------------------------------
  /** Move her one legal step at a time (DD.Combat.move, the click path) until she is within r of p; false if stuck. */
  function walkNear(u, p, r) {
    for (let k = 0; k < 12 && Math.abs(u.x - p.x) + Math.abs(u.y - p.y) > r; k++) {
      u.ap = Math.max(u.ap || 0, 3);
      const opts = [];
      S().grid.tiles.forEach(function (tl) {
        const d = Math.abs(tl.x - u.x) + Math.abs(tl.y - u.y);
        if (d >= 1 && d <= 2) opts.push(tl);
      });
      opts.sort(function (a, b) { return (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)) || a.y - b.y || a.x - b.x; });
      let moved = false;
      for (let i = 0; i < opts.length && !moved; i++) moved = !!DD.Combat.move(u, opts[i].x, opts[i].y);
      if (!moved) return false;
    }
    return true;
  }
  T.suite('hero_priscilla: review (h21) — each of the 14 errands is eligible on a fixture and completed through the click path (skills, moves, Phat Gus\'s acorn): ⭐, one biscuit', function (t) {
    if (!ready(t)) return;
    const MORT3 = [{ id: 'test_mortar', x: 5, y: 3 }, { id: 'test_mortar', x: 5, y: 4 }, { id: 'test_mortar', x: 5, y: 5 }, { id: 'test_mortar', x: 8, y: 8 }];
    const TAG = { pri_q_tails: 'beast', pri_q_femurs: 'undead', pri_q_ooze: 'ooze', pri_q_leafy: 'plant', pri_q_eyeball: 'aberration', pri_q_brimstone: 'devil',
      pri_q_parts: 'construct', pri_q_lunchbox: 'goblin', pri_q_corpses: null, pri_q_frozen: null };
    /** Pin the errand on the live fixture (it must be in the real eligible list), then hand it out as the draw would. */
    function pinErrand(id) {
      const el = P().eligibleFor(S(), Pr()).list.map(function (o) { return o.id; });
      t.ok(el.indexOf(id) >= 0, id + ': eligible on its fixture (' + el.join(',') + ')');
      P().force(id);
      try { redraw(Pr()); } finally { P().force(null); }
      const q = rec();
      t.ok(q && q.kind === id && q.status === 'open', id + ': drawn (need ' + (q && q.need) + ')');
      return q;
    }
    function check(id, q, calls) {
      const u = Pr();
      t.ok(q.status === 'done' && has(u, 'pri_gold_star'), id + ': done through the click path, ⭐ (' + q.have + '/' + q.need + ')');
      t.eq(lifts(calls).length, 1, id + ': exactly one biscuit (lift:priscilla)');
    }
    // the death errands: real tags on the foes at the draw, her own kills (bagged on the spot) and a dropped one walked to
    Object.keys(TAG).forEach(function (id) {
      fight({ errand: 'pri_q_blank', heroes: [{ x: 1, y: 4, skills: ['pri_frost', 'pri_hand'] }, { id: 'test_knight', x: 0, y: 0 }], order: [HERO, 'test_knight'], enemies: MORT3 });
      if (TAG[id]) foes().slice(0, 3).forEach(function (f) { f.tags = [TAG[id]]; });
      const q = pinErrand(id), u = Pr();
      const calls = healCalls(function () {
        for (let i = 0; i < 3 && q.status === 'open'; i++) {
          const f = foes()[i];
          f.hp = 1;
          u.ap = 3;
          if (id === 'pri_q_frozen') use(t, u, u.skills[0], f.x, f.y, id + ': Ray of Frost kills ' + f.name);
          else if (i === 0) {
            // anyone's kill drops one where the foe fell: she walks next to it
            A().damage(hero('test_knight'), f, 5, { cause: 'other' });
            t.ok(walkNear(u, f, 1), id + ': walks next to the drop');
          } else use(t, u, u.basic, f.x, f.y, id + ': her missile kills ' + f.name);
        }
      });
      check(id, q, calls);
    });
    // Splinters: her missile breaks crates (D1); the splinter lands on the crate's tile; Mage Hand fetches it
    fight({ errand: 'pri_q_blank', heroes: [{ x: 1, y: 4, skills: ['pri_hand'] }], enemies: [{ id: 'test_mortar', x: 8, y: 8 }],
      objects: [{ x: 3, y: 2, id: 'crate' }, { x: 3, y: 6, id: 'crate' }, { x: 5, y: 4, id: 'crate' }] });
    let q = pinErrand('pri_q_splinters');
    let calls = healCalls(function () {
      [[3, 2], [3, 6], [5, 4]].forEach(function (c) {
        if (q.status !== 'open') return;
        for (let i = 0; i < 6 && objAt(c[0], c[1]) && objAt(c[0], c[1]).id === 'crate'; i++) { Pr().ap = 3; DD.Combat.useSkill(Pr(), Pr().basic, c[0], c[1]); }
        Pr().ap = 3;
        if (q.status === 'open' && q.data.spots.length) use(t, Pr(), Pr().skills[0], c[0], c[1], 'Mage Hand on the splinter at ' + c);
      });
    });
    check('pri_q_splinters', q, calls);
    // Floor Samples: walk to the chalk Xs, or fetch them by hand
    fight({ errand: 'pri_q_blank', heroes: [{ x: 1, y: 4, skills: ['pri_hand'] }], enemies: [{ id: 'test_mortar', x: 8, y: 8 }] });
    q = pinErrand('pri_q_floor');
    calls = healCalls(function () {
      q.data.xs.slice(0, 2).forEach(function (x) {
        if (q.status !== 'open') return;
        t.ok(walkNear(Pr(), x, 4), 'walks within Mage Hand reach of the X at ' + x.x + ',' + x.y);
        Pr().ap = 3;
        use(t, Pr(), Pr().skills[0], x.x, x.y, 'Mage Hand on the X');
      });
    });
    check('pri_q_floor', q, calls);
    // the Souvenir: chunks off the boss from her missiles; Mage Hand fetches them
    fight({ errand: 'pri_q_blank', kind: 'boss', objective: { type: 'boss' }, heroes: [{ x: 1, y: 4, skills: ['pri_hand'] }], enemies: [{ id: 'test_boss', x: 5, y: 4 }] });
    const boss = foes()[0];
    boss.maxHp = boss.hp = 40; boss.armor = 0;
    q = pinErrand('pri_q_souvenir');
    calls = healCalls(function () {
      for (let i = 0; i < 8 && q.status === 'open'; i++) {
        Pr().ap = 3;
        DD.Combat.useSkill(Pr(), Pr().basic, boss.x, boss.y);
        const sp = q.data.spots[0];
        if (sp) { Pr().ap = 3; use(t, Pr(), Pr().skills[0], sp.x, sp.y, 'Mage Hand on the chunk at ' + sp.x + ',' + sp.y); }
      }
    });
    check('pri_q_souvenir', q, calls);
    // the Acorn: Phat Gus's Fine, Have One on her
    if (DD.getHero('gus')) {
      fight({ errand: 'pri_q_blank', heroes: [{ x: 2, y: 4 }, { id: 'gus', x: 3, y: 4, skills: ['gus_have_one'] }], order: ['gus', HERO], enemies: [{ id: 'test_mortar', x: 8, y: 4 }] });
      q = pinErrand('pri_q_acorn');
      const g = hero('gus');
      DD.Gus.setCheeks(g, 2);
      calls = healCalls(function () { use(t, g, g.skills[0], Pr().x, Pr().y, 'Fine, Have One on her'); });
      check('pri_q_acorn', q, calls);
    } else t.log('gus.js not loaded: the Acorn is covered when it is');
  });

  T.suite('hero_priscilla: review (h21) — text rule 3 in the Souvenir: a goblin or goblinoid target (the Bugbear Bouncer, Grimble) sheds no bits; its lunch falls out', function (t) {
    if (!ready(t)) return;
    // an elite fight whose biggest elite is goblinoid (act 1's Bugbear Bouncer is one, 70 HP)
    fight({ errand: 'pri_q_souvenir', kind: 'elite', heroes: [{ x: 1, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_brute', x: 5, y: 4 }, { id: 'test_minion', x: 8, y: 8 }] });
    const b = foes()[0];
    b.tags = ['goblinoid', 'bugbear'];
    P().force('pri_q_souvenir');
    try { redraw(Pr()); } finally { P().force(null); }
    const q = rec();
    t.ok(q.kind === 'pri_q_souvenir' && /lunch falls out/.test(q.data.note) && !/Bits|bit /.test(q.data.note), 'the note: its lunch falls out (' + q.data.note + ')');
    const tip = DD.getQuestKind('pri_q_souvenir').tip(q, S()).join(' | ');
    t.ok(/Something falls out of Test Brute/.test(tip) && !/chunk/i.test(tip), 'the tooltip: something falls out, no chunk (' + tip + ')');
    A().damage(hero('test_knight'), b, Math.ceil(b.maxHp / 4) + 1, { cause: 'other', ignoreArmor: true });
    const o = specs()[0] && specs()[0].obj;
    t.ok(o && o.data.look === 'lunchbox' && /^Specimen: a goblin lunchbox \(Test Brute\)/.test(o.label), 'what falls out is a lunchbox (' + (o && o.label) + ')');
    // a non-goblin elite keeps its chunks
    fight({ errand: 'pri_q_souvenir', kind: 'elite', heroes: [{ x: 1, y: 4 }, { id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_brute', x: 5, y: 4 }, { id: 'test_minion', x: 8, y: 8 }] });
    const q2 = rec();
    A().damage(hero('test_knight'), foes()[0], Math.ceil(foes()[0].maxHp / 4) + 1, { cause: 'other', ignoreArmor: true });
    t.ok(/Bits come off/.test(q2.data.note) && specs()[0] && specs()[0].obj.data.look === 'souvenir', 'an ogre still sheds a souvenir chunk');
    // her own kill of a goblin bags its lunchbox, never the goblin
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 1, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    const lines = logged(/on the spot/, function () { A().kill(foes()[0], Pr()); });
    t.ok(lines.length === 1 && /bags Test Grunt's lunchbox on the spot/.test(lines[0]) && !/Fresh/.test(lines[0]), 'her goblin kill: "bags <goblin>\'s lunchbox on the spot" (' + lines[0] + ')');
    t.eq(rec().have, 1, 'and it counts');
  });

  T.suite('hero_priscilla: review (h21) — AutoPlay\'s dry runs (every DD.Targeting.simulate) leave the real fight untouched while her errands complete inside them', function (t) {
    if (!ready(t)) return;
    const fp = T.contentHelpers && T.contentHelpers.fingerprint;
    if (!fp) { t.skip('content helpers not loaded'); return; }
    const orig = DD.Targeting.simulate, hl = DD.Act.heal;
    let leaks = [], dry = 0, simDone = 0;
    DD.Targeting.simulate = function () {
      if (DD.Act.simulating) return orig.apply(this, arguments);
      const s = S(), a = fp(s), rh = JSON.stringify(Pr() && Pr().runHero && Pr().runHero.priReport || null);
      const r = orig.apply(this, arguments);
      dry++;
      const b = fp(s), rh2 = JSON.stringify(Pr() && Pr().runHero && Pr().runHero.priReport || null);
      if (a !== b || rh !== rh2) leaks.push(a.length + '→' + b.length);
      return r;
    };
    // the biscuit lands only inside a completion: on a dry-run copy it proves the errand completed there
    DD.Act.heal = function (src, tg, n, o) { if (DD.Act.simulating && o && o.via === 'lift:priscilla') simDone++; return hl.apply(this, arguments); };
    try {
      [
        { errand: 'pri_q_corpses', heroes: [{ x: 1, y: 4, skills: ['pri_hand', 'pri_frost'] }, { id: 'test_knight', x: 1, y: 2 }], enemies: [{ id: 'test_mortar', x: 4, y: 3 }, { id: 'test_mortar', x: 6, y: 5 }, { id: 'test_grunt', x: 7, y: 6 }] },
        { errand: 'pri_q_floor', heroes: [{ x: 1, y: 4, skills: ['pri_hand', 'pri_misty'] }, { id: 'test_knight', x: 1, y: 2 }], enemies: [{ id: 'test_mortar', x: 7, y: 3 }, { id: 'test_grunt', x: 7, y: 6 }] },
        { errand: 'pri_q_splinters', heroes: [{ x: 1, y: 4, skills: ['pri_hand', 'pri_frost'] }, { id: 'test_knight', x: 1, y: 2 }], enemies: [{ id: 'test_grunt', x: 7, y: 6 }],
          objects: [{ x: 3, y: 2, id: 'crate' }, { x: 3, y: 6, id: 'crate' }, { x: 5, y: 4, id: 'crate' }] },
        { errand: 'pri_q_souvenir', kind: 'boss', objective: { type: 'boss' }, heroes: [{ x: 1, y: 4, skills: ['pri_hand', 'pri_frost'] }, { id: 'test_knight', x: 2, y: 2 }, { id: 'test_mage', x: 1, y: 6 }],
          enemies: [{ id: 'test_boss', x: 6, y: 4 }] },
      ].forEach(function (cfg) {
        fight(Object.assign({ enemyAi: true, encounter: null, objective: cfg.objective || { type: 'killAll' } }, cfg));
        const n0 = leaks.length;
        t.tryRun(cfg.errand + ': AutoPlay plays the fight', function () { DD.AutoPlay.runBattle(12); });
        t.eq(leaks.length - n0, 0, cfg.errand + ': no dry run changed the real fight' + (leaks.length > n0 ? ' (' + leaks.slice(n0, n0 + 3).join(', ') + ')' : '') + '; ' + rec().status);
      });
    } finally { DD.Targeting.simulate = orig; DD.Act.heal = hl; }
    t.ok(dry > 50, 'dry runs observed (' + dry + ')');
    t.ok(simDone > 0, 'some dry runs completed her errand on the copy (' + simDone + ')');
  });

  // ---- 27. zz sim -----------------------------------------------------------------------------------------------------------------
  T.suite('hero_priscilla: zz sim (sim=1 only) — real random parties with her: per kind drawn / done / round, star uptime, lap, lost, nibbled, re-placed, stuck, the heal ledger', function (t) {
    if (t.param('sim', '0') !== '1') { t.skip('sim=1 only'); return; }
    if (!ready(t) || !DD.Encounter) return;
    const runs = Math.max(1, +t.param('n', 2) || 2);
    const encs = Object.keys(DD.defs.encounters).map(function (k) { return DD.defs.encounters[k]; })
      .filter(function (e) { return !/^(test_|mgt_|mg_)/.test(e.id) && e.act >= 1 && e.act <= 3 && !e.gauntlet && !e.finale; });
    const pool = Object.keys(DD.defs.heroes).filter(function (k) { return k.indexOf('test_') !== 0 && k !== HERO; });
    const rng = DD.RNG('pri-sim:' + t.seed);
    const per = {}, x = { fights: 0, wins: 0, lost: 0, nibbled: 0, replaced: 0, lap: 0, stuck: 0, heals: 0, healHp: 0, turns: 0, star: 0 };
    encs.forEach(function (enc) {
      for (let i = 0; i < runs; i++) {
        const ids = rng.shuffle([HERO].concat(rng.sample(pool, 3)));
        const lvl = enc.act === 1 ? 2 : enc.act === 2 ? 3 : 5;
        const party = ids.map(function (id) {
          const h = DD.getHero(id);
          const extra = (h.skillPool || []).filter(function (sid) { return h.startingSkills.indexOf(sid) < 0; });
          return DD.Combat.makeRunHero({ id: id, level: lvl, skills: h.startingSkills.concat(rng.sample(extra, enc.act === 1 ? 1 : 2)).map(function (sid) { return { id: sid, level: Math.min(3, 1 + Math.floor((lvl - 1) / 2)) }; }) });
        });
        const setup = DD.safe('build ' + enc.id, DD.Encounter.build, DD.Encounter, [enc, party, { rng: DD.RNG(rng.int(1, 1e9)), difficulty: 'normal', act: enc.act }]);
        if (!setup || !setup.grid) continue;
        DD.Combat.start(setup, { seed: rng.int(1, 1e9), headless: true, difficulty: 'normal', kind: enc.kind });
        let res = null;
        const calls = healCalls(function () { res = DD.AutoPlay.runBattle(30); });
        lifts(calls).forEach(function (c) { x.heals++; x.healHp += c.healed || 0; });
        x.fights++;
        if (res && res.result === 'victory') x.wins++;
        const rep = Q().report(DD.Combat.state);
        rep.records.filter(function (r) { return r.owner === HERO; }).forEach(function (r) {
          const k = r.kind + '.' + rep.kind, e = per[k] || (per[k] = { n: 0, done: 0, rounds: 0, stuck: 0 });
          e.n++; if (r.status === 'done') { e.done++; e.rounds += r.doneRound || 0; } if (r.stuck) e.stuck++;
          x.lost += r.extra.lost || 0; x.nibbled += r.extra.nibbled || 0; x.replaced += r.extra.replaced || 0; x.lap += r.extra.lap || 0;
        });
        const up = rep.uptime[HERO];
        if (up) { x.turns += up.turns; x.star += up.held.pri_gold_star || 0; }
      }
    });
    Object.keys(per).sort().forEach(function (k) {
      const e = per[k];
      t.log(k + ': drawn ' + e.n + ' · done ' + (100 * e.done / e.n).toFixed(0) + '% · mean done round ' + (e.done ? (e.rounds / e.done).toFixed(1) : '—') + ' · stuck ' + e.stuck);
    });
    const f = Math.max(1, x.fights);
    t.log('fights ' + x.fights + ' · wins ' + x.wins + ' · star uptime ' + (x.turns ? (100 * x.star / x.turns).toFixed(0) : 0) + '% · lap ' + (x.lap / f).toFixed(2) +
      ' · lost ' + (x.lost / f).toFixed(2) + ' · nibbled ' + (x.nibbled / f).toFixed(2) + ' · re-placed ' + (x.replaced / f).toFixed(2) + ' · lift:priscilla ' + (x.heals / f).toFixed(2) +
      ' fires, ' + (x.healHp / f).toFixed(1) + ' HP a fight');
    t.ok(x.fights > 0, 'simulated');
  });
  T.suite('hero_priscilla: QA fixes (h21) — the tracker tooltip says failed / earned, the lunchbox bark only for the lunchbox errand, the pronoun-free master lines, the passive wording', function (t) {
    if (!ready(t)) return;
    fight({ errand: 'pri_q_corpses', heroes: [{ x: 0, y: 4 }], enemies: [{ id: 'test_mortar', x: 6, y: 2 }, { id: 'test_mortar', x: 6, y: 4 }, { id: 'test_mortar', x: 6, y: 6 }] });
    const kind = DD.getQuestKind('pri_q_corpses'), q = rec();
    const open = kind.tip(q, S()), failed = kind.tip(Object.assign({}, q, { status: 'failed' }), S()), done = kind.tip(Object.assign({}, q, { status: 'done' }), S());
    t.ok(open.some(function (l) { return /^Reward: .*she heals \d+ HP\.$/.test(l); }) && !open.some(function (l) { return /Unfinished/.test(l); }), 'an open errand: Reward, and the heal reads as hers');
    t.eq(failed[0], 'Unfinished: no Gold Star.', 'a failed errand says so first');
    t.ok(!failed.some(function (l) { return /^Reward:/.test(l); }), 'and no longer promises the Reward');
    t.ok(done.some(function (l) { return /^Earned: .*she healed \d+ HP\.$/.test(l); }) && !done.some(function (l) { return /^Reward:/.test(l); }), 'a done errand says Earned');
    // the goblin hello: the lunchbox line only when the errand is Goblin Lunchboxes
    function hello(errand) {
      fight({ errand: errand, heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
      const keys = [], b0 = A().bark, rn = DD.rng.next;
      A().bark = function (who, key) { keys.push(String(key)); return b0.apply(this, arguments); };
      DD.rng.next = function () { return 0; };
      try { P().goblinGag(Pr(), S()); } finally { A().bark = b0; DD.rng.next = rn; }
      return keys[1];
    }
    t.eq(hello('pri_q_lunchbox'), 'goblin_lunch', 'Goblin Lunchboxes: the lunchbox line');
    t.eq(hello('pri_q_corpses'), 'goblin_hello', 'any other errand: the general hello');
    const bk = DD.getHero(HERO).barks;
    t.ok(bk.goblin_hello.every(function (l) { return !/lunchbox/i.test(l); }) && bk.goblin_lunch.every(function (l) { return /lunchbox/i.test(l); }), 'the pools: no lunchbox in the hello, a lunchbox in each lunch line');
    const hd = DD.getHero(HERO);
    t.ok(/within 2 tiles of her when the fight is won/.test(hd.passive.desc), 'the passive: within 2 tiles of her when the fight is won');
    t.ok(!/So is she\./.test(DD.getSkill('pri_hand').flavor) && !/She is the whole curve/.test(DD.getItem('pri_curve').flavor), 'no "She" right after "Her master"');
  });
})();
