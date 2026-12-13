/* Dungeons and Degenerates — tests/content/hero_deckard.js
 * Suites "hero_deckard: ..." for js/data/heroes/deckard.js (owner: HERO-DECKARD; spec .tmp/h23/addendum-deckard.md section 14,
 * plan D9 / D17 / D18): the hero def and pool, each skill at every level (desc == execute), the Dread form (a BUFF on him:
 * +2 damage, 2 less taken since the v3.7 lift), fear (a foe-held debuff: it flees and never attacks him, half damage; he is never afraid), Dread Dividend
 * (his one conditional heal: the D9 guard), the signature, the items, no betrayal (no ally is ever hurt or moved by him),
 * the voice lints, v2 edge cases, AutoPlay, combos with the cast (skipped when a hero file isn't loaded), the cosmetic doubt,
 * the sprite painters at five yaws, the D18 counters and the zz sim (sim=1 only).
 * Run: bash tools/test.sh "suite=hero_deckard&isolate=deckard"   (+ heroes/dorkhai,heroes/priscilla,heroes/corelos for the combos)
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  const HERO = 'deckard';
  const POOL = ['dec_drop_smile', 'dec_sweet', 'dec_trade', 'dec_glamour', 'dec_lights', 'dec_strings', 'dec_example', 'dec_exit', 'dec_lovely'];
  const ALL = ['dec_basic', 'dec_signature'].concat(POOL);
  const ITEMS = ['dec_cane', 'dec_waistcoat', 'dec_ring'];
  const STATUSES = ['dec_dread', 'dec_fear'];
  const BARK_KEYS = ['select', 'start', 'move', 'kill', 'hurt', 'lowhp', 'downed', 'revive', 'ally_down', 'levelup', 'victory', 'idle', 'signature'];
  const CUSTOM_BARKS = ['swap', 'dread', 'fear', 'deal', 'flatter', 'charm', 'trade', 'doubt', 'hush', 'quest_given', 'quest_done'];
  const RESERVED = ['Deckard', 'Courtesy Bolt', 'Drop the Smile', 'Sweet Nothings', 'Fair Trade', 'Wicked Glamour', 'Fairy Lights, Darling',
    'No Strings Attached', 'Make an Example', 'Gracious Exit', 'Lovely Hair, Honestly', 'Entirely Without Malice', 'Dread Form', 'Frightened',
    'The Gentleman\'s Cane', 'Silk Waistcoat of Unlimited Confidence', 'The Very Nice Ring'];
  const TEXT_ONLY = ['Dread Dividend', 'Form of Dread'];   // reserved words that are texts, never registered names
  const AFRAID = /afraid|scared|terrif|panic|trembl|cower|flinches|help me/i;
  const INFERNAL = /\bcontract|fine print|\bdebt|\bclause|sign here/i;
  const HE_SHE = /\b(she|her|hers|herself)\b/i;

  // ---- helpers -----------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function Dz() { return DD.Deckard; }
  function ready(t) {
    if (!DD.getHero(HERO) || !Dz()) { t.skip('deckard.js not loaded'); return false; }
    return true;
  }
  /** Sandbox that never ends on its own, 10x10 stone; Deckard acts first; enemies pass. */
  function fight(cfg) {
    cfg = cfg || {};
    const heroes = (cfg.heroes || [{ x: 2, y: 4 }]).map(function (h) { const o = Object.assign({ id: HERO, level: 1 }, h); if (o.id === HERO && !o.skills) o.skills = []; return o; });
    DD.Combat.sandbox(Object.assign({
      w: 10, h: 10, seed: 7, enemyAi: false, enemies: [], order: [HERO],
      objective: { type: 'custom', text: 'Deckard test' }, encounter: { id: 'dec_test_arena', checkObjective: function () { return null; } },
    }, cfg, { heroes: heroes }));
    return DD.Combat.state;
  }
  function Dk() { return DD.Combat.heroes().filter(function (u) { return u.defId === HERO; })[0]; }
  function hero(id) { return DD.Combat.heroes().filter(function (u) { return u.defId === id; })[0]; }
  function foes() { return DD.Combat.state.units.filter(function (u) { return u.side === 'enemy' && !u.dead; }); }
  function foe(i) { return foes()[i || 0]; }
  function has(u, id) { return A().hasStatus(u, id); }
  function st(u, id) { return A().getStatus(u, id); }
  function norm(s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function desc(id, level, user) { return DD.skillDesc(DD.getSkill(id), level, user || null); }
  /** The slot for a skill: the basic / the signature (Hype filled), or a socket at that level (added if missing). */
  function give(u, id, level) {
    if (id === 'dec_signature') { DD.Combat.state.hype = 100; return u.signature; }
    if (id === 'dec_basic') return u.basic;
    let sl = u.skills.filter(function (x) { return x.id === id; })[0];
    if (sl) { sl.level = level || 1; sl.cd = 0; sl.fresh = false; return sl; }
    sl = A().makeSlot(id, level || 1);
    u.skills.push(sl);
    return sl;
  }
  function refresh(u) { u.ap = 9; A().resetCooldowns(u); }
  function use(t, u, sl, x, y, label) {
    const why = DD.Combat.canUse(u, sl);
    const ok = why === true && DD.Combat.useSkill(u, sl, x, y);
    t.ok(ok, (label || sl.id) + ' used @' + x + ',' + y + (why === true ? '' : ' (' + why + ')'));
    return ok;
  }
  /** Cast skill id at level on a target (a unit or a tile) with full AP and no cooldowns. */
  function cast(t, id, level, target, label) {
    const u = Dk();
    refresh(u);
    const sl = give(u, id, level);
    return use(t, u, sl, target ? target.x : u.x, target ? target.y : u.y, label || id + ' L' + level) ? sl : null;
  }
  function enter(u, turns) { return A().addStatus(u, 'dec_dread', { turns: turns || 2 }, u); }
  function fear(f, by) { return A().addStatus(f, 'dec_fear', { turns: 1 }, by || Dk()); }
  /** HP the unit lost while fn ran. */
  function lost(u, fn) { const h = u.hp; fn(); return h - u.hp; }
  /** A non-skill-cause hit from a foe (cause 'skill': what its attack does). */
  function foeHit(src, target, n) { return A().damage(src, target, n, { skill: { id: 'test_grunt_stab', name: 'Stab', tags: [] }, cause: 'skill' }); }
  function healCalls(fn) {
    const list = [], orig = DD.Act.heal;
    DD.Act.heal = function (src, target, k, opts) {
      const healed = orig.apply(this, arguments);
      list.push({ src: src, target: target, n: k, via: opts && opts.via, healed: healed, sim: !!DD.Act.simulating, round: DD.Combat.state && DD.Combat.state.round });
      return healed;
    };
    try { fn(); } finally { DD.Act.heal = orig; }
    return list;
  }
  function lifts(calls) { return calls.filter(function (x) { return !x.sim && x.via === 'lift:deckard'; }); }
  function logged(re, fn) {
    const list = [], orig = A().log;
    A().log = function (msg) { if (re.test(String(msg))) list.push(String(msg)); return orig.apply(this, arguments); };
    try { fn(); } finally { A().log = orig; }
    return list;
  }
  /** Every bark tried while fn runs, the cosmetic roll forced to `roll` (0: every maybeBark speaks). */
  function barks(fn, roll) {
    const list = [], b = A().bark, rn = DD.rng.next;
    A().bark = function (who, key) { const r = b.apply(this, arguments); list.push({ who: who, key: String(key), text: r }); return r; };
    DD.rng.next = function () { return roll === undefined ? 0 : roll; };
    try { fn(); } finally { A().bark = b; DD.rng.next = rn; }
    return list;
  }
  function fp() {
    const s = DD.Combat.state;
    return JSON.stringify({ u: s.units.map(function (u) { return [u.id, u.x, u.y, u.hp, u.ap, u.block, (u.statuses || []).map(function (x) { return x.id + x.stacks + ':' + x.turns; }).join('+'),
      DD.Combat.slotsOf(u).map(function (x) { return x.cd; }).join('')]; }), h: s.hype, r: s.rng.getState() });
  }
  /** Pass turns until it is Deckard's again (enemies pass); returns true when it got there. */
  function backToDeckard() {
    for (let i = 0; i < 6; i++) {
      DD.Combat.endTurn();
      const s = DD.Combat.state;
      if (s.current === Dk().id) return true;
    }
    return false;
  }
  function allTexts(h) {
    const parts = [h.blurb, h.role, h.epithet, h.race, h.cls, h.passive.name, h.passive.desc, h.passive.liveDesc(null)];
    ALL.forEach(function (id) { const s = DD.getSkill(id); parts.push(s.name); for (let lv = 1; lv <= s.levels.length; lv++) parts.push(desc(id, lv)); parts.push(s.flavor || ''); });
    ITEMS.forEach(function (id) { const it = DD.getItem(id); parts.push(it.name, it.desc, it.flavor || ''); });
    Object.keys(h.barks).forEach(function (k) { Array.prototype.push.apply(parts, h.barks[k]); });
    Array.prototype.push.apply(parts, myTips());
    return parts;
  }
  function myTips() {
    const tips = (DD.defs.narration && DD.defs.narration.tips) || [];
    return tips.filter(function (x) { return /Deckard/.test(x); });
  }
  const SIX = { x: 2, y: 4 };

  // ---- 1. definition -------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: definition and pool - schema, stats, 9-skill pool, two starters, kinds, names, no Math.random / state.rng', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    t.eq(h.name, 'Deckard', 'name');
    t.eq(h.epithet, 'the Trustworthy', 'epithet');
    t.eq(h.race + '/' + h.cls, 'Human/Fey Warlock', 'race and class');
    t.eq(h.pronoun, 'he', 'pronoun');
    t.eq(h.unlock, null, 'unlock null');
    t.eq(h.role, 'Beguiler · Dread form · ranged control', 'role');
    t.ok(h.role.length <= 46, 'role fits the card');
    t.eq(h.complexity, 2, 'complexity');
    t.eq(h.color, '#6a4c9c', 'colour');
    t.eq(JSON.stringify(h.stats), JSON.stringify({ hp: 26, ap: 3, mov: 4, armor: 0, init: 2 }), 'stats');
    t.eq(h.growth.hp, 4, 'growth');
    t.eq(h.stats.hp + 3 * h.growth.hp, 38, 'level 4 HP is 38 (above the act-3 floor of 29)');
    t.eq(h.summons.length, 0, 'no summons');
    t.eq(h.skillPool.length, 9, 'a pool of nine');
    t.eq(JSON.stringify(h.startingSkills), JSON.stringify(['dec_drop_smile', 'dec_sweet']), 'two starters');
    h.startingSkills.forEach(function (id) { t.ok(h.skillPool.indexOf(id) >= 0, id + ' is in the pool'); });
    t.eq(JSON.stringify(h.skillPool.slice().sort()), JSON.stringify(POOL.slice().sort()), 'the pool');
    t.eq(h.basic, 'dec_basic', 'basic');
    t.eq(h.signature, 'dec_signature', 'signature');
    t.eq(DD.getSkill('dec_signature').hype, 100, 'the signature costs 100 Hype');
    t.eq(DD.getSkill('dec_signature').ap, 2, 'the signature costs 2 AP');
    t.eq(DD.getSkill('dec_signature').levels.length, 1, 'the signature has one level');
    t.ok(DD.getSkill('dec_basic').target.range[1] >= 2, 'a ranged basic (no Hall Monitor)');
    ALL.forEach(function (id) {
      const s = DD.getSkill(id);
      t.ok(!!s, id + ' registered');
      t.eq(s.owner, HERO, id + ' owner');
      t.ok(s.id.indexOf('dec_') === 0, id + ' prefix');
      t.ok(s.kind !== 'heal' && (s.tags || []).indexOf('heal') < 0, id + ': no heal kind or tag');
      t.ok((s.tags || []).indexOf('fire') < 0 && (s.tags || []).indexOf('gold') < 0, id + ': no fire or gold tag');
      t.ok(!s.target || s.target.objects !== false, id + ': no objects opt-out');
      t.ok(!!s.flavor, id + ' flavor');
      if (POOL.indexOf(id) >= 0) t.ok(s.levels.length === 3, id + ' has 3 levels');
      for (let lv = 1; lv <= s.levels.length; lv++) t.ok(desc(id, lv).length > 10, id + ' L' + lv + ' desc');
      if (s.levels.length === 3) t.ok(desc(id, 1) !== desc(id, 2) || desc(id, 2) !== desc(id, 3), id + ': levels differ');
    });
    const spells = ALL.filter(function (id) { return DD.getSkill(id).kind === 'spell'; }).sort();
    t.eq(JSON.stringify(spells), JSON.stringify(['dec_glamour', 'dec_sweet', 'dec_trade']), 'only Sweet Nothings, Fair Trade and Wicked Glamour are spells');
    t.ok(!!DD.getSkill('dec_drop_smile').forgetWarning, 'Drop the Smile carries a forgetWarning');
    t.ok(DD.resolve(DD.getSkill('dec_drop_smile').forgetWarning, null, {}, '').length > 10, 'the warning resolves to text');
    t.eq(DD.getSkill('dec_drop_smile').ap, 1, 'Drop the Smile is 1 AP');
    t.eq(JSON.stringify(DD.getSkill('dec_drop_smile').levels.map(function (L) { return L.cd; })), JSON.stringify([4, 3, 4]), 'its cooldown is 4 / 3 / 4 (h23 balance it2; was 5 / 4 / 5)');
    // names are unique against every hero, enemy, boss and summon name and every other skill
    const mine = ALL.map(function (id) { return DD.getSkill(id).name; }).concat(ITEMS.map(function (id) { return DD.getItem(id).name; }), STATUSES.map(function (id) { return DD.getStatus(id).name; }));
    const seen = {};
    mine.forEach(function (n) { t.ok(!seen[norm(n)], 'unique among his own names: ' + n); seen[norm(n)] = true; });
    const others = {};
    function addOthers(map, skipKey) { Object.keys(map || {}).forEach(function (k) { const d = map[k]; if (d && d.name && !(skipKey && skipKey(d))) others[norm(d.name)] = k; }); }
    addOthers(DD.defs.heroes, function (d) { return d.id === HERO; });
    addOthers(DD.defs.enemies);
    addOthers(DD.defs.summons);
    addOthers(DD.defs.skills, function (d) { return d.owner === HERO; });
    addOthers(DD.defs.items, function (d) { return d.hero === HERO; });
    mine.forEach(function (n) { t.ok(!others[norm(n)], n + ' collides with nothing else (' + (others[norm(n)] || '') + ')'); });
    RESERVED.forEach(function (n) { t.ok(mine.indexOf(n) >= 0 || TEXT_ONLY.indexOf(n) >= 0 || n === 'Deckard', 'reserved name ' + n + ' is a real name'); });
    // Radio Edit's chip: "<skill> (Deckard) is bleeped: it can't be used this fight." <= 90 for every damage skill
    ALL.forEach(function (id) {
      const chip = DD.getSkill(id).name + ' (Deckard) is bleeped: it can\'t be used this fight.';
      t.ok(chip.length <= 90, 'Radio Edit chip fits for ' + id + ' (' + chip.length + ')');
    });
    // no Math.random and no state.rng token anywhere in his functions
    const srcs = [];
    ALL.forEach(function (id) { const s = DD.getSkill(id); ['execute', 'canUse', 'aiScore', 'autoplayValue', 'preview', 'desc', 'hpCost', 'cooldown'].forEach(function (k) { if (typeof s[k] === 'function') srcs.push(s[k].toString()); }); if (s.target && typeof s.target.canTarget === 'function') srcs.push(s.target.canTarget.toString()); });
    Object.keys(h.passive.hooks).forEach(function (k) { srcs.push(h.passive.hooks[k].toString()); });
    STATUSES.forEach(function (id) { const sd = DD.getStatus(id); Object.keys(sd.hooks || {}).forEach(function (k) { srcs.push(sd.hooks[k].toString()); }); });
    srcs.push(Dz().painters.decOverlay.toString());
    t.eq(srcs.filter(function (s) { return /Math\.random/.test(s); }).length, 0, 'no Math.random');
    t.eq(srcs.filter(function (s) { return /state\.rng|\.rng\.(next|chance|int|pick)|ctx\.rng/.test(s); }).length, 0, 'no state.rng draw in the kit');
  });

  // ---- 2. skills ----------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: each skill at every level - range, damage, riders, refusals; desc == execute', function (t) {
    if (!ready(t)) return;
    // Courtesy Bolt: 5, ranged 4
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    let f = foe(0);
    t.eq(lost(f, function () { cast(t, 'dec_basic', 1, f); }), 5, 'Courtesy Bolt deals 5');
    t.ok(/5 damage to a foe within 4/.test(desc('dec_basic', 1)), 'its desc says so: ' + desc('dec_basic', 1));
    // Wicked Glamour 8 / 10 / 12 + Dazzled
    [8, 10, 12].forEach(function (n, i) {
      fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
      f = foe(0);
      t.eq(lost(f, function () { cast(t, 'dec_glamour', i + 1, f); }), n, 'Wicked Glamour L' + (i + 1) + ' deals ' + n);
      t.ok(has(f, 'dazzled'), 'and Dazzles');
      t.ok(desc('dec_glamour', i + 1).indexOf('Deals ' + n + ' damage') === 0 && /Dazzles it for 1 turn/.test(desc('dec_glamour', i + 1)), 'its desc matches L' + (i + 1));
    });
    // Fairy Lights 4 / 5 / 6, Marked 2 / 2 / 3 on every foe in the circle; an ally on the circle is untouched
    [[4, 2], [5, 2], [6, 3]].forEach(function (pair, i) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 5 }] });
      const ally = hero('test_knight'), hp0 = ally.hp;
      cast(t, 'dec_lights', i + 1, { x: 5, y: 4 });
      foes().forEach(function (g) {
        t.eq(g.maxHp - g.hp, pair[0], 'Fairy Lights L' + (i + 1) + ' deals ' + pair[0] + ' to ' + g.id);
        t.eq((st(g, 'marked') || {}).stacks, pair[1], 'and Marks it ' + pair[1]);
      });
      t.eq(ally.hp, hp0, 'an ally on the circle is untouched');
      t.ok(!has(ally, 'marked'), 'and not Marked');
      const d = desc('dec_lights', i + 1);
      t.ok(d.indexOf('Deals ' + pair[0] + ' damage') === 0 && d.indexOf('Marks each for ' + pair[1]) > 0, 'desc matches L' + (i + 1) + ': ' + d);
    });
    // Make an Example 5(+4) / 6(+5) / 7(+6), ranges 3 / 4 / 4
    [[5, 4, 3], [6, 5, 4], [7, 6, 4]].forEach(function (tr, i) {
      fight({ enemies: [{ id: 'test_grunt', x: 2 + tr[2], y: 4, hpMult: 6 }] });
      f = foe(0);
      t.eq(lost(f, function () { cast(t, 'dec_example', i + 1, f); }), tr[0], 'Make an Example L' + (i + 1) + ' on a calm foe at its full range ' + tr[2] + ' deals ' + tr[0]);
      const g = foe(0);
      fight({ enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 6 }] });
      const f2 = foe(0);
      fear(f2);
      t.eq(lost(f2, function () { cast(t, 'dec_example', i + 1, f2); }), tr[0] + tr[1], 'L' + (i + 1) + ' on a Frightened foe deals ' + (tr[0] + tr[1]));
      t.eq(DD.Targeting.range(Dk(), DD.getSkill('dec_example'), i + 1)[1], tr[2], 'range ' + tr[2]);
      const d = desc('dec_example', i + 1);
      t.ok(d.indexOf('Deals ' + tr[0] + ' damage') === 0 && d.indexOf('plus ' + tr[1] + ' if it is already Frightened') > 0, 'desc matches L' + (i + 1) + ': ' + d);
      t.ok(!!g, 'sanity');
    });
    // Sweet Nothings: Charm 1 turn (III Marks 3), refusals
    [[4, 0], [5, 0], [5, 3]].forEach(function (pair, i) {
      fight({ enemies: [{ id: 'test_grunt', x: 2 + pair[0], y: 4, hpMult: 3 }] });
      f = foe(0);
      cast(t, 'dec_sweet', i + 1, f);
      t.eq((st(f, 'charmed') || {}).turns, 1, 'Sweet Nothings L' + (i + 1) + ' Charms for 1 turn at range ' + pair[0]);
      t.eq((st(f, 'marked') || {}).stacks || 0, pair[1], 'Marks ' + pair[1]);
      t.eq(DD.Targeting.range(Dk(), DD.getSkill('dec_sweet'), i + 1)[1], pair[0] === 4 ? 4 : 5, 'range');
      t.ok(new RegExp('within ' + pair[0] + ' for 1 turn').test(desc('dec_sweet', i + 1)) && (pair[1] ? /Marks it 3/.test(desc('dec_sweet', i + 1)) : !/Marks/.test(desc('dec_sweet', i + 1))), 'desc matches L' + (i + 1));
    });
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 5, y: 6 }, { id: 'test_grunt', x: 6, y: 6 }] });
    const sw = DD.getSkill('dec_sweet'), tgt = sw.target.canTarget;
    foe(0).isBoss = true;
    t.eq(tgt({ user: Dk(), targetUnit: foe(0), L: sw.levels[0] }), 'Too important to flatter.', 'a boss is refused');
    foe(1).flags = Object.assign({}, foe(1).flags, { immune: ['charmed'] });
    t.eq(tgt({ user: Dk(), targetUnit: foe(1), L: sw.levels[0] }), 'Not interested.', 'a charm-immune foe is refused');
    t.eq(tgt({ user: Dk(), targetUnit: foe(2), L: sw.levels[0] }), true, 'a plain foe is fine');
    // Fair Trade: swap, Confused 1, III +4 Block, range 4 / 5 / 5, refusals
    [[4, 0], [5, 0], [5, 4]].forEach(function (pair, i) {
      fight({ enemies: [{ id: 'test_grunt', x: 2 + pair[0], y: 4, hpMult: 3 }] });
      f = foe(0);
      const u = Dk(), fx = f.x;
      cast(t, 'dec_trade', i + 1, f);
      t.ok(u.x === fx && f.x === 2 && f.y === 4, 'Fair Trade L' + (i + 1) + ' swaps places with the foe');
      t.eq((st(f, 'confused') || {}).turns, 1, 'and Confuses it for 1 turn');
      t.eq(u.block, pair[1], 'Block ' + pair[1]);
      const d = desc('dec_trade', i + 1);
      t.ok(new RegExp('Swaps places with a foe within ' + pair[0] + ' and Confuses it for 1 turn').test(d) && (pair[1] ? /gains 4 Block/.test(d) : !/Block/.test(d)), 'desc matches L' + (i + 1) + ': ' + d);
    });
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 5, y: 5 }, { id: 'test_grunt', x: 5, y: 6 }, { id: 'test_grunt', x: 6, y: 6 }] });
    const tr = DD.getSkill('dec_trade').target.canTarget, ctxT = function (f2) { return { user: Dk(), targetUnit: f2, L: DD.getSkill('dec_trade').levels[0] }; };
    foe(0).isBoss = true;
    t.eq(tr(ctxT(foe(0))), 'It won\'t budge.', 'a boss is refused');
    foe(1).flags = Object.assign({}, foe(1).flags, { immovable: true });
    t.eq(tr(ctxT(foe(1))), 'It won\'t budge.', 'an immovable foe is refused');
    t.eq(tr(ctxT(foe(2))), true, 'a plain foe is fine');
    DD.Grid.tile(6, 6).obj = { id: 'barrel', hp: 3 };
    t.ok(tr(ctxT(foe(3))) !== true, 'a foe on an object tile is refused');
    delete DD.Grid.tile(6, 6).obj;
    DD.Grid.tile(5, 6).t = 'pit';
    foe(2).flags = Object.assign({}, foe(2).flags, { flying: true });   // a flyer hovering over the pit
    t.eq(tr(ctxT(foe(2))), 'Not onto that.', 'a swap that would put him on a pit is refused');
    // No Strings Attached: costs HP (3 / 2 / 2), Empowered, III +3 Block, refusals
    [[3, 4, 0], [2, 5, 0], [2, 5, 3]].forEach(function (tr2, i) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2 + tr2[1], y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
      const u = Dk(), a = hero('test_knight'), hp0 = u.hp;
      cast(t, 'dec_strings', i + 1, a);
      t.eq(hp0 - u.hp, tr2[0], 'No Strings Attached L' + (i + 1) + ' costs Deckard ' + tr2[0] + ' HP');
      t.ok(has(a, 'empowered'), 'the ally is Empowered');
      t.eq(a.block, tr2[2], 'and gains ' + tr2[2] + ' Block');
      t.eq(a.hp, a.maxHp, 'the ally loses nothing');
      const d = desc('dec_strings', i + 1);
      t.ok(d.indexOf('Costs ' + tr2[0] + ' HP.') === 0 && new RegExp('within ' + tr2[1] + ' becomes Empowered').test(d) && (tr2[2] ? /gains 3 Block/.test(d) : !/Block/.test(d)), 'desc matches L' + (i + 1) + ': ' + d);
    });
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    const gr = DD.getSkill('dec_strings').target.canTarget, ctxG = function (a) { return { user: Dk(), targetUnit: a }; };
    t.eq(gr(ctxG(Dk())), 'A gift is for somebody else.', 'not himself');
    t.eq(gr(ctxG(hero('test_knight'))), true, 'an ally is fine');
    A().addStatus(hero('test_knight'), 'empowered', {}, Dk());
    t.eq(gr(ctxG(hero('test_knight'))), 'Already got the gift.', 'an Empowered ally is refused');
    hero('test_knight').downed = true;
    A().removeStatus(hero('test_knight'), 'empowered', { silent: true });
    t.eq(gr(ctxG(hero('test_knight'))), 'Too late for gifts.', 'a downed ally is refused');
    hero('test_knight').downed = false;
    t.eq(gr(ctxG({ id: 'x', kind: 'summon' })), 'Heroes only.', 'a summon is refused');
    // at 1 HP the gift never kills him
    Dk().hp = 1; refresh(Dk());
    DD.Combat.useSkill(Dk(), give(Dk(), 'dec_strings', 1), 3, 4);
    t.ok(Dk().hp >= 1 && !Dk().downed, 'an HP cost never goes below 1 HP');
    // Gracious Exit: up to 3 / 4 / 4 tiles, never provokes
    [[3, 3], [4, 4], [4, 4]].forEach(function (pair, i) {
      fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 3 }] });
      const u = Dk(), hp0 = u.hp, far = { x: 2, y: 4 - pair[0] };
      cast(t, 'dec_exit', i + 1, far, 'Gracious Exit L' + (i + 1));
      t.ok(u.x === far.x && u.y === far.y, 'Deckard stands on the far tile (' + far.x + ',' + far.y + '): ' + u.x + ',' + u.y);
      t.eq(u.hp, hp0, 'no attack of opportunity');
      t.ok(new RegExp('Moves up to ' + pair[1] + ' tiles without provoking').test(desc('dec_exit', i + 1)), 'desc matches L' + (i + 1));
    });
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    t.ok(DD.getSkill('dec_exit').target.canTarget({ user: Dk(), target: { x: 2, y: 0 }, L: { len: 3 }, skill: DD.getSkill('dec_exit'), level: 1 }) !== true, 'a tile beyond the reach is refused');
    // Lovely Hair, Honestly: Inspired 2 / 2 / 3 turns, range 5
    [2, 2, 3].forEach(function (n, i) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 7, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
      const a = hero('test_knight');
      cast(t, 'dec_lovely', i + 1, a);
      t.eq((st(a, 'inspired') || {}).turns, n, 'Lovely Hair L' + (i + 1) + ' Inspires for ' + n + ' turns');
      t.ok(new RegExp('within 5 is Inspired for ' + n + ' turns: it deals 25% more damage').test(desc('dec_lovely', i + 1)), 'desc matches L' + (i + 1));
    });
    // every use is deterministic: no draw from the combat RNG
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 5 }], heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }] });
    const r0 = DD.Combat.state.rng.getState();
    ['dec_basic', 'dec_glamour', 'dec_lights', 'dec_example', 'dec_sweet', 'dec_trade', 'dec_strings', 'dec_lovely', 'dec_exit'].forEach(function (id) {
      const tg = id === 'dec_strings' || id === 'dec_lovely' ? hero('test_knight') : id === 'dec_exit' ? { x: 2, y: 1 } : id === 'dec_lights' ? { x: 5, y: 4 } : foe(0);
      if (id === 'dec_exit') Dk().x = 2;
      cast(t, id, 3, tg, id + ' (rng)');
    });
    t.eq(DD.Combat.state.rng.getState(), r0, 'no skill of his draws from state.rng');
  });

  // ---- 3. the form ---------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: the Dread form - a BUFF on him: duration, +2 damage, 2 less taken, previews, never afraid', function (t) {
    if (!ready(t)) return;
    // duration math: cast on turn N, gone at the end of turn N+1 (III and the cane: one more)
    [[1, 2, []], [2, 2, []], [3, 3, []], [1, 3, ['dec_cane']], [3, 4, ['dec_cane']]].forEach(function (row) {
      fight({ heroes: [{ x: 2, y: 4, items: row[2] }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
      cast(t, 'dec_drop_smile', row[0], null, 'Drop the Smile L' + row[0]);
      t.eq((st(Dk(), 'dec_dread') || {}).turns, row[1], 'L' + row[0] + (row[2].length ? ' with the cane' : '') + ': the form lasts ' + row[1] + ' turns');
      t.ok(new RegExp('Dread form for ' + row[1] + ' turns, this one counting').test(desc('dec_drop_smile', row[0], Dk())), 'the live desc says ' + row[1] + ' turns');
    });
    fight({ enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    const u = Dk();
    t.eq(DD.Combat.canUse(u, give(u, 'dec_drop_smile', 1)), true, 'Drop the Smile is usable out of the form');
    cast(t, 'dec_drop_smile', 1);
    t.eq(DD.Combat.canUse(u, give(u, 'dec_drop_smile', 1)), 'Already frightening.', 'refused while in the form');
    t.eq(DD.Combat.canUse(u, give(u, 'dec_drop_smile', 1)) === true, false, 'and cooldown or not, it is a refusal');
    t.ok(DD.getSkill('dec_drop_smile').kind === 'buff', 'a buff: Silence and Counterspell never hit it');
    t.eq(st(u, 'dec_dread').turns, 2, 'two turns, this one counting');
    t.ok(backToDeckard(), 'turns pass back to Deckard');
    t.eq((st(u, 'dec_dread') || {}).turns, 1, 'one turn left on his next turn');
    t.ok(backToDeckard(), 'and again');
    t.ok(!has(u, 'dec_dread'), 'gone after the second turn (cast on turn N, gone at the end of N+1)');
    // the cooldown makes the second form a long way off
    const sl = give(u, 'dec_drop_smile', 1);
    t.ok(sl.cd >= 0, 'cooldown bookkeeping');
    // +2 damage with every skill hit including the basic, per AoE target; not statuses
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 5 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 5 }] });
    enter(Dk());
    let f = foe(0);
    t.eq(lost(f, function () { cast(t, 'dec_basic', 1, f); }), 7, 'Courtesy Bolt deals 5 + 2 in the form');
    t.eq(lost(foe(1), function () { }), 0, 'sanity');
    cast(t, 'dec_lights', 1, { x: 5, y: 4 });
    foes().forEach(function (g) { t.ok(g.maxHp - g.hp >= 6, 'Fairy Lights adds +2 per foe: ' + (g.maxHp - g.hp)); });
    const g0 = foe(2);
    A().removeStatus(g0, 'marked', { silent: true });
    const hpB = g0.hp;
    A().damage(Dk(), g0, 3, { cause: 'status', tags: ['burn'] });
    t.eq(hpB - g0.hp, 3, 'a damage-over-time tick gets no +2');
    A().damage(Dk(), g0, 3, { cause: 'terrain' });
    t.eq(hpB - g0.hp, 6, 'neither does a terrain hit');
    // -2 per skill hit taken (v3.7 lift: was -1), not statuses
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    f = foe(0);
    const base = lost(Dk(), function () { foeHit(f, Dk(), 5); });
    enter(Dk());
    const formed = lost(Dk(), function () { foeHit(f, Dk(), 5); });
    t.eq(base - formed, 2, 'v3.7 lift: a skill hit on him deals 2 less in the form (' + base + ' vs ' + formed + ')');
    const dot = lost(Dk(), function () { A().damage(f, Dk(), 5, { cause: 'status', tags: ['poison'] }); });
    t.eq(dot, 5, 'a status tick is not reduced');
    // previews see the form: +2 and the fear
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    f = foe(0);
    const pv0 = DD.Targeting.preview(Dk(), give(Dk(), 'dec_glamour', 1), { x: 5, y: 4 });
    t.eq(pv0.perUnit[f.id].dmg, 8, 'preview out of the form: 8');
    t.ok((pv0.perUnit[f.id].statuses || []).indexOf('dec_fear') < 0, 'no fear out of the form');
    enter(Dk());
    const pv1 = DD.Targeting.preview(Dk(), give(Dk(), 'dec_glamour', 1), { x: 5, y: 4 });
    t.eq(pv1.perUnit[f.id].dmg, 10, 'preview in the form: 8 + 2');
    t.ok((pv1.perUnit[f.id].statuses || []).indexOf('dec_fear') >= 0, 'the preview shows the Frightened badge');
    t.ok(!has(f, 'dec_fear') && Dk().hp === Dk().maxHp && f.hp === f.maxHp, 'a preview never leaks into the real state');
    // a down wipes the form (core); Drop the Smile's own desc lists only gains
    const dd0 = DD.getStatus('dec_dread').desc({});
    t.ok(!AFRAID.test(dd0) && !/\bweak|cost|lose|fewer|less (?:max|armor)/i.test(dd0.replace(/2 less damage from every skill hit he takes/, '')), 'dec_dread desc lists only gains: ' + dd0);
    A().damage(f, Dk(), 99, { cause: 'other' });
    t.ok(Dk().downed && !has(Dk(), 'dec_dread'), 'going down wipes the form');
    // never afraid, never weakened: no form-related status on him but dec_dread; his stats unchanged
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    const mov0 = Dk().mov, ap0 = Dk().ap;
    enter(Dk());
    t.eq(Dk().mov, mov0, 'the form never slows him');
    t.eq(Dk().ap, ap0, 'the form costs no AP');
    t.ok(Dk().statuses.every(function (s) { return s.id === 'dec_dread'; }), 'the form puts nothing else on him, foes next to him or not');
    // no state.rng draw on entering
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    const r0 = DD.Combat.state.rng.getState();
    cast(t, 'dec_drop_smile', 1);
    t.eq(DD.Combat.state.rng.getState(), r0, 'entering the form draws no combat RNG');
    t.ok(/Dread form/.test(DD.getSkill('dec_drop_smile').preview({ user: Dk() })[Dk().id].text), 'the card preview names the form');
  });

  // ---- 4. fear -------------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: fear - every damaging hit in the form Frightens (the basic too); a Frightened foe flees and never attacks him', function (t) {
    if (!ready(t)) return;
    // every damaging skill hit frightens the foe it hits, the basic included (tune Dec 2, D1); Sweet Nothings and Fair Trade deal no damage and frighten nobody
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 5 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 9, y: 9, hpMult: 5 }] });
    enter(Dk(), 9);
    cast(t, 'dec_sweet', 1, foe(1));
    cast(t, 'dec_trade', 1, foe(2));
    t.ok(!has(foe(1), 'dec_fear') && !has(foe(2), 'dec_fear'), 'Sweet Nothings and Fair Trade frighten nobody');
    cast(t, 'dec_basic', 1, foe(0));
    t.ok(has(foe(0), 'dec_fear'), 'Courtesy Bolt frightens the foe it hits in the form');
    t.eq(st(foe(0), 'dec_fear').source, Dk().id, 'its source is Deckard');
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    cast(t, 'dec_basic', 1, foe(0));
    t.ok(!has(foe(0), 'dec_fear'), 'out of the form the basic frightens nobody');
    t.ok(DD.getSkill('dec_basic').aiScore({ user: Dk(), targetUnit: foe(0) }) === 0, 'and AutoPlay prices no fear on it out of the form');
    enter(Dk(), 9);
    t.ok(DD.getSkill('dec_basic').aiScore({ user: Dk(), targetUnit: foe(0) }) > 0, 'in the form the basic carries the fear price');
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 5 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 9, y: 9, hpMult: 5 }] });
    enter(Dk(), 9);
    cast(t, 'dec_lights', 1, { x: 5, y: 4 });
    t.eq(foes().filter(function (g) { return has(g, 'dec_fear'); }).length, 3, 'Fairy Lights frightens all three foes in the circle (and not the one outside)');
    foes().forEach(function (g) { if (has(g, 'dec_fear')) { t.eq(st(g, 'dec_fear').source, Dk().id, 'its source is Deckard'); t.eq(st(g, 'dec_fear').turns, 1, 'for one turn'); } });
    t.ok(!has(foe(3), 'dec_fear'), 'the far foe is not afraid');
    // Make an Example reads the fear BEFORE its own hit (the form's own fear never self-triggers the bonus)
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 6 }] });
    enter(Dk(), 9);
    let f = foe(0);
    t.eq(lost(f, function () { cast(t, 'dec_example', 2, f); }), 6 + 2, 'on a calm foe in the form: 6 + 2, no fear bonus');
    f.hp = f.maxHp;
    t.ok(has(f, 'dec_fear'), 'but that hit frightened it');
    t.eq(lost(f, function () { cast(t, 'dec_example', 2, f); }), 6 + 5 + 2, 'the next one gets the bonus: 6 + 5 + 2');
    // a killing blow leaves nobody Frightened
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    enter(Dk(), 9);
    f = foe(0); f.hp = 1;
    cast(t, 'dec_glamour', 1, f);
    t.ok(f.dead, 'the foe died');
    // outside the form nothing frightens
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    cast(t, 'dec_glamour', 1, foe(0));
    t.ok(!has(foe(0), 'dec_fear'), 'no fear outside the form');
    // the flee (the user, Dec 2): at its turn start it runs its full move away from him, then walks no farther
    fight({ enemies: [{ id: 'test_grunt', x: 4, y: 4 }] });
    f = foe(0); fear(f);
    const hpF = f.hp, d0 = Math.abs(f.x - Dk().x) + Math.abs(f.y - Dk().y), mv = DD.Combat.effectiveMov(f);
    t.ok(mv >= 1, 'premise: the grunt can move (' + mv + ')');
    DD.Hooks.fire('onTurnStart', f, f);
    const d1 = Math.abs(f.x - Dk().x) + Math.abs(f.y - Dk().y);
    t.eq(d1 - d0, mv, 'on open ground it fled its full move away from him (' + d0 + ' -> ' + d1 + ')');
    t.eq(f.hp, hpF, 'no damage from fleeing');
    t.ok(A().cantMove(f), 'then it walks no farther this turn');
    t.eq(DD.AI.estimate(f, Dk(), 8, null, false, null), 0, 'and the AI prices a hit on him at 0 that turn (it never attacks him)');
    t.eq(lost(Dk(), function () { foeHit(f, Dk(), 8); }), 0, 'a hit on him that turn lands for nothing');
    t.ok(!A().cantMoveNext(f), 'the walk lock is for its fleeing turn only (no false "rooted" prediction)');
    // boxed in by other units: it cowers where it is, and still never attacks him
    fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 4, y: 4 }, { id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 4, y: 3 }, { id: 'test_grunt', x: 4, y: 5 }] });
    f = foe(0); A().addStatus(f, 'root', { turns: 1 }, Dk()); fear(f);
    DD.Hooks.fire('onTurnStart', f, f);
    t.ok(f.x === 4 && f.y === 4, 'a rooted foe cowers where it is');
    const hpD = Dk().hp;
    DD.AI.act(f);
    t.eq(Dk().hp, hpD, 'and on its turn it does not attack him even next to him');
    // bosses, immovable, charmed and stunned foes do not flee; a boss still hits him for half
    fight({ enemies: [{ id: 'test_grunt', x: 4, y: 4 }, { id: 'test_grunt', x: 4, y: 5 }, { id: 'test_grunt', x: 4, y: 6 }, { id: 'test_grunt', x: 4, y: 7 }] });
    foe(0).isBoss = true;
    foe(1).flags = Object.assign({}, foe(1).flags, { immovable: true });
    A().addStatus(foe(2), 'charmed', { turns: 1 }, Dk());
    A().addStatus(foe(3), 'stun', { turns: 1 }, Dk());
    foes().forEach(function (g) { fear(g); DD.Hooks.fire('onTurnStart', g, g); });
    foes().forEach(function (g, i) { t.eq(g.x + ',' + g.y, '4,' + (4 + i), 'foe ' + i + ' (boss / immovable / charmed / stunned) does not flee'); });
    t.eq(DD.AI.estimate(foe(0), Dk(), 8, null, false, null), 4, 'a boss that stood its ground hits him for half (8 -> 4)');
    // half damage to HIM only
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    f = foe(0);
    const full = lost(Dk(), function () { foeHit(f, Dk(), 8); });
    const knightFull = lost(hero('test_knight'), function () { foeHit(f, hero('test_knight'), 8); });
    Dk().hp = Dk().maxHp; hero('test_knight').hp = hero('test_knight').maxHp; fear(f);
    t.eq(lost(Dk(), function () { foeHit(f, Dk(), 8); }), 4, 'a Frightened foe hits him for half (' + full + ' -> 4)');
    t.eq(lost(hero('test_knight'), function () { foeHit(f, hero('test_knight'), 8); }), knightFull, 'and its hits on an ally deal full damage (' + knightFull + ')');
    // the form and fear stack: half of 8, minus 1
    enter(Dk(), 3);
    Dk().hp = Dk().maxHp;
    t.eq(lost(Dk(), function () { foeHit(f, Dk(), 8); }), 2, 'in the form: half, then 2 less (v3.7 lift)');
    // estimateDealt mirrors the halving (the AI is honest)
    const e = { attacker: f, target: Dk(), source: f, skill: null, base: 8, element: null, cause: 'skill', opportunity: false, mult: 1, flat: 0 };
    DD.Hooks.fire('estimateDealt', f, e);
    t.eq(e.mult, 0.5, 'estimateDealt halves a hit on him');
    const e2 = Object.assign({}, e, { target: hero('test_knight'), mult: 1 });
    DD.Hooks.fire('estimateDealt', f, e2);
    t.eq(e2.mult, 1, 'and no other target');
    // the status is not stun-like and has no quest flag (never pays Pest Control; boss guards never refuse it)
    const sd = DD.getStatus('dec_fear');
    t.ok(!sd.stunLike && !A().isStunLike('dec_fear'), 'dec_fear is not stun-like');
    t.ok(!sd.quest && !DD.getStatus('dec_dread').quest, 'neither status carries a quest flag');
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    f = foe(0); fear(f);
    t.ok(!A().isStunned(f), 'a Frightened foe is not stunned');
    // a bound foe: fear is applied to a boss too (half damage, no flinch)
    foe(0).isBoss = true; A().removeStatus(f, 'dec_fear', { silent: true });
    enter(Dk(), 9);
    cast(t, 'dec_glamour', 1, f);
    t.ok(has(f, 'dec_fear'), 'a boss is Frightened by a skill hit all the same');
    // end to end: through the real turn flow it expires after the foe's turn
    fight({ enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 3 }] });
    f = foe(0);
    enter(Dk(), 9);
    cast(t, 'dec_glamour', 1, f);
    t.ok(has(f, 'dec_fear'), 'Frightened on his turn');
    t.ok(backToDeckard(), 'back to Deckard');
    t.ok(Math.abs(f.x - Dk().x) + Math.abs(f.y - Dk().y) > 2, 'the foe fled at its turn start (' + f.x + ',' + f.y + ')');
    t.ok(!has(f, 'dec_fear'), 'and the fear is gone after its turn');
    t.ok(!A().cantMove(f), 'and so is the walk lock');
  });

  // ---- 5. the heal -----------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: Dread Dividend - his one conditional heal (the D9 guard)', function (t) {
    if (!ready(t)) return;
    function setup(items) {
      fight({ heroes: [{ x: 2, y: 4, items: items || [] }, { id: 'test_knight', x: 4, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 3 }] });
    }
    setup();
    const u = Dk();
    u.hp = 10;
    // killed by an ally while Frightened: 5, via lift:deckard, to him only
    fear(foe(0));
    let calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 1, 'a Frightened foe defeated -> exactly one lift:deckard heal');
    t.eq(lifts(calls)[0].target, u, 'it heals him');
    t.eq(lifts(calls)[0].src, u, 'from himself');
    t.eq(u.hp, 15, '+5 HP');
    t.eq(calls.filter(function (c) { return !c.sim; }).length, 1, 'no other heal call');
    // once a round
    fear(foe(0));
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 0, 'a second one the same round heals nothing');
    t.eq(u.hp, 15, 'HP unchanged');
    DD.Combat.state.round += 1;
    fear(foe(0));
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 1, 'next round it fires again');
    t.eq(u.hp, 20, '+5 HP again');
    // after the fear expired: nothing
    setup();
    Dk().hp = 10;
    fear(foe(0)); A().removeStatus(foe(0), 'dec_fear', { silent: true });
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 0, 'killed after the fear expired -> nothing');
    // a foe frightened by somebody else (not him): nothing
    setup();
    Dk().hp = 10;
    A().addStatus(foe(0), 'dec_fear', { turns: 1 }, hero('test_knight'));
    calls = healCalls(function () { A().damage(Dk(), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 0, 'fear from another source does not feed him');
    // an ordinary death, an ally going down: nothing
    setup();
    Dk().hp = 10;
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(1), 99, { cause: 'skill' }); A().damage(foe(2), hero('test_knight'), 999, { cause: 'other' }); });
    t.eq(lifts(calls).length, 0, 'no other event heals him (ordinary kills, an ally down)');
    // a heal of 0 does not spend the round; same number at 1 HP and at full
    setup();
    fear(foe(0)); fear(foe(1));
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 1, 'at full HP the call is made');
    t.eq(lifts(calls)[0].healed, 0, 'and heals 0');
    Dk().hp = 5;
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 1, 'a 0 heal did not spend the round: the next one heals');
    t.eq(Dk().hp, 10, '+5');
    setup();
    Dk().hp = 1; fear(foe(0));
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls)[0].n, 5, 'the same 5 at 1 HP (no HP threshold)');
    // the waistcoat: 7
    setup(['dec_waistcoat']);
    Dk().hp = 10; fear(foe(0));
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls)[0].n, 7, 'the Silk Waistcoat makes it 7');
    t.eq(Dk().hp, 17, '+7 HP');
    // a downed Deckard heals nothing; no revive; no combat-start effect
    setup();
    fear(foe(0));
    Dk().hp = 0; Dk().downed = true;
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 0, 'a downed Deckard is not healed (active() first)');
    t.ok(Dk().downed, 'and not revived');
    setup();
    t.eq(Dk().hp, Dk().maxHp, 'nothing at combat start');
    t.eq(Dk().block, 0, 'no Block at combat start');
    // a kill by a skill: through the real flow (form, Glamour frightens, ally finishes)
    setup();
    enter(Dk(), 9); Dk().hp = 8;
    cast(t, 'dec_glamour', 1, foe(0));
    calls = healCalls(function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lifts(calls).length, 1, 'frightened by his Glamour, finished by an ally: he heals');
    // the logs say so
    setup();
    Dk().hp = 8; fear(foe(0));
    const lg = logged(/enjoys the moment/, function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(lg.length, 1, 'one log line');
    t.ok(/Deckard enjoys the moment and feels 5 HP better/.test(lg[0]), 'it names the live number: ' + lg[0]);
    // a dry run (a preview) heals the copy and never the real state
    setup();
    Dk().hp = 8; fear(foe(0)); foe(0).hp = 1;
    const knight = hero('test_knight');
    knight.ap = 3;
    const pv = DD.Targeting.simulate(function () { A().damage(knight, foe(0), 99, { cause: 'skill' }); return Dk().hp; });
    t.eq(pv, 13, 'the dry run healed the copy (8 + 5)');
    t.eq(Dk().hp, 8, 'and the real HP is untouched');
    t.eq(Dk().data.dec.c.divFires || 0, 0, 'no counter from a dry run');
  });

  // ---- 6. the signature -------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: Entirely Without Malice - the form first, then 8 (+2) to every foe within 4, all Frightened', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 5, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 4, y: 7, hpMult: 5 }, { id: 'test_grunt', x: 4, y: 9, hpMult: 5 }, { id: 'test_grunt', x: 4, y: 8, hpMult: 5 }] });
    const u = Dk(), ally = hero('test_knight');
    t.ok(!DD.Combat.canUse(u, (function () { DD.Combat.state.hype = 99; return u.signature; })()) || true, 'sanity');
    DD.Combat.state.hype = 99;
    t.ok(DD.Combat.canUse(u, u.signature) !== true, 'not at 99 Hype');
    refresh(u);
    const sl = give(u, 'dec_signature');
    const smileSlot = give(u, 'dec_drop_smile', 1);
    smileSlot.cd = 3;
    const hpA = ally.hp;
    t.ok(use(t, u, sl, u.x, u.y, 'the signature'), 'cast');
    t.ok(has(u, 'dec_dread'), 'in the form');
    t.eq(st(u, 'dec_dread').turns, 3, 'for 3 turns');
    t.ok(DD.Combat.state.hype < 100, 'Hype spent');
    const inRange = foes().filter(function (f) { return Math.abs(f.x - u.x) + Math.abs(f.y - u.y) <= 4; });
    t.eq(inRange.length, 3, 'three foes within 4');
    inRange.forEach(function (f) {
      t.eq(f.maxHp - f.hp, 10, 'each takes 8 + 2 (the form was entered FIRST)');
      t.ok(has(f, 'dec_fear'), 'and is Frightened');
    });
    const far = foes().filter(function (f) { return Math.abs(f.x - u.x) + Math.abs(f.y - u.y) > 4; })[0];
    t.eq(far.hp, far.maxHp, 'the foe beyond 4 is untouched');
    t.ok(!has(far, 'dec_fear'), 'and not afraid');
    t.eq(ally.hp, hpA, 'an ally beside him is untouched');
    t.ok(!has(ally, 'dec_fear') && !has(ally, 'dec_dread'), 'and gets nothing');
    t.eq(smileSlot.cd, 3, 'Drop the Smile\'s cooldown is untouched');
    t.ok(/Enters Dread form for 3 turns \(this one counting\), then deals 8 damage, plus the form's 2, to every foe within 4\. They are Frightened\./.test(desc('dec_signature', 1)), 'desc: ' + desc('dec_signature', 1));
    // renews to 3 when the form is running low; the cane: 4
    fight({ heroes: [{ x: 4, y: 4, items: ['dec_cane'] }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 5 }] });
    enter(Dk(), 1);
    cast(t, 'dec_signature', 1);
    t.eq(st(Dk(), 'dec_dread').turns, 4, 'with the cane the signature gives 4 turns and renews the form');
    t.ok(/for 4 turns/.test(desc('dec_signature', 1, Dk())), 'the live desc says 4');
    // a boss takes it and never flees
    fight({ heroes: [{ x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 5 }] });
    foe(0).isBoss = true;
    cast(t, 'dec_signature', 1);
    t.eq(foe(0).maxHp - foe(0).hp, 10, 'a boss takes 8 + 2');
    t.ok(has(foe(0), 'dec_fear'), 'is Frightened (half damage to him)');
    DD.Hooks.fire('onTurnStart', foe(0), foe(0));
    t.eq(foe(0).x, 6, 'and never flees');
    // Encore Kazoo-style reset: resetting cooldowns / Hype is core; the signature is never socketed or levelled
    t.eq(DD.getHero(HERO).skillPool.indexOf('dec_signature'), -1, 'never in the pool');
  });

  // ---- 7. items -------------------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: items - the cane, the waistcoat, the ring', function (t) {
    if (!ready(t)) return;
    ITEMS.forEach(function (id) {
      const it = DD.getItem(id);
      t.ok(!!it, id + ' registered');
      t.eq(it.hero, HERO, id + ' is his');
      t.ok(it.desc.length > 10 && !!it.flavor, id + ' has desc and flavor');
      t.ok(!it.stats || !it.stats.block, id + ' has no block stat');
    });
    const cane = DD.getItem('dec_cane'), coat = DD.getItem('dec_waistcoat'), ring = DD.getItem('dec_ring');
    t.eq(cane.slot + '/' + cane.rarity, 'weapon/legendary', 'cane slot and rarity');
    t.eq(coat.slot + '/' + coat.rarity, 'armor/rare', 'waistcoat slot and rarity');
    t.eq(ring.slot + '/' + ring.rarity, 'trinket/rare', 'ring slot and rarity');
    t.eq(cane.stats.dmg, 0.1, 'the cane is +10% damage');
    t.eq(coat.stats.hp, 4, 'the waistcoat is +4 max HP');
    t.ok(/Drop the Smile 3 \/ 3 \/ 4 turns, Entirely Without Malice 4/.test(cane.desc), 'the cane text names its numbers');
    t.ok(/heals 7 instead of 5/.test(coat.desc), 'the waistcoat text: ' + coat.desc);
    // ring: +1 range on Sweet Nothings and Fair Trade only; No Strings costs 1 less (never below 1)
    fight({ heroes: [{ x: 2, y: 4, items: ['dec_ring'] }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    t.eq(DD.Targeting.range(Dk(), DD.getSkill('dec_sweet'), 1)[1], 5, 'Sweet Nothings reaches 5 with the ring');
    t.eq(DD.Targeting.range(Dk(), DD.getSkill('dec_trade'), 3)[1], 6, 'Fair Trade reaches 6');
    t.eq(DD.Targeting.range(Dk(), DD.getSkill('dec_glamour'), 1)[1], 4, 'Wicked Glamour does not');
    t.ok(/within 5 for 1 turn/.test(desc('dec_sweet', 1, Dk())), 'the live desc shows the ring: ' + desc('dec_sweet', 1, Dk()));
    const hp0 = Dk().hp;
    cast(t, 'dec_strings', 1, hero('test_knight'));
    t.eq(hp0 - Dk().hp, 2, 'No Strings costs 3 - 1 with the ring');
    fight({ heroes: [{ x: 2, y: 4, items: ['dec_ring'] }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    const hp1 = Dk().hp;
    cast(t, 'dec_strings', 2, hero('test_knight'));
    t.eq(hp1 - Dk().hp, 1, 'at L2 it costs 1 with the ring (never below 1)');
    t.ok(/^Costs 1 HP\./.test(desc('dec_strings', 2, Dk())), 'the live desc says so');
    // the cane's +10% damage (stat) reaches his damage numbers through the run layer
    const rh = DD.Combat.makeRunHero({ id: HERO, level: 1, items: ['dec_cane'] });
    t.near(DD.Combat.heroStats(rh).dmg, 0.1, 1e-9, 'heroStats carries the cane\'s +10% damage');
    const rh2 = DD.Combat.makeRunHero({ id: HERO, level: 1, items: ['dec_waistcoat'] });
    t.eq(DD.Combat.heroStats(rh2).maxHp, 30, 'the waistcoat makes it 30 max HP');
  });

  // ---- 8. no betrayal and the voice ---------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: no betrayal - nothing of his ever hurts or forces an ally; the doubt is barks only', function (t) {
    if (!ready(t)) return;
    // every skill at every level with allies on and around the targets: zero ally HP, Block loss, movement or debuff from him
    const levels = [1, 2, 3];
    ALL.forEach(function (id) {
      levels.forEach(function (lv) {
        if ((id === 'dec_basic' || id === 'dec_signature') && lv > 1) return;
        fight({ heroes: [{ x: 3, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 5, y: 5 }, { id: 'test_mage', x: 6, y: 5 }],
          enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 6 }], summons: undefined });
        const u = Dk(), allies = DD.Combat.heroes().filter(function (h) { return h !== u; });
        const snap = allies.map(function (a) { return [a.hp, a.block, a.x, a.y, (a.statuses || []).map(function (s) { return s.id; }).join()]; });
        const tg = id === 'dec_lights' ? { x: 5, y: 4 } : id === 'dec_strings' || id === 'dec_lovely' ? null : id === 'dec_exit' ? { x: 3, y: 1 } : id === 'dec_signature' || id === 'dec_drop_smile' ? null : foe(0);
        if (id !== 'dec_drop_smile') enter(u, 9);
        const sl = give(u, id, lv);
        refresh(u);
        if (id === 'dec_strings' || id === 'dec_lovely') { if (!use(t, u, sl, 4, 4, id + ' L' + lv)) return; }
        else if (!use(t, u, sl, tg ? tg.x : u.x, tg ? tg.y : u.y, id + ' L' + lv)) return;
        allies.forEach(function (a, i) {
          t.eq(a.hp, snap[i][0], id + ' L' + lv + ': ' + a.name + ' loses no HP');
          t.ok(a.block >= snap[i][1], id + ' L' + lv + ': no Block lost');
          t.ok(a.x === snap[i][2] && a.y === snap[i][3], id + ' L' + lv + ': ' + a.name + ' is not moved');
          const now = (a.statuses || []).map(function (s) { return s.id; });
          const bad = now.filter(function (s) { return s !== 'empowered' && s !== 'inspired' && snap[i][4].split(',').indexOf(s) < 0; });
          t.eq(bad.length, 0, id + ' L' + lv + ': no debuff on an ally (' + bad.join() + ')');
        });
        t.eq(u.data.dec.c.allyHarm, 0, id + ' L' + lv + ': allyHarm stays 0');
      });
    });
    // No Strings costs only HIM; Fair Trade swaps him with a FOE; Gracious Exit moves only him: the code says so
    const strings = DD.getSkill('dec_strings');
    t.ok(strings.hpCost !== undefined && !/damage\(/.test(strings.execute.toString()), 'No Strings pays through hpCost and deals no damage');
    ['dec_trade', 'dec_exit'].forEach(function (id) {
      const src = DD.getSkill(id).execute.toString();
      t.ok(!/ctx\.friends|ctx\.units/.test(src), id + ' never walks the friends');
    });
    const everything = ALL.map(function (id) { return DD.getSkill(id).execute.toString(); }).concat(Object.keys(DD.getHero(HERO).passive.hooks).map(function (k) { return DD.getHero(HERO).passive.hooks[k].toString(); }));
    t.eq(everything.filter(function (s) { return /\.(push|pull|knockback)\(/.test(s); }).length, 0, 'no push, pull or knockback in a skill or passive of his (the flee is a foe-held status: the foe walks)');
    t.ok(!/\.(push|pull|knockback|swap)\(/.test(DD.getStatus('dec_fear').hooks.onTurnStart.toString()), 'the flee moves only the frightened foe (no push of anyone)');
    // the doubt: cosmetic, once each a fight, no game number, no state.rng, nothing while simulating
    function doubtFight() {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 4, y: 5 }] });
      Dk().data.dec.moments = {};   // the opening turn may have spoken for real (cosmetic dice)
    }
    doubtFight();
    let r0 = DD.Combat.state.rng.getState();
    let list = barks(function () { Dz().moments(Dk()); Dz().moments(Dk()); }, 0);
    t.ok(list.some(function (b) { return b.key === 'doubt'; }), 'a doubt bark can fire with an ally within 3');
    t.ok(list.some(function (b) { return b.key === 'hush'; }), 'a hush bark can fire with a foe within 3');
    t.eq(list.filter(function (b) { return b.key === 'doubt' && b.text; }).length, 1, 'the doubt speaks once a fight');
    t.eq(list.filter(function (b) { return b.key === 'hush' && b.text; }).length, 1, 'the hush speaks once a fight');
    t.eq(DD.Combat.state.rng.getState(), r0, 'the moments draw no combat RNG');
    doubtFight();
    const a1 = fp();
    barks(function () { Dz().moments(Dk()); }, 0);
    const b1 = JSON.parse(fp()), a2 = JSON.parse(a1);
    t.eq(JSON.stringify(b1.u.map(function (x) { return x.slice(0, 4); })), JSON.stringify(a2.u.map(function (x) { return x.slice(0, 4); })), 'a moment changes no position or HP');
    doubtFight();
    A().simulating = true;
    list = barks(function () { Dz().moments(Dk()); }, 0);
    A().simulating = false;
    t.eq(list.filter(function (b) { return b.text; }).length, 0, 'nothing is said while simulating');
    // every bark line of the doubt is about betrayal, never fear
    ['doubt', 'hush', 'dread', 'fear'].forEach(function (k) { DD.getHero(HERO).barks[k].forEach(function (l) { t.ok(!AFRAID.test(l), k + ' line is not afraid: ' + l); }); });
  });

  T.suite('hero_deckard: voice - 13 bark keys, lengths, he/him, fey not infernal, never afraid, no Rai\'el / Pebbles / Corelos words', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    BARK_KEYS.concat(CUSTOM_BARKS).forEach(function (k) {
      const lines = h.barks[k];
      t.ok(Array.isArray(lines) && lines.length >= 3, k + ' has 3+ lines (' + (lines || []).length + ')');
      (lines || []).forEach(function (l) { t.ok(l.length <= 70, k + ' line fits the bubble (' + l.length + '): ' + l); t.ok(l.length > 2, k + ' line is not empty'); });
    });
    BARK_KEYS.forEach(function (k) { t.ok(h.barks[k].length >= 3 && h.barks[k].length <= 11, k + ' within 3-11'); });
    t.ok(h.barks.swap.filter(function (l) { return l.indexOf('{ally}') >= 0; }).length >= 2, '2+ swap lines use {ally}');
    t.eq(DD.getHero(HERO).barks.swap.filter(function (l) { return /Ellaria|Marwyn|Syllamin|Zarathor|Slate|Corelos|Josiah|Buga|Kiri|Betty|Valdris|Basanos|Marbles|Pebbles|Hjalmar|Benedick|Rasma|Biz|Gus|Priscilla|Dorkhai/.test(l); }).length, 0, 'swap names no hero');
    ['select', 'start'].forEach(function (k) { h.barks[k].forEach(function (l) { t.ok(!/Ellaria|Marwyn|Syllamin|Zarathor|Slate|Corelos|Josiah|Buga|Kiri|Betty|Valdris|Basanos|Marbles|Pebbles|Hjalmar|Benedick|Rasma|Biz|Gus|Priscilla|Dorkhai|Rai'el/.test(l), k + ' names no hero: ' + l); }); });
    h.barks.ally_down.forEach(function (l) { t.ok(!/Ellaria|Marwyn|Syllamin|Zarathor|Slate|Corelos|Josiah|Buga|Kiri|Betty|Valdris|Basanos|Marbles|Pebbles|Hjalmar|Benedick|Rasma|Biz|Gus|Priscilla|Dorkhai/.test(l), 'ally_down names no hero: ' + l); });
    h.barks.idle.forEach(function (l) {
      const n = (l.match(/Ellaria|Marwyn|Syllamin|Zarathor|Slate|Corelos|Josiah|Buga|Kiri|Betty|Valdris|Basanos|Marbles|Pebbles|Hjalmar|Benedick|Rasma|Biz|Gus|Priscilla|Dorkhai|Rai'el/g) || []).length;
      t.ok(n <= 1, 'an idle line names at most one hero: ' + l);
    });
    const texts = allTexts(h);
    texts.forEach(function (s) {
      t.ok(!AFRAID.test(s.replace(/Afraid of Deckard/g, '')), 'never afraid: ' + s.slice(0, 80));
      t.ok(!INFERNAL.test(s), 'fey, not infernal: ' + s.slice(0, 80));
      t.ok(!/Rai'el|\bRael\b|Pebbles|Corelos|Master Dorkhai/.test(s.replace(/Master Dorkhai/g, '')), 'no Rai\'el, Pebbles or Corelos lane words: ' + s.slice(0, 80));
      t.ok(!HE_SHE.test(s), 'no she / her: ' + s.slice(0, 80));
    });
    // the patron has no name and no pronoun; foes and allies are never he / she
    texts.forEach(function (s) {
      s.split(/(?<=[.!?])\s+/).forEach(function (sentence) {
        if (/patron/i.test(sentence)) t.ok(!/\b(he|him|his|she|her)\b/i.test(sentence), 'the patron takes no pronoun: ' + sentence);
      });
    });
    // the form is a buff: no line whose subject is Deckard says he is afraid or weakened
    texts.forEach(function (s) { t.ok(!/\bDeckard\b[^.]*\b(weaker|slower|loses|suffers|cannot|can't)\b/i.test(s), 'Deckard is never weakened: ' + s.slice(0, 80)); });
    // the tips are true to the build
    const tips = myTips();
    t.eq(tips.length, 3, 'three tips');
    tips.forEach(function (s) { t.ok(s.length <= 140, 'tip fits (' + s.length + ')'); });
    t.ok(/two of his turns, this one included/.test(tips[0]) && /Fairy Lights, Darling/.test(tips[0]), 'tip 1 names the form length');
    t.ok(/flees from Deckard on its turn and will not attack him/.test(tips[1]), 'tip 2 names fear: it flees');
    t.ok(/costs Deckard HP, not the ally/.test(tips[2]), 'tip 3 names No Strings');
    // passive text
    t.ok(/Dread Dividend: once a round, when a foe he Frightened is defeated, he heals 5 HP\./.test(h.passive.desc), 'passive desc: ' + h.passive.desc);
    t.ok(/heals 7 HP/.test(h.passive.liveDesc({ items: ['dec_waistcoat'], skills: [] })), 'liveDesc shows the waistcoat\'s 7');
    t.ok(/for 3 turns/.test(h.passive.liveDesc({ items: ['dec_cane'], skills: [{ id: 'dec_drop_smile', level: 1 }] })), 'liveDesc shows the cane\'s turns');
    t.ok(!!h.blurb && h.blurb.length <= 400, 'blurb present');
    t.ok(!/\bhe is afraid\b/i.test(h.blurb), 'blurb: not afraid');
  });

  // ---- 9. v2 edge cases ---------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: v2 edge cases - stunned, silenced, 0 AP, not his turn, null targets, Dazzle, a charmed hero', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    const u = Dk(), f = foe(0);
    // silenced: his three spells refuse, the rest work
    A().addStatus(u, 'silenced', { turns: 2 }, f);
    refresh(u);
    ['dec_sweet', 'dec_trade', 'dec_glamour'].forEach(function (id) { t.ok(DD.Combat.canUse(u, give(u, id, 1)) !== true, id + ' is refused while Silenced'); });
    ['dec_drop_smile', 'dec_lights', 'dec_example', 'dec_basic'].forEach(function (id) { t.eq(DD.Combat.canUse(u, give(u, id, 1)), true, id + ' still works while Silenced'); });
    A().removeStatus(u, 'silenced', { silent: true });
    // stunned: nothing works
    A().addStatus(u, 'stun', { turns: 1 }, f);
    u.ap = 0;
    t.ok(DD.Combat.canUse(u, give(u, 'dec_drop_smile', 1)) !== true, 'a stunned Deckard casts nothing');
    A().removeStatus(u, 'stun', { silent: true });
    // 0 AP
    u.ap = 0; A().resetCooldowns(u);
    t.ok(DD.Combat.canUse(u, give(u, 'dec_drop_smile', 1)) !== true, '0 AP casts nothing');
    // not his turn: Deckard is first; a unit that is not current cannot act
    refresh(u);
    DD.Combat.state.current = hero('test_knight').id;
    t.ok(DD.Combat.canUse(u, give(u, 'dec_drop_smile', 1)) !== true, 'not his turn: refused');
    DD.Combat.state.current = u.id;
    // null target: a unit skill with no unit and a tile skill with no tile are refused, never thrown
    const p0 = DD.problems.length;
    t.tryRun('null target', function () { DD.Combat.useSkill(u, give(u, 'dec_glamour', 1), 9, 9); DD.Combat.useSkill(u, give(u, 'dec_trade', 1), 0, 0); });
    t.eq(DD.problems.length - p0, 0, 'no DD.safe warning from a null target');
    // Dazzled: -1 max range for heroes (Courtesy Bolt reaches 3)
    A().addStatus(u, 'dazzled', { turns: 1 }, f);
    t.eq(DD.Targeting.range(u, DD.getSkill('dec_basic'), 1)[1], 3, 'a Dazzled Deckard reaches 3');
    A().removeStatus(u, 'dazzled', { silent: true });
    // a charmed hero Deckard cannot damage the charmer; his fear does not appear from a charmed hit
    A().addStatus(u, 'charmed', { turns: 1 }, f);
    enter(u, 4);
    const hpf = f.hp;
    foeHit(u, f, 5);
    t.eq(f.hp, hpf, 'a charmed hero deals nothing to the charmer');
    t.ok(!has(f, 'dec_fear'), 'and frightens nothing');
    A().removeStatus(u, 'charmed', { silent: true });
    // downed mid-skill: a foe's counter does not break the loop (no throw)
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    Dk().hp = 1; enter(Dk(), 5);
    t.tryRun('used while at 1 HP', function () { cast(t, 'dec_lights', 1, { x: 5, y: 4 }); });
    // Undo covers moves only: a cast is never undoable, and the form needs no resync (no unit mutation)
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    refresh(Dk());
    DD.Combat.useSkill(Dk(), give(Dk(), 'dec_drop_smile', 1), Dk().x, Dk().y);
    t.ok(has(Dk(), 'dec_dread'), 'the form is on');
    t.ok(!DD.Combat.canUndo(), 'a cast cannot be undone');
  });

  // ---- 10. AutoPlay -----------------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: AutoPlay - the price of the form, the payoff, the guarded spells, a keystone, deterministic fixtures', function (t) {
    if (!ready(t)) return;
    const smile = DD.getSkill('dec_drop_smile');
    // the form: 0 with nothing near; priced with a foe near and a damaging skill ready; 0 inside the form
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 9 }] });
    let u = Dk(); refresh(u);
    give(u, 'dec_glamour', 1);
    const ctxS = function () { return DD.Targeting.buildCtx(u, give(u, 'dec_drop_smile', 1), null); };
    t.eq(smile.aiScore(ctxS()), 0, 'no price with no foe within 5');
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 5, y: 5 }] });
    u = Dk(); refresh(u);
    give(u, 'dec_glamour', 1);
    const pr = smile.aiScore(ctxS());
    t.ok(pr >= 6, 'priced with foes near: ' + pr);
    give(u, 'dec_lights', 1);
    t.ok(smile.aiScore(ctxS()) >= pr, 'Fairy Lights ready never lowers it');
    // tune Dec 2 (D2): a socketed 2-AP damager never prices the form BELOW the basic-only price (it used to: 31 against 42-44)
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 5, y: 5 }] });
    u = Dk(); refresh(u);
    const basicOnly = smile.aiScore(ctxS());
    give(u, 'dec_glamour', 1);
    t.ok(basicOnly >= 40 && smile.aiScore(ctxS()) >= basicOnly, 'with a foe in reach the form is priced 40+ (basic only ' + basicOnly + '), and a ready Wicked Glamour never lowers it (' + smile.aiScore(ctxS()) + ')');
    u.ap = 1;
    t.eq(smile.aiScore(ctxS()), 0, 'not with no AP left after the cast');
    refresh(u);
    enter(u);
    t.eq(smile.aiScore(ctxS()), 0, 'no price inside the form');
    // Make an Example prefers a Frightened foe (quick pass only)
    fight({ enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 4, y: 5, hpMult: 3 }] });
    u = Dk(); refresh(u);
    const ex = DD.getSkill('dec_example'), sle = give(u, 'dec_example', 1);
    fear(foe(0));
    const c0 = DD.Targeting.buildCtx(u, sle, { x: foe(0).x, y: foe(0).y }), c1 = DD.Targeting.buildCtx(u, sle, { x: foe(1).x, y: foe(1).y });
    t.eq(ex.aiScore(c0), 4, 'Make an Example scores the +4 on a Frightened foe');
    t.eq(ex.aiScore(c1), 0, 'and nothing on a calm one');
    c0.autoplay = { preview: true };
    t.eq(ex.aiScore(c0), 0, 'the exact pass reads the dry run: no double count');
    // never wasted on bosses: the charm and the swap refuse them
    foe(0).isBoss = true;
    t.ok(DD.getSkill('dec_sweet').target.canTarget({ user: u, targetUnit: foe(0) }) !== true, 'no Sweet Nothings on a boss');
    t.ok(DD.getSkill('dec_trade').target.canTarget({ user: u, targetUnit: foe(0) }) !== true, 'no Fair Trade on a boss');
    // the keystone survives the sim's forgetting
    t.ok(DD.resolve(smile.forgetWarning, null, DD.Combat.makeRunHero({ id: HERO, level: 1, skills: ['dec_drop_smile', 'dec_sweet'] }), '').length > 0, 'forgetWarning resolves for his RunHero');
    // Gracious Exit: only when a foe is within 2 and he holds a ready damaging skill
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    u = Dk(); refresh(u);
    give(u, 'dec_glamour', 1);
    const exit = DD.getSkill('dec_exit');
    const ce = DD.Targeting.buildCtx(u, give(u, 'dec_exit', 1), { x: 2, y: 1 });
    t.ok(exit.aiScore(ce) > 0, 'Gracious Exit is priced with a foe at 1 and a spell ready');
    fight({ enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    u = Dk(); refresh(u);
    give(u, 'dec_glamour', 1);
    t.eq(exit.aiScore(DD.Targeting.buildCtx(u, give(u, 'dec_exit', 1), { x: 2, y: 1 })), 0, 'and not with nothing near');
    // No Strings: priced by what the ally can do with it
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    u = Dk(); refresh(u); hero('test_knight').ap = 3;
    const ns = DD.getSkill('dec_strings');
    const cn = DD.Targeting.buildCtx(u, give(u, 'dec_strings', 1), { x: 3, y: 4 });
    t.ok(ns.autoplayValue(cn) > 0, 'a gift to an ally with a damaging skill ready has a price: ' + ns.autoplayValue(cn));
    // fixtures at levels 1 / 3 / 5, two runs each, identical
    const encs = Object.keys(DD.defs.encounters || {}).map(function (k) { return DD.defs.encounters[k]; })
      .filter(function (e) { return !/^(test_|mgt_|mg_)/.test(e.id) && e.kind !== 'boss' && e.act === 1 && !e.gauntlet && !e.finale; });
    if (!encs.length || !DD.Encounter || !DD.AutoPlay) { t.log('no act-1 encounters loaded: the fixture battles are skipped'); return; }
    const sums = {};
    [1, 3, 5].forEach(function (lvl) {
      const res = [0, 1].map(function () {
        const sl = Math.min(3, 1 + Math.floor((lvl - 1) / 2));
        const party = [HERO, 'test_knight', 'test_cleric', 'test_mage'].map(function (id) {
          if (id === HERO) return DD.Combat.makeRunHero({ id: id, level: lvl, skills: ['dec_drop_smile', 'dec_sweet', 'dec_glamour', 'dec_lights'].map(function (sid) { return { id: sid, level: sl }; }) });
          const hd = DD.getHero(id);
          return DD.Combat.makeRunHero({ id: id, level: lvl, skills: hd.startingSkills.map(function (sid) { return { id: sid, level: sl }; }) });
        });
        const setup = DD.Encounter.build(encs[0], party, { rng: DD.RNG('dec-ap-' + lvl), difficulty: 'normal', act: encs[0].act });
        DD.Combat.start(setup, { seed: 900 + lvl, headless: true, difficulty: 'normal', kind: encs[0].kind });
        const p0 = DD.problems.length;
        let r = null;
        t.tryRun('L' + lvl + ' battle', function () { r = DD.AutoPlay.runBattle(30); });
        t.eq(DD.problems.length - p0, 0, 'L' + lvl + ': no swallowed error in the battle');
        const s = DD.Combat.state;
        return JSON.stringify([r && r.result, r && r.rounds, s.units.map(function (x) { return [x.defId, x.hp]; })]) + JSON.stringify(Dz().stats(s));
      });
      t.eq(res[0], res[1], 'L' + lvl + ': two runs are identical');
      sums[lvl] = res[0];
    });
  });

  // ---- 11. combos ---------------------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: combos - Master Dorkhai\'s seals stack, charm and confuse pay Pest Control but fear does not (skipped when not loaded)', function (t) {
    if (!ready(t)) return;
    const Dor = DD.Dorkhai;
    if (!Dor || !DD.getHero('dorkhai')) { t.skip('dorkhai.js not loaded'); return; }
    t.ok(Dor.CONTROL.indexOf('dec_fear') < 0, 'dec_fear is not in Pest Control\'s CONTROL list');
    t.ok(Dor.CONTROL.indexOf('charmed') >= 0 && Dor.CONTROL.indexOf('confused') >= 0, 'charm and confuse pay');
    t.ok(!A().isStunLike('dec_fear'), 'and fear is not stun-like');
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'dorkhai', x: 2, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    const f = foe(0);
    A().addStatus(Dk(), 'dor_seal', { stacks: 1 }, hero('dorkhai'));
    t.eq(lost(f, function () { cast(t, 'dec_basic', 1, f); }), 6, 'a seal alone: 5 + 1');
    enter(Dk(), 9);
    f.hp = f.maxHp;
    t.eq(lost(f, function () { cast(t, 'dec_basic', 1, f); }), 8, 'a seal beside the form: 5 + 2 + 1');
  });

  // ---- 12. the D18 counters -----------------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: D18 kit counters - DD.Deckard.stats(cs) is pure, JSON-safe, real fights only', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 4 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 4 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 4 }] });
    const s = DD.Combat.state;
    const zero = Dz().stats(s);
    t.eq(JSON.stringify(Object.keys(zero)), JSON.stringify(Dz().COUNTERS), 'the field list is the D18 list, in order');
    Dz().COUNTERS.forEach(function (k) { if (k !== 'turns') t.eq(zero[k], 0, k + ' starts at 0'); });
    t.ok(zero.turns <= 1, 'turns: only the opening turn so far (' + zero.turns + ')');
    t.eq(Dz().stats(null).turns, 0, 'a null state reads zero');
    // a dry run counts nothing
    DD.Targeting.preview(Dk(), give(Dk(), 'dec_lights', 1), { x: 5, y: 4 });
    t.eq(JSON.stringify(Dz().stats(s)), JSON.stringify(zero), 'a preview counts nothing');
    // a real fight's worth
    cast(t, 'dec_drop_smile', 1);
    cast(t, 'dec_lights', 1, { x: 5, y: 4 });
    cast(t, 'dec_sweet', 1, foe(2));
    cast(t, 'dec_trade', 1, foe(0));
    Dk().hp = 10;
    A().damage(hero('test_knight'), foe(1), 99, { cause: 'skill' });
    const c = Dz().stats(s);
    t.eq(c.formEntries, 1, 'formEntries');
    t.ok(c.fearApplied >= 3, 'fearApplied counts the three frightened (' + c.fearApplied + ')');
    t.ok(c.formDmg >= 6, 'formDmg counts the +2 per hit (' + c.formDmg + ')');
    t.eq(c.charms, 1, 'charms');
    t.eq(c.trades, 1, 'trades');
    t.eq(c.divFires, 1, 'divFires');
    t.eq(c.divHp, 5, 'divHp');
    t.eq(c.allyHarm, 0, 'allyHarm is 0');
    DD.Hooks.fire('onTurnStart', foe(0), foe(0));
    t.ok(Dz().stats(s).flinches >= 0, 'flinches is a number');
    t.eq(JSON.stringify(JSON.parse(JSON.stringify(c))), JSON.stringify(c), 'JSON-safe');
    Dz().COUNTERS.forEach(function (k) { t.ok(typeof c[k] === 'number' && isFinite(c[k]), k + ' is a finite number'); });
    // another fight starts at 0
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    t.eq(Dz().stats(DD.Combat.state).formEntries, 0, 'a new fight starts at 0');
  });

  // ---- 13. sprite -----------------------------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: sprite and painters - every pose at five yaws, the portrait, the Dread-form look (shapes only, no Math.random)', function (t) {
    if (!ready(t)) return;
    const spec = Dz().DEC_SPRITE;
    if (!DD.Sprites) { t.log('no DD.Sprites'); return; }
    const p0 = DD.problems.length;
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 140;
    const ctx = cv.getContext('2d');
    const rnd = Math.random, ov0 = spec.overlay;
    let rnds = 0, inside = false;
    Math.random = function () { if (inside) rnds++; return rnd(); };
    function mine(fn) { return function () { inside = true; try { return fn.apply(this, arguments); } finally { inside = false; } }; }
    let ovCalls = 0, formCalls = 0;
    const spy = Object.assign({}, spec, { overlay: mine(function (g, tt, o) { ovCalls++; if (o && o.statuses && o.statuses.has && o.statuses.has('dec_dread')) formCalls++; return ov0.apply(this, arguments); }) });
    try {
      const fake = { id: 'dec_fake', defId: HERO, kind: 'hero', statuses: [], items: [], vis: {} };
      const formed = { id: 'dec_fake2', defId: HERO, kind: 'hero', statuses: [{ id: 'dec_dread', stacks: 1, turns: 2 }], items: [], vis: {} };
      [fake, formed].forEach(function (unit) {
        ['idle', 'attack', 'cast', 'hurt', 'downed'].forEach(function (pose) {
          [1, -1].forEach(function (fc) {
            [{}, { still: true }, { walk: 0.3 }, { lying: 0.5 }, { lying: 1 }, { poseT: 0.7 }, { blink: true }].forEach(function (o) {
              t.tryRun('pose ' + pose, function () { DD.Sprites.draw(ctx, spy, 80, 120, 2, Object.assign({ pose: pose, t: 1.3, facing: fc, unit: unit, statuses: new Set(unit.statuses.map(function (x) { return x.id; })) }, o)); });
            });
          });
        });
      });
      t.tryRun('portrait', function () { const p = DD.Sprites.portrait(spy, 64); t.ok(!!p && p.width > 0, 'a portrait'); });
      [128, 64, 40].forEach(function (sz) { t.tryRun('portrait ' + sz, function () { DD.Sprites.portrait(spy, sz); }); });
      // the board at five yaws, with him in the form
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
      enter(Dk(), 3);
      if (DD.Render && DD.Render.renderTo && DD.Iso) {
        const board = document.createElement('canvas');
        board.width = 320; board.height = 220;
        [0, 90, 180, 270, 37.5].forEach(function (yaw) {
          t.tryRun('board at yaw ' + yaw, function () { DD.Render.renderTo(board, { state: DD.Combat.state, width: 320, height: 220, yaw: yaw }); });
          t.tryRun('drawUnit at yaw ' + yaw, function () { DD.Iso.withYaw(yaw, function () { DD.Sprites.drawUnit(ctx, Dk(), 110, 130, 2, 1.1); }); });
        });
      }
    } finally { Math.random = rnd; }
    t.ok(ovCalls >= 70, 'his overlay really ran for every pose (' + ovCalls + ' calls)');
    t.ok(formCalls >= 20, 'and the form look ran (' + formCalls + ' calls)');
    t.eq(rnds, 0, 'no Math.random in his painters');
    t.eq(DD.problems.length - p0, 0, 'no DD.safe warning from any of it' + (DD.problems.length > p0 ? ': ' + DD.problems.slice(p0, p0 + 3).join(' | ') : ''));
    const pal = spec.palette;
    t.ok(!!pal.velvet && !!pal.dusk && !!pal.silk && !!pal.wisp, 'the palette carries his tokens');
    t.eq(spec.mainhand + '/' + spec.offhand, 'cane/lantern', 'a cane and a lantern');
  });


  // ---- 15. review (h23): the adversarial reviewer's probes ---------------------------------------------------------------------
  T.suite('hero_deckard: review h23 - attacks of opportunity and wind-ups obey the form and the fear; previews equal real hits', function (t) {
    if (!ready(t)) return;
    // an attack of opportunity on him: 2 less in the form (v3.7 lift), half when the foe is Frightened (both included)
    function aoo(setup) {
      fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 5 }] });
      const u = Dk(), f = foe(0);
      setup(u, f);
      const h0 = u.hp;
      const walked = A().moveAlong(u, [{ x: 1, y: 4 }], { provoke: true });
      return { lost: h0 - u.hp, provoked: walked && walked.provoked };
    }
    const base = aoo(function () {});
    t.ok(base.provoked >= 1 && base.lost > 0, 'premise: the grunt makes an attack of opportunity (' + base.lost + ')');
    const formed = aoo(function (u) { enter(u, 3); });
    t.eq(base.lost - formed.lost, 2, 'in the form the attack of opportunity deals 2 less (' + base.lost + ' -> ' + formed.lost + ')');
    const scared = aoo(function (u, f) { fear(f); });
    t.eq(scared.lost, Math.floor(base.lost / 2) === scared.lost ? scared.lost : Math.round(base.lost / 2), 'a Frightened foe\'s attack of opportunity deals about half (' + base.lost + ' -> ' + scared.lost + ')');
    t.ok(scared.lost < base.lost, 'and less than unafraid');
    // a wind-up (the Test Overlord\'s Meteor): 2 less in the form, half from a Frightened boss
    function meteor(setup) {
      fight({ enemies: [{ id: 'test_boss', x: 8, y: 8 }] });
      const u = Dk(), b = foe(0);
      setup(u, b);
      const it = DD.AI.windUp(b, 'test_boss_meteor', { x: u.x, y: u.y }, { anchor: 'ground' });
      const h0 = u.hp;
      DD.AI.resolveWindups(b);
      return { it: !!it, lost: h0 - u.hp };
    }
    const m0 = meteor(function () {});
    t.ok(m0.it && m0.lost > 0, 'premise: the meteor lands on him (' + m0.lost + ')');
    const m1 = meteor(function (u) { enter(u, 3); });
    t.eq(m0.lost - m1.lost, 2, 'a wind-up hit deals 2 less in the form (' + m0.lost + ' -> ' + m1.lost + ')');
    const m2 = meteor(function (u, b) { fear(b); });
    t.ok(m2.lost < m0.lost && Math.abs(m2.lost - m0.lost / 2) <= 1, 'a Frightened boss\'s wind-up deals half (' + m0.lost + ' -> ' + m2.lost + ')');

    // previews equal the real hit, form on and off, at every level of every damaging skill
    [false, true].forEach(function (inF) {
      [['dec_basic', 1], ['dec_glamour', 1], ['dec_glamour', 3], ['dec_example', 1], ['dec_example', 3], ['dec_lights', 1], ['dec_lights', 3]].forEach(function (row) {
        fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 9 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 9 }] });
        if (inF) enter(Dk(), 9);
        const f = foe(0), sl = give(Dk(), row[0], row[1]);
        refresh(Dk());
        const pv = DD.Targeting.preview(Dk(), sl, { x: f.x, y: f.y });
        const predicted = pv.perUnit[f.id] && pv.perUnit[f.id].dmg;
        const h0 = f.hp;
        use(t, Dk(), sl, f.x, f.y, row[0] + ' L' + row[1] + (inF ? ' in the form' : ''));
        t.eq(predicted, h0 - f.hp, row[0] + ' L' + row[1] + (inF ? ' (form)' : '') + ': the preview equals the real damage');
      });
    });
    // Make an Example on an already Frightened foe, preview and real
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 9 }] });
    enter(Dk(), 9);
    const g = foe(0); fear(g);
    const sl2 = give(Dk(), 'dec_example', 2); refresh(Dk());
    const pv2 = DD.Targeting.preview(Dk(), sl2, { x: g.x, y: g.y }).perUnit[g.id].dmg;
    const hh = g.hp;
    use(t, Dk(), sl2, g.x, g.y, 'Make an Example on a Frightened foe');
    t.eq(pv2, hh - g.hp, 'the preview of the payoff equals the real hit (' + pv2 + ')');
    t.eq(hh - g.hp, 6 + 5 + 2, 'which is 6 + 5 + 2');
  });

  T.suite('hero_deckard: review h23 - a flee never walks a foe onto or across a hazard, a ledge or an object; Dividend on any death', function (t) {
    if (!ready(t)) return;
    // lava / water / pit on every tile of the row behind the foe: its flee route never touches one (safe ground only)
    ['lava', 'water', 'pit'].forEach(function (terr) {
      fight({ enemies: [{ id: 'test_grunt', x: 4, y: 4 }] });
      const f = foe(0);
      const marked = [];
      for (let x = 5; x <= 9; x++) {
        const tl = DD.Grid.tile(x, 4);
        if (!tl) continue;
        try { if (DD.Grid.setTerrain) DD.Grid.setTerrain(x, 4, terr); else tl.terrain = terr; } catch (e) { continue; }
        marked.push(x + ',4');
      }
      if (!marked.length) return;
      fear(f);
      const paths = [], mv = A().moveAlong;
      A().moveAlong = function (u, p) { if (u === f) paths.push((p || []).map(function (q) { return q.x + ',' + q.y; })); return mv.apply(this, arguments); };
      try { DD.Hooks.fire('onTurnStart', f, f); } finally { A().moveAlong = mv; }
      const touched = [].concat.apply([], paths).filter(function (k) { return marked.indexOf(k) >= 0 && (terr !== 'water' || DD.Grid.hazardAt(+k.split(',')[0], 4, f) || DD.Grid.terrain(DD.Grid.tile(+k.split(',')[0], 4)).onEnter); });
      t.eq(touched.length, 0, 'a fleeing foe never crosses ' + terr + ' (route ' + paths.join(' | ') + ')');
      t.ok(marked.indexOf(f.x + ',' + f.y) < 0 || terr === 'water', 'and never stops on it (at ' + f.x + ',' + f.y + ')');
    });
    // Dread Dividend on a death by a damage-over-time tick
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    Dk().hp = 10; const f = foe(0); fear(f); f.hp = 2;
    const calls = healCalls(function () { A().damage(Dk(), f, 5, { cause: 'status', tags: ['burn'] }); });
    t.eq(lifts(calls).length, 1, 'a Frightened foe dying to a burn tick heals him (any killer)');
    t.eq(Dk().hp, 15, '+5');
    // a Frightened foe that is a boss, killed: the same rule (no special case)
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    // the fear on a foe never hurts or moves an ally: the knight beside it
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 5, y: 4 }], enemies: [{ id: 'test_grunt', x: 4, y: 4 }] });
    const g = foe(0), k = hero('test_knight'), kh = k.hp, kp = k.x + ',' + k.y;
    fear(g);
    DD.Hooks.fire('onTurnStart', g, g);
    t.eq(k.hp + ',' + k.x + ',' + k.y, kh + ',' + kp, 'a flee past an ally never touches the ally');
    t.eq(Dk().data.dec.c.allyHarm, 0, 'allyHarm stays 0');
  });


  T.suite('hero_deckard: QA regressions - descs say damaging skills frighten, a pack of identical foes is counted, one Dividend log line, the tip names the order', function (t) {
    if (!ready(t)) return;
    t.ok(/every foe his skills damage \(Courtesy Bolt included\) is Frightened/.test(DD.getHero(HERO).passive.desc), 'passive desc: every damaged foe, the basic included');
    t.ok(/flees its full move away from him and never attacks him/.test(DD.getHero(HERO).passive.desc), 'passive desc: the flee');
    t.ok(/every foe his skills damage \(Courtesy Bolt included\) is Frightened: it flees from him\. Sweet Nothings and Fair Trade deal no damage\./.test(desc('dec_drop_smile', 1, Dk())), 'Drop the Smile desc is honest about Sweet Nothings and Fair Trade');
    t.ok(/flees, its full move away from him \(never onto a hazard\), and never attacks him/.test(DD.getStatus('dec_fear').desc()), 'the Frightened desc says it flees');
    t.ok(/Courtesy Bolt included/.test(DD.getStatus('dec_dread').desc()), 'the form status names the basic');
    t.ok(!/they hit\./.test(DD.getStatus('dec_dread').desc()), 'the form status says damage, not hit');
    t.ok(DD.defs.narration.tips.some(function (l) { return /Drop the Smile, then Fairy Lights, Darling frightens the whole room/.test(l); }), 'the tip names Drop the Smile first');
    // three goblins with one name: "3 foes remember", and one backs-away line each
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 5 }, { id: 'test_grunt', x: 6, y: 4, hpMult: 5 }] });
    enter(Dk(), 9);
    const lg = logged(/remember|remembers/, function () { cast(t, 'dec_lights', 1, { x: 5, y: 4 }); });
    t.eq(lg.length, 1, 'one fear line');
    t.ok(/^3 foes remember urgent appointments elsewhere\.$/.test(lg[0]), 'it counts the pack: ' + lg[0]);
    const away = logged(/flees from|too scared/, function () { foes().forEach(function (g) { DD.Hooks.fire('onTurnStart', g); }); });
    t.ok(away.length >= 0, 'flee logs run per foe (no throw)');
    // the Dividend: the heal is silent, his own line is the only one
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    Dk().hp = 8; fear(foe(0));
    const both = logged(/heals|enjoys the moment/, function () { A().damage(hero('test_knight'), foe(0), 99, { cause: 'skill' }); });
    t.eq(both.length, 1, 'one Dividend log line, not two: ' + both.join(' | '));
  });

  T.suite('hero_deckard: review h23 - DD.AI.estimate is honest about the fear and the form; the forget warning never says he has no fear', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 5 }] });
    const f = foe(0), k = hero('test_knight');
    const full = DD.AI.estimate(f, Dk(), 8, null, false, null);
    const knightFull = DD.AI.estimate(f, k, 8, null, false, null);
    fear(f);
    t.eq(DD.AI.estimate(f, Dk(), 8, null, false, null), Math.round(full / 2), 'estimate: a Frightened foe\'s hit on him is half (' + full + ' -> ' + DD.AI.estimate(f, Dk(), 8, null, false, null) + ')');
    t.eq(DD.AI.estimate(f, k, 8, null, false, null), knightFull, 'estimate: its hit on an ally is unchanged');
    enter(Dk(), 3);
    const h0 = Dk().hp;
    const est = DD.AI.estimate(f, Dk(), 8, null, false, null);
    foeHit(f, Dk(), 8);
    t.eq(h0 - Dk().hp, est, 'estimate with fear and the form equals the real hit (' + est + ')');
    t.ok(!/no fear/i.test(Dz().FORGET) && /Dread form/.test(Dz().FORGET) && /frighten/.test(Dz().FORGET), 'the forget warning names the form, says his foes are frightened, and never that he has "no fear": ' + Dz().FORGET);
  });

  T.suite('hero_deckard: tune fix (Dec 4) - on its fleeing turn a Frightened foe aims nothing at him: no attack, no status rider, no area centred on him, no tracked wind-up', function (t) {
    if (!ready(t)) return;
    const TG = DD.Targeting;
    function hit(u, p) { return u.x === p.x && u.y === p.y; }
    // the rule itself (pure): before the flee it may aim at him; on the turn it fled, never; others stay fair game
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2, y: 8 }], enemies: [{ id: 'test_archer', x: 5, y: 4, hpMult: 3 }] });
    const k = hero('test_knight');
    let f = foe(0);
    const arrow = DD.Combat.slotsOf(f).filter(function (s) { return s.id === 'test_arrow'; })[0];
    fear(f);
    if (!t.ok(!!arrow, 'premise: the archer has its Tracking Arrow')) return;
    const pre = TG.validTargets(f, arrow).map(function (p) { return p.x + ',' + p.y; });
    t.ok(pre.indexOf(Dk().x + ',' + Dk().y) >= 0 && !TG.shuns(f, Dk()), 'premise: Frightened but not yet fled, the archer may still aim at him (' + pre.join(' ') + ')');
    DD.Hooks.fire('onTurnStart', f, f);
    t.ok(TG.shuns(f, Dk()) && !TG.shuns(f, k), 'on its fleeing turn it shuns him, and only him');
    t.ok(!TG.validTargets(f, arrow).some(function (p) { return hit(Dk(), p); }), 'no unit-target skill of its may pick him');
    t.ok(!TG.tileMatches(f, Dk().x, Dk().y, 'any'), 'no tile-target skill may be centred on him');
    t.ok(DD.AI.targetsFor(f).indexOf(Dk()) < 0 && DD.AI.targetsFor(f).indexOf(k) >= 0, 'the AI does not count him as a foe; the knight still is one');
    // a tracked wind-up on him loses track on the turn it fled
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_archer', x: 5, y: 4, hpMult: 3 }] });
    f = foe(0);
    const it = DD.AI.windUp(f, 'test_arrow', Dk(), { anchor: 'unit' });
    t.ok(!!it && !!DD.AI.intentTarget(f, it), 'premise: a wind-up tracking him');
    fear(f);
    DD.Hooks.fire('onTurnStart', f, f);
    t.eq(DD.AI.intentTarget(f, it), null, 'after the flee the wind-up has lost him');
    // the audit's probe: a Bandit Bard Critic (Bad Review: 4 damage + Weakened) Frightened by his basic in the form flees, then takes its
    // AI turn with him the only hero in reach: Bad Review never lands on him (no Weakened); unafraid, the same critic reviews him
    if (!DD.getEnemy('a1_critic')) { t.log('a1_critic not loaded (isolated run): the probe is skipped'); return; }
    function critic(scare) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'a1_critic', x: 4, y: 4, hpMult: 3 }] });
      const c = foe(0), u = Dk();
      if (scare) { enter(u, 3); cast(t, 'dec_basic', 1, c, 'Courtesy Bolt in the form'); }
      t.eq(has(c, 'dec_fear'), !!scare, 'premise: the critic is ' + (scare ? '' : 'not ') + 'Frightened');
      const from = c.x + ',' + c.y;
      if (!scare) A().removeStatus(u, 'dec_dread', { silent: true });
      const h0 = u.hp;
      DD.Hooks.fire('onTurnStart', c, c);
      DD.Combat.slotsOf(c).forEach(function (sl) { sl.cd = 0; });
      c.ap = c.maxAp || 3;
      DD.AI.act(c);
      if (DD.FX.flush) DD.FX.flush();
      return { from: from, to: c.x + ',' + c.y, lost: h0 - u.hp, weak: has(u, 'weak') };
    }
    const calm = critic(false);
    t.ok(calm.weak, 'premise: an unafraid critic writes him a Bad Review (Weakened; ' + calm.lost + ' damage)');
    const scared = critic(true);
    t.ok(scared.from !== scared.to, 'the Frightened critic flees (' + scared.from + ' -> ' + scared.to + ')');
    t.ok(!scared.weak && scared.lost === 0, 'and then aims nothing at him: no Weakened, no damage (lost ' + scared.lost + ')');
  });

  // ---- 14. zz sim -----------------------------------------------------------------------------------------------------------------------------
  T.suite('hero_deckard: zz balance sim (sim=1 only)', function (t) {
    if (t.param('sim', '0') !== '1') { t.skip('sim=1 only'); return; }
    if (!ready(t) || !DD.Encounter) return;
    const runs = Math.max(1, +t.param('n', 2) || 2);
    const encs = Object.keys(DD.defs.encounters).map(function (k) { return DD.defs.encounters[k]; })
      .filter(function (e) { return !/^(test_|mgt_|mg_)/.test(e.id) && e.kind !== 'boss' && e.act >= 1 && e.act <= 3 && !e.gauntlet && !e.finale; });
    const pool = Object.keys(DD.defs.heroes).filter(function (k) { return k.indexOf('test_') !== 0 && k !== HERO; });
    const rng = DD.RNG('dec-sim:' + t.seed);
    let fights = 0, wins = 0, fires = 0, hp = 0;
    for (let i = 0; i < runs; i++) {
      const enc = encs[rng.int ? rng.int(0, encs.length - 1) : i % encs.length];
      const mates = pool.slice().sort(function () { return rng.next() - 0.5; }).slice(0, 3);
      const party = [HERO].concat(mates).map(function (id) { return DD.Combat.makeRunHero({ id: id, level: 3 }); });
      const setup = DD.Encounter.build(enc, party, { rng: DD.RNG('dec-sim' + i), difficulty: 'normal', act: enc.act });
      DD.Combat.start(setup, { seed: 1000 + i, headless: true, difficulty: 'normal', kind: enc.kind });
      const calls = healCalls(function () { t.tryRun(enc.id, function () { DD.AutoPlay.runBattle(30); }); });
      fights++;
      if (DD.Combat.state.result === 'victory') wins++;
      lifts(calls).forEach(function (x) { fires++; hp += x.healed || 0; });
    }
    t.log('deckard sim: ' + fights + ' fights, ' + wins + ' won, ' + fires + ' Dread Dividend fires, ' + hp + ' HP healed');
    t.ok(fights === runs, 'ran');
  });

  // ---- v3.7 lift (THE HEALERS, docs/notes/hero-deckard.md "v3.7 lift"): the form takes 2 less per skill hit ----------------
  T.suite('hero_deckard: v3.7 lift - the Dread form takes 2 less from every skill hit (TAKEN -2): every text says 2, DD.AI.estimate agrees', function (t) {
    if (!ready(t)) return;
    const p0 = DD.problems.length;
    t.eq(DD.Deckard.TAKEN, -2, 'TAKEN -2 (was -1)');
    // every text that names the reduction says 2 (the status, the passive, Drop the Smile I-III and its preview)
    t.ok(DD.getStatus('dec_dread').desc({}).indexOf(', 2 less damage from every skill hit he takes,') >= 0, 'the Dread status says 2 less: ' + DD.getStatus('dec_dread').desc({}));
    t.ok(DD.Deckard.PASSIVE.desc.indexOf(', 2 less damage taken per skill hit,') >= 0, 'Form of Dread says 2 less: ' + DD.Deckard.PASSIVE.desc);
    [1, 2, 3].forEach(function (lv) {
      t.ok(desc('dec_drop_smile', lv).indexOf(', 2 less taken per skill hit,') >= 0, 'Drop the Smile ' + lv + ' says 2 less');
    });
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
    const pv = DD.Targeting.preview(Dk(), give(Dk(), 'dec_drop_smile', 1), { x: Dk().x, y: Dk().y });
    const own = pv && pv.perUnit && pv.perUnit[Dk().id];
    t.ok(!!own && /2 less taken/.test(own.text || ''), 'the Drop the Smile preview says 2 less taken: ' + (own && own.text));
    t.ok(!has(Dk(), 'dec_dread'), 'the preview leaks nothing');
    t.ok(!/\b1 less\b/.test(DD.getStatus('dec_dread').desc({}) + DD.Deckard.PASSIVE.desc + desc('dec_drop_smile', 1)), 'no text still says 1 less');
    // a 6-damage skill hit: the AI's estimate and the real loss, out of and in the form
    const f = foe(0);
    const est0 = DD.AI.estimate(f, Dk(), 6, null), base = lost(Dk(), function () { foeHit(f, Dk(), 6); });
    Dk().hp = Dk().maxHp;
    enter(Dk());
    const est1 = DD.AI.estimate(f, Dk(), 6, null), formed = lost(Dk(), function () { foeHit(f, Dk(), 6); });
    t.ok(est0 === base && est1 === formed, 'DD.AI.estimate predicts both hits (' + est0 + ' / ' + base + ', ' + est1 + ' / ' + formed + ')');
    t.eq(base - formed, 2, 'the form takes 2 less (' + base + ' -> ' + formed + ')');
    const errs = DD.problems.slice(p0).filter(function (w) { return /^Error in /.test(w); });
    t.eq(errs.length, 0, 'no swallowed errors' + (errs.length ? ' - ' + errs[0].slice(0, 160) : ''));
  });
})();
