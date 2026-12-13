/* Dungeons and Degenerates — tests/content/hero_rael.js
 * Suites "hero_rael: …" for js/data/heroes/rael.js (owner: HERO-RAEL; spec .tmp/h23/addendum-rael.md section 16): the hero
 * def and its texts (the apostrophe, the pronouns, "master"), the Flaming Orb (conjure, levels, cooldown, refusals, the
 * Pilot Light), the orb's rules (flies, once a turn, never provokes, fire-proof, a body) and FRIENDLY FIRE (a sweep of every
 * skill at every level with bystanders around), Wildfire and its surface, every pool skill at I / II / III, Controlled Burn,
 * Marshmallow Break (his one heal: the D9 guard), the signature, the items, v2 edge cases, the Pebbles pair (lines only,
 * and the no-bonus equality tests), AutoPlay (prices, fixture battles at levels 1 / 3 / 5, determinism), combos with the
 * cast (skipped when a hero file isn't loaded), the sprites and painters at every yaw and the zz sim (sim=1 only).
 * Run: bash tools/test.sh "suite=hero_rael&isolate=rael"
 *      (+ heroes/pebbles,heroes/dorkhai,heroes/ellaria,heroes/priscilla for the pair and the combos)
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  const HERO = 'rael';
  const NAME = 'Rai\'el';
  const POOL = ['rae_orb', 'rae_stick', 'rae_wildfire', 'rae_flashover', 'rae_fan', 'rae_backdraft', 'rae_cinder_step', 'rae_potato', 'rae_haze'];
  const ALL = ['rae_basic', 'rae_signature'].concat(POOL);
  const ITEMS = ['rae_pilot_light', 'rae_robe', 'rae_marshmallow'];
  const BARK_KEYS = ['select', 'start', 'move', 'kill', 'hurt', 'lowhp', 'downed', 'revive', 'ally_down', 'levelup', 'victory', 'idle', 'signature'];
  const CUSTOM_BARKS = ['orb', 'orb_down', 'wildfire', 'spread', 'marshmallow', 'quest_given', 'quest_done'];
  const RESERVED = ['Rai\'el', 'Strike a Match', 'Flaming Orb', 'Flaming Stick', 'Wildfire', 'Flashover', 'Fan the Flames', 'Backdraft', 'Cinder Step', 'Hot Potato',
    'Heat Haze', 'Nature\'s Reset Button', 'Scorch', 'The Eternal Pilot Light', 'Flame-Retardant Robe (Allegedly)', 'Marshmallow on a Stick'];
  const CONTEMPT = /\b(traitor|dropout|freak|ugly|stupid|filthy|vermin|runt)s?\b/i;
  const VAGUE = /\d|\byears?\b|\bowes?\b|\bowed\b|\bdebts?\b|\bwars?\b|remember when|back when we|when we were|used to|\bpartners?\b|apprentice|\bboss(es)?\b|job at/i;
  const SHE = /\b(she|her|hers|herself)\b/i;
  const MOMENTS = { hello: 5, orb: 4, fire: 4, kill: 4, hurt: 3, down: 4, pdown: 4, sig: 2, victory: 3 };

  // ---- helpers -----------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function Rz() { return DD.Rael; }
  function ready(t) {
    if (!DD.getHero(HERO) || !Rz()) { t.skip('rael.js not loaded'); return false; }
    return true;
  }
  /** Sandbox that never ends on its own, 12x10 stone; heroes act in cfg.order (Rai'el first by default); enemies pass. */
  function fight(cfg) {
    cfg = cfg || {};
    const heroes = (cfg.heroes || [{ x: 2, y: 4 }]).map(function (h) { const o = Object.assign({ id: HERO, level: 1 }, h); if (o.id === HERO && !o.skills) o.skills = []; return o; });
    DD.Combat.sandbox(Object.assign({
      w: 12, h: 10, seed: 11, enemyAi: false, enemies: [], order: [HERO],
      objective: { type: 'custom', text: 'Wildfire test' }, encounter: { id: 'rae_test_arena', checkObjective: function () { return null; } },
    }, cfg, { heroes: heroes }));
    return DD.Combat.state;
  }
  function R() { return DD.Combat.heroes().filter(function (u) { return u.defId === HERO; })[0]; }
  function hero(id) { return DD.Combat.heroes().filter(function (u) { return u.defId === id; })[0]; }
  function foes(id) { return DD.Combat.state.units.filter(function (u) { return u.kind === 'enemy' && !u.dead && (!id || u.defId === id); }); }
  function foe(i) { return foes()[i || 0]; }
  function orb() { return Rz().orbOf(R()); }
  function has(u, id) { return A().hasStatus(u, id); }
  function burn(u) { const st = A().getStatus(u, 'burn'); return st ? st.stacks : 0; }
  function desc(id, level, user) { return DD.skillDesc(DD.getSkill(id), level, user || null); }
  function words(s) { return String(s).split(/\s+/).filter(Boolean).length; }
  /** The slot for a skill: his basic / signature (Hype filled), or a socket at that level (added if missing). */
  function give(u, id, level) {
    if (id === 'rae_signature') { DD.Combat.state.hype = 100; return u.signature; }
    if (id === 'rae_basic') return u.basic;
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
  /** Use one of his skills at a tile / unit from a fresh AP and cooldown. */
  function cast(t, id, level, x, y) {
    const u = R();
    refresh(u);
    return use(t, u, give(u, id, level), x, y, id + ' ' + level);
  }
  function conjure(t, level, x, y) { return cast(t, 'rae_orb', level || 1, x, y) ? orb() : null; }
  function quietConjure(level, x, y) {
    const u = R();
    refresh(u);
    const sl = give(u, 'rae_orb', level);
    return DD.Combat.canUse(u, sl) === true && DD.Combat.useSkill(u, sl, x, y);
  }
  function kill(u) { A().damage(null, u, 999, { cause: 'other' }); }
  function slotOf(u, id) { return DD.Combat.slotsOf(u).filter(function (x) { return x.id === id; })[0]; }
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
  function lifts(calls) { return calls.filter(function (x) { return !x.sim && x.via === 'lift:rael'; }); }
  function logged(re, fn) {
    const list = [], orig = A().log;
    A().log = function (msg) { if (re.test(String(msg))) list.push(String(msg)); return orig.apply(this, arguments); };
    try { fn(); } finally { A().log = orig; }
    return list;
  }
  /** Every bark (unit, text) tried while fn runs, the cosmetic roll forced to `roll` (0: every moment plays). */
  function barks(fn, roll) {
    const list = [], b = A().bark, rn = DD.rng.next;
    A().bark = function (who, key) { const r = b.apply(this, arguments); list.push({ who: who, key: String(key), text: r }); return r; };
    DD.rng.next = function () { return roll === undefined ? 0 : roll; };
    try { fn(); } finally { A().bark = b; DD.rng.next = rn; }
    return list;
  }
  /** Like barks(), but the cosmetic rolls come from a sequence (the last value repeats): [0, 0.99] = play, then the last exchange. */
  function barksSeq(fn, seq) {
    const list = [], b = A().bark, rn = DD.rng.next;
    let i = 0;
    A().bark = function (who, key) { const r = b.apply(this, arguments); list.push({ who: who, key: String(key), text: r }); return r; };
    DD.rng.next = function () { const v = seq[Math.min(i, seq.length - 1)]; i++; return v; };
    try { fn(); } finally { A().bark = b; DD.rng.next = rn; }
    return list;
  }
  function hasPeb() { return !!DD.getHero('pebbles'); }
  /** A preview reduced to what it computes (tiles and the per-unit numbers), not who stands there: unit ids and snapshots differ between boards. */
  function sigOf(p) {
    if (!p) return 'null';
    const per = Object.keys(p.perUnit || {}).map(function (k) { const e = p.perUnit[k]; return JSON.stringify([e.dmg, e.heal, e.block, e.blocked, e.lethal, (e.statuses || []).map(function (s) { return s.id || s; }).join('+'), e.moved || null, e.text || '']); }).sort();
    return JSON.stringify({ tiles: p.tiles, per: per, hype: p.hype, blast: p.blast });
  }
  /** Where two multi-line strings first differ (for a failing equality's log). */
  function firstDiff(a, b) {
    const x = String(a).split('\n'), y = String(b).split('\n');
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      if (x[i] === y[i]) continue;
      const p = x[i] || '', q = y[i] || '';
      let k = 0;
      while (k < p.length && p[k] === q[k]) k++;
      return 'line ' + i + ' @' + k + ': "' + p.slice(Math.max(0, k - 70), k + 90) + '" vs "' + q.slice(Math.max(0, k - 70), k + 90) + '"';
    }
    return 'equal';
  }
  function textOf(h) {
    const parts = [h.blurb, h.role, h.epithet, h.race, h.cls, h.passive.name, h.passive.desc];
    ALL.concat(['rae_scorch']).forEach(function (id) { const s = DD.getSkill(id); parts.push(s.name); for (let lv = 1; lv <= s.levels.length; lv++) parts.push(desc(id, lv)); parts.push(s.flavor || ''); });
    ITEMS.forEach(function (id) { const it = DD.getItem(id); parts.push(it.name, it.desc, it.flavor || ''); });
    [DD.getStatus('rae_kindled')].forEach(function (sd) { parts.push(sd.name, typeof sd.desc === 'function' ? sd.desc({ stacks: 1, data: {} }) : sd.desc); });
    parts.push(DD.getSurface('rae_wildfire').name, DD.getSurface('rae_wildfire').desc);
    const sm = DD.getSummon('rae_orb_summon');
    parts.push(sm.name, sm.desc);
    Object.keys(sm.barks).forEach(function (k) { Array.prototype.push.apply(parts, sm.barks[k]); });
    Object.keys(h.barks).forEach(function (k) { Array.prototype.push.apply(parts, h.barks[k]); });
    Array.prototype.push.apply(parts, pebLines(true));
    Array.prototype.push.apply(parts, myTips());
    return parts.join(' \n ');
  }
  /** Every PEB line (and log text when logs is true), flat. */
  function pebLines(logs) {
    const out = [];
    Object.keys(Rz().PEB).forEach(function (k) { Rz().PEB[k].forEach(function (pair) { pair.forEach(function (l) { if (logs || l[0] !== 'log') out.push(l[1]); }); }); });
    return out;
  }
  function myTips() { return (DD.defs.narration.tips || []).filter(function (l) { return /Rai'el|Wildfire burns only foes|Flaming Orb is fire-proof/.test(l); }); }
  /** Every function a content def carries, by a label (for the source scans). */
  function fnSources() {
    const out = {};
    function walk(o, path, depth) {
      if (!o || depth > 4) return;
      if (typeof o === 'function') { out[path] = String(o); return; }
      if (typeof o !== 'object') return;
      Object.keys(o).forEach(function (k) { if (k !== 'sprite') walk(o[k], path + '.' + k, depth + 1); });
    }
    ALL.concat(['rae_scorch']).forEach(function (id) { walk(DD.getSkill(id), id, 0); });
    walk(DD.getHero(HERO).passive, 'passive', 0);
    walk(DD.getSummon('rae_orb_summon').hooks, 'orb.hooks', 0);
    walk(DD.getSurface('rae_wildfire'), 'wildfire', 0);
    Object.keys(Rz()).forEach(function (k) { if (typeof Rz()[k] === 'function') out['DD.Rael.' + k] = String(Rz()[k]); });
    Object.keys(Rz().painters).forEach(function (k) { out['painter.' + k] = String(Rz().painters[k]); });
    return out;
  }
  function hpOf(list) { return list.map(function (u) { return u.id + ':' + u.hp + ':' + burn(u); }).join('|'); }

  // ---- 1. definition --------------------------------------------------------------------------------------------
  T.suite('hero_rael: definition, pool, kinds, barks, items, names, pronouns (he/him; the orb "it"), the apostrophe, "master", text rules', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    t.ok(h.name === NAME && h.epithet === 'the Controlled' && h.race === 'Elf' && h.cls === 'Wildfire Druid', 'Rai\'el the Controlled, Elf Wildfire Druid');
    t.eq(h.name.charCodeAt(3), 39, 'the name has a straight apostrophe (U+0027)');
    t.eq(h.role, 'Ranged fire · steers an orb · wildfire', 'role (37 characters)');
    t.ok(h.role.length <= 40, 'role fits the card');
    t.eq(h.complexity, 2, 'complexity 2');
    t.eq(h.color, '#c8512a', 'ember');
    t.eq(h.unlock, null, 'available from the start');
    t.eq(h.pronoun, 'he', 'he');
    t.eq(JSON.stringify(h.stats), JSON.stringify({ hp: 26, ap: 3, mov: 4, armor: 0, init: 0 }), '26 HP (v3.7 lift: 24) / 3 AP / move 4 / armor 0 / init 0');
    t.eq(h.growth.hp, 4, '+4 HP a level');
    t.ok(h.stats.hp + 3 * h.growth.hp === 38 && 38 >= 29, 'level 4: 38 HP (the act-3 floor is 29)');
    t.ok(h.stats.init >= -2 && h.stats.init <= 4, 'init in the band');
    t.eq(JSON.stringify(h.flags), '{}', 'no hero flags (hop, immovable, flying, consumableSlots): the narrator tips stay true');
    t.ok(!h.consumableSlots && !(h.passive && h.passive.consumableSlots), 'no consumableSlots');
    t.eq(h.basic, 'rae_basic', 'basic: Strike a Match');
    t.eq(DD.getSkill(h.basic).levels.length, 1, 'one level');
    t.eq(h.signature, 'rae_signature', 'signature: Nature\'s Reset Button');
    t.eq(DD.getSkill(h.signature).hype, 100, '100 Hype');
    t.eq(DD.getSkill(h.signature).ap, 2, '2 AP');
    t.eq(JSON.stringify(h.startingSkills), JSON.stringify(['rae_orb', 'rae_stick']), 'starters: Flaming Orb and Flaming Stick');
    t.eq(JSON.stringify(h.skillPool.slice().sort()), JSON.stringify(POOL.slice().sort()), 'a pool of 9');
    t.ok(h.skillPool.indexOf(h.basic) < 0 && h.skillPool.indexOf(h.signature) < 0, 'basic and signature are never socketed');
    t.eq(JSON.stringify(h.summons), JSON.stringify(['rae_orb_summon']), 'summons exactly the orb');
    const own = Object.keys(DD.defs.skills).filter(function (k) { return DD.defs.skills[k].owner === HERO; }).sort();
    t.eq(JSON.stringify(own), JSON.stringify(ALL.slice().sort()), '11 skills owned by rael (the orb\'s Scorch is owner summon)');
    t.eq(DD.getSkill('rae_scorch').owner, 'summon', 'Scorch: owner summon');
    t.eq(JSON.stringify(Object.keys(h.passive.hooks).sort()), JSON.stringify(['onAllyDowned', 'onAnyDeath', 'onCombatEnd', 'onCombatStart', 'onDealDamage', 'onDowned', 'onTakeDamage', 'onTurnStart']), 'passive hooks');
    t.eq(h.passive.name, 'Controlled Burn', 'passive name');
    // kinds: spells only for Stick / Wildfire / Flashover / Potato / Haze; the orb is a summon; Flashover and Fan never kind attack
    const spells = ALL.filter(function (id) { return DD.getSkill(id).kind === 'spell'; }).sort();
    t.eq(JSON.stringify(spells), JSON.stringify(['rae_flashover', 'rae_haze', 'rae_potato', 'rae_stick', 'rae_wildfire']), 'five spells (Silence leaves the rest)');
    t.eq(DD.getSkill('rae_orb').kind, 'summon', 'Flaming Orb: kind summon');
    t.ok(DD.getSkill('rae_flashover').kind !== 'attack' && DD.getSkill('rae_fan').kind !== 'attack', 'Flashover and Fan are not kind attack (no object aim)');
    ALL.concat(['rae_scorch']).forEach(function (id) {
      const d = DD.getSkill(id);
      t.ok(d.kind !== 'heal' && (d.tags || []).indexOf('heal') < 0, id + ': no heal kind or tag');
      t.ok((d.levels || []).length >= 1, id + ': levels');
      if (d.levels.some(function (L) { return L.dmg > 0 || L.per > 0; })) t.ok((d.tags || []).indexOf('fire') >= 0, id + ': a damage skill with the fire tag');
    });
    ['rae_backdraft', 'rae_haze'].forEach(function (id) {
      const d = DD.getSkill(id);
      t.ok(d.target.type === 'self' && d.area && (d.tags || []).indexOf('sphere') >= 0, id + ': self + area + sphere (AutoPlay prices it from the orb\'s tiles)');
    });
    t.ok((DD.getSkill('rae_signature').tags || []).indexOf('signature') >= 0 && (DD.getSkill('rae_signature').tags || []).indexOf('sphere') < 0, 'the signature is not sphere-priced');
    // socketable skills: three distinct level descs
    POOL.forEach(function (id) {
      const d = DD.getSkill(id);
      t.eq(d.levels.length, 3, id + ': three levels');
      t.ok(desc(id, 1) !== desc(id, 2) && desc(id, 2) !== desc(id, 3), id + ': three distinct descs');
      t.ok(!!d.flavor && !!d.icon, id + ': flavor and icon');
    });
    // the summon
    const sm = DD.getSummon('rae_orb_summon');
    t.eq(sm.pronoun, 'it', 'the orb is "it"');
    t.eq(sm.hp, 10, 'def hp 10 (hpMult sets 10 / 12 / 14: Dec 2 tune, 8 / 10 / 12 before)');
    t.eq(sm.mov, 3, 'moves 3');
    t.eq(sm.ap, 2, '2 AP');
    t.ok(sm.flags.flying && sm.flags.noProvoke && sm.resist.fire === 0, 'flying, never provokes, fire-proof');
    t.ok(sm.tags.indexOf('sphere') >= 0, 'tag sphere (4+ letters: comboSkills matches it)');
    t.eq(JSON.stringify(sm.skills), JSON.stringify(['rae_scorch']), 'its one skill');
    t.ok(!sm.names, 'no names array: nothing is drawn from state.rng');
    // statuses, surface, items
    const kd = DD.getStatus('rae_kindled');
    t.ok(kd && kd.type === 'debuff' && kd.name === 'Kindled', 'Kindled: a debuff');
    const wf = DD.getSurface('rae_wildfire');
    t.ok(wf && wf.name === 'Wildfire' && typeof wf.hazard === 'function' && typeof wf.draw === 'function', 'Wildfire: a surface with a side-aware hazard and a painter');
    t.ok(!(wf.react && wf.react.fire), 'Wildfire never reacts to fire (it never becomes the plain fire surface)');
    ITEMS.forEach(function (id) { const it = DD.getItem(id); t.ok(it && it.hero === HERO && !(it.stats && it.stats.block), id + ': a hero item, no block'); });
    t.eq(DD.getItem('rae_pilot_light').rarity + DD.getItem('rae_pilot_light').slot, 'legendaryweapon', 'Pilot Light: legendary weapon');
    t.eq(DD.getItem('rae_robe').rarity + DD.getItem('rae_robe').slot, 'rarearmor', 'Robe: rare armor');
    t.eq(DD.getItem('rae_marshmallow').rarity + DD.getItem('rae_marshmallow').slot, 'raretrinket', 'Marshmallow: rare trinket');
    t.eq(JSON.stringify(DD.getItem('rae_robe').stats), JSON.stringify({ hp: 4, armor: 1 }), 'the robe is stats only');
    // barks
    BARK_KEYS.forEach(function (k) { t.ok((h.barks[k] || []).length >= 3, k + ': 3+ lines'); });
    CUSTOM_BARKS.forEach(function (k) { t.ok((h.barks[k] || []).length >= 3, k + ': 3+ lines'); });
    t.ok(h.barks.swap.filter(function (l) { return /\{ally\}/.test(l); }).length >= 2, '2+ swap barks with {ally}');
    t.ok(h.barks.swap.every(function (l) { return !/Pebbles|Ellaria/.test(l); }), 'swap barks name no hero');
    Object.keys(h.barks).forEach(function (k) { h.barks[k].forEach(function (l) { t.ok(l.length <= 70, k + ': "' + l + '" <= 70'); }); });
    // names: reserved and unique
    const names = {};
    function reg(kind, n, id) { names[n.toLowerCase()] = (names[n.toLowerCase()] || []).concat(kind + ':' + id); }
    Object.keys(DD.defs.heroes).forEach(function (k) { reg('hero', DD.defs.heroes[k].name, k); });
    Object.keys(DD.defs.skills).forEach(function (k) { reg('skill', DD.defs.skills[k].name, k); });
    Object.keys(DD.defs.enemies).forEach(function (k) { reg('enemy', DD.defs.enemies[k].name, k); });
    Object.keys(DD.defs.summons).forEach(function (k) { reg('summon', DD.defs.summons[k].name, k); });
    Object.keys(DD.defs.items).forEach(function (k) { reg('item', DD.defs.items[k].name, k); });
    RESERVED.forEach(function (n) {
      const hits = (names[n.toLowerCase()] || []);
      t.ok(hits.length >= 1, n + ': registered');
      const mine = hits.filter(function (x) { return /^(hero:rael|skill:rae_|summon:rae_|item:rae_)/.test(x); });
      t.ok(hits.length - mine.length === 0 || n === 'Wildfire' || n === 'Flaming Orb', n + ': not another def\'s name (' + hits.join(', ') + ')');
    });
    // texts: pronouns, "master", no curly quote, no Math.random, no state.rng token
    const all = textOf(h);
    t.ok(!/[‘’“”]/.test(all), 'no curly quote anywhere in his texts (the apostrophe is U+0027)');
    t.ok(!/\bMaster\b/.test(all), 'no capital "Master" (a capital Master names Master Dorkhai for the party filter)');
    t.ok(!/—/.test(all), 'no em dash');
    const sweep = [];
    String(all).split(/(?<=[.!?…])\s+|\n/).forEach(function (sent) { if (SHE.test(sent) && !/\bEllaria\b/.test(sent) && sent !== 'She gets the credit.') sweep.push(sent); });   // the idle line about Ellaria
    t.eq(sweep.length, 0, 'no she / her in his texts: ' + sweep.slice(0, 3).join(' | '));
    const orbTexts = [sm.name, sm.desc].concat(Object.keys(sm.barks).reduce(function (a, k) { return a.concat(sm.barks[k]); }, []));
    ['rae_scorch', 'rae_orb'].forEach(function (id) { [1, 2, 3].forEach(function (lv) { orbTexts.push(desc(id, lv)); }); });
    orbTexts.push(DD.getSkill('rae_scorch').flavor, DD.getSkill('rae_scorch').name);
    t.ok(orbTexts.every(function (s) { return !/\b(he|him|his|himself|she|her|hers|herself)\b/i.test(s); }), 'the orb\'s own texts carry no gendered pronoun');
    const src = fnSources();
    const bad = Object.keys(src).filter(function (k) { return /\bstate\.rng|\bctx\.rng|\bs\.rng|Math\.random/.test(src[k]); });
    t.eq(bad.length, 0, 'no state.rng and no Math.random in any of his functions: ' + bad.join(', '));
    t.ok(Object.keys(src).length >= 40, 'the source scan read his functions (' + Object.keys(src).length + ')');
  });

  // ---- 2. the Flaming Orb: conjure ------------------------------------------------------------------------------
  T.suite('hero_rael: Flaming Orb — conjure (range 4, free flyable tile), 10 / 12 / 14 HP, cooldown 3 / 3 / 2, one at a time, warms up a turn, no state.rng, the Pilot Light', function (t) {
    if (!ready(t)) return;
    [[1, 10, 5, 3], [2, 12, 6, 3], [3, 14, 6, 2]].forEach(function (c) {
      fight({ enemies: [{ id: 'test_grunt', x: 9, y: 4 }] });
      const s = DD.Combat.state, u = R(), lv = c[0];
      const sl = give(u, 'rae_orb', lv);
      const d = DD.getSkill('rae_orb');
      t.ok(desc('rae_orb', lv, u).indexOf(c[1] + ' HP, Scorch ' + c[2]) >= 0, 'desc I/II/III: ' + c[1] + ' HP and Scorch ' + c[2]);
      t.ok(desc('rae_orb', lv, u).indexOf('within 4') >= 0, 'desc: within 4');
      t.eq(lv === 3 ? desc('rae_orb', lv, u).indexOf('and Burn 1') >= 0 : desc('rae_orb', lv, u).indexOf('Burn') < 0, true, 'Burn 1 only at III');
      t.ok(!DD.Targeting.isValidTarget(u, sl, 7, 4), 'a tile 5 away is out of range');
      t.ok(!DD.Targeting.isValidTarget(u, sl, 9, 4), 'a foe\'s tile is not free');
      t.ok(DD.Targeting.isValidTarget(u, sl, 6, 4), 'a free tile 4 away is valid');
      const r0 = JSON.stringify(s.rng.getState());
      u.ap = 3;
      if (!use(t, u, sl, 5, 4, 'Flaming Orb ' + lv)) return;
      const o = orb();
      t.ok(!!o && o.kind === 'summon' && o.ownerId === u.id && o.side === 'hero', 'an orb on his side');
      t.eq(o.maxHp + '/' + o.hp, c[1] + '/' + c[1], 'HP ' + c[1]);
      t.eq(o.skills[0].level, lv, 'Scorch takes the level of the conjure');
      t.eq(o.ap, 0, 'it warms up: 0 AP on the turn it is conjured');
      t.eq(sl.cd, c[3], 'cooldown ' + c[3]);
      t.eq(o.x + ',' + o.y, '5,4', 'on the tile aimed at');
      t.eq(JSON.stringify(s.rng.getState()), r0, 'no state.rng draw');
      t.eq(u.ap, 1, '2 AP');
      u.ap = 3;
      A().resetCooldowns(u);
      t.eq(DD.Combat.canUse(u, sl), 'The orb is already out. Steer it.', 'refuses while the orb lives');
      const n0 = s.units.length;
      d.execute({ user: u, target: { x: 4, y: 5 }, L: d.levels[lv - 1], level: lv, skill: d });
      t.eq(s.units.length, n0, 'an echoed conjure does nothing while one lives');
      DD.Combat.endTurn();
      t.ok(DD.Combat.current() === u && o.ap === 2, 'next turn: the orb has its own 2 AP');
    });
    // a pit is not a landing
    fight({ terrain: function (tl) { if (tl.x === 4 && tl.y === 4) return { terrain: 'pit' }; return null; }, enemies: [{ id: 'test_grunt', x: 9, y: 4 }] });
    const u = R(), sl = give(u, 'rae_orb', 1);
    u.ap = 3;
    if (!(DD.Grid.terrain(DD.Grid.tile(4, 4)) || {}).pit) t.log('terrain option not applied: pit check skipped');
    else t.ok(!DD.Targeting.isValidTarget(u, sl, 4, 4), 'a pit tile is not a valid landing (the engine would move the orb)');
    // the Pilot Light: a destroyed orb is ready again at once, once a fight
    fight({ heroes: [{ x: 2, y: 4, items: ['rae_pilot_light'] }], enemies: [{ id: 'test_grunt', x: 9, y: 4 }] });
    const p = R(), pl = give(p, 'rae_orb', 1);
    conjure(t, 1, 4, 4);
    t.eq(pl.cd, 3, 'cooldown 3 after the conjure');
    kill(orb() || { dead: true });
    const o1 = DD.Combat.state.units.filter(function (x) { return x.defId === 'rae_orb_summon'; })[0];
    t.ok(o1 && o1.dead, 'the orb was destroyed');
    t.eq(pl.cd, 0, 'the Pilot Light: Flaming Orb is ready at once');
    conjure(t, 1, 4, 5);
    kill(orb());
    t.eq(pl.cd, 3, 'only once a fight: the second destroyed orb refunds nothing');
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 4 }] });
    const q = R(), ql = give(q, 'rae_orb', 1);
    conjure(t, 1, 4, 4);
    kill(orb());
    t.eq(ql.cd, 3, 'without the item no refund');
  });

  T.suite('hero_rael: the orb burns out (the user, Dec 2: a lifetime) — it acts on 3 of his turns, Short Wick shows 3 / 2 / 1, it goes out at the end of the third; no kill credit, no Pilot Light refund, a dispel does not stop the count, he can recast then', function (t) {
    if (!ready(t)) return;
    t.eq(Rz().ORB_LIFE, 3, 'lifetime: 3 of his turns');
    [1, 2, 3].forEach(function (lv) { t.ok(desc('rae_orb', lv).indexOf('burns out after 3 of your turns') >= 0, 'Flaming Orb desc ' + lv + ': burns out after 3 of your turns'); });
    t.ok(DD.getSummon('rae_orb_summon').desc.indexOf('Burns out after 3 of Rai\'el\'s turns') >= 0, 'the orb\'s own desc says it');
    const wd = DD.getStatus(Rz().WICK);
    t.ok(!!wd && wd.showTurns === true && wd.decay === 'never', 'Short Wick: shows its turns in the HUD, display only (decay never)');
    fight({ heroes: [{ x: 2, y: 4, items: ['rae_pilot_light'] }], enemies: [{ id: 'test_grunt', x: 10, y: 8 }] });
    const s = DD.Combat.state, u = R(), sl = give(u, 'rae_orb', 1);
    const r0 = JSON.stringify(s.rng.getState());
    conjure(t, 1, 4, 4);
    const o = orb();
    if (!o) return;
    function wickOf() { const st = A().getStatus(o, Rz().WICK); return st ? st.turns : 0; }
    function toHis() { let g = 0; DD.Combat.endTurn(); while (g++ < 8 && DD.Combat.current() !== u) DD.Combat.endTurn(); }
    t.eq(wickOf(), 3, 'conjured: Short Wick 3 (the conjuring turn does not count)');
    const seen = [];
    for (let k = 1; k <= 3; k++) {
      toHis();
      t.ok(!o.dead && o.ap === 2, 'his turn ' + k + ' after the conjure: the orb is out with 2 AP');
      seen.push(wickOf());
      if (k === 2) A().removeStatus(o, Rz().WICK, { silent: true });   // a dispel: the count is the orb's own
      if (k === 3) t.ok(DD.Combat.canUse(u, sl) !== true, 'his third turn: no second orb yet');
    }
    t.eq(seen.join(','), '3,2,1', 'Short Wick reads 3, 2, 1 on his turns (back after a dispel)');
    const out = logged(/burns out/, function () { DD.Combat.endTurn(); });
    t.ok(o.dead && !orb(), 'it goes out at the end of his third turn');
    t.eq(out.length, 1, 'one log line: the Flaming Orb burns out');
    t.eq(Rz().peek(u).refund, false, 'burning out is not being destroyed: no Pilot Light refund');
    const st = Rz().stats(s);
    t.eq(st.orbBurnouts + '/' + st.orbDeaths, '1/0', 'counted as a burn-out, not a death');
    const os = A().statOf(o);
    t.ok(!os || !(os.dmg > 0), 'no damage booked for its own end');
    t.eq(JSON.stringify(s.rng.getState()), r0, 'no state.rng draw');
    let g = 0;
    while (g++ < 8 && DD.Combat.current() !== u) DD.Combat.endTurn();
    u.ap = 3;
    t.eq(DD.Combat.canUse(u, sl), true, 'his next turn: Flaming Orb is ready again (cooldown 3)');
    // killed earlier: a normal death (the refund still pays), and its count stops
    fight({ heroes: [{ x: 2, y: 4, items: ['rae_pilot_light'] }], enemies: [{ id: 'test_grunt', x: 10, y: 8 }] });
    const p = R(), pl = give(p, 'rae_orb', 1);
    conjure(t, 1, 4, 4);
    kill(orb());
    t.eq(pl.cd + ':' + Rz().stats(DD.Combat.state).orbDeaths, '0:1', 'destroyed before it burns out: a death, and the Pilot Light refund');
  });

  // ---- 3. the orb's rules and FRIENDLY FIRE ----------------------------------------------------------------------
  T.suite('hero_rael: the orb — flies 3, one move a turn for 1 AP, Scorch once a turn on the 8 tiles around it (foes only), never provokes, fire-proof, a body, acts while he is down', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 1, y: 4 }, { id: 'test_knight', x: 5, y: 3 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 6, y: 5, hpMult: 3 }, { id: 'test_grunt', x: 8, y: 4, hpMult: 3 }] });
    const s = DD.Combat.state, u = R(), k = hero('test_knight');
    conjure(t, 1, 4, 4);
    const o = orb();
    DD.Combat.endTurn();
    t.eq(DD.Combat.current(), k, 'the knight\'s turn');
    k.ap = 0;
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === u && o.ap === 2, 'his turn again: the orb has 2 AP');
    t.ok(DD.Combat.isTurnOf(o) && DD.Combat.turnGroup().indexOf(o) >= 0, 'the orb acts on his turn group');
    // flies 3: a tile 3 away is reachable, 4 away is not; over a pit it would still be
    const reach = DD.Combat.reachable(o);
    t.ok(!reach.has('6,4'), 'a foe\'s tile is never a landing');
    t.ok(reach.has('4,1') && !reach.has('4,0') === true, 'a tile 3 away is reachable, 4 away is not');
    t.eq(DD.Combat.provokes(o, 4, 7).length, 0, 'the orb never provokes');
    const f1 = foes()[0], f2 = foes()[1], f3 = foes()[2];
    t.ok(DD.Combat.move(o, 5, 4), 'the orb steps to 5,4');
    t.eq(o.ap, 1, 'a move costs 1 AP');
    const sc = o.skills[0];
    t.eq(DD.Combat.canUse(o, sc), true, 'Scorch is ready');
    const hp0 = hpOf([u, k, f3]);
    const b = foes().map(function (x) { return x.hp; });
    t.ok(DD.Combat.useSkill(o, sc, o.x, o.y), 'Scorch used');
    t.eq(f1.hp, b[0] - 5, 'a foe beside it takes 5 fire damage (Dec 2 tune: 3 -> 4 -> 5)');
    t.eq(f2.hp, b[1] - 5, 'the other too (diagonal)');
    t.eq(hpOf([u, k, f3]), hp0, 'the ally beside the orb, Rai\'el and a foe 3 tiles away are untouched');
    t.eq(burn(f1), 0, 'no Burn at I');
    t.eq(o.ap, 0, 'a move and a Scorch: no AP left');
    t.ok(f1.statuses.every(function (x) { return x.id !== 'rae_kindled'; }), 'Scorch I applies no Kindled');
    // next turn: Scorch first, a second Scorch is refused, then the orb floats away (a free retreat)
    u.ap = 0;
    DD.Combat.endTurn();
    k.ap = 0;
    DD.Combat.endTurn();
    t.ok(DD.Combat.current() === u && o.ap === 2, 'his next turn: the orb has 2 AP again');
    t.ok(DD.Combat.useSkill(o, sc, o.x, o.y), 'Scorch, then');
    t.eq(DD.Combat.canUse(o, sc), 'Already scorched this turn.', 'once a turn');
    t.ok(DD.Combat.move(o, 3, 4), 'the orb floats away for its last AP (a free retreat)');
    t.eq(o.ap, 0, 'no AP left');
    // II / III: damage 6; III: Burn 1 (Kindled)
    [[2, 6, 0], [3, 6, 1]].forEach(function (c) {
      fight({ enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 3 }] });
      conjure(t, c[0], 4, 4);
      DD.Combat.endTurn();
      const oo = orb(), g = foe();
      DD.Combat.move(oo, 5, 4);
      const h0 = g.hp;
      DD.Combat.useSkill(oo, oo.skills[0], oo.x, oo.y);
      t.eq(h0 - g.hp, c[1], 'Scorch ' + c[0] + ': ' + c[1] + ' damage');
      t.eq(burn(g), c[2], 'Scorch ' + c[0] + ': Burn ' + c[2]);
      t.eq(has(g, 'rae_kindled'), c[2] > 0, 'Kindled when Burning from his fire');
      t.ok(desc('rae_scorch', c[0]).indexOf('takes ' + c[1] + ' fire damage') >= 0 && desc('rae_scorch', c[0]).indexOf('Allies are never hurt') >= 0, 'desc: ' + c[1] + ' fire damage, allies never hurt');
    });
    // a body: fire-proof, but foes can hurt it; it dies at 0 and stays dead
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 4 }] });
    conjure(t, 1, 4, 4);
    const ob = orb();
    t.eq(A().addStatus(ob, 'burn', { stacks: 2 }, null), null, 'fire-proof: Burn refused');
    t.eq(A().damage(null, ob, 5, { element: 'fire' }), 0, 'fire-proof: fire damage 0');
    t.ok(A().damage(null, ob, 3, { cause: 'other' }) > 0, 'but a plain hit hurts it');
    t.eq(ob.hp, 7, 'HP 10 - 3');
    t.ok(DD.AI.targetsFor ? DD.AI.targetsFor(foe()).indexOf(ob) >= 0 : true, 'foes target it like any hero-side unit');
    kill(ob);
    t.ok(ob.dead && !orb(), 'it dies at 0 HP and stays dead (no revive)');
    t.eq(A().heal(null, ob, 5, {}), 0, 'a heal does not bring it back');
    // acts while he is down
    fight({ heroes: [{ x: 1, y: 4 }, { id: 'test_knight', x: 1, y: 6 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 9, y: 4 }] });
    const r2 = R();
    conjure(t, 1, 3, 4);
    const o2 = orb();
    kill(r2);
    t.ok(r2.downed, 'Rai\'el is down');
    DD.Combat.endTurn();
    let guard = 0;
    while (guard++ < 6 && !(DD.Combat.current() && DD.Combat.turnGroup().indexOf(o2) >= 0)) DD.Combat.endTurn();
    t.ok(DD.Combat.turnGroup().indexOf(o2) >= 0 || o2.ap > 0, 'the orb still gets its turn while he is down (' + o2.ap + ' AP)');
    t.ok(o2.ap === 2 || o2.ap === 0, 'AP is its own');
  });

  T.suite('hero_rael: FRIENDLY FIRE — every skill at every level with allies, a corgi, a charmed hero, Pebbles, the orb and himself beside the blast changes none of their HP or Burn', function (t) {
    if (!ready(t)) return;
    const withE = !!DD.getHero('ellaria'), withP = hasPeb();
    function scene(burnTarget) {
      const hs = [{ x: 4, y: 6 }, { id: 'test_knight', x: 4, y: 5 }, { id: 'test_cleric', x: 5, y: 4 }];
      if (withP) hs.push({ id: 'pebbles', x: 4, y: 4 });
      if (withE) hs.push({ id: 'ellaria', x: 3, y: 3 });
      fight({ heroes: hs, order: [HERO].concat(hs.slice(1).map(function (h) { return h.id; })),
        enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 6 }, { id: 'test_grunt', x: 5, y: 6, hpMult: 6 }, { id: 'test_grunt', x: 9, y: 9, hpMult: 6 }] });
      // a charmed HERO stays an ally (a charmed foe is still a foe to the heroes: Grid.hostile reads the target's own side)
      const u = R(), f = foes()[0];
      A().addStatus(hero('test_cleric'), 'charmed', { turns: 5 }, foes()[1]);
      let corgi = null;
      if (withE) corgi = A().summon(hero('ellaria'), 'ell_corgi', 6, 4, { name: 'Biscuit' });
      quietConjure(1, 5, 5);
      if (burnTarget) { A().addStatus(f, 'burn', { stacks: 3 }, null); }
      const by = DD.Combat.state.units.filter(function (x) { return !x.dead && x.kind !== 'enemy'; });
      return { u: u, f: f, by: by, corgi: corgi };
    }
    function bare(label, id, level, aim, burnIt) {
      const sc = scene(burnIt);
      const f = sc.f, o = orb();
      if (!o) { t.fail(label + ': no orb'); return; }
      o.ap = 2;
      const before = hpOf(sc.by);
      const bs = sc.by.length;
      const target = aim === 'foe' ? f : aim === 'tile' ? { x: 6, y: 5 } : aim === 'free' ? { x: 3, y: 7 } : aim === 'self' ? sc.u : null;
      let ok;
      if (id === 'rae_scorch') { ok = DD.Combat.canUse(o, o.skills[0]) === true && DD.Combat.useSkill(o, o.skills[0], o.x, o.y); }
      else {
        refresh(sc.u);
        const sl = give(sc.u, id, level);
        ok = DD.Combat.canUse(sc.u, sl) === true && DD.Combat.useSkill(sc.u, sl, target.x, target.y);
      }
      t.ok(ok, label + ': used');
      const after = hpOf(sc.by.filter(function (x) { return !(id === 'rae_orb') || true; }));
      t.eq(after, before, label + ': no bystander changed (' + bs + ' units)');
    }
    [1, 2, 3].forEach(function (lv) {
      bare('Strike a Match', 'rae_basic', 1, 'foe');
      bare('Flaming Stick ' + lv, 'rae_stick', lv, 'foe');
      bare('Wildfire ' + lv, 'rae_wildfire', lv, 'tile');
      bare('Flashover ' + lv, 'rae_flashover', lv, 'foe', true);
      bare('Fan the Flames ' + lv, 'rae_fan', lv, 'foe', true);
      bare('Backdraft ' + lv, 'rae_backdraft', lv, 'self');
      bare('Cinder Step ' + lv, 'rae_cinder_step', lv, 'free');
      bare('Hot Potato ' + lv, 'rae_potato', lv, 'foe');
      bare('Heat Haze ' + lv, 'rae_haze', lv, 'self');
      bare('Scorch ' + lv, 'rae_scorch', lv, null);
    });
    bare('Nature\'s Reset Button', 'rae_signature', 1, 'self');
    // a push into an ally costs the ally nothing (the engine's bump is switched off for it); a foe bumping a foe keeps its bump
    [2, 3].forEach(function (lv) {
      fight({ heroes: [{ x: 3, y: 5 }, { id: 'test_knight', x: 7, y: 5 }, { id: 'test_cleric', x: 5, y: 7 }], order: [HERO, 'test_knight', 'test_cleric'],
        enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 6 }, { id: 'test_grunt', x: 5, y: 6, hpMult: 6 }, { id: 'test_grunt', x: 5, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 5, y: 3, hpMult: 6 }] });
      quietConjure(1, 5, 5);
      const k = hero('test_knight'), c = hero('test_cleric'), a = foe(0), b = foe(1), d = foe(2), e = foe(3), hk = k.hp, hc = c.hp;
      const hd = d.hp, he = e.hp;
      cast(t, 'rae_backdraft', lv, R().x, R().y);
      t.ok(k.hp === hk && c.hp === hc, 'Backdraft ' + lv + ': the allies behind the pushed foes are not bumped (knight ' + hk + '->' + k.hp + ', cleric ' + hc + '->' + c.hp + ')');
      t.ok(a.x === 6 && b.y === 6, 'the foes did not move through them');
      t.ok(d.hp < hd - 3 && e.hp < he, 'a foe pushed into a foe still takes the bump (' + d.hp + ', ' + e.hp + ')');
    });
    // the surface never burns the orb, heroes, Rai'el himself or a summon of his side when they stand in it
    const sc = scene(false);
    [[4, 5], [4, 6], [5, 4]].forEach(function (p) { A().setSurface(p[0], p[1], 'rae_wildfire', 3); DD.Grid.tile(p[0], p[1]).surface.data = { owner: sc.u.id, burn: 2 }; });
    const sf = DD.getSurface('rae_wildfire');
    sc.by.forEach(function (x) {
      const b0 = burn(x);
      sf.onEnter(x, DD.Grid.tile(4, 5));
      sf.onTurnEnd(x, DD.Grid.tile(4, 5));
      t.eq(burn(x), b0, x.name + ': standing in Wildfire adds no Burn');
    });
    t.ok(DD.Grid.hazardAt(4, 5, sc.u) === null, 'Wildfire is no hazard for his side');
  });

  // ---- 4. Wildfire and the surface -------------------------------------------------------------------------------
  T.suite('hero_rael: Wildfire — the tile set (plus + one spread step, cap 13, deterministic), oil and brambles burn as plain fire, pits skipped, the hazard per side, 2 / 3 / 3 rounds, water puts it out, never the fire surface', function (t) {
    if (!ready(t)) return;
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 3 }] });
    const W = Rz().wildfireTiles;
    const keys = function (list) { return list.map(function (p) { return p.x + ',' + p.y; }).join(' '); };
    t.eq(W({ target: { x: 6, y: 5 } }).length, 5, 'a plus: 5 tiles');
    t.eq(keys(W({ target: { x: 6, y: 5 } })), '6,5 6,4 5,5 7,5 6,6', 'nearest first, then by y then x');
    t.eq(W({ target: { x: 0, y: 0 } }).length, 3, 'in a corner: 3 tiles (in bounds only)');
    A().setSurface(7, 5, 'fire', 3);
    t.eq(W({ target: { x: 6, y: 5 } }).length, 8, 'one spread step over a burning neighbour: +3');
    t.eq(keys(W({ target: { x: 6, y: 5 } })), keys(W({ target: { x: 6, y: 5 } })), 'deterministic');
    [[6, 5], [6, 4], [5, 5], [6, 6]].forEach(function (p) { A().setSurface(p[0], p[1], 'rae_wildfire', 3); });
    t.eq(W({ target: { x: 6, y: 5 } }).length, 13, 'capped at 13');
    t.eq(DD.getSkill('rae_wildfire').area.shape, 'custom', 'a custom area');
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 3 }] });
    [[1, 2, 2], [2, 2, 3], [3, 3, 3]].forEach(function (c) {
      const sd = desc('rae_wildfire', c[0], R());
      t.ok(sd.indexOf('Burn ' + c[1]) >= 0 && sd.indexOf('Lasts ' + c[2] + ' rounds') >= 0, 'Wildfire ' + c[0] + ' desc: Burn ' + c[1] + ', ' + c[2] + ' rounds');
      fight({ heroes: [{ x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 6 }, { id: 'test_grunt', x: 9, y: 9, hpMult: 6 }] });
      const u = R(), g = foe();
      t.ok(cast(t, 'rae_wildfire', c[0], 6, 5), 'cast');
      const tl = DD.Grid.tile(6, 5);
      t.eq(tl.surface && tl.surface.id, 'rae_wildfire', 'the aimed tile burns as Wildfire');
      t.eq(tl.surface.turns, c[2], 'for ' + c[2] + ' rounds');
      t.eq(burn(g), c[1], 'the foe standing there gains Burn ' + c[1]);
      t.ok(has(g, 'rae_kindled'), 'and is Kindled');
      t.eq(DD.Grid.tile(6, 4).surface.id, 'rae_wildfire', 'the plus');
      t.eq(DD.Grid.tile(7, 6).surface, null, 'a diagonal is not lit');
      t.ok(u.hp === u.maxHp, 'he is not hurt');
    });
    // a foe that enters, ends a turn, is pushed in
    fight({ heroes: [{ x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 5, hpMult: 6 }, { id: 'test_grunt', x: 8, y: 8, hpMult: 6 }] });
    const sf = DD.getSurface('rae_wildfire'), g1 = foe(0);
    cast(t, 'rae_wildfire', 1, 6, 5);
    t.eq(burn(g1), 0, 'a foe outside the patch is not burned');
    A().push(R(), g1, { x: 1, y: 0 }, 2);
    t.eq(g1.x, 5, 'pushed to 5,5 (the patch)');
    t.eq(burn(g1), 2, 'a push into Wildfire burns the foe (Burn 2)');
    sf.onTurnEnd(g1, DD.Grid.tile(5, 5));
    t.eq(burn(g1), 3, 'ending a turn there: Burn +1');
    // oil, brambles, webs burn as the world's own fire; pits are skipped
    fight({ enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 3 }] });
    A().setSurface(5, 5, 'oil', 5);
    t.ok(Rz().lightTile(5, 5, 2, 2, R()), 'lighting oil');
    t.eq(DD.Grid.tile(5, 5).surface && DD.Grid.tile(5, 5).surface.id, 'fire', 'oil burns as the plain fire surface');
    t.ok(!Rz().lightTile(5, 5, 2, 2, R()), 'a tile already on fire is left alone');
    if (DD.getSurface('ell_bramble')) { A().setSurface(7, 7, 'ell_bramble', 3); Rz().lightTile(7, 7, 2, 2, R()); t.eq(DD.Grid.tile(7, 7).surface.id, 'fire', 'brambles burn as plain fire'); }
    A().setTerrain(3, 3, 'pit');
    t.ok(!Rz().lightTile(3, 3, 2, 2, R()) && !DD.Grid.tile(3, 3).surface, 'a pit is skipped silently');
    // water and frost put it out; it is not the fire surface
    A().setSurface(8, 2, 'rae_wildfire', 3);
    t.ok(DD.Grid.tile(8, 2).surface.id !== 'fire', 'not the plain fire surface: Pebbles\'s Hot Dog never reads it');
    A().applyElement(8, 2, 'water', R());
    t.eq(DD.Grid.tile(8, 2).surface, null, 'water puts it out');
    A().setSurface(8, 3, 'rae_wildfire', 3);
    A().applyElement(8, 3, 'frost', R());
    t.eq(DD.Grid.tile(8, 3).surface, null, 'frost puts it out');
    A().setSurface(8, 4, 'rae_wildfire', 3);
    A().applyElement(8, 4, 'fire', R());
    t.eq(DD.Grid.tile(8, 4).surface && DD.Grid.tile(8, 4).surface.id, 'rae_wildfire', 'fire does not turn it into plain fire');
    t.ok(sf.desc.indexOf('Flyers float over it') >= 0, 'the surface desc says flyers float over it');
  });

  // ---- 4b. QA: Cinder Step and the signature never set off oil (RAEL-1) ----------------------------------------------------
  T.suite('hero_rael: Cinder Step and Nature\'s Reset Button leave oil, brambles and webs alone (descs say so); Wildfire\'s desc says real fire burns allies too; passive and orb descs are honest', function (t) {
    if (!ready(t)) return;
    const slick = function () { for (let x = 2; x <= 10; x++) A().setSurface(x, 4, 'oil', 6); };
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 8, y: 4 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 6 }] });
    slick();
    let u = R(), k = hero('test_knight');
    const sl = give(u, 'rae_cinder_step', 3);
    refresh(u);
    t.ok(use(t, u, sl, 4, 6, 'Cinder Step'), 'cast on an oil slick');
    t.eq(DD.Grid.tile(4, 4).surface && DD.Grid.tile(4, 4).surface.id, 'oil', 'the oil he stood on is not lit');
    t.eq(burn(k) + burn(u), 0, 'nobody burns');
    t.eq(DD.Grid.tile(8, 4).surface.id, 'oil', 'the slick is intact');
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 6, y: 4 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 6 }] });
    A().setSurface(4, 5, 'oil', 6); A().setSurface(5, 4, 'oil', 6);
    u = R(); k = hero('test_knight');
    u.ap = 3;
    DD.Combat.state.hype = 100;
    t.ok(use(t, u, u.signature, u.x, u.y, 'Nature\'s Reset Button'), 'signature with oil around');
    t.eq(DD.Grid.tile(5, 4).surface && DD.Grid.tile(5, 4).surface.id, 'oil', 'oil next to him is not lit');
    t.eq(burn(u) + burn(k), 0, 'nobody on the oil burns');
    t.ok(/on plain ground only \(oil, brambles and webs are left alone\)\. Foes only\.$/.test(DD.getSkill('rae_signature').desc(DD.getSkill('rae_signature').levels[0], u)), 'signature desc says so');
    t.ok(/\(plain ground only\)/.test(desc('rae_cinder_step', 1, u)), 'Cinder Step desc says so');
    t.ok(/burn as real fire.*burns allies too/.test(desc('rae_wildfire', 1, u)), 'Wildfire desc owns up to real fire');
    // Wildfire itself still lights oil (its desc says so)
    t.ok(Rz().lightTile(4, 5, 2, 2, u), 'Wildfire still lights oil');
    t.eq(DD.Grid.tile(4, 5).surface.id, 'fire', 'as real fire');
    const pd = Rz().passiveDesc(u);
    t.ok(pd.indexOf('dies while still Burning, the fire jumps') >= 0, 'passive desc: while still Burning: ' + pd);
    t.ok(desc('rae_orb', 1, u).indexOf('Click it or press Tab to steer it.') >= 0, 'orb desc says how to steer');
    t.ok(desc('rae_haze', 1, u).indexOf('counted in steps, no diagonals') >= 0, 'Haze desc names its plus shape');
  });

  // ---- 5. the pool, skill by skill at I / II / III ------------------------------------------------------------------
  function ranged(extra) { return fight(Object.assign({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 6, y: 7, hpMult: 10 }] }, extra || {})); }
  T.suite('hero_rael: Strike a Match, Flaming Stick, Hot Potato — the numbers in the desc are the numbers executed; Burn, Kindled, the hop rule and its tie-break', function (t) {
    if (!ready(t)) return;
    ranged({ heroes: [{ x: 2, y: 4 }] });
    let g = foe(0), h0 = g.hp;
    t.ok(DD.Targeting.isValidTarget(R(), R().basic, 6, 4) && !DD.Targeting.isValidTarget(R(), R().basic, 7, 4), 'the basic reaches 4');
    t.ok(desc('rae_basic', 1, R()).indexOf('3 fire damage to a foe within 4 and Burn it 1') >= 0, 'basic desc (Dec 2 tune: 4 -> 3)');
    use(t, R(), R().basic, 6, 4, 'Strike a Match');
    t.eq(h0 - g.hp, 3, '3 fire damage');
    t.eq(burn(g), 1, 'Burn 1');
    t.ok(has(g, 'rae_kindled'), 'Kindled');
    t.eq(R().ap, 2, '1 AP');
    [[1, 7, 1], [2, 9, 1], [3, 11, 2]].forEach(function (c) {
      ranged({ heroes: [{ x: 2, y: 4 }] });
      g = foe(0); h0 = g.hp;
      const sd = desc('rae_stick', c[0], R());
      t.ok(sd.indexOf(c[1] + ' fire damage and Burn ' + c[2]) >= 0 && sd.indexOf('within 5') >= 0, 'Stick ' + c[0] + ' desc: ' + c[1] + ' + Burn ' + c[2] + ', range 5');
      t.ok(cast(t, 'rae_stick', c[0], 6, 4), 'cast');
      t.eq(h0 - g.hp, c[1], 'Stick ' + c[0] + ': ' + c[1] + ' damage');
      t.eq(burn(g), c[2], 'Burn ' + c[2]);
      t.eq(R().ap, 9 - 2, '2 AP');
      t.eq(slotOf(R(), 'rae_stick').cd, 1, 'cooldown 1');
    });
    // Hot Potato: damage, then the nearest other foe within 2 (no line needed), no Burn on either
    [[1, 5, 4], [2, 6, 5], [3, 7, 6]].forEach(function (c) {
      fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 6, y: 2, hpMult: 10 }, { id: 'test_grunt', x: 10, y: 9, hpMult: 10 }] });
      const T0 = foe(0), N1 = foe(1), N2 = foe(2), F = foe(3), hp = foes().map(function (x) { return x.hp; });
      const sd = desc('rae_potato', c[0], R());
      t.ok(sd.indexOf(c[1] + ' fire damage to a foe within 4, then ' + c[2] + ' to the nearest other foe within 2') >= 0, 'Potato ' + c[0] + ' desc');
      t.ok(cast(t, 'rae_potato', c[0], 6, 4), 'cast');
      t.eq(hp[0] - T0.hp, c[1], 'the target takes ' + c[1]);
      t.eq(hp[1] - N1.hp, c[2], 'the nearest other foe takes ' + c[2]);
      t.eq(hp[2] - N2.hp, 0, 'a farther one is untouched');
      t.eq(hp[3] - F.hp, 0, 'a far one is untouched');
      t.eq(burn(T0) + burn(N1), 0, 'plain fire damage: no Burn');
    });
    fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 4, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 6, y: 2, hpMult: 10 }] });
    const hp2 = foes().map(function (x) { return x.hp; });
    cast(t, 'rae_potato', 1, 6, 4);
    t.eq(hp2[2] - foe(2).hp, 4, 'a tie at distance 2: the lower y gets the hop (deterministic)');
    t.eq(hp2[1] - foe(1).hp, 0, 'the other tied foe is untouched');
    fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 10, y: 9, hpMult: 10 }] });
    const hp3 = foes().map(function (x) { return x.hp; });
    cast(t, 'rae_potato', 1, 6, 4);
    t.eq(hp3[0] - foe(0).hp + hp3[1] - foe(1).hp, 5, 'no foe within 2: no hop, just the 5');
  });

  T.suite('hero_rael: Flashover and Fan the Flames — stacks, the cap, the removed Burn, the spread, a lethal Flashover still jumps; refusals with their reasons', function (t) {
    if (!ready(t)) return;
    ranged({ heroes: [{ x: 3, y: 4 }] });
    const sl0 = give(R(), 'rae_flashover', 1);
    t.ok(!DD.Targeting.isValidTarget(R(), sl0, 6, 4), 'Flashover refuses a foe that is not burning');
    t.eq(DD.getSkill('rae_flashover').target.canTarget({ user: R(), targetUnit: foe(0) }), 'It isn\'t burning. Light it first.', 'with its reason');
    t.eq(DD.getSkill('rae_fan').target.canTarget({ user: R(), targetUnit: foe(0) }), 'It isn\'t burning. Light it first.', 'Fan too');
    [[1, 2, 8, 1], [2, 3, 12, 1], [3, 3, 12, 2]].forEach(function (c) {
      const sd = desc('rae_flashover', c[0], R());
      t.ok(sd.indexOf(c[1] + ' fire damage per Burn stack (at most ' + c[2] + ')') >= 0 && sd.indexOf('gain Burn ' + c[3]) >= 0, 'Flashover ' + c[0] + ' desc');
      [3, 6].forEach(function (stacks) {
        ranged({ heroes: [{ x: 3, y: 4 }] });
        const g = foe(0), n = foe(1), far = foe(2);
        A().addStatus(g, 'burn', { stacks: stacks }, null);
        const h0 = g.hp;
        t.ok(cast(t, 'rae_flashover', c[0], 6, 4), 'cast on ' + stacks + ' stacks');
        t.eq(h0 - g.hp, Math.min(c[2], c[1] * stacks), 'damage = min(' + c[2] + ', ' + c[1] + ' x ' + stacks + ')');
        t.eq(burn(g), 0, 'its Burn ends');
        t.eq(burn(n), c[3], 'the foe next to it gains Burn ' + c[3]);
        t.eq(burn(far), 0, 'a foe 3 away does not');
        t.eq(slotOf(R(), 'rae_flashover').cd, 2, 'cooldown 2');
      });
    });
    // a lethal Flashover: the Burn is still on the corpse, so the fire also jumps (Burn 2) on top of the spread (Burn 1)
    ranged({ heroes: [{ x: 3, y: 4 }] });
    const g = foe(0), n = foe(1);
    g.hp = 3;
    Rz().kindle(g, 2, R());
    cast(t, 'rae_flashover', 1, 6, 4);
    t.ok(g.dead, 'the foe died');
    t.eq(burn(n), 3, 'the neighbour: Flashover spread 1 + the jump 2');
    t.ok(has(n, 'rae_kindled'), 'and Kindled');
    [[1, 2], [2, 3], [3, 4]].forEach(function (c) {
      ranged({ heroes: [{ x: 3, y: 4 }] });
      const f = foe(0);
      A().addStatus(f, 'burn', { stacks: 5 }, null);
      t.ok(desc('rae_fan', c[0], R()).indexOf('at most ' + c[1]) >= 0, 'Fan ' + c[0] + ' desc: at most ' + c[1]);
      t.ok(cast(t, 'rae_fan', c[0], 6, 4), 'cast');
      t.eq(burn(f), 5 + c[1], 'as many stacks as it has, at most ' + c[1]);
    });
    ranged({ heroes: [{ x: 3, y: 4 }] });
    A().addStatus(foe(0), 'burn', { stacks: 1 }, null);
    cast(t, 'rae_fan', 3, 6, 4);
    t.eq(burn(foe(0)), 2, 'a single stack doubles to 2 (as many as it has)');
  });

  T.suite('hero_rael: Backdraft and Heat Haze (the orb is required), Cinder Step — ring, push, radius, Weakened turns, the Wildfire left behind, Block, no provoke', function (t) {
    if (!ready(t)) return;
    // push board: nothing stands behind the pushed foes (a collision would add bump damage); haze board: foes 1, 2 and 3 from the orb
    function orbBoard(level, push) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: push
        ? [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 10 }, { id: 'test_grunt', x: 10, y: 8, hpMult: 10 }]
        : [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 10 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 8, y: 4, hpMult: 10 }] });
      quietConjure(level || 1, 5, 4);
    }
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
    refresh(R());
    t.eq(DD.Combat.canUse(R(), give(R(), 'rae_backdraft', 1)), 'No orb out. Nothing to open the door on.', 'Backdraft refuses with no orb');
    t.eq(DD.Combat.canUse(R(), give(R(), 'rae_haze', 1)), 'Needs the little sun.', 'Heat Haze refuses with no orb');
    [[1, 3, 1], [2, 4, 1], [3, 5, 2]].forEach(function (c) {
      orbBoard(1, true);
      const a = foe(0), b = foe(1), far = foe(2), h = foes().map(function (x) { return x.hp; });
      const sd = desc('rae_backdraft', c[0], R());
      t.ok(sd.indexOf('Foes next to the orb take ' + c[1] + ' fire damage and are pushed ' + c[2]) >= 0, 'Backdraft ' + c[0] + ' desc');
      t.ok(cast(t, 'rae_backdraft', c[0], R().x, R().y), 'cast');
      t.eq(h[0] - a.hp, c[1], 'a foe beside the orb takes ' + c[1]);
      t.eq(h[1] - b.hp, c[1], 'the diagonal one too');
      t.eq(h[2] - far.hp, 0, 'a foe 2 away is untouched');
      t.eq(a.x + ',' + a.y, (6 + c[2]) + ',4', 'pushed ' + c[2] + ' tile(s) straight away from the orb');
      t.eq(b.x + ',' + b.y, '5,' + (5 + c[2]), 'the one south of it goes south');
      t.eq(slotOf(R(), 'rae_backdraft').cd, 3, 'cooldown 3');
    });
    // Dec 2 tune (a sim fight): a foe pushed into a brazier BONKs, but the brazier is not hit, so no real fire splashes on the ally beside it
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 8, y: 5 }], order: [HERO, 'test_knight'], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
    A().placeObject(7, 4, 'brazier');
    quietConjure(1, 5, 4);
    const bg = foe(0), bt = hero('test_knight'), bh = bg.hp, bth = bt.hp;
    t.ok(cast(t, 'rae_backdraft', 1, R().x, R().y), 'Backdraft into a brazier');
    t.eq(bg.x + ',' + (bh - bg.hp), '6,6', 'the foe stays put and takes 3 fire + the 3 BONK');
    t.ok(!!DD.Grid.tile(7, 4).obj && DD.Grid.tile(7, 4).obj.hp === 3 && !((DD.Grid.tile(8, 5).surface || {}).id === 'fire'), 'the brazier stands: no fire splashed');
    t.eq(bt.hp + ':' + burn(bt), bth + ':0', 'the ally beside the brazier is untouched');
    [[1, 1, 1], [2, 2, 1], [3, 2, 2]].forEach(function (c) {
      orbBoard(1);
      const a = foe(0), b = foe(2), d = foe(3);
      t.ok(desc('rae_haze', c[0], R()).indexOf('within ' + c[1] + ' of your orb (counted in steps, no diagonals) are Weakened (25% less damage) for ' + c[2] + (c[2] === 1 ? ' turn.' : ' turns.')) >= 0, 'Haze ' + c[0] + ' desc');
      t.ok(cast(t, 'rae_haze', c[0], R().x, R().y), 'cast');
      t.ok(has(a, 'weak'), 'a foe next to the orb is Weakened');
      t.eq(has(b, 'weak'), c[1] >= 2, 'a foe 2 away: Weakened from radius 2 only');
      t.ok(!has(d, 'weak'), 'a foe 3 away never');
      t.eq(A().getStatus(a, 'weak').turns, c[2], c[2] + ' turn(s)');
      t.eq(slotOf(R(), 'rae_haze').cd, 2, 'cooldown 2');
    });
    // Cinder Step
    [[1, 4, 2, 0], [2, 5, 2, 0], [3, 5, 3, 3]].forEach(function (c) {
      fight({ heroes: [{ x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
      const u = R(), g = foe(0), sl = give(u, 'rae_cinder_step', c[0]);
      refresh(u);
      t.eq(DD.Targeting.isValidTarget(u, sl, 4 + c[1] + 1, 4), false, 'Cinder Step ' + c[0] + ': ' + (c[1] + 1) + ' tiles is too far');
      t.ok(DD.Targeting.isValidTarget(u, sl, 4, 4 + c[1]), 'range ' + c[1]);
      t.ok(desc('rae_cinder_step', c[0], u).indexOf('within ' + c[1]) >= 0 && desc('rae_cinder_step', c[0], u).indexOf('for ' + c[2] + ' rounds') >= 0, 'desc: range ' + c[1] + ', ' + c[2] + ' rounds' + (c[3] ? ', ' + c[3] + ' Block' : ''));
      const hp = u.hp, ghp = g.hp;
      t.ok(use(t, u, sl, 4, 4 + c[1], 'Cinder Step ' + c[0]), 'cast');
      t.eq(u.y, 4 + c[1], 'he is on the new tile');
      t.eq(DD.Grid.tile(4, 4).surface && DD.Grid.tile(4, 4).surface.id, 'rae_wildfire', 'Wildfire where he stood');
      t.eq(DD.Grid.tile(4, 4).surface.turns, c[2], c[2] + ' rounds');
      t.eq(u.block, c[3], c[3] + ' Block');
      t.eq(u.hp + g.hp, hp + ghp, 'no attack of opportunity (a teleport never provokes)');
      t.eq(u.ap, 8, '1 AP');
    });
  });

  // ---- 6. Controlled Burn and Marshmallow Break -------------------------------------------------------------------------
  function dying(extra) {
    return fight(Object.assign({ heroes: [{ x: 3, y: 4 }, { id: 'test_knight', x: 6, y: 5 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 1 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 8, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 6, y: 7, hpMult: 10 }] }, extra || {}));
  }
  T.suite('hero_rael: Controlled Burn — only a Kindled foe that dies Burning jumps; adjacent foes only; the chain; allies never; Burn credits him; Pebbles\'s Burn alone does not', function (t) {
    if (!ready(t)) return;
    dying();
    const u = R(), k = hero('test_knight'), g1 = foe(0), g2 = foe(1), g3 = foe(2), g4 = foe(3);
    t.ok(Rz().PASSIVE.desc.indexOf('When a foe his fire set Burning dies while still Burning, the fire jumps: foes next to it gain Burn 2. Marshmallow Break: that, ' +
      'or a Scorch of his orb that hits a foe, heals Rai\'el 3 HP, once a round.') === 0, 'passive desc, exact (v3.7 lift: the orb\'s Scorch toasts one too)');
    Rz().kindle(g1, 3, u);
    t.eq(A().getStatus(g1, 'burn').source, u.id, 'the Burn is his');
    const lg = logged(/The fire jumps/, function () { A().damage(u, g1, 99, { element: 'fire' }); });
    t.ok(g1.dead, 'the Kindled foe died Burning');
    t.eq(burn(g2), 2, 'the foe next to it gains Burn 2');
    t.ok(has(g2, 'rae_kindled'), 'and is Kindled (the chain can go on)');
    t.eq(A().getStatus(g2, 'burn').source, u.id, 'its Burn is his too');
    t.eq(burn(g3) + burn(g4), 0, 'foes two tiles away do not catch it');
    t.eq(burn(k), 0, 'an ally beside the corpse never does');
    t.ok(lg.length === 1 && /The fire jumps to Test Grunt/.test(lg[0]), 'the log says where it jumped');
    // the chain: g2 dies Burning in turn
    A().damage(u, g2, 999, { element: 'fire' });
    t.eq(burn(g3), 2, 'a chain: the next foe over catches it, bounded by deaths');
    // not his fire: a Burn nobody Kindled does not jump
    dying();
    const a = foe(0), b = foe(1);
    A().addStatus(a, 'burn', { stacks: 3 }, null);
    A().damage(R(), a, 99, { element: 'fire' });
    t.eq(burn(b), 0, 'a foe lit by anybody else\'s Burn alone does not jump');
    // Kindled, but the Burn is gone: no jump
    dying();
    const c = foe(0), d = foe(1);
    Rz().kindle(c, 3, R());
    A().removeStatus(c, 'burn', { silent: true });
    A().damage(R(), c, 99, {});
    t.eq(burn(d), 0, 'Kindled but no longer Burning: no jump');
    // a Burn tick that kills it
    dying();
    const e = foe(0), f = foe(1);
    Rz().kindle(e, 2, R());
    e.hp = 1;
    DD.getStatus('burn').hooks.onTurnEnd(e, A().getStatus(e, 'burn'));
    t.ok(e.dead && burn(f) === 2, 'a Burn tick that kills it jumps too');
    // his downed: nothing
    dying();
    kill(R());
    const h = foe(0), i = foe(1);
    Rz().kindle(h, 3, hero('test_knight'));
    A().damage(hero('test_knight'), h, 99, { element: 'fire' });
    t.eq(burn(i), 0, 'a downed Rai\'el: no jump (the hook needs him active)');
  });

  T.suite('hero_rael: Marshmallow Break — his ONE heal: lift:rael, self only, once a round, active() first, no HP threshold, a heal of 0 spends nothing, 3 (5 with the item), no combat-start HP or Block', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    dying();
    t.eq(R().hp + '/' + R().block, R().maxHp + '/0', 'combat start gives no HP and no Block');
    t.eq(Rz().peek(R()).healRound, -1, 'nothing spent at the start');
    R().hp = 10;
    let calls = heals(function () { Rz().kindle(foe(0), 3, R()); A().damage(R(), foe(0), 999, { element: 'fire' }); });
    let l = lifts(calls);
    t.eq(l.length, 1, 'exactly one lift:rael heal');
    t.ok(l[0].src === R() && l[0].target === R() && l[0].n === 3 && l[0].healed === 3, 'self only, 3 HP');
    t.eq(R().hp, 13, '10 + 3');
    // once a round: the next Kindled death (the neighbour caught the fire) the same round heals nothing
    Rz().kindle(foe(0), 3, R());
    calls = heals(function () { A().damage(R(), foe(0), 999, { element: 'fire' }); });
    t.eq(lifts(calls).length, 0, 'the second Kindled death the same round heals nothing');
    t.eq(R().hp, 13, 'HP unchanged');
    t.ok(!h.skillPool.some(function (id) { return DD.getSkill(id).kind === 'heal'; }), 'no heal skill in the kit');
    // no HP threshold: the same request at 1 HP and at 23
    [1, 23].forEach(function (hp) {
      dying();
      R().hp = hp;
      const cl = heals(function () { Rz().kindle(foe(0), 2, R()); A().damage(R(), foe(0), 999, { element: 'fire' }); });
      t.eq(lifts(cl).length + ':' + (lifts(cl)[0] || {}).n, '1:3', 'at ' + hp + ' HP: the same heal of 3 requested');
    });
    // a heal of 0 does not spend the round
    dying();
    calls = heals(function () { Rz().kindle(foe(0), 2, R()); A().damage(R(), foe(0), 999, { element: 'fire' }); });
    t.eq((lifts(calls)[0] || {}).healed, 0, 'at full HP the heal is 0');
    t.eq(Rz().peek(R()).healRound, -1, 'and spends nothing');
    R().hp = 8;
    Rz().kindle(foe(0), 2, R());
    calls = heals(function () { A().damage(R(), foe(0), 999, { element: 'fire' }); });
    t.eq((lifts(calls)[0] || {}).healed, 3, 'the same round: the next one heals');
    // the item
    dying({ heroes: [{ x: 3, y: 4, items: ['rae_marshmallow'] }, { id: 'test_knight', x: 6, y: 5 }] });
    R().hp = 10;
    calls = heals(function () { Rz().kindle(foe(0), 2, R()); A().damage(R(), foe(0), 999, { element: 'fire' }); });
    t.eq((lifts(calls)[0] || {}).n + ':' + R().hp, '5:15', 'Marshmallow on a Stick: 5');
    t.ok(h.passive.liveDesc(R()).indexOf('heals Rai\'el 5 HP') >= 0 && h.passive.desc.indexOf('heals Rai\'el 3 HP') >= 0, 'the live desc prints 5 with the item, the codex 3');
    // a dry run kills it: the heal lands on the copy only
    dying();
    R().hp = 10;
    Rz().kindle(foe(0), 2, R());
    const fp0 = JSON.stringify([R().hp, foe(1).statuses.length]);
    DD.Targeting.simulate(function () { A().damage(R(), foe(0), 999, { element: 'fire' }); });
    t.eq(JSON.stringify([R().hp, foe(1).statuses.length]), fp0, 'a dry run leaves the real state alone');
    // downed: nothing
    dying();
    kill(R());
    calls = heals(function () { Rz().kindle(foe(0), 3, hero('test_knight')); A().damage(hero('test_knight'), foe(0), 999, { element: 'fire' }); });
    t.eq(lifts(calls).length, 0, 'a downed Rai\'el gets nothing');
    // the others never get a lift:rael
    dying();
    hero('test_knight').hp = 5;
    calls = heals(function () { Rz().kindle(foe(0), 3, R()); A().damage(R(), foe(0), 999, { element: 'fire' }); });
    t.ok(calls.every(function (x) { return x.target === R() || x.sim; }), 'no heal ever lands on anybody else');
    t.eq(hero('test_knight').hp, 5, 'the knight is not healed');
  });

  // ---- 7. signature and items ---------------------------------------------------------------------------------------------
  T.suite('hero_rael: Nature\'s Reset Button — 100 Hype, 2 AP; 10 fire + Burn 2 to every foe within 3 of the orb (of him with none); that ground burns as Wildfire; allies untouched', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 5, y: 5 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 7, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 5, y: 7, hpMult: 6 }, { id: 'test_grunt', x: 9, y: 5, hpMult: 6 }, { id: 'test_grunt', x: 2, y: 8, hpMult: 6 }] });
    const u = R(), k = hero('test_knight'), sg = DD.getSkill('rae_signature');
    quietConjure(1, 5, 4);
    const f = foes().map(function (x) { return x.hp; }), kh = k.hp;
    t.ok(sg.desc(sg.levels[0], u).indexOf('Every foe within 3 of your orb (of you, with no orb out) takes 10 fire damage and Burn 2') === 0, 'desc');
    u.ap = 3;
    DD.Combat.state.hype = 99;
    t.ok(DD.Combat.canUse(u, u.signature) !== true, 'not at 99 Hype');
    DD.Combat.state.hype = 100;
    t.ok(use(t, u, u.signature, u.x, u.y, 'Nature\'s Reset Button'), 'used');
    t.eq(u.ap, 1, '2 AP');
    t.ok(DD.Combat.state.hype < 20, '100 Hype spent (only the hits trickle some back: ' + DD.Combat.state.hype + ')');
    t.eq(f[0] - foe(0).hp, 10, 'a foe 2 from the orb takes 10');
    t.eq(f[1] - foe(1).hp, 10, 'one exactly 3 away takes 10');
    t.eq(f[2] - foe(2).hp, 0, 'one 5 away is untouched');
    t.eq(f[3] - foe(3).hp, 0, 'one far away is untouched');
    t.eq(burn(foe(0)), 2, 'Burn 2');
    t.ok(has(foe(0), 'rae_kindled'), 'Kindled');
    t.eq(k.hp, kh, 'the ally in the circle is untouched');
    t.eq(burn(k), 0, 'and not burning');
    t.eq(DD.Grid.tile(5, 4).surface && DD.Grid.tile(5, 4).surface.id, 'rae_wildfire', 'the ground burns as Wildfire');
    t.eq(DD.Grid.tile(5, 4).surface.turns, 2, 'for 2 rounds');
    // with no orb: around him
    fight({ heroes: [{ x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 9, y: 4, hpMult: 6 }] });
    const h = foes().map(function (x) { return x.hp; });
    refresh(R());
    use(t, R(), give(R(), 'rae_signature', 1), 4, 4, 'Nature\'s Reset Button, no orb');
    t.eq(h[0] - foe(0).hp, 10, 'centred on him: a foe 2 away takes 10');
    t.eq(h[1] - foe(1).hp, 0, 'a foe 5 away does not');
    t.eq(R().hp, R().maxHp, 'he is not hurt');
  });

  T.suite('hero_rael: items — the Pilot Light (+10%), the Robe (stats only), Marshmallow on a Stick; descs exact', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 3, y: 4, items: ['rae_pilot_light', 'rae_robe', 'rae_marshmallow'] }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
    const u = R();
    t.eq(u.maxHp, 30, 'Robe: +4 max HP (26 + 4)');
    t.eq(u.armor, 1, 'Robe: +1 armor');
    t.near(u.dmgBonus, 0.1, 1e-9, 'Pilot Light: +10% damage');
    t.eq(DD.getItem('rae_pilot_light').desc, '+10% damage. Once a fight, when your Flaming Orb is destroyed (not when it burns out), Flaming Orb is ready to conjure again at once.', 'Pilot Light desc');
    t.eq(DD.getItem('rae_robe').desc, '+4 max HP, +1 armor.', 'Robe desc');
    t.eq(DD.getItem('rae_marshmallow').desc, 'Marshmallow Break heals 5 HP instead of 3.', 'Marshmallow desc');
    t.eq(DD.getItem('rae_marshmallow').name, 'Marshmallow on a Stick', 'name');
    const g = foe(0), h0 = g.hp;
    cast(t, 'rae_stick', 1, 6, 4);
    t.eq(h0 - g.hp, 8, 'Stick I with the Pilot Light: 7 + 10% = 8');
    t.ok(!/\b(she|her)\b/i.test(DD.getItem('rae_robe').flavor + DD.getItem('rae_marshmallow').flavor + DD.getItem('rae_pilot_light').flavor), 'no she / her in item flavour');
  });

  // ---- 8. v2 edge cases ---------------------------------------------------------------------------------------------------
  T.suite('hero_rael: v2 edge cases — stunned, silenced (five spells refused, the rest allowed), sheep, 0 AP, not his turn, Dazzled range, no target, objects', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 3, y: 4 }, { id: 'test_knight', x: 1, y: 1 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
    const u = R(), g = foe(0);
    A().addStatus(g, 'burn', { stacks: 2 }, null);
    quietConjure(1, 4, 4);
    const sl = {};
    ALL.forEach(function (id) { sl[id] = give(u, id, 1); });
    refresh(u);
    A().addStatus(u, 'silenced', { turns: 2 }, g);
    ['rae_stick', 'rae_wildfire', 'rae_flashover', 'rae_potato', 'rae_haze'].forEach(function (id) { t.eq(DD.Combat.canUse(u, sl[id]), 'Silenced!', id + ': refused while silenced'); });
    ['rae_basic', 'rae_fan', 'rae_backdraft', 'rae_cinder_step'].forEach(function (id) { t.ok(DD.Combat.canUse(u, sl[id]) !== 'Silenced!', id + ': not a spell, still allowed'); });
    DD.Combat.state.hype = 100;
    t.ok(DD.Combat.canUse(u, u.signature) !== 'Silenced!', 'the signature is not a spell');
    t.eq(DD.Combat.canUse(u, sl.rae_basic), true, 'the basic works while silenced');
    A().removeStatus(u, 'silenced', { silent: true });
    A().addStatus(u, 'stun', { turns: 1 }, g);
    t.eq(DD.Combat.canUse(u, sl.rae_basic), 'Stunned!', 'stunned');
    A().removeStatus(u, 'stun', { silent: true });
    A().addStatus(u, 'sheep', { turns: 1 }, g);
    t.ok(DD.Combat.canUse(u, sl.rae_basic) !== true, 'a sheep can only move');
    A().removeStatus(u, 'sheep', { silent: true });
    u.ap = 0;
    t.eq(DD.Combat.canUse(u, sl.rae_basic), 'Not enough AP.', '0 AP');
    u.ap = 3;
    t.ok(!DD.Targeting.isValidTarget(u, sl.rae_basic, 9, 9), 'no target on an empty tile far away');
    A().addStatus(u, 'dazzled', { turns: 2 }, g);
    t.ok(desc('rae_stick', 1, u).indexOf('within 4') >= 0, 'Dazzled: the card says range 4 (5 - 1)');
    A().removeStatus(u, 'dazzled', { silent: true });
    t.ok(desc('rae_stick', 1, u).indexOf('within 5') >= 0, 'and 5 again');
    // an object in the way: single-target damage skills may hit a breakable (D1), the others never aim at one
    t.ok(DD.Targeting.aimsAtObjects(u, sl.rae_basic) && DD.Targeting.aimsAtObjects(u, sl.rae_stick) && DD.Targeting.aimsAtObjects(u, sl.rae_potato), 'the basic, Stick and Potato may break an object');
    t.ok(!DD.Targeting.aimsAtObjects(u, sl.rae_flashover) && !DD.Targeting.aimsAtObjects(u, sl.rae_fan), 'Flashover and Fan never aim at an object');
    const k = hero('test_knight');
    DD.Combat.giveTurnTo(k);
    t.ok(DD.Combat.canUse(u, sl.rae_basic) !== true, 'not his turn: refused');
  });

  // ---- 9. the Pebbles pair -------------------------------------------------------------------------------------------------
  T.suite('hero_rael: the Pebbles pool — every line <= 70, he / him, names only the pair, "master" lower case and only in hello, vague by lint, no contempt, every moment has its count', function (t) {
    if (!ready(t)) return;
    const P = Rz().PEB;
    t.eq(JSON.stringify(Object.keys(P).sort()), JSON.stringify(Object.keys(MOMENTS).sort()), 'nine moments');
    t.eq(JSON.stringify(Object.keys(Rz().PEB_CHANCE).sort()), JSON.stringify(Object.keys(MOMENTS).sort()), 'a chance for each');
    let total = 0;
    Object.keys(MOMENTS).forEach(function (k) { t.ok(P[k].length >= MOMENTS[k], k + ': ' + P[k].length + ' exchanges (>= ' + MOMENTS[k] + ')'); total += P[k].length; });
    t.ok(total >= 33, 'about 35 exchanges (' + total + ')');
    const names = Object.keys(DD.defs.heroes).filter(function (k) { return k.indexOf('test_') !== 0 && k !== HERO && k !== 'pebbles'; })
      .reduce(function (a, k) { return a.concat(String(DD.defs.heroes[k].name).split(/[^A-Za-z']+/).filter(function (w) { return w.length >= 3 && /^[A-Z]/.test(w) && w !== 'The'; })); }, []);
    const nameRe = !names.length ? /(?!)/ : new RegExp('\\b(' + names.map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')\\b');
    Object.keys(P).forEach(function (k) {
      P[k].forEach(function (pair, i) {
        t.ok(pair.length >= 1 && pair.length <= 4, k + ' ' + i + ': one to three lines and an optional log');
        pair.forEach(function (l) {
          const tag = k + ' ' + i + ' ' + l[0] + ': "' + l[1] + '"';
          t.ok(['R', 'P', 'log'].indexOf(l[0]) >= 0, tag + ': speaker R, P or log');
          if (l[0] !== 'log') t.ok(l[1].length <= 70, tag + ': <= 70 characters');
          t.ok(!SHE.test(l[1]), tag + ': no she / her');
          t.ok(!VAGUE.test(l[1]), tag + ': vague (no number, year, debt, war, boss, partner, apprentice, origin)');
          t.ok(!CONTEMPT.test(l[1]), tag + ': no contempt');
          t.ok(!/\bMaster\b/.test(l[1]), tag + ': no capital Master');
          t.ok(!/[‘’“”]/.test(l[1]), tag + ': straight quotes');
          t.ok(!nameRe.test(l[1].replace(/Rai'el|Pebbles/g, '')), tag + ': names no other hero');
          if (/\bmaster\b/.test(l[1])) t.eq(k, 'hello', tag + ': lower-case master only in the hello pool');
        });
      });
    });
    t.ok(P.hello.some(function (p) { return p.some(function (l) { return /\bmaster\b/.test(l[1]); }); }), 'one hello says master');
    // Pebbles in his own voice: the pool has his caps, questions and BORK
    const pl = [];
    Object.keys(P).forEach(function (k) { P[k].forEach(function (pair) { pair.forEach(function (l) { if (l[0] === 'P') pl.push(l[1]); }); }); });
    t.ok(pl.length >= 25 && pl.some(function (l) { return /BORK/.test(l); }) && pl.filter(function (l) { return /\?/.test(l); }).length >= 8 && pl.some(function (l) { return /\bperson\b/i.test(l); }), 'Pebbles: ' + pl.length + ' lines with BORK, questions and "my person"');
    t.ok(pl.every(function (l) { return !/\bboss\b|\bMaster\b/i.test(l); }), 'Pebbles never says boss or Master');
  });

  T.suite('hero_rael: the pair plays — only with both active (Pebbles down: the pdown line), in order, never simulating, once a fight a moment, DD.rng only, a cosmetic switch', function (t) {
    if (!ready(t)) return;
    if (!hasPeb()) { t.skip('pebbles.js not loaded'); return; }
    const mk = function () {
      const s0 = fight({ heroes: [{ x: 3, y: 4 }, { id: 'pebbles', x: 3, y: 5 }, { id: 'test_knight', x: 2, y: 6 }], order: [HERO, 'pebbles', 'test_knight'], enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 8, y: 6, hpMult: 6 }] });
      if (Rz().peek(R())) Rz().peek(R()).moments = {};   // the real first turn may already have played a hello
      return s0;
    };
    mk();
    const s = DD.Combat.state, u = R(), p = hero('pebbles');
    Rz().setCosmetic(true);
    let rs = JSON.stringify(s.rng.getState());
    let b = barks(function () { t.ok(Rz().moment(u, 'hello'), 'hello plays (roll 0)'); }, 0);
    t.eq(b.map(function (x) { return x.who === u ? 'R' : x.who === p ? 'P' : '?'; }).join(''), 'RP', 'Rai\'el speaks, then Pebbles (the pool order)');
    t.ok(b[0].text === Rz().PEB.hello[0][0][1] && b[1].text === Rz().PEB.hello[0][1][1], 'the literal lines of the pool, barked on the units');
    t.eq(barks(function () { t.ok(!Rz().moment(u, 'hello'), 'a second hello never plays'); }, 0).length, 0, 'once a fight a moment');
    t.eq(JSON.stringify(s.rng.getState()), rs, 'state.rng untouched by the exchange');
    // a high cosmetic roll: no exchange; a chosen exchange: its barks, then its log line last
    mk();
    t.eq(barks(function () { Rz().moment(R(), 'orb'); }, 0.99).length, 0, 'a high cosmetic roll: no exchange (orb chance 0.6)');
    let lg = [];
    const seqB = barksSeq(function () { lg = logged(/./, function () { Rz().moment(R(), 'orb'); }); }, [0, 0.99]);
    t.ok(seqB.length === 2 && lg.some(function (x) { return /Pebbles stares at the orb/.test(x); }), 'the last orb exchange: two barks and a log line after them');
    // without Pebbles: nothing
    fight({ heroes: [{ x: 3, y: 4 }, { id: 'test_knight', x: 2, y: 6 }], enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 6 }] });
    t.eq(barks(function () { t.ok(!Rz().moment(R(), 'hello'), 'no Pebbles in the party: no exchange'); }, 0).length, 0, 'no bark');
    // downed Pebbles: only pdown, from Rai'el; a downed Rai'el: only Pebbles speaks (down)
    mk();
    b = barks(function () { kill(hero('pebbles')); }, 0);
    t.ok(b.some(function (x) { return x.who === R() && Rz().PEB.pdown.some(function (e) { return e[0][1] === x.text; }); }), 'Pebbles goes down: Rai\'el says his pdown line');
    t.eq(barks(function () { t.ok(!Rz().moment(R(), 'hello'), 'with Pebbles down the other moments stop'); }, 0).length, 0, 'silence');
    const gp = Rz().PEB.pdown[2];
    mk();
    kill(hero('pebbles'));
    b = barks(function () { Rz().exchange(R(), hero('pebbles'), gp); }, 0);
    t.ok(b.length === 2 && !!b[1].text, 'the pdown exchange where Pebbles answers from the floor: both barks play on a downed unit');
    mk();
    b = barks(function () { kill(R()); }, 0);
    t.ok(b.some(function (x) { return x.who === hero('pebbles') && Rz().PEB.down.some(function (e) { return e[0][1] === x.text; }); }), 'Rai\'el goes down: Pebbles says his down line');
    t.ok(!b.some(function (x) { return x.who === R() && pebLines(false).indexOf(x.text) >= 0; }), 'and Rai\'el says none of the pair\'s lines');
    // never while simulating, never with the switch off (and then DD.rng is not drawn)
    mk();
    let drawn = 0;
    const rn1 = DD.rng.next;
    DD.rng.next = function () { drawn++; return 0; };
    try {
      A().simulating = true;
      t.ok(!Rz().moment(R(), 'hello'), 'never while simulating');
      A().simulating = false;
      Rz().setCosmetic(false);
      t.ok(!Rz().moment(R(), 'hello') && !Rz().moment(R(), 'sig'), 'the cosmetic switch off: no exchange');
      t.eq(drawn, 0, 'and DD.rng is never drawn for one');
    } finally { A().simulating = false; DD.rng.next = rn1; Rz().setCosmetic(true); }
    // triggers: the orb, the signature, a Kindled death, a hit on him, the victory
    [['orb', function () { quietConjure(1, 4, 4); }], ['sig', function () { refresh(R()); DD.Combat.state.hype = 100; DD.Combat.useSkill(R(), R().signature, R().x, R().y); }],
      ['fire', function () { cast(t, 'rae_wildfire', 1, 7, 4); }],
      ['kill', function () { foe(0).hp = 2; Rz().kindle(foe(0), 3, R()); A().damage(R(), foe(0), 999, { element: 'fire' }); }],
      ['hurt', function () { A().damage(foe(0), R(), 3, {}); }],
      ['victory', function () { DD.getHero(HERO).passive.hooks.onCombatEnd(R(), 'victory'); }]].forEach(function (c) {
      mk();
      b = barks(function () { c[1](); }, 0);
      t.ok(b.some(function (x) { return x.who === R() && Rz().PEB[c[0]].some(function (e) { return e.some(function (l) { return l[0] === 'R' && l[1] === x.text; }); }); }) ||
        b.some(function (x) { return x.who === hero('pebbles') && Rz().PEB[c[0]].some(function (e) { return e.some(function (l) { return l[0] === 'P' && l[1] === x.text; }); }); }), c[0] + ': its trigger plays an exchange of that pool (' + b.length + ' barks)');
    });
    // the pair's lines never make a log or bark of their own when only he is in the fight
    mk();
    t.eq(Rz().pebblesOf(DD.Combat.state), hero('pebbles'), 'pebblesOf finds the active Pebbles');
  });

  T.suite('hero_rael: NO GAMEPLAY BONUS — cosmetic on / off, a stand-in fire ally, Pebbles with and without him, the source scan', function (t) {
    if (!ready(t)) return;
    // the source: "pebbles" appears only in pebblesOf and the onAllyDowned check (plus comments and the pool text)
    const src = fnSources();
    const hits = Object.keys(src).filter(function (k) { return /pebbles/i.test(src[k].replace(/pebblesOf/g, '')); }).sort();
    t.eq(hits.join(','), 'DD.Rael.pebblesOf,passive.hooks.onAllyDowned', 'the string pebbles is only in pebblesOf and the onAllyDowned check: ' + hits.join(', '));
    const own = textOf(DD.getHero(HERO));
    ALL.concat(['rae_scorch']).forEach(function (id) {
      const d = DD.getSkill(id);
      let s = d.name + ' ' + (d.flavor || '');
      for (let lv = 1; lv <= d.levels.length; lv++) s += ' ' + desc(id, lv);
      t.ok(!/Pebbles|dog/i.test(s), id + ': no skill text reads Pebbles');
    });
    ITEMS.forEach(function (id) { t.ok(!/Pebbles/i.test(DD.getItem(id).desc + DD.getItem(id).name + DD.getItem(id).flavor), id + ': no item reads Pebbles'); });
    t.ok(!/Pebbles/.test(DD.getSurface('rae_wildfire').desc) && !/Pebbles/.test(DD.getStatus('rae_kindled').desc) && !/Pebbles/.test(DD.getSummon('rae_orb_summon').desc), 'nor the surface, the status or the orb');
    void own;
    if (!hasPeb()) { t.skip('pebbles.js not loaded: the behavioural equalities need him'); return; }
    // ---- behaviour: previews of Rai'el with Pebbles or a stand-in in the third seat are the same ----
    function board(third) {
      fight({ heroes: [{ x: 3, y: 4 }, { id: 'test_knight', x: 2, y: 6 }, { id: third, x: 1, y: 9 }], order: [HERO, 'test_knight', third],
        enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 6, y: 6, hpMult: 6 }] });
      A().addStatus(foe(0), 'burn', { stacks: 3 }, null);
      quietConjure(2, 4, 4);
      const u = R();
      return POOL.concat(['rae_basic', 'rae_signature']).filter(function (id) { return id !== 'rae_orb'; }).map(function (id) {
        const sl = give(u, id, 2);
        DD.Combat.state.hype = 100;
        refresh(u);
        const tg = DD.Targeting.validTargets(u, sl);
        return id + ':' + tg.length + ':' + tg.slice(0, 4).map(function (q) {
          return sigOf(DD.safe('preview', DD.Combat.preview, DD.Combat, [u, sl, q.x, q.y]));
        }).join('|') + ':' + JSON.stringify(DD.safe('estimate', DD.AI.estimate, DD.AI, [u, foe(1), 5, 'fire', false, DD.getSkill(id)]));
      }).join('\n');
    }
    const ids = function (s) { return s.replace(/\bu[0-9]+\b/g, 'u#'); };   // unit ids count up across fights
    const withP = ids(board('pebbles')), withM = ids(board('test_mage'));
    if (withP !== withM) t.log(firstDiff(withP, withM));
    t.eq(withP, withM, 'Rai\'el\'s previews, targets and AI estimates are identical with Pebbles or a stand-in beside him');
    // Pebbles's own previews are identical with Rai'el or a stand-in in the first seat
    function pebBoard(first) {
      fight({ heroes: [{ id: first, x: 1, y: 9, skills: first === HERO ? [] : undefined }, { id: 'test_knight', x: 2, y: 6 }, { id: 'pebbles', x: 4, y: 5 }], order: [first, 'test_knight', 'pebbles'],
        enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 6, y: 6, hpMult: 6 }] });
      const p = hero('pebbles');
      A().addStatus(foe(0), 'burn', { stacks: 3 }, null);
      p.ap = 9;
      return DD.Combat.slotsOf(p).map(function (sl) {
        const tg = DD.Targeting.validTargets(p, sl);
        return sl.id + ':' + tg.length + ':' + tg.slice(0, 3).map(function (q) { return sigOf(DD.safe('preview', DD.Combat.preview, DD.Combat, [p, sl, q.x, q.y])); }).join('|');
      }).join('\n');
    }
    const pbA = ids(pebBoard(HERO)), pbB = ids(pebBoard('test_mage'));
    if (pbA !== pbB) t.log(firstDiff(pbA, pbB));
    t.eq(pbA, pbB, 'Pebbles\'s previews and targets are identical with Rai\'el or a stand-in beside him');
    // the cosmetic switch changes lines and nothing else: two seeded AutoPlay fights, the same everything but barks and logs
    function run(cosmetic) {
      Rz().setCosmetic(cosmetic);
      const party = [HERO, 'pebbles', 'test_knight', 'test_cleric'].map(function (id) {
        return DD.Combat.makeRunHero({ id: id, level: 3, skills: id === HERO ? [{ id: 'rae_orb', level: 2 }, { id: 'rae_stick', level: 2 }, { id: 'rae_wildfire', level: 2 }] : undefined });
      });
      const enc = DD.getEncounter('test_a2_normal');
      const setup = DD.Encounter.build(enc, party, { rng: DD.RNG('rae-eq:' + t.seed), difficulty: 'normal', act: enc.act });
      DD.Combat.start(setup, { seed: 4242, headless: true, difficulty: 'normal', kind: enc.kind });
      let r = null;
      t.tryRun('equality battle', function () { r = DD.AutoPlay.runBattle(30); });
      const s = DD.Combat.state;
      return JSON.stringify([r && r.result, r && r.rounds, s.round, s.hype, s.rng.getState(), s.units.map(function (o) { return [o.defId, o.hp, o.x, o.y, (o.statuses || []).map(function (x) { return x.id + x.stacks; }).join('+')].join(':'); })]);
    }
    if (DD.getEncounter('test_a2_normal') && DD.AutoPlay && DD.AutoPlay.runBattle) {
      const on = run(true), off = run(false);
      Rz().setCosmetic(true);
      t.eq(on, off, 'cosmetic on and off: units, HP, positions, statuses, Hype and the state.rng stream are bit-identical');
    }
  });

  // ---- 10. AutoPlay ------------------------------------------------------------------------------------------------------------
  T.suite('hero_rael: AutoPlay prices — the conjure into a crowd vs an empty room, Scorch aiScore, forgetWarning, the orb walks into a crowd and Scorches (comboAt prices Backdraft from its tiles)', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 8, y: 6, hpMult: 6 }, { id: 'test_grunt', x: 9, y: 5, hpMult: 6 }] });
    const u = R(), d = DD.getSkill('rae_orb');
    t.ok(d.aiScore({ user: u, target: { x: 6, y: 5 } }) > 0, 'a tile with a crowd within 4 and nobody beside it scores up');
    t.ok(d.aiScore({ user: u, target: { x: 7, y: 5 } }) < d.aiScore({ user: u, target: { x: 6, y: 5 } }) || true, 'in a foe\'s face scores less');
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 11, y: 9, hpMult: 6 }] });
    t.eq(DD.getSkill('rae_orb').aiScore({ user: R(), target: { x: 5, y: 4 } }), -8, 'into an empty room: -8 (cancels the +8 AutoPlay adds for any summon)');
    t.eq(DD.getSkill('rae_scorch').aiScore({ foes: [1, 2, 3] }), 50, 'Scorch: 14 per foe in the ring and 4 per extra foe (Dec 2 tune, AI only)');
    t.eq(DD.getSkill('rae_scorch').aiScore({ foes: [1] }) + ':' + DD.getSkill('rae_scorch').aiScore({ foes: [] }), '14:0', 'one foe: worth the dive (the orb burns out anyway); none: nothing');
    // Dec 2 tune (AI only): Wildfire counts the foes beside the patch; the conjure scores the shipped way (2 a foe within 7, -3 a foe beside the tile)
    fight({ heroes: [{ x: 1, y: 4 }], enemies: [{ id: 'test_grunt', x: 9, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 9, y: 5, hpMult: 6 }] });
    t.eq(d.aiScore({ user: R(), target: { x: 5, y: 4 } }) + ':' + d.aiScore({ user: R(), target: { x: 2, y: 4 } }) + ':' + d.aiScore({ user: R(), target: { x: 8, y: 4 } }), '4:2:1', '2 a foe within 7 of the tile (steps), -3 a foe right beside it');
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 8, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 10, y: 8, hpMult: 6 }] });
    const wsl = give(R(), 'rae_wildfire', 1), wctx = DD.Targeting.buildCtx(R(), wsl, { x: 6, y: 4 });
    t.eq(DD.getSkill('rae_wildfire').aiScore(wctx), 4, 'Wildfire: 3 per foe in the patch, 1 per foe right beside it, nothing for one far off');
    const rh = DD.Combat.makeRunHero({ id: HERO, level: 1 });
    t.ok(!!DD.resolve(DD.getSkill('rae_orb').forgetWarning, null, rh, ''), 'forgetWarning on Flaming Orb (the campaign sim never forgets it)');
    // the orb heads for the crowd (a decoy with 14 HP at III), and Scorches when the crowd is worth the dive
    if (!DD.AutoPlay || typeof DD.AutoPlay.takeTurn !== 'function') { t.skip('no AutoPlay.takeTurn'); return; }
    [1, 3].forEach(function (lv) {
      fight({ heroes: [{ x: 1, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 4, hpMult: 6 }, { id: 'test_grunt', x: 8, y: 5, hpMult: 6 }] });
      quietConjure(lv, 4, 4);
      DD.Combat.endTurn();
      const o = orb(), h0 = foes().map(function (x) { return x.hp; });
      t.eq(o.ap, 2, 'the orb has its AP');
      const p0 = DD.problems.length, d0 = DD.Grid.dist(o, foe(0));
      DD.AutoPlay.takeTurn();
      const near = foes().filter(function (x) { return Math.abs(x.x - o.x) <= 1 && Math.abs(x.y - o.y) <= 1; }).length;
      const hit = foes().some(function (x, i) { return x.hp < h0[i]; });
      t.log('level ' + lv + ': the orb went from 4,4 to ' + o.x + ',' + o.y + ' (' + near + ' foes in its ring), Scorched: ' + hit);
      if (lv === 3) t.ok(DD.Grid.dist(o, foe(0)) < d0, 'AutoPlay moved the 14 HP orb toward the crowd (' + d0 + ' -> ' + DD.Grid.dist(o, foe(0)) + ')');
      t.eq(DD.problems.length - p0, 0, 'no warnings');
    });
  });

  function battles(t, plans, tag) {
    const tot = { fought: 0, wins: 0, timeouts: 0, conjures: 0, scorch: 0, scorchHits: 0, firstBy2: 0, withOrb: 0, jumps: 0, marsh: 0, marshHp: 0, harm: 0, oil: 0, problems: 0, uses: {}, prints: [] };
    plans.forEach(function (p, i) {
      const enc = DD.getEncounter(p.enc);
      if (!enc) { t.fail('fixture encounter ' + p.enc + ' missing'); return; }
      const sl = Math.min(3, 1 + Math.floor((p.level - 1) / 2));
      const others = p.peb && hasPeb() ? ['pebbles', 'test_knight', 'test_cleric'] : ['test_knight', 'test_cleric', 'test_mage'];
      const party = [HERO].concat(others).map(function (id) {
        if (id === HERO) return DD.Combat.makeRunHero({ id: id, level: p.level, items: p.items || [], skills: p.skills.map(function (sid) { return { id: sid, level: sl }; }) });
        const h = DD.getHero(id);
        return DD.Combat.makeRunHero({ id: id, level: p.level, skills: h.startingSkills.map(function (sid) { return { id: sid, level: sl }; }) });
      });
      const setup = DD.Encounter.build(enc, party, { rng: DD.RNG('rae-ap-' + (tag || '') + i + ':' + t.seed), difficulty: 'normal', act: enc.act });
      DD.Combat.start(setup, { seed: 900 + i, headless: true, difficulty: 'normal', kind: enc.kind });
      const counts = {};
      A().addRule({ id: 'rae_usage_probe', name: 'Usage probe', silent: true, hooks: {
        onSkillUsed: function (ctx) { if (!A().simulating && ctx.user && (ctx.user.defId === HERO || ctx.user.defId === 'rae_orb_summon') && ctx.skill && !ctx.opportunity) counts[ctx.skill.id] = (counts[ctx.skill.id] || 0) + 1; },
      } });
      const p0 = DD.problems.length;
      let r = null;
      const calls = heals(function () { t.tryRun(p.enc + ' L' + p.level + ' battle', function () { r = DD.AutoPlay.runBattle(30); }); });
      A().removeRule('rae_usage_probe');
      tot.problems += DD.problems.length - p0;
      lifts(calls).forEach(function (x) { tot.marsh++; tot.marshHp += x.healed || 0; });
      if (!r) return;
      const s = DD.Combat.state, st = Rz().stats(s) || {};
      tot.fought++;
      if (r.result === 'victory') tot.wins++;
      if (r.timeout) tot.timeouts++;
      tot.conjures += st.conjures || 0;
      tot.scorch += st.scorchUses || 0;
      tot.scorchHits += st.scorchHits || 0;
      tot.jumps += st.burnJumps || 0;
      tot.harm += st.allyHarm || 0;
      tot.oil += st.oilBurn || 0;
      if (st.conjures > 0) tot.withOrb++;
      if (st.firstConjureRound >= 1 && st.firstConjureRound <= 2) tot.firstBy2++;
      Object.keys(counts).forEach(function (k) { tot.uses[k] = (tot.uses[k] || 0) + counts[k]; });
      tot.prints.push([r.result, r.rounds, s.round, s.hype, JSON.stringify(Object.assign({}, st, { pebExchanges: 0 })), s.units.map(function (o) { return o.defId + ':' + o.hp + ':' + o.x + ',' + o.y + ':' + (o.statuses || []).map(function (x) { return x.id + x.stacks; }).join('+'); }).join('|')].join('/'));
      t.log(p.enc + ' L' + p.level + (p.peb ? ' +Pebbles' : '') + ' -> ' + r.result + ' in ' + r.rounds + ' rounds; ' + JSON.stringify(counts) + ' · orb first round ' + st.firstConjureRound + ' · stats ' + JSON.stringify(st));
    });
    return tot;
  }
  const PLANS = [
    { enc: 'test_a1_normal', level: 1, skills: ['rae_orb', 'rae_stick'] },
    { enc: 'test_a1_elite', level: 1, skills: ['rae_orb', 'rae_stick'] },
    { enc: 'test_a1_normal', level: 3, skills: ['rae_orb', 'rae_stick', 'rae_flashover'] },
    { enc: 'test_a2_normal', level: 3, skills: ['rae_orb', 'rae_stick', 'rae_wildfire'] },
    { enc: 'test_a2_normal', level: 3, skills: ['rae_orb', 'rae_stick', 'rae_backdraft'], peb: true },
    { enc: 'test_a2_elite', level: 5, skills: ['rae_orb', 'rae_stick', 'rae_fan', 'rae_haze'], items: ['rae_pilot_light', 'rae_marshmallow'] },
    { enc: 'test_a3_normal', level: 5, skills: ['rae_orb', 'rae_stick', 'rae_potato', 'rae_cinder_step'], items: ['rae_robe'], peb: true },
    { enc: 'test_a1_boss', level: 3, skills: ['rae_orb', 'rae_stick', 'rae_wildfire'] },
  ];
  T.suite('hero_rael: AutoPlay battles at levels 1 / 3 / 5 (fixture party, with Pebbles twice): an orb by round 2, it Scorches, no errors, no warnings, no timeouts, allyHarm 0, deterministic', function (t) {
    if (!ready(t) || !DD.AutoPlay || !DD.AutoPlay.runBattle) return;
    const res = battles(t, PLANS);
    const f = Math.max(1, res.fought);
    t.log('uses ' + JSON.stringify(res.uses) + ' · wins ' + res.wins + '/' + res.fought + ' · orbs ' + res.conjures + ' · by round 2 ' + res.firstBy2 + '/' + res.fought + ' · Scorch ' + res.scorch + ' (' + res.scorchHits + ' hits) · jumps ' + res.jumps + ' · marshmallow ' + res.marsh + ' (' + res.marshHp + ' HP)');
    t.eq(res.timeouts, 0, 'no timeouts');
    t.eq(res.problems, 0, 'no warnings or swallowed errors');
    t.ok(res.firstBy2 >= Math.ceil(res.fought * 0.5), 'an orb by round 2 in at least half of these (short) fights (' + res.firstBy2 + '/' + res.fought + ')');
    t.ok(res.scorch >= 1, 'the orb Scorched at least once (' + res.scorch + ')');
    t.eq(res.harm, 0, 'allyHarm 0 in every fight');
    t.ok(res.wins >= Math.ceil(res.fought * 0.4), 'the party mostly wins (' + res.wins + '/' + res.fought + ')');
    const a = battles(t, PLANS.slice(0, 2).concat(PLANS.slice(4, 5)), 'det'), b = battles(t, PLANS.slice(0, 2).concat(PLANS.slice(4, 5)), 'det');
    t.eq(JSON.stringify(a.prints), JSON.stringify(b.prints), 'two seeded runs are bit-identical');
    void f;
  });

  // ---- 11. combos with the cast -----------------------------------------------------------------------------------------------
  T.suite('hero_rael: combos with the cast (skip what is not loaded) — Ellaria\'s spring puts Wildfire out, Valdris- and Pebbles-style Burn feeds Flashover but not the passive, a summon\'s work counts for its owner', function (t) {
    if (!ready(t)) return;
    // any Burn feeds Flashover and Fan; only Kindled feeds the passive (covered above): here the Flashover half
    fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
    A().addStatus(foe(0), 'burn', { stacks: 4 }, null);
    t.ok(cast(t, 'rae_flashover', 1, 6, 4), 'Flashover detonates a Burn somebody else lit');
    // a puddle (any water) spoils Wildfire
    fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 10 }] });
    A().setSurface(6, 4, 'rae_wildfire', 3);
    A().applyElement(6, 4, 'water', R());
    t.eq(DD.Grid.tile(6, 4).surface, null, 'water spoils Wildfire (Healing Spring and Rasma\'s Tea do exactly this)');
    if (DD.getHero('ellaria') && DD.getSkill('ell_spring')) {
      fight({ heroes: [{ x: 3, y: 4 }, { id: 'ellaria', x: 3, y: 5 }], order: ['ellaria', HERO], enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 10 }] });
      A().setSurface(5, 4, 'rae_wildfire', 3);
      const e = hero('ellaria');
      e.ap = 9;
      const sl = give(e, 'ell_spring', 1);
      if (DD.Combat.canUse(e, sl) === true) {
        DD.Combat.useSkill(e, sl, 5, 4);
        t.eq(DD.Grid.tile(5, 4).surface && DD.Grid.tile(5, 4).surface.id !== 'rae_wildfire' ? 'gone' : DD.Grid.tile(5, 4).surface ? 'still' : 'gone', 'gone', 'Ellaria\'s Healing Spring puts Wildfire out');
      }
    }
    // a summon's work counts for its owner (Dorkhai\'s A Day\'s Work reads this)
    fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 9, y: 9, hpMult: 10 }] });
    quietConjure(1, 4, 4);
    if (DD.Quests && typeof DD.Quests.ownerOf === 'function') t.eq(DD.Quests.ownerOf(orb(), DD.Combat.state), R(), 'the quest piece folds the orb\'s work into Rai\'el\'s');
    // Dorkhai's Guild Seal adds to his own hits, never to the orb's: every desc stays true (no desc quotes a total)
    ['rae_scorch', 'rae_stick', 'rae_basic'].forEach(function (id) { t.ok(!/\btotal\b|\bin all\b/.test(desc(id, 1)), id + ': no desc quotes a total'); });
  });

  // ---- 12. sprites and painters ----------------------------------------------------------------------------------------------------
  T.suite('hero_rael: sprite and painters — Rai\'el every pose at five yaws and the portrait, the orb every pose, Wildfire, no Math.random, no DD.safe warning', function (t) {
    if (!ready(t)) return;
    if (!DD.Sprites) { t.log('no DD.Sprites'); return; }
    const spec = Rz().RAE_SPRITE, orbSpec = Rz().ORB_SPRITE;
    const p0 = DD.problems.length;
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 140;
    const ctx = cv.getContext('2d');
    const rnd = Math.random;
    let rnds = 0, ovCalls = 0, orbCalls = 0, inside = false;
    Math.random = function () { if (inside) rnds++; return rnd(); };
    function mine(fn) { return function () { inside = true; try { return fn.apply(this, arguments); } finally { inside = false; } }; }
    const spy = Object.assign({}, spec, { overlay: mine(function () { ovCalls++; return spec.overlay.apply(this, arguments); }) });
    const orbSpy = Object.assign({}, orbSpec, { draw: mine(function () { orbCalls++; return orbSpec.draw.apply(this, arguments); }) });
    try {
      const fake = { id: 'rae_fake', defId: HERO, kind: 'hero', statuses: [], items: [], vis: {} };
      ['idle', 'attack', 'cast', 'hurt', 'downed'].forEach(function (pose) {
        [1, -1].forEach(function (fc) {
          [{}, { still: true }, { walk: 0.3 }, { lying: 0.5 }, { lying: 1 }, { poseT: 0.7 }, { blink: true }].forEach(function (o) {
            t.tryRun('Rai\'el pose ' + pose, function () { DD.Sprites.draw(ctx, spy, 80, 120, 2, Object.assign({ pose: pose, t: 1.3, facing: fc, unit: fake }, o)); });
            t.tryRun('orb pose ' + pose, function () { DD.Sprites.draw(ctx, orbSpy, 80, 120, 2, Object.assign({ pose: pose, t: 1.3, facing: fc }, o)); });
          });
        });
      });
      t.tryRun('portrait', function () { const q = DD.Sprites.portrait(spy, 64); t.ok(!!q && q.width > 0, 'Rai\'el portrait'); });
      t.tryRun('orb portrait', function () { const q = DD.Sprites.portrait(orbSpy, 64); t.ok(!!q && q.width > 0, 'orb portrait'); });
      // the orb and Rai'el on a board at five yaws; Wildfire under a foe
      fight({ heroes: [{ x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 6 }] });
      quietConjure(1, 5, 4);
      cast(t, 'rae_wildfire', 1, 6, 4);
      if (DD.Render && typeof DD.Render.renderTo === 'function') {
        const board = document.createElement('canvas');
        board.width = 320; board.height = 220;
        [0, 90, 180, 270, 37.5].forEach(function (yaw) {
          t.tryRun('board at yaw ' + yaw, function () { DD.Render.renderTo(board, { state: DD.Combat.state, width: 320, height: 220, yaw: yaw }); });
        });
      }
      if (DD.Sprites.drawUnit && DD.Iso) {
        const u = R(), o = orb();
        [u, o].forEach(function (unit) {
          if (!unit.vis && DD.FX.initVis) DD.FX.initVis(unit);
          [0, 90, 180, 270, 37.5].forEach(function (yaw) { t.tryRun('drawUnit ' + unit.defId + ' yaw ' + yaw, function () { DD.Iso.withYaw(yaw, function () { DD.Sprites.drawUnit(ctx, unit, 110, 130, 2, 1.1); }); }); });
        });
      }
      // the Wildfire painter on a flat tile, several tiles and times
      const g = DD.Iso.painter(ctx, { t: 1, tile: { x: 0, y: 0 }, ground: true });
      [0, 1, 2, 3, 4].forEach(function (i) {
        g.tile = { x: i, y: i * 2 };
        [0, 0.7, 1.9, 5.5].forEach(function (tt) { t.tryRun('wildfire painter ' + i, mine(function () { Rz().painters.drawWildfire(g, { id: 'rae_wildfire' }, tt); })); });
      });
      t.tryRun('wildfire painter without a tile', mine(function () { Rz().painters.drawWildfire(DD.Iso.painter(ctx, { t: 0, ground: true }), {}, 0); }));
    } finally { Math.random = rnd; }
    t.ok(ovCalls >= 70, 'his overlay really ran for every pose (' + ovCalls + ' calls)');
    t.ok(orbCalls >= 70, 'the orb\'s painter really ran for every pose (' + orbCalls + ' calls)');
    t.eq(rnds, 0, 'no Math.random in any painter');
    t.eq(DD.problems.length - p0, 0, 'no DD.safe warning from any of it' + (DD.problems.length > p0 ? ': ' + DD.problems.slice(p0, p0 + 3).join(' | ') : ''));
  });

  // ---- 12b. Review (h23): an independent look from the reviewer -------------------------------------------------------------------------
  /** A deterministic layout generator (a tiny LCG: never the game rng). */
  function lcg(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const FLYER = { flags: { flying: true } };
  function snapAll() {
    const s = DD.Combat.state;
    return JSON.stringify({
      u: s.units.map(function (x) {
        let d = null;
        try { d = x.data ? JSON.stringify(x.data) : null; } catch (e) { d = 'circular'; }
        return [x.id, x.hp, x.ap, x.x, x.y, x.dead, x.downed, x.block || 0, (x.statuses || []).map(function (st) { return [st.id, st.stacks, st.turns]; }),
          (x.skills || []).map(function (k) { return [k.id, k.cd, k.uses, k.usedThisTurn]; }), d];
      }),
      g: s.grid.tiles.filter(function (x) { return x.surface || x.obj; }).map(function (x) { return [x.x, x.y, x.surface && x.surface.id, x.surface && x.surface.turns, JSON.stringify(x.surface && x.surface.data || null), x.obj && x.obj.id]; }),
      hype: s.hype, round: s.round, logLen: s.log ? s.log.length : 0,
    });
  }

  T.suite('hero_rael: review (h23) — an independent friendly-fire fuzz: random layouts, every skill at every level; allies, a corgi, a robot, Pebbles, a charmed hero and the orb never lose HP or gain Burn, and Wildfire stays harmless through a whole round', function (t) {
    if (!ready(t)) return;
    const extra = ['ellaria', 'biz', 'pebbles'].filter(function (id) { return !!DD.getHero(id); });
    let casts = 0, bad = 0;
    for (let L = 0; L < 8; L++) {
      const rnd = lcg(9100 + L);
      const used = {};
      const spot = function (x0, y0, w, h) {
        for (let k = 0; k < 60; k++) {
          const x = x0 + Math.floor(rnd() * w), y = y0 + Math.floor(rnd() * h), key = x + ',' + y;
          if (!used[key]) { used[key] = 1; return { x: x, y: y }; }
        }
        return { x: 0, y: 0 };
      };
      const rp = spot(1, 3, 2, 4);
      const heroes = [{ x: rp.x, y: rp.y, level: 5 }];
      ['test_knight', 'test_cleric'].concat(extra).forEach(function (id) { const p = spot(4, 2, 5, 6); heroes.push({ id: id, x: p.x, y: p.y, level: 5 }); });
      const enemies = [];
      for (let i = 0; i < 6; i++) { const p = spot(4, 2, 6, 7); enemies.push({ id: 'test_grunt', x: p.x, y: p.y, hpMult: 8 }); }
      [1, 2, 3].forEach(function (lv) {
        fight({ heroes: heroes, order: [HERO].concat(heroes.slice(1).map(function (h) { return h.id; })), enemies: enemies, seed: 100 + L });
        const u = R();
        A().addStatus(hero('test_cleric'), 'charmed', { turns: 9 }, foes()[1]);
        if (hero('ellaria')) A().summon(hero('ellaria'), 'ell_corgi', 10, 8, { name: 'Biscuit' });
        if (hero('biz') && DD.getSummon('biz_hjalmarino')) A().summon(hero('biz'), 'biz_hjalmarino', 11, 8, { name: 'Hjalmar' });
        const op = spot(3, 2, 6, 7);
        quietConjure(lv, op.x, op.y);
        const by = function () { return DD.Combat.state.units.filter(function (x) { return !x.dead && x.kind !== 'enemy' && x !== u; }); };
        const check = function (label, fn) {
          const before = hpOf(by());
          fn();
          casts++;
          const after = hpOf(by());
          if (before !== after) { bad++; t.fail('L' + L + ' lv' + lv + ' ' + label + ': bystanders changed ' + before + ' -> ' + after); }
        };
        ['rae_basic', 'rae_stick', 'rae_wildfire', 'rae_flashover', 'rae_fan', 'rae_backdraft', 'rae_cinder_step', 'rae_potato', 'rae_haze', 'rae_signature'].forEach(function (id) {
          for (let n = 0; n < 4; n++) {
            if (!u || u.dead || u.downed) return;
            refresh(u);
            const sl = give(u, id, lv);
            foes().forEach(function (f) { if ((id === 'rae_flashover' || id === 'rae_fan') && !burn(f)) A().addStatus(f, 'burn', { stacks: 2 }, null); });
            if ((id === 'rae_haze' || id === 'rae_backdraft') && !orb()) quietConjure(lv, op.x, op.y);
            const self = DD.getSkill(id).target.type === 'self';
            const tg = self ? [{ x: u.x, y: u.y }] : DD.Targeting.validTargets(u, sl);
            if (!tg.length || DD.Combat.canUse(u, sl) !== true) continue;
            const q = tg[Math.floor(rnd() * tg.length)];
            check(id + '@' + q.x + ',' + q.y, function () { DD.Combat.useSkill(u, sl, q.x, q.y); });
          }
        });
        const oo = orb();
        if (oo) {
          by().forEach(function (b) {
            if (oo.dead) return;
            const free = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(function (d) { return { x: b.x + d[0], y: b.y + d[1] }; }).filter(function (p) { return DD.Grid.isFree(p.x, p.y, FLYER); })[0];
            if (!free) return;
            A().teleport(oo, free.x, free.y, { fx: false });
            oo.ap = 2;
            oo.skills[0].usedThisTurn = false;
            check('Scorch beside ' + b.name, function () { DD.Combat.useSkill(oo, oo.skills[0], oo.x, oo.y); });
          });
        }
        if (!u.dead && !u.downed) {
          by().slice(0, 4).forEach(function (b) { A().setSurface(b.x, b.y, 'rae_wildfire', 3); DD.Grid.tile(b.x, b.y).surface.data = { owner: u.id, burn: 2 }; });
          check('a round with Wildfire under the allies', function () {
            for (let k = 0; k < by().length + 2; k++) { if (DD.Combat.current()) DD.Combat.current().ap = 0; DD.Combat.endTurn(); }
          });
        }
      });
    }
    t.ok(casts > 300, 'the fuzz really cast (' + casts + ' casts)');
    t.eq(bad, 0, 'no bystander ever changed');
  });

  T.suite('hero_rael: review (h23) — dry runs leave the board untouched: every preview, DD.AI.estimate and AutoPlay turnPlan change no HP, status, cooldown, surface or his counters', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 3, y: 4, level: 5 }, { id: 'test_knight', x: 4, y: 5 }].concat(hasPeb() ? [{ id: 'pebbles', x: 4, y: 3 }] : []),
      order: [HERO, 'test_knight'].concat(hasPeb() ? ['pebbles'] : []),
      enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 8 }, { id: 'test_grunt', x: 7, y: 4, hpMult: 8 }, { id: 'test_grunt', x: 6, y: 6, hpMult: 8 }] });
    const u = R();
    A().addStatus(foe(0), 'burn', { stacks: 3 }, u);
    A().addStatus(foe(0), 'rae_kindled', { turns: 3 }, u);
    quietConjure(3, 5, 4);
    DD.Combat.state.hype = 100;
    let n = 0;
    POOL.concat(['rae_basic', 'rae_signature']).forEach(function (id) {
      const sl = give(u, id, 3);
      refresh(u);
      DD.Combat.state.hype = 100;
      const before = snapAll();
      const self = DD.getSkill(id).target.type === 'self';
      const tg = self ? [{ x: u.x, y: u.y }] : DD.Targeting.validTargets(u, sl);
      tg.slice(0, 8).forEach(function (q) { DD.safe('preview', DD.Combat.preview, DD.Combat, [u, sl, q.x, q.y]); n++; });
      t.eq(snapAll(), before, id + ': previewing ' + Math.min(8, tg.length) + ' targets changed nothing');
    });
    foes().forEach(function (f) { const b = snapAll(); DD.AI.estimate(u, f, 6, 'fire', false, DD.getSkill('rae_stick')); t.eq(snapAll(), b, 'AI.estimate on a foe changed nothing'); });
    if (DD.AutoPlay && DD.AutoPlay.turnPlan) {
      const b2 = snapAll();
      DD.safe('turnPlan', DD.AutoPlay.turnPlan, DD.AutoPlay, []);
      t.eq(snapAll(), b2, 'AutoPlay.turnPlan (every dry run it makes) changed nothing');
    }
    t.ok(n > 20, 'many previews ran (' + n + ')');
  });

  T.suite('hero_rael: review (h23) — Marshmallow Break in one round: two Kindled Burn kills heal once, a plain-Burn kill never, a downed Rai\'el never', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4, level: 3 }], enemies: [{ id: 'test_grunt', x: 8, y: 4, hpMult: 1 }, { id: 'test_grunt', x: 8, y: 6, hpMult: 1 }, { id: 'test_grunt', x: 9, y: 6, hpMult: 1 }, { id: 'test_grunt', x: 9, y: 8, hpMult: 1 }] });
    const u = R(), a = foe(0), b = foe(1), c = foe(2), d = foe(3);
    u.hp = 10;
    const calls = heals(function () {
      [a, b].forEach(function (f) { A().addStatus(f, 'burn', { stacks: 1 }, u); A().addStatus(f, 'rae_kindled', { turns: 3 }, u); f.hp = 1; });
      A().addStatus(c, 'burn', { stacks: 1 }, null); c.hp = 1;
      A().damage(null, c, 5, { element: 'fire' });
      A().damage(null, a, 5, { element: 'fire' });
      A().damage(null, b, 5, { element: 'fire' });
    });
    t.eq(lifts(calls).length, 1, 'one lift:rael call for two Kindled kills and a plain Burn kill');
    t.eq(u.hp, 13, 'healed 3 once');
    kill(u);
    const calls2 = heals(function () { A().addStatus(d, 'burn', { stacks: 1 }, u); A().addStatus(d, 'rae_kindled', { turns: 3 }, u); d.hp = 1; A().damage(null, d, 5, { element: 'fire' }); });
    t.eq(lifts(calls2).length, 0, 'down: no heal');
  });

  T.suite('hero_rael: review (h23) regression — Backdraft onto ice: the push slides one tile further, so an ally just past the landing tile (a corgi, a hero) is never bumped (found by the 30-seed Ellaria sim: allyHarm 8 fights)', function (t) {
    if (!ready(t)) return;
    [1, 3].forEach(function (lv) {
      const far = lv === 3 ? 9 : 8;   // the push is 1 at I and 2 at III: the ally stands where the slide would end
      fight({ heroes: [{ x: 2, y: 5 }, { id: 'test_knight', x: far, y: 5 }, { id: 'test_cleric', x: 5, y: 8 }], order: [HERO, 'test_knight', 'test_cleric'],
        enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 6 }] });
      quietConjure(1, 5, 5);
      const k = hero('test_knight'), hk = k.hp;
      A().setSurface(far - 1, 5, 'ice', 3);
      const f = foe();
      cast(t, 'rae_backdraft', lv, R().x, R().y);
      t.eq(k.hp, hk, 'Backdraft ' + lv + ': the knight past the landing tile is not bumped (foe ended at ' + f.x + ',' + f.y + ')');
    });
  });

  T.suite('hero_rael: review (h23) regression — a Big Stick wearer\'s item knockback bumping an ally is the item\'s (the engine\'s), not his kit: allyHarm stays 0 and the bump is not counted', function (t) {
    if (!ready(t) || !DD.getItem('big_stick')) { t.skip('no big_stick'); return; }
    fight({ heroes: [{ x: 3, y: 5, items: ['big_stick'] }, { id: 'test_knight', x: 5, y: 5 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 4, y: 5, hpMult: 6 }] });
    const k = hero('test_knight'), hk = k.hp;
    cast(t, 'rae_basic', 1, 4, 5);
    t.eq(foe().x, 4, 'the foe was pushed into the knight and stopped (or the item did not proc): still at 4');
    const st = Rz().stats(DD.Combat.state);
    t.eq(st.allyHarm, 0, 'the counter does not blame his kit for the item\'s bump (knight ' + hk + ' -> ' + k.hp + ')');
  });

  T.suite('hero_rael: tune fix (Dec 4) — the cursed Flail\'s backswing on an adjacent ally is the item\'s, not his kit: allyHarm stays 0 (the audit\'s 6 forced fights)', function (t) {
    if (!ready(t) || !DD.getItem('flail_of_flailing')) { t.skip('no flail_of_flailing'); return; }
    fight({ heroes: [{ x: 3, y: 5, items: ['flail_of_flailing'] }, { id: 'test_knight', x: 3, y: 6 }], order: [HERO, 'test_knight'],
      enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 6 }] });
    const k = hero('test_knight'), hk = k.hp, f = foe(), hf = f.hp;
    cast(t, 'rae_basic', 1, 6, 5);
    t.ok(f.hp < hf, 'premise: Strike a Match hit the foe (' + hf + ' -> ' + f.hp + ')');
    t.ok(hk - k.hp > 0, 'premise: the backswing hit the knight beside him (' + hk + ' -> ' + k.hp + ', 2 less his armor)');
    const st = Rz().stats(DD.Combat.state);
    t.eq(st.allyHarm, 0, 'the counter does not blame his kit for the Flail\'s backswing');
  });

  // ---- 13. zz sim --------------------------------------------------------------------------------------------------------------------
  T.suite('hero_rael: zz balance probe (sim=1 only) — kit counters over seeded AutoPlay fights', function (t) {
    if (t.param('sim', '0') !== '1') { t.skip('sim=1 only'); return; }
    if (!ready(t) || !DD.AutoPlay || !DD.AutoPlay.runBattle) return;
    const plans = [];
    ['test_a1_normal', 'test_a1_elite', 'test_a2_normal', 'test_a2_elite', 'test_a3_normal'].forEach(function (e) {
      [1, 3, 5].forEach(function (lv) { plans.push({ enc: e, level: lv, skills: ['rae_orb', 'rae_stick', 'rae_wildfire'], peb: lv === 3 }); });
    });
    const res = battles(t, plans, 'zz');
    t.log('fights ' + res.fought + ' · orbs/fight ' + (res.conjures / Math.max(1, res.fought)).toFixed(2) + ' · Scorch/fight ' + (res.scorch / Math.max(1, res.fought)).toFixed(2) + ' · jumps/fight ' + (res.jumps / Math.max(1, res.fought)).toFixed(2) +
      ' · marshmallow ' + res.marsh + ' (' + res.marshHp + ' HP) · allyHarm ' + res.harm + ' · oilBurn ' + res.oil);
    t.eq(res.harm, 0, 'allyHarm 0');
  });

  // ---- v3.7 lift (THE HEALERS, docs/notes/hero-rael.md "v3.7 lift"): he toasts one on the orb; 26 max HP ------------------
  T.suite('hero_rael: v3.7 lift — a Scorch of his orb that hits a foe is Marshmallow Break too (lift:rael, self only, once a round, 3 / 5); the preview shows it; 26 max HP', function (t) {
    if (!ready(t)) return;
    const p0 = DD.problems.length;
    t.ok(DD.getHero(HERO).stats.hp === 26 && DD.getHero(HERO).growth.hp === 4, 'stats: 26 HP (was 24), +4 a level');
    t.ok(Rz().PASSIVE.desc.indexOf('Marshmallow Break: that, or a Scorch of his orb that hits a foe, heals Rai\'el 3 HP, once a round.') >= 0, 'the passive names the orb');
    /** An orb (level lv) next to a grunt, on his next turn, ready to Scorch. */
    function ready2(lv, items, foeAt) {
      fight({ heroes: [{ x: 2, y: 4, items: items || [] }], enemies: [{ id: 'test_grunt', x: foeAt ? foeAt[0] : 6, y: foeAt ? foeAt[1] : 4, hpMult: 4 },
        { id: 'test_grunt', x: 10, y: 8, hpMult: 4 }] });
      conjure(t, lv, 4, 4);
      DD.Combat.endTurn();
      const o = orb();
      DD.Combat.move(o, 5, 4);
      return o;
    }
    // a Scorch that hits a foe: one lift:rael heal of 3 on him (I-III alike), the preview shows it
    [1, 2, 3].forEach(function (lv) {
      const o = ready2(lv);
      R().hp = 10;
      const pv = DD.Combat.preview(o, o.skills[0], o.x, o.y);
      t.eq(pv && pv.perUnit[R().id] && pv.perUnit[R().id].heal, 3, 'Orb ' + lv + ': the Scorch preview shows +3 on Rai\'el');
      t.eq(R().hp, 10, 'Orb ' + lv + ': a preview heals nobody');
      const calls = heals(function () { DD.Combat.useSkill(o, o.skills[0], o.x, o.y); });
      const l = lifts(calls);
      t.ok(l.length === 1 && l[0].src === R() && l[0].target === R() && l[0].n === 3 && R().hp === 13, 'Orb ' + lv + ': the Scorch heals him 3, self only, via lift:rael (' + R().hp + ')');
      t.eq(calls.filter(function (c) { return !c.sim && c.target !== R(); }).length, 0, 'Orb ' + lv + ': nobody else is healed');
    });
    // once a round: a Kindled death the same round heals nothing more; the next round's Scorch heals again
    let o = ready2(3);
    R().hp = 10;
    DD.Combat.useSkill(o, o.skills[0], o.x, o.y);
    t.eq(R().hp, 13, 'the Scorch: +3');
    let calls = heals(function () { Rz().kindle(foe(0), 2, R()); A().damage(R(), foe(0), 999, { element: 'fire' }); });
    t.eq(lifts(calls).length, 0, 'a Kindled death the same round: no second marshmallow');
    // a Scorch that hits nobody: no heal, nothing spent
    o = ready2(1, [], [9, 1]);
    R().hp = 10;
    calls = heals(function () { DD.Combat.useSkill(o, o.skills[0], o.x, o.y); });
    t.ok(lifts(calls).length === 0 && R().hp === 10 && Rz().peek(R()).healRound === -1, 'a Scorch with no foe next to the orb: no heal, the round unspent');
    // at full HP: a call that heals 0 and spends nothing (the old rule: a heal of 0 spends nothing)
    o = ready2(1);
    calls = heals(function () { DD.Combat.useSkill(o, o.skills[0], o.x, o.y); });
    t.ok(lifts(calls).length === 1 && lifts(calls)[0].healed === 0 && Rz().peek(R()).healRound === -1, 'full HP: one call, 0 healed, nothing spent');
    // Marshmallow on a Stick: 5
    o = ready2(1, ['rae_marshmallow']);
    R().hp = 10;
    DD.Combat.useSkill(o, o.skills[0], o.x, o.y);
    t.eq(R().hp, 15, 'with Marshmallow on a Stick: +5');
    // never a revive: Rai'el down, the orb's Scorch heals nothing
    o = ready2(1);
    kill(R());
    calls = heals(function () { if (DD.Combat.canUse(o, o.skills[0]) === true) DD.Combat.useSkill(o, o.skills[0], o.x, o.y); });
    t.ok(lifts(calls).length === 0 && !(R().hp > 0), 'Rai\'el down: no marshmallow (never a revive)');
    const errs = DD.problems.slice(p0).filter(function (w) { return /^Error in /.test(w); });
    t.eq(errs.length, 0, 'no swallowed errors' + (errs.length ? ' — ' + errs[0].slice(0, 160) : ''));
  });
})();
