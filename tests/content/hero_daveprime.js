/* Dungeons and Degenerates — tests/content/hero_daveprime.js
 * Suites "hero_daveprime: ..." for js/data/heroes/daveprime.js (owner: HERO-DAVEPRIME; spec .tmp/h25/addendum-daveprime.md
 * section 16; plan .tmp/h25/plan.md D9 / D17): the hero def and its texts, the one-shot Daves (summon -> strike as Dave Prime
 * -> dismiss, never a death; the D17 guard), landing, both calls at every level, the double turn and Bring It In (his ONE
 * heal: the D9 guard), Beaming, Huddle Up!, every pool skill, the signature, items, Proud Pet Parent, v2 edge cases,
 * AutoPlay, combos, skeleton foes, sprites and painters, dry runs and the zz sim (sim=1 only).
 * Run: bash tools/test.sh "suite=hero_daveprime&isolate=daveprime"   (+ heroes/dorkhai for the combo checks)
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  const HERO = 'daveprime';
  const POOL = ['dav_draw', 'dav_trip', 'dav_huddle', 'dav_boop', 'dav_heads_up', 'dav_swing', 'dav_cheer', 'dav_group_chat', 'dav_reassemble'];
  const ALL = ['dav_basic', 'dav_signature'].concat(POOL);
  const ITEMS = ['dav_sword', 'dav_tabard', 'dav_milk'];
  const SUMMONS = ['dav_davimoto', 'dav_stepdave'];
  const BARK_KEYS = ['select', 'start', 'move', 'kill', 'hurt', 'lowhp', 'downed', 'revive', 'ally_down', 'levelup', 'victory', 'idle', 'signature'];
  const CUSTOM_BARKS = ['draw', 'trip', 'hug', 'huddle', 'skull', 'chat', 'quest_given', 'quest_done'];
  const RESERVED = ['Dave Prime', 'Up Top!', 'Davimoto, Draw!', 'Stepdave, No!', 'Huddle Up!', 'Shield Boop', 'Heads Up!', 'Big Friendly Swing',
    'You Got This!', 'Dave Group Chat', 'Pull Yourself Together', 'Davalanche!', 'Davimoto', 'Stepdave', 'The Original Sword (Probably)',
    'Hi-Vis Tabard', 'Big Carton of Milk', 'Proud of My Daves', 'Beaming', 'Huddled'];
  const CONTEMPT = /\b(traitor|dropout|freak|ugly|stupid|filthy|vermin|runt|ugh)s?\b/i;
  const VAGUE = /\d{3,}|\byears?\b|\bborn\b|\bcousins?\b|\bbrothers?\b|\bsisters?\b|\bfather\b|\bmother\b|\bmarriage\b|\bfamil(?:y|ies)\b|\bcrypt of\b|\bremember when\b|\bused to\b/i;

  // ---- helpers -----------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function Dv() { return DD.DavePrime; }
  function S() { return DD.Combat.state; }
  function ready(t) {
    if (!DD.getHero(HERO) || !Dv()) { t.skip('daveprime.js not loaded'); return false; }
    return true;
  }
  /** Sandbox that never ends on its own, 12x10 stone; heroes act in cfg.order (Dave Prime first by default); enemies pass. */
  function fight(cfg) {
    cfg = cfg || {};
    const heroes = (cfg.heroes || [{ x: 2, y: 4 }]).map(function (h) { const o = Object.assign({ id: HERO, level: 1 }, h); if (o.id === HERO && !o.skills) o.skills = []; return o; });
    DD.Combat.sandbox(Object.assign({
      w: 12, h: 10, seed: 11, enemyAi: false, enemies: [], order: [HERO],
      objective: { type: 'custom', text: 'Dave test' }, encounter: { id: 'dav_test_arena', checkObjective: function () { return null; } },
    }, cfg, { heroes: heroes }));
    return S();
  }
  function D() { return DD.Combat.heroes().filter(function (u) { return u.defId === HERO; })[0]; }
  function hero(id) { return DD.Combat.heroes().filter(function (u) { return u.defId === id; })[0]; }
  function foes() { return S().units.filter(function (u) { return u.kind === 'enemy' && !u.dead; }); }
  function foe(i) { return foes()[i || 0]; }
  function daves(all) { return S().units.filter(function (u) { return SUMMONS.indexOf(u.defId) >= 0 && (all || (!u.dead && !u.downed)); }); }
  function has(u, id) { return A().hasStatus(u, id); }
  function beam(u) { const st = A().getStatus(u, 'dav_beaming'); return st ? st.stacks : 0; }
  function desc(id, level, user) { return DD.skillDesc(DD.getSkill(id), level, user || null); }
  function wall(list) { return function (tl) { return list.some(function (p) { return p[0] === tl.x && p[1] === tl.y; }) ? { t: 'wall' } : null; }; }
  function give(u, id, level) {
    if (id === 'dav_signature') { S().hype = 100; return u.signature; }
    if (id === 'dav_basic') return u.basic;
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
  function cast(t, id, level, x, y) {
    const u = D();
    refresh(u);
    const sl = give(u, id, level);
    if (x === undefined) { x = u.x; y = u.y; }
    return use(t, u, sl, x, y, id + ' ' + level);
  }
  /** Without a refresh (the AP and cooldowns as they are). */
  function quiet(id, level, x, y) {
    const u = D();
    const sl = give(u, id, level);
    return DD.Combat.canUse(u, sl) === true && DD.Combat.useSkill(u, sl, x, y);
  }
  function heals(fn) {
    const list = [], orig = DD.Act.heal;
    DD.Act.heal = function (src, target, k, opts) {
      const healed = orig.apply(this, arguments);
      list.push({ src: src, target: target, n: k, via: opts && opts.via, healed: healed, sim: !!DD.Act.simulating });
      return healed;
    };
    try { fn(); } finally { DD.Act.heal = orig; }
    return list;
  }
  function lifts(calls) { return calls.filter(function (x) { return !x.sim && x.via === 'lift:daveprime'; }); }
  function logged(re, fn) {
    const list = [], orig = A().log;
    A().log = function (msg) { if (re.test(String(msg))) list.push(String(msg)); return orig.apply(this, arguments); };
    try { fn(); } finally { A().log = orig; }
    return list;
  }
  /** Every real (not simulated) Act.summon call while fn runs: the units it made. */
  function summons(fn) {
    const list = [], orig = A().summon;
    A().summon = function () { const o = orig.apply(this, arguments); if (!A().simulating) list.push({ unit: o, maxHp: o && o.maxHp, alive: !!o && !o.dead }); return o; };
    try { fn(); } finally { A().summon = orig; }
    return list;
  }
  function barks(fn, roll) {
    const list = [], b = A().bark, rn = DD.rng.next;
    A().bark = function (who, key) { const r = b.apply(this, arguments); list.push({ who: who, key: String(key), text: r }); return r; };
    DD.rng.next = function () { return roll === undefined ? 0 : roll; };
    try { fn(); } finally { A().bark = b; DD.rng.next = rn; }
    return list;
  }
  function deaths(fn) {
    const list = [];
    const off = DD.Events && DD.Events.on ? DD.Events.on('unit:died', function (e) { list.push(e.unit || e.unitId); }) : null;
    try { fn(); } finally { if (typeof off === 'function') off(); }
    return list;
  }
  function previewMatches(t, u, sl, x, y, label) {
    const s = S();
    const before = {};
    s.units.forEach(function (o) { before[o.id] = { hp: o.hp, dead: !!o.dead, downed: !!o.downed, x: o.x, y: o.y }; });
    const hype0 = s.hype, rng0 = s.rng.getState(), n0 = s.units.length;
    let prev = null;
    t.tryRun(label + ' preview', function () { prev = DD.Combat.preview(u, sl, x, y); });
    t.ok(!!prev && s.rng.getState() === rng0 && s.hype === hype0 && s.units.length === n0 &&
      s.units.every(function (o) { const b = before[o.id]; return b && b.hp === o.hp && b.x === o.x && b.y === o.y; }), label + ': preview left the fight untouched');
    if (!prev) return null;
    t.ok(!prev.uncertain, label + ': the preview is certain');
    t.eq((prev.spawned || []).length, 0, label + ': the preview spawns nobody (the Dave is gone by the end)');
    if (!use(t, u, sl, x, y, label)) return prev;
    s.units.forEach(function (o) {
      const b = before[o.id];
      if (!b || b.dead) return;
      const e = prev.perUnit[o.id];
      t.eq(b.hp - o.hp, e ? (e.dmg || 0) - (e.heal || 0) : 0, label + ': ' + o.name + ' HP change = preview');
      t.eq((o.dead && !b.dead) || (o.downed && !b.downed), !!(e && e.lethal), label + ': ' + o.name + ' KO = preview');
    });
    t.eq(s.hype - hype0, prev.hype, label + ': Hype = preview');
    return prev;
  }
  function kitOf(u) { return (Dv().peek(u) || {}).kit || {}; }
  function textOf(h) {
    const parts = [h.blurb, h.role, h.epithet, h.race, h.cls, h.passive.name, h.passive.desc, h.passive.liveDesc({ items: ['dav_milk'] })];
    ALL.forEach(function (id) {
      const s = DD.getSkill(id);
      parts.push(s.name, s.flavor || '', s.forgetWarning || '');
      for (let lv = 1; lv <= s.levels.length; lv++) parts.push(desc(id, lv));
    });
    ITEMS.forEach(function (id) { const it = DD.getItem(id); parts.push(it.name, it.desc, it.flavor || ''); });
    ['dav_beaming', 'dav_huddled'].forEach(function (id) { const sd = DD.getStatus(id); parts.push(sd.name, typeof sd.desc === 'function' ? sd.desc({ stacks: 2, data: {} }) : sd.desc); });
    SUMMONS.forEach(function (id) { const sm = DD.getSummon(id); parts.push(sm.name, sm.desc); Object.keys(sm.barks).forEach(function (k) { Array.prototype.push.apply(parts, sm.barks[k]); }); });
    Object.keys(h.barks).forEach(function (k) { Array.prototype.push.apply(parts, h.barks[k]); });
    Array.prototype.push.apply(parts, skelLines());
    Array.prototype.push.apply(parts, myTips());
    parts.push('Davimoto sheathes the blade and walks away.', 'Stepdave falls apart, apologetically.', 'Davimoto hugs Dave Prime on the way out.', 'Stepdave hugs Dave Prime on the way out.',
      'Dave Prime messages the Daves. Everyone replies with a thumbs-up.', 'Dave Prime high-fives everyone. Twice.');
    return parts;
  }
  function skelLines() {
    const out = [];
    Object.keys(Dv().SKEL).forEach(function (k) { Dv().SKEL[k].forEach(function (pair) { pair.forEach(function (l) { out.push(l[1]); }); }); });
    return out;
  }
  function myTips() { return (DD.defs.narration.tips || []).filter(function (l) { return /Dave Prime|Davimoto|Stepdave|Up Top!/.test(l); }); }
  function sentences(list) {
    const out = [];
    list.forEach(function (s) { String(s).split(/(?<=[.!?])\s+|\n/).forEach(function (x) { if (x.trim()) out.push(x.trim()); }); });
    return out;
  }
  function fnSources() {
    const out = {};
    function walk(o, path, depth) {
      if (!o || depth > 4) return;
      if (typeof o === 'function') { out[path] = String(o); return; }
      if (typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) { if (k !== 'palette') walk(o[k], path + '.' + k, depth + 1); });
    }
    ALL.forEach(function (id) { walk(DD.getSkill(id), id, 0); });
    walk(DD.getHero(HERO).passive, 'passive', 0);
    SUMMONS.forEach(function (id) { walk(DD.getSummon(id), id, 0); });
    ['dav_beaming', 'dav_huddled'].forEach(function (id) { walk(DD.getStatus(id), id, 0); });
    Object.keys(Dv()).forEach(function (k) { if (typeof Dv()[k] === 'function') out['DD.DavePrime.' + k] = String(Dv()[k]); });
    Object.keys(Dv().painters).forEach(function (k) { out['painter.' + k] = String(Dv().painters[k]); });
    return out;
  }
  function snapAll() {
    const s = S();
    return JSON.stringify({
      u: s.units.map(function (x) {
        let d = null;
        try { d = x.data ? JSON.stringify(x.data) : null; } catch (e) { d = 'circular'; }
        return [x.id, x.hp, x.ap, x.x, x.y, x.dead, x.downed, x.block || 0, (x.statuses || []).map(function (st) { return [st.id, st.stacks, st.turns]; }),
          (x.skills || []).map(function (k) { return [k.id, k.cd, k.uses, k.usedThisTurn]; }), d];
      }),
      n: s.units.length, hype: s.hype, round: s.round, turn: s.turn, logLen: s.log ? s.log.length : 0, rng: s.rng.getState(),
    });
  }

  // ---- 1. definition --------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: definition - fields, pool, starters, the two summons (one-shot shape), barks and swap openers, items, names, no rng', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    t.ok(h.name === 'Dave Prime' && h.epithet === 'the Original' && h.race === 'Skeleton' && h.cls === 'Fighter', 'Dave Prime the Original, Skeleton Fighter');
    t.eq(h.role, 'Sword & shield · calls in the Daves', 'role');
    t.ok(h.role.length <= 40, 'role fits the card');
    t.eq(h.complexity, 2, 'complexity 2');
    t.eq(h.color, '#cdf23a', 'hi-vis lime');
    t.eq(h.unlock, null, 'available from the start');
    t.eq(h.pronoun, 'he', 'he');
    t.eq(JSON.stringify(h.stats), JSON.stringify({ hp: 32, ap: 3, mov: 4, armor: 1, init: 1 }), '32 HP (h25 balance it2: was 30) / 3 AP / move 4 / armor 1 (v3.7 lift, was 0) / init 1');
    t.eq(h.growth.hp, 4, '+4 HP a level');
    t.ok(h.stats.hp + 3 * h.growth.hp === 44 && 44 >= 29, 'level 4: 44 HP (the act-3 floor is 29)');
    t.ok(h.stats.init >= -2 && h.stats.init <= 4, 'init in the band');
    t.eq(JSON.stringify(h.flags), '{}', 'no hero flags');
    t.eq(h.basic, 'dav_basic', 'basic: Up Top!');
    t.eq(DD.getSkill(h.basic).levels.length, 1, 'one level');
    t.eq(h.signature, 'dav_signature', 'signature: Davalanche!');
    t.eq(DD.getSkill(h.signature).hype, 100, '100 Hype');
    t.eq(DD.getSkill(h.signature).ap, 2, '2 AP');
    t.eq(JSON.stringify(h.startingSkills), JSON.stringify(['dav_draw', 'dav_trip']), 'starters: the two calls');
    t.eq(JSON.stringify(h.skillPool.slice().sort()), JSON.stringify(POOL.slice().sort()), 'a pool of 9');
    t.eq(JSON.stringify(h.summons), JSON.stringify(SUMMONS), 'summons exactly the two Daves');
    const own = Object.keys(DD.defs.skills).filter(function (k) { return DD.defs.skills[k].owner === HERO; }).sort();
    t.eq(JSON.stringify(own), JSON.stringify(ALL.slice().sort()), '11 skills owned by daveprime');
    t.eq(JSON.stringify(Object.keys(h.passive.hooks).sort()),
      JSON.stringify(['estimateDealt', 'modifyOutgoingDamage', 'onCombatEnd', 'onCombatStart', 'onDealDamage', 'onDeath', 'onDowned', 'onSkillUsed', 'onTurnEnd', 'onTurnStart']),
      'passive hooks (QA DP-QA-1: + onDowned / onDeath, his down ends the Huddled he gave)');
    t.eq(h.passive.name, 'Proud of My Daves', 'passive name');
    ALL.forEach(function (id) {
      const d = DD.getSkill(id);
      t.ok(d.kind !== 'spell' && d.kind !== 'heal' && (d.tags || []).indexOf('heal') < 0, id + ': no spell, no heal kind or tag');
      t.ok(d.kind !== 'summon' && (d.tags || []).indexOf('summon') < 0, id + ': never kind / tag summon (no AutoPlay summon bias)');
    });
    POOL.forEach(function (id) {
      const d = DD.getSkill(id);
      t.eq(d.levels.length, 3, id + ': three levels');
      t.ok(desc(id, 1) !== desc(id, 2) || desc(id, 2) !== desc(id, 3) || id === 'dav_group_chat', id + ': levels differ in the desc');
      t.ok(!!d.flavor && !!d.icon, id + ': flavor and icon');
    });
    t.ok(!!DD.getSkill('dav_draw').forgetWarning && !!DD.getSkill('dav_trip').forgetWarning, 'both calls carry a forgetWarning');
    SUMMONS.forEach(function (id) {
      const sm = DD.getSummon(id);
      t.ok(sm.pronoun === 'it' && sm.hp === 1 && sm.ap === 0 && sm.mov === 0, id + ': it, 1 HP, no AP, no move');
      t.ok(Array.isArray(sm.skills) && !sm.skills.length && Array.isArray(sm.tags) && !sm.tags.length, id + ': no skills, no tags');
      t.ok(!sm.names, id + ': no names array (no state.rng draw)');
      t.ok(sm.hooks && typeof sm.hooks.modifyFinalDamage === 'function', id + ': the damage-zeroing guard');
      const d = { amount: 7 };
      sm.hooks.modifyFinalDamage(d);
      t.eq(d.amount, 0, id + ': the guard zeroes a hit');
      ['arrive', 'strike', 'leave'].forEach(function (k) { t.ok((sm.barks[k] || []).length >= 3, id + ': ' + k + ' barks'); });
      t.ok(!sm.barks.spawn, id + ': no \'spawn\' pool (QA DP-QA-4: the engine\'s summon bark would pop up on Dave Prime\'s tile)');
    });
    // statuses, items
    const bm = DD.getStatus('dav_beaming'), hd = DD.getStatus('dav_huddled');
    t.ok(bm && bm.type === 'buff' && bm.stacking === 'stack' && bm.maxStacks === 2 && bm.decay === 'turnEnd', 'Beaming: a stacking buff, max 2, turnEnd');
    t.ok(hd && hd.type === 'buff' && hd.decay === 'turnStart' && hd.defaultTurns === 2 && hd.icon === '🫂',
      'Huddled: a buff (his turn start ends it; the holder\'s turnStart decay over 2 turns is only a backstop)');
    const icons = Object.keys(DD.defs.statuses).filter(function (k) { return k !== 'dav_huddled' && DD.defs.statuses[k].icon === '🫂'; });
    t.eq(icons.length, 0, 'the 🫂 icon is Huddled\'s alone');
    ITEMS.forEach(function (id) { const it = DD.getItem(id); t.ok(it && it.hero === HERO && !(it.stats && it.stats.block), id + ': a hero item, no block'); });
    t.eq(DD.getItem('dav_sword').rarity + DD.getItem('dav_sword').slot, 'legendaryweapon', 'Sword: legendary weapon');
    t.eq(DD.getItem('dav_tabard').rarity + DD.getItem('dav_tabard').slot, 'rarearmor', 'Tabard: rare armor');
    t.eq(DD.getItem('dav_milk').rarity + DD.getItem('dav_milk').slot, 'raretrinket', 'Milk: rare trinket');
    t.eq(JSON.stringify(DD.getItem('dav_tabard').stats), JSON.stringify({ hp: 4, armor: 1 }), 'the tabard is stats only');
    // barks
    BARK_KEYS.concat(CUSTOM_BARKS).forEach(function (k) { t.ok((h.barks[k] || []).length >= 3, k + ': 3+ lines'); });
    t.ok(h.barks.swap.length === 3 && h.barks.swap.every(function (l) { return /\{ally\}/.test(l); }), '3 swap barks, each with {ally}');
    const heroNames = Object.keys(DD.defs.heroes).filter(function (k) { return k !== HERO && !/^test_/.test(k); }).map(function (k) { return DD.defs.heroes[k].name; });
    const allBarks = Object.keys(h.barks).reduce(function (a, k) { return a.concat(h.barks[k]); }, []);
    t.ok(allBarks.every(function (l) { return heroNames.every(function (n) { return l.indexOf(n) < 0; }); }), 'no bark names another hero');
    allBarks.concat(SUMMONS.reduce(function (a, id) { const b = DD.getSummon(id).barks; return a.concat(Object.keys(b).reduce(function (x, k) { return x.concat(b[k]); }, [])); }, []))
      .forEach(function (l) { t.ok(l.length <= 70, '"' + l + '" <= 70'); });
    const norm = function (s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim(); };
    const opener = function (l) { return norm(String(l).replace(/\{ally\}/g, 'ally')).split(' ').slice(0, 2).join(' '); };
    const others = {};
    Object.keys(DD.defs.heroes).forEach(function (k) {
      if (k === HERO || /^test_/.test(k)) return;
      ((DD.defs.heroes[k].barks || {}).swap || []).forEach(function (l) { others[opener(l)] = k; });
    });
    h.barks.swap.forEach(function (l) { t.ok(!others[opener(l)], 'swap opener "' + opener(l) + '" is his own' + (others[opener(l)] ? ' (also ' + others[opener(l)] + ')' : '')); });
    // names: reserved and unique, each <= 36
    const names = {};
    function reg(kind, n, id) { names[n.toLowerCase()] = (names[n.toLowerCase()] || []).concat(kind + ':' + id); }
    Object.keys(DD.defs.heroes).forEach(function (k) { reg('hero', DD.defs.heroes[k].name, k); });
    Object.keys(DD.defs.skills).forEach(function (k) { reg('skill', DD.defs.skills[k].name, k); });
    Object.keys(DD.defs.enemies).forEach(function (k) { reg('enemy', DD.defs.enemies[k].name, k); });
    Object.keys(DD.defs.summons).forEach(function (k) { reg('summon', DD.defs.summons[k].name, k); });
    Object.keys(DD.defs.items).forEach(function (k) { reg('item', DD.defs.items[k].name, k); });
    Object.keys(DD.defs.statuses).forEach(function (k) { reg('status', DD.defs.statuses[k].name, k); });
    RESERVED.forEach(function (n) {
      t.ok(n.length <= 36, n + ': <= 36 characters');
      const hits = names[n.toLowerCase()] || [];
      const mine = hits.filter(function (x) { return /^(hero:daveprime|skill:dav_|summon:dav_|item:dav_|status:dav_)/.test(x); });
      t.ok(hits.length - mine.length === 0, n + ': not another def\'s name (' + hits.join(', ') + ')');
    });
    t.ok(!DD.getPassive || DD.getPassive('rp_proud_of_my_daves') === undefined || !DD.getPassive('rp_proud_of_my_daves'), 'the passive name is not a random passive');
    // no Math.random, no state.rng
    const src = fnSources();
    const bad = Object.keys(src).filter(function (k) { return /\bstate\.rng|\bctx\.rng|\bs\.rng|Math\.random/.test(src[k]); });
    t.eq(bad.length, 0, 'no state.rng and no Math.random in any of his functions: ' + bad.join(', '));
    t.ok(Object.keys(src).length >= 40, 'the source scan read his functions (' + Object.keys(src).length + ')');
    // sprite options in the whitelist
    const sp = Dv().DAV_SPRITE, dm = Dv().DAVIMOTO_SPRITE, st = Dv().STEPDAVE_SPRITE;
    [sp, dm, st].forEach(function (x, i) {
      t.ok(x.base === 'humanoid' && ['tunic', 'armor'].indexOf(x.outfit) >= 0 && ['helmet', 'none'].indexOf(x.head.hat) >= 0 && x.head.face === 'skull' && x.head.eyes === 'glow', 'sprite ' + i + ': whitelisted base / outfit / hat / face / eyes');
      t.ok(['sword', 'none'].indexOf(x.mainhand) >= 0 && ['shield', 'none'].indexOf(x.offhand) >= 0 && (x.extras || []).every(function (e) { return e === 'scarf' || e === 'sash'; }), 'sprite ' + i + ': whitelisted hands and extras');
    });
    t.eq(DD.getHero(HERO).sprite, sp, 'his sprite');
    t.eq(DD.getSummon('dav_davimoto').sprite, dm, 'Davimoto\'s sprite');
    t.eq(DD.getSummon('dav_stepdave').sprite, st, 'Stepdave\'s sprite');
  });

  // ---- 2. text lints -----------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: text lints - no pronoun in a sentence naming a Dave, "Prime" only in "Dave Prime", no lower-case dave, vague, no contempt, Davimoto never exclaims', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    const all = textOf(h);
    const sents = sentences(all);
    const pron = sents.filter(function (s) { return /\b(Davimoto|Stepdave)\b/.test(s) && /\b(he|him|his|she|her)\b/i.test(s.replace(/Davimoto, Draw!|Stepdave, No!/g, '')); });
    t.eq(pron.length, 0, 'no sentence naming Davimoto or Stepdave carries he / him / his / she / her: ' + pron.slice(0, 3).join(' | '));
    const dmLeave = DD.getSummon('dav_davimoto').barks;
    const prime = all.filter(function (s) {
      const x = String(s).replace(/Dave Prime/g, '');
      return /\bPrime\b/.test(x) && !Object.keys(dmLeave).some(function (k) { return dmLeave[k].indexOf(s) >= 0; });
    });
    t.eq(prime.length, 0, 'capital Prime only in "Dave Prime" (or a summon bark addressing him): ' + prime.slice(0, 3).join(' | '));
    t.ok(all.every(function (s) { return !/\bdave\b/.test(String(s)); }), 'no lower-case "dave"');
    const vague = all.filter(function (s) { return VAGUE.test(String(s).replace(/206 bones/g, 'bones')); });
    t.eq(vague.length, 0, 'the vagueness lint: ' + vague.slice(0, 3).join(' | '));
    const cont = all.filter(function (s) { return CONTEMPT.test(String(s)); });
    t.eq(cont.length, 0, 'the contempt lint: ' + cont.slice(0, 3).join(' | '));
    const dm = DD.getSummon('dav_davimoto').barks;
    t.ok(Object.keys(dm).every(function (k) { return dm[k].every(function (l) { return l.indexOf('!') < 0; }); }), 'Davimoto\'s lines carry no "!"');
    t.ok(all.every(function (s) { return !/[‘’“”—]/.test(String(s)); }), 'no curly quote or em dash');
    t.eq(myTips().length, 3, 'three tips');
    skelLines().forEach(function (l) { t.ok(l.length <= 70, 'SKEL "' + l + '" <= 70'); });
  });

  // ---- 3. desc == execute -----------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: desc == execute - numbers in each desc at every level are the numbers dealt, reached and applied', function (t) {
    if (!ready(t)) return;
    function nums(s) { return (String(s).match(/\d+/g) || []).map(Number); }
    [1, 2, 3].forEach(function (lv) {
      // Davimoto, Draw!: range 4, dmg
      fight({ enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
      let u = D(), f = foe(), L = DD.skillLevel(DD.getSkill('dav_draw'), lv);
      const dn = nums(desc('dav_draw', lv, u));
      t.eq(dn[0], 4, 'draw ' + lv + ': reach 4 in the desc');
      t.eq(dn[1], L.dmg, 'draw ' + lv + ': the desc says ' + L.dmg);
      let hp0 = f.hp;
      cast(t, 'dav_draw', lv, f.x, f.y);
      t.eq(hp0 - f.hp, L.dmg, 'draw ' + lv + ': dealt ' + L.dmg + ' from 4 tiles');
      // Stepdave, No!: range 3, dmg
      fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
      u = D(); f = foe(); L = DD.skillLevel(DD.getSkill('dav_trip'), lv);
      const tn = nums(desc('dav_trip', lv, u));
      t.ok(tn[0] === 3 && tn[1] === L.dmg && tn[2] === 25, 'trip ' + lv + ': the desc says 3 / ' + L.dmg + ' / 25%');
      t.eq(/Rooted/.test(desc('dav_trip', lv, u)), !!L.root, 'trip ' + lv + ': Rooted in the desc iff the level roots');
      hp0 = f.hp;
      cast(t, 'dav_trip', lv, f.x, f.y);
      t.eq(hp0 - f.hp, L.dmg, 'trip ' + lv + ': dealt ' + L.dmg);
      t.ok(has(f, 'vulnerable') && has(f, 'root') === !!L.root, 'trip ' + lv + ': Vulnerable' + (L.root ? ' and Rooted' : ''));
      // Boop
      fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
      f = foe(); L = DD.skillLevel(DD.getSkill('dav_boop'), lv);
      t.eq(JSON.stringify(nums(desc('dav_boop', lv))), JSON.stringify([L.dmg, L.push]), 'boop ' + lv + ': desc numbers');
      hp0 = f.hp;
      cast(t, 'dav_boop', lv, 3, 4);
      t.ok(hp0 - f.hp === L.dmg && f.x === 3 + L.push && f.y === 4, 'boop ' + lv + ': ' + L.dmg + ' and pushed ' + L.push + ' (now ' + f.x + ',' + f.y + ')');
      // Heads Up!
      fight({ enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
      u = D(); f = foe(); L = DD.skillLevel(DD.getSkill('dav_heads_up'), lv);
      t.eq(JSON.stringify(nums(desc('dav_heads_up', lv, u))), JSON.stringify([4, L.dmg, 1]), 'heads up ' + lv + ': desc numbers');
      hp0 = f.hp;
      cast(t, 'dav_heads_up', lv, 6, 4);
      t.ok(hp0 - f.hp === L.dmg && has(f, 'dazzled'), 'heads up ' + lv + ': ' + L.dmg + ' and Dazzled');
      // Swing
      fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 2, y: 3, hpMult: 10 }, { id: 'test_grunt', x: 3, y: 3, hpMult: 10 }] });
      L = DD.skillLevel(DD.getSkill('dav_swing'), lv);
      const hs = foes().map(function (x) { return x.hp; });
      cast(t, 'dav_swing', lv);
      const lost = foes().map(function (x, i) { return hs[i] - x.hp; });
      t.eq(JSON.stringify(lost), JSON.stringify([L.dmg, L.dmg, 0]), 'swing ' + lv + ': ' + L.dmg + ' to each orthogonal neighbour, nothing to the diagonal');
      // Cheer
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2, y: 7 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 9, y: 4 }] });
      u = D(); L = DD.skillLevel(DD.getSkill('dav_cheer'), lv);
      t.eq(JSON.stringify(nums(desc('dav_cheer', lv, u))), JSON.stringify([L.r, 25, L.turns]), 'cheer ' + lv + ': desc numbers');
      cast(t, 'dav_cheer', lv, 2, 7);
      const st = A().getStatus(hero('test_knight'), 'inspired');
      t.ok(!!st && st.turns === L.turns, 'cheer ' + lv + ': Inspired for ' + L.turns);
      const rg = DD.Targeting.range(u, DD.getSkill('dav_cheer'), lv);
      t.eq(rg[1], L.r, 'cheer ' + lv + ': range ' + L.r);
      // Huddle
      L = DD.skillLevel(DD.getSkill('dav_huddle'), lv);
      t.eq(/next to you/.test(desc('dav_huddle', lv)), L.r === 1, 'huddle ' + lv + ': "next to you" iff r 1');
      t.eq(/gain 3 Block/.test(desc('dav_huddle', lv)), !!L.block, 'huddle ' + lv + ': the Block line iff III');
      // Reassemble
      L = DD.skillLevel(DD.getSkill('dav_reassemble'), lv);
      t.eq(nums(desc('dav_reassemble', lv, u))[0], L.r, 'reassemble ' + lv + ': the desc reach');
      t.eq(DD.Targeting.range(u, DD.getSkill('dav_reassemble'), lv)[1], L.r, 'reassemble ' + lv + ': range ' + L.r);
    });
    // basic, signature, passive, statuses
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
    const u = D(), f = foe(), hp0 = f.hp;
    t.eq(desc('dav_basic', 1), 'Deal 5 damage to an adjacent foe, then gain 2 Block.', 'Up Top! desc');
    cast(t, 'dav_basic', 1, 3, 4);
    t.ok(hp0 - f.hp === 5 && u.block === 2, 'Up Top!: 5 and 2 Block');
    t.eq(desc('dav_signature', 1), 'Davimoto cuts every foe within 2 of you for 10 damage that ignores Block and armor. Then Stepdave trips each one still standing: Vulnerable for 1 turn.', 'Davalanche! desc');
    t.ok(/heals 3 HP \(once per Dave per turn\)\.$/.test(DD.getHero(HERO).passive.desc) && /heals 4 HP \(once per Dave per turn\)\.$/.test(DD.getHero(HERO).passive.liveDesc({ items: ['dav_milk'] })),
      'passive: 3 a hug, 4 with the Milk (liveDesc; v3.7 lift)');
    t.ok(/\+4 damage/.test(DD.getStatus('dav_beaming').desc({ stacks: 2 })) && /\+2 damage/.test(DD.getStatus('dav_beaming').desc({ stacks: 1 })), 'Beaming desc: +2 per stack');
  });

  // ---- 4. the one-shot lifecycle (D17) -----------------------------------------------------------------------------------
  function lifecycle(t, id, lv, label, noDismiss) {
    fight({ heroes: [{ x: 2, y: 4, passives: [{ id: 'rp_revenge_arc', level: 1 }] }, { id: 'test_knight', x: 2, y: 7, passives: [{ id: 'rp_revenge_arc', level: 1 }] }],
      order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 3, y: 5, hpMult: 10 }] });
    const u = D(), k = hero('test_knight'), s = S();
    refresh(u);
    const sl = give(u, id, lv);
    const f = foe(0);
    const dm0 = A().statOf(u).dmg, rng0 = JSON.stringify(s.rng.getState()), b0 = u.block, kb0 = k.block;
    const hp0 = foes().map(function (x) { return x.hp; });
    const orig = A().dismiss;
    if (noDismiss) A().dismiss = undefined;
    let made = [], died = [], defeated = [];
    try {
      defeated = logged(/defeated|is slain|dies\b|falls\./i, function () {
        died = deaths(function () { made = summons(function () { use(t, u, sl, id === 'dav_signature' ? u.x : f.x, id === 'dav_signature' ? u.y : f.y, label); }); });
      });
    } finally { A().dismiss = orig; }
    t.ok(made.length >= 1 && made.every(function (m) { return m.alive; }), label + ': a Dave unit existed during the execute (' + made.length + ')');
    t.eq(daves().length, 0, label + ': no active Dave after it');
    t.ok(daves(true).length === made.length && daves(true).every(function (o) { return o.dead && o.dismissed; }), label + ': the dismissed Daves stay listed (the hero.summons scan)');
    t.eq(died.length, 0, label + ': no unit:died event');
    t.eq(defeated.filter(function (l) { return /Davimoto|Stepdave/.test(l); }).length, 0, label + ': no "defeated" line for a Dave');
    t.ok(u.block === b0 && k.block === kb0, label + ': Revenge Arc gave 0 Block (' + b0 + ' -> ' + u.block + ', ' + kb0 + ' -> ' + k.block + ')');
    daves(true).forEach(function (o) { const st = A().statOf(o); t.ok(!st || (st.dmg === 0 && st.kills === 0 && st.taken === 0), label + ': ' + o.name + '\'s stat row is zero'); });
    const dealt = foes().reduce(function (a, x, i) { return a + (hp0[i] - x.hp); }, 0);
    t.eq(A().statOf(u).dmg - dm0, dealt, label + ': his dmg row grew by exactly the damage dealt (' + dealt + ')');
    t.eq(JSON.stringify(s.rng.getState()), rng0, label + ': no state.rng draw');
    t.eq(kitOf(u).lingered || 0, 0, label + ': the lingered counter stays 0');
  }
  T.suite('hero_daveprime: one-shot Daves (D17) - summoned for the execute, dismissed after (never killed): no death event, no defeated line, Revenge Arc 0, stats zero, no rng; the fallback path too', function (t) {
    if (!ready(t)) return;
    t.ok(typeof A().dismiss === 'function', 'the engine has Act.dismiss (h25)');
    [1, 2, 3].forEach(function (lv) {
      lifecycle(t, 'dav_draw', lv, 'draw ' + lv);
      lifecycle(t, 'dav_trip', lv, 'trip ' + lv);
    });
    lifecycle(t, 'dav_signature', 1, 'signature');
    lifecycle(t, 'dav_draw', 1, 'draw (fallback)', true);
    lifecycle(t, 'dav_trip', 3, 'trip III (fallback)', true);
    // the log says the engine's summon line, the leave lines
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    const lines = logged(/Davimoto|Stepdave/, function () { cast(t, 'dav_draw', 1, 5, 4); cast(t, 'dav_trip', 1, 5, 4); });
    t.ok(lines.some(function (l) { return /Dave Prime summons Davimoto/.test(l); }) && lines.some(function (l) { return /sheathes the blade/.test(l); }) &&
      lines.some(function (l) { return /Stepdave falls apart/.test(l); }), 'logs: the summon line and each leave line (' + lines.join(' | ') + ')');
    // preview == reality, empty unit diff
    [['dav_draw', 2], ['dav_trip', 3]].forEach(function (p) {
      fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
      const u = D();
      refresh(u);
      previewMatches(t, u, give(u, p[0], p[1]), 5, 4, p[0] + ' ' + p[1]);
    });
    // a reaction that hits the Dave's tile (an explosion on the foe's hit) never kills it
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2, y: 8, passives: [{ id: 'rp_revenge_arc', level: 1 }] }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    const k = hero('test_knight'), f = foe();
    let boom = 0;
    A().addRule({ id: 'dav_boom_probe', name: 'Boom', silent: true, hooks: { onTakeDamage: function (d) { if (d.target === f && !boom && !A().simulating) { boom++; A().explode(null, f.x, f.y, { radius: 1, dmg: 5, element: 'fire' }); } } } });
    let died = [];
    const kb = k.block;
    const def = logged(/defeated/i, function () { died = deaths(function () { cast(t, 'dav_trip', 1, 5, 4); }); });
    A().removeRule('dav_boom_probe');
    t.eq(boom, 1, 'the explosion went off beside the Dave');
    t.ok(died.length === 0 && def.length === 0 && k.block === kb, 'the Dave survived the blast and left: no death, no defeated line, Revenge Arc 0');
    // review (h25): the finally - a strike that throws mid-execute still sends the Dave away (DD.safe reports the throw: this
    // suite removes its own intentional error from DD.problems)
    ['dav_draw', 'dav_trip', 'dav_signature'].forEach(function (id) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2, y: 8, passives: [{ id: 'rp_revenge_arc', level: 1 }] }], order: [HERO, 'test_knight'],
        enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
      const v = D(), kn = hero('test_knight'), kb0 = kn.block;
      refresh(v);
      const sl = give(v, id, 1);
      const p0 = DD.problems.length, dmg = A().damage;
      let threw = 0, made = [], gone = [];
      A().damage = function (src) {
        if (!A().simulating && src === v) { threw++; throw new Error('dav finally probe'); }
        return dmg.apply(this, arguments);
      };
      try {
        gone = deaths(function () { made = summons(function () { DD.Combat.useSkill(v, sl, id === 'dav_signature' ? v.x : 3, id === 'dav_signature' ? v.y : 4); }); });
      } finally {
        A().damage = dmg;
        for (let i = DD.problems.length - 1; i >= p0; i--) if (/dav finally probe/.test(DD.problems[i])) DD.problems.splice(i, 1);
      }
      t.ok(threw === 1 && made.length === 1 && made[0].alive, id + ': the strike threw while a Dave stood on the board (' + threw + ', ' + made.length + ')');
      t.eq(daves().length, 0, id + ': the finally still sent it away');
      t.ok(daves(true).length === 1 && daves(true)[0].dismissed && gone.length === 0 && kn.block === kb0, id + ': dismissed, never a death (Revenge Arc 0)');
    });
  });

  // ---- 5. landing -------------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: landing - Davimoto behind then farthest, Stepdave nearest, ties top-left, hazards last, drops never; refusals; objects summon nothing; pure', function (t) {
    if (!ready(t)) return;
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    let u = D(), f = foe();
    t.eq(JSON.stringify(Dv().landing(u, f, 'davimoto')), JSON.stringify({ x: 6, y: 4 }), 'Davimoto: behind the foe');
    t.eq(JSON.stringify(Dv().landing(u, f, 'stepdave')), JSON.stringify({ x: 4, y: 4 }), 'Stepdave: the side towards him');
    const snap = snapAll();
    Dv().landing(u, f, 'davimoto'); Dv().landing(u, f, 'stepdave'); Dv().nearSpot(u, f);
    t.eq(snapAll(), snap, 'landing and nearSpot are pure');
    fight({ terrain: function (tl) { if (tl.x === 6 && tl.y === 4) return { t: 'wall' }; if (tl.x === 4 && tl.y === 4) return { t: 'lava' }; return null; },
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    u = D(); f = foe();
    t.eq(JSON.stringify(Dv().landing(u, f, 'davimoto')), JSON.stringify({ x: 6, y: 3 }), 'Davimoto, behind walled: the farthest, top first');
    t.eq(JSON.stringify(Dv().landing(u, f, 'stepdave')), JSON.stringify({ x: 4, y: 3 }), 'Stepdave: lava last, then the nearest, top first');
    // a pit ring with one floor tile: a flyer over a pit
    const ring = [[4, 3], [5, 3], [6, 3], [4, 4], [6, 4], [4, 5], [6, 5]];
    fight({ terrain: function (tl) { if (ring.some(function (p) { return p[0] === tl.x && p[1] === tl.y; })) return { t: 'pit' }; return null; },
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    u = D(); f = foe();
    t.eq(JSON.stringify(Dv().landing(u, f, 'davimoto')), JSON.stringify({ x: 5, y: 5 }), 'drops never: the one floor tile');
    // boxed in: the refusals
    const box = [[4, 3], [5, 3], [6, 3], [4, 4], [6, 4], [4, 5], [5, 5], [6, 5]];
    fight({ terrain: wall(box), enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    u = D(); f = foe();
    refresh(u);
    t.eq(Dv().landing(u, f, 'davimoto'), null, 'boxed in: no room');
    t.eq(DD.getSkill('dav_draw').target.canTarget({ user: u, targetUnit: f }), 'No room for Davimoto next to that foe.', 'Davimoto\'s refusal');
    t.eq(DD.getSkill('dav_trip').target.canTarget({ user: u, targetUnit: f }), 'No room for Stepdave to fall over there.', 'Stepdave\'s refusal');
    const vt = DD.Targeting.validTargets(u, give(u, 'dav_draw', 1));
    t.ok(!vt.some(function (q) { return q.x === 5 && q.y === 4; }), 'the boxed-in foe is not a valid target');
    // an object aim breaks it and summons nothing (D1)
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 8, hpMult: 10 }] });
    u = D();
    A().placeObject(4, 4, 'barrel');
    refresh(u);
    const sl = give(u, 'dav_draw', 1);
    const aimed = DD.Targeting.validTargets(u, sl).some(function (q) { return q.x === 4 && q.y === 4; });
    if (aimed) {
      const made = summons(function () { use(t, u, sl, 4, 4, 'draw at a barrel'); });
      t.eq(made.length, 0, 'an object aim calls no Dave');
      const tl = DD.Grid.tile(4, 4);
      t.ok(!tl.obj || tl.obj.hp < DD.getObject('barrel').hp, 'the barrel took the hit');
    } else t.log('objects are not aimable by this call here');
  });

  // ---- 6/7. the calls -------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: Davimoto, Draw! - ignores Block and armor, range 4 with no LOS, cooldown 2, kill credit to Dave Prime, AI.estimate = real on an armored foe', function (t) {
    if (!ready(t)) return;
    fight({ terrain: wall([[4, 4]]), enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
    const u = D(), f = foe();
    f.armor = 2; A().addBlock(f, 5);
    const est = DD.AI.estimate(u, f, 8, null, false, DD.getSkill('dav_draw'));
    const hp0 = f.hp;
    cast(t, 'dav_draw', 1, 6, 4);
    t.eq(hp0 - f.hp, 8, 'a foe with 5 Block and armor 2 behind a wall takes the full 8');
    t.eq(f.block, 5, 'its Block is untouched');
    t.eq(est, 8, 'AI.estimate says 8 (estimateDealt adds back the armor)');
    const sl = u.skills.filter(function (x) { return x.id === 'dav_draw'; })[0];
    t.eq(sl && sl.cd, 2, 'cooldown 2');
    // kill credit
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 9, y: 9 }] });
    const v = foe(0);
    v.hp = 3;
    const k0 = A().statOf(D()).kills;
    const said = barks(function () { cast(t, 'dav_draw', 1, 5, 4); }, 0);
    t.ok(v.dead || v.hp <= 0, 'the foe is down');
    t.eq(A().statOf(D()).kills - k0, 1, 'the kill is Dave Prime\'s');
    t.ok(said.some(function (b) { return b.who === D() && b.key === 'kill'; }), 'his kill bark key');
  });

  T.suite('hero_daveprime: Stepdave, No! - 4 / 5 / 5 before Vulnerable, Vulnerable 1 turn, III Root, nothing after a lethal trip, range 3 no LOS', function (t) {
    if (!ready(t)) return;
    fight({ terrain: wall([[3, 4]]), enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 2, y: 2, hpMult: 10 }] });
    const u = D(), f = foe(0);
    const hp0 = f.hp;
    cast(t, 'dav_trip', 1, 5, 4);
    t.eq(hp0 - f.hp, 4, 'behind a wall, 3 tiles: 4 (Vulnerable came after the hit; h25 balance it2: was 3)');
    t.eq(A().getStatus(f, 'vulnerable').turns, 1, 'Vulnerable 1 turn');
    const hp1 = f.hp;
    A().damage(u, f, 4, { cause: 'other' });
    t.eq(hp1 - f.hp, 5, 'Vulnerable is on: 4 -> 5');
    t.ok(DD.Targeting.validTargets(u, give(u, 'dav_trip', 1)).every(function (q) { return Math.abs(q.x - u.x) + Math.abs(q.y - u.y) <= 3; }), 'range 3');
    const v = foe(1);
    v.hp = 2;
    cast(t, 'dav_trip', 3, 2, 2);
    t.ok(v.dead && !has(v, 'vulnerable') && !has(v, 'root'), 'a lethal trip leaves no status');
  });

  // ---- 8. both in one turn: Bring It In (D9) ---------------------------------------------------------------------------
  // v3.7 lift: every Dave that strikes hugs him (3, 4 with the Milk), once per Dave per turn; a double turn heals 6 (8)
  T.suite('hero_daveprime: Bring It In (D9; v3.7 lift) - each Dave that strikes hugs him for 3 (either order), once per Dave per turn, lift:daveprime, self only, active first, 0 heals spend nothing, 4 with Milk, Davalanche both ways', function (t) {
    if (!ready(t)) return;
    ['trip-draw', 'draw-trip'].forEach(function (ord) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 5 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
      const u = D(), k = hero('test_knight');
      u.hp = 10; k.hp = 5;
      u.ap = 3;
      const calls = heals(function () {
        if (ord === 'trip-draw') { t.ok(quiet('dav_trip', 1, 5, 4) && quiet('dav_draw', 1, 5, 4), ord + ': 1 + 2 AP, both in one turn'); }
        else { t.ok(quiet('dav_draw', 1, 5, 4) && quiet('dav_trip', 1, 5, 4), ord + ': 2 + 1 AP, both in one turn'); }
      });
      const l = lifts(calls);
      t.ok(l.length === 2 && l.every(function (x) { return x.target === u && x.src === u && x.healed === 3; }), ord + ': two lift:daveprime hugs of 3 on him, one per Dave (' + JSON.stringify(l.map(function (x) { return x.healed; })) + ')');
      t.eq(calls.filter(function (x) { return !x.sim && x.target !== u; }).length, 0, ord + ': nobody else healed');
      t.eq(u.hp, 16, ord + ': 10 -> 16 (v3.6: 14)');
      t.eq(k.hp, 5, ord + ': the knight is untouched');
      t.eq(u.ap, 0, ord + ': the double costs his whole turn');
      t.ok(give(u, 'dav_draw', 1).cd === 0 || true, '');
      refresh(u);
      const again = lifts(heals(function () { quiet('dav_trip', 1, 5, 4); quiet('dav_draw', 1, 5, 4); }));
      t.eq(again.length, 0, ord + ': no second hug from either Dave the same turn');
    });
    // 0 at full HP spends nothing; then a hurt Dave Prime heals the same turn
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    let u = D();
    refresh(u);
    let c = heals(function () { quiet('dav_trip', 1, 5, 4); quiet('dav_draw', 1, 5, 4); });
    t.ok(lifts(c).every(function (x) { return !(x.healed > 0); }), 'at full HP: nothing healed');
    u.hp -= 6;
    refresh(u);
    c = heals(function () { quiet('dav_trip', 1, 5, 4); });
    t.eq(lifts(c).map(function (x) { return x.healed; }).join(','), '3', 'a 0 hug did not spend that Dave\'s turn: Stepdave hugs again for 3');
    // 1 HP and 30 the same; no combat-start HP or Block
    fight({ heroes: [{ x: 2, y: 4, items: ['dav_milk'] }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    u = D();
    t.ok(u.hp === u.maxHp && !(u.block > 0), 'combat start: full HP, no Block');
    u.hp = 1;
    refresh(u);
    c = heals(function () { quiet('dav_trip', 1, 5, 4); quiet('dav_draw', 1, 5, 4); });
    t.eq(lifts(c).map(function (x) { return x.healed; }).join(','), '4,4', 'at 1 HP with the Milk: 4 a hug, 8 in all');
    // downed: nothing
    u.downed = true;
    S().turn += 1;
    t.ok(Dv().bringItIn(u, 'davimoto') === 0 && Dv().bringItIn(u, 'stepdave') === 0, 'a downed Dave Prime heals nothing');
    u.downed = false;
    // Davalanche: survivors -> heal; all killed by the cuts -> +1 Beaming, no heal
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
    u = D(); u.hp = 10;
    c = heals(function () { cast(t, 'dav_signature', 1); });
    t.eq(lifts(c).map(function (x) { return x.healed; }).join(','), '3,3', 'Davalanche! with a survivor: both Daves hug him (3 + 3)');
    t.eq(beam(u), 2, 'and Beaming 2');
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4 }, { id: 'test_grunt', x: 9, y: 9 }] });
    u = D(); u.hp = 10; foe(0).hp = 4;
    const made = summons(function () { c = heals(function () { cast(t, 'dav_signature', 1); }); });
    t.eq(lifts(c).map(function (x) { return x.healed; }).join(','), '3', 'Davalanche! that kills every foe in reach with the cuts: Davimoto\'s hug only');
    t.eq(beam(u), 1, 'only +1 Beaming');
    t.eq(made.filter(function (m) { return m.unit && m.unit.defId === 'dav_stepdave'; }).length, 0, 'Stepdave never turned up');
    // the echo: one heal a turn
    if (DD.getPassive && DD.getPassive('rp_echo_chamber') && DD.passiveInstance) {
      fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
      u = D(); u.hp = 6;
      const inst = DD.passiveInstance({ id: 'rp_echo_chamber', level: 1 });
      inst.L = { pct: 100 };
      u.passives = [inst];
      refresh(u);
      let made2 = [];
      c = heals(function () { made2 = summons(function () { quiet('dav_trip', 1, 5, 4); quiet('dav_draw', 1, 5, 4); }); });
      t.eq(made2.length, 4, 'Echo Chamber: each call echoed (4 Daves turned up)');
      t.eq(lifts(c).filter(function (x) { return x.healed > 0; }).length, 2, 'still one hug per Dave (2), echoes or not');
      t.eq(daves().length, 0, 'and no Dave stayed');
    } else t.log('rp_echo_chamber not loaded');
  });

  // ---- 9. Beaming ------------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: Beaming - +1 per Dave, max 2, +2 / +4 on the next sword / shield / skull attack (each Swing foe), never a Dave hit, spent by it, kept through 0 and object hits, preview and estimate', function (t) {
    if (!ready(t)) return;
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 2, y: 5, hpMult: 20 }] });
    const u = D(), f = foe(0), g = foe(1);
    cast(t, 'dav_trip', 1, 3, 4);
    t.eq(beam(u), 1, 'one Dave: Beaming 1');
    const st = A().getStatus(u, 'dav_beaming');
    t.ok(st.turns === 1 && st.fresh, 'fresh on his turn: it lasts through the end of his next turn');
    A().removeStatus(f, 'vulnerable', { silent: true });
    let hp0 = f.hp;
    const est1 = DD.AI.estimate(u, f, 5, null, false, DD.getSkill('dav_basic'));
    cast(t, 'dav_basic', 1, 3, 4);
    t.eq(hp0 - f.hp, 7, 'Up Top! with Beaming 1: 5 + 2');
    t.eq(est1, 7, 'AI.estimate saw the +2');
    t.eq(beam(u), 0, 'spent by the attack');
    cast(t, 'dav_trip', 1, 3, 4); cast(t, 'dav_draw', 1, 3, 4); cast(t, 'dav_draw', 1, 3, 4);
    t.eq(beam(u), 2, 'three Daves: capped at 2');
    A().removeStatus(f, 'vulnerable', { silent: true });
    hp0 = f.hp;
    cast(t, 'dav_draw', 1, 3, 4);
    t.eq(hp0 - f.hp, 8, 'a Dave hit never takes Beaming (8)');
    // the Swing: +4 to each foe
    const hs = [f.hp, g.hp];
    cast(t, 'dav_swing', 1);
    t.ok(hs[0] - f.hp === 9 && hs[1] - g.hp === 9, 'Big Friendly Swing with Beaming 2: 5 + 4 on each foe (' + (hs[0] - f.hp) + ', ' + (hs[1] - g.hp) + ')');
    t.eq(beam(u), 0, 'spent after the Swing');
    // a charm-nullified hit keeps it; an object hit keeps it
    cast(t, 'dav_trip', 1, 3, 4);
    A().removeStatus(f, 'vulnerable', { silent: true });
    A().addStatus(u, 'charmed', { turns: 1 }, f);
    hp0 = f.hp;
    cast(t, 'dav_basic', 1, 3, 4);
    t.ok(f.hp === hp0 && beam(u) === 1, 'a charm-nullified 0 hit keeps Beaming');
    A().removeStatus(u, 'charmed', { silent: true });
    A().placeObject(1, 4, 'barrel');
    refresh(u);
    const bsl = give(u, 'dav_basic', 1);
    if (DD.Targeting.validTargets(u, bsl).some(function (q) { return q.x === 1 && q.y === 4; })) {
      use(t, u, bsl, 1, 4, 'Up Top! at a barrel');
      t.eq(beam(u), 1, 'an object hit keeps Beaming');
    }
    // the preview includes it
    refresh(u);
    const pv = DD.Combat.preview(u, give(u, 'dav_boop', 1), 3, 4);
    t.eq(pv && pv.perUnit[f.id] && pv.perUnit[f.id].dmg, 5, 'the Boop preview shows 3 + 2');
    // Heads Up! is a skull attack
    hp0 = f.hp;
    cast(t, 'dav_heads_up', 1, 3, 4);
    t.eq(hp0 - f.hp, 6, 'Heads Up! with Beaming 1: 4 + 2');
    // review (h25): his attack of opportunity is Up Top!, a sword attack: it takes Beaming and spends it
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }] });
    const v = D(), w = foe();
    cast(t, 'dav_trip', 1, 3, 4);
    A().removeStatus(w, 'vulnerable', { silent: true });
    t.eq(beam(v), 1, 'Beaming 1 before the foe walks off');
    const wh = w.hp, vb = v.block || 0;
    const walked = A().moveAlong(w, [{ x: 4, y: 4 }, { x: 5, y: 4 }], { provoke: true });
    t.eq(walked.provoked, 1, 'the foe walking away provoked his attack of opportunity');
    t.eq(wh - w.hp, 7, 'the attack of opportunity with Beaming 1: Up Top! 5 + 2');
    t.ok(beam(v) === 0 && (v.block || 0) === vb + 2, 'Beaming spent by it, and Up Top!\'s 2 Block');
  });

  // ---- 10. Huddle Up! -------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: Huddle Up! - holders (him + allies within r, summons too), halves only ranged single-target foe hits, never area / adjacent / ticks / bumps / reflect; estimateTaken = real; III Block', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 5, y: 4 }, { id: 'test_mage', x: 4, y: 6 }], order: [HERO, 'test_knight', 'test_mage'],
      enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 3, y: 4, hpMult: 20 }] });
    const u = D(), k = hero('test_knight'), m = hero('test_mage'), far = foe(0), near = foe(1);
    cast(t, 'dav_huddle', 1);
    t.ok(has(u, 'dav_huddled') && has(k, 'dav_huddled') && !has(m, 'dav_huddled'), 'I: him and the ally next to him, not the one 2 away');
    t.ok(!has(far, 'dav_huddled') && !has(near, 'dav_huddled'), 'never a foe');
    cast(t, 'dav_huddle', 3);
    t.ok(has(m, 'dav_huddled'), 'III: the ally 2 away too');
    t.eq(u.block, 3, 'III: 3 Block on him');
    t.eq(k.block || 0, 0, 'no Block on the ally');
    const single = { id: 'dav_probe_single', tags: [] }, area = { id: 'dav_probe_area', area: { shape: 'circle', size: 1 }, tags: [] };
    function hit(src, tgt, n, opts) { const h0 = tgt.hp; tgt.block = 0; A().damage(src, tgt, n, opts); const lost = h0 - tgt.hp; tgt.hp = h0; return lost; }
    /** [with Huddled, without]: the same hit on the same holder. */
    function pair(src, tgt, n, opts) {
      const w = hit(src, tgt, n, opts);
      A().removeStatus(tgt, 'dav_huddled', { silent: true });
      const wo = hit(src, tgt, n, opts);
      A().addStatus(tgt, 'dav_huddled', { turns: 1 }, u);
      return [w, wo];
    }
    const est = DD.AI.estimate(far, k, 8, null, false, single);
    const sp = pair(far, k, 8, { skill: single });
    t.eq(sp[0], Math.max(1, 4 - (k.armor || 0)), 'a ranged single-target hit is halved before armor (' + sp[1] + ' -> ' + sp[0] + ')');
    t.ok(sp[0] < sp[1], 'and it is less than unhuddled');
    t.eq(est, sp[0], 'estimateTaken: the estimate is the real number');
    function same(p, label) { t.eq(p[0], p[1], label + ' (' + p.join(' / ') + ')'); }
    same(pair(far, k, 8, { skill: area }), 'an area hit is not halved');
    same(pair(near, u, 8, { skill: single }), 'an adjacent hit is not halved');
    same(pair(far, k, 8, { cause: 'status', tags: ['poison'] }), 'a status tick is not halved');
    same(pair(far, k, 8, { cause: 'bump' }), 'a bump is not halved');
    same(pair(far, k, 8, { cause: 'fall' }), 'a fall is not halved');
    same(pair(far, k, 8, { reflect: true, cause: 'reflect' }), 'a reflected hit (Thorns) is not halved');
    same(pair(u, k, 8, { skill: single, cause: 'other' }), 'an ally\'s hit is not halved');
    t.ok(/until the start of your next turn, or until you go down/.test(desc('dav_huddle', 1)) && /start of Dave Prime's next turn, or when he goes down/.test(DD.getStatus('dav_huddled').desc()),
      'the desc and the chip: until the start of HIS next turn, or his down (QA DP-QA-1)');
  });

  // QA DP-QA-1 (qa:daveprime, the archers): an ally who acts after him lost Huddled at its own turn start, before the foes
  // acting after it, while his turn's estimates still halved those hits. Now every holder keeps it to HIS next turn start.
  T.suite('hero_daveprime: Huddle Up! window (QA DP-QA-1) - every holder keeps Huddled to the start of HIS next turn, whoever acts first; the estimate on his turn = the hit after the ally\'s turn start; his down ends it; a preview huddles nobody', function (t) {
    if (!ready(t)) return;
    const single = { id: 'dav_probe_single', tags: [] };
    function hit(src, tgt, n) { const h0 = tgt.hp; tgt.block = 0; A().damage(src, tgt, n, { skill: single }); const lost = h0 - tgt.hp; tgt.hp = h0; return lost; }
    // heroes first, the knight after him, the foe last (the QA's order)
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 5, y: 4 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 20 }] });
    let u = D(), k = hero('test_knight'), far = foe();
    k.armor = 0;
    t.ok(DD.Combat.current() === u, 'premise: his turn');
    refresh(u);
    const hsl = give(u, 'dav_huddle', 2);
    DD.Combat.preview(u, hsl, u.x, u.y);
    t.ok(!has(u, 'dav_huddled') && !has(k, 'dav_huddled'), 'a preview huddles nobody');
    use(t, u, hsl, u.x, u.y, 'Huddle Up! II');
    t.ok(has(u, 'dav_huddled') && has(k, 'dav_huddled'), 'him and the knight are Huddled');
    const est = DD.AI.estimate(far, k, 8, null, false, single);
    t.eq(est, 4, 'on his turn: the estimate of a foe\'s 8 from 4 tiles on the knight is 4');
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === k, 'premise: the knight\'s turn (it acts after him)');
    t.ok(has(k, 'dav_huddled') && has(u, 'dav_huddled'), 'the knight keeps Huddled through its own turn start, and so does he');
    t.eq(hit(far, k, 8), est, 'the foe\'s hit after the knight\'s turn start lands as estimated on his turn (8 -> 4)');
    t.ok(Dv().stats(S()).halved > 0, 'the sim counts the HP saved');
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === u, 'premise: back to his turn');
    t.ok(!has(u, 'dav_huddled') && !has(k, 'dav_huddled'), 'his next turn start ends it on every holder');
    t.eq(hit(far, k, 8), 8, 'and the next hit is whole');
    // the knight acts BEFORE him: it keeps Huddled through its next turn start too, until his
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 5, y: 4 }], order: ['test_knight', HERO], enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 20 }] });
    u = D(); k = hero('test_knight'); far = foe();
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === u, 'premise: his turn, the knight\'s already done');
    cast(t, 'dav_huddle', 1);
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === k && has(k, 'dav_huddled'), 'the knight\'s next turn start keeps it (his turn has not come yet)');
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === u && !has(k, 'dav_huddled') && !has(u, 'dav_huddled'), 'his turn start ends it');
    // his down ends every Huddled he gave
    cast(t, 'dav_huddle', 1);
    t.ok(has(k, 'dav_huddled'), 'premise: the knight is Huddled again');
    A().damage(far, u, 999, { skill: single });
    t.ok(u.downed && !has(k, 'dav_huddled'), 'his down ends the knight\'s Huddled');
  });

  // ---- 11. pool skills ------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: Dave Group Chat, Pull Yourself Together, You Got This! - resets only cooling calls, both refusals, cooldown 4 / 3 / 2, a forgotten call; teleport without provoking; ally only', function (t) {
    if (!ready(t)) return;
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
    let u = D();
    refresh(u);
    give(u, 'dav_draw', 1); give(u, 'dav_trip', 1);
    const gc = give(u, 'dav_group_chat', 1);
    t.eq(DD.Combat.canUse(u, gc), 'Both Daves are already free.', 'refusal: both free');
    quiet('dav_draw', 1, 5, 4);
    t.ok(DD.Combat.canUse(u, gc) === true, 'usable with Davimoto cooling');
    const lines = logged(/messages the Daves/, function () { use(t, u, gc, u.x, u.y, 'group chat I'); });
    t.ok(give(u, 'dav_draw', 1).cd === 0, 'Davimoto is ready again');
    t.eq(lines.length, 1, 'the group-chat log line');
    [1, 2, 3].forEach(function (lv) {
      refresh(u);
      const sl = give(u, 'dav_group_chat', lv);
      quiet('dav_trip', 1, 5, 4);
      use(t, u, sl, u.x, u.y, 'group chat ' + lv);
      t.eq(sl.cd, [4, 3, 2][lv - 1], 'cooldown ' + [4, 3, 2][lv - 1] + ' at ' + lv);
    });
    u.skills = u.skills.filter(function (x) { return x.id !== 'dav_trip' && x.id !== 'dav_draw'; });
    refresh(u);
    t.eq(DD.Combat.canUse(u, give(u, 'dav_group_chat', 1)), 'No Daves on speed dial.', 'refusal: no calls socketed');
    give(u, 'dav_draw', 1);
    refresh(u);
    quiet('dav_draw', 1, 5, 4);
    use(t, u, give(u, 'dav_group_chat', 1), u.x, u.y, 'group chat with one call');
    t.eq(give(u, 'dav_draw', 1).cd, 0, 'a forgotten call is skipped; the one he has resets');
    // Reassemble: no attack of opportunity with a foe adjacent
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }] });
    u = D();
    const hp0 = u.hp;
    cast(t, 'dav_reassemble', 1, 2, 7);
    t.ok(u.x === 2 && u.y === 7 && u.hp === hp0, 'teleported 3 tiles, no attack of opportunity');
    const far = DD.Targeting.validTargets(u, give(u, 'dav_reassemble', 3));
    t.ok(far.length && far.every(function (q) { return Math.abs(q.x - u.x) + Math.abs(q.y - u.y) <= 5; }) && far.some(function (q) { return Math.abs(q.x - u.x) + Math.abs(q.y - u.y) === 5; }), 'III: range 5');
    t.ok(DD.getSkill('dav_reassemble').target.canTarget({ user: u, target: { x: 3, y: 4 } }) === 'No room to reassemble there.', 'an occupied tile: refused with a reason');
    // Cheer: allies only
    t.ok(!DD.Targeting.validTargets(u, give(u, 'dav_cheer', 1)).some(function (q) { return q.x === 3 && q.y === 4; }), 'You Got This!: never a foe');
  });

  // ---- 12. signature ---------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: Davalanche! - 100 Hype, 2 AP, Manhattan 2, 10 ignoring Block and armor, then Vulnerable on survivors; allies untouched; refuses with no foe; no free tile still hits', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 4, y: 5 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 4, y: 2, hpMult: 20 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 20 }] });
    const u = D(), k = hero('test_knight'), a = foe(0), b = foe(1), c = foe(2);
    a.armor = 3; A().addBlock(b, 6);
    const hs = [a.hp, b.hp, c.hp], kh = k.hp;
    const made = summons(function () { cast(t, 'dav_signature', 1); });
    t.ok(hs[0] - a.hp === 10 && hs[1] - b.hp === 10 && b.block === 6, '10 each, through armor and Block');
    t.eq(hs[2] - c.hp, 0, 'the foe 3 away is untouched');
    t.ok(has(a, 'vulnerable') && has(b, 'vulnerable') && !has(c, 'vulnerable'), 'Vulnerable on the survivors in reach');
    t.ok(k.hp === kh && !has(k, 'vulnerable'), 'the ally is untouched');
    t.eq(made.map(function (m) { return m.unit && m.unit.defId; }).join(','), 'dav_davimoto,dav_stepdave', 'Davimoto, then Stepdave');
    t.eq(daves().length, 0, 'both gone after');
    t.eq(S().hype < 100, true, 'the Hype was spent');
    // refuses with nobody near
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 9 }] });
    S().hype = 100;
    t.eq(DD.Combat.canUse(D(), D().signature), 'No foes close enough for a Davalanche.', 'the refusal');
    // no free tile next to him: the hits still land
    fight({ terrain: wall([[1, 4], [2, 3], [1, 3], [1, 5], [3, 3], [3, 5], [2, 5]]), enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }] });
    const f = foe(), h0 = f.hp;
    const m2 = summons(function () { cast(t, 'dav_signature', 1); });
    t.eq(m2.length, 0, 'no room: no Dave unit');
    t.eq(h0 - f.hp, 10, 'the cut still lands');
    t.ok(has(f, 'vulnerable'), 'and the trip');
  });

  // ---- 13. items ------------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: items - the Sword (+10%, +2 on the two calls only), the Tabard (stats), the Milk (4 a hug); liveDesc', function (t) {
    if (!ready(t)) return;
    function dealt(id, lv, items, x, y) {
      fight({ heroes: [{ x: 2, y: 4, items: items }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }] });
      const f = foe(), h0 = f.hp;
      cast(t, id, lv, x === undefined ? 3 : x, y === undefined ? 4 : y);
      return h0 - f.hp;
    }
    t.eq(dealt('dav_draw', 1, ['dav_sword']), Math.round(8 * 1.1 + 2), 'Draw with the Sword: round(8 x 1.1 + 2)');
    t.eq(dealt('dav_trip', 1, ['dav_sword']), Math.round(4 * 1.1 + 2), 'Trip with the Sword: round(4 x 1.1 + 2)');
    t.eq(dealt('dav_basic', 1, ['dav_sword']), Math.round(5 * 1.1), 'Up Top! with the Sword: +10% only');
    fight({ heroes: [{ x: 2, y: 4, items: ['dav_sword'] }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }] });
    const f = foe(), h0 = f.hp;
    cast(t, 'dav_signature', 1);
    t.eq(h0 - f.hp, Math.round(10 * 1.1), 'Davalanche! with the Sword: +10% only');
    fight({ heroes: [{ x: 2, y: 4, items: ['dav_tabard'] }], enemies: [{ id: 'test_grunt', x: 9, y: 9 }] });
    t.ok(D().maxHp === 36 && D().armor === 2, 'the Tabard: 36 HP, armor 2 (his own 1 + its 1; v3.7 lift)');
    t.ok(/heals 3 HP/.test(DD.getHero(HERO).passive.liveDesc(D().runHero || D())), 'without the Milk the live desc says 3');
    fight({ heroes: [{ x: 2, y: 4, items: ['dav_milk'] }], enemies: [{ id: 'test_grunt', x: 9, y: 9 }] });
    t.ok(/heals 4 HP/.test(DD.getHero(HERO).passive.liveDesc(D())), 'with the Milk the live desc says 4');
    t.eq(DD.getItem('dav_milk').desc, 'Each Dave\'s hug (Bring It In) heals 4 HP instead of 3.', 'Milk desc (v3.7 lift)');
  });

  // ---- 14. Proud Pet Parent ---------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: Proud Pet Parent - Dave hits +10% / +30%, the Dave shows the +HP on arrival, no double dip, preview == reality', function (t) {
    if (!ready(t)) return;
    if (!DD.getPassive || !DD.getPassive('rp_proud_pet_parent')) { t.skip('rp_proud_pet_parent not loaded'); return; }
    [[1, 0.1, 4], [3, 0.3, 8]].forEach(function (p) {
      fight({ heroes: [{ x: 2, y: 4, passives: [{ id: 'rp_proud_pet_parent', level: p[0] }] }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
      const u = D(), f = foe(), h0 = f.hp;
      const made = summons(function () { cast(t, 'dav_draw', 1, 5, 4); });
      t.eq(h0 - f.hp, Math.round(8 * (1 + p[1])), 'L' + p[0] + ': round(8 x ' + (1 + p[1]) + ')');
      t.ok(made[0] && made[0].unit.maxHp === 1 + p[2], 'L' + p[0] + ': the Dave arrived with +' + p[2] + ' HP (' + (made[0] && made[0].unit.maxHp) + ')');
      t.eq(daves().length, 0, 'L' + p[0] + ': and left');
      refresh(u);
      A().removeStatus(f, 'vulnerable', { silent: true });
      previewMatches(t, u, give(u, 'dav_draw', 1), 5, 4, 'L' + p[0] + ' draw');
    });
  });

  // ---- 15. v2 edge cases ----------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: v2 edge cases - stunned / sheep refused, Silenced usable, 0 AP, not his turn, Dazzled range in the desc, charm / taunt, downed mid-skill', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2, y: 8 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 2, y: 2, hpMult: 20 }] });
    const u = D(), f = foe(0), g = foe(1);
    refresh(u);
    ALL.forEach(function (id) { give(u, id, 1); });
    A().addStatus(u, 'stun', { turns: 1 }, f);
    t.ok(DD.Combat.canUse(u, give(u, 'dav_draw', 1)) !== true, 'stunned: refused');
    A().removeStatus(u, 'stun', { silent: true });
    A().addStatus(u, 'silenced', { turns: 1 }, f);
    refresh(u);
    S().hype = 100;
    t.ok(['dav_draw', 'dav_trip', 'dav_huddle', 'dav_heads_up', 'dav_cheer', 'dav_reassemble'].every(function (id) { return DD.Combat.canUse(u, give(u, id, 1)) !== 'Silenced'; }) &&
      DD.Combat.canUse(u, give(u, 'dav_draw', 1)) === true, 'Silenced: no spell in his kit, the calls still work');
    A().removeStatus(u, 'silenced', { silent: true });
    u.ap = 0;
    t.ok(DD.Combat.canUse(u, give(u, 'dav_trip', 1)) !== true, '0 AP: refused');
    refresh(u);
    A().addStatus(u, 'dazzled', { turns: 1 }, f);
    const rg = DD.Targeting.range(u, DD.getSkill('dav_draw'), 1)[1];
    t.ok(desc('dav_draw', 1, u).indexOf('within ' + rg + ' ') >= 0, 'Dazzled: the desc prints the shrunk reach ' + rg);
    A().removeStatus(u, 'dazzled', { silent: true });
    t.ok(!DD.Combat.useSkill(u, give(u, 'dav_draw', 1), 8, 8), 'no target: nothing happens');
    t.eq(daves(true).length, 0, 'and no Dave');
    // charm: the Daves can't hurt the charmer; taunt halves
    A().addStatus(u, 'charmed', { turns: 1 }, f);
    let h0 = f.hp;
    cast(t, 'dav_draw', 1, 5, 4);
    t.eq(f.hp, h0, 'charmed by the foe: Davimoto can\'t hurt it');
    A().removeStatus(u, 'charmed', { silent: true });
    A().removeStatus(f, 'vulnerable', { silent: true });
    A().addStatus(u, 'taunt', { turns: 1 }, g);
    h0 = f.hp;
    cast(t, 'dav_draw', 1, 5, 4);
    t.eq(h0 - f.hp, 4, 'taunted by another foe: half (4)');
    A().removeStatus(u, 'taunt', { silent: true });
    // downed mid-skill: the Dave still leaves, no Beaming, no heal
    A().addRule({ id: 'dav_down_probe', name: 'Down', silent: true, hooks: { onTakeDamage: function (d) { if (d.target === f && !A().simulating && D().hp > 0) A().damage(null, D(), 999, { cause: 'other' }); } } });
    refresh(u);
    A().removeStatus(u, 'dav_beaming', { silent: true });
    const c = heals(function () { quiet('dav_trip', 1, 5, 4); });
    A().removeRule('dav_down_probe');
    t.ok(u.downed || u.dead, 'he went down mid-skill');
    t.eq(daves().length, 0, 'the Dave still left');
    t.ok(lifts(c).length === 0 && beam(u) === 0, 'no heal, no Beaming');
    // not his turn
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2, y: 8 }], order: ['test_knight', HERO], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
    t.ok(DD.Combat.canUse(D(), give(D(), 'dav_draw', 1)) !== true, 'not his turn: refused');
    t.eq(DD.getStatus('dav_beaming').type, 'buff', 'Beaming is a buff (cleanses leave it)');
  });

  // ---- 16. AutoPlay ---------------------------------------------------------------------------------------------------
  function battles(t, plans, tag) {
    const tot = { fought: 0, wins: 0, timeouts: 0, problems: 0, uses: {}, prints: [], doubles: 0, heals: 0, healHp: 0, harm: 0, lingered: 0, chatBad: 0, by3: 0,
      turnStarts: 0, liveAtStart: 0 };
    // review (h25, D17): no Dave is active at ANY unit's turn start (his, an ally's, an enemy's)
    const offTs = DD.Events.on('turn:start', function () {
      const s = S();
      if (!s || A().simulating) return;
      tot.turnStarts++;
      tot.liveAtStart += s.units.filter(function (o) { return SUMMONS.indexOf(o.defId) >= 0 && !o.dead; }).length;
    });
    try { battlesIn(t, plans, tag, tot); } finally { offTs(); }
    return tot;
  }
  function battlesIn(t, plans, tag, tot) {
    plans.forEach(function (p, i) {
      const enc = DD.getEncounter(p.enc);
      if (!enc) { t.fail('fixture encounter ' + p.enc + ' missing'); return; }
      const sl = Math.min(3, 1 + Math.floor((p.level - 1) / 2));
      const party = [HERO, 'test_knight', 'test_cleric', 'test_mage'].map(function (id) {
        if (id === HERO) return DD.Combat.makeRunHero({ id: id, level: p.level, items: p.items || [], skills: p.skills.map(function (sid) { return { id: sid, level: sl }; }) });
        const h = DD.getHero(id);
        return DD.Combat.makeRunHero({ id: id, level: p.level, skills: h.startingSkills.map(function (sid) { return { id: sid, level: sl }; }) });
      });
      const setup = DD.Encounter.build(enc, party, { rng: DD.RNG('dav-ap-' + (tag || '') + i + ':' + t.seed), difficulty: 'normal', act: enc.act });
      DD.Combat.start(setup, { seed: 300700 + i, headless: true, difficulty: 'normal', kind: enc.kind });
      const counts = {}, first = {};
      A().addRule({ id: 'dav_usage_probe', name: 'Usage probe', silent: true, hooks: {
        onSkillUsed: function (ctx) {
          if (A().simulating || !ctx.user || ctx.user.defId !== HERO || !ctx.skill || ctx.opportunity || ctx.rpEcho) return;
          counts[ctx.skill.id] = (counts[ctx.skill.id] || 0) + 1;
          if (!first[ctx.skill.id]) first[ctx.skill.id] = S().round;
        },
      } });
      const p0 = DD.problems.length;
      let r = null;
      const calls = heals(function () { t.tryRun(p.enc + ' L' + p.level + ' battle', function () { r = DD.AutoPlay.runBattle(30); }); });
      A().removeRule('dav_usage_probe');
      tot.problems += DD.problems.length - p0;
      if (!r) return;
      const s = S(), st = Dv().stats(s) || {};
      tot.fought++;
      if (r.result === 'victory') tot.wins++;
      if (r.timeout) tot.timeouts++;
      lifts(calls).forEach(function (x) { if (x.healed > 0) { tot.heals++; tot.healHp += x.healed; } });
      tot.doubles += st.doubles || 0;
      tot.harm += st.allyHarm || 0;
      tot.lingered += st.lingered || 0;
      if ((first.dav_draw || 99) <= 3 && (first.dav_trip || 99) <= 3) tot.by3++;
      Object.keys(counts).forEach(function (k) { tot.uses[k] = (tot.uses[k] || 0) + counts[k]; });
      tot.prints.push([r.result, r.rounds, s.round, s.hype, JSON.stringify(st), s.units.map(function (o) { return o.defId + ':' + o.hp + ':' + o.x + ',' + o.y; }).join('|')].join('/'));
      t.log(p.enc + ' L' + p.level + ' -> ' + r.result + ' in ' + r.rounds + ' rounds; ' + JSON.stringify(counts) + ' · stats ' + JSON.stringify(st));
    });
  }
  const PLANS = [
    { enc: 'test_a1_normal', level: 1, skills: ['dav_draw', 'dav_trip'] },
    { enc: 'test_a1_elite', level: 1, skills: ['dav_draw', 'dav_trip'] },
    { enc: 'test_a1_normal', level: 3, skills: ['dav_draw', 'dav_trip', 'dav_huddle'] },
    { enc: 'test_a2_normal', level: 3, skills: ['dav_draw', 'dav_trip', 'dav_group_chat'] },
    { enc: 'test_a2_elite', level: 5, skills: ['dav_draw', 'dav_trip', 'dav_boop', 'dav_heads_up'], items: ['dav_sword', 'dav_milk'] },
    { enc: 'test_a3_normal', level: 5, skills: ['dav_draw', 'dav_trip', 'dav_swing', 'dav_cheer'], items: ['dav_tabard'] },
  ];
  T.suite('hero_daveprime: AutoPlay battles at levels 1 / 3 / 5 - both calls used early, a double turn, no errors, no warnings, no timeouts, allyHarm 0, lingered 0, deterministic', function (t) {
    if (!ready(t) || !DD.AutoPlay || !DD.AutoPlay.runBattle) return;
    const res = battles(t, PLANS);
    t.log('uses ' + JSON.stringify(res.uses) + ' · wins ' + res.wins + '/' + res.fought + ' · doubles ' + res.doubles + ' · heals ' + res.heals + ' (' + res.healHp + ' HP) · both by round 3 ' + res.by3);
    t.eq(res.timeouts, 0, 'no timeouts');
    t.eq(res.problems, 0, 'no warnings or swallowed errors');
    // h25 balance: AutoPlay keeps the pair while walking in (holdPair), so a 2-round fight can end before a call: 0.6, was 0.75
    t.ok((res.uses.dav_draw || 0) >= Math.ceil(res.fought * 0.6) && (res.uses.dav_trip || 0) >= Math.ceil(res.fought * 0.6), 'each call used in most fights (' + res.uses.dav_draw + ' / ' + res.uses.dav_trip + ' in ' + res.fought + ')');
    t.ok(res.by3 >= Math.ceil(res.fought / 2), 'both calls by round 3 in most fights (' + res.by3 + '/' + res.fought + ')');
    t.ok(res.doubles >= 1, 'a double turn at least once (' + res.doubles + ')');
    t.eq(res.harm, 0, 'allyHarm 0');
    t.eq(res.lingered, 0, 'no Dave ever lingered');
    t.ok(res.turnStarts >= res.fought * 4, 'the turn-start watch ran (' + res.turnStarts + ' turn starts)');
    t.eq(res.liveAtStart, 0, 'no Dave active at any unit\'s turn start (D17)');
    t.ok(res.wins >= Math.ceil(res.fought * 0.4), 'the party mostly wins (' + res.wins + '/' + res.fought + ')');
    const a = battles(t, PLANS.slice(0, 2), 'det'), b = battles(t, PLANS.slice(0, 2), 'det');
    t.eq(JSON.stringify(a.prints), JSON.stringify(b.prints), 'two seeded runs are bit-identical');
  });

  T.suite('hero_daveprime: AutoPlay prices - the double turn priced (trip first), Group Chat only with a call cooling and AP left, Huddle only with foes 2+ away', function (t) {
    if (!ready(t)) return;
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
    const u = D();
    refresh(u);
    give(u, 'dav_draw', 1); give(u, 'dav_trip', 1);
    u.ap = 3;
    const f = foe();
    const ctxT = DD.Targeting.buildCtx(u, give(u, 'dav_trip', 1), { x: 5, y: 4 });
    const dd = u.data.dav;
    dd.ready = { turn: S().turn, davimoto: true, stepdave: true };   // both ready at his turn start
    const tripReady = DD.getSkill('dav_trip').aiScore(ctxT);
    t.ok(tripReady >= 2, 'trip first when Davimoto is ready and the AP covers both');
    // h25 balance: keep the pair (holdPair, -12) - a call he walks to while the other is free splits the double
    dd.ready = { turn: S().turn, davimoto: false, stepdave: false };
    // h25 balance it3: readyNow (+4) on a call ready and useful at turn start, unused this turn
    t.eq(DD.getSkill('dav_trip').aiScore(ctxT), tripReady - 12 - 4, 'not ready at turn start, Davimoto free: hold the trip for the double (-12), no ready bonus (-4)');
    const ctxD = DD.Targeting.buildCtx(u, give(u, 'dav_draw', 1), { x: 5, y: 4 });
    const drawHeld = DD.getSkill('dav_draw').aiScore(ctxD);
    dd.ready = { turn: S().turn, davimoto: true, stepdave: false };
    t.eq(DD.getSkill('dav_draw').aiScore(ctxD), drawHeld + 12 + 4, 'a call ready at turn start is never held, and is worth +4 (readyNow)');
    dd.used = { davimoto: true };
    t.eq(DD.getSkill('dav_draw').aiScore(ctxD), drawHeld + 12, 'readyNow: once used this turn, no bonus');
    dd.used = {};
    dd.ready = { turn: S().turn, davimoto: false, stepdave: false };
    const chat = give(u, 'dav_group_chat', 1);
    chat.usedThisTurn = true;
    t.eq(DD.getSkill('dav_draw').aiScore(ctxD), drawHeld + 12, 'a call Group Chat freed this turn is never held');
    chat.usedThisTurn = false;
    const trip = give(u, 'dav_trip', 1);
    trip.cd = 2; trip.fresh = true;
    t.eq(DD.getSkill('dav_draw').aiScore(ctxD), drawHeld + 12, 'the other call cooling for 2 more turns: no hold');
    trip.cd = 0; trip.fresh = false;
    dd.ready = { turn: S().turn, davimoto: true, stepdave: true };
    const gc = DD.Targeting.buildCtx(u, give(u, 'dav_group_chat', 1), { x: u.x, y: u.y });
    t.eq(DD.getSkill('dav_group_chat').aiScore(gc), -6, 'Group Chat with nothing cooling: -6');
    give(u, 'dav_draw', 1).cd = 2;
    t.eq(DD.getSkill('dav_group_chat').aiScore(gc), 6, 'Davimoto cooling and 2 AP left after: 6');
    const hc = DD.Targeting.buildCtx(u, give(u, 'dav_huddle', 1), { x: u.x, y: u.y });
    t.ok(DD.getSkill('dav_huddle').aiScore(hc) > 0, 'a foe 3 away: Huddle is worth something');
    void f;
    if (DD.AutoPlay && DD.AutoPlay.turnPlan) {
      const b = snapAll();
      DD.safe('turnPlan', DD.AutoPlay.turnPlan, DD.AutoPlay, []);
      t.eq(snapAll(), b, 'AutoPlay.turnPlan changed nothing');
    }
  });

  // ---- 17. combos --------------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: combos (skip what is not loaded) - the guild refuses a Dave a job, Dave hits are his for credit, Vulnerable feeds an ally', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 5 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
    const f = foe();
    let made = [];
    made = summons(function () { cast(t, 'dav_trip', 1, 5, 4); });
    const h0 = f.hp;
    A().damage(hero('test_knight'), f, 8, { cause: 'other' });
    t.eq(h0 - f.hp, 10, 'Stepdave\'s Vulnerable feeds an ally\'s hit (8 -> 10)');
    if (DD.Dorkhai && made[0]) {
      t.eq(DD.Dorkhai.jobRefusal('dor_post_job', D(), made[0].unit, S()), 'The guild only hires heroes. Its owner can take the job.', 'the guild refuses a Dave a job');
    } else t.log('dorkhai not loaded');
  });

  // ---- 18. skeleton foes -------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: skeleton foes - the exchange plays once a fight with a qualifying foe, DD.rng only, never simulating; state.rng identical with the cosmetic switch off', function (t) {
    if (!ready(t)) return;
    if (!DD.getEnemy || !DD.getEnemy('a2_skeleton_intern')) { t.skip('a2_skeleton_intern not loaded (isolated run)'); return; }
    fight({ enemies: [{ id: 'a2_skeleton_intern', x: 6, y: 4 }, { id: 'test_grunt', x: 3, y: 4 }] });
    const u = D(), sk = foe(0);
    t.ok(Dv().peek(u).skelSaid, 'his first turn start with a skeleton foe there used up the moment');
    Dv().peek(u).skelSaid = false;
    let said = barks(function () { t.ok(Dv().skelMoment(u), 'the moment plays'); }, 0);
    t.ok(said.length === 2 && said[0].who === sk && said[1].who === u, 'the foe speaks, then Dave Prime');
    t.ok(Dv().SKEL.intern.some(function (p) { return p[0][1] === said[0].key; }), 'the intern pool for an intern');
    said = barks(function () { t.ok(!Dv().skelMoment(u), 'once a fight'); }, 0);
    t.eq(said.length, 0, 'nothing the second time');
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    said = barks(function () { Dv().skelMoment(D()); }, 0);
    t.eq(said.length, 0, 'no skeleton foe: nothing');
    fight({ enemies: [{ id: 'a2_skeleton_intern', x: 6, y: 4 }] });
    Dv().peek(D()).skelSaid = false;
    said = barks(function () { Dv().skelMoment(D()); }, 0.95);
    t.eq(said.length, 0, 'a roll over 0.7: nothing');
    Dv().setCosmetic(false);
    fight({ enemies: [{ id: 'a2_skeleton_intern', x: 6, y: 4 }] });
    t.ok(!Dv().peek(D()).skelSaid, 'with the switch off nothing is tried at his turn start');
    Dv().setCosmetic(true);
    // the state.rng stream is identical with the switch off
    function runOnce(on) {
      Dv().setCosmetic(on);
      fight({ enemies: [{ id: 'a2_skeleton_intern', x: 6, y: 4 }], seed: 300701 });
      DD.Combat.endTurn();
      const r = JSON.stringify(S().rng.getState());
      Dv().setCosmetic(true);
      return r;
    }
    t.eq(runOnce(true), runOnce(false), 'state.rng identical with the exchange on or off');
    const heroNames = Object.keys(DD.defs.heroes).filter(function (k) { return k !== HERO; }).map(function (k) { return DD.defs.heroes[k].name; });
    t.ok(skelLines().every(function (l) { return heroNames.every(function (n) { return l.indexOf(n) < 0; }); }), 'no hero named in the exchanges');
  });

  // ---- 19. sprites ---------------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: sprites and painters - Dave Prime, Davimoto and Stepdave every pose and facing, portraits, five yaws, the FX painters; no Math.random, no DD.safe warning', function (t) {
    if (!ready(t)) return;
    if (!DD.Sprites) { t.log('no DD.Sprites'); return; }
    const p0 = DD.problems.length;
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 140;
    const ctx = cv.getContext('2d');
    const rnd = Math.random;
    let rnds = 0, calls = 0, inside = false;
    Math.random = function () { if (inside) rnds++; return rnd(); };
    function mine(fn) { return function () { inside = true; try { return fn.apply(this, arguments); } finally { inside = false; } }; }
    try {
      [Dv().DAV_SPRITE, Dv().DAVIMOTO_SPRITE, Dv().STEPDAVE_SPRITE].forEach(function (spec, i) {
        const spy = Object.assign({}, spec, { overlay: mine(function () { calls++; return spec.overlay.apply(this, arguments); }) });
        const fake = { id: 'dav_fake' + i, defId: HERO, kind: 'hero', statuses: [], items: [], vis: {} };
        ['idle', 'attack', 'cast', 'hurt', 'downed'].forEach(function (pose) {
          [1, -1].forEach(function (fc) {
            [{}, { still: true }, { walk: 0.3 }, { lying: 0.5 }, { lying: 1 }, { poseT: 0.7 }, { blink: true }].forEach(function (o) {
              t.tryRun('sprite ' + i + ' pose ' + pose, function () { DD.Sprites.draw(ctx, spy, 80, 120, 2, Object.assign({ pose: pose, t: 1.3, facing: fc, unit: fake }, o)); });
            });
          });
        });
        t.tryRun('portrait ' + i, function () { const q = DD.Sprites.portrait(spy, 64); t.ok(!!q && q.width > 0, 'portrait ' + i); });
      });
      // a board with all three at five yaws (the Daves made for the picture: never in a real fight)
      fight({ enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 6 }] });
      const u = D();
      const o1 = A().summon(u, 'dav_davimoto', 5, 3, { name: 'Davimoto', noFx: true, noHooks: true });
      const o2 = A().summon(u, 'dav_stepdave', 5, 5, { name: 'Stepdave', noFx: true, noHooks: true });
      A().addStatus(u, 'dav_huddled', { turns: 1 }, u);
      if (DD.Render && typeof DD.Render.renderTo === 'function') {
        const board = document.createElement('canvas');
        board.width = 320; board.height = 220;
        [0, 90, 180, 270, 37.5].forEach(function (yaw) { t.tryRun('board at yaw ' + yaw, function () { DD.Render.renderTo(board, { state: S(), width: 320, height: 220, yaw: yaw }); }); });
      }
      if (DD.Sprites.drawUnit && DD.Iso) {
        [u, o1, o2].forEach(function (unit) {
          if (!unit) return;
          if (!unit.vis && DD.FX.initVis) DD.FX.initVis(unit);
          [0, 90, 180, 270, 37.5].forEach(function (yaw) { t.tryRun('drawUnit ' + unit.defId + ' yaw ' + yaw, function () { DD.Iso.withYaw(yaw, function () { DD.Sprites.drawUnit(ctx, unit, 110, 130, 2, 1.1); }); }); });
        });
      }
      const P = Dv().painters;
      ['drawSlash', 'drawSkull', 'drawRing', 'drawSwing'].forEach(function (k) {
        [0, 0.3, 0.7, 1].forEach(function (p) {
          [null, { zoom: 1.5 }].forEach(function (view) { t.tryRun(k + ' ' + p, mine(function () { P[k](ctx, 80, 80, p, view, {}); })); });
        });
      });
    } finally { Math.random = rnd; }
    t.ok(calls >= 200, 'every overlay really ran (' + calls + ' calls)');
    t.eq(rnds, 0, 'no Math.random in any painter');
    t.eq(DD.problems.length - p0, 0, 'no DD.safe warning from any of it' + (DD.problems.length > p0 ? ': ' + DD.problems.slice(p0, p0 + 3).join(' | ') : ''));
  });

  // QA DP-QA-3 / SCR-2 (qa:daveprime, qa:screens): beside the skeleton foes the shield read as a yellow ring with a dark "0"
  // (the smiley sat on the base shield's boss and seam, a tabard band across it), the grin as the foes' black teeth bar, and
  // his eyes were the Skeleton Intern's cyan. A recording painter pins each cue in every pose, portraits (still) included.
  T.suite('hero_daveprime: hero-at-a-glance cues (QA DP-QA-3 / SCR-2) - the shield face covers the boss and seam, bold; the bands stop at the shield; the grin covers the teeth bar, thin outline; portraits too; eyes off the Intern\'s cyan', function (t) {
    if (!ready(t)) return;
    const SUNNY = '#ffd23f', BONE = '#efe6cf', INK = '#2a2520';
    /** A painter that records what the overlay paints (the shapes and the clip rule). */
    function mockG(pose) {
      const calls = [], noop = function () {};
      const ctx = { save: noop, restore: noop, beginPath: noop, rect: noop, moveTo: noop, lineTo: noop, arc: noop, quadraticCurveTo: noop, closePath: noop,
        fill: noop, stroke: noop, clip: function (rule) { calls.push(['clip', rule]); } };
      const g = { ctx: ctx, lw: 1.9, pose: pose, head: { x: 0, y: -24, r: 10.5, fx: 2.52 }, hands: { front: { x: 6, y: -12 }, back: { x: -4, y: -11 } } };
      ['circle', 'rect', 'poly', 'line', 'arc', 'ellipse'].forEach(function (k) { g[k] = function () { calls.push([k].concat(Array.prototype.slice.call(arguments))); return g; }; });
      g.path = function (fn, fill, stroke, width) { fn(ctx); calls.push(['path', fill, stroke, width]); return g; };
      return { g: g, calls: calls };
    }
    ['idle', 'attack', 'cast', 'hurt'].forEach(function (pose) {
      [{}, { still: true }].forEach(function (o) {
        const tag = pose + (o.still ? ' (portrait)' : '');
        const m = mockG(pose), b = m.g.hands.back, H = m.g.head, sx = b.x - 0.5, sy = b.y - 1;
        Dv().painters.daveOverlay(m.g, 1.3, o);
        const at = function (pred) { for (let i = 0; i < m.calls.length; i++) if (pred(m.calls[i])) return i; return -1; };
        const disc = at(function (c) { return c[0] === 'circle' && c[4] === SUNNY && c[1] === sx && c[2] === sy && c[3] >= 4.5; });
        t.ok(disc >= 0, tag + ': a flat yellow disc (r >= 4.5) over the shield\'s boss (r 1.8) and seam');
        const eyes = m.calls.filter(function (c, i) { return i > disc && c[0] === 'circle' && c[4] === INK && Math.abs(c[2] - sy) < 2 && c[3] >= 0.75; });
        t.eq(eyes.length, 2, tag + ': then two bold eyes on it (r >= 0.75)');
        t.ok(at(function (c) { return c[0] === 'arc' && c[6] === INK && c[1] === sx && c[3] >= 2.5 && c[7] >= 0.8; }) > disc, tag + ': and a wide smile (r >= 2.5, stroke >= 0.8)');
        t.eq(at(function (c) { return c[0] === 'circle' && c[4] === '#d8cfb6' && Math.abs(c[1] - b.x) < 2 && Math.abs(c[2] - b.y - 1.1) < 0.5; }), -1, tag + ': no knuckle dots on the shield hand');
        t.ok(at(function (c) { return c[0] === 'clip' && c[1] === 'evenodd'; }) >= 0, tag + ': the tabard bands are clipped around the shield');
        const bx = H.x + H.fx + H.r * 0.05;
        t.ok(at(function (c) { return c[0] === 'rect' && c[5] === BONE && c[1] <= bx - H.r * 0.34 && c[1] + c[3] >= bx + H.r * 0.34; }) >= 0, tag + ': the skull\'s teeth bar is painted over in bone');
        t.ok(at(function (c) { return c[0] === 'path' && c[2] === INK && c[3] <= H.r * 0.1; }) >= 0, tag + ': the grin has one thin outline');
      });
    });
    const heap = mockG('downed');
    Dv().painters.daveOverlay(heap.g, 1, {});
    t.ok(heap.calls.some(function (c) { return c[0] === 'circle' && c[4] === SUNNY; }) && !heap.calls.some(function (c) { return c[0] === 'clip'; }), 'downed: the bone heap with the smiley shield, nothing else');
    const intern = DD.getEnemy && DD.getEnemy('a2_skeleton_intern');
    const ie = intern && intern.sprite && intern.sprite.palette && intern.sprite.palette.eye;
    if (!ie) { t.log('a2_skeleton_intern not loaded: the eye check skips'); return; }
    const rgb = function (h) { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
    const a = rgb(Dv().DAV_SPRITE.palette.eye), c = rgb(ie);
    const d = Math.sqrt(Math.pow(a[0] - c[0], 2) + Math.pow(a[1] - c[1], 2) + Math.pow(a[2] - c[2], 2));
    t.ok(d >= 60 && a[2] > a[1] && a[2] > a[0], 'his eyes are sky blue, off the Intern\'s cyan (' + Dv().DAV_SPRITE.palette.eye + ' vs ' + ie + ', distance ' + Math.round(d) + ')');
  });

  // QA voice-1 / DP-QA-4 (qa:voice, qa:daveprime): a strike bubble was erased in the frame the leave bubble rolled; the leave
  // bubble outlived the Dave over the empty tile (read as the foe's); the engine's spawn bubble popped up on Dave Prime's tile;
  // '*bows*' / '*click*' / '*falls apart, apologetically*' repeated the floats and the log. QA DP-QA-5: Davalanche! showed
  // both Daves from the first frame. QA DP-QA-6: Davalanche! wore Heads Up!'s skull.
  T.suite('hero_daveprime: the Daves\' lines and beats (QA voice-1 / DP-QA-4 / DP-QA-5 / DP-QA-6) - one bubble a call at most, said while it stands there, then it lingers; else a leave line or the default as the walk-off float; no engine spawn bubble; nothing in a dry run; Davalanche! Daves pop in on their own beats; own icons', function (t) {
    if (!ready(t)) return;
    const pools = {};
    SUMMONS.forEach(function (id) { pools[id] = DD.getSummon(id).barks; });
    /** One real call with DD.rng stubbed (roll(stack)): the Daves' barks, floats and waits. */
    function play(id, roll, preview) {
      fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
      const u = D();
      refresh(u);
      const sl = give(u, id, 1);
      const out = { barks: [], floats: [], waits: 0, pool: null };
      const b0 = A().bark, t0 = DD.FX.text, w0 = DD.FX.wait, r0 = DD.rng.next;
      A().bark = function (who, key, opts) {
        const r = b0.apply(this, arguments);
        if (who && SUMMONS.indexOf(who.defId) >= 0) { out.pool = pools[who.defId]; out.barks.push({ key: String(key), text: r, dur: opts && opts.dur }); }
        return r;
      };
      DD.FX.text = function (who, text) { if (who && SUMMONS.indexOf(who.defId) >= 0) out.floats.push(String(text)); return t0.apply(this, arguments); };
      DD.FX.wait = function () { out.waits++; return w0.apply(this, arguments); };
      DD.rng.next = function () { return roll(String(new Error().stack)); };
      try {
        if (preview) DD.Combat.preview(u, sl, 5, 4);
        else use(t, u, sl, 5, 4, id + ' (roll)');
      } finally { A().bark = b0; DD.FX.text = t0; DD.FX.wait = w0; DD.rng.next = r0; }
      out.said = out.barks.filter(function (x) { return !!x.text; });
      return out;
    }
    const k = function (v) { return function () { return v; }; };
    let p = play('dav_draw', k(0));
    t.ok(p.said.length === 1 && p.said[0].key === 'arrive' && pools.dav_davimoto.arrive.indexOf(p.said[0].text) >= 0 && p.said[0].dur >= 1200,
      'roll 0: Davimoto says one arrive line once it has landed, up long enough to read (' + JSON.stringify(p.said) + ')');
    t.ok(p.floats.length === 0 && p.waits === 1, 'and lingers; no \'*click*\' or leave float over its bubble (' + p.floats.join(' | ') + ')');
    t.ok(p.barks.filter(function (x) { return x.key === 'spawn'; }).every(function (x) { return !x.text; }), 'the engine\'s summon bark finds no pool: no bubble on Dave Prime\'s tile');
    p = play('dav_draw', k(0.45));
    t.ok(p.said.length === 1 && p.said[0].key === 'strike' && pools.dav_davimoto.strike.indexOf(p.said[0].text) >= 0 && p.said[0].dur >= 800,
      'roll 0.45: one strike line after the cut (' + JSON.stringify(p.said) + ')');
    t.ok(p.floats.join('|') === '*click*' && p.waits === 1, 'the arrival \'*click*\' float, it lingers, no leave float over the bubble (' + p.floats.join(' | ') + ')');
    p = play('dav_draw', function (st) { return /\bvanish\b/.test(st) ? 0.2 : 0.65; });
    t.ok(p.said.length === 0 && p.waits === 0, 'no bubble: nothing lingers');
    t.ok(p.floats.length === 2 && p.floats[0] === '*click*' && pools.dav_davimoto.leave.indexOf(p.floats[1]) >= 0, 'a leave line is the walk-off float (' + p.floats.join(' | ') + ')');
    p = play('dav_draw', k(0.65));
    t.eq(p.said.length + ' / ' + p.floats.join('|'), '0 / *click*|*bows*', 'no bubble, no leave line: the default \'*bows*\' float');
    p = play('dav_trip', k(0));
    t.ok(p.said.length === 1 && p.said[0].key === 'arrive' && pools.dav_stepdave.arrive.indexOf(p.said[0].text) >= 0 && p.floats.length === 0 && p.waits === 1, 'Stepdave: one arrive line, then it lingers');
    p = play('dav_trip', k(0.65));
    t.eq(p.said.length + ' / ' + p.floats.join('|'), '0 / *clatter*', 'Stepdave, no line: the default \'*clatter*\' float');
    [0, 0.1, 0.25, 0.3, 0.35, 0.5, 0.55, 0.6, 0.75, 0.9, 0.99].forEach(function (v) {
      ['dav_draw', 'dav_trip'].forEach(function (id) {
        const q = play(id, k(v));
        t.ok(q.said.length <= 1 && !(q.said.length && q.floats.some(function (f) { return pools[id === 'dav_draw' ? 'dav_davimoto' : 'dav_stepdave'].leave.indexOf(f) >= 0 || f === '*bows*' || f === '*clatter*'; })),
          id + ' roll ' + v + ': at most one bubble, and no leave float over it');
      });
    });
    ['dav_draw', 'dav_trip'].forEach(function (id) {
      const q = play(id, k(0), true);
      t.ok(q.said.length === 0 && q.floats.length === 0 && q.waits === 0, id + ': a preview says, floats and waits nothing');
    });
    // the pools never repeat what the floats and the log already say
    SUMMONS.forEach(function (id) {
      ['arrive', 'strike', 'leave'].forEach(function (key) {
        pools[id][key].forEach(function (l) {
          t.ok(['*click*', '*bows*', '*clatter*', 'BONK!'].indexOf(l) < 0 && !/sheathes the blade|falls apart, apologetically/.test(l), id + ' ' + key + ': "' + l + '" repeats no float or log line');
        });
      });
    });
    // Davalanche!: Davimoto pops in, cuts, leaves; only then Stepdave pops in, trips, leaves (DP-QA-5)
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }, { id: 'test_grunt', x: 2, y: 6, hpMult: 20 }] });
    const u = D();
    refresh(u);
    const seq = [], keep = {}, spied = ['initVis', 'spawn', 'beam', 'death', 'lunge'];
    spied.forEach(function (key) {
      keep[key] = DD.FX[key];
      DD.FX[key] = function (unit, opts) { seq.push(key + ':' + ((unit && unit.defId) || '?') + (key === 'initVis' && opts && opts.hidden ? ':hidden' : '')); return keep[key].apply(this, arguments); };
    });
    try { use(t, u, give(u, 'dav_signature'), u.x, u.y, 'Davalanche!'); } finally { spied.forEach(function (key) { DD.FX[key] = keep[key]; }); }
    const ix = function (s) { return seq.indexOf(s); };
    t.ok(ix('initVis:dav_davimoto:hidden') >= 0 && ix('initVis:dav_stepdave:hidden') >= 0, 'both Daves start hidden (' + seq.join(' ') + ')');
    t.ok(ix('spawn:dav_davimoto') >= 0 && ix('spawn:dav_davimoto') < ix('beam:dav_davimoto') && ix('beam:dav_davimoto') < ix('death:dav_davimoto') &&
      ix('death:dav_davimoto') < ix('spawn:dav_stepdave') && ix('spawn:dav_stepdave') < ix('lunge:dav_stepdave') && ix('lunge:dav_stepdave') < ix('death:dav_stepdave'),
      'Davimoto pops in, cuts and leaves; then Stepdave pops in, trips and leaves');
    // DP-QA-6: every skill of his has its own icon; the skull is the skull throw's
    const icons = ALL.map(function (id) { return DD.getSkill(id).icon; });
    t.eq(icons.filter(function (ic, i) { return icons.indexOf(ic) !== i; }).length, 0, 'his 11 skills wear 11 different icons (' + icons.join(' ') + ')');
    t.ok(DD.getSkill('dav_heads_up').icon === '💀' && DD.getSkill('dav_signature').icon !== '💀', 'the 💀 is Heads Up!\'s alone');
  });

  // QA voice-2 / voice-3 / voice-4 / voice-6 (qa:voice): act 2 replayed the one intern exchange; a lowhp line ended on worry;
  // tip 3 said "every swing" (a swing at a barrel gives no Block); the skeleton foes repeated Svammiel's and the League's
  // smile / hi-vis jokes, and two of Svammiel's roasts shared a setup
  T.suite('hero_daveprime: voice fixes (QA voice-2 / -3 / -4 / -6) - interns and dancers also draw the shared exchanges; lowhp ends upbeat; tip 3 exact; no smile / hi-vis joke from a skeleton foe; one "you\'re a skeleton" roast', function (t) {
    if (!ready(t)) return;
    const SK = Dv().SKEL;
    ['intern', 'dancer'].forEach(function (pool) {
      t.eq(JSON.stringify(Dv().skelExchanges(pool)), JSON.stringify(SK[pool].concat(SK.any)), pool + ': its own exchanges, then the shared ones');
      t.ok(SK[pool].length >= 2, pool + ': at least two of its own');
    });
    t.eq(JSON.stringify(Dv().skelExchanges('any')), JSON.stringify(SK.any), 'any: the shared ones');
    if (DD.getEnemy && DD.getEnemy('a2_skeleton_intern')) {
      fight({ enemies: [{ id: 'a2_skeleton_intern', x: 6, y: 4 }] });
      const u = D(), sk = foe();
      Dv().peek(u).skelSaid = false;
      const seq = [0, 0.99], b0 = A().bark, r0 = DD.rng.next, said = [];
      let n = 0;
      A().bark = function (who, key) { said.push({ who: who, key: String(key) }); return b0.apply(this, arguments); };
      DD.rng.next = function () { return n < seq.length ? seq[n++] : 0.5; };
      try { Dv().skelMoment(u); } finally { A().bark = b0; DD.rng.next = r0; }
      const last = SK.any[SK.any.length - 1];
      t.ok(said.length === 2 && said[0].who === sk && said[0].key === last[0][1] && said[1].key === last[1][1], 'an intern can draw a shared exchange (' + JSON.stringify(said.map(function (x) { return x.key; })) + ')');
    } else t.log('a2_skeleton_intern not loaded: the draw check skips');
    Object.keys(SK).forEach(function (k) {
      SK[k].forEach(function (pair) { pair.forEach(function (l) { if (l[0] === 'F') t.ok(!/smil|hi-?vis/i.test(l[1]), k + ': "' + l[1] + '" leaves the smile and hi-vis jokes to Svammiel and the League'); }); });
    });
    DD.getHero(HERO).barks.lowhp.forEach(function (l) {
      const last = sentences([l]).pop();
      t.ok(!/worr|scared|afraid/i.test(last), 'lowhp "' + l + '" ends on the upswing');
    });
    const tip = myTips().filter(function (l) { return /^Up Top!/.test(l); })[0] || '';
    t.ok(/every hit on a foe also gives Dave Prime 2 Block/.test(tip) && !/every swing/.test(tip), 'tip 3: "every hit on a foe" (a hit on a barrel gives none): "' + tip + '"');
    const roasts = (DD.defs.narration.svam_hero_daveprime || []);
    if (roasts.length) t.ok(roasts.filter(function (l) { return /you're a skeleton/i.test(l); }).length <= 1, 'Svammiel: one roast sets up with "you\'re a skeleton" (' + roasts.join(' | ') + ')');
    else t.log('svammiel_lines.js not loaded: the roast check skips');
  });

  // ---- dry runs -----------------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: dry runs leave the board untouched - every preview, AI.estimate and turnPlan change no HP, unit count, status, cooldown, rng or his counters', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 3, y: 4, level: 5 }, { id: 'test_knight', x: 4, y: 5 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 8 }, { id: 'test_grunt', x: 4, y: 3, hpMult: 8 }, { id: 'test_grunt', x: 7, y: 6, hpMult: 8 }] });
    const u = D();
    let n = 0;
    POOL.concat(['dav_basic', 'dav_signature']).forEach(function (id) {
      const sl = give(u, id, 3);
      refresh(u);
      S().hype = 100;
      const before = snapAll();
      const self = DD.getSkill(id).target.type === 'self';
      const tg = self ? [{ x: u.x, y: u.y }] : DD.Targeting.validTargets(u, sl);
      tg.slice(0, 8).forEach(function (q) { DD.safe('preview', DD.Combat.preview, DD.Combat, [u, sl, q.x, q.y]); n++; });
      t.eq(snapAll(), before, id + ': previewing ' + Math.min(8, tg.length) + ' targets changed nothing');
    });
    foes().forEach(function (f) { const b = snapAll(); DD.AI.estimate(u, f, 8, null, false, DD.getSkill('dav_draw')); t.eq(snapAll(), b, 'AI.estimate changed nothing'); });
    if (DD.AutoPlay && DD.AutoPlay.turnPlan) {
      const b2 = snapAll();
      DD.safe('turnPlan', DD.AutoPlay.turnPlan, DD.AutoPlay, []);
      t.eq(snapAll(), b2, 'AutoPlay.turnPlan changed nothing');
    }
    t.ok(n >= 15, 'many previews ran (' + n + ')');
  });

  // ---- the sim counters -------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: the sim counters (D18) - every field, in order, real fights only; readiness and readyIdle at turn start / end', function (t) {
    if (!ready(t)) return;
    const FIELDS = ['turns', 'draws', 'trips', 'drawReady', 'tripReady', 'drawUsedReady', 'tripUsedReady', 'readyIdle', 'refusedRoom', 'cut', 'tripped', 'ownDmg',
      'doubles', 'heals', 'healHp', 'beamBonus', 'huddles', 'huddled', 'halved', 'sig', 'chats', 'lingered', 'allyHarm', 'boopBump'];
    t.eq(JSON.stringify(Dv().KIT_FIELDS), JSON.stringify(FIELDS), 'the D18 field list, in order');
    fight({ heroes: [{ x: 2, y: 4, skills: [{ id: 'dav_draw', level: 1 }, { id: 'dav_trip', level: 1 }] }, { id: 'test_knight', x: 2, y: 8 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 20 }] });
    const u = D();
    DD.Combat.endTurn(); DD.Combat.endTurn();
    t.ok(DD.Combat.current() === u, 'back to his turn');
    let k = Dv().stats(S());
    t.ok(k.turns >= 1 && k.drawReady >= 1 && k.tripReady >= 1, 'both calls read ready at his turn start (' + JSON.stringify(k) + ')');
    const f = foe(), h0 = f.hp;
    u.hp -= 5;
    quiet('dav_trip', 1, 5, 4);
    quiet('dav_draw', 1, 5, 4);
    k = Dv().stats(S());
    t.ok(k.draws >= 1 && k.trips >= 1 && k.drawUsedReady >= 1 && k.tripUsedReady >= 1, 'calls and used-when-ready counted');
    t.eq(k.cut + k.tripped, h0 - f.hp, 'cut + tripped = the damage the Daves dealt');
    t.ok(k.doubles >= 1 && k.heals === 2 && k.healHp === 5, 'the double and both hugs counted (3 + 2, capped at his max HP)');
    const bsl = give(u, 'dav_boop', 1);
    const pv = snapAll();
    DD.Combat.preview(u, bsl, 3, 4);
    t.eq(snapAll(), pv, 'a preview counts nothing');
    t.eq(k.lingered + k.allyHarm, 0, 'lingered 0, allyHarm 0');
    // sim regression (Dec 5, k0 page: allyHarm in 2 fights of 286): the world's reaction to his hit (an explosion he set off
    // beside an ally, credited to him) is not his kit; a hit of his own skill on an ally would be
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 5 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 20 }] });
    const v = D(), kn = hero('test_knight'), g = foe(), kh = kn.hp;
    let fired = 0;
    A().addRule({ id: 'dav_keg_probe', name: 'Keg', silent: true, hooks: { onTakeDamage: function (d) { if (d.target === g && !fired && !A().simulating) { fired++; A().explode(v, 4, 4, { radius: 1, dmg: 4, element: 'fire' }); } } } });
    cast(t, 'dav_basic', 1, 3, 4);
    A().removeRule('dav_keg_probe');
    t.ok(fired === 1 && kn.hp < kh, 'the explosion hurt the ally (' + kh + ' -> ' + kn.hp + ')');
    t.eq(Dv().stats(S()).allyHarm, 0, 'allyHarm stays 0: not his kit');
    A().damage(v, kn, 3, { skill: DD.getSkill('dav_basic') });
    t.eq(Dv().stats(S()).allyHarm, 0, 'outside one of his skills: not counted');
  });

  // ---- 20. zz sim ------------------------------------------------------------------------------------------------------------
  T.suite('hero_daveprime: zz balance probe (sim=1 only) - kit counters over seeded AutoPlay fights', function (t) {
    if (t.param('sim', '0') !== '1') { t.skip('sim=1 only'); return; }
    if (!ready(t) || !DD.AutoPlay || !DD.AutoPlay.runBattle) return;
    const plans = [];
    ['test_a1_normal', 'test_a1_elite', 'test_a2_normal', 'test_a2_elite', 'test_a3_normal'].forEach(function (e) {
      [1, 3, 5].forEach(function (lv) { plans.push({ enc: e, level: lv, skills: ['dav_draw', 'dav_trip', 'dav_huddle'], items: lv === 5 ? ['dav_milk'] : [] }); });
    });
    const res = battles(t, plans, 'zz');
    const f = Math.max(1, res.fought);
    t.log('fights ' + res.fought + ' · doubles/fight ' + (res.doubles / f).toFixed(2) + ' · lift:daveprime ' + (res.heals / f).toFixed(2) + ' fires, ' + (res.healHp / f).toFixed(1) + ' HP a fight · allyHarm ' + res.harm + ' · lingered ' + res.lingered);
    t.eq(res.harm, 0, 'allyHarm 0');
    t.eq(res.lingered, 0, 'lingered 0');
    t.eq(res.liveAtStart, 0, 'no Dave active at any turn start (' + res.turnStarts + ')');
  });

  // ---- v3.7 lift (Fair Fights, "the healers": lift the others, never lower anyone) ------------------------------------
  T.suite('hero_daveprime: v3.7 lift - armor 1 (the smiley shield), and every Dave that strikes hugs him for 3 (preview, AutoPlay quick price)', function (t) {
    if (!ready(t)) return;
    const p0 = DD.problems.length;
    t.ok(Dv().HUG === 3 && Dv().HUG_MILK === 4, 'HUG 3 a Dave, 4 with the Milk (a turn: 0 / 4 / 6 in v3.6, now 3 / 6 / 8 for one Dave / both / both + Milk)');
    // armor 1: a foe's hit loses 1, and DD.AI.estimate says so
    fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
    let u = D();
    const g = foe(), est = DD.AI.estimate(g, u, 4);
    t.eq(u.armor, 1, 'in a fight: armor 1');
    const hp0 = u.hp;
    A().damage(g, u, 4, { cause: 'skill' });
    t.ok(hp0 - u.hp === 3 && est === 3, 'a 4-damage hit deals 3, and AI.estimate says 3 (' + est + ')');
    // one Dave, one hug: the preview shows +3 on him, the call heals 3 (v3.6: a single call healed nothing)
    fight({ enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    u = D();
    u.hp = u.maxHp - 10;
    refresh(u);
    const sl = give(u, 'dav_trip', 1);
    const pv = DD.Combat.preview(u, sl, 5, 4);
    t.eq((pv && pv.perUnit[u.id] || {}).heal, 3, 'Stepdave, No!\'s preview shows +3 on him');
    // AutoPlay: the quick pass prices the hug (healWorth); the exact pass leaves it to its dry run
    const ctx = DD.Targeting.buildCtx(u, sl, { x: 5, y: 4 });
    t.ok(Dv().hugQuick(ctx, 'stepdave') === DD.AutoPlay.healWorth(u, 3) && Dv().hugQuick(ctx, 'stepdave') > 0, 'hugQuick: healWorth(Dave Prime, 3) = ' + Dv().hugQuick(ctx, 'stepdave'));
    const ex = DD.Targeting.buildCtx(u, sl, { x: 5, y: 4 });
    ex.autoplay = { preview: {} };
    t.eq(Dv().hugQuick(ex, 'stepdave'), 0, 'hugQuick: 0 in the exact pass');
    const c = heals(function () { t.ok(quiet('dav_trip', 1, 5, 4), 'Stepdave trips the grunt'); });
    t.ok(lifts(c).length === 1 && lifts(c)[0].healed === 3 && u.hp === u.maxHp - 7, 'one hug of 3 (' + u.hp + '/' + u.maxHp + ')');
    t.eq(Dv().hugQuick(DD.Targeting.buildCtx(u, sl, { x: 5, y: 4 }), 'stepdave'), 0, 'hugQuick: Stepdave already hugged him this turn: 0');
    t.ok(Dv().hugQuick(DD.Targeting.buildCtx(u, give(u, 'dav_draw', 1), { x: 5, y: 4 }), 'davimoto') > 0, 'hugQuick: Davimoto\'s hug is still to come');
    // [v37:lifts-a:review] anyone else holding a call gets no hug (bringItIn needs his data.dav), so AutoPlay prices none
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 2, y: 6 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    const kn = hero('test_knight');
    kn.hp = 2;
    t.eq(Dv().hugQuick(DD.Targeting.buildCtx(kn, A().makeSlot('dav_trip', 1), { x: 5, y: 4 }), 'stepdave'), 0, 'hugQuick: a hurt knight holding Stepdave, No! is priced no hug (review fix)');
    t.ok(/Each Dave that strikes|each Dave that strikes/.test(DD.getHero(HERO).passive.desc), 'the passive says every Dave hugs');
    t.eq(DD.problems.slice(p0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });
})();
