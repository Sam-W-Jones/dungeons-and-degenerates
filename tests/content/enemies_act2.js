/* Dungeons and Degenerates — tests/content/enemies_act2.js
 * Suites "enemies_act2: …" for js/data/enemies/act2.js (v2: initiative turns, no telegraphs). Registry / data checks
 * (initiative modifiers, inspect-panel `passive` lines, no telegraph wording), every enemy skill used at once (damage
 * == desc, neutral difficulty), each gimmick on the enemy's own turn (DD.AI.act or the real turn flow: reassembling
 * interns, grab + Root, mimosas + hollandaise oil, chain zap + Lure from over a pit, charges from where the cub stands,
 * the banshee's cone, dive + Stone Form, swarm halving, Mama's ⏳ Stomp + Vendetta, Raise Dead + Detention walls,
 * lightning-healed Gary + coils), every enemy taking a sensible turn, v2 targeting (brutes stick to the hero next to
 * them, divers dive, ranged keep their distance and get pinned, walks round a downed hero plugging a corridor), attacks
 * of opportunity (each enemy's reaction skill, what never provokes), durations per own turn, encounters under
 * initiative (waves, survive, protect, destroy), robustness, previews vs reality, encounter builds and AutoPlay sims
 * with the fixture party at the act 2 level band (L2-4; no one-shots, nobody stuck; numbers logged with verbose=1,
 * deeper runs with sims=<seeds per level>), the review (v2) regressions (foes-only areas next to a coworker, no grab
 * through a coworker, Raise Dead's reach), plus the regression suite of the AutoPlay core fix (walking around walls to
 * a destroy-objective object).
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;

  const ENEMIES = ['a2_skeleton_intern', 'a2_zombie_unpaid', 'a2_brunch_cultist', 'a2_hollandaise', 'a2_wisp', 'a2_owlbear_cub',
    'a2_banshee', 'a2_gargoyle', 'a2_pixie_swarm', 'a2_tenured_mummy', 'a2_hall_monitor', 'a2_mama_owlbear', 'a2_necro_ta', 'a2_gary', 'a2_tesla_coil'];
  const SKILLS = ['a2_intern_papercut', 'a2_intern_coffee', 'a2_zombie_overtime', 'a2_zombie_grab', 'a2_cultist_mimosa', 'a2_cultist_latte', 'a2_cultist_summon',
    'a2_hollandaise_slap', 'a2_wisp_zap', 'a2_wisp_lure', 'a2_cub_charge', 'a2_cub_nibble', 'a2_banshee_scream', 'a2_banshee_review',
    'a2_gargoyle_dive', 'a2_gargoyle_stone', 'a2_pixie_glitter', 'a2_pixie_bite', 'a2_mama_maul', 'a2_mama_pounce', 'a2_mama_stomp',
    'a2_ta_redpen', 'a2_ta_raise', 'a2_ta_detention', 'a2_gary_clobber', 'a2_gary_throw', 'a2_coil_arc', 'a2_coil_overcharge',
    'a2_mummy_syllabus', 'a2_mummy_tape', 'a2_monitor_pass', 'a2_monitor_charge'];
  const STATUSES = ['a2_stoneform', 'a2_vendetta'];
  const OBJECTS = ['a2_bone_pile', 'a2_bone_wall', 'a2_chafing_dish', 'a2_coffee_machine'];
  const NORMAL = ['a2_unpaid_internship', 'a2_bottomless_brunch', 'a2_cub_scouts', 'a2_follow_the_lights', 'a2_forbidden_buffet',
    'a2_last_coffee', 'a2_rooftop_critics', 'a2_graveyard_shift'];
  const ELITE = ['a2_mama_bear', 'a2_office_hours', 'a2_its_alive', 'a2_tenure_review'];
  const PARTY = ['test_knight', 'test_cleric', 'test_mage', 'test_rogue'];
  // v2: one hero levels up per won fight, so act 2 is fought around levels 2-4 (docs/notes/run-v2.md)
  const LEVELS = [2, 3, 4];
  const LV = 3;
  // initiative modifiers (DESIGN §8: quick pests high, lumbering brutes low, tier defaults otherwise)
  const INIT = { a2_skeleton_intern: 1, a2_zombie_unpaid: -2, a2_brunch_cultist: 0, a2_hollandaise: 1, a2_wisp: 3, a2_owlbear_cub: 2,
    a2_banshee: 1, a2_gargoyle: -1, a2_pixie_swarm: 4, a2_mama_owlbear: 1, a2_necro_ta: 0, a2_gary: -2, a2_tesla_coil: 2,
    a2_tenured_mummy: -2, a2_hall_monitor: 2 };

  // ---- helpers ------------------------------------------------------------------------------------
  const QUIET = { objective: { type: 'custom', text: 'Testing' }, encounter: { id: 'a2_test_quiet', checkObjective: function () { return null; } } };
  /** A sandbox where AI units always pass (tests drive them with now() / turn()); heroes first, the first hero's turn. */
  function quiet(cfg) { return DD.Combat.sandbox(Object.assign({ w: 9, h: 9, seed: 7, enemyAi: false }, QUIET, cfg || {})); }
  /** A sandbox with live AI: enemies take their own initiative turns (heroes first, then the enemies). */
  function live(cfg) { return DD.Combat.sandbox(Object.assign({ w: 9, h: 9, seed: 7 }, QUIET, cfg || {})); }
  function H(x, y, id, extra) { return Object.assign({ id: id || 'test_mage', x: x, y: y, level: LV }, extra || {}); }
  function E(x, y, id) { return { id: id, x: x, y: y }; }
  function byDef(id) { return DD.Combat.state.units.filter(function (u) { return !u.dead && u.defId === id; }); }
  function heroOf(id) { return DD.Combat.state.units.filter(function (u) { return !u.dead && u.defId === id; })[0]; }
  function has(u, id) { return DD.Act.hasStatus(u, id); }
  function tile(x, y) { return DD.Grid.tile(x, y); }
  function setT(x, y, t, h) { const tl = tile(x, y); tl.t = t; if (h !== undefined) tl.h = h; }
  function key(p) { return p.x + ',' + p.y; }
  function keys(list) { return list.map(key).sort().join(' '); }
  function act(fn) { return DD.Combat._action(fn); }
  /** An AI action right now (built and executed at once, as on the enemy's turn). Returns the action record. */
  function now(u, skillId, target, opts) { return act(function () { return DD.AI.useNow(u, skillId, target, opts || {}); }); }
  /** The unit's turn body (DD.AI.act) right now. */
  function turn(u) { return act(function () { return DD.AI.act(u); }); }
  function pos(u) { return u.x + ',' + u.y; }
  /** Land the unit's pending wind-ups now, as at the start of its next turn after the heroes' window (tests only). */
  function land(u) { return act(function () { (u.intents || []).forEach(function (it) { it.window = 0; }); return DD.AI.resolveWindups(u); }); }
  function slotOf(u, id) { return DD.Combat.slotsOf(u).filter(function (s) { return s.id === id; })[0]; }
  function sanity(t, label) { return T.contentHelpers && T.contentHelpers.sanity ? T.contentHelpers.sanity(t, label) : true; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function countRange(list) {
    let lo = 0, hi = 0;
    (list || []).forEach(function (e) {
      const n = e.n === undefined ? 1 : e.n;
      if (Array.isArray(n)) { lo += n[0]; hi += n[1]; } else { lo += n; hi += n; }
    });
    return [lo, hi];
  }
  /** Records every skill used (by def id: 'a2_x:skill') and every hit (with the skill that dealt it) in this fight. */
  function recorder() {
    const rec = { used: [], hits: [] };
    DD.Act.addRule({ id: 'a2_test_rec', name: 'Recorder', hooks: {
      onSkillUsed: function (ctx) { if (!DD.Act.simulating && ctx && ctx.user && ctx.skill) rec.used.push(ctx.user.defId + ':' + ctx.skill.id); },
      onTakeDamage: function (d) {
        if (!DD.Act.simulating) rec.hits.push({ target: d.target, src: d.source, skill: d.skill ? d.skill.id : null, dealt: d.dealt, cause: d.cause });
      },
    } });
    rec.usedBy = function (defId) { return rec.used.filter(function (s) { return s.indexOf(defId + ':') === 0; }).map(function (s) { return s.split(':')[1]; }); };
    rec.dealt = function (skillId, target) {
      return rec.hits.filter(function (h) { return h.skill === skillId && (!target || h.target === target); }).reduce(function (a, h) { return a + (h.dealt || 0); }, 0);
    };
    rec.clear = function () { rec.used.length = 0; rec.hits.length = 0; };
    return rec;
  }

  /**
   * Fixture run heroes at a v2 level: the 2 starting skills plus one boon per level gained (learn up to 2 more skills,
   * then upgrades, first skills first), like a party that levelled once per won fight.
   */
  function partyAt(level, ids) {
    return (ids || PARTY).map(function (id) {
      const h = DD.getHero(id);
      const boons = Math.max(0, level - 1);
      const learn = Math.min(2, boons);
      const list = h.startingSkills.concat(h.skillPool.filter(function (s) { return h.startingSkills.indexOf(s) < 0; }).slice(0, learn));
      const skills = list.map(function (s) { return { id: s, level: 1 }; });
      for (let k = 0, up = boons - learn; up > 0 && k < 12; k++) {
        const sk = skills[k % skills.length];
        if (sk.level < 3) { sk.level++; up--; }
      }
      return DD.Combat.makeRunHero({ id: id, level: level, skills: skills });
    });
  }

  // =====================================================================================================
  T.suite('enemies_act2: registry, ids and data', function (t) {
    ENEMIES.forEach(function (id) { t.ok(!!DD.getEnemy(id), 'enemy ' + id + ' registered'); });
    SKILLS.forEach(function (id) { t.ok(!!DD.getSkill(id), 'skill ' + id + ' registered'); });
    STATUSES.forEach(function (id) { t.ok(!!DD.getStatus(id), 'status ' + id + ' registered'); });
    OBJECTS.forEach(function (id) { t.ok(!!DD.getObject(id), 'object ' + id + ' registered'); });
    NORMAL.concat(ELITE).forEach(function (id) { t.ok(!!DD.getEncounter(id), 'encounter ' + id + ' registered'); });
    // nothing else claims the a2_ prefix (and nothing of ours leaked out of it)
    const mine = { enemies: ENEMIES, skills: SKILLS, statuses: STATUSES, objects: OBJECTS, encounters: NORMAL.concat(ELITE) };
    Object.keys(mine).forEach(function (bag) {
      Object.keys(DD.defs[bag]).filter(function (id) { return id.indexOf('a2_') === 0; }).forEach(function (id) {
        t.ok(mine[bag].indexOf(id) >= 0, bag + ' ' + id + ' is one of ours');
      });
    });
    const HP = { minion: [10, 14], normal: [20, 30], elite: [80, 110] };
    const HIT = { minion: [4, 6], normal: [4, 8], elite: [10, 13] };
    const SCALE = { minion: [0.7, 0.9], normal: [0.85, 1.1], elite: [1.3, 1.6] };
    const looks = {};
    Object.keys(DD.defs.enemies).forEach(function (id) { if (ENEMIES.indexOf(id) < 0) looks[JSON.stringify(DD.getEnemy(id).sprite)] = id; });
    ENEMIES.forEach(function (id) {
      const e = DD.getEnemy(id);
      if (!e) return;
      t.eq(e.act, 2, id + ' act 2');
      t.ok(e.hp >= HP[e.tier][0] && e.hp <= HP[e.tier][1], id + ' HP ' + e.hp + ' within the act 2 ' + e.tier + ' band');
      t.ok(e.skills.length >= 1 && e.skills.length <= 3, id + ' has 1-3 skills');
      t.ok(typeof e.desc === 'string' && e.desc.length > 40, id + ' has a codex desc');
      t.ok(Array.isArray(e.gold), id + ' gold');
      const sp = T.contentHelpers ? T.contentHelpers.spriteProblems(e.sprite) : [];
      t.eq(sp.length, 0, id + ' sprite valid ' + sp.join(', '));
      const sc = e.sprite.scale || 1;
      t.ok(sc >= SCALE[e.tier][0] && sc <= SCALE[e.tier][1], id + ' sprite scale ' + sc + ' fits its tier');
      const look = JSON.stringify(e.sprite);
      t.ok(!looks[look], id + ' looks different from ' + looks[look]);
      looks[look] = id;
      ['spawn', 'attack', 'hurt', 'death'].forEach(function (k) {
        const b = e.barks[k] || [];
        t.ok(b.length >= 2 && b.length <= 4, id + ' barks.' + k + ' has 2-4 lines');
      });
      Object.keys(e.barks).forEach(function (k) { e.barks[k].forEach(function (line) { t.ok(line.length <= 70, id + ' bark ≤ 70 chars: ' + line); }); });
      let top = 0;
      e.skills.forEach(function (sid) {
        const s = DD.getSkill(sid);
        t.ok(s && s.owner === 'enemy' && s.ap === 0, sid + ' is an enemy skill (ap 0)');
        if (s) top = Math.max(top, DD.skillLevel(s, 1).dmg || 0);
      });
      if (top) t.ok(top >= HIT[e.tier][0] && top <= HIT[e.tier][1], id + ' hits for ' + top + ' (act 2 ' + e.tier + ' band)');
      // v2: an initiative modifier on every def, one turn a round, and an inspect-panel line saying what it does on its turn
      t.eq(e.init, INIT[id], id + ' initiative modifier ' + e.init);
      t.ok(!e.turnsPerRound || e.turnsPerRound === 1, id + ' takes one turn a round');
      const pv = e.passive;
      // [finish desc-sweep-4] a desc may be (unit) => string: the rule line reads the fight's numbers (codex: the raw ones)
      const pdesc = pv && typeof pv.desc === 'function' ? pv.desc(null) : pv && pv.desc;
      t.ok(pv && typeof pv.name === 'string' && pv.name.length >= 3 && pv.name.length <= 26 && typeof pdesc === 'string', id + ' has a passive (name + desc) for the inspect panel');
      if (pv && typeof pdesc === 'string') {
        t.ok(/\bturn\b/i.test(pdesc) && pdesc.length >= 40 && pdesc.length <= 300, id + ' passive says what it does on its turn, briefly (' + pdesc.length + ' chars)');
        t.ok(!pv.hooks, id + ' passive is text only (hooks live in def.hooks)');
      }
    });
    t.ok(INIT.a2_pixie_swarm >= 3 && INIT.a2_wisp >= 3, 'quick pests (pixies, wisps) roll high');
    t.ok(INIT.a2_zombie_unpaid < 0 && INIT.a2_gary < 0 && INIT.a2_gargoyle < 0, 'lumbering zombies, Gary and the gargoyles roll low');
    SKILLS.forEach(function (id) {
      const s = DD.getSkill(id);
      if (!s) return;
      const L = DD.skillLevel(s, 1);
      const d = DD.skillDesc(s, 1, null);
      t.ok(d.length > 10 && !/undefined|NaN/.test(d), id + ' desc works without a user');
      if (L.dmg) t.ok(new RegExp('(^|\\D)' + L.dmg + '(\\D|$)').test(d), id + ' desc shows its damage ' + L.dmg);
      if (L.heal) t.ok(new RegExp('(^|\\D)' + L.heal + '(\\D|$)').test(d), id + ' desc shows its heal ' + L.heal);
      t.ok(['self', 'ground', 'unit'].indexOf(s.anchor) >= 0, id + ' anchor');
      t.ok(s.icon && s.name.length <= 24, id + ' icon + short name');
    });
    // v2: no telegraph wording anywhere; Mama's Stomp is the only announced wind-up
    const texts = [];
    SKILLS.forEach(function (id) { texts.push({ id: id, s: DD.skillDesc(DD.getSkill(id), 1, null) }); });
    ENEMIES.forEach(function (id) { const e = DD.getEnemy(id); texts.push({ id: id, s: e.desc }, { id: id + '.passive', s: e.passive ? e.passive.desc : '' }); });
    STATUSES.forEach(function (id) { texts.push({ id: id, s: DD.getStatus(id).desc({ id: id, stacks: 1, turns: 1, source: null, data: {} }) }); });
    OBJECTS.forEach(function (id) { texts.push({ id: id, s: DD.getObject(id).desc }); });
    // v3.7 (plan §2.1): the wisp's zap and Gary's throw are announced wind-ups too
    const STOMP = ['a2_mama_stomp', 'a2_mama_owlbear', 'a2_mama_owlbear.passive', 'a2_wisp_zap', 'a2_wisp', 'a2_wisp.passive',
      'a2_gary_throw', 'a2_gary', 'a2_gary.passive'];
    texts.forEach(function (x) {
      t.ok(!/telegraph|planning|enemy phase|next round's/i.test(x.s), x.id + ' has no telegraph-era wording: ' + x.s);
      if (STOMP.indexOf(x.id) < 0) t.ok(!/⏳|wind-?up|winds up/i.test(x.s), x.id + ' mentions no wind-up (only the Stomp, the zap and the Gary Throw are announced)');
    });
    ['a2_wisp_zap', 'a2_gary_throw'].forEach(function (id) {
      const d = DD.skillDesc(DD.getSkill(id), 1, null);
      t.ok(/⏳ Wind-up/.test(d) && /next turn/.test(d) && /Stun/.test(d) && DD.AI.windupOnly(DD.getSkill(id)), id + ' says it is a wind-up landing next turn that a stun stops (windupOnly)');
    });
    t.ok(/⏳/.test(DD.skillDesc(DD.getSkill('a2_mama_stomp'), 1, null)) && /next turn/.test(DD.skillDesc(DD.getSkill('a2_mama_stomp'), 1, null)), 'the Stomp says it is a wind-up landing at the start of her next turn');
    // encounters
    NORMAL.concat(ELITE).forEach(function (id) {
      const en = DD.getEncounter(id);
      if (!en) return;
      t.eq(en.act, 2, id + ' act 2');
      t.eq(en.kind, ELITE.indexOf(id) >= 0 ? 'elite' : 'normal', id + ' kind');
      t.ok(['hauntwood', 'academy', 'graveyard'].indexOf(en.map.theme) >= 0, id + ' uses an act 2 theme');
      t.ok(typeof en.intro === 'string' && en.intro.length > 30 && en.name.length > 3, id + ' has a name and an intro');
      const r = countRange(en.enemies);
      if (en.kind === 'normal') t.ok(r[0] >= 4 && r[1] <= 6, id + ' fields 4-6 enemies (' + r.join('-') + ')');
      if (en.kind === 'elite') t.eq(en.reward && en.reward.itemRarity, 'rare', id + ' rewards a rare item');
      if (!en.map.layout) t.ok(en.map.w >= 9 && en.map.w <= 13 && en.map.h >= 9 && en.map.h <= 13, id + ' map size 9-13');
      else t.ok(en.map.layout.length >= 9 && en.map.layout.length <= 13 && en.map.layout[0].length >= 9 && en.map.layout[0].length <= 13, id + ' layout size 9-13');
      (en.enemies || []).concat.apply([], (en.reinforcements || []).map(function (w) { return w.enemies; })).forEach(function (e) {
        t.ok(!!DD.getEnemy(e.id) && DD.getEnemy(e.id).act === 2, id + ' uses act 2 enemy ' + e.id);
      });
    });
    const objectives = {};
    NORMAL.concat(ELITE).forEach(function (id) { objectives[DD.getEncounter(id).objective.type] = 1; });
    t.ok(objectives.killAll && objectives.survive && objectives.destroy && objectives.protect, 'killAll, survive, destroy and protect objectives all appear');
    t.eq(NORMAL.concat(ELITE).filter(function (id) { return !!DD.getEncounter(id).map.layout; }).length, 3, 'three handcrafted layouts');
    t.ok(DD.Act2 && typeof DD.Act2.chainTiles === 'function' && typeof DD.Act2.reassemble === 'function', 'DD.Act2 helpers exported');
  });

  // =====================================================================================================
  T.suite('enemies_act2: every attack deals its desc damage, at once', function (t) {
    function check(label, cfg, enemyId, skillId, target, expect) {
      quiet(cfg);
      const e = byDef(enemyId)[0];
      const hs = DD.Combat.heroes();
      const before = hs.map(function (h) { return h.hp; });
      const tgt = typeof target === 'function' ? target(e, hs) : target;
      const it = now(e, skillId, tgt);
      t.ok(it && it.resolved && !it.windup, label + ': used at once (no telegraph)');
      t.eq(e.intents.length, 0, label + ': nothing left pending');
      expect(e, hs, hs.map(function (h, i) { return before[i] - h.hp; }));
      sanity(t, label);
    }
    check('Paper Cut', { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_skeleton_intern')] }, 'a2_skeleton_intern', 'a2_intern_papercut', { x: 5, y: 4 },
      function (e, hs, d) { t.eq(d[0], 5, 'Paper Cut deals 5'); t.eq((DD.Act.getStatus(hs[0], 'bleed') || {}).stacks, 2, 'and Bleed 2'); });
    check('Coffee Run', { heroes: [H(4, 4)], enemies: [E(1, 4, 'a2_skeleton_intern')] }, 'a2_skeleton_intern', 'a2_intern_coffee', function (e, hs) { return hs[0]; },
      function (e, hs, d) { t.eq(d[0], 4, 'Coffee Run deals 4'); });
    check('Unpaid Overtime', { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_zombie_unpaid')] }, 'a2_zombie_unpaid', 'a2_zombie_overtime', { x: 5, y: 4 },
      function (e, hs, d) { t.eq(d[0], 7, 'Unpaid Overtime deals 7'); });
    check('Grabby Hands', { heroes: [H(5, 4)], enemies: [E(2, 4, 'a2_zombie_unpaid')] }, 'a2_zombie_unpaid', 'a2_zombie_grab', function (e, hs) { return hs[0]; },
      function (e, hs, d) {
        t.eq(d[0], 0, 'Grabby Hands deals no damage (v2: pull + Root only)');
        t.eq(pos(hs[0]), '3,4', 'and yanks the hero 2 tiles, next to the zombie');
        t.ok(has(hs[0], 'root') && DD.Act.getStatus(hs[0], 'root').turns === 1, 'and Roots it (1 turn)');
        t.eq(DD.Combat.reachable(hs[0]).size, 0, 'a Rooted hero cannot move');
      });
    check('Scalding Latte', { heroes: [H(4, 4)], enemies: [E(2, 4, 'a2_brunch_cultist')] }, 'a2_brunch_cultist', 'a2_cultist_latte', function (e, hs) { return hs[0]; },
      function (e, hs, d) { t.eq(d[0], 7, 'Scalding Latte deals 7 fire'); t.eq((DD.Act.getStatus(hs[0], 'burn') || {}).stacks, 2, 'and Burn 2'); });
    check('Sauce Slap', { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_hollandaise')] }, 'a2_hollandaise', 'a2_hollandaise_slap', { x: 5, y: 4 },
      function (e, hs, d) { t.eq(d[0], 5, 'Sauce Slap deals 5'); });
    check('Swamp Gas Zap', { heroes: [H(4, 4)], enemies: [E(1, 4, 'a2_wisp')] }, 'a2_wisp', 'a2_wisp_zap', function (e, hs) { return hs[0]; },
      function (e, hs, d) { t.eq(d[0], 6, 'Swamp Gas Zap deals 6 lightning to a lone target'); });
    check('Cub Charge', { heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_owlbear_cub')] }, 'a2_owlbear_cub', 'a2_cub_charge', { x: 2, y: 4 },
      function (e, hs, d) {
        t.eq(d[0], 8, 'Cub Charge deals 8');
        t.eq(pos(e), '4,4', 'the cub charges up to the hero');
        t.eq(pos(hs[0]), '6,4', 'and bowls it over 1 tile');
      });
    check('Overexcited Nibble', { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_owlbear_cub')] }, 'a2_owlbear_cub', 'a2_cub_nibble', { x: 5, y: 4 },
      function (e, hs, d) { t.eq(d[0], 6, 'Nibble deals 6'); });
    check('Speak to the Manager', { heroes: [H(4, 4), H(5, 1, 'test_cleric'), H(5, 4, 'test_rogue')], enemies: [E(2, 4, 'a2_banshee')] }, 'a2_banshee', 'a2_banshee_scream', { x: 3, y: 4 },
      function (e, hs, d) {
        t.eq(d[0], 6, 'the scream deals 6 in the 2-tile cone');
        t.ok(has(hs[0], 'stun'), 'and Stuns');
        t.ok(d[1] === 0 && !has(hs[1], 'stun'), 'outside the cone: nothing');
        t.ok(d[2] === 0 && !has(hs[2], 'stun'), 'three tiles out (the old 3-tile cone): safe now');
      });
    check('One-Star Review', { heroes: [H(5, 4)], enemies: [E(2, 4, 'a2_banshee')] }, 'a2_banshee', 'a2_banshee_review', function (e, hs) { return hs[0]; },
      function (e, hs, d) { t.eq(d[0], 7, 'One-Star Review deals 7'); t.ok(has(hs[0], 'weak'), 'and Weakens'); });
    check('Gutter Dive', { heroes: [H(5, 4), H(4, 6, 'test_cleric')], enemies: [E(1, 4, 'a2_gargoyle')] }, 'a2_gargoyle', 'a2_gargoyle_dive', function (e, hs) { return hs[0]; },
      function (e, hs, d) {
        t.eq(d[0], 8, 'Gutter Dive deals 8 to its target');
        t.eq(d[1], 0, 'not next to the target: untouched');
        t.eq(pos(e), '4,4', 'the gargoyle lands on the closest tile next to it');
      });
    check('Fairy Dust-Up', { heroes: [H(4, 4), H(5, 4, 'test_rogue')], enemies: [E(1, 4, 'a2_pixie_swarm')] }, 'a2_pixie_swarm', 'a2_pixie_glitter', function (e, hs) { return hs[0]; },
      function (e, hs, d) {
        t.ok(d[0] === 5 && d[1] === 5, 'Fairy Dust-Up deals 5 to the target and the foe next to it');
        t.ok(has(hs[0], 'dazzled') && has(hs[1], 'dazzled'), 'and Dazzles them');
      });
    check('Tiny Bites', { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_pixie_swarm')] }, 'a2_pixie_swarm', 'a2_pixie_bite', { x: 5, y: 4 },
      function (e, hs, d) { t.eq(d[0], 5, 'Tiny Bites deals 5'); });
    check('Maul', { heroes: [H(4, 4), H(4, 5, 'test_cleric')], enemies: [E(3, 4, 'a2_mama_owlbear')] }, 'a2_mama_owlbear', 'a2_mama_maul', { x: 4, y: 4 },
      function (e, hs, d) { t.ok(d[0] === 12 && d[1] === 12, 'Maul deals 12 to each of the 3 tiles in front'); });
    check('Mama\'s Coming', { heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_mama_owlbear')] }, 'a2_mama_owlbear', 'a2_mama_pounce', function (e, hs) { return hs[0]; },
      function (e, hs, d) {
        t.eq(d[0], 11, 'Mama\'s Coming deals 11');
        t.eq(pos(e), '4,4', 'Mama pounces onto the closest tile next to the hero');
        t.eq(pos(hs[0]), '7,4', 'and knocks the hero back 2');
      });
    check('Earth-Shaking Stomp', { heroes: [H(4, 6), H(6, 4, 'test_cleric'), H(4, 7, 'test_rogue')], enemies: [E(4, 4, 'a2_mama_owlbear'), E(5, 4, 'a2_owlbear_cub')] },
      'a2_mama_owlbear', 'a2_mama_stomp', function (e) { return e; },
      function (e, hs, d) {
        t.ok(d[0] === 13 && d[1] === 13, 'the Stomp deals 13 to every foe within 2');
        t.eq(d[2], 0, 'three tiles out: safe');
        const cub = byDef('a2_owlbear_cub')[0];
        t.eq(cub.hp, cub.maxHp, 'her cub is spared');
      });
    check('Red Pen of Doom', { heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_necro_ta')] }, 'a2_necro_ta', 'a2_ta_redpen', function (e, hs) { return hs[0]; },
      function (e, hs, d) {
        t.eq(d[0], 11, 'Red Pen deals 11');
        t.ok(has(hs[0], 'vulnerable') && DD.Act.getStatus(hs[0], 'vulnerable').turns === 1, 'and leaves the hero Vulnerable (until the end of its next turn)');
      });
    check('Clobber', { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_gary')] }, 'a2_gary', 'a2_gary_clobber', { x: 5, y: 4 },
      function (e, hs, d) { t.eq(d[0], 13, 'Clobber deals 13'); t.eq(pos(hs[0]), '7,4', 'and knocks the hero back 2'); });
    check('Gary Throw', { heroes: [H(6, 4), H(6, 5, 'test_cleric')], enemies: [E(2, 4, 'a2_gary')] }, 'a2_gary', 'a2_gary_throw', { x: 6, y: 4 },
      function (e, hs, d) { t.ok(d[0] === 11 && d[1] === 11, 'Gary Throw deals 11 on and next to the target tile'); });
    check('Arc Discharge', { heroes: [H(6, 4)], enemies: [E(4, 4, 'a2_tesla_coil')] }, 'a2_tesla_coil', 'a2_coil_arc', function (e, hs) { return hs[0]; },
      function (e, hs, d) { t.eq(d[0], 5, 'Arc Discharge deals 5 lightning'); });
    // heals and summons
    quiet({ heroes: [H(8, 8)], enemies: [E(2, 4, 'a2_brunch_cultist'), E(3, 4, 'a2_zombie_unpaid')] });
    const cult = byDef('a2_brunch_cultist')[0], zom = byDef('a2_zombie_unpaid')[0];
    zom.hp -= 12;
    now(cult, 'a2_cultist_mimosa', zom);
    t.eq(zom.maxHp - zom.hp, 4, 'Bottomless Mimosa heals 8');
    now(cult, 'a2_cultist_summon', { x: 2, y: 6 });
    const sauce = byDef('a2_hollandaise')[0];
    t.ok(sauce && pos(sauce) === '2,6', 'Brunch Is Served puts a Hollandaise Horror on the chosen tile');
    t.ok(sauce && DD.Combat.joining().some(function (e) { return e.unitId === sauce.id; }), 'it rolled initiative on arrival (it acts from the next round)');
  });

  // =====================================================================================================
  T.suite('enemies_act2: Skeleton Interns reassemble unless finished properly', function (t) {
    const PILE = 'a2_bone_pile';
    // plain death -> pile -> back at half HP at the end of the NEXT round (one hero: one End Turn = one round)
    quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, 'a2_skeleton_intern')] });
    act(function () { DD.Act.damage(heroOf('test_mage'), byDef('a2_skeleton_intern')[0], 50); });
    t.eq(byDef('a2_skeleton_intern').length, 0, 'the intern falls');
    t.ok(tile(6, 6).obj && tile(6, 6).obj.id === PILE, 'and leaves a Bone Pile');
    DD.Combat.endTurn();
    t.ok(tile(6, 6).obj && tile(6, 6).obj.id === PILE && byDef('a2_skeleton_intern').length === 0, 'still a pile after one round end');
    DD.Combat.endTurn();
    const back = byDef('a2_skeleton_intern')[0];
    t.ok(!!back && !tile(6, 6).obj, 'it reassembles at the end of the next round');
    const half = Math.round(DD.getEnemy('a2_skeleton_intern').hp * 0.5);
    t.ok(back && back.maxHp === half && back.hp <= half, 'at half HP (' + half + ')');
    t.ok(back && back.data.reassembled === 1, 'and remembers it came back');
    t.ok(back && DD.Combat.state.order.some(function (e) { return e.unitId === back.id; }), 'it rolled initiative and has a turn this round (v2)');
    // fire, holy and falls finish it
    [['fire', 'Cremated'], ['holy', 'Laid to rest']].forEach(function (c) {
      quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, 'a2_skeleton_intern')] });
      act(function () { DD.Act.damage(heroOf('test_mage'), byDef('a2_skeleton_intern')[0], 50, { element: c[0] }); });
      t.ok(!tile(6, 6).obj, c[0] + ' damage finishes it properly (no pile)');
    });
    quiet({ heroes: [H(4, 4)], enemies: [E(5, 4, 'a2_skeleton_intern')], terrain: function (tl) { if (tl.x === 6 && tl.y === 4) tl.t = 'pit'; } });
    act(function () { DD.Act.push(heroOf('test_mage'), byDef('a2_skeleton_intern')[0], { x: 1, y: 0 }, 1); });
    t.ok(byDef('a2_skeleton_intern').length === 0 && DD.Combat.state.grid.tiles.every(function (tl) { return !tl.obj; }), 'a YEETed intern leaves no pile');
    // a hero walking over the pile scatters it
    quiet({ heroes: [H(3, 4)], enemies: [E(5, 4, 'a2_skeleton_intern')] });
    act(function () { DD.Act.kill(byDef('a2_skeleton_intern')[0], heroOf('test_mage')); });
    t.ok(tile(5, 4).obj && tile(5, 4).obj.id === PILE, 'Act.kill leaves a pile too');
    t.ok(DD.getObject(PILE).autoplay(heroOf('test_mage')) > 0, 'AutoPlay is told the pile is worth stomping');
    t.ok(DD.Combat.move(heroOf('test_mage'), 6, 4), 'a hero walks over the pile');
    t.ok(!tile(5, 4).obj, 'Crunch: the pile is gone');
    DD.Combat.endTurn(); DD.Combat.endTurn();
    t.eq(byDef('a2_skeleton_intern').length, 0, 'and nothing comes back');
    // Smash
    quiet({ heroes: [H(4, 4)], enemies: [E(5, 4, 'a2_skeleton_intern')] });
    act(function () { DD.Act.kill(byDef('a2_skeleton_intern')[0], null); });
    const ix = DD.Combat.interactions(heroOf('test_mage')).filter(function (o) { return o.kind === 'smash'; })[0];
    t.ok(ix && ix.x === 5 && ix.y === 4, 'heroes can Smash an adjacent pile');
    t.ok(ix && DD.Combat.interact(heroOf('test_mage'), ix.x, ix.y) && !tile(5, 4).obj, 'one Smash scatters it');
    // something standing on the pile keeps it down
    quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, 'a2_skeleton_intern')] });
    act(function () { DD.Act.kill(byDef('a2_skeleton_intern')[0], null); });
    const coil = act(function () { return DD.Act.spawn('a2_tesla_coil', 6, 6, { silent: true }); });
    t.ok(coil && pos(coil) === '6,6', 'an (immovable) coil stands on the pile');
    DD.Combat.endTurn(); DD.Combat.endTurn();
    t.ok(tile(6, 6).obj && byDef('a2_skeleton_intern').length === 0, 'an occupied pile cannot get up');
    act(function () { DD.Act.kill(coil, null); });
    DD.Combat.endTurn();
    t.eq(byDef('a2_skeleton_intern').length, 1, 'once the tile is free it stands up at the next round end');
    // a Necromancer TA makes it immediate
    quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, 'a2_skeleton_intern'), E(8, 8, 'a2_necro_ta')] });
    act(function () { DD.Act.kill(byDef('a2_skeleton_intern')[0], null); });
    DD.Combat.endTurn();
    t.eq(byDef('a2_skeleton_intern').length, 1, 'with a Necromancer TA around, the pile stands up at the end of the same round');
    // the pile avoids clobbering other objects
    quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, 'a2_skeleton_intern')], objects: [{ x: 6, y: 6, id: 'spikes' }] });
    act(function () { DD.Act.kill(byDef('a2_skeleton_intern')[0], null); });
    const piles = DD.Combat.state.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === PILE; });
    t.ok(tile(6, 6).obj && tile(6, 6).obj.id === 'spikes' && piles.length === 1 && DD.Grid.dist(piles[0], { x: 6, y: 6 }) === 1, 'on a trap, the pile lands next to it');
  });

  // =====================================================================================================
  T.suite('enemies_act2: brunch cult heals, serves Hollandaise, and the sauce burns', function (t) {
    quiet({ heroes: [H(1, 1)], enemies: [E(4, 4, 'a2_hollandaise')] });
    act(function () { DD.Act.damage(heroOf('test_mage'), byDef('a2_hollandaise')[0], 50); });
    const oil = [[4, 4], [3, 4], [5, 4], [4, 3], [4, 5]].filter(function (p) { const s = tile(p[0], p[1]).surface; return s && s.id === 'oil'; });
    t.eq(oil.length, 5, 'a dead Hollandaise Horror leaves an oil slick (radius 1)');
    act(function () { DD.Act.applyElement(4, 4, 'fire', heroOf('test_mage')); });
    t.ok([[3, 4], [5, 4], [4, 3]].every(function (p) { const s = tile(p[0], p[1]).surface; return s && s.id === 'fire'; }), 'and it goes up in flames');
    // its turn: a hurt friend gets a mimosa, at once
    quiet({ w: 10, h: 10, heroes: [H(1, 8)], enemies: [E(5, 2, 'a2_brunch_cultist'), E(6, 3, 'a2_zombie_unpaid')] });
    let rec = recorder();
    const z = byDef('a2_zombie_unpaid')[0], c = byDef('a2_brunch_cultist')[0];
    z.hp = 10;
    turn(c);
    t.ok(rec.usedBy('a2_brunch_cultist').join() === 'a2_cultist_mimosa' && z.hp === 18, 'on its turn the cultist pours its hurt friend a Bottomless Mimosa (+8)');
    t.eq(c.intents.length, 0, 'nothing telegraphed');
    // nobody hurt, nobody near -> it serves brunch (or throws a latte)
    quiet({ w: 11, h: 11, heroes: [H(1, 9)], enemies: [E(8, 1, 'a2_brunch_cultist')] });
    rec = recorder();
    turn(byDef('a2_brunch_cultist')[0]);
    const used = rec.usedBy('a2_brunch_cultist');
    t.ok(used.length === 1 && ['a2_cultist_summon', 'a2_cultist_latte'].indexOf(used[0]) >= 0, 'with nobody to heal it attacks or summons (' + used.join() + ')');
    if (used[0] === 'a2_cultist_summon') t.ok(DD.Combat.joining().some(function (e) { return e.unit && e.unit.defId === 'a2_hollandaise'; }), 'the Horror joins the order next round');
    sanity(t, 'cultist');
    // the Unholy Brunch Platter (a2_forbidden_buffet): heals enemies within 2 for 3 at round end, spills oil when broken
    quiet({ heroes: [H(1, 1)], enemies: [E(4, 6, 'a2_zombie_unpaid'), E(7, 7, 'a2_zombie_unpaid')], objects: [{ x: 4, y: 4, id: 'a2_chafing_dish' }] });
    const near = byDef('a2_zombie_unpaid')[0], far = byDef('a2_zombie_unpaid')[1];
    near.hp -= 10; far.hp -= 10;
    DD.Combat.endTurn();
    t.ok(near.maxHp - near.hp === 7 && far.maxHp - far.hp === 10, 'the platter feeds the enemy 2 tiles away (+3), not the one 6 away');
    act(function () { DD.Act.damageObject(heroOf('test_mage'), 4, 4, 10); });
    t.ok(!tile(4, 4).obj && [[4, 4], [3, 4], [5, 4], [4, 3], [4, 5]].every(function (p) { const s = tile(p[0], p[1]).surface; return s && s.id === 'oil'; }),
      'breaking it (10 HP) spills an oil slick, radius 1');
    // the Last Coffee Machine: enemy melee chews on it on its turn, and losing it loses the fight
    quiet({ heroes: [H(1, 1)], enemies: [E(4, 5, 'a2_zombie_unpaid')], objects: [{ x: 4, y: 4, id: 'a2_coffee_machine' }], objective: { type: 'protect', objId: 'a2_coffee_machine' } });
    const zm = byDef('a2_zombie_unpaid')[0];
    turn(zm);
    t.eq(tile(4, 4).obj.hp, 24 - 7, 'a zombie next to the machine bites it on its turn (Unpaid Overtime, 7)');
    act(function () { DD.Act.damageObject(zm, 4, 4, 50); });
    t.eq(DD.Combat.state.result, 'defeat', 'no coffee machine: defeat');
  });

  // =====================================================================================================
  T.suite('enemies_act2: wisps chain lightning, lure heroes from over pits and teleport', function (t) {
    quiet({ heroes: [H(4, 4), H(5, 5, 'test_cleric'), H(8, 8, 'test_rogue')], enemies: [E(0, 4, 'a2_wisp'), E(4, 6, 'a2_zombie_unpaid')] });
    const w = byDef('a2_wisp')[0], z = byDef('a2_zombie_unpaid')[0];
    const a = heroOf('test_mage'), b = heroOf('test_cleric'), c = heroOf('test_rogue');
    const ctx = DD.Targeting.buildCtx(w, slotOf(w, 'a2_wisp_zap'), { x: 4, y: 4 });
    t.eq(ctx.tiles.map(key).join(' '), '4,4 5,5', 'the chain: the target, then one jump to the nearest unit within 2 (v2: one jump)');
    const hp = [a.hp, b.hp, c.hp, z.hp];
    now(w, 'a2_wisp_zap', a);
    t.ok(hp[0] - a.hp === 6 && hp[1] - b.hp === 6, 'both links take 6');
    t.ok(hp[2] - c.hp === 0 && hp[3] - z.hp === 0, 'nobody else: the far rogue, and the zombie the bolt did not jump to');
    // friend or foe: the jump goes to the nearest unit, the wisp's own side included
    quiet({ heroes: [H(4, 4), H(6, 4, 'test_cleric')], enemies: [E(0, 4, 'a2_wisp'), E(4, 5, 'a2_zombie_unpaid')] });
    const z2 = byDef('a2_zombie_unpaid')[0], c2 = heroOf('test_cleric'), hz = z2.hp, hc2 = c2.hp;
    now(byDef('a2_wisp')[0], 'a2_wisp_zap', heroOf('test_mage'));
    t.ok(hz - z2.hp === 6 && c2.hp === hc2, 'the zombie next to the target is nearer than the cleric: it takes the jump (6)');
    quiet({ heroes: [H(4, 4)], enemies: [E(1, 4, 'a2_wisp')] });
    act(function () { DD.Act.addStatus(heroOf('test_mage'), 'wet', { turns: 2 }); });
    const hp2 = heroOf('test_mage').hp;
    now(byDef('a2_wisp')[0], 'a2_wisp_zap', heroOf('test_mage'));
    t.eq(hp2 - heroOf('test_mage').hp, 9, 'Wet heroes take +50% (9)');
    // Lure over a pit
    quiet({ heroes: [H(3, 6)], enemies: [E(1, 1, 'a2_wisp')], terrain: function (tl) { if (tl.x === 3 && tl.y === 3) tl.t = 'pit'; } });
    const w2 = byDef('a2_wisp')[0], m = heroOf('test_mage');
    act(function () { DD.Act.teleport(w2, 3, 3); });
    t.eq(pos(w2), '3,3', 'the wisp hovers over the pit');
    const mhp = m.hp;
    now(w2, 'a2_wisp_lure', m);
    t.eq(pos(w2), '3,6', 'Lure swaps it with the hero');
    t.ok(!m.downed && mhp - m.hp === Math.ceil(m.maxHp * 0.25) && !DD.Grid.isPit(m.x, m.y), 'who falls into the pit (25% max HP) and climbs out');
    // immovable heroes ignore it
    quiet({ heroes: [H(3, 6)], enemies: [E(3, 3, 'a2_wisp')] });
    const w3 = byDef('a2_wisp')[0], m3 = heroOf('test_mage');
    m3.flags.immovable = true;
    now(w3, 'a2_wisp_lure', m3);
    t.ok(pos(w3) === '3,3' && pos(m3) === '3,6', 'immovable heroes do not follow the light');
    // its turn: hovering over a pit with Lure ready, a hero within 4 gets lured in (no blink first)
    quiet({ heroes: [H(3, 6)], enemies: [E(1, 1, 'a2_wisp')], terrain: function (tl) { if (tl.x === 3 && tl.y === 3) tl.t = 'pit'; } });
    let rec = recorder();
    const w4 = byDef('a2_wisp')[0], m4 = heroOf('test_mage'), h4 = m4.hp;
    act(function () { DD.Act.teleport(w4, 3, 3); });
    turn(w4);
    t.eq(rec.usedBy('a2_wisp').join(), 'a2_wisp_lure', 'over a pit with Lure ready, its turn is a Lure');
    t.ok(pos(w4) === '3,6' && h4 - m4.hp === Math.ceil(m4.maxHp * 0.25), 'the hero takes the plunge');
    // not over a pit: it blinks into zap range (v3.7: 4), preferring to hover over the pit (next turn's Lure is a threat
    // you can see), and winds the zap up there (v3.7: a wind-up, the target and the jump's tiles marked)
    quiet({ w: 11, h: 11, heroes: [H(2, 7)], enemies: [E(7, 4, 'a2_wisp')], terrain: function (tl) { if (tl.x === 4 && tl.y === 5) tl.t = 'pit'; } });
    rec = recorder();
    const w5 = byDef('a2_wisp')[0], m5 = heroOf('test_mage'), h5 = m5.hp;
    turn(w5);
    t.eq(rec.usedBy('a2_wisp').join(), '', 'not over a pit: nothing goes off at once');
    t.ok(w5.intents.length === 1 && w5.intents[0].windup && w5.intents[0].skillId === 'a2_wisp_zap' && h5 === m5.hp, 'it winds up a Swamp Gas Zap (⏳), no damage yet');
    t.eq(pos(w5), '4,5', 'from over the pit, blinking there (it never walks)');
    t.ok(DD.Grid.dist(w5, m5) <= 4 && DD.Grid.dist(w5, m5) >= 3 && DD.Grid.los(w5, m5), 'within zap range (4) and sight, 3+ tiles off');
    const wz = DD.AI.windups().filter(function (x) { return x.unit === w5; })[0];
    t.ok(wz && wz.tiles.some(function (p) { return p.x === 2 && p.y === 7; }) && wz.dmg === 6, 'the mage\'s tile glows with a 6');
    // no pit anywhere: it still blinks into range and winds up
    quiet({ w: 11, h: 11, heroes: [H(1, 9)], enemies: [E(9, 1, 'a2_wisp')] });
    rec = recorder();
    const w6 = byDef('a2_wisp')[0], h6 = heroOf('test_mage').hp;
    turn(w6);
    t.ok(heroOf('test_mage').hp === h6 && DD.Grid.dist(w6, heroOf('test_mage')) < 16, 'far away: it blinks closer (nothing lands this turn)');
    t.ok(w6.intents.length <= 1 && rec.usedBy('a2_wisp').length === 0, 'at most a wind-up, nothing at once');
    sanity(t, 'wisp');
  });

  // =====================================================================================================
  T.suite('enemies_act2: owlbear cubs charge from where they stand', function (t) {
    function line(cfg) {
      quiet(cfg);
      const cub = byDef('a2_owlbear_cub')[0];
      const ctx = DD.Targeting.buildCtx(cub, slotOf(cub, 'a2_cub_charge'), { x: cub.x + 1, y: cub.y });
      return keys(ctx.tiles);
    }
    t.eq(line({ heroes: [H(8, 8)], enemies: [E(1, 4, 'a2_owlbear_cub')], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'wall'; } }), '2,4', 'stops before a wall');
    t.eq(line({ heroes: [H(8, 8)], enemies: [E(1, 4, 'a2_owlbear_cub')], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'pit'; } }), '2,4', 'stops before a pit');
    t.eq(line({ heroes: [H(8, 8)], enemies: [E(1, 4, 'a2_owlbear_cub'), E(3, 4, 'a2_zombie_unpaid')] }), '2,4', 'stops before a friend');
    t.eq(line({ heroes: [H(4, 4)], enemies: [E(1, 4, 'a2_owlbear_cub')] }), '2,4 3,4 4,4', 'ends on the first foe');
    t.eq(line({ heroes: [H(8, 8)], enemies: [E(1, 4, 'a2_owlbear_cub')] }), '2,4 3,4 4,4 5,4', 'otherwise runs its full 4 tiles');
    // its turn: a hero in a straight line within 4 tiles gets charged at once
    quiet({ heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_owlbear_cub')] });
    let rec = recorder();
    const cub = byDef('a2_owlbear_cub')[0], m = heroOf('test_mage');
    let hp = m.hp;
    turn(cub);
    t.eq(rec.usedBy('a2_owlbear_cub').join(), 'a2_cub_charge', 'a hero in its line: CHARGE');
    t.ok(hp - m.hp === 8 && pos(cub) === '4,4' && pos(m) === '6,4', '8 damage, the cub ends next to where the hero stood, the hero is bowled over');
    // off its lines but within a walk: it walks up and nibbles instead (no walk-then-charge)
    quiet({ heroes: [H(4, 3)], enemies: [E(1, 1, 'a2_owlbear_cub')] });
    rec = recorder();
    const cub2 = byDef('a2_owlbear_cub')[0], m2 = heroOf('test_mage');
    hp = m2.hp;
    turn(cub2);
    t.eq(rec.usedBy('a2_owlbear_cub').join(), 'a2_cub_nibble', 'off its lines: it walks up and nibbles');
    t.ok(hp - m2.hp === 6 && dist(cub2, m2) === 1, 'Overexcited Nibble: 6');
    // off its lines and too far to nibble: it only walks, even though it could line up a charge
    quiet({ w: 11, h: 11, heroes: [H(8, 6)], enemies: [E(1, 1, 'a2_owlbear_cub')] });
    rec = recorder();
    const cub3 = byDef('a2_owlbear_cub')[0], m3 = heroOf('test_mage');
    hp = m3.hp;
    turn(cub3);
    t.ok(rec.usedBy('a2_owlbear_cub').length === 0 && m3.hp === hp && dist(cub3, m3) < 12, 'out of reach and off its lines: it only closes in');
    // a Rooted cub doesn't charge
    quiet({ heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_owlbear_cub')] });
    rec = recorder();
    const cub4 = byDef('a2_owlbear_cub')[0];
    act(function () { DD.Act.addStatus(cub4, 'root', { turns: 1 }, heroOf('test_mage')); });
    hp = heroOf('test_mage').hp;
    turn(cub4);
    t.ok(rec.usedBy('a2_owlbear_cub').indexOf('a2_cub_charge') < 0 && pos(cub4) === '1,4' && heroOf('test_mage').hp === hp, 'Rooted: no charge');
    sanity(t, 'charge');
  });

  // =====================================================================================================
  T.suite('enemies_act2: the banshee screams from where she floats (no wind-up)', function (t) {
    // heroes in her 2-tile cone: she screams at once, without moving
    quiet({ w: 10, h: 10, heroes: [H(3, 4), H(3, 5, 'test_cleric'), H(1, 1, 'test_rogue')], enemies: [E(5, 4, 'a2_banshee')] });
    let rec = recorder();
    const b = byDef('a2_banshee')[0];
    const hs = DD.Combat.heroes(), hp = hs.map(function (h) { return h.hp; });
    turn(b);
    t.eq(rec.usedBy('a2_banshee').join(), 'a2_banshee_scream', 'heroes in her cone: she screams');
    t.ok(pos(b) === '5,4' && b.intents.length === 0, 'from where she floats, at once (nothing pending)');
    t.ok(hp[0] - hs[0].hp === 6 && hp[1] - hs[1].hp === 6 && has(hs[0], 'stun') && has(hs[1], 'stun'), 'both heroes in the cone take 6 and are Stunned');
    t.ok(hp[2] === hs[2].hp && !has(hs[2], 'stun'), 'the far hero is fine');
    // nobody in her cone, a hero 4 tiles off: a One-Star Review from where she floats (v3.7: r4, move or shoot)
    quiet({ w: 11, h: 11, heroes: [H(3, 5)], enemies: [E(7, 5, 'a2_banshee')] });
    rec = recorder();
    const b1 = byDef('a2_banshee')[0], m1 = heroOf('test_mage'), hp1 = m1.hp;
    turn(b1);
    t.eq(rec.usedBy('a2_banshee').join(), 'a2_banshee_review', 'out of her cone, 4 tiles off: a One-Star Review');
    t.ok(hp1 - m1.hp === 7 && has(m1, 'weak') && pos(b1) === '7,5', '7 damage and Weak, without moving');
    // 6 tiles off: she floats up to 2 tiles from the hero (her voice is ready) and reviews nobody that turn
    quiet({ w: 11, h: 11, heroes: [H(1, 5)], enemies: [E(7, 5, 'a2_banshee')] });
    rec = recorder();
    const b2 = byDef('a2_banshee')[0], m2 = heroOf('test_mage'), hp2 = m2.hp;
    turn(b2);
    t.ok(rec.usedBy('a2_banshee').length === 0 && hp2 === m2.hp, 'out of her reach: no review after a float (move or shoot)');
    t.eq(dist(b2, m2), 2, 'she ends 2 tiles away: next turn\'s scream is a threat you can read (and step away from)');
    // her voice on cooldown: she keeps 3 tiles away
    rec.clear();
    act(function () { DD.Act.teleport(m2, 1, 9); });
    slotOf(b2, 'a2_banshee_scream').cd = 3;
    turn(b2);
    t.ok(rec.usedBy('a2_banshee').length === 0 && dist(b2, m2) === 3, 'scream cooling down: she floats to 3 tiles (no review after it)');
    rec.clear();
    slotOf(b2, 'a2_banshee_scream').cd = 3;
    const hp2b = m2.hp;
    turn(b2);
    t.ok(rec.usedBy('a2_banshee').join() === 'a2_banshee_review' && hp2b - m2.hp === 7 && dist(b2, m2) === 3, '... and reviews from there on her next turn');
    // Silenced: no scream (it is a spell), she reviews instead; Stunned: she loses the turn
    quiet({ w: 10, h: 10, heroes: [H(3, 4)], enemies: [E(5, 4, 'a2_banshee')] });
    rec = recorder();
    const b3 = byDef('a2_banshee')[0], m3 = heroOf('test_mage');
    act(function () { DD.Act.addStatus(b3, 'silenced', { turns: 1 }, m3); });
    turn(b3);
    t.ok(rec.usedBy('a2_banshee').join() === 'a2_banshee_review' && !has(m3, 'stun'), 'Silenced: no scream, just a review');
    quiet({ w: 10, h: 10, heroes: [H(3, 4)], enemies: [E(5, 4, 'a2_banshee')] });
    rec = recorder();
    const b4 = byDef('a2_banshee')[0], m4 = heroOf('test_mage'), hp4 = m4.hp;
    act(function () { DD.Act.addStatus(b4, 'stun', { turns: 1 }, m4); });
    t.eq(turn(b4), false, 'Stunned: she loses the turn');
    t.ok(rec.used.length === 0 && m4.hp === hp4, 'and nothing happens');
    sanity(t, 'banshee');
  });

  // =====================================================================================================
  T.suite('enemies_act2: gargoyles dive, then stay stone until the end of their next turn', function (t) {
    // the real turn flow: the mage, the cleric, then the gargoyle
    live({ w: 10, h: 10, heroes: [H(2, 4), H(1, 6, 'test_cleric')], enemies: [E(6, 4, 'a2_gargoyle')] });
    const rec = recorder();
    const g = byDef('a2_gargoyle')[0], m = heroOf('test_mage');
    DD.Combat.endRound();
    t.eq(rec.usedBy('a2_gargoyle').join(), 'a2_gargoyle_dive,a2_gargoyle_stone', 'its turn: a dive, then Stone Form');
    t.ok(rec.dealt('a2_gargoyle_dive') >= 8, 'the dive lands (8)');
    t.ok(has(g, 'a2_stoneform') && g.intents.length === 0, 'then it is stone, nothing telegraphed');
    t.ok(g.vis && g.vis.sprite && g.vis.sprite.a2Stone, 'and looks like one (pigeon included)');
    t.ok(DD.Combat.current() === m && DD.Combat.state.round === 2, 'round 2, the mage\'s turn');
    let before = g.hp;
    act(function () { DD.Act.damage(m, g, 20); });
    t.eq(before - g.hp, 4, 'stone takes 75% less damage (20 → 5, −1 armor)');
    rec.clear();
    DD.Combat.endRound();
    t.eq(rec.usedBy('a2_gargoyle').length, 0, 'its next turn: a statue does nothing');
    t.ok(!has(g, 'a2_stoneform'), 'and Stone Form ends with that turn');
    t.ok(!g.vis.sprite, 'flesh again, in step with the status');
    before = g.hp;
    act(function () { DD.Act.damage(m, g, 20); });
    t.eq(before - g.hp, 19, 'flesh takes full damage (−1 armor) on the heroes\' turns that follow');
    rec.clear();
    DD.Combat.endRound();
    t.ok(rec.usedBy('a2_gargoyle').indexOf('a2_gargoyle_dive') >= 0 || g.dead, 'and the turn after that it dives again');
    // a statue can be shoved into a pit
    quiet({ heroes: [H(3, 4)], enemies: [E(4, 4, 'a2_gargoyle')], terrain: function (tl) { if (tl.x === 5 && tl.y === 4) tl.t = 'pit'; } });
    const g2 = byDef('a2_gargoyle')[0];
    act(function () { DD.Act.addStatus(g2, 'a2_stoneform', { turns: 1 }, g2); });
    act(function () { DD.Act.push(heroOf('test_mage'), g2, { x: 1, y: 0 }, 1); });
    t.ok(g2.dead, 'a stone gargoyle shoved into a pit is gone');
    // it dives from its perch: out of reach (6+ tiles), it only walks closer
    quiet({ w: 11, h: 11, heroes: [H(1, 5)], enemies: [E(8, 5, 'a2_gargoyle')] });
    let r2 = recorder();
    const g3 = byDef('a2_gargoyle')[0], m3 = heroOf('test_mage'), hp3 = m3.hp;
    turn(g3);
    t.ok(r2.used.length === 0 && m3.hp === hp3 && dist(g3, m3) < 7, '7 tiles away: no walk-then-dive, it closes in');
    // rooted gargoyles can't dive
    quiet({ heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_gargoyle')] });
    r2 = recorder();
    const g4 = byDef('a2_gargoyle')[0], hp4 = heroOf('test_mage').hp;
    act(function () { DD.Act.addStatus(g4, 'root', { turns: 1 }, heroOf('test_mage')); });
    turn(g4);
    t.ok(pos(g4) === '1,4' && heroOf('test_mage').hp === hp4 && r2.used.length === 0, 'a Rooted gargoyle dives nowhere');
    // no free tile next to the target: no dive
    quiet({ heroes: [H(5, 5), H(4, 5, 'test_cleric'), H(6, 5, 'test_rogue'), H(5, 4, 'test_knight')], enemies: [E(5, 1, 'a2_gargoyle'), E(5, 6, 'a2_zombie_unpaid')] });
    const g5 = byDef('a2_gargoyle')[0], boxed = heroOf('test_mage');
    const hps = DD.Combat.heroes().map(function (h) { return h.hp; });
    now(g5, 'a2_gargoyle_dive', boxed);
    t.ok(pos(g5) === '5,1' && DD.Combat.heroes().every(function (h, i) { return h.hp === hps[i]; }), 'a boxed-in hero cannot be dived on: no landing, no damage');
    const ctx5 = DD.Targeting.buildCtx(g5, slotOf(g5, 'a2_gargoyle_dive'), { x: boxed.x, y: boxed.y });
    t.ok(DD.getSkill('a2_gargoyle_dive').aiScore(ctx5) < 0, 'and the AI scores that dive as a no-go');
    sanity(t, 'gargoyle');
  });

  // =====================================================================================================
  T.suite('enemies_act2: pixie swarms shrug off single-target hits; glitter dazzles', function (t) {
    quiet({ heroes: [H(1, 4)], enemies: [E(4, 4, 'a2_pixie_swarm')] });
    const p = byDef('a2_pixie_swarm')[0], m = heroOf('test_mage');
    const bolt = m.basic;
    const prev = DD.Combat.preview(m, bolt, p.x, p.y);
    let hp = p.hp;
    t.ok(DD.Combat.useSkill(m, bolt, p.x, p.y), 'the mage bolts the swarm on his turn');
    t.eq(hp - p.hp, 2, 'a single-target hit deals half (4 → 2)');
    t.eq(prev.perUnit[p.id] && prev.perUnit[p.id].dmg, 2, 'and the preview said so');
    const fb = slotOf(m, 'test_fireball');
    const prev2 = DD.Combat.preview(m, fb, p.x, p.y);
    hp = p.hp;
    t.ok(DD.Combat.useSkill(m, fb, p.x, p.y), 'then fireballs it');
    t.eq(hp - p.hp, 6, 'area damage hits in full (5 + 1 passive)');
    t.eq(prev2.perUnit[p.id] && prev2.perUnit[p.id].dmg, 6, 'preview agrees');
    // its turn: glitter from where it hovers (v3.7: r4 in line of sight, move or shoot); a Dazzled hero has 1 less range
    quiet({ w: 10, h: 10, heroes: [H(2, 4), H(2, 5, 'test_rogue')], enemies: [E(6, 4, 'a2_pixie_swarm')] });
    let rec = recorder();
    const px = byDef('a2_pixie_swarm')[0], m2 = heroOf('test_mage'), r0 = DD.Targeting.range(m2, DD.getSkill(m2.basic.id), 1)[1];
    turn(px);
    t.eq(rec.usedBy('a2_pixie_swarm').join(), 'a2_pixie_glitter', 'on its turn: a Fairy Dust-Up');
    t.ok(has(m2, 'dazzled') && has(heroOf('test_rogue'), 'dazzled') && pos(px) === '6,4', 'both heroes glittered, from where it hovers (4 tiles)');
    t.eq(DD.Targeting.range(m2, DD.getSkill(m2.basic.id), 1)[1], r0 - 1, 'a Dazzled hero has 1 less range');
    // 5 tiles off: no glitter after a flight (it flies in, and bites only if it gets next to someone)
    quiet({ w: 10, h: 10, heroes: [H(2, 4), H(2, 5, 'test_rogue')], enemies: [E(7, 4, 'a2_pixie_swarm')] });
    rec = recorder();
    const px2 = byDef('a2_pixie_swarm')[0];
    turn(px2);
    t.ok(rec.usedBy('a2_pixie_swarm').indexOf('a2_pixie_glitter') < 0 && !has(heroOf('test_mage'), 'dazzled'), 'out of reach: no Fairy Dust-Up after it moves (' + rec.usedBy('a2_pixie_swarm').join() + ')');
    t.ok(DD.Act2.singleTarget(DD.getSkill('test_bolt')) && !DD.Act2.singleTarget(DD.getSkill('test_fireball')), 'singleTarget helper');
  });

  // =====================================================================================================
  T.suite('enemies_act2: Mama Owlbear pounces from where she stands and winds up her Stomp (⏳)', function (t) {
    // the real turn flow: two heroes crowd her; on her turn she attacks and rears up for the Stomp
    live({ w: 10, h: 10, heroes: [H(4, 5), H(5, 4, 'test_cleric')], enemies: [E(4, 4, 'a2_mama_owlbear')] });
    let rec = recorder();
    const mama = byDef('a2_mama_owlbear')[0], mage = heroOf('test_mage'), cler = heroOf('test_cleric');
    mage.maxHp = mage.hp = cler.maxHp = cler.hp = 99;
    DD.Combat.endRound();
    const first = rec.usedBy('a2_mama_owlbear');
    t.ok(first.length === 1 && ['a2_mama_maul', 'a2_mama_pounce'].indexOf(first[0]) >= 0, 'her turn: one attack at once (' + first.join() + ')');
    const st = mama.intents[0];
    t.ok(mama.intents.length === 1 && st.windup && st.skillId === 'a2_mama_stomp' && st.turnsLeft === 1, 'two heroes within 2: she winds up the Stomp (⏳, her one announced attack)');
    const w = DD.AI.windups().filter(function (x) { return x.unit === mama; })[0];
    t.ok(w && w.dmg === 13 && w.tiles.length >= 12, 'the wind-up shows 13 on her radius-2 marked tiles');
    t.ok(/start of Mama Owlbear's next turn/.test(DD.AI.describe(mama, st).text), 'and says when it lands');
    // the mage gets clear, the cleric stays: it lands at the start of her next turn
    t.ok(DD.Combat.current() === mage, 'the heroes get their turns first');
    act(function () { DD.Act.teleport(mage, 4, 8); });
    rec.clear();
    const hm = mage.hp, hc = cler.hp;
    DD.Combat.endRound();
    t.eq(rec.dealt('a2_mama_stomp', cler), 13, 'the cleric, still within 2, takes the Stomp (13)');
    t.eq(rec.dealt('a2_mama_stomp', mage), 0, 'the mage got clear');
    t.ok(hc - cler.hp >= 13 && hm >= mage.hp, 'then she takes her normal turn');
    // a Stun interrupts it, and she loses that turn
    live({ w: 10, h: 10, heroes: [H(4, 5), H(5, 4, 'test_cleric')], enemies: [E(4, 4, 'a2_mama_owlbear')] });
    rec = recorder();
    const m2 = byDef('a2_mama_owlbear')[0];
    DD.Combat.heroes().forEach(function (h) { h.maxHp = h.hp = 99; });
    DD.Combat.endRound();
    t.eq(m2.intents.length, 1, 'wound up again');
    act(function () { DD.Act.addStatus(m2, 'stun', { turns: 1 }, heroOf('test_mage')); });
    t.eq(m2.intents.length, 0, 'a Stun interrupts the wind-up at once');
    rec.clear();
    DD.Combat.endRound();
    t.ok(rec.dealt('a2_mama_stomp') === 0 && rec.usedBy('a2_mama_owlbear').length === 0, 'no Stomp, and she loses the turn');
    // the pounce goes off from where she stands (no walk first): 5 tiles away yes, 8 tiles away she only closes in
    quiet({ w: 10, h: 10, heroes: [H(6, 4)], enemies: [E(1, 4, 'a2_mama_owlbear')] });
    rec = recorder();
    const mp = byDef('a2_mama_owlbear')[0], hp = heroOf('test_mage').hp;
    turn(mp);
    t.ok(rec.usedBy('a2_mama_owlbear').join() === 'a2_mama_pounce' && hp - heroOf('test_mage').hp === 11, 'a hero 5 tiles away: Mama\'s Coming (11) beats walking up for a Maul');
    t.eq(dist(mp, heroOf('test_mage')), 3, 'and the hero is knocked back 2');
    // two heroes in a Maul: she walks up and mauls instead
    quiet({ w: 10, h: 10, heroes: [H(6, 4), H(6, 5, 'test_cleric')], enemies: [E(2, 4, 'a2_mama_owlbear')] });
    rec = recorder();
    turn(byDef('a2_mama_owlbear')[0]);
    t.eq(rec.usedBy('a2_mama_owlbear').join(), 'a2_mama_maul', 'two heroes side by side: a Maul for both');
    quiet({ w: 11, h: 11, heroes: [H(9, 4)], enemies: [E(1, 4, 'a2_mama_owlbear')] });
    rec = recorder();
    const mf = byDef('a2_mama_owlbear')[0];
    turn(mf);
    t.ok(rec.used.length === 0 && dist(mf, heroOf('test_mage')) < 8, '8 tiles away: no walk-then-pounce, she closes in');
    // vendetta
    quiet({ w: 10, h: 10, heroes: [H(4, 4), H(4, 5, 'test_cleric')], enemies: [E(3, 4, 'a2_mama_owlbear'), E(7, 7, 'a2_owlbear_cub')] });
    const m3 = byDef('a2_mama_owlbear')[0], killer = heroOf('test_mage'), other = heroOf('test_cleric');
    act(function () { DD.Act.damage(killer, byDef('a2_owlbear_cub')[0], 99); });
    const v = DD.Act.getStatus(m3, 'a2_vendetta');
    t.ok(v && v.source === killer.id && v.turns === 2, 'killing a cub earns a Vendetta from Mama (her next 2 turns)');
    t.ok(/Wizzy McTest/.test(DD.getStatus('a2_vendetta').desc(v)), 'the status names the culprit');
    const hk = killer.hp, ho = other.hp;
    now(m3, 'a2_mama_maul', { x: 4, y: 4 });
    t.eq(hk - killer.hp, 18, 'the killer takes +50% (12 → 18)');
    t.eq(ho - other.hp, 12, 'everyone else the usual 12');
    const ws = DD.AI.windUp(m3, 'a2_mama_stomp', m3, { anchor: 'self', noCooldown: true });
    t.eq(DD.AI.describe(m3, ws).dmg, 20, 'the Stomp wind-up shows what the culprit in it will take (13 → 20)');
    act(function () { DD.Act.teleport(killer, 8, 8); });
    t.eq(DD.AI.describe(m3, ws).dmg, 13, 'culprit out of the red: it shows the base 13');
    m3.intents = [];
    const ctx = DD.Targeting.buildCtx(m3, slotOf(m3, 'a2_mama_maul'), { x: 4, y: 5 });
    act(function () { DD.Act.teleport(killer, 4, 4); });
    const ctx2 = DD.Targeting.buildCtx(m3, slotOf(m3, 'a2_mama_maul'), { x: 4, y: 4 });
    t.ok(DD.getSkill('a2_mama_maul').aiScore(ctx2) === 15 && DD.getSkill('a2_mama_maul').aiScore(ctx) >= 0, 'her AI prefers hitting the culprit');
    sanity(t, 'mama');
  });

  // =====================================================================================================
  T.suite('enemies_act2: Necromancer TA grades, raises the dead and hands out detention', function (t) {
    quiet({ heroes: [H(8, 8)], enemies: [E(4, 1, 'a2_necro_ta')] });
    const ta = byDef('a2_necro_ta')[0];
    act(function () { DD.Act.placeObject(7, 6, 'a2_bone_pile', { data: { timer: 2 } }); });
    const ctx = DD.Targeting.buildCtx(ta, slotOf(ta, 'a2_ta_raise'), { x: 4, y: 3 });
    t.eq(ctx.tiles.length, 2, 'Raise Dead picks 2 tiles');
    now(ta, 'a2_ta_raise', { x: 4, y: 3 });
    t.eq(byDef('a2_skeleton_intern').length, 3, '2 new interns + the pile stands back up');
    t.ok(!tile(7, 6).obj, 'the pile is used up');
    t.ok(byDef('a2_skeleton_intern').every(function (u) { return DD.Combat.joining().some(function (e) { return e.unitId === u.id; }); }), 'they roll initiative and act from the next round');
    // Detention
    quiet({ heroes: [H(5, 5), H(5, 6, 'test_cleric')], enemies: [E(1, 1, 'a2_necro_ta')], objects: [{ x: 6, y: 5, id: 'crate' }] });
    const ta2 = byDef('a2_necro_ta')[0], m = heroOf('test_mage');
    now(ta2, 'a2_ta_detention', m);
    const walls = [[5, 4], [4, 5]].filter(function (p) { return tile(p[0], p[1]).obj && tile(p[0], p[1]).obj.id === 'a2_bone_wall'; });
    t.eq(walls.length, 2, 'bone walls rise on the free tiles around the hero');
    t.ok(tile(6, 5).obj.id === 'crate' && !tile(5, 6).obj, 'occupied tiles keep what they had');
    // playtest text-tone-19: the verb follows the count
    t.ok(DD.Combat.state.log.some(function (l) { return / assigns Detention: 2 bone walls rise\.$/.test(l.text); }), 'the log says "2 bone walls rise"');
    const reach = DD.Combat.reachable(m);
    t.ok(!reach.has('5,4') && !reach.has('4,5'), 'walls block movement');
    t.ok(!DD.Grid.los(m, { x: 5, y: 1 }), 'and line of sight');
    const smash = DD.Combat.interactions(m).filter(function (o) { return o.kind === 'smash' && o.x === 5 && o.y === 4; })[0];
    t.ok(smash && DD.Combat.interact(m, 5, 4) && !tile(5, 4).obj, 'one Smash breaks a wall');
    DD.Combat.endRound();
    t.ok(tile(4, 5).obj && tile(4, 5).obj.id === 'a2_bone_wall', 'the other wall lasts through the next round');
    DD.Combat.endRound();
    t.ok(!tile(4, 5).obj || tile(4, 5).obj.id !== 'a2_bone_wall', 'then crumbles (rounds, not turns)');
    // text-tone-19, singular: a hero in a corner next to a crate leaves room for one wall ("1 bone wall rises", not "rise")
    quiet({ heroes: [H(0, 0)], enemies: [E(4, 4, 'a2_necro_ta')], objects: [{ x: 1, y: 0, id: 'crate' }] });
    now(byDef('a2_necro_ta')[0], 'a2_ta_detention', heroOf('test_mage'));
    t.ok(DD.Combat.state.log.some(function (l) { return / assigns Detention: 1 bone wall rises\.$/.test(l.text); }), 'the log says "1 bone wall rises"');
    // his turn, one thing (v2): Raise Dead when there are piles (or fewer than 2 interns) ...
    quiet({ w: 11, h: 11, heroes: [H(5, 8), H(2, 9, 'test_cleric')], enemies: [E(5, 2, 'a2_necro_ta'), E(9, 1, 'a2_skeleton_intern'), E(9, 2, 'a2_skeleton_intern')] });
    let rec = recorder();
    const ta3 = byDef('a2_necro_ta')[0];
    let hps = DD.Combat.heroes().map(function (h) { return h.hp; });
    act(function () { DD.Act.placeObject(8, 2, 'a2_bone_pile', { data: { timer: 2 } }); });
    turn(ta3);
    t.eq(rec.usedBy('a2_necro_ta').join(), 'a2_ta_raise', 'with a pile on the map: Raise Dead, and only that');
    t.ok(byDef('a2_skeleton_intern').length === 5 && ta3.intents.length === 0, '2 new interns + the pile, at once, nothing telegraphed');
    t.ok(DD.Combat.heroes().every(function (h, i) { return h.hp === hps[i] && !has(h, 'vulnerable'); }), 'no Red Pen on a raising turn');
    // ... else Detention on a hero within 3 (instead of the Red Pen) ...
    quiet({ w: 11, h: 11, heroes: [H(5, 4), H(2, 9, 'test_cleric')], enemies: [E(5, 2, 'a2_necro_ta'), E(9, 1, 'a2_skeleton_intern'), E(9, 2, 'a2_skeleton_intern')] });
    rec = recorder();
    hps = DD.Combat.heroes().map(function (h) { return h.hp; });
    turn(byDef('a2_necro_ta')[0]);
    t.eq(rec.usedBy('a2_necro_ta').join(), 'a2_ta_detention', 'a hero 2 tiles away: Detention, and only that');
    t.ok(DD.Combat.heroes().every(function (h, i) { return h.hp === hps[i]; }), 'Detention deals no damage');
    // ... else the Red Pen, from where he stands (v3.7: r5, move or shoot)
    quiet({ w: 11, h: 11, heroes: [H(5, 7), H(2, 9, 'test_cleric')], enemies: [E(5, 2, 'a2_necro_ta'), E(9, 1, 'a2_skeleton_intern'), E(9, 2, 'a2_skeleton_intern')] });
    rec = recorder();
    hps = DD.Combat.heroes().map(function (h) { return h.hp; });
    const ta5 = byDef('a2_necro_ta')[0];
    turn(ta5);
    const graded = DD.Combat.heroes().filter(function (h, i) { return hps[i] - h.hp === 11 && has(h, 'vulnerable'); });
    t.eq(rec.usedBy('a2_necro_ta').join(), 'a2_ta_redpen', 'interns standing, nobody close: the Red Pen');
    t.ok(graded.length === 1 && dist(ta5, graded[0]) === 5 && pos(ta5) === '5,2', 'one hero graded (11 + Vulnerable) 5 tiles away, without moving');
    // nobody within 5: he walks closer (keeping 3 tiles away) and grades nobody that turn
    quiet({ w: 11, h: 11, heroes: [H(5, 9), H(1, 10, 'test_cleric')], enemies: [E(5, 2, 'a2_necro_ta'), E(9, 1, 'a2_skeleton_intern'), E(9, 2, 'a2_skeleton_intern')] });
    rec = recorder();
    hps = DD.Combat.heroes().map(function (h) { return h.hp; });
    const ta6 = byDef('a2_necro_ta')[0];
    turn(ta6);
    t.ok(rec.usedBy('a2_necro_ta').length === 0 && DD.Combat.heroes().every(function (h, i) { return h.hp === hps[i]; }), 'nobody within 5: no Red Pen after a walk');
    t.ok(ta6.y > 2, 'he walks closer instead (' + pos(ta6) + ')');
    sanity(t, 'ta');
  });

  // =====================================================================================================
  T.suite('enemies_act2: Flesh Golem Gary loves lightning, throws coworkers, gets angry', function (t) {
    quiet({ heroes: [H(1, 4, 'test_mage', { skills: ['test_chain_zap'] })], enemies: [E(4, 4, 'a2_gary')] });
    const gary = byDef('a2_gary')[0], m = heroOf('test_mage');
    gary.hp = 60;
    const zap = slotOf(m, 'test_chain_zap');
    const prev = DD.Combat.preview(m, zap, gary.x, gary.y);
    t.ok(DD.Combat.useSkill(m, zap, gary.x, gary.y), 'the mage zaps Gary');
    t.eq(gary.hp, 66, 'lightning heals him instead (5 + 1 passive)');
    t.eq(prev.perUnit[gary.id] && prev.perUnit[gary.id].heal, 6, 'and the preview shows the heal');
    // throwing a coworker
    quiet({ heroes: [H(6, 4), H(6, 5, 'test_cleric')], enemies: [E(2, 4, 'a2_gary'), E(2, 5, 'a2_zombie_unpaid')] });
    const g2 = byDef('a2_gary')[0], z = byDef('a2_zombie_unpaid')[0];
    const hp = [heroOf('test_mage').hp, heroOf('test_cleric').hp];
    now(g2, 'a2_gary_throw', { x: 6, y: 4 });
    t.ok(hp[0] - heroOf('test_mage').hp === 11 && hp[1] - heroOf('test_cleric').hp === 11, 'Gary Throw deals 11 around the target tile');
    t.eq(pos(z), '6,3', 'the zombie lands on the first free tile of the area');
    t.eq(z.hp, z.maxHp, 'unhurt (and not consulted)');
    t.eq(DD.Act2.throwableAlly(g2), null, 'nobody left to throw');
    // GARY ANGRY (v2: Inspired for good, still one attack a turn)
    quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, 'a2_gary')] });
    const g3 = byDef('a2_gary')[0];
    act(function () { DD.Act.damage(heroOf('test_mage'), g3, 40); });
    t.ok(!g3.data.angry, 'not angry yet');
    act(function () { DD.Act.damage(heroOf('test_mage'), g3, 20); });
    t.ok(g3.data.angry && has(g3, 'inspired') && DD.Act.getStatus(g3, 'inspired').turns === -1, 'below half HP: GARY ANGRY (Inspired for good)');
    // his turn: next to a hero he clobbers; from afar he throws; angry, still one attack
    quiet({ w: 10, h: 10, heroes: [H(6, 5), H(5, 8, 'test_cleric')], enemies: [E(5, 5, 'a2_gary'), E(4, 5, 'a2_zombie_unpaid')] });
    let rec = recorder();
    const g4 = byDef('a2_gary')[0];
    turn(g4);
    t.eq(rec.usedBy('a2_gary').join(), 'a2_gary_clobber', 'a hero next to him: Clobber');
    // v3.7: from afar, the throw is a wind-up from where he stands (the landing tiles glow); it lands at his next turn start
    quiet({ w: 10, h: 10, heroes: [H(8, 5)], enemies: [E(2, 5, 'a2_gary'), E(1, 5, 'a2_zombie_unpaid')] });
    rec = recorder();
    const g5 = byDef('a2_gary')[0], z5 = byDef('a2_zombie_unpaid')[0], m5 = heroOf('test_mage'), h5 = m5.hp;
    turn(g5);
    t.ok(rec.usedBy('a2_gary').length === 0 && h5 === m5.hp && pos(g5) === '2,5', 'a hero 6 tiles away: nothing at once, and no walk');
    t.ok(g5.intents.length === 1 && g5.intents[0].skillId === 'a2_gary_throw' && g5.intents[0].windup, 'he winds up a Gary Throw (⏳)');
    const gw = DD.AI.windups().filter(function (x) { return x.unit === g5; })[0];
    t.ok(gw && gw.dmg === 11 && gw.tiles.some(function (p) { return p.x === 8 && p.y === 5; }) && gw.tiles.length >= 4, 'the hero\'s tile and the ones next to it glow with an 11');
    land(g5);
    t.ok(h5 - m5.hp === 11 && dist(z5, m5) <= 1, 'it lands (the hero stayed): the coworker flies (11) and lands next to the hero');
    quiet({ w: 10, h: 10, heroes: [H(6, 5), H(5, 8, 'test_cleric')], enemies: [E(5, 5, 'a2_gary'), E(4, 5, 'a2_zombie_unpaid')] });
    rec = recorder();
    const g6 = byDef('a2_gary')[0];
    g6.data.angry = true;
    act(function () { DD.Act.addStatus(g6, 'inspired', { turns: -1 }, g6); });
    const hm = heroOf('test_mage').hp;
    turn(g6);
    t.ok(rec.usedBy('a2_gary').length === 1 && hm - heroOf('test_mage').hp === 16, 'an angry Gary still attacks once a turn, Inspired (13 → 16)');
    // the coils keep him topped up
    quiet({ heroes: [H(8, 8)], enemies: [E(4, 4, 'a2_tesla_coil'), E(4, 6, 'a2_gary')] });
    const g7 = byDef('a2_gary')[0], coil = byDef('a2_tesla_coil')[0];
    g7.hp = 50;
    turn(coil);
    t.eq(g7.hp, 55, 'a coil arcs into Gary on its turn when he is the nearest: +5');
    sanity(t, 'gary');
  });

  // =====================================================================================================
  T.suite('enemies_act2: tesla coils arc at the nearest unit or overcharge', function (t) {
    quiet({ heroes: [H(4, 6)], enemies: [E(4, 4, 'a2_tesla_coil'), E(4, 1, 'a2_gary')] });
    const coil = byDef('a2_tesla_coil')[0];
    t.eq(DD.Act2.arcTarget(coil).defId, 'test_mage', 'the nearest unit wins (hero at 2 vs Gary at 3)');
    quiet({ heroes: [H(4, 6)], enemies: [E(4, 4, 'a2_tesla_coil'), E(2, 4, 'a2_gary')] });
    t.eq(DD.Act2.arcTarget(byDef('a2_tesla_coil')[0]).defId, 'a2_gary', 'ties go to Gary');
    quiet({ heroes: [H(4, 7)], enemies: [E(4, 4, 'a2_tesla_coil'), E(4, 5, 'a2_wisp'), E(5, 4, 'a2_tesla_coil')] });
    t.eq(DD.Act2.arcTarget(byDef('a2_tesla_coil')[0]).defId, 'test_mage', 'lightning-immune neighbours (a wisp, another coil) are skipped for the hero 3 tiles away');
    quiet({ heroes: [H(4, 6), H(5, 4, 'test_cleric')], enemies: [E(4, 4, 'a2_tesla_coil')] });
    const c2 = byDef('a2_tesla_coil')[0];
    act(function () { DD.Act.addStatus(c2, 'taunt', { turns: 1 }, heroOf('test_mage')); });
    t.eq(DD.Act2.arcTarget(c2).defId, 'test_mage', 'a taunted coil arcs at the taunter');
    const hc = heroOf('test_mage').hp;
    turn(c2);
    t.eq(hc - heroOf('test_mage').hp, 5, 'and does, on its turn');
    quiet({ heroes: [H(8, 8)], enemies: [E(1, 1, 'a2_tesla_coil')] });
    const rec = recorder();
    const c3 = byDef('a2_tesla_coil')[0];
    turn(c3);
    t.ok(rec.usedBy('a2_tesla_coil').join() === 'a2_coil_overcharge' && has(c3, 'empowered'), 'nobody in reach: it overcharges (Empowered)');
    act(function () { DD.Act.teleport(heroOf('test_mage'), 1, 3); });
    const hp = heroOf('test_mage').hp;
    turn(c3);
    t.eq(hp - heroOf('test_mage').hp, 8, 'its next arc deals 8 (5 +50%)');
    t.ok(!has(c3, 'empowered'), 'the charge is spent');
    t.eq(c3.mov, 0, 'coils never move');
    act(function () { DD.Act.push(heroOf('test_mage'), c3, { x: 1, y: 0 }, 2); });
    t.eq(pos(c3), '1,1', 'and cannot be pushed');
  });

  // =====================================================================================================
  T.suite('enemies_act2: every enemy takes a sensible turn (its gimmick, at once)', function (t) {
    const CASES = [
      { id: 'a2_skeleton_intern', cfg: { heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_skeleton_intern')] }, skill: 'a2_intern_papercut',
        check: function (e, h, d) { return d === 5 && has(h, 'bleed') && dist(e, h) === 1; }, what: 'walks up and Paper Cuts (5 + Bleed)' },
      { id: 'a2_zombie_unpaid', cfg: { heroes: [H(7, 4)], enemies: [E(1, 4, 'a2_zombie_unpaid')] }, skill: 'a2_zombie_grab',
        check: function (e, h) { return has(h, 'root') && dist(e, h) === 1; }, what: 'walks into line and yanks the hero next to it, Rooted' },
      { id: 'a2_brunch_cultist', cfg: { heroes: [H(1, 8)], enemies: [E(5, 2, 'a2_brunch_cultist'), E(6, 3, 'a2_zombie_unpaid')] }, skill: 'a2_cultist_mimosa',
        setup: function () { byDef('a2_zombie_unpaid')[0].hp = 10; }, check: function () { return byDef('a2_zombie_unpaid')[0].hp === 18; }, what: 'pours a hurt friend a Mimosa' },
      { id: 'a2_hollandaise', cfg: { heroes: [H(5, 4)], enemies: [E(3, 4, 'a2_hollandaise')] }, skill: 'a2_hollandaise_slap',
        check: function (e, h, d) { return d === 5; }, what: 'oozes up and slaps (5)' },
      { id: 'a2_wisp', cfg: { heroes: [H(3, 6)], enemies: [E(1, 1, 'a2_wisp')], terrain: function (tl) { if (tl.x === 3 && tl.y === 3) tl.t = 'pit'; } }, skill: 'a2_wisp_lure',
        setup: function () { DD.Act.teleport(byDef('a2_wisp')[0], 3, 3); },   // units never spawn over a pit
        check: function (e, h, d) { return d === Math.ceil(h.maxHp * 0.25) && pos(e) === '3,6'; }, what: 'Lures the hero into the pit it hovers over' },
      { id: 'a2_owlbear_cub', cfg: { heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_owlbear_cub')] }, skill: 'a2_cub_charge',
        check: function (e, h, d) { return d === 8; }, what: 'charges down its line (8)' },
      { id: 'a2_banshee', cfg: { heroes: [H(3, 4)], enemies: [E(5, 4, 'a2_banshee')] }, skill: 'a2_banshee_scream',
        check: function (e, h, d) { return d === 6 && has(h, 'stun'); }, what: 'screams at the hero in her cone (6 + Stun)' },
      { id: 'a2_gargoyle', cfg: { heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_gargoyle')] }, skill: 'a2_gargoyle_dive', also: 'a2_gargoyle_stone',
        check: function (e, h, d) { return d === 8 && has(e, 'a2_stoneform'); }, what: 'dives (8), then turns to stone' },
      { id: 'a2_pixie_swarm', cfg: { heroes: [H(2, 4)], enemies: [E(6, 4, 'a2_pixie_swarm')] }, skill: 'a2_pixie_glitter',
        check: function (e, h, d) { return d === 5 && has(h, 'dazzled') && pos(e) === '6,4'; }, what: 'throws a Fairy Dust-Up (5 + Dazzle) from where it hovers' },
      // v3.7 (plan §2.1): the two new kinds
      { id: 'a2_tenured_mummy', cfg: { heroes: [H(5, 4)], enemies: [E(3, 4, 'a2_tenured_mummy')] }, skill: 'a2_mummy_tape',
        check: function (e, h, d) { return d === 3 && has(h, 'root'); }, what: 'ties the hero 2 tiles away up in committee (3 + Root)' },
      { id: 'a2_hall_monitor', cfg: { heroes: [H(5, 4)], enemies: [E(2, 4, 'a2_hall_monitor')] }, skill: 'a2_monitor_charge',
        check: function (e, h, d) { return d === 8 && has(h, 'slow') && dist(e, h) === 1; }, what: 'charges down its line (8) and knocks the hero down (Slowed)' },
      { id: 'a2_mama_owlbear', cfg: { heroes: [H(4, 5, 'test_mage', { hp: 60 }), H(5, 4, 'test_cleric')], enemies: [E(4, 4, 'a2_mama_owlbear')] }, skill: null,
        check: function (e) { return e.intents.length === 1 && e.intents[0].windup && e.intents[0].skillId === 'a2_mama_stomp'; }, what: 'mauls or pounces, then winds up the Stomp' },
      { id: 'a2_necro_ta', cfg: { w: 11, h: 11, heroes: [H(5, 8)], enemies: [E(5, 2, 'a2_necro_ta')] }, skill: 'a2_ta_raise',
        check: function (e, h, d) { return d === 0 && byDef('a2_skeleton_intern').length === 2; }, what: 'with no interns, raises 2 (and does nothing else)' },
      { id: 'a2_gary', cfg: { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_gary')] }, skill: 'a2_gary_clobber',
        check: function (e, h, d) { return d === 13 && dist(e, h) === 3; }, what: 'Clobbers (13) and knocks the hero back' },
      { id: 'a2_tesla_coil', cfg: { heroes: [H(4, 7)], enemies: [E(4, 4, 'a2_tesla_coil')] }, skill: 'a2_coil_arc',
        check: function (e, h, d) { return d === 5; }, what: 'arcs into the hero 3 tiles away (5)' },
    ];
    t.eq(CASES.map(function (c) { return c.id; }).sort().join(), ENEMIES.slice().sort().join(), 'a case for every act 2 enemy');
    CASES.forEach(function (c) {
      quiet(Object.assign({ w: 10, h: 10 }, c.cfg));
      const rec = recorder();
      if (c.setup) c.setup();
      const e = byDef(c.id)[0], h = DD.Combat.heroes()[0], hp = h.hp;
      const acted = turn(e);
      const used = rec.usedBy(c.id);
      t.ok(acted, c.id + ': takes its turn');
      if (c.skill) t.eq(used[0], c.skill, c.id + ' ' + c.what + ' (used ' + used.join() + ')');
      if (c.also) t.ok(used.indexOf(c.also) > 0, c.id + ' also uses ' + c.also);
      if (!c.skill) t.ok(used.length === 1 && ['a2_mama_maul', 'a2_mama_pounce'].indexOf(used[0]) >= 0, c.id + ': one attack (' + used.join() + ')');
      t.ok(c.check(e, h, hp - h.hp), c.id + ' ' + c.what);
      t.ok(c.id === 'a2_mama_owlbear' || e.intents.length === 0, c.id + ': nothing left pending (no telegraph)');
      t.ok(used.length <= 2, c.id + ': at most two skills in one turn (' + used.length + ')');
      sanity(t, c.id);
    });
  });

  // =====================================================================================================
  // v2 reach-aware targeting (DESIGN §8 "Targeting"): brutes stick to the hero next to them, ranged and summoners keep
  // their distance (a melee hero next to them pins them), only the wisp and the gargoyle dive the weakest hero
  const STYLE = { a2_skeleton_intern: 'melee', a2_zombie_unpaid: 'melee', a2_hollandaise: 'melee', a2_owlbear_cub: 'melee', a2_mama_owlbear: 'melee',
    a2_gary: 'melee', a2_brunch_cultist: 'support', a2_banshee: 'ranged', a2_pixie_swarm: 'ranged', a2_tesla_coil: 'ranged', a2_necro_ta: 'summoner',
    a2_wisp: 'skirmisher', a2_gargoyle: 'assassin', a2_tenured_mummy: 'melee', a2_hall_monitor: 'melee' };
  // what the inspect panel's passive line says about it
  const SAYS = { melee: /sticks to that one/, support: /stays near its friends, out of melee/, ranged: /keeps (its|her) distance|Never moves/,
    summoner: /keeping his distance/, skirmisher: /^Sneaky: .*weakest/, assassin: /^Sneaky: .*weakest/ };
  T.suite('enemies_act2: targeting — brutes stick, divers dive, ranged keep their distance (v2)', function (t) {
    t.eq(Object.keys(STYLE).sort().join(), ENEMIES.slice().sort().join(), 'a targeting style for every act 2 enemy');
    ENEMIES.forEach(function (id) {
      quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, id)] });
      const e = byDef(id)[0], st = DD.AI.styleOf(e);
      t.eq(st.style, STYLE[id], id + ' targets as a ' + STYLE[id]);
      t.eq(DD.AI.isDiver(e), STYLE[id] === 'skirmisher' || STYLE[id] === 'assassin', id + (DD.AI.isDiver(e) ? ' dives the weakest hero' : ' does not dive the weakest hero'));
      const pd = DD.resolve(DD.getEnemy(id).passive.desc, null, null, '');   // a desc may be (unit) => string
      t.ok(SAYS[STYLE[id]].test(pd), id + ' says how it picks its target: ' + pd);
    });
    // a brute next to the knight bites the knight, though a 5-HP mage is one step away (that step provokes the knight).
    // (the mage is listed first: her turn, so the knight has no round-1 fixture Block)
    function zombieCase(spent) {
      quiet({ heroes: [H(5, 6, 'test_mage', { hp: 5 }), H(4, 4, 'test_knight')], enemies: [E(5, 4, 'a2_zombie_unpaid')] });
      const k = heroOf('test_knight'), m = heroOf('test_mage'), z = byDef('a2_zombie_unpaid')[0];
      if (spent) k.oppRound = DD.Combat.state.round;
      const rec = recorder(), hk = k.hp;
      turn(z);
      return { k: k, m: m, z: z, rec: rec, knightLost: hk - k.hp };
    }
    let c = zombieCase(false);
    t.eq(c.rec.usedBy('a2_zombie_unpaid').join(), 'a2_zombie_overtime', 'the engaged zombie bites');
    t.ok(c.knightLost === 6 && !c.m.downed && pos(c.z) === '5,4', 'the knight it stands next to (7 − 1 armor), not the 5-HP mage a step away');
    c = zombieCase(true);
    t.ok(c.m.downed && c.knightLost === 0, 'with the knight\'s attack of opportunity spent, nothing pins it: the sure kill tempts it (the mage is down)');
    // a diver ignores the knight next to it and swoops on the wounded mage (a brute's pick from there: the knight)
    quiet({ w: 10, h: 10, heroes: [H(4, 4, 'test_knight'), H(3, 8, 'test_mage')], enemies: [E(3, 4, 'a2_gargoyle')] });
    const g = byDef('a2_gargoyle')[0], gk = heroOf('test_knight'), gm = heroOf('test_mage');
    gm.hp = Math.round(gm.maxHp / 2);
    const brute = DD.AI.bestAttack(g, { skills: ['a2_gargoyle_dive'], noMove: true, style: 'melee' });
    t.ok(brute && key(brute.target) === pos(gk), 'a brute in the gargoyle\'s spot would hit the knight next to it');
    let rec = recorder();
    const kh = gk.hp, mh = gm.hp;
    turn(g);
    t.ok(rec.usedBy('a2_gargoyle').join() === 'a2_gargoyle_dive,a2_gargoyle_stone' && mh - gm.hp === 8 && gk.hp === kh, 'the gargoyle dives on the wounded mage (8), the knight is untouched');
    t.eq(dist(g, gm), 1, 'and lands next to her (a leap)');
    // the wisp: picks on the wounded, zaps from 3+ tiles away, and blinking off the knight's elbow provokes nothing
    quiet({ w: 11, h: 11, heroes: [H(4, 4, 'test_knight'), H(4, 8, 'test_mage'), H(8, 8, 'test_cleric')], enemies: [E(5, 4, 'a2_wisp')] });
    const w = byDef('a2_wisp')[0], wm = heroOf('test_mage'), wk = heroOf('test_knight'), wc = heroOf('test_cleric');
    wm.hp = 10;
    t.ok(w.flags.noProvoke && DD.Act.opportunityOf(wk, w) === null, 'the wisp never provokes (it teleports): the knight next to it gets no attack of opportunity');
    const bruteW = DD.AI.bestAttack(w, { skills: ['a2_wisp_zap'], noMove: true, style: 'melee' });
    t.ok(bruteW && key(bruteW.target) === pos(wk), 'a brute in its spot would zap the knight next to it');
    rec = recorder();
    let aoo = 0;
    const off = DD.Events.on('opportunity:attack', function () { aoo++; });
    const hp3 = [wk.hp, wm.hp, wc.hp];
    try { turn(w); } finally { off(); }
    t.ok(w.intents.length === 1 && w.intents[0].skillId === 'a2_wisp_zap', 'the wisp winds up a zap (v3.7)');
    const wt = DD.AI.intentTiles(w, w.intents[0]);
    t.ok(wt.length && wt[0].x === wm.x && wt[0].y === wm.y && !wt.some(function (p) { return p.x === wk.x && p.y === wk.y; }), 'on the wounded mage\'s tile, not the healthy knight next to it');
    land(w);
    t.ok(hp3[1] - wm.hp === 6 && wk.hp === hp3[0] && wc.hp === hp3[2], 'it lands on the mage (6), nobody else');
    t.ok(aoo === 0 && wk.oppRound !== DD.Combat.state.round, 'it blinked away from the knight without an attack of opportunity');
    t.ok(DD.Combat.heroes().every(function (h) { return dist(w, h) >= 3; }), 'and hovers 3+ tiles from every hero (' + pos(w) + ')');
    // ranged: a melee hero next to the banshee pins her (floating off would provoke), until his reaction is spent
    function bansheeCase(spent) {
      quiet({ w: 10, h: 10, heroes: [H(4, 4, 'test_knight'), H(1, 8, 'test_mage')], enemies: [E(5, 4, 'a2_banshee')] });
      const k = heroOf('test_knight'), b = byDef('a2_banshee')[0];
      slotOf(b, 'a2_banshee_scream').cd = 2;
      if (spent) k.oppRound = DD.Combat.state.round;
      const r = recorder();
      turn(b);
      return { b: b, k: k, rec: r };
    }
    let bc = bansheeCase(false);
    t.ok(bc.rec.usedBy('a2_banshee').join() === 'a2_banshee_review' && pos(bc.b) === '5,4' && has(bc.k, 'weak'), 'pinned by the knight, the banshee stays put and reviews him');
    bc = bansheeCase(true);
    t.ok(bc.rec.usedBy('a2_banshee').join() === 'a2_banshee_review' && pos(bc.b) === '5,4' && has(bc.k, 'weak'), 'unpinned, she still reviews the knight from where she floats (v3.7: a float would cost the review)');
    // the TA with nothing to cast stays pinned too (walks price attacks of opportunity: closeIn)
    function taCase(spent) {
      quiet({ w: 10, h: 10, heroes: [H(3, 4, 'test_knight')], enemies: [E(4, 4, 'a2_necro_ta')] });
      const k = heroOf('test_knight'), ta = byDef('a2_necro_ta')[0];
      ['a2_ta_redpen', 'a2_ta_raise', 'a2_ta_detention'].forEach(function (id) { slotOf(ta, id).cd = 2; });
      if (spent) k.oppRound = DD.Combat.state.round;
      const hp = ta.hp;
      turn(ta);
      return { ta: ta, k: k, lost: hp - ta.hp };
    }
    let tc = taCase(false);
    t.ok(pos(tc.ta) === '4,4' && tc.lost === 0, 'a TA next to the knight with every spell cooling down stays put (stepping off would cost him a slash)');
    tc = taCase(true);
    t.ok(dist(tc.ta, tc.k) >= 3 && tc.lost === 0, 'with the knight\'s reaction spent he backs off to keep his distance (' + pos(tc.ta) + ')');
    // a downed hero plugging the short way through a wall: the zombie walks round by the other gap (the default
    // approach alone parks in front of the plug: its distance field ignores units)
    quiet({ w: 11, h: 7, heroes: [H(8, 3), H(5, 1, 'test_cleric')], enemies: [E(3, 1, 'a2_zombie_unpaid')],
      terrain: function (tl) { if (tl.x === 5 && tl.y !== 1 && tl.y !== 5) tl.t = 'wall'; } });
    const plug = heroOf('test_cleric'), zw = byDef('a2_zombie_unpaid')[0];
    act(function () { DD.Act.damage(null, plug, 999); });
    rec = recorder();
    const trail = [];
    for (let i = 0; i < 6 && !rec.usedBy('a2_zombie_unpaid').length; i++) { turn(zw); trail.push(pos(zw)); }
    t.ok(plug.downed && rec.usedBy('a2_zombie_unpaid').length > 0, 'it gets to the mage by the long way round (' + trail.join(' → ') + ')');
    t.ok(trail.some(function (p) { return p === '5,5' || +p.split(',')[0] > 5; }), 'through the far gap');
    sanity(t, 'targeting');
  });

  // =====================================================================================================
  T.suite('enemies_act2: attacks of opportunity — who strikes with what, and what never provokes (v2)', function (t) {
    // each enemy's attack of opportunity is its first ready melee skill (its basic attack); ranged ones make none
    const AOO = { a2_skeleton_intern: 'a2_intern_papercut', a2_zombie_unpaid: 'a2_zombie_overtime', a2_hollandaise: 'a2_hollandaise_slap',
      a2_owlbear_cub: 'a2_cub_nibble', a2_pixie_swarm: 'a2_pixie_bite', a2_mama_owlbear: 'a2_mama_maul', a2_gary: 'a2_gary_clobber',
      a2_brunch_cultist: null, a2_wisp: null, a2_banshee: null, a2_gargoyle: null, a2_necro_ta: null, a2_tesla_coil: null,
      a2_tenured_mummy: 'a2_mummy_syllabus', a2_hall_monitor: 'a2_monitor_pass' };
    t.eq(Object.keys(AOO).sort().join(), ENEMIES.slice().sort().join(), 'a case for every act 2 enemy');
    ENEMIES.forEach(function (id) {
      quiet({ heroes: [H(1, 1)], enemies: [E(6, 6, id)] });
      const sl = DD.Act.opportunitySlot(byDef(id)[0]);
      t.eq(sl ? sl.id : null, AOO[id], id + ' strikes walkers with ' + (AOO[id] || 'nothing'));
    });
    t.eq(DD.getEnemy('a2_owlbear_cub').skills[0], 'a2_cub_nibble', 'the cub lists its Nibble first (its charge would be an 8 + push reaction)');
    // a hero walking away from a zombie gets bitten; from Gary, clobbered and knocked back (the walk ends there)
    quiet({ w: 10, h: 10, heroes: [H(4, 4, 'test_knight')], enemies: [E(5, 4, 'a2_zombie_unpaid')] });
    const k = heroOf('test_knight'), z = byDef('a2_zombie_unpaid')[0];
    k.block = 0;   // the fixture knight's round-1 Block
    const prov = DD.Combat.provokes(k, 1, 4);
    t.ok(prov.length === 1 && prov[0].unitId === z.id && prov[0].skillId === 'a2_zombie_overtime' && prov[0].dmg === 6, 'the move preview: "provokes 1", the zombie\'s bite for 6');
    let hk = k.hp;
    t.ok(DD.Combat.move(k, 1, 4) && hk - k.hp === 6 && pos(k) === '1,4', 'walking off: bitten for 6 on the way out, then on its way');
    t.eq(z.oppRound, DD.Combat.state.round, 'the zombie\'s reaction is spent for the round');
    quiet({ w: 10, h: 10, heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_gary')] });
    const m = heroOf('test_mage'), hm = m.hp;
    t.ok(DD.Combat.move(m, 8, 4) && hm - m.hp === 13 && pos(m) === '7,4', 'walking away from Gary: Clobber (13) knocks the mage 2 tiles on, and the walk ends there');
    // Mama's Maul as a reaction hits the walker only (not the 3 tiles of her row)
    quiet({ w: 10, h: 10, heroes: [H(5, 4, 'test_knight'), H(4, 5)], enemies: [E(4, 4, 'a2_mama_owlbear')] });
    const mk = heroOf('test_knight'), mm = heroOf('test_mage'), hh = [mk.hp, mm.hp];
    DD.Combat.giveTurnTo(mm);
    t.ok(DD.Combat.move(mm, 4, 8) && hh[1] - mm.hp === 12 && mk.hp === hh[0], 'leaving Mama: the walker takes her Maul (12), the knight beside it nothing');
    // enemies walking away from a melee hero provoke it, on their own turn
    quiet({ w: 10, h: 10, heroes: [H(4, 4, 'test_knight')], enemies: [E(5, 4, 'a2_skeleton_intern')] });
    const ki = heroOf('test_knight'), it = byDef('a2_skeleton_intern')[0], hi = it.hp;
    act(function () { DD.AI.moveTo(it, 8, 4); });
    t.ok(hi - it.hp === 5 && ki.oppRound === DD.Combat.state.round, 'an intern walking off the knight eats his slash (5)');
    // leaps, charges, pulls and throws never provoke
    function noAoo(label, cfg, fn) {
      quiet(Object.assign({ w: 10, h: 10 }, cfg));
      let n = 0;
      const off = DD.Events.on('opportunity:attack', function () { n++; });
      const hps = DD.Combat.state.units.map(function (u) { return u.hp; });
      try { act(fn); } finally { off(); }
      t.eq(n, 0, label + ': no attack of opportunity');
      return hps;
    }
    noAoo('the cub charges off the knight\'s elbow', { heroes: [H(4, 3, 'test_knight'), H(8, 4)], enemies: [E(4, 4, 'a2_owlbear_cub')] }, function () {
      DD.AI.useNow(byDef('a2_owlbear_cub')[0], 'a2_cub_charge', { x: 5, y: 4 }, {});
    });
    t.ok(pos(byDef('a2_owlbear_cub')[0]) === '7,4' && heroOf('test_mage').hp < heroOf('test_mage').maxHp, 'the charge landed (a dash)');
    noAoo('Mama pounces away from the knight', { heroes: [H(4, 3, 'test_knight'), H(8, 4)], enemies: [E(4, 4, 'a2_mama_owlbear')] }, function () {
      DD.AI.useNow(byDef('a2_mama_owlbear')[0], 'a2_mama_pounce', heroOf('test_mage'), {});
    });
    t.eq(dist(byDef('a2_mama_owlbear')[0], { x: 7, y: 4 }), 0, 'she landed next to the mage (a leap)');
    noAoo('the gargoyle dives away from the knight', { heroes: [H(4, 3, 'test_knight'), H(8, 4)], enemies: [E(4, 4, 'a2_gargoyle')] }, function () {
      DD.AI.useNow(byDef('a2_gargoyle')[0], 'a2_gargoyle_dive', heroOf('test_mage'), {});
    });
    noAoo('Grabby Hands pulls the mage off an intern', { heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_zombie_unpaid'), E(5, 5, 'a2_skeleton_intern')] }, function () {
      DD.AI.useNow(byDef('a2_zombie_unpaid')[0], 'a2_zombie_grab', heroOf('test_mage'), {});
    });
    t.ok(pos(heroOf('test_mage')) === '2,4' && heroOf('test_mage').hp === heroOf('test_mage').maxHp, 'yanked next to the zombie, unbitten by the intern she left');
    noAoo('Gary throws a zombie off the knight', { heroes: [H(2, 6, 'test_knight'), H(7, 4)], enemies: [E(2, 4, 'a2_gary'), E(2, 5, 'a2_zombie_unpaid')] }, function () {
      DD.AI.useNow(byDef('a2_gary')[0], 'a2_gary_throw', { x: 7, y: 4 }, {});
    });
    t.ok(dist(byDef('a2_zombie_unpaid')[0], heroOf('test_mage')) <= 1, 'the thrown zombie lands by the mage');
    // a hero walking off a ranged enemy is not struck
    const hps = noAoo('the mage walks off the TA and the banshee', { heroes: [H(5, 4)], enemies: [E(4, 4, 'a2_necro_ta'), E(5, 5, 'a2_banshee')] }, function () {
      DD.Combat.move(heroOf('test_mage'), 8, 3);
    });
    t.ok(pos(heroOf('test_mage')) === '8,3' && DD.Combat.state.units.every(function (u, i) { return u.hp === hps[i]; }), 'and walks away unharmed');
    sanity(t, 'aoo');
  });

  // =====================================================================================================
  // review (v2): DD.AI scores a friend standing in an area as friendly fire, also for areas that only hurt foes, so the
  // banshee, Gary, the pixies and the gargoyle skipped their gimmick whenever a coworker was fighting their target;
  // zombies grabbed heroes through their own coworkers (a bonk for both, no bite); Raise Dead put its second intern
  // 4-5 tiles off ("1-3 tiles away")
  T.suite('enemies_act2: review (v2) — foes-only areas, grabs through coworkers, Raise Dead\'s reach', function (t) {
    // the banshee screams at a hero a zombie is fighting (the zombie in her cone is spared, as the desc says)
    quiet({ heroes: [H(3, 4), H(8, 8, 'test_cleric')], enemies: [E(5, 4, 'a2_banshee'), E(3, 5, 'a2_zombie_unpaid')] });
    let m = heroOf('test_mage'), z = byDef('a2_zombie_unpaid')[0], hm = m.hp;
    turn(byDef('a2_banshee')[0]);
    t.ok(has(m, 'stun') && hm - m.hp === 6 && z.hp === z.maxHp, 'the banshee screams (6 + Stun) past the zombie next to the mage, sparing it');
    // Gary, who can't walk up, throws at a hero a zombie is fighting
    quiet({ heroes: [H(5, 4), H(8, 8, 'test_cleric')], enemies: [E(1, 4, 'a2_gary'), E(5, 5, 'a2_zombie_unpaid')] });
    byDef('a2_gary')[0].mov = 0;
    m = heroOf('test_mage'); z = byDef('a2_zombie_unpaid')[0]; hm = m.hp;
    turn(byDef('a2_gary')[0]);
    land(byDef('a2_gary')[0]);
    t.ok(hm - m.hp === 11 && z.hp === z.maxHp, 'Gary throws (11, a wind-up since v3.7) at the mage the zombie is fighting, sparing the zombie (he used to stand there doing nothing)');
    // pixies glitter a hero a zombie is fighting
    quiet({ heroes: [H(4, 4), H(8, 8, 'test_cleric')], enemies: [E(1, 4, 'a2_pixie_swarm'), E(4, 5, 'a2_zombie_unpaid')] });
    byDef('a2_pixie_swarm')[0].mov = 0;
    m = heroOf('test_mage'); z = byDef('a2_zombie_unpaid')[0]; hm = m.hp;
    turn(byDef('a2_pixie_swarm')[0]);
    t.ok(hm - m.hp === 5 && has(m, 'dazzled') && z.hp === z.maxHp && !has(z, 'dazzled'), 'the pixies glitter (5 + Dazzle) the mage, not the zombie next to her');
    // the gargoyle dives the wounded mage even with an intern next to her (it lands on a free side; the intern is spared)
    quiet({ heroes: [H(6, 4), H(2, 8, 'test_cleric')], enemies: [E(2, 4, 'a2_gargoyle'), E(6, 5, 'a2_skeleton_intern')] });
    m = heroOf('test_mage');
    m.hp = Math.round(m.maxHp / 2);
    hm = m.hp;
    const it = byDef('a2_skeleton_intern')[0], c = heroOf('test_cleric'), hc = c.hp;
    turn(byDef('a2_gargoyle')[0]);
    t.ok(hm - m.hp === 8 && c.hp === hc && it.hp === it.maxHp, 'the gargoyle dives the wounded mage beside the intern (a diver), the intern untouched');
    // Grabby Hands: never through a coworker (the hero would only bonk into it); a clear line still yanks
    quiet({ heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_zombie_unpaid'), E(3, 4, 'a2_skeleton_intern')] });
    byDef('a2_zombie_unpaid')[0].mov = 0;
    const rec = recorder();
    const it2 = byDef('a2_skeleton_intern')[0];
    m = heroOf('test_mage'); hm = m.hp;
    turn(byDef('a2_zombie_unpaid')[0]);
    t.ok(rec.usedBy('a2_zombie_unpaid').indexOf('a2_zombie_grab') < 0 && it2.hp === it2.maxHp && pos(m) === '5,4' && m.hp === hm,
      'an intern between: no grab (no bonk for the intern or the mage)');
    quiet({ heroes: [H(5, 4)], enemies: [E(1, 4, 'a2_zombie_unpaid')] });
    byDef('a2_zombie_unpaid')[0].mov = 0;
    turn(byDef('a2_zombie_unpaid')[0]);
    t.ok(pos(heroOf('test_mage')) === '2,4' && has(heroOf('test_mage'), 'root'), 'a clear line: yanked next to the zombie and Rooted');
    // Raise Dead: every intern within 1-3 tiles of the TA, whatever tile he aims at
    let worst = 0, n = 0;
    [3, 8, 13].forEach(function (seed) {
      quiet({ seed: seed, w: 11, h: 11, heroes: [H(1, 9)], enemies: [E(5, 3, 'a2_necro_ta')] });
      const ta = byDef('a2_necro_ta')[0], slot = slotOf(ta, 'a2_ta_raise');
      DD.Targeting.validTargets(ta, slot).forEach(function (p) {
        const tiles = DD.Targeting.buildCtx(ta, slot, p).tiles;
        n += tiles.length;
        tiles.forEach(function (q) { const d = dist(q, ta); if (d < 1 || d > 3) worst = Math.max(worst, d); });
        t.ok(tiles.length === 2 || tiles.length === 1, 'Raise Dead at ' + key(p) + ': 1-2 tiles');
      });
    });
    t.ok(n > 40 && worst === 0, 'every Raise Dead tile is 1-3 tiles from the TA (' + n + ' tiles checked' + (worst ? ', one ' + worst + ' off' : '') + ')');
    quiet({ heroes: [H(1, 8)], enemies: [E(5, 2, 'a2_necro_ta')] });
    const ta = byDef('a2_necro_ta')[0];
    turn(ta);
    const raised = byDef('a2_skeleton_intern');
    t.ok(raised.length === 2 && raised.every(function (u) { const d = dist(u, ta); return d >= 1 && d <= 3; }), 'on his turn: 2 interns, both 1-3 tiles from him (' + raised.map(pos).join(' ') + ')');
    sanity(t, 'review v2');
  });

  // =====================================================================================================
  T.suite('enemies_act2: initiative and durations count their owner\'s own turns', function (t) {
    // a rolled fight: every act 2 enemy rolls d20 + its own modifier
    DD.Combat.sandbox(Object.assign({ w: 12, h: 12, seed: 21, initiative: 'roll', enemyAi: false, heroes: [H(1, 1)],
      enemies: ENEMIES.map(function (id, i) { return E(3 + (i % 8), 4 + Math.floor(i / 8) * 4, id); }) }, QUIET));
    const order = DD.Combat.order();
    ENEMIES.forEach(function (id) {
      const en = order.filter(function (e) { return e.unit && e.unit.defId === id; })[0];
      t.ok(en && en.init === INIT[id] && en.total === en.roll + en.init && en.roll >= 1 && en.roll <= 20, id + ' rolls d20 ' + (en ? en.roll : '?') + ' + ' + INIT[id]);
    });
    t.ok(order.every(function (e, i) { return i === 0 || order[i - 1].total >= e.total; }), 'the order is sorted by total');
    // a Root from the zombie's turn covers the hero's next turn, then it is gone
    live({ w: 11, h: 5, heroes: [H(8, 2)], enemies: [E(2, 2, 'a2_zombie_unpaid')] });
    const m = heroOf('test_mage'), z = byDef('a2_zombie_unpaid')[0];
    DD.Combat.endTurn();
    t.ok(has(m, 'root') && dist(m, z) === 1, 'the zombie\'s turn: grabbed and Rooted');
    t.ok(DD.Combat.current() === m && DD.Combat.reachable(m).size === 0, 'the hero\'s next turn: it cannot move');
    const hp = m.hp;
    DD.Combat.endTurn();
    t.eq(hp - m.hp, 7, 'the zombie\'s next turn: the bite (7)');
    t.ok(!has(m, 'root') && DD.Combat.reachable(m).size > 0, 'then the Root is gone: it moves again');
    // a Stun from the banshee's turn costs the hero exactly its next turn
    live({ w: 10, h: 10, heroes: [H(3, 4)], enemies: [E(5, 4, 'a2_banshee')] });
    const m2 = heroOf('test_mage'), n0 = DD.Combat.state.log.length;
    DD.Combat.endTurn();
    t.ok(DD.Combat.state.round === 3 && DD.Combat.current() === m2, 'stunned: its round-2 turn passed by itself; round 3 is the hero\'s again');
    t.ok(!has(m2, 'stun') && m2.ap === 3, 'and the Stun is gone, full AP');
    t.ok(DD.Combat.state.log.slice(n0).some(function (l) { return /Stun/.test(l.text); }), 'the log says so');
    // Dazzle: −1 range on the hero's next turn only
    live({ w: 10, h: 10, heroes: [H(2, 4)], enemies: [E(6, 4, 'a2_pixie_swarm')] });
    const m3 = heroOf('test_mage'), r0 = DD.Targeting.range(m3, DD.getSkill(m3.basic.id), 1)[1];
    DD.Combat.endTurn();
    t.ok(has(m3, 'dazzled') && DD.Targeting.range(m3, DD.getSkill(m3.basic.id), 1)[1] === r0 - 1, 'glittered on the pixies\' turn: −1 range on its next turn');
    DD.Combat.endTurn();
    t.ok(!has(m3, 'dazzled') || DD.Act.getStatus(m3, 'dazzled').fresh === undefined || DD.Combat.state.round === 3, 'and it wears off at the end of that turn (unless glittered again)');
    sanity(t, 'durations');
  });

  // =====================================================================================================
  T.suite('enemies_act2: encounters work under initiative (waves, survive, protect, destroy)', function (t) {
    function begin(id, seed) {
      const def = DD.getEncounter(id);
      const setup = DD.Encounter.build(def, partyAt(LV), { rng: DD.RNG('a2v2:' + id + ':' + seed), difficulty: 'normal', act: 2 });
      DD.Combat.start(setup, { seed: seed, headless: true, difficulty: 'normal', kind: def.kind });
      t.eq(DD.Combat.state.phase, 'deploy', id + ': opens in deployment');
      DD.Combat.rollInitiative();
      DD.Combat.heroes().forEach(function (h) { h.maxHp = h.hp = 999; });   // the party only watches
      return DD.Combat.state;
    }
    function rounds(s, n) { for (let i = 0; i < n && !s.result; i++) DD.Combat.endRound(); }
    // a round-2 wave arrives at the start of round 2 and acts that round
    let s = begin('a2_unpaid_internship', 5);
    const n1 = byDef('a2_skeleton_intern').length;
    rounds(s, 1);
    const fresh = byDef('a2_skeleton_intern').filter(function (u) { return !u.data.reassembled; });
    t.ok(s.round === 2 && fresh.length >= n1 + 2 - (2 - n1 >= 0 ? 0 : 0), 'unpaid internship: the round-2 wave arrived (' + n1 + ' → ' + fresh.length + ' interns)');
    t.ok(fresh.every(function (u) { return s.order.some(function (e) { return e.unitId === u.id; }); }), 'every intern has an initiative entry');
    // survive 5 rounds: waves at rounds 2, 3 and 4, victory at the end of round 5
    s = begin('a2_graveyard_shift', 9);
    const counts = [];
    for (let r = 0; r < 8 && !s.result; r++) { counts.push(DD.Combat.active('enemy').length); DD.Combat.endRound(); }
    t.ok(counts.length >= 4 && counts[1] > counts[0] && counts[2] > counts[1] && counts[3] > counts[2], 'graveyard shift: the waves arrive at rounds 2, 3 and 4 (' + counts.join(' → ') + ')');
    t.ok(s.result === 'victory' && s.round === 5, 'and holding out until the end of round 5 wins (' + s.result + ', round ' + s.round + ')');
    // protect: the coffee machine. v2 (no telegraphs): nobody can claw it before the heroes' first turns (checked in
    // deployment, before any AI turn), and every side of it is one move from a hero, so the party can stand guard
    const coffee = DD.getEncounter('a2_last_coffee');
    ['normal', 'brutal'].forEach(function (diff) {
      [3, 8, 13].forEach(function (seed) {
        const setup = DD.Encounter.build(coffee, partyAt(LV), { rng: DD.RNG('a2v2:coffee:' + diff + ':' + seed), difficulty: diff, act: 2 });
        DD.Combat.start(setup, { seed: seed, headless: true, difficulty: diff, kind: coffee.kind });
        const m = DD.Combat.state.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'a2_coffee_machine'; })[0];
        const sides = DD.Grid.neighbors(m.x, m.y).filter(function (tl) { return DD.Grid.isWalkable(tl.x, tl.y); });
        const early = DD.Combat.enemies().filter(function (e) {
          const reach = DD.Grid.reachable(e, DD.Combat.effectiveMov(e));
          return sides.some(function (p) { return reach.has(p.x + ',' + p.y) || (e.x === p.x && e.y === p.y); });
        });
        const label = 'last coffee (' + diff + ' #' + seed + ')';
        t.eq(early.map(function (e) { return e.name + '@' + pos(e); }).join(), '', label + ': no enemy reaches the machine with its first move');
        t.ok(sides.length === 4 && sides.every(function (p) {
          return DD.Combat.heroes().some(function (h) { return pos(h) === key(p) || DD.Grid.reachable(h, DD.Combat.effectiveMov(h)).has(key(p)); });
        }), label + ': every side of the machine is one move from some hero (or has one on it)');
      });
    });
    s = begin('a2_last_coffee', 3);
    t.eq(s.objective.type, 'protect', 'last coffee: a protect objective');
    const k = s.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'a2_coffee_machine'; })[0];
    act(function () { DD.Act.damageObject(null, k.x, k.y, 99); });
    t.eq(s.result, 'defeat', 'losing the machine loses the fight, whoever\'s turn it is');
    // destroy: the three platters
    s = begin('a2_forbidden_buffet', 4);
    const dishes = s.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'a2_chafing_dish'; });
    t.eq(dishes.length, 3, 'forbidden buffet: three platters');
    dishes.forEach(function (tl) { if (!s.result) act(function () { DD.Act.damageObject(DD.Combat.heroes()[0], tl.x, tl.y, 99); }); });
    t.eq(s.result, 'victory', 'breaking all three wins');
    // an elite wave (office hours, round 4) joins the order too
    s = begin('a2_office_hours', 6);
    rounds(s, 3);
    t.ok(s.round === 4 && s.units.some(function (u) { return !u.dead && u.defId === 'a2_skeleton_intern' && s.order.some(function (e) { return e.unitId === u.id; }); }), 'office hours: interns (old and late) all have turns by round 4');
    sanity(t, 'encounters');
  });

  // =====================================================================================================
  T.suite('enemies_act2: skills tolerate odd targets and odd users', function (t) {
    ENEMIES.forEach(function (id) {
      DD.getEnemy(id).skills.forEach(function (sid) {
        [null, 'self', 'edge', 'rooted', 'charmed', 'silenced', 'stunned', 'sheep', 'dead target'].forEach(function (mode) {
          quiet({ heroes: [H(4, 6), H(2, 4, 'test_cleric')], enemies: [E(4, 4, id), E(6, 4, 'a2_zombie_unpaid')] });
          const e = byDef(id)[0], m = heroOf('test_mage'), slot = slotOf(e, sid);
          let tgt = { x: 4, y: 2 };
          if (mode === 'self') tgt = { x: e.x, y: e.y };
          if (mode === 'edge') tgt = { x: 0, y: 0 };
          if (mode === 'rooted') act(function () { DD.Act.addStatus(e, 'root', { turns: 1 }, m); });
          if (mode === 'charmed') act(function () { DD.Act.addStatus(e, 'charmed', { turns: 1 }, m); });
          if (mode === 'silenced') act(function () { DD.Act.addStatus(e, 'silenced', { turns: 1 }, m); });
          if (mode === 'stunned') act(function () { DD.Act.addStatus(e, 'stun', { turns: 1 }, m); });
          if (mode === 'sheep' && !DD.Act.isBoss(e)) act(function () { DD.Act.addStatus(e, 'sheep', { turns: 1 }, m); });
          if (mode === 'dead target') { tgt = { x: m.x, y: m.y }; act(function () { DD.Act.kill(m, null); }); }
          if (mode === null || mode === 'rooted' || mode === 'charmed' || mode === 'silenced' || mode === 'stunned' || mode === 'sheep') tgt = DD.Targeting.validTargets(e, slot)[0] || tgt;
          t.tryRun(sid + ' ' + mode, function () {
            act(function () { DD.Combat.resolveSkill(e, slot, tgt, { extra: { isIntent: true } }); });
          });
          sanity(t, sid + ' ' + mode);
        });
      });
      // and the whole turn, under every odd status
      ['rooted', 'charmed', 'silenced', 'taunt', 'dazzled', 'confused', 'sheep', 'stunned'].forEach(function (mode) {
        quiet({ w: 10, h: 10, heroes: [H(4, 6), H(2, 4, 'test_cleric')], enemies: [E(4, 3, id), E(6, 4, 'a2_zombie_unpaid')], terrain: function (tl) { if (tl.x === 8 && tl.y === 8) tl.t = 'pit'; } });
        const e = byDef(id)[0], m = heroOf('test_mage');
        const sid = { rooted: 'root', stunned: 'stun' }[mode] || mode;
        if (!(mode === 'sheep' && DD.Act.isBoss(e))) act(function () { DD.Act.addStatus(e, sid, { turns: 1 }, m); });
        t.tryRun(id + ' turn while ' + mode, function () { turn(e); });
        t.ok(!e.intents.length || e.intents.every(function (i) { return i.windup; }), id + ' ' + mode + ': only wind-ups are ever stored');
        sanity(t, id + ' turn while ' + mode);
      });
    });
    t.ok(true, 'no throws');
  });

  // =====================================================================================================
  T.suite('enemies_act2: enemy skill previews leave no trace and match reality', function (t) {
    const fp = T.contentHelpers && T.contentHelpers.fingerprint;
    let checked = 0, hits = 0;
    ENEMIES.forEach(function (id) {
      DD.getEnemy(id).skills.forEach(function (sid) {
        const setup = function () {
          quiet({ seed: 11, heroes: [H(4, 4), H(5, 5, 'test_cleric'), H(2, 3, 'test_rogue')], enemies: [E(4, 3, id), E(6, 3, 'a2_zombie_unpaid')] });
          const e = byDef(id)[0];
          if (sid === 'a2_cultist_mimosa') byDef('a2_zombie_unpaid')[0].hp -= 9;
          return e;
        };
        let e = setup();
        // the target whose area holds the most other units (so the comparison means something)
        const tg = DD.Targeting.validTargets(e, slotOf(e, sid)).map(function (p) {
          const ctx = DD.Targeting.pure(function () { return DD.Targeting.buildCtx(e, slotOf(e, sid), p); });
          return { p: p, n: ctx ? ctx.units.filter(function (u) { return u !== e; }).length : 0 };
        }).sort(function (a, b) { return b.n - a.n; }).map(function (q) { return q.p; })[0];
        if (!tg) { t.log(sid + ': no target from the test spot'); return; }
        const ids = DD.Combat.state.units.map(function (u) { return u.id; });
        const before = fp ? fp(DD.Combat.state) : '';
        const prev = t.tryRun('preview ' + sid, function () { return DD.Targeting.preview(e, slotOf(e, sid), tg); });
        if (fp) t.eq(fp(DD.Combat.state), before, sid + ': the preview changed nothing');
        e = setup();   // same sandbox again: units come back in the same order (fresh ids)
        const hp = DD.Combat.state.units.map(function (u) { return u.hp; });
        act(function () { DD.Combat.resolveSkill(e, slotOf(e, sid), tg, { pay: true }); });
        DD.Combat.state.units.forEach(function (u, i) {
          if (i >= hp.length) return;
          const p = prev && prev.perUnit[ids[i]];
          const real = hp[i] - u.hp, said = p ? (p.dmg || 0) - (p.heal || 0) : 0;
          if (real) hits++;
          t.eq(real, said, sid + ': preview of ' + u.name + ' matches (' + real + ')');
        });
        checked++;
      });
    });
    t.ok(checked >= 25 && hits >= 20, 'previewed ' + checked + ' enemy skills (' + hits + ' units changed HP)');
  });

  // =====================================================================================================
  T.suite('enemies_act2: encounters build on 6 seeds with valid maps', function (t) {
    const party = partyAt(LV);
    NORMAL.concat(ELITE).forEach(function (id) {
      const def = DD.getEncounter(id);
      const range = countRange(def.enemies);
      const layout = !!def.map.layout;
      ['normal', 'brutal'].forEach(function (diff) {
        for (let k = 0; k < 6; k++) {
          const setup = DD.Encounter.build(def, party, { rng: DD.RNG('a2build:' + id + ':' + diff + ':' + k + ':' + t.seed), difficulty: diff, act: 2 });
          const label = id + ' (' + diff + ' #' + k + ')';
          const v = DD.MapGen.validate({ grid: setup.grid, heroZone: setup.heroZone, enemyZone: setup.enemyZone }, { layout: layout });
          t.ok(v.ok, label + ': valid map ' + v.problems.slice(0, 2).join(' | '));
          t.eq(setup.objective.type, def.objective.type, label + ': objective survives the build');
          t.eq(setup.heroes.length, 4, label + ': 4 heroes placed');
          const extra = diff === 'brutal' && def.kind === 'normal' ? 1 : 0;
          t.ok(setup.enemies.length >= range[0] + extra && setup.enemies.length <= range[1] + extra, label + ': enemy count ' + setup.enemies.length);
          setup.enemies.forEach(function (e) {
            const tl = setup.grid.tiles[e.y * setup.grid.w + e.x];
            t.ok(DD.MapGen.isSafeTile(tl), label + ': ' + e.id + ' starts on a safe tile');
          });
          if (def.objective.type === 'destroy') t.eq(setup.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === def.objective.objId; }).length, 3, label + ': 3 brunch platters');
          if (def.objective.type === 'protect') t.eq(setup.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === def.objective.objId; }).length, 1, label + ': one coffee machine');
          if (k === 0 && diff === 'normal') {
            DD.Combat.start(setup, { seed: 9, headless: true, difficulty: 'normal', kind: def.kind });
            const s = DD.Combat.state;
            t.ok(s.units.every(function (u) { return u.dead || DD.Grid.isWalkable(u.x, u.y, u); }), label + ': everyone stands on walkable tiles');
            t.ok(s.objective.text.length > 8, label + ': objective text "' + s.objective.text + '"');
            if (id === 'a2_its_alive') t.eq(byDef('a2_tesla_coil').length, 2, 'Gary\'s lab has its 2 coils');
            if (id === 'a2_office_hours') { const e0 = setup.enemies.filter(function (e) { return e.id === 'a2_necro_ta'; })[0]; t.ok(e0 && setup.grid.tiles[e0.y * setup.grid.w + e0.x].h === 2, 'the TA starts on the stage (h2)'); }
          }
        }
      });
    });
  });

  // =====================================================================================================
  // Regression for the core fix in js/engine/autoplay.js (walkApproach, docs/notes/enemies-act2.md "Core fixes"): with a
  // destroy objective left, AutoPlay used to walk by straight-line distance, stall behind a wall (or pace in and out of a
  // dead-end pocket) and idle until the 30-round timeout (seen in a2_forbidden_buffet with real heroes).
  T.suite('enemies_act2: AutoPlay walks around walls to a destroy target (core fix)', function (t) {
    function fight(wall, platter, hero) {
      DD.Combat.sandbox({ w: 9, h: 7, seed: 3, objective: { type: 'destroy', objId: 'a2_chafing_dish', count: 1 },
        heroes: [H(hero.x, hero.y)], enemies: [], objects: [{ x: platter.x, y: platter.y, id: 'a2_chafing_dish' }],
        terrain: function (tl) { if (wall(tl.x, tl.y)) tl.t = 'wall'; } });
      return DD.AutoPlay.runBattle(14);
    }
    // a straight wall: no tile within reach is closer as the crow flies
    let r = fight(function (x, y) { return y === 3 && x >= 1 && x <= 7; }, { x: 4, y: 1 }, { x: 4, y: 5 });
    t.ok(r.result === 'victory' && r.rounds <= 6, 'around a straight wall to the platter (' + JSON.stringify(r) + ')');
    // a dead-end pocket that is closer as the crow flies, with the only way round at the far end
    r = fight(function (x, y) { return y === 3 && x <= 6; }, { x: 1, y: 5 }, { x: 4, y: 1 });
    t.ok(r.result === 'victory' && r.rounds <= 8, 'past a dead-end pocket to the platter (' + JSON.stringify(r) + ')');
  });

  // =====================================================================================================
  // AutoPlay sims: the fixture party vs each encounter at the act 2 level band (logged; deeper with sims=<seeds per level>)
  /** Real heroes (when loaded) for heroes=real runs: 4 of them, picked by a seeded RNG. */
  function realParty(seed) {
    const ids = Object.keys(DD.defs.heroes).filter(function (k) { return k.indexOf('test_') !== 0; }).sort();
    return ids.length >= 4 ? DD.RNG('a2party:' + seed).sample(ids, 4) : null;
  }
  function sim(encId, level, seed, heroIds) {
    const def = DD.getEncounter(encId);
    const setup = DD.Encounter.build(def, partyAt(level, heroIds), { rng: DD.RNG('a2sim:' + encId + ':' + level + ':' + seed), difficulty: 'normal', act: 2 });
    DD.Combat.start(setup, { seed: 1000 + seed * 31 + level, headless: true, difficulty: 'normal', kind: def.kind });
    const s = DD.Combat.state;
    const maxHp = DD.Combat.heroes().reduce(function (a, h) { return a + h.maxHp; }, 0);
    // protect fights: how much of the protected object the enemies chewed through
    const ob = s.objective, prot = ob && ob.type === 'protect' && ob.objId ? ob.objId : null;
    const protHp = function () { let hp = 0; s.grid.tiles.forEach(function (tl) { if (tl.obj && tl.obj.id === prot) hp += tl.obj.hp; }); return hp; };
    const prot0 = prot ? protHp() : 0;
    // v2 sanity: one-shots (an enemy's turn takes a hero from full HP to down), heroes downed in round 1, and enemies
    // that are stuck: 3 turns in a row with a hero in their reach (DD.AI.reachOf) doing nothing (no move, no skill), or
    // 4 turns in a row doing nothing at all (turrets that can't move aside) — while some walk to a hero exists (a unit
    // walled in by downed heroes or cliffs has nowhere to go)
    const acts = {};
    const pathToHero = function (u) {
      return DD.Combat.heroes().some(function (h) {
        return !h.dead && !h.downed && DD.Grid.neighbors(h.x, h.y).some(function (n) { return (n.x === u.x && n.y === u.y) || !!DD.Grid.path(u, n.x, n.y); });
      });
    };
    const rec = function (u) { return acts[u.id] || (acts[u.id] = { def: u.defId, used: 0, cur: null, still: 0, reachStill: 0, stuck: false }); };
    let r1 = 0, oneShots = 0;
    const offs = [
      DD.Events.on('turn:start', function (e) {
        const u = e.unit;
        if (!u || u.side !== 'enemy') return;
        const a = rec(u);
        if (DD.Combat.isStunned(u)) { a.cur = null; return; }
        const tiles = DD.AI.reachOf(u).tiles;
        a.cur = { at: pos(u), used: a.used, reach: DD.Combat.heroes().some(function (h) { return !h.dead && !h.downed && tiles.has(pos(h)); }),
          full: DD.Combat.heroes().filter(function (h) { return !h.downed && h.hp >= h.maxHp; }) };
      }),
      DD.Events.on('turn:end', function (e) {
        const a = e.unit && acts[e.unit.id], c = a && a.cur;
        if (!c) return;
        a.cur = null;
        c.full.forEach(function (h) { if (h.downed) oneShots++; });
        if (pos(e.unit) !== c.at || a.used > c.used || !pathToHero(e.unit)) { a.still = a.reachStill = 0; return; }
        a.still++;
        a.reachStill = c.reach ? a.reachStill + 1 : 0;
        if (a.reachStill >= 3 || (a.still >= 4 && e.unit.mov > 0)) a.stuck = true;
      }),
      DD.Events.on('unit:downed', function () { if (s.round <= 1) r1++; }),
    ];
    DD.Act.addRule({ id: 'a2_sim_rec', name: 'Sim recorder', hooks: { onSkillUsed: function (ctx) {
      if (!DD.Act.simulating && ctx && ctx.user && ctx.user.side === 'enemy' && !ctx.opportunity) rec(ctx.user).used++;
    } } });
    let res;
    try { res = DD.AutoPlay.runBattle(30); } finally { offs.forEach(function (off) { off(); }); }
    let taken = 0;
    s.units.forEach(function (u) { if (u.kind === 'hero') taken += (s.stats.units[u.id] || {}).taken || 0; });
    const idle = Object.keys(acts).filter(function (k) { return acts[k].stuck; }).map(function (k) { return acts[k].def; });
    return { win: res.result === 'victory', rounds: res.rounds, timeout: !!res.timeout, taken: taken / maxHp, downs: s.stats.downs || 0,
      objLost: prot0 ? (prot0 - protHp()) / prot0 : 0, rolled: !!s.order, r1Downs: r1, oneShots: oneShots, idle: idle };
  }
  function simSuite(name, ids) {
    T.suite('enemies_act2: autoplay sims (' + name + ')', function (t) {
      const per = Math.max(1, +t.param('sims', 1) || 1);
      ids.forEach(function (id) {
        const elite = ELITE.indexOf(id) >= 0;
        let wins = 0, n = 0, rounds = 0, taken = 0, downs = 0, timeouts = 0, objLost = 0, rolled = 0, r1 = 0, shots = 0;
        const byLevel = [], idle = {};
        LEVELS.forEach(function (lv) {
          let w = 0;
          for (let k = 0; k < per; k++) {
            const r = sim(id, lv, Number(String(t.seed).replace(/\D/g, '') || 1) % 97 + k * 13 + lv);
            n++; rounds += r.rounds; taken += r.taken; downs += r.downs; objLost += r.objLost; r1 += r.r1Downs; shots += r.oneShots;
            r.idle.forEach(function (d) { idle[d] = (idle[d] || 0) + 1; });
            if (r.win) { wins++; w++; }
            if (r.timeout) timeouts++;
            if (r.rolled) rolled++;
            sanity(t, id + ' L' + lv);
          }
          byLevel.push('L' + lv + ' ' + w + '/' + per);
        });
        const protect = DD.getEncounter(id).objective.type === 'protect';
        t.log(id + ' (' + (elite ? 'elite' : 'normal') + '): won ' + wins + '/' + n + ' [' + byLevel.join(', ') + '], avg rounds ' + (rounds / n).toFixed(1) +
          ', HP lost ' + Math.round(100 * taken / n) + '% of party max, downs/fight ' + (downs / n).toFixed(1) + ', round-1 downs ' + r1 +
          (protect ? ', protected object lost ' + Math.round(100 * objLost / n) + '% of its HP' : '') +
          (Object.keys(idle).length ? ', idle: ' + JSON.stringify(idle) : ''));
        t.eq(rolled, n, id + ': every fight rolled initiative');
        t.eq(timeouts, 0, id + ': no timeouts');
        t.ok(rounds / n >= 2, id + ': fights last more than a round or two (' + (rounds / n).toFixed(1) + ')');
        t.eq(shots, 0, id + ': no one-shots (no enemy turn takes a hero from full HP to down)');
        t.eq(Object.keys(idle).join(), '', id + ': no enemy gets stuck (3 idle turns in a row with a hero in reach, or 4 idle turns)');
        if (!elite) t.ok(wins / n >= 0.5, id + ': the fixture party wins at least half (' + wins + '/' + n + ')');
      });
    });
  }
  /** The current board as text: units (H hero, E enemy), objects (O objective, # blocking, o other), ~ liquid, _ drop, X blocked; heights on the right. */
  function boardLog(t) {
    const s = DD.Combat.state, ob = s.objective || {};
    for (let y = 0; y < s.grid.h; y++) {
      let row = '', hs = '';
      for (let x = 0; x < s.grid.w; x++) {
        const tl = DD.Grid.tile(x, y), u = DD.Grid.unitAt(x, y);
        let c = '.';
        if (u) c = u.side === 'hero' ? 'H' : 'E';
        else if (tl.obj) c = tl.obj.id === ob.objId ? 'O' : DD.Grid.objBlocksMove(tl.obj) ? '#' : 'o';
        else if (DD.Grid.isDrop(x, y)) c = '_';
        else if (!DD.Grid.isWalkable(x, y)) c = 'X';
        else if (DD.Grid.terrain(tl).liquid) c = '~';
        row += c;
        hs += tl.h;
      }
      t.log('map ' + (y < 10 ? ' ' : '') + y + '  ' + row + '   ' + hs);
    }
  }
  /**
   * Debug helper (skipped unless battle=<encounter id>): AutoPlay battles at lv=<level(s)> and s=<seed(s)> (comma lists,
   * paired up): one battle prints its log (one line per round) and the final board; several print a line each, plus the
   * last rounds and the board of every timeout.
   */
  T.suite('enemies_act2: debug battle log', function (t) {
    const id = t.param('battle', '');
    if (!id || !DD.getEncounter(id)) { t.skip('pass battle=<encounter id>&lv=<level(s)>&s=<seed(s)>'); return; }
    const lvs = String(t.param('lv', LV)).split(',').map(Number), sds = String(t.param('s', 1)).split(',').map(Number);
    const n = Math.max(lvs.length, sds.length);
    for (let i = 0; i < n; i++) {
      const lv = lvs[Math.min(i, lvs.length - 1)] || LV, sd = sds[Math.min(i, sds.length - 1)] || 1;
      const r = sim(id, lv, sd, t.param('heroes', '') === 'real' ? realParty(sd) : null);
      const s = DD.Combat.state, rounds = {};
      s.log.forEach(function (e) { (rounds[e.round] = rounds[e.round] || []).push(e.text); });
      const ks = Object.keys(rounds);
      if (n > 1) t.log('L' + lv + ' s' + sd + ': ' + JSON.stringify(r) + ' enemies left: ' + DD.Combat.active('enemy').map(function (u) { return u.name + ' ' + u.hp; }).join(', '));
      if (n === 1 || r.timeout) {
        (n === 1 ? ks : ks.slice(-3)).forEach(function (k) { t.log('R' + k + ': ' + rounds[k].join(' | ')); });
        if (n === 1) t.log(JSON.stringify(r));
        boardLog(t);
      }
    }
    t.ok(true, 'ran');
  });

  /** Balance tool (skipped unless heroes=real and 4+ real heroes are loaded): real kits vs every encounter, act 2 levels. */
  T.suite('enemies_act2: autoplay sims with real heroes', function (t) {
    if (t.param('heroes', '') !== 'real' || !realParty(1)) { t.skip('pass heroes=real (and load the hero files)'); return; }
    const per = Math.max(1, +t.param('sims', 2) || 2);
    const only = t.param('battle', '');
    let all = 0, allWins = 0, allTaken = 0;
    NORMAL.concat(ELITE).filter(function (id) { return !only || id === only; }).forEach(function (id) {
      let wins = 0, n = 0, rounds = 0, taken = 0, downs = 0;
      LEVELS.forEach(function (lv) {
        for (let k = 0; k < per; k++) {
          const party = realParty(k * 7 + lv);
          const r = sim(id, lv, k * 13 + lv, party);
          n++; rounds += r.rounds; taken += r.taken; downs += r.downs;
          if (r.win) wins++;
          else {
            t.log('  lost: L' + lv + ' sim seed ' + (k * 13 + lv) + ', party [' + party.join(', ') + '], ' + r.rounds + ' rounds' + (r.timeout ? ' (timeout)' : ''));
            if (only) boardLog(t);
          }
          sanity(t, id + ' L' + lv);
        }
      });
      all += n; allWins += wins; allTaken += taken;
      t.log(id + ': won ' + wins + '/' + n + ', avg rounds ' + (rounds / n).toFixed(1) + ', HP lost ' + Math.round(100 * taken / n) + '%, downs/fight ' + (downs / n).toFixed(1));
    });
    t.log('TOTAL: won ' + allWins + '/' + all + ', HP lost ' + Math.round(100 * allTaken / Math.max(1, all)) + '%');
    t.ok(true, 'ran');
  });

  simSuite('graveyard and brunch', ['a2_unpaid_internship', 'a2_bottomless_brunch', 'a2_forbidden_buffet']);
  simSuite('hauntwood', ['a2_cub_scouts', 'a2_follow_the_lights', 'a2_mama_bear']);
  simSuite('academy', ['a2_last_coffee', 'a2_rooftop_critics', 'a2_office_hours']);
  simSuite('night shift and Gary', ['a2_graveyard_shift', 'a2_its_alive', 'a2_tenure_review']);

  // =====================================================================================================
  // v2 user requests (Nov 3): flyers ignore everything on the floor; heroes can aim attacks at explosive barrels
  T.suite('enemies_act2: v2 requests (Nov 3) — flyers: no Lure into a pit, no bone-pile stomp', function (t) {
    const from = DD.problems.length;
    const pitAt = function (x, y) { return function (tl) { if (tl.x === x && tl.y === y) tl.t = 'pit'; }; };
    // Lure from over a pit: a flyer is worth nothing (it would just hover there), a walker is the jackpot
    quiet({ heroes: [H(3, 6), H(4, 6, 'test_cleric')], enemies: [E(1, 1, 'a2_wisp')], terrain: pitAt(3, 3) });
    const w = byDef('a2_wisp')[0], m = heroOf('test_mage'), c = heroOf('test_cleric');
    m.flags.flying = true;
    act(function () { DD.Act.teleport(w, 3, 3); });
    const lure = DD.getSkill('a2_wisp_lure');
    const score = function (u) { return lure.aiScore({ user: w, targetUnit: u, skill: lure }); };
    t.ok(score(m) < 0, 'Lure: a flying hero scores below zero (' + score(m) + ')');
    t.ok(score(c) >= 10, 'Lure: a walking hero scores high (' + score(c) + ')');
    // its turn over the pit with only a flyer in reach: no Lure, it zaps instead
    quiet({ heroes: [H(3, 6)], enemies: [E(1, 1, 'a2_wisp')], terrain: pitAt(3, 3) });
    const w2 = byDef('a2_wisp')[0], f = heroOf('test_mage');
    f.flags.flying = true;
    act(function () { DD.Act.teleport(w2, 3, 3); });
    const rec = recorder();
    turn(w2);
    t.ok(rec.usedBy('a2_wisp').indexOf('a2_wisp_lure') < 0, 'over a pit with only a flyer in reach, its turn is no Lure (' + rec.usedBy('a2_wisp').join() + ')');
    t.ok(pos(f) === '3,6', 'the flyer stays where it was');
    // lured anyway (by hand): the flyer just hovers over the pit, as the passive says
    quiet({ heroes: [H(3, 6)], enemies: [E(1, 1, 'a2_wisp')], terrain: pitAt(3, 3) });
    const w3 = byDef('a2_wisp')[0], f3 = heroOf('test_mage');
    f3.flags.flying = true;
    act(function () { DD.Act.teleport(w3, 3, 3); });
    const hf = f3.hp;
    now(w3, 'a2_wisp_lure', f3);
    t.ok(pos(f3) === '3,3' && f3.hp === hf && !f3.downed, 'a lured flyer hovers over the pit, unhurt');
    t.ok(/flyers just hover/.test(DD.getEnemy('a2_wisp').passive.desc), 'the wisp passive says flyers just hover');
    // a bone pile: walkers stomp it, flyers float over it (the AutoPlay hint agrees)
    const PILE = 'a2_bone_pile';
    [true, false].forEach(function (flying) {
      const who = flying ? 'a flyer' : 'a walker';
      quiet({ heroes: [H(3, 4)], enemies: [E(5, 4, 'a2_skeleton_intern')] });
      const h = heroOf('test_mage');
      h.flags.flying = flying;
      act(function () { DD.Act.kill(byDef('a2_skeleton_intern')[0], null); });
      t.ok(tile(5, 4).obj && tile(5, 4).obj.id === PILE, who + ': a pile on the floor');
      t.eq(DD.getObject(PILE).autoplay(h) > 0, !flying, who + ': the AutoPlay hint ' + (flying ? 'has nothing to stomp' : 'says stomp it'));
      t.ok(DD.Combat.move(h, 6, 4) && pos(h) === '6,4', who + ' crosses the pile');
      t.eq(!!(tile(5, 4).obj && tile(5, 4).obj.id === PILE), flying, flying ? 'flying over it does not count: the pile is still there' : 'Crunch: the pile is gone');
    });
    t.ok(/flying over it doesn't count/.test(DD.getObject(PILE).desc), 'the pile says flying over it doesn\'t count');
    t.eq(DD.problems.slice(from).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });

  // ---- map rotation: box props turn with the board (rotation plan §7 P2: def.yawAware) ------------------------------
  /**
   * Pixels of an object def painted at `yaw` on a fresh 160×200 canvas (the feet at 80, 160; zoom 1.5), through the painter
   * the renderer hands it: the yawAware one when the def opts in, the billboard one when `billboard` is set.
   */
  function rotPx(id, inst, yaw, billboard) {
    const def = DD.getObject(id), cv = document.createElement('canvas');
    cv.width = 160; cv.height = 200;
    const c = cv.getContext('2d');
    c.translate(80, 160); c.scale(1.5, 1.5);
    const obj = Object.assign({ id: id, hp: 0, maxHp: 0, data: {} }, JSON.parse(JSON.stringify(inst || {})));
    DD.Iso.withYaw(yaw, function () {
      const g = DD.Iso.painter(c, { yawAware: !billboard && def.yawAware === true, t: 0.8 });
      g.obj = obj; g.tile = { x: 3, y: 4 }; g.zoom = 1.5; g.lw = 1.2; g.outline = '#1a1014';
      g.pal = def.colors || def.palette || {};
      def.draw.call(def, g, obj, 0.8);
    });
    return c.getImageData(0, 0, cv.width, cv.height).data;
  }
  function rotSame(a, b) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  /** Opaque pixels passing fn(r, g, b): how many, and their mean x (canvas px; the feet are at 80). */
  function rotCount(d, fn) {
    let n = 0, sx = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255 && fn(d[i], d[i + 1], d[i + 2])) { n++; sx += (i / 4) % 160; }
    return { n: n, x: n ? sx / n : 0 };
  }
  function rotHex(hex) {
    const v = parseInt(hex.slice(1), 16);
    return function (r, g, b) { return r === (v >> 16) && g === ((v >> 8) & 255) && b === (v & 255); };
  }
  /**
   * Each case [id, inst]: the def opts in; at yaw 0 its turning painter draws exactly the billboard pixels (opting in never
   * changes the default view); it paints at every angle without throwing, and turns (30° differs from 0°).
   */
  function rotTurns(t, cases) {
    const yaws = [30, 37.5, 45, 90, 120, 180, 225, 270, 315];
    cases.forEach(function (cs) {
      const id = cs[0], inst = cs[1] || {}, tag = id + ' ' + JSON.stringify(inst.data || {}) + (inst.hp ? ' (' + inst.hp + ' HP)' : '');
      t.ok(!!DD.getObject(id) && DD.getObject(id).yawAware === true, tag + ': opts in (yawAware)');
      const p0 = t.tryRun(tag + ' at 0°', function () { return rotPx(id, inst, 0); });
      t.ok(!!p0 && rotSame(p0, rotPx(id, inst, 0, true)), 'yaw 0: ' + tag + ' paints exactly what the billboard painter paints');
      const bad = [];
      yaws.forEach(function (y) {
        const p = t.tryRun(tag + ' at ' + y + '°', function () { return rotPx(id, inst, y); });
        if (!p || !rotCount(p, function () { return true; }).n) bad.push(y);
        else if (y === 30 && p0 && rotSame(p, p0)) bad.push('30 (did not turn)');
      });
      t.eq(bad.join(','), '', tag + ' paints at ' + yaws.join(' / ') + '° and turns with the map');
    });
  }

  T.suite('enemies_act2: the coffee machine turns with the map (box prop, yawAware)', function (t) {
    if (!DD.Iso || !DD.Iso.withYaw || !DD.getObject('a2_coffee_machine')) { t.skip('map views or act 2 content not loaded'); return; }
    const n0 = DD.problems.length, id = 'a2_coffee_machine';
    rotTurns(t, [[id, { hp: 24, maxHp: 24 }], [id, { hp: 10, maxHp: 24 }], [id, { hp: 4, maxHp: 24 }]]);
    // the menu screen is on its front (east), the health light on its south side; the back shows neither
    const screen = rotHex('#1c2a2c');
    const light = function (r, g, b) { return Math.abs(r - 0x59) < 40 && Math.abs(g - 0xe0) < 40 && Math.abs(b - 0x8a) < 40; };   // '#59e08a', anti-aliased
    const n = [0, 90, 180, 270].map(function (y) { const p = rotPx(id, { hp: 24, maxHp: 24 }, y); return [rotCount(p, screen).n, rotCount(p, light).n]; });
    t.eq(n.map(function (v) { return (v[0] > 3) + '/' + (v[1] > 0); }).join(' '), 'true/true true/false false/false false/true',
      'screen / health light in view at 0°, 90°, 180°, 270°: east front, south side (px ' + JSON.stringify(n) + ')');
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  }, { tags: ['render'] });

  // ---- rules run (user: "objects should be targetable to break them") ------------------------------------------------
  T.suite('enemies_act2: rules run — bone piles, bone walls and brunch platters are attack targets; the coffee machine never is', function (t) {
    const Tg = DD.Targeting;
    t.ok(OBJECTS.every(function (id) { const d = DD.getObject(id); return d && typeof d.targetable === 'boolean'; }), 'every act 2 object states its targetable decision');
    // a pile across the room: one bolt (4) scatters it for good — no reassembly, no stomp needed
    quiet({ heroes: [H(1, 4)], enemies: [E(8, 8, 'a2_zombie_unpaid')] });
    act(function () { DD.Act.placeObject(5, 4, 'a2_bone_pile', { data: { timer: 1 } }); });
    const m = heroOf('test_mage');
    const pq = Tg.validTargets(m, m.basic).filter(function (q) { return q.x === 5 && q.y === 4; })[0];
    t.ok(!!pq && pq.obj === 'a2_bone_pile' && pq.hp === 3 && pq.breaks, 'the pile (3 HP) is a target 4 tiles away (' + JSON.stringify(pq) + ')');
    t.ok(DD.Combat.useSkill(m, m.basic, 5, 4) && !tile(5, 4).obj, 'one bolt scatters it');
    DD.Combat.endRound();
    DD.Combat.endRound();
    t.eq(byDef('a2_skeleton_intern').length, 0, 'and nobody stands back up');
    t.ok(/any single-target damage skill can break it/.test(DD.getObject('a2_bone_pile').desc) && /3 HP/.test(DD.getObject('a2_bone_pile').desc), 'the pile desc says so (D1 wording)');
    t.ok(/3 damage to the pile/.test(DD.getEnemy('a2_skeleton_intern').passive.desc), 'and so does the intern\'s passive');
    // a Bone Wall boxing in a friend: shoot it from range
    quiet({ heroes: [H(1, 4), H(6, 4, 'test_knight')], enemies: [E(8, 8, 'a2_zombie_unpaid')] });
    act(function () { DD.Act.placeObject(5, 4, 'a2_bone_wall', { data: { turns: 2 } }); });
    const m2 = heroOf('test_mage');
    t.ok(Tg.validTargets(m2, m2.basic).some(function (q) { return q.obj === 'a2_bone_wall'; }), 'a Bone Wall is a target');
    t.ok(DD.Combat.useSkill(m2, m2.basic, 5, 4) && tile(5, 4).obj && tile(5, 4).obj.hp === 1, 'a bolt chips it (5 → 1 HP)');
    // AutoPlay's hint: a wall that boxes in a friend is worth breaking for the others too (from range or with a Smash)
    quiet({ heroes: [H(1, 4), H(5, 4, 'test_knight')], enemies: [E(8, 8, 'a2_zombie_unpaid')] });
    act(function () { [[4, 4], [6, 4], [5, 3], [5, 5]].forEach(function (p) { DD.Act.placeObject(p[0], p[1], 'a2_bone_wall', { data: { turns: 2 } }); }); });
    const wdef = DD.getObject('a2_bone_wall'), kn = heroOf('test_knight'), m5 = heroOf('test_mage');
    t.ok(wdef.autoplay(kn, tile(4, 4).obj, tile(4, 4)) === 8 && wdef.autoplay(m5, tile(4, 4).obj, tile(4, 4)) > 0, 'hint: worth breaking for the walled-in knight and for the mage outside');
    t.eq(wdef.autoplay(m5, tile(4, 4).obj, tile(1, 1)), 0, 'hint: a wall nobody is boxed in by is worth nothing');
    // the platter: 10 HP, oil when it breaks
    quiet({ heroes: [H(1, 4)], enemies: [E(8, 8, 'a2_zombie_unpaid')] });
    act(function () { DD.Act.placeObject(4, 4, 'a2_chafing_dish', { hp: 3, maxHp: 10 }); });
    const m3 = heroOf('test_mage');
    t.ok(DD.Combat.useSkill(m3, m3.basic, 4, 4) && !tile(4, 4).obj && tile(5, 4).surface && tile(5, 4).surface.id === 'oil', 'a shot platter spills its hollandaise (oil)');
    // the coffee machine: never an attack target (it is what the party protects), even outside its own fight
    quiet({ heroes: [H(1, 4)], enemies: [E(8, 8, 'a2_zombie_unpaid')] });
    act(function () { DD.Act.placeObject(4, 4, 'a2_coffee_machine'); });
    const m4 = heroOf('test_mage');
    t.ok(!Tg.objectTargetable(tile(4, 4).obj) && !Tg.isValidTarget(m4, m4.basic, 4, 4), 'nobody aims at the coffee machine');
    sanity(t, 'act 2 objects (rules run)');
  });

  // ---- finish (Nov 14): playtest desc-sweep-4 --------------------------------------------------------------------------
  T.suite('enemies_act2: finish — rule lines give the hits of THIS fight (casual ×0.8, brutal ×1.05), a codex card the raw numbers', function (t) {
    const n0 = DD.problems.length;
    const CASES = [['a2_zombie_unpaid', 'a2_zombie_overtime', '(N)'], ['a2_banshee', 'a2_banshee_scream', '(N + Stun'], ['a2_gargoyle', 'a2_gargoyle_dive', '(N to it']];
    ['casual', 'normal', 'brutal'].forEach(function (diff) {
      DD.Combat.sandbox({ w: 9, h: 9, seed: 3, enemyAi: false, difficulty: diff, heroes: [{ id: 'test_knight', x: 1, y: 1 }],
        enemies: CASES.map(function (c, i) { return { id: c[0], x: 6, y: 2 + 2 * i }; }),
        objective: { type: 'custom', text: 'ea2' }, encounter: { id: 'ea2_finish', checkObjective: function () { return null; } } });
      const f = DD.Combat.state.difficulty.dmg;
      CASES.forEach(function (c) {
        const u = DD.Combat.state.units.filter(function (x) { return x.defId === c[0]; })[0];
        const want = Math.round(DD.skillLevel(DD.getSkill(c[1]), 1).dmg * f);
        const txt = DD.getEnemy(c[0]).passive.desc(u);
        t.ok(txt.indexOf(c[2].replace('N', want)) >= 0, diff + ' ' + c[0] + ': ' + c[2].replace('N', want) + ' (×' + f + ') — ' + txt);
      });
    });
    CASES.forEach(function (c) {
      const raw = DD.skillLevel(DD.getSkill(c[1]), 1).dmg;
      t.ok(DD.getEnemy(c[0]).passive.desc(null).indexOf(c[2].replace('N', raw)) >= 0, c[0] + ': a codex card reads the raw ' + raw);
    });
    t.ok(!/\d+ lightning damage/.test(DD.getEnemy('a2_tesla_coil').desc), 'the Tesla Coil card quotes no number it can\'t keep (its ability row shows the arc)');
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });

  // ---- finish review (Nov 14): lead decision D5 on the real Bone Pile ------------------------------------------------
  T.suite('enemies_act2: finish review — D5: AutoPlay breaks a real Bone Pile for every hero, flyers included (the stomp stays a walker\'s)', function (t) {
    const n0 = DD.problems.length;
    const def = DD.getObject('a2_bone_pile');
    [false, true].forEach(function (flying) {
      DD.Combat.sandbox({ w: 10, h: 10, seed: 'ea2-d5', noPlan: true, enemyAi: false, heroes: [{ id: 'test_mage', x: 1, y: 4 }],
        enemies: [{ id: 'test_grunt', x: 9, y: 9 }], objects: [{ x: 4, y: 4, id: 'a2_bone_pile' }],
        objective: { type: 'custom', text: 'ea2' }, encounter: { id: 'ea2_d5', checkObjective: function () { return null; } } });
      const m = DD.Combat.heroes()[0], tl = DD.Grid.tile(4, 4);
      m.flags = Object.assign({}, m.flags, { flying: flying });
      DD.Act.addStatus(m, 'root', { turns: 2 });
      const who = flying ? 'a flyer' : 'a walker';
      t.ok(def.autoplay(m, tl.obj, tl, DD.Combat.state, 'break') > 0, who + ': breaking it (a shot, a Smash) is worth it');
      t.eq(def.autoplay(m, tl.obj, tl, DD.Combat.state, 'step') > 0, !flying, who + ': stepping on it ' + (flying ? 'does nothing (no stomp from the air)' : 'stomps it'));
      DD.AutoPlay.takeTurn();
      t.ok(!tl.obj, who + ' (rooted, 3 tiles off) shoots the pile to bits on its own turn');
    });
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });

  // ---- v3.7 "Fair Fights" (B1 `v37:enemies-12`, plan §2.0, §2.1): move or shoot, wind-ups, the new kinds, rosters ----
  /**
   * Run `id`'s real planner after a walk this turn: a wrapper walks it from `from` to `to`, pins it there (mov 0, so the
   * planner can't walk on into melee) and calls the def's own ai. Control: the same tile, no walk. Returns
   * { walked: [skills used], still: [skills used] }.
   */
  function afterWalk(cfg, id, from, to, setup) {
    const def = DD.getEnemy(id), real = def.ai;
    const run = function (walk) {
      quiet(Object.assign({ w: 11, h: 9 }, cfg, { enemies: [E(walk ? from.x : to.x, walk ? from.y : to.y, id)].concat(cfg.more || []) }));
      const u = byDef(id)[0];
      if (setup) setup(u);
      const rec = recorder();
      def.ai = function (unit, api) {
        if (walk) api.moveTo(unit, to.x, to.y);
        unit.mov = 0;
        return real(unit, api);
      };
      try { turn(u); } finally { def.ai = real; }
      return { used: rec.usedBy(id), at: pos(u) };
    };
    return { walked: run(true), still: run(false) };
  }

  T.suite('enemies_act2: v3.7 move or shoot — no fromStand attack after a walk, whichever planner (defaultThen, bansheePlan, taPlan, monitorPlan)', function (t) {
    const n0 = DD.problems.length;
    const CASES = [
      { id: 'a2_skeleton_intern', skill: 'a2_intern_coffee', from: { x: 1, y: 4 }, to: { x: 3, y: 4 }, cfg: { heroes: [H(6, 4)] }, planner: 'defaultThen (BRUTE)' },
      { id: 'a2_brunch_cultist', skill: 'a2_cultist_latte', from: { x: 1, y: 4 }, to: { x: 3, y: 4 }, cfg: { heroes: [H(7, 4)] }, planner: 'defaultThen (SUPPORT)',
        setup: function (u) { slotOf(u, 'a2_cultist_summon').cd = 5; } },
      { id: 'a2_pixie_swarm', skill: 'a2_pixie_glitter', from: { x: 1, y: 4 }, to: { x: 3, y: 4 }, cfg: { heroes: [H(7, 4)] }, planner: 'defaultThen (PIXIE)' },
      { id: 'a2_banshee', skill: 'a2_banshee_review', from: { x: 1, y: 4 }, to: { x: 3, y: 4 }, cfg: { heroes: [H(7, 4)] }, planner: 'bansheePlan' },
      { id: 'a2_necro_ta', skill: 'a2_ta_redpen', from: { x: 1, y: 4 }, to: { x: 3, y: 4 }, cfg: { heroes: [H(8, 4)] }, planner: 'taPlan',
        setup: function (u) { slotOf(u, 'a2_ta_raise').cd = 5; slotOf(u, 'a2_ta_detention').cd = 5; } },
      { id: 'a2_hall_monitor', skill: 'a2_monitor_charge', from: { x: 1, y: 4 }, to: { x: 3, y: 4 }, cfg: { heroes: [H(6, 4)] }, planner: 'monitorPlan' },
    ];
    CASES.forEach(function (c) {
      t.ok(DD.AI.fromStand(DD.getSkill(c.skill)), c.skill + ' is flagged fromStand');
      const r = afterWalk(c.cfg, c.id, c.from, c.to, c.setup);
      t.ok(r.still.used.indexOf(c.skill) >= 0, c.id + ' (' + c.planner + '): standing on ' + c.to.x + ',' + c.to.y + ' it uses ' + c.skill + ' (' + r.still.used.join() + ')');
      t.ok(r.walked.at === c.to.x + ',' + c.to.y && r.walked.used.indexOf(c.skill) < 0, c.id + ' (' + c.planner + '): walked there this turn, ' + c.skill + ' does not fire (' + r.walked.used.join() + ')');
    });
    // the HUD's threat shading and AutoPlay's danger model read a fromStand shot from the unit's own tile only
    quiet({ w: 11, h: 9, heroes: [H(1, 4)], enemies: [E(7, 4, 'a2_banshee')] });
    const b = byDef('a2_banshee')[0];
    slotOf(b, 'a2_banshee_scream').cd = 3;
    const r = DD.AI.reachOf(b);
    t.ok(r.tiles.has('3,4') && !r.tiles.has('2,4') && !r.tiles.has('1,4'), 'the banshee\'s review shades 4 tiles from where she floats, her float not added');
    t.eq(DD.AutoPlay.incomingAt(heroOf('test_mage'), 1, 4).dmg, 0, 'AutoPlay: 6 tiles off she can\'t review the mage next turn');
    t.ok(DD.AutoPlay.incomingAt(heroOf('test_mage'), 3, 4).dmg > 0, 'AutoPlay: 4 tiles off she can');
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });

  T.suite('enemies_act2: v3.7 wind-ups — the wisp\'s zap and Gary\'s throw mark their tiles a turn ahead, land at the start of the owner\'s next turn, a stun cancels them', function (t) {
    const n0 = DD.problems.length;
    // the real turn flow: the wisp winds up, the heroes get their turn, it lands at the start of the wisp's next turn
    live({ w: 11, h: 11, heroes: [H(2, 7), H(2, 8, 'test_cleric')], enemies: [E(6, 4, 'a2_wisp')] });
    let rec = recorder();
    const w = byDef('a2_wisp')[0], mage = heroOf('test_mage'), cler = heroOf('test_cleric');
    mage.maxHp = mage.hp = cler.maxHp = cler.hp = 99;
    DD.Combat.endRound();
    t.ok(w.intents.length === 1 && w.intents[0].windup && w.intents[0].skillId === 'a2_wisp_zap' && w.intents[0].turnsLeft === 1, 'its turn: a Swamp Gas Zap wound up (⏳)');
    const wu = DD.AI.windups().filter(function (x) { return x.unit === w; })[0];
    const marked = wu ? wu.tiles.map(key).sort() : [];
    t.ok(wu && wu.dmg === 6 && marked.length === 2, 'two tiles glow with a 6: the target and the jump (' + marked.join(' ') + ')');
    t.ok(marked.indexOf('2,7') >= 0 && marked.indexOf('2,8') >= 0, 'the mage and the cleric next to her are marked');
    t.ok(rec.dealt('a2_wisp_zap') === 0, 'nothing lands on the turn it is announced');
    t.ok(/start of Will-o'-the-Wisp's next turn/.test(DD.AI.describe(w, w.intents[0]).text), 'it says when it lands');
    // the cleric steps off; the mage stays: only the mage's tile is hit when it lands
    act(function () { DD.Act.teleport(cler, 6, 9); });
    rec.clear();
    DD.Combat.endRound();
    t.eq(rec.dealt('a2_wisp_zap', mage), 6, 'it lands on the marked tile the mage stayed on (6)');
    t.eq(rec.dealt('a2_wisp_zap', cler), 0, 'the cleric stepped off the glow: nothing');
    // a stun cancels it
    live({ w: 11, h: 11, heroes: [H(2, 7), H(2, 8, 'test_cleric')], enemies: [E(6, 4, 'a2_wisp')] });
    rec = recorder();
    const w2 = byDef('a2_wisp')[0];
    DD.Combat.heroes().forEach(function (h) { h.maxHp = h.hp = 99; });
    DD.Combat.endRound();
    t.eq(w2.intents.length, 1, 'wound up');
    act(function () { DD.Act.addStatus(w2, 'stun', { turns: 1 }, heroOf('test_mage')); });
    t.eq(w2.intents.length, 0, 'a Stun cancels the zap at once');
    rec.clear();
    DD.Combat.endRound();
    t.eq(rec.dealt('a2_wisp_zap'), 0, 'and nothing lands');
    // Gary: from where he stands, the throw is wound up at a hero 2-6 tiles away; the hero steps off and it whiffs
    quiet({ w: 10, h: 10, heroes: [H(7, 5)], enemies: [E(2, 5, 'a2_gary'), E(1, 5, 'a2_zombie_unpaid')] });
    rec = recorder();
    const g = byDef('a2_gary')[0], m = heroOf('test_mage');
    turn(g);
    t.ok(g.intents.length === 1 && g.intents[0].skillId === 'a2_gary_throw' && pos(g) === '2,5', 'Gary winds up a throw from where he stands');
    const gt = DD.AI.intentTiles(g, g.intents[0]).map(key);
    t.ok(gt.indexOf('7,5') >= 0 && gt.indexOf('6,5') >= 0 && gt.indexOf('7,4') >= 0, 'the hero\'s tile and the tiles next to it are marked');
    const hm = m.hp;
    act(function () { DD.Act.teleport(m, 7, 8); });
    land(g);
    t.ok(m.hp === hm && rec.dealt('a2_gary_throw') === 0, 'the hero stepped off the marks: the throw lands on nobody');
    // Gary who has to walk to Clobber does not also wind up a throw that turn
    quiet({ w: 10, h: 10, heroes: [H(5, 5)], enemies: [E(2, 5, 'a2_gary'), E(1, 5, 'a2_zombie_unpaid')] });
    rec = recorder();
    const g2 = byDef('a2_gary')[0];
    turn(g2);
    t.ok(rec.usedBy('a2_gary').join() === 'a2_gary_clobber' && g2.intents.length === 0, 'a hero 3 tiles away: he walks up and Clobbers, no throw wound up after the walk');
    // windupOnly: neither is an instant strike in the reach shading or AutoPlay's danger model; Mama's Stomp neither (v3.7)
    ['a2_wisp_zap', 'a2_gary_throw', 'a2_mama_stomp'].forEach(function (id) { t.ok(DD.AI.windupOnly(DD.getSkill(id)), id + ' is windupOnly'); });
    quiet({ w: 11, h: 9, heroes: [H(2, 4)], enemies: [E(6, 4, 'a2_wisp')] });
    const wr = DD.AI.reachOf(byDef('a2_wisp')[0]);
    t.ok(!wr.units.has(heroOf('test_mage').id), 'the wisp shades no instant zap (only Lure, which deals no damage): its wind-up marks show it');
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });

  T.suite('enemies_act2: v3.7 Tenured Mummy — slow, armored, a reach-2 Required Reading, Tied Up in Committee Roots', function (t) {
    const n0 = DD.problems.length;
    const def = DD.getEnemy('a2_tenured_mummy');
    t.ok(def.mov === 2 && def.armor === 2 && def.hp === 30 && def.tier === 'normal', 'slow (move 2), armored (2), 30 HP');
    t.ok(def.resist.fire === 1.5, 'Tenure: it can\'t be fired, but fire disagrees (+50%)');
    // the syllabus: both tiles in front, foes only
    quiet({ heroes: [H(4, 4), H(5, 4, 'test_cleric')], enemies: [E(3, 4, 'a2_tenured_mummy'), E(4, 5, 'a2_zombie_unpaid')] });
    const mu = byDef('a2_tenured_mummy')[0], a = heroOf('test_mage'), b = heroOf('test_cleric'), z = byDef('a2_zombie_unpaid')[0];
    const ha = a.hp, hb = b.hp;
    now(mu, 'a2_mummy_syllabus', { x: 4, y: 4 });
    t.ok(ha - a.hp === 7 && hb - b.hp === 7, 'Required Reading: 7 to each foe on the 2 tiles in front');
    // a coworker in the line is spared
    quiet({ heroes: [H(5, 4)], enemies: [E(3, 4, 'a2_tenured_mummy'), E(4, 4, 'a2_zombie_unpaid')] });
    const z2 = byDef('a2_zombie_unpaid')[0], m2 = heroOf('test_mage'), h2 = m2.hp;
    now(byDef('a2_tenured_mummy')[0], 'a2_mummy_syllabus', { x: 4, y: 4 });
    t.ok(h2 - m2.hp === 7 && z2.hp === z2.maxHp, 'it reaches over a coworker, sparing it');
    t.eq(z.hp, z.maxHp, '(the first zombie was never in the line)');
    // the tape: 3 + Root
    quiet({ heroes: [H(5, 4)], enemies: [E(3, 4, 'a2_tenured_mummy')] });
    const m3 = heroOf('test_mage'), h3 = m3.hp;
    now(byDef('a2_tenured_mummy')[0], 'a2_mummy_tape', m3);
    t.ok(h3 - m3.hp === 3 && has(m3, 'root'), 'Tied Up in Committee: 3 and Rooted');
    // its turn: tape the hero first (not yet Rooted), slam on the next; it sticks to the hero next to it
    quiet({ w: 10, h: 10, heroes: [H(4, 4)], enemies: [E(3, 4, 'a2_tenured_mummy')] });
    let rec = recorder();
    const mu4 = byDef('a2_tenured_mummy')[0], m4 = heroOf('test_mage');
    turn(mu4);
    t.eq(rec.usedBy('a2_tenured_mummy').join(), 'a2_mummy_tape', 'first: Tied Up in Committee on the hero next to it');
    rec.clear();
    turn(mu4);
    t.eq(rec.usedBy('a2_tenured_mummy').join(), 'a2_mummy_syllabus', 'then (already Rooted, tape cooling down): Required Reading');
    // slow: a hero 5 tiles off is out of its reach this turn (2 to walk + 2 to reach = 4)
    quiet({ w: 10, h: 10, heroes: [H(6, 4)], enemies: [E(1, 4, 'a2_tenured_mummy')] });
    rec = recorder();
    const mu5 = byDef('a2_tenured_mummy')[0], h5 = heroOf('test_mage').hp;
    turn(mu5);
    t.ok(rec.usedBy('a2_tenured_mummy').length === 0 && heroOf('test_mage').hp === h5 && pos(mu5) === '3,4', 'a hero 5 tiles away: it shuffles 2 closer, nothing lands');
    // AoO: the syllabus (a 'dir' line) is its attack of opportunity
    t.eq((DD.Act.opportunitySlot(mu5) || {}).id, 'a2_mummy_syllabus', 'walking away from it provokes Required Reading');
    // the threat shading: 2 to walk + 2 to reach
    const r = DD.AI.reachOf(mu5);
    t.ok(r.tiles.has('7,4') && !r.tiles.has('8,4'), 'its reach shades 4 tiles out (move 2 + reach 2), not 5');
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });

  T.suite('enemies_act2: v3.7 Hall Monitor Skeleton — lines up, then No Running in the Halls! from where it stands (8 + Slowed)', function (t) {
    const n0 = DD.problems.length;
    const def = DD.getEnemy('a2_hall_monitor'), ch = DD.getSkill('a2_monitor_charge');
    t.ok(DD.AI.fromStand(ch) && def.tags.indexOf('skeleton') >= 0, 'the charge is fromStand; it is a skeleton (Dave Prime has words for it)');
    // the charge: down a straight line, stops at the first foe, 8 + Slowed for the hero's next turn
    quiet({ heroes: [H(5, 4)], enemies: [E(2, 4, 'a2_hall_monitor')] });
    const hm = byDef('a2_hall_monitor')[0], m = heroOf('test_mage'), hp = m.hp;
    now(hm, 'a2_monitor_charge', { x: 3, y: 4 });
    t.ok(hp - m.hp === 8 && has(m, 'slow') && pos(hm) === '4,4', 'it runs 2 tiles and hits the mage (8), knocked down (Slowed)');
    t.eq(DD.Act.getStatus(m, 'slow').turns, 1, 'Slowed for the hero\'s next turn');
    // stopped by a coworker in the way
    quiet({ heroes: [H(5, 4)], enemies: [E(2, 4, 'a2_hall_monitor'), E(3, 4, 'a2_zombie_unpaid')] });
    const m2 = heroOf('test_mage'), h2 = m2.hp;
    now(byDef('a2_hall_monitor')[0], 'a2_monitor_charge', { x: 3, y: 4 });
    t.ok(m2.hp === h2 && pos(byDef('a2_hall_monitor')[0]) === '2,4', 'a coworker in the hall stops it before it starts');
    // its turn, nobody in line and nobody it can reach to hit: it lines up (2-3 tiles down a clear line from a hero), nothing else
    quiet({ w: 10, h: 10, heroes: [H(5, 4)], enemies: [E(2, 2, 'a2_hall_monitor')] });
    let rec = recorder();
    const hm3 = byDef('a2_hall_monitor')[0], m3 = heroOf('test_mage');
    m3.maxHp = m3.hp = 99;
    const h3 = m3.hp;
    turn(hm3);
    const lined = (hm3.x === m3.x || hm3.y === m3.y) && dist(hm3, m3) >= 2 && dist(hm3, m3) <= 3;
    t.ok(rec.usedBy('a2_hall_monitor').length === 0 && m3.hp === h3, 'no attack on the turn it walks');
    t.ok(lined, 'it lines up 2-3 tiles from the hero in a straight line (' + pos(hm3) + ')');
    // ... and charges on its next turn if the hero stays on its line
    rec.clear();
    turn(hm3);
    t.ok(rec.usedBy('a2_hall_monitor').join() === 'a2_monitor_charge' && h3 - m3.hp === 8 && has(m3, 'slow'), 'next turn: No Running in the Halls! (8 + Slowed)');
    // next to a hero with the charge cooling down: Hall Pass, Please (6); it sticks to that one
    rec.clear();
    const h4 = m3.hp;
    turn(hm3);
    t.ok(rec.usedBy('a2_hall_monitor').join() === 'a2_monitor_pass' && h4 - m3.hp === 6, 'charge cooling down, the hero next to it: Hall Pass, Please (6)');
    // the threat shading reads the charge from where it stands only (3 tiles), never after its walk
    quiet({ w: 11, h: 9, heroes: [H(1, 4)], enemies: [E(7, 4, 'a2_hall_monitor')] });
    const hm5 = byDef('a2_hall_monitor')[0];
    slotOf(hm5, 'a2_monitor_pass').cd = 9;   // (the hall pass would shade its walk)
    const r = DD.AI.reachOf(hm5);
    t.ok(r.tiles.has('4,4') && !r.tiles.has('3,4'), 'its charge shades 3 tiles from where it stands, its walk not added');
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });

  T.suite('enemies_act2: v3.7 rosters — one shooter became a melee unit in five normal encounters', function (t) {
    const list = function (id) { return (DD.getEncounter(id).enemies || []).map(function (e) { return e.id + '×' + (e.n === undefined ? 1 : e.n); }).sort().join(' '); };
    t.eq(list('a2_unpaid_internship'), 'a2_brunch_cultist×1 a2_skeleton_intern×2 a2_zombie_unpaid×3', 'The Unpaid Internship: the banshee became a zombie');
    t.eq(list('a2_follow_the_lights'), 'a2_skeleton_intern×2 a2_tenured_mummy×1 a2_wisp×1 a2_zombie_unpaid×2', 'Don\'t Follow the Lights: 1 wisp (was 2) and a Tenured Mummy');
    t.eq(list('a2_graveyard_shift'), 'a2_banshee×1 a2_hall_monitor×1 a2_skeleton_intern×2 a2_zombie_unpaid×2', 'Graveyard Shift: a Hall Monitor Skeleton instead of the wisp');
    t.eq(list('a2_last_coffee'), 'a2_skeleton_intern×3 a2_tenured_mummy×1 a2_zombie_unpaid×2', 'The Last Coffee: a Tenured Mummy instead of the banshee');
    t.eq(list('a2_bottomless_brunch'), 'a2_brunch_cultist×2 a2_hollandaise×2 a2_zombie_unpaid×2', 'Bottomless Brunch: a second hollandaise instead of the pixies');
  });

  // [v37:enemies-12:review] the plan §2.1 numbers as data AND as what the targeting allows (a range one tile further, a
  // pillar in the way), plus the desc saying each of them, so a later tuning pass can't drift one without the other.
  T.suite('enemies_act2: v3.7 numbers — ranges, line of sight, move or shoot and wind-ups as the plan\'s table says (data, targeting, descs)', function (t) {
    const n0 = DD.problems.length;
    // [user, skill, max range, line of sight needed, fromStand, windupOnly, cooldown]
    const TABLE = [
      ['a2_skeleton_intern', 'a2_intern_coffee', 3, true, true, false, 2],
      ['a2_wisp', 'a2_wisp_zap', 4, true, false, true, 0],
      ['a2_pixie_swarm', 'a2_pixie_glitter', 4, true, true, false, 1],
      ['a2_banshee', 'a2_banshee_review', 4, true, true, false, 0],
      ['a2_brunch_cultist', 'a2_cultist_latte', 4, true, true, false, 0],
      ['a2_tesla_coil', 'a2_coil_arc', 4, true, false, false, 0],
      ['a2_necro_ta', 'a2_ta_redpen', 5, true, true, false, 0],
      ['a2_gary', 'a2_gary_throw', 6, false, false, true, 2],
    ];
    /** Can `id` standing on 1,4 target a hero d tiles east of it (a pillar on 2,4 if asked)? */
    const canHit = function (id, sk, d, pillar) {
      quiet({ w: 11, h: 9, heroes: [H(1 + d, 4)], enemies: [E(1, 4, id)], objects: pillar ? [{ x: 2, y: 4, id: 'pillar' }] : [] });
      const u = byDef(id)[0];
      return DD.Targeting.validTargets(u, slotOf(u, sk)).some(function (p) { return p.x === 1 + d && p.y === 4; });
    };
    TABLE.forEach(function (r) {
      const s = DD.getSkill(r[1]), d = DD.AI.skillDesc(s, 1, null);
      t.ok(s.target.range[1] === r[2] && (s.target.los !== false) === r[3], r[1] + ': range ' + r[2] + ', line of sight ' + (r[3] ? 'needed' : 'not needed'));
      t.ok(DD.AI.fromStand(s) === r[4] && DD.AI.windupOnly(s) === r[5] && (s.cooldown || 0) === r[6],
        r[1] + ': fromStand ' + r[4] + ', windupOnly ' + r[5] + ', cooldown ' + r[6]);
      t.ok(canHit(r[0], r[1], r[2]) && !canHit(r[0], r[1], r[2] + 1), r[1] + ': a hero ' + r[2] + ' tiles off is a target, ' + (r[2] + 1) + ' tiles off is not');
      t.eq(canHit(r[0], r[1], 2, true), !r[3], r[1] + ': a pillar in the way ' + (r[3] ? 'blocks it' : 'does not block it'));
      t.ok(d.indexOf(r[2] + ' tiles') >= 0 && (/line of sight/.test(d) === r[3]), r[1] + ': the desc names the range and ' + (r[3] ? 'line of sight' : 'no line of sight'));
      if (r[4]) t.ok(/can't move and use it in the same turn/.test(d), r[1] + ': the desc says it never follows a walk');
      if (r[5]) t.ok(/^⏳ Wind-up/.test(d) && /next turn/.test(d) && /Stun/.test(d), r[1] + ': the desc says it is a wind-up that lands next turn and a Stun stops it');
    });
    // Mama's Stomp and the Hall Monitor's charge (no range of their own)
    t.ok(DD.AI.windupOnly(DD.getSkill('a2_mama_stomp')) && !DD.AI.fromStand(DD.getSkill('a2_mama_stomp')), 'a2_mama_stomp: windupOnly (never an instant 13 in the shading)');
    t.ok(DD.AI.fromStand(DD.getSkill('a2_monitor_charge')) && DD.skillLevel(DD.getSkill('a2_monitor_charge'), 1).len === 3, 'a2_monitor_charge: fromStand, 3 tiles');
    // the coil's own turn honours its sight line: a pillar between it and the only hero → it Overcharges instead
    quiet({ w: 10, heroes: [H(4, 4)], enemies: [E(2, 4, 'a2_tesla_coil'), E(8, 8, 'a2_gary')], objects: [{ x: 3, y: 4, id: 'pillar' }] });
    let rec = recorder();
    const m = heroOf('test_mage'), hp = m.hp;
    turn(byDef('a2_tesla_coil')[0]);
    t.ok(rec.usedBy('a2_tesla_coil').join() === 'a2_coil_overcharge' && m.hp === hp, 'a Tesla Coil with a pillar between it and the hero Overcharges (' + rec.usedBy('a2_tesla_coil').join() + ')');
    quiet({ w: 10, heroes: [H(4, 4)], enemies: [E(2, 4, 'a2_tesla_coil'), E(8, 8, 'a2_gary')] });
    rec = recorder();
    turn(byDef('a2_tesla_coil')[0]);
    t.eq(rec.usedBy('a2_tesla_coil').join(), 'a2_coil_arc', 'in the open it arcs into the hero 2 tiles off');
    t.eq(DD.problems.slice(n0).filter(function (p) { return /^Error in /.test(p); }).length, 0, 'no swallowed errors');
  });
})();
