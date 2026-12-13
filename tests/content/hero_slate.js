/* Dungeons and Degenerates — tests/content/hero_slate.js
 * Suites 'hero_slate: …' for js/data/heroes/slate.js (v2: initiative turns, no telegraphs, no Guard, simple kit):
 * definition + level tables + simplicity rules, Short Fuse (Rage from hits / heals / buffs, the flare), every skill at
 * every level in DD.Combat.sandbox fights (damage vs armor-free fixture foes, statuses lasting exactly the right own
 * turns, throws, crashes, pits, lava, water, walls, map edges, objects, grapple holds and drags, cooldowns, ranges;
 * D9 sustain: Hold Still holds until the end of Slate's next turn(s), Stress Ball squeezes the held foe for a self-heal),
 * the signature, the items, combos with other heroes (fixtures; Betty, Corelos, Hjalmar and Valdris when loaded),
 * attacks of opportunity (he provokes and makes them; a held foe never strikes its holder; a foe Taunted by Get Off My
 * Lawn lets allies walk off it; throws, slams, pulls, drags and Air Mail never provoke), previews vs reality, v2 edge cases
 * (disabled users, deaths mid-skill, no AP, not his turn) and AutoPlay battles with party [slate, test_knight,
 * test_cleric, test_mage] against the fixture encounters of acts 1-3 at levels 1 / 3 / 5.
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  const POOL = ['sla_hold_still', 'sla_personal_space', 'sla_rocks_fall', 'sla_air_mail', 'sla_foot_down', 'sla_lawn',
    'sla_rock_bottom', 'sla_gasket', 'sla_get_over_here', 'sla_stress_ball'];
  const ALL_SKILLS = ['sla_love_tap', 'sla_tantrum'].concat(POOL);
  const L5_HP = 32 + 4 * 4;   // Slate at level 5 (the default in these sandboxes)
  // words for mechanics v2 removed (DESIGN §4.1): nothing of Slate's may still promise them
  const REMOVED = /telegraph|intent|\bguard\b|cancel|planning|next round|starts? (each|every|the) (fight|combat)/i;

  // ---- helpers ------------------------------------------------------------------------------------
  /**
   * Sandbox fight, Slate first (heroes first, then foes, in the listed order). Foes pass every turn unless o.ai.
   * o: { w, h, seed, ai, noPlan, initiative, order, slate: { x, y, level, skills, items }, allies, enemies, objects,
   * terrain, surfaces, objective }.
   */
  function fight(o) {
    o = o || {};
    const s = DD.Combat.sandbox({
      w: o.w || 9, h: o.h || 9, seed: o.seed || 11, enemyAi: o.ai ? undefined : false, noPlan: !!o.noPlan,
      initiative: o.initiative, order: o.order,
      objective: o.objective || { type: 'custom', text: 'Slate test' },
      encounter: o.objective ? null : { id: 'sla_test_arena', checkObjective: function () { return null; } },
      heroes: [Object.assign({ id: 'slate', x: 2, y: 4, level: 5 }, o.slate || {})].concat(o.allies || []),
      enemies: o.enemies || [], objects: o.objects || [], terrain: o.terrain, surfaces: o.surfaces,
    });
    const u = s.units.filter(function (x) { return x.defId === 'slate'; })[0];
    return { s: s, u: u };
  }
  function at(x, y) { return DD.Grid.unitAt(x, y); }
  function has(u, id) { return DD.Act.hasStatus(u, id); }
  function st(u, id) { return DD.Act.getStatus(u, id); }
  function slotOf(u, id) { return DD.Combat.slotsOf(u).filter(function (sl) { return sl.id === id; })[0]; }
  function rage(u) { return DD.Slate.rage(u); }
  function setRage(u, n) {
    DD.Act.removeStatus(u, 'sla_rage', { silent: true });
    if (n > 0) DD.Slate.gainRage(u, n);
  }
  function use(u, id, x, y) {
    const sl = slotOf(u, id);
    if (!sl) return 'no slot';
    const ok = DD.Combat.canUse(u, sl);
    if (ok !== true) return ok;
    if (!DD.Targeting.isValidTarget(u, sl, x, y)) return 'invalid target ' + x + ',' + y;
    return DD.Combat.useSkill(u, sl, x, y) ? true : 'useSkill failed';
  }
  function valid(u, id, x, y) { const sl = slotOf(u, id); return !!sl && DD.Targeting.isValidTarget(u, sl, x, y); }
  function L(id, lv) { return DD.skillLevel(DD.getSkill(id), lv); }
  function desc(id, lv, user) { return DD.skillDesc(DD.getSkill(id), lv, user || null); }
  function noErrors(t, label, from) {
    const errs = DD.problems.slice(from).filter(function (w) { return /^Error in /.test(w); });
    t.eq(errs.length, 0, label + ': no swallowed errors' + (errs.length ? ' — ' + errs[0].slice(0, 160) : ''));
  }
  /** Ends the current hero turn: the AI turns that follow resolve inside; returns at the next hero turn. */
  function pass() { return DD.Combat.endTurn(); }
  /** Pass every turn (other heroes' too) until it is u's turn again. */
  function untilTurnOf(u) {
    for (let i = 0; i < 12; i++) {
      const s = DD.Combat.state;
      if (!s || s.result) return false;
      pass();
      if (DD.Combat.current() === u) return true;
    }
    return false;
  }

  // ---- definition -------------------------------------------------------------------------------------
  T.suite('hero_slate: definition, simplicity rules and level tables', function (t) {
    const h = DD.getHero('slate');
    t.ok(!!h, 'hero registered');
    if (!h) return;
    t.ok(h.stats.hp >= 20 && h.stats.hp <= 36 && h.stats.ap === 3 && h.stats.mov >= 3 && h.stats.mov <= 5, 'DESIGN §5 L1 stats');
    t.eq(h.stats.init, -2, 'v2: initiative modifier −2 (golems are slow)');
    t.ok(h.growth.hp >= 3 && h.growth.hp <= 5, 'growth +3-5 HP');
    t.ok(h.flags && h.flags.immovable === true, 'immovable');
    t.eq(h.unlock, null, 'v2: available from the start (unlock: null)');
    t.ok(h.complexity <= 2, 'simplified (complexity ' + h.complexity + ')');
    t.ok(!!h.blurb && h.blurb.split('.').length >= 3 && !!h.color && !!h.epithet && !!h.race && !!h.cls && !!h.role, 'flavor fields');
    t.eq(h.startingSkills.length, 2, 'two starting skills');
    t.ok(h.skillPool.length >= 9 && h.skillPool.length <= 10, 'pool of 9-10 (DESIGN §6 v2: 8-10; registry: 9-11): ' + h.skillPool.length);
    t.eq(JSON.stringify(h.skillPool), JSON.stringify(POOL), 'pool order');
    h.startingSkills.forEach(function (id) { t.ok(h.skillPool.indexOf(id) >= 0, 'starter in pool: ' + id); });
    t.ok(h.skillPool.indexOf(h.basic) < 0 && h.skillPool.indexOf(h.signature) < 0, 'basic / signature not socketable');
    const aps = {};
    ALL_SKILLS.forEach(function (id) {
      const s = DD.getSkill(id);
      t.ok(!!s && s.owner === 'slate', id + ' registered, owner slate');
      if (!s) return;
      t.ok(/^sla_/.test(id), id + ' prefixed');
      t.ok(typeof s.icon === 'string' && s.icon.length > 0 && s.icon.length <= 4, id + ' one emoji icon');
      t.ok(s.flavor && s.flavor.length <= 120, id + ' flavor ≤ 120');
      for (let lv = 1; lv <= s.levels.length; lv++) {
        [null, { id: 'p', statuses: [], flags: {}, data: {}, items: [] }].forEach(function (user) {
          const d = DD.skillDesc(s, lv, user);
          t.ok(d.length > 20 && !/undefined|NaN|\[object/.test(d), id + ' L' + lv + ' desc ' + (user ? 'with' : 'without') + ' a user: ' + d.slice(0, 60));
        });
        const d = desc(id, lv);
        // DESIGN §6 v2 simplicity: one breath, one verb (+ one rider), no hidden Rage clauses, no removed mechanics.
        // [Nov 18, Deviation in hero-slate.md] Hold Still prints its hold heal as a second sentence: ≤ 250 for it;
        // [v3.7 review, Deviation] Rock Bottom III's free aim + "(a held one first)" + the Stun: ≤ 170
        const cap = id === 'sla_hold_still' ? 250 : id === 'sla_rock_bottom' ? 170 : 160;
        t.ok(d.length <= cap, id + ' L' + lv + ' desc reads in one breath (' + d.length + ' chars ≤ ' + cap + '): ' + d);
        t.ok(!/Rage 3\+|if you are holding|instead\b/i.test(d), id + ' L' + lv + ': no per-skill Rage or holding clauses');
        t.ok(!REMOVED.test(d), id + ' L' + lv + ': no removed v1 mechanics in "' + d + '"');
        const Lv = DD.skillLevel(s, lv);
        if (Lv.dmg) t.ok(new RegExp('(^|[^0-9])' + Lv.dmg + '([^0-9]|$)').test(d), id + ' L' + lv + ' desc shows its damage ' + Lv.dmg);
        aps[DD.resolve(s.ap, Lv, null, 1)] = 1;
      }
      if (h.skillPool.indexOf(id) >= 0) t.eq(s.levels.length, 3, id + ' has 3 levels');
    });
    t.ok(aps[1] && aps[2], 'AP mix of 1 and 2');
    // level III = bigger numbers OR one added rider (DESIGN §6): Rock Bottom adds a Stun, the rest scale
    t.ok(!L('sla_rock_bottom', 2).stun && L('sla_rock_bottom', 3).stun && L('sla_rock_bottom', 3).dmg === L('sla_rock_bottom', 2).dmg, 'Rock Bottom III: one added rider (Stun), same numbers');
    const basic = DD.getSkill(h.basic), sig = DD.getSkill(h.signature);
    t.ok(basic.ap === 1 && basic.levels[0].dmg >= 4 && basic.levels[0].dmg <= 6, 'basic: 1 AP, 4-6 damage');
    t.ok(sig.hype === 100 && sig.levels[0].dmg >= 15 && sig.levels[0].dmg <= 25, 'signature: 100 Hype, 15-25 damage');
    const combos = ALL_SKILLS.filter(function (id) { return DD.getSkill(id).tags.indexOf('combo') >= 0; });
    t.ok(combos.length >= 2 && combos.length <= 3, '2-3 skills tagged as combo setups with other heroes: ' + combos.join(', '));
    // the passive: one rule (two sentences), his comedic core
    const pd = h.passive.desc;
    t.ok(/Rage/.test(pd) && /hits him, heals him or gives him a buff status/.test(pd) && /Block doesn't count/.test(pd) && /\+2 damage/.test(pd), 'passive desc: ' + pd);
    t.ok(pd.split('. ').length <= 2 && pd.length <= 220, 'passive is one clear rule (≤ 220 since the v3.7 lift added the flare guard clause; ' + pd.length + ' chars)');
    // texts that mention removed mechanics or the wrong pronouns
    const narr = (DD.defs.narration.tips || []).filter(function (l) { return /Slate/.test(l); });
    t.ok(narr.length >= 3, 'loading tips about Slate (' + narr.length + ')');
    const texts = [h.blurb, h.role, pd].concat(narr, ['sla_rage', 'sla_grappled'].map(function (id) {
      return DD.getStatus(id).desc({ id: id, stacks: 3, turns: 1, source: null, data: {} });
    }), ['sla_mitts', 'sla_cardigan', 'sla_ledger'].map(function (id) { return DD.getItem(id).desc; }));
    texts.forEach(function (tx) {
      t.ok(!REMOVED.test(tx), 'no removed mechanics: ' + tx.slice(0, 70));
      t.ok(!/\b(she|her|hers)\b/i.test(tx), 'Slate is he/him: ' + tx.slice(0, 70));
    });
    // barks
    const keys = ['select', 'start', 'move', 'kill', 'hurt', 'lowhp', 'downed', 'revive', 'ally_down', 'levelup', 'victory', 'idle', 'signature', 'squeeze'];
    let mentions = 0;
    const named = {};
    keys.forEach(function (k) {
      const lines = h.barks[k] || [];
      t.ok(lines.length >= 4 && lines.length <= 6, 'barks.' + k + ' has 4-6 lines (' + lines.length + ')');
      lines.forEach(function (b) {
        t.ok(typeof b === 'string' && b.length > 0 && b.length <= 70, 'bark ≤ 70 chars: ' + b);
        t.ok(!REMOVED.test(b), 'bark mentions nothing removed: ' + b);
        const m = b.match(/Zarathor|Syllamin|Marbles|Marwyn|Ellaria|Josiah|Sparrow|Corelos|Buga|Kiri|Betty|Basanos|Valdris|Hjalmar|Pebbles/g);
        if (m) { mentions++; m.forEach(function (n) { named[n] = 1; }); }
      });
    });
    t.ok(mentions >= 6 && named.Kiri && named.Betty && named.Basanos && named.Valdris && named.Hjalmar && named.Pebbles,
      'barks name other heroes, the new ones too: ' + Object.keys(named).join(', '));
    // statuses, object, items
    t.ok(!!DD.getStatus('sla_rage') && DD.getStatus('sla_rage').decay === 'never', 'sla_rage: never decays (no drain)');
    const held = DD.getStatus('sla_grappled');
    t.ok(held && held.noMove === true && held.type === 'debuff', 'sla_grappled: an engine noMove debuff (no hidden root)');
    t.ok(!DD.getStatus('sla_grappling'), 'one record per hold: no separate "grappling" status on Slate');
    t.ok(!!DD.getObject('sla_boulder') && typeof DD.getObject('sla_boulder').draw === 'function', 'Boulder object with a painter');
    const items = ['sla_mitts', 'sla_cardigan', 'sla_ledger'].map(DD.getItem);
    t.ok(items.every(function (it) { return it && it.hero === 'slate' && /^sla_/.test(it.id) && !(it.stats && it.stats.block); }), '3 hero items, no stats.block');
    t.ok(items.filter(function (it) { return it.rarity === 'rare'; }).length === 2 && items.some(function (it) { return it.rarity === 'legendary'; }), 'two rares and a legendary');
    t.ok(items.every(function (it) { return !it.hooks || (!it.hooks.onCombatStart && !it.hooks.modifyGuard); }), 'no combat-start freebies, no Guard hooks');
    // [review, v1] his skill names must not collide with anyone else's (his boulder lob was once the DM's "Rocks Fall")
    const others = {};
    Object.keys(DD.defs.skills).forEach(function (k) { const s = DD.getSkill(k); if (s && s.owner !== 'slate') others[String(s.name).toLowerCase()] = k; });
    ALL_SKILLS.forEach(function (id) {
      const nm = String(DD.getSkill(id).name).toLowerCase();
      t.ok(!others[nm], id + ' "' + DD.getSkill(id).name + '" is his own name' + (others[nm] ? ' (also ' + others[nm] + ')' : ''));
    });
  });

  // ---- Short Fuse ---------------------------------------------------------------------------------------
  T.suite('hero_slate: Short Fuse — Rage from hits, heals and buffs; the flare; no drain', function (t) {
    const p0 = DD.problems.length;
    let f = fight({ allies: [{ id: 'test_cleric', x: 1, y: 4 }, { id: 'test_mage', x: 2, y: 7 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 3 }] });
    const u = f.u, cleric = at(1, 4), mage = at(2, 7), g = at(3, 4);
    t.eq(rage(u), 0, 'every fight starts calm (no free Rage)');
    t.ok(DD.Combat.current() === u && u.ap === 3, 'his turn, 3 AP');
    DD.Act.damage(g, u, 4);
    t.eq(rage(u), 1, 'a foe hits him → 1 Rage');
    DD.Act.damage(g, u, 4);
    t.eq(rage(u), 2, 'again → 2');
    t.ok(!DD.Slate.flared(u), 'not flared at 2');
    DD.Act.heal(cleric, u, 3);
    t.eq(rage(u), 3, 'an ally heals him → +1 ("Did I ASK?")');
    t.ok(DD.Slate.flared(u), 'runes flare at 3');
    DD.Act.heal(u, u, 1);
    DD.Act.heal(null, u, 1);
    t.eq(rage(u), 3, 'his own heals and sourceless heals are nobody touching him');
    DD.Act.addStatus(u, 'inspired', { turns: 1 }, cleric);
    t.eq(rage(u), 4, 'an ally buffs him → +1');
    DD.Act.addStatus(u, 'weak', { turns: 1 }, cleric);
    DD.Act.addStatus(u, 'haste', { turns: 1 }, u);
    DD.Act.damage(null, u, 2);
    t.eq(rage(u), 4, 'no Rage from a debuff, his own buff or the floor (sourceless damage)');
    DD.Act.damage(g, u, 4); DD.Act.damage(g, u, 4);
    t.eq(rage(u), 5, 'capped at 5');
    t.eq(st(u, 'sla_rage').stacks, 5, 'status stacks 5');
    setRage(u, 1);
    u.hp = u.maxHp;
    DD.Act.heal(cleric, u, 5);
    t.eq(rage(u), 1, 'a heal at full HP heals nothing: no Rage');
    DD.Act.addStatus(u, 'invulnerable', { turns: 1 }, u);
    DD.Act.damage(g, u, 4);
    t.eq(rage(u), 1, 'a hit that does nothing (invulnerable) is no hit');
    DD.Act.removeStatus(u, 'invulnerable', { silent: true });
    u.block = 10;
    DD.Act.damage(g, u, 4);
    t.eq(rage(u), 2, 'a hit fully absorbed by Block still annoys him');
    DD.Act.damage(mage, u, 2);
    t.eq(rage(u), 3, 'friendly fire counts ("someone else")');
    // the flare: +2 on his skills' damage, nothing below 3 Rage
    setRage(u, 2);
    let hp = g.hp;
    t.eq(use(u, 'sla_love_tap', 3, 4), true, 'Love Tap at Rage 2');
    t.eq(hp - g.hp, 5, 'Love Tap: 5 damage (Rage 2: no flare)');
    t.eq(u.ap, 2, 'Love Tap costs 1 AP');
    setRage(u, 3);
    hp = g.hp;
    t.eq(use(u, 'sla_love_tap', 3, 4), true, 'Love Tap flared');
    t.eq(hp - g.hp, 7, 'Love Tap at 3+ Rage: 5 + 2');
    t.ok(!valid(u, 'sla_love_tap', 4, 4), 'Love Tap is melee only');
    // no drain: quiet rounds keep his Rage; a fresh fight starts at 0 again
    f = fight({ enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    setRage(f.u, 4);
    for (let i = 0; i < 3; i++) DD.Combat.endRound();
    t.eq(rage(f.u), 4, 'three quiet rounds later: still 4 (Rage never drains)');
    t.eq(DD.Combat.state.round, 4, 'round 4');
    f = fight({ enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    t.eq(rage(f.u), 0, 'a new fight: calm again');
    // a downed Slate grumbles about nothing
    f = fight({ allies: [{ id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    DD.Act.damage(null, f.u, 999);
    t.ok(f.u.downed, 'downed');
    DD.Act.damage(at(3, 4), f.u, 3);
    t.eq(rage(f.u), 0, 'downed: no Rage');
    // D9: Stress Ball's heal comes from Slate himself (src = Slate): no Rage; the cleric's heal still annoys him
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }, { id: 'sla_stress_ball', level: 1 }] },
      allies: [{ id: 'test_cleric', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    f.u.hp -= 12;
    t.eq(use(f.u, 'sla_hold_still', 5, 4), true, 'Stress Ball: grab');
    const hpSq = f.u.hp;
    t.eq(use(f.u, 'sla_stress_ball', 5, 4), true, 'Stress Ball: squeeze');
    t.ok(f.u.hp > hpSq && rage(f.u) === 0, 'Stress Ball\'s heal (src = Slate) healed him and gave no Rage (' + (f.u.hp - hpSq) + ' HP, Rage ' + rage(f.u) + ')');
    DD.Act.heal(at(3, 4), f.u, 2);
    t.eq(rage(f.u), 1, 'the cleric\'s heal still does (+1)');
    noErrors(t, 'Short Fuse', p0);
  });

  // ---- Hold Still -----------------------------------------------------------------------------------------
  T.suite('hero_slate: Hold Still — Grappled until the end of his next turn(s) (its own turns held as before), drag, release', function (t) {
    const p0 = DD.problems.length;
    // the bait: a nearly dead mage two steps from the grunt; a free grunt goes for her, a held one can only hit Slate
    function bait(lv, extra) {
      const f = fight(Object.assign({ ai: true, slate: { x: 3, y: 4, skills: [{ id: 'sla_hold_still', level: lv }] },
        allies: [{ id: 'test_mage', x: 6, y: 4, hp: 4 }], enemies: [{ id: 'test_grunt', x: 4, y: 4 }] }, extra || {}));
      return { f: f, u: f.u, g: at(4, 4), mage: at(6, 4) };
    }
    /** Slate's attack of opportunity of this round is used up: nothing but the hold keeps the grunt next to him. */
    function spent(u) { u.oppRound = DD.Combat.state.round; }
    // control 1 (v2 targeting): a free grunt next to him sticks to him (engaged; walking off would eat his Love Tap)
    let c = bait(1);
    t.ok(!!DD.Act.opportunityOf(c.u, c.g), 'control: walking away would provoke Slate');
    t.ok(untilTurnOf(c.u), 'control: a round passes');
    t.ok(c.g.x === 4 && c.g.y === 4 && c.mage.hp === 4 && c.u.hp === L5_HP - 3, 'control: the engaged grunt stays and stabs Slate (4 − 1 armor)');
    // control 2: his reaction spent, the free grunt leaves him for the wounded mage
    c = bait(1);
    spent(c.u);
    t.ok(!DD.Act.opportunityOf(c.u, c.g), 'control: reaction spent, walking away is free');
    t.ok(untilTurnOf(c.u), 'control: a round passes');
    t.ok(!(c.g.x === 4 && c.g.y === 4) && (c.mage.hp < 4 || c.mage.downed), 'control: a free grunt leaves Slate for the wounded mage');
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_hold_still', lv);
      c = bait(lv);
      const u = c.u, g = c.g, mage = c.mage;
      spent(u);   // the hold alone keeps the mage safe
      t.eq(use(u, 'sla_hold_still', 4, 4), true, 'L' + lv + ': used');
      t.eq(g.hp, 14 - Lv.dmg, 'L' + lv + ': ' + Lv.dmg + ' damage');
      t.ok(has(g, 'sla_grappled') && st(g, 'sla_grappled').turns === Lv.turns && st(g, 'sla_grappled').source === u.id, 'L' + lv + ': Grappled for ' + Lv.turns);
      t.ok(DD.Combat.cantMove(g) && !has(g, 'root'), 'L' + lv + ': it can\'t move (an engine noMove hold, no hidden root)');
      t.ok(DD.Slate.heldBy(u) === g && DD.Slate.holderOf(g) === u, 'L' + lv + ': Slate holds it');
      t.eq(slotOf(u, 'sla_hold_still').cd, 2, 'L' + lv + ': cooldown 2');
      t.eq(u.ap, 2, 'L' + lv + ': costs 1 AP');
      t.ok(/Grappled/.test(desc('sla_hold_still', lv)) && new RegExp('next ' + (Lv.turns === 1 ? 'turn' : Lv.turns + ' turns')).test(desc('sla_hold_still', lv)), 'L' + lv + ': desc says how long');
      untilTurnOf(u);   // the mage's turn, the grunt's (held), then round 2: Slate's turn again
      t.ok(DD.Combat.current() === u && DD.Combat.state.round === 2, 'L' + lv + ': back to Slate, round 2');
      t.ok(g.x === 4 && g.y === 4, 'L' + lv + ': the held grunt did not move on its turn');
      t.eq(mage.hp, 4, 'L' + lv + ': the mage is safe');
      // [v3.7] the lock: a held foe (not an elite) can't attack at all, not even its holder
      t.eq(u.hp, L5_HP, 'L' + lv + ': [v3.7] it hit nobody (held, it can\'t attack)');
      t.eq(rage(u), 0, 'L' + lv + ': so nothing annoyed him');
      // D9 retime: the hold counts Slate's turns, so it is still on during his next turn (squeeze, drag or throw it now)
      t.ok(has(g, 'sla_grappled') && st(g, 'sla_grappled').turns === Lv.turns && DD.Slate.heldBy(u) === g,
        'L' + lv + ': still Grappled on Slate\'s round-2 turn (' + (st(g, 'sla_grappled') || {}).turns + ' of his turns left)');
      t.ok(DD.Combat.cantMove(g) && g.x === 4 && g.y === 4, 'L' + lv + ': still next to him, still unable to move');
      if (Lv.turns === 2) {
        spent(u);
        untilTurnOf(u);   // round 3: the grunt's second held turn is over
        t.ok(DD.Combat.state.round === 3 && g.x === 4 && g.y === 4 && mage.hp === 4, 'L' + lv + ': its second turn held too');
        t.ok(has(g, 'sla_grappled') && st(g, 'sla_grappled').turns === 1, 'L' + lv + ': still held on Slate\'s 2nd turn after the grab');
      }
      spent(u);   // this round's reaction too: only the hold kept it here
      pass();     // the end of Slate's turn: he lets go
      t.ok(!has(g, 'sla_grappled') && !DD.Combat.cantMove(g) && !DD.Slate.heldBy(u),
        'L' + lv + ': free at the end of Slate\'s ' + (Lv.turns === 1 ? '' : '2nd ') + 'turn after the grab');
      t.ok(untilTurnOf(u), 'L' + lv + ': another round');
      t.ok(!(g.x === 4 && g.y === 4) && (mage.hp < 4 || mage.downed), 'L' + lv + ': on its next turn it walks off to the wounded mage');
    }
    // the foe acts before Slate: it is held through its next turn, Slate's following turn still holds it, then he lets go
    c = bait(1, { initiative: 'enemiesFirst', noPlan: true });
    t.ok(DD.Combat.current() === c.u && DD.Combat.state.round === 1, 'enemies first: the grunt passed round 1, Slate acts');
    c.u.oppRound = DD.Combat.state.round + 1;   // his round-2 reaction is spent: only the hold keeps the grunt there
    use(c.u, 'sla_hold_still', 4, 4);
    untilTurnOf(c.u);   // the mage, then round 2: the grunt (held), then Slate
    t.ok(DD.Combat.current() === c.u && DD.Combat.state.round === 2, 'round 2, Slate\'s turn');
    t.ok(c.g.x === 4 && c.g.y === 4 && c.mage.hp === 4, 'enemies first: held through its round-2 turn');
    t.ok(has(c.g, 'sla_grappled') && DD.Slate.heldBy(c.u) === c.g, 'enemies first: Slate still holds it on his round-2 turn');
    c.u.oppRound = DD.Combat.state.round + 1;   // and his round-3 reaction
    pass();
    t.ok(!has(c.g, 'sla_grappled') && !DD.Combat.cantMove(c.g), 'enemies first: free at the end of Slate\'s round-2 turn');
    untilTurnOf(c.u);   // the mage, then round 3: the grunt (free), then Slate
    t.ok(!(c.g.x === 4 && c.g.y === 4), 'enemies first: on its round-3 turn it walks off (held for exactly 1 of its turns)');

    // the Grappled desc says when he lets go, counted in his turns
    [1, 3].forEach(function (lv) {
      const Lv = L('sla_hold_still', lv);
      const f2 = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: lv }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
      const g2 = at(5, 4);
      const hd = function () { const s0 = st(g2, 'sla_grappled'); return s0 ? DD.getStatus('sla_grappled').desc(s0) : '(not held)'; };
      const onFoe = [];
      const off = DD.Events.on('turn:end', function (ev) { if (ev && ev.unit === g2) onFoe.push(hd()); });
      use(f2.u, 'sla_hold_still', 5, 4);
      const want = function (n) { return 'lets go at the end of his next ' + (n === 1 ? 'turn' : n + ' turns') + '.'; };
      t.ok(hd().indexOf('Held by Slate') === 0 && hd().indexOf(want(Lv.turns)) >= 0, 'L' + lv + ' desc on the grab turn: ' + hd());
      t.ok(!DD.Slate.releasesThisTurn(g2), 'L' + lv + ': the grab turn is not the release turn');
      for (let k = Lv.turns; k >= 1; k--) {
        untilTurnOf(f2.u);
        t.ok(onFoe.length > 0 && onFoe[onFoe.length - 1].indexOf(want(k)) >= 0, 'L' + lv + ' desc on the foe\'s turn: ' + onFoe[onFoe.length - 1]);
        const d2 = hd();
        t.ok(d2.indexOf(k === 1 ? 'lets go at the end of this turn.' : want(k - 1)) >= 0, 'L' + lv + ' desc on his turn (' + k + ' left): ' + d2);
        t.eq(DD.Slate.releasesThisTurn(g2), k === 1, 'L' + lv + ': releasesThisTurn on his turn with ' + k + ' left');
      }
      off();
      pass();
      t.ok(!has(g2, 'sla_grappled'), 'L' + lv + ': and it was this turn');
    });

    // dragging along
    let f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 2 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    let g = at(5, 4);
    const reach0 = DD.AI.reachOf(g).tiles.size;
    t.eq(use(f.u, 'sla_hold_still', 5, 4), true, 'drag: grabbed');
    // [review v2] the HUD's threat shading knows a held foe can't walk; [v3.7] nor attack: a held grunt threatens nothing
    const reach1 = DD.AI.reachOf(g).tiles;
    t.ok(reach0 > 0 && reach1.size === 0, 'threat shading: held, it threatens nothing (' + reach0 + ' → ' + reach1.size + ')');
    t.ok(DD.Combat.move(f.u, 2, 4), 'drag: Slate walks two tiles west');
    t.ok(f.u.x === 2 && g.x === 3 && g.y === 4, 'drag: the grunt was dragged into the tile behind him (' + g.x + ',' + g.y + ')');
    t.ok(has(g, 'sla_grappled') && DD.Slate.heldBy(f.u) === g, 'drag: still held');
    t.ok(!DD.Combat.canUndo(), 'drag: a drag is a side effect (no undo)');
    // dragged through fire: it walks into the flames he leaves behind
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    g = at(5, 4);
    use(f.u, 'sla_hold_still', 5, 4);
    DD.Act.setSurface(4, 4, 'fire', 3);
    t.ok(DD.Combat.move(f.u, 3, 4), 'fire: Slate steps off the burning tile');
    t.ok(g.x === 4 && has(g, 'burn'), 'fire: the grunt was dragged into the fire and Burns');
    // he walks through a friend: the friend's tile can't take the grunt, so it slips free
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    g = at(5, 4);
    use(f.u, 'sla_hold_still', 5, 4);
    t.ok(DD.Combat.move(f.u, 2, 4), 'through a friend: walked');
    t.ok(f.u.x === 2 && g.x === 4 && !has(g, 'sla_grappled'), 'through a friend: dragged one tile, then it slips free (at ' + g.x + ')');
    // a held foe bleeds when dragged (forced movement)
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    g = at(5, 4);
    use(f.u, 'sla_hold_still', 5, 4);
    DD.Act.addStatus(g, 'bleed', { stacks: 2 }, f.u);
    const bh = g.hp;
    DD.Combat.move(f.u, 3, 4);
    t.eq(bh - g.hp, 2, 'a Bleeding foe bleeds 2 when dragged');
    // separated by someone else's push → released
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 4, y: 3 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    g = at(5, 4);
    use(f.u, 'sla_hold_still', 5, 4);
    DD.Act.push(at(4, 3), g, { x: 1, y: 0 }, 2);
    t.ok(!has(g, 'sla_grappled') && !DD.Combat.cantMove(g) && !DD.Slate.heldBy(f.u), 'pushed apart → released');
    // Slate stunned / asleep / frozen / sheeped / downed → lets go
    ['stun', 'sleep', 'frozen', 'sheep', 'downed'].forEach(function (sid) {
      const f3 = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 3 }] }, allies: [{ id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
      const g3 = at(5, 4);
      use(f3.u, 'sla_hold_still', 5, 4);
      if (sid === 'downed') DD.Act.damage(null, f3.u, 999);
      else DD.Act.addStatus(f3.u, sid, { turns: 1 }, g3);
      t.ok(!has(g3, 'sla_grappled'), sid + ' Slate → he lets go');
    });
    // one hold at a time; the victim dies → nothing left over
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 2 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 3, y: 4 }] });
    const ga = at(5, 4), gb = at(3, 4);
    use(f.u, 'sla_hold_still', 5, 4);
    slotOf(f.u, 'sla_hold_still').cd = 0;
    t.eq(use(f.u, 'sla_hold_still', 3, 4), true, 'grab a second foe');
    t.ok(!has(ga, 'sla_grappled') && has(gb, 'sla_grappled') && DD.Slate.heldBy(f.u) === gb, 'only one hold at a time');
    DD.Act.kill(gb, f.u);
    t.ok(!DD.Slate.heldBy(f.u), 'victim died → nobody held');
    // immovable foes can't be held; a pushable boss can (it just can't walk off)
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, enemies: [{ id: 'test_brute', x: 5, y: 4 }, { id: 'test_boss', x: 4, y: 6 }] });
    t.ok(!valid(f.u, 'sla_hold_still', 5, 4), 'an immovable brute is too heavy to hold');
    const why = DD.Targeting.pure(function () { return DD.getSkill('sla_hold_still').target.canTarget(DD.Targeting.buildCtx(f.u, slotOf(f.u, 'sla_hold_still'), { x: 5, y: 4 })); });
    t.ok(typeof why === 'string' && /heavy/i.test(why), 'it says why: ' + why);
    const boss = at(4, 6);
    DD.Act.teleport(f.u, 4, 5, { fx: false, noEnter: true });
    t.eq(use(f.u, 'sla_hold_still', 4, 6), true, 'the (pushable) Test Overlord can be grabbed');
    t.ok(has(boss, 'sla_grappled') && DD.Combat.cantMove(boss), 'and can\'t walk off');
    noErrors(t, 'Hold Still', p0);
  });

  // ---- Stress Ball (D9 sustain: healing while grappling) ------------------------------------------------------
  T.suite('hero_slate: Stress Ball — squeeze the foe you\'re holding: damage, and you heal', function (t) {
    const p0 = DD.problems.length;
    const def = DD.getSkill('sla_stress_ball');
    t.ok(def.tags.indexOf('heal') < 0, 'no \'heal\' tag: it must not make him a healer (REQ.healer)');
    t.ok(def.ap === 1 && def.cooldown === 1 && def.kind === 'attack', '1 AP, cooldown 1, an attack');
    t.ok(def.target.objects === false, 'he squeezes foes, not crates');
    t.eq(DD.getHero('slate').skillPool[DD.getHero('slate').skillPool.length - 1], 'sla_stress_ball', 'appended to the end of his pool');
    t.ok(DD.getHero('slate').startingSkills.indexOf('sla_stress_ball') < 0, 'not a starter (Hold Still and Personal Space are)');
    const sqLog = function (s, from) { return s.log.slice(from).filter(function (e) { return /like a stress ball/.test(e.text); }); };
    function setup(lv, extra) {
      const f = fight(Object.assign({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }, { id: 'sla_stress_ball', level: lv }] },
        enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 3, y: 4, hpMult: 3 }] }, extra || {}));
      return { f: f, u: f.u, g: at(5, 4), other: at(3, 4) };
    }
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_stress_ball', lv);
      t.eq(desc('sla_stress_ball', lv), 'Squeeze the foe you\'re holding: ' + Lv.dmg + ' damage, and you heal ' + Lv.heal + ' HP.', 'L' + lv + ' desc');
      const c = setup(lv);
      const u = c.u, g = c.g;
      u.hp -= 10;
      t.ok(!valid(u, 'sla_stress_ball', 5, 4) && !valid(u, 'sla_stress_ball', 3, 4), 'L' + lv + ': nobody held, nothing to squeeze');
      const why = DD.Targeting.pure(function () { return def.target.canTarget(DD.Targeting.buildCtx(u, slotOf(u, 'sla_stress_ball'), { x: 3, y: 4 })); });
      t.eq(why, 'Grab it first (Hold Still).', 'L' + lv + ': it says why');
      t.eq(use(u, 'sla_hold_still', 5, 4), true, 'L' + lv + ': grabbed');
      t.ok(valid(u, 'sla_stress_ball', 5, 4) && !valid(u, 'sla_stress_ball', 3, 4), 'L' + lv + ': only the held foe is a target, not the other adjacent one');
      const ghp = g.hp, hp = u.hp, ap = u.ap, l0 = c.f.s.log.length;
      t.eq(use(u, 'sla_stress_ball', 5, 4), true, 'L' + lv + ': squeezed');
      t.eq(ghp - g.hp, Lv.dmg, 'L' + lv + ': the held foe takes ' + Lv.dmg);
      t.eq(u.hp - hp, Lv.heal, 'L' + lv + ': Slate heals ' + Lv.heal);
      t.eq(ap - u.ap, 1, 'L' + lv + ': 1 AP');
      t.eq(slotOf(u, 'sla_stress_ball').cd, 1, 'L' + lv + ': cooldown 1');
      t.eq(rage(u), 0, 'L' + lv + ': no Rage from his own heal, nor from the squeeze');
      t.ok(has(g, 'sla_grappled') && DD.Slate.heldBy(u) === g, 'L' + lv + ': still holding it');
      t.eq(sqLog(c.f.s, l0).length, 1, 'L' + lv + ': the log says he squeezed it like a stress ball');
      t.eq(c.other.hp, 42, 'L' + lv + ': the other grunt is untouched');
    }
    // the flare: at 3+ Rage the squeeze deals +2 (an ordinary skill hit)
    let c = setup(1);
    c.u.hp -= 10;
    use(c.u, 'sla_hold_still', 5, 4);
    setRage(c.u, 3);
    let ghp = c.g.hp, hp = c.u.hp;
    t.eq(use(c.u, 'sla_stress_ball', 5, 4), true, 'flared: squeezed');
    t.eq(ghp - c.g.hp, 3 + 2, 'flared: 3 + 2 damage');
    t.ok(c.u.hp - hp === 4 && rage(c.u) === 3, 'flared: heals 4, Rage unchanged (' + rage(c.u) + ')');
    // a squeeze that kills still heals him, and the hold is gone with the foe
    c = setup(2);
    c.u.hp -= 10;
    use(c.u, 'sla_hold_still', 5, 4);
    c.g.hp = 2;
    hp = c.u.hp;
    t.eq(use(c.u, 'sla_stress_ball', 5, 4), true, 'kill: squeezed');
    t.ok(c.g.dead || c.g.downed, 'kill: the foe popped');
    t.eq(c.u.hp - hp, L('sla_stress_ball', 2).heal, 'kill: he still heals ' + L('sla_stress_ball', 2).heal);
    t.ok(!DD.Slate.heldBy(c.u), 'kill: nobody held any more');
    // full HP: the squeeze still hurts, the heal is 0 and there is no log line
    c = setup(1);
    use(c.u, 'sla_hold_still', 5, 4);
    ghp = c.g.hp;
    let l0 = c.f.s.log.length;
    t.eq(use(c.u, 'sla_stress_ball', 5, 4), true, 'full HP: squeezed');
    t.ok(ghp - c.g.hp === 3 && c.u.hp === c.u.maxHp, 'full HP: 3 damage, nothing to heal');
    t.eq(sqLog(c.f.s, l0).length, 0, 'full HP: no stress-ball log line');
    // the retime: grab on one turn, squeeze on the next (the hold lasts until the end of his next turn)
    c = setup(1);
    c.u.hp -= 10;
    t.eq(use(c.u, 'sla_hold_still', 5, 4), true, 'next turn: grabbed');
    t.ok(untilTurnOf(c.u) && DD.Combat.state.round === 2, 'next turn: round 2, Slate\'s turn');
    t.ok(has(c.g, 'sla_grappled') && valid(c.u, 'sla_stress_ball', 5, 4), 'next turn: still held, so it can be squeezed');
    ghp = c.g.hp; hp = c.u.hp;
    t.eq(use(c.u, 'sla_stress_ball', 5, 4), true, 'next turn: squeezed');
    t.ok(ghp - c.g.hp === 3 && c.u.hp - hp === 4, 'next turn: 3 damage, heals 4');
    pass();
    t.ok(!has(c.g, 'sla_grappled'), 'next turn: and he lets go at its end');
    // III: two squeezes per grab (the grab turn, then his 2nd turn after it; cooldown 1 skips the one between)
    c = setup(3, { slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 3 }, { id: 'sla_stress_ball', level: 3 }] } });
    c.u.hp -= 20;
    use(c.u, 'sla_hold_still', 5, 4);
    t.eq(use(c.u, 'sla_stress_ball', 5, 4), true, 'III: squeeze on the grab turn');
    untilTurnOf(c.u);
    t.ok(has(c.g, 'sla_grappled') && DD.Combat.canUse(c.u, slotOf(c.u, 'sla_stress_ball')) !== true, 'III: still held next turn, Stress Ball cooling down');
    untilTurnOf(c.u);
    t.ok(has(c.g, 'sla_grappled') && DD.Combat.state.round === 3, 'III: still held on his 2nd turn after the grab');
    t.eq(use(c.u, 'sla_stress_ball', 5, 4), true, 'III: the second squeeze');
    pass();
    t.ok(!has(c.g, 'sla_grappled'), 'III: then he lets go');
    // [review sustain] the retime tip, word for word: "at least until the end of his next turn" (III holds 2), and next
    // turn he can drag it, throw it or squeeze it
    const tip = (DD.defs.narration.tips || []).filter(function (l) { return /Slate holds on/.test(l); })[0] || '';
    t.ok(/at least until the end of his next turn/.test(tip) && /drag it, throw it or squeeze it next turn/.test(tip) && tip.length <= 140, 'the retime tip is exact at every level: ' + tip);
    [1, 3].forEach(function (lv) {
      const sk = [{ id: 'sla_hold_still', level: lv }, { id: 'sla_personal_space', level: 1 }];
      let f = fight({ w: 11, slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
      let g = at(5, 4);
      use(f.u, 'sla_hold_still', 5, 4);
      untilTurnOf(f.u);
      t.ok(has(g, 'sla_grappled'), 'tip L' + lv + ': still held on his next turn');
      t.eq(use(f.u, 'sla_personal_space', 5 + L('sla_personal_space', 1).range, 4), true, 'tip L' + lv + ': he throws the held foe next turn');
      t.ok(g.x === 5 + L('sla_personal_space', 1).range && !has(g, 'sla_grappled') && !DD.Slate.heldBy(f.u), 'tip L' + lv + ': thrown, and the hold is over');
      f = fight({ w: 11, slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
      g = at(5, 4);
      use(f.u, 'sla_hold_still', 5, 4);
      untilTurnOf(f.u);
      t.ok(DD.Combat.move(f.u, 2, 4) && g.x === 3 && g.y === 4 && has(g, 'sla_grappled'), 'tip L' + lv + ': he drags it along next turn (at ' + g.x + ',' + g.y + ')');
    });
    noErrors(t, 'Stress Ball', p0);
  });

  // ---- Personal Space ---------------------------------------------------------------------------------------
  T.suite('hero_slate: Personal Space — throws, crashes, pits, lava, water, walls, objects', function (t) {
    const W = 11;
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_personal_space', lv);
      const sk = [{ id: 'sla_personal_space', level: lv }];
      // clean throw: lands exactly range tiles further
      let f = fight({ w: W, slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
      let g = at(2, 4);
      const tx = 2 + Lv.range;
      t.ok(valid(f.u, 'sla_personal_space', tx, 4), 'L' + lv + ': can aim ' + Lv.range + ' tiles past the foe');
      t.ok(!valid(f.u, 'sla_personal_space', tx + 1, 4), 'L' + lv + ': not ' + (Lv.range + 1));
      t.ok(valid(f.u, 'sla_personal_space', 3, 5) && valid(f.u, 'sla_personal_space', 1 + Lv.range, 3), 'L' + lv + ': [v3.7] free aim: off the line too');
      t.ok(!valid(f.u, 'sla_personal_space', 0, 4 - Lv.range), 'L' + lv + ': [v3.7] but no further than ' + Lv.range + ' from the thing it lifts');
      t.ok(new RegExp('up to ' + Lv.range + ' tiles').test(desc('sla_personal_space', lv, f.u)) && new RegExp(' ' + Lv.dmg + ' damage').test(desc('sla_personal_space', lv, f.u)), 'L' + lv + ': desc numbers');
      t.eq(use(f.u, 'sla_personal_space', tx, 4), true, 'L' + lv + ': thrown');
      t.ok(g.x === tx && g.y === 4, 'L' + lv + ': landed on ' + tx + ',4 (at ' + g.x + ',' + g.y + ')');
      t.eq(g.hp, 14 - Lv.dmg, 'L' + lv + ': ' + Lv.dmg + ' damage');
      t.eq(f.u.ap, 1, 'L' + lv + ': 2 AP');
      t.eq(slotOf(f.u, 'sla_personal_space').cd, 1, 'L' + lv + ': cooldown 1');
      // a crash: both take it (calm) — and both get the flare's +2 at 3 Rage
      [0, 3].forEach(function (r) {
        f = fight({ w: W, slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4, hpMult: 2 }, { id: 'test_grunt', x: 5, y: 4, hpMult: 2 }] });
        setRage(f.u, r);
        const a = at(2, 4), b = at(5, 4);
        t.eq(use(f.u, 'sla_personal_space', 5, 4), true, 'L' + lv + ' R' + r + ': thrown at a goblin');
        const want = Lv.dmg + (r >= 3 ? 2 : 0);
        t.ok(a.x === 4 && a.y === 4, 'L' + lv + ' R' + r + ': lands short of the goblin it hit');
        t.ok(a.hp === 28 - want && b.hp === 28 - want, 'L' + lv + ' R' + r + ': both take ' + want + ' (' + (28 - a.hp) + ', ' + (28 - b.hp) + ')');
        t.ok(!has(a, 'stun') && !has(b, 'stun'), 'L' + lv + ' R' + r + ': no hidden stun');
      });
    }
    const sk = [{ id: 'sla_personal_space', level: 1 }];
    const PS = L('sla_personal_space', 1).dmg;
    // a crash is a collision: a crash kill is environmental (+20 Hype, +4 more for hitting two foes)
    let f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }, { id: 'test_minion', x: 4, y: 4 }, { id: 'test_archer', x: 8, y: 8 }] });
    const mini = at(4, 4);
    mini.hp = 2;
    const hh = f.s.hype;
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(mini.dead, 'crash kill');
    t.eq(f.s.hype - hh, 24, 'crash kill: environmental +20, multi-hit +4');
    t.eq(f.s.stats.envKills, 1, 'crash kill counted as environmental');
    // pit: YEET (environmental kill, +20 Hype)
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }, { id: 'test_archer', x: 8, y: 8 }],
      terrain: function (tl) { if (tl.x === 4 && tl.y === 4) tl.t = 'pit'; } });
    let g = at(2, 4);
    const hype0 = f.s.hype;
    t.eq(use(f.u, 'sla_personal_space', 4, 4), true, 'pit: thrown');
    t.ok(g.dead, 'pit: YEETed');
    t.eq(f.s.hype - hype0, 20, 'pit: +20 Hype (environmental kill)');
    // deep water too
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }, { id: 'test_archer', x: 8, y: 8 }], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'deep_water'; } });
    g = at(2, 4);
    use(f.u, 'sla_personal_space', 3, 4);
    t.ok(g.dead, 'deep water: sinks');
    // over a pit onto solid ground: it flies over
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'pit'; } });
    g = at(2, 4);
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(!g.dead && g.x === 4, 'flies over a pit');
    // lava: 8 fire + Burn on landing, then the impact
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4, hpMult: 3 }], terrain: function (tl) { if (tl.x === 4 && tl.y === 4) tl.t = 'lava'; } });
    g = at(2, 4);
    use(f.u, 'sla_personal_space', 4, 4);
    t.eq(g.hp, 42 - 8 - PS, 'lava: 8 + ' + PS);
    t.ok(has(g, 'burn'), 'lava: Burning');
    // water: Wet (the lightning combo, see the combos suite)
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }], terrain: function (tl) { if (tl.x === 4 && tl.y === 4) tl.t = 'water'; } });
    g = at(2, 4);
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(has(g, 'wet') && g.x === 4, 'water: Wet');
    // [v3.7] free aim needs sight: a wall hides what is past it, and a wall is no landing
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }], terrain: function (tl) { if (tl.x === 4 && tl.y === 4) tl.t = 'wall'; } });
    g = at(2, 4);
    t.ok(!valid(f.u, 'sla_personal_space', 5, 4) && !valid(f.u, 'sla_personal_space', 4, 4), 'wall: no aim past it (out of sight) or at it');
    t.ok(valid(f.u, 'sla_personal_space', 4, 3), 'wall: around it is fine');
    t.eq(use(f.u, 'sla_personal_space', 3, 4), true, 'wall: short of it');
    t.ok(g.x === 3 && g.hp === 14 - PS, 'wall: lands short of it and takes its ' + PS);
    // tall objects hide what is past them, low ones are flown over
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }], objects: [{ x: 4, y: 4, id: 'pillar' }] });
    t.ok(!valid(f.u, 'sla_personal_space', 4, 4) && !valid(f.u, 'sla_personal_space', 5, 4), 'no room on the pillar, no sight past it');
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }], objects: [{ x: 3, y: 4, id: 'crate' }] });
    g = at(2, 4);
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(g.x === 4 && DD.Grid.tile(3, 4).obj && DD.Grid.tile(3, 4).obj.hp === 6, 'over the crate (at ' + g.x + '; the crate untouched)');
    // map edge
    f = fight({ w: 6, slate: { x: 3, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 4, y: 4 }] });
    g = at(4, 4);
    t.ok(!valid(f.u, 'sla_personal_space', 6, 4), 'edge: no target off the map');
    t.eq(use(f.u, 'sla_personal_space', 5, 4), true, 'edge: thrown to the last tile');
    t.ok(g.x === 5, 'edge: landed on the edge tile');
    // objects: a crate shatters on a goblin; an explosive barrel explodes; a keg floods
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 4, y: 4 }], objects: [{ x: 2, y: 4, id: 'crate' }] });
    t.eq(use(f.u, 'sla_personal_space', 4, 4), true, 'crate: thrown');
    t.eq(at(4, 4).hp, 14 - PS, 'crate: the goblin took ' + PS);
    t.ok(!DD.Grid.tile(2, 4).obj && !DD.Grid.tile(4, 4).obj && !DD.Grid.tile(3, 4).obj, 'crate: shattered');
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 4, y: 5 }], objects: [{ x: 2, y: 4, id: 'barrel_explosive' }] });
    t.eq(use(f.u, 'sla_personal_space', 4, 4), true, 'barrel: thrown');
    t.eq(at(5, 4).hp, 14 - 8, 'barrel: explodes where it lands (8 fire to a neighbour)');
    t.eq(at(4, 5).hp, 14 - 8, 'barrel: radius 1');
    t.eq(f.u.hp, f.u.maxHp, 'barrel: Slate stood clear');
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 4, y: 4 }, { id: 'test_grunt', x: 5, y: 4 }], objects: [{ x: 2, y: 4, id: 'keg' }] });
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(has(at(4, 4), 'wet') && has(at(5, 4), 'wet'), 'keg: floods the landing (Wet foes)');
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 4, y: 4 }], objects: [{ x: 2, y: 4, id: 'sla_boulder' }] });
    t.eq(use(f.u, 'sla_personal_space', 4, 4), true, 'boulder: throwable');
    t.eq(at(4, 4).hp, 14 - PS, 'boulder: ' + PS + ' damage');
    // [v2 fix] a thrown object never vanishes: it can't come down on another object, not even flat spikes, so it breaks
    // on the last clear tile short of it (it used to disappear without exploding)
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 4, y: 5 }, { id: 'test_grunt', x: 8, y: 8 }],
      objects: [{ x: 2, y: 4, id: 'barrel_explosive' }, { x: 5, y: 4, id: 'spikes' }] });
    t.ok(valid(f.u, 'sla_personal_space', 5, 4), 'flat object: can aim at the spike trap');
    const prevSpikes = DD.Combat.preview(f.u, slotOf(f.u, 'sla_personal_space'), 5, 4);
    t.eq(use(f.u, 'sla_personal_space', 5, 4), true, 'flat object: barrel thrown at the spikes');
    t.ok(DD.Grid.tile(5, 4).obj && DD.Grid.tile(5, 4).obj.id === 'spikes', 'flat object: the trap is still there');
    t.eq(at(4, 5).hp, 14 - 8, 'flat object: the barrel broke just short of it (4,4) and exploded (8 fire to its neighbour)');
    t.eq((prevSpikes.perUnit[at(4, 5).id] || {}).dmg, 8, 'flat object: and the preview said so');
    // things he can't throw: allies, immovable foes, levers (a pushable boss is fair game)
    f = fight({ slate: { x: 4, y: 4, skills: sk }, allies: [{ id: 'test_knight', x: 5, y: 4 }], enemies: [{ id: 'test_brute', x: 4, y: 5 }, { id: 'test_grunt', x: 8, y: 8 }],
      objects: [{ x: 4, y: 3, id: 'lever' }] });
    t.eq(DD.Targeting.validTargets(f.u, slotOf(f.u, 'sla_personal_space')).length, 0, 'no allies, immovable brutes or levers');
    f = fight({ w: 11, slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_boss', x: 2, y: 4 }] });
    const boss = at(2, 4), bhp = boss.hp;
    t.eq(use(f.u, 'sla_personal_space', 5, 4), true, 'the (pushable) Test Overlord can be thrown');
    t.ok(boss.x === 5 && boss.hp === bhp - (PS - boss.armor), 'boss: lands 3 further and takes ' + PS + ' − armor');
    // throwing the held foe ends the hold
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
    g = at(2, 4);
    DD.Slate.grab(f.u, g, 1);
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(!has(g, 'sla_grappled') && !DD.Slate.heldBy(f.u) && g.x === 4, 'a held foe flies, and the hold ends');
    // an ally is no landing ([v3.7] free aim: aim beside them); flown over, they are spared
    f = fight({ slate: { x: 1, y: 4, skills: sk }, allies: [{ id: 'test_mage', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
    const mage = at(3, 4);
    t.ok(!valid(f.u, 'sla_personal_space', 3, 4), 'never onto a friend');
    t.eq(use(f.u, 'sla_personal_space', 4, 4), true, 'over the mage');
    t.eq(mage.hp, mage.maxHp, 'friends are never hurt by his throws');
    t.ok(at(4, 4) && at(4, 4).side === 'enemy', 'the goblin flew over the mage');
  });

  // ---- Hard Pass (id sla_rocks_fall) ---------------------------------------------------------------------------
  T.suite('hero_slate: Hard Pass — boulder lob, no LOS, the Boulder stays', function (t) {
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_rocks_fall', lv);
      const sk = [{ id: 'sla_rocks_fall', level: lv }];
      const f = fight({ w: 10, slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 1 + Lv.range, y: 4 }],
        terrain: function (tl) { if (tl.x === 2 && tl.y === 4) tl.t = 'wall'; } });
      t.ok(valid(f.u, 'sla_rocks_fall', 1 + Lv.range, 4), 'L' + lv + ': range ' + Lv.range + ', over a wall (no LOS needed)');
      t.ok(!valid(f.u, 'sla_rocks_fall', 2 + Lv.range, 4), 'L' + lv + ': not ' + (Lv.range + 1));
      t.ok(!valid(f.u, 'sla_rocks_fall', 2, 4), 'L' + lv + ': not at a wall');
      t.eq(use(f.u, 'sla_rocks_fall', 1 + Lv.range, 4), true, 'L' + lv + ': lobbed');
      t.eq(at(1 + Lv.range, 4).hp, 14 - Lv.dmg, 'L' + lv + ': ' + Lv.dmg + ' damage');
      t.ok(!DD.Grid.tile(1 + Lv.range, 4).obj, 'L' + lv + ': no boulder under a goblin');
      t.eq(slotOf(f.u, 'sla_rocks_fall').cd, 2, 'L' + lv + ': cooldown 2');
      t.eq(f.u.ap, 1, 'L' + lv + ': 2 AP');
    }
    const sk = [{ id: 'sla_rocks_fall', level: 1 }];
    let f = fight({ slate: { x: 1, y: 4, skills: sk }, allies: [{ id: 'test_knight', x: 4, y: 6 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }, { id: 'test_grunt', x: 5, y: 4 }] });
    t.ok(!valid(f.u, 'sla_rocks_fall', 4, 6), 'never on a friend');
    t.eq(use(f.u, 'sla_rocks_fall', 4, 4), true, 'lobbed at empty floor');
    const b = DD.Grid.tile(4, 4).obj;
    t.ok(b && b.id === 'sla_boulder' && b.hp === 5, 'empty tile: the Boulder stays');
    t.ok(!DD.Grid.isWalkable(4, 4), 'the Boulder blocks movement');
    t.ok(DD.Combat.smashable(b), 'heroes can Smash it');
    t.eq(at(5, 4).hp, 14, 'no splash on the neighbours');
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 8, y: 8 }],
      terrain: function (tl) { if (tl.x === 4 && tl.y === 4) tl.t = 'water'; if (tl.x === 3 && tl.y === 5) tl.t = 'pit'; } });
    use(f.u, 'sla_rocks_fall', 4, 4);
    slotOf(f.u, 'sla_rocks_fall').cd = 0; f.u.ap = 3;
    use(f.u, 'sla_rocks_fall', 3, 5);
    t.ok(!DD.Grid.tile(4, 4).obj && !DD.Grid.tile(3, 5).obj, 'no boulder in water or pits');
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 5 }, { id: 'test_grunt', x: 4, y: 5 }], objects: [{ x: 4, y: 4, id: 'barrel_explosive' }] });
    use(f.u, 'sla_rocks_fall', 4, 4);
    t.ok(!DD.Grid.tile(4, 4).obj || DD.Grid.tile(4, 4).obj.id !== 'barrel_explosive', 'it smashes objects (the barrel went off)');
    t.ok(at(4, 5).hp === 14 - 8 && at(5, 5).hp === 14, 'the barrel blast hits its neighbour (8), not a diagonal 2 away');
    // rules run: what the party may not aim at (targetable: false, the object it protects) is no boulder target either
    f = fight({ slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 8, y: 8 }], objective: { type: 'protect', objId: 'keg' },
      objects: [{ x: 4, y: 4, id: 'keg' }, { x: 4, y: 2, id: 'crate', targetable: false }, { x: 4, y: 6, id: 'crate' }] });
    t.ok(!valid(f.u, 'sla_rocks_fall', 4, 4), 'Hard Pass: not at the keg the party protects');
    t.ok(!valid(f.u, 'sla_rocks_fall', 4, 2), 'Hard Pass: not at an object that says targetable: false');
    t.ok(valid(f.u, 'sla_rocks_fall', 4, 6), 'Hard Pass: a plain crate, sure');
  });

  // ---- rules run: the Boulder is anyone's to break ------------------------------------------------------------
  T.suite('hero_slate: rules run — the Boulder is a breakable target for any single-target damage skill', function (t) {
    const p0 = DD.problems.length;
    const f = fight({ slate: { x: 1, y: 4 }, allies: [{ id: 'test_mage', x: 1, y: 6 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }],
      objects: [{ x: 4, y: 6, id: 'sla_boulder' }], order: ['test_mage'] });
    const bd = DD.getObject('sla_boulder');
    t.ok(bd.targetable === true && /any single-target damage skill/.test(bd.desc), 'the Boulder says any single-target damage skill can break it (D1)');
    const m = DD.Combat.heroes().filter(function (u) { return u.defId === 'test_mage'; })[0];
    if (!DD.Combat.isTurnOf(m)) DD.Combat.giveTurnTo(m);
    const q = DD.Targeting.validTargets(m, m.basic).filter(function (e) { return e.x === 4 && e.y === 6; })[0];
    t.ok(!!q && q.obj === 'sla_boulder' && q.hp === 5 && q.dmg === 4, 'the mage can shoot it (' + JSON.stringify(q) + ')');
    DD.Combat.useSkill(m, m.basic, 4, 6);
    DD.Combat.useSkill(m, m.basic, 4, 6);
    t.ok(!DD.Grid.tile(4, 6).obj, 'two bolts clear it');
    t.ok(f.u && !f.u.dead, 'Slate does not mind');
    noErrors(t, 'boulder', p0);
  });

  // ---- Air Mail -----------------------------------------------------------------------------------------------
  T.suite('hero_slate: Air Mail — throw an ally, landing thud', function (t) {
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_air_mail', lv);
      const sk = [{ id: 'sla_air_mail', level: lv }];
      const tx = 4 + Lv.range;
      let f = fight({ w: 11, slate: { x: 3, y: 3, skills: sk }, allies: [{ id: 'test_knight', x: 4, y: 3 }],
        enemies: [{ id: 'test_grunt', x: tx + 1, y: 3 }, { id: 'test_grunt', x: tx, y: 4 }, { id: 'test_grunt', x: tx, y: 5 }] });
      const kn = at(4, 3);
      t.ok(valid(f.u, 'sla_air_mail', tx, 3), 'L' + lv + ': lands ' + Lv.range + ' further');
      t.ok(!valid(f.u, 'sla_air_mail', tx + 1, 3), 'L' + lv + ': not onto a foe');
      t.eq(use(f.u, 'sla_air_mail', tx, 3), true, 'L' + lv + ': mailed');
      t.ok(kn.x === tx && kn.y === 3, 'L' + lv + ': the knight landed at ' + tx + ',3');
      t.ok(at(tx + 1, 3).hp === 14 - Lv.thud && at(tx, 4).hp === 14 - Lv.thud, 'L' + lv + ': foes next to the landing take ' + Lv.thud);
      t.eq(at(tx, 5).hp, 14, 'L' + lv + ': a foe 2 away does not');
      t.eq(kn.hp, kn.maxHp, 'L' + lv + ': the ally is unhurt');
      t.eq(kn.block, 0, 'L' + lv + ': and gets no Block (one rider: the thud)');
      t.eq(slotOf(f.u, 'sla_air_mail').cd, Lv.cd, 'L' + lv + ': cooldown ' + Lv.cd);
      t.eq(f.u.ap, 2, 'L' + lv + ': 1 AP');
      t.ok(new RegExp('take ' + Lv.thud + ' damage').test(desc('sla_air_mail', lv)), 'L' + lv + ': desc shows the thud');
      f = fight({ w: 11, slate: { x: 3, y: 3, skills: sk }, allies: [{ id: 'test_knight', x: 4, y: 3 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
      t.ok(!valid(f.u, 'sla_air_mail', tx + 1, 3), 'L' + lv + ': out of range');
    }
    const sk = [{ id: 'sla_air_mail', level: 1 }];
    let f = fight({ slate: { x: 1, y: 4, skills: sk }, allies: [{ id: 'test_knight', x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }],
      terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'lava'; if (tl.x === 4 && tl.y === 4) tl.t = 'pit'; } });
    t.ok(!valid(f.u, 'sla_air_mail', 3, 4) && !valid(f.u, 'sla_air_mail', 4, 4), 'never into lava or a pit');
    t.ok(valid(f.u, 'sla_air_mail', 5, 4), 'but happily over them');
    f = fight({ slate: { x: 1, y: 4, skills: sk }, allies: [{ id: 'test_knight', x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }],
      terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'wall'; } });
    t.ok(!valid(f.u, 'sla_air_mail', 4, 4) && !valid(f.u, 'sla_air_mail', 5, 4), 'not through a wall');
    // immovable allies (a turret) can't be mailed; summons can
    f = fight({ slate: { x: 1, y: 4, skills: sk }, allies: [{ id: 'test_summoner', x: 1, y: 2 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    const owner = at(1, 2);
    const tur = DD.Act.summon(owner, 'test_turret', 2, 4, { noFx: true });
    t.ok(tur && tur.x === 2, 'turret placed next to Slate');
    t.ok(!valid(f.u, 'sla_air_mail', 4, 4), 'immovable turrets can\'t be mailed');
    const hound = DD.Combat.party().filter(function (x) { return x.defId === 'test_hound'; })[0];
    t.ok(!!hound, 'the summoner brought a hound');
    if (hound) {
      DD.Act.teleport(hound, 1, 5, { fx: false, noEnter: true });
      t.ok(valid(f.u, 'sla_air_mail', 1, 7), 'summons can be mailed');
      t.eq(use(f.u, 'sla_air_mail', 1, 7), true, 'hound mailed');
      t.ok(hound.x === 1 && hound.y === 7, 'hound landed');
    }
  });

  // ---- Putting My Foot Down ------------------------------------------------------------------------------------
  T.suite('hero_slate: Putting My Foot Down — cone, push', function (t) {
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_foot_down', lv);
      const sk = [{ id: 'sla_foot_down', level: lv }];
      const f = fight({ w: 11, slate: { x: 2, y: 4, skills: sk }, allies: [{ id: 'test_knight', x: 4, y: 3 }],
        enemies: [{ id: 'test_grunt', x: 3, y: 4 }, { id: 'test_grunt', x: 4, y: 5 }] });
      const a = at(3, 4), b = at(4, 5), kn = at(4, 3);
      const ctx = DD.Targeting.buildCtx(f.u, slotOf(f.u, 'sla_foot_down'), { x: 3, y: 4 });
      t.eq(ctx.tiles.length, Lv.len === 2 ? 4 : 9, 'L' + lv + ': cone of ' + Lv.len);
      t.eq(use(f.u, 'sla_foot_down', 3, 4), true, 'L' + lv + ': stomped');
      t.ok(a.hp === 14 - Lv.dmg && b.hp === 14 - Lv.dmg, 'L' + lv + ': ' + Lv.dmg + ' to each foe');
      t.ok(a.x === 3 + Lv.push && a.y === 4, 'L' + lv + ': near foe pushed ' + Lv.push + ' (at ' + a.x + ')');
      t.ok(b.x === 4 + Lv.push && b.y === 5, 'L' + lv + ': far foe pushed ' + Lv.push);
      t.ok(kn.x === 4 && kn.y === 3 && kn.hp === kn.maxHp, 'L' + lv + ': the ally is untouched');
      t.eq(DD.Grid.tile(3, 4).t, 'stone', 'L' + lv + ': no hidden rubble');
      t.eq(slotOf(f.u, 'sla_foot_down').cd, 2, 'L' + lv + ': cooldown 2');
    }
    // the push is the combo: into a pit
    let f = fight({ slate: { x: 2, y: 4, skills: [{ id: 'sla_foot_down', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 3, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }],
      terrain: function (tl) { if (tl.x === 4 && tl.y === 4) tl.t = 'pit'; } });
    const g = at(3, 4);
    use(f.u, 'sla_foot_down', 3, 4);
    t.ok(g.dead, 'stomped into the pit: YEET');
    // a held foe is pushed like any other (and the hold ends: they are apart)
    f = fight({ slate: { x: 2, y: 4, skills: [{ id: 'sla_foot_down', level: 2 }] }, enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
    const h = at(3, 4);
    DD.Slate.grab(f.u, h, 1);
    use(f.u, 'sla_foot_down', 3, 4);
    t.ok(h.x === 5 && !has(h, 'sla_grappled'), 'held foe: pushed 2, the hold ends (no special case)');
  });

  // ---- Get Off My Lawn -------------------------------------------------------------------------------------------
  T.suite('hero_slate: Get Off My Lawn — Taunt for exactly its next turn, Block until his', function (t) {
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_lawn', lv);
      const f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_lawn', level: lv }] },
        enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_archer', x: 4, y: 6 }, { id: 'test_archer', x: 4, y: 1 }] });
      const g = at(5, 4), near = at(4, 6), far = at(4, 1);
      t.eq(use(f.u, 'sla_lawn', 4, 4), true, 'L' + lv + ': yelled');
      t.eq(f.u.block, Lv.block, 'L' + lv + ': +' + Lv.block + ' Block');
      t.ok(has(g, 'taunt') && has(near, 'taunt') && st(g, 'taunt').source === f.u.id, 'L' + lv + ': foes within ' + Lv.r + ' taunted by Slate');
      t.eq(has(far, 'taunt'), Lv.r >= 3, 'L' + lv + ': a foe 3 away ' + (Lv.r >= 3 ? 'too' : 'not'));
      t.ok(g.x === 5 && near.y === 6, 'L' + lv + ': nobody is shoved (one rider: the Block)');
      t.eq(rage(f.u), 0, 'L' + lv + ': no free Rage');
      t.eq(slotOf(f.u, 'sla_lawn').cd, 2, 'L' + lv + ': cooldown 2');
      t.eq(f.u.ap, 2, 'L' + lv + ': 1 AP');
    }
    // with the AI: the archer would finish the mage; taunted, it must shoot Slate, for exactly its next turn
    function lawnFight(yell) {
      const f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_lawn', level: 1 }] }, allies: [{ id: 'test_mage', x: 1, y: 6, hp: 4 }],
        enemies: [{ id: 'test_archer', x: 4, y: 6 }] });
      if (yell) use(f.u, 'sla_lawn', 4, 4);
      return { f: f, u: f.u, mage: at(1, 6), arch: at(4, 6) };
    }
    let c = lawnFight(false);
    untilTurnOf(c.u);
    t.ok(c.mage.hp < 4 || c.mage.downed, 'control: the archer shoots the wounded mage');
    c = lawnFight(true);
    let during = -1;
    const off = DD.Events.on('turn:start', function (e) { if (e.unit && e.unit.side === 'enemy') during = c.u.block; });
    c.u.ap = 0;
    pass();   // the mage's turn (she waits for input)
    t.ok(DD.Combat.current() && DD.Combat.current().defId === 'test_mage', 'the mage\'s turn comes first (heroes first)');
    DD.Combat.current().ap = 0;
    pass();   // the archer (taunted), then round 2
    off();
    t.eq(during, 4, 'the Block was still up when the archer\'s turn started');
    t.eq(c.mage.hp, 4, 'taunted: the archer left the mage alone');
    t.eq(c.u.hp, L5_HP, 'it shot Slate instead, into his Block (4 − 1 armor = 3 blocked)');
    t.ok(!has(c.arch, 'taunt'), 'the taunt ended with its turn');
    t.ok(DD.Combat.current() === c.u && c.u.block === 0, 'round 2: Slate\'s Block is gone at the start of his turn');
    t.eq(rage(c.u), 1, 'and the blocked arrow annoyed him (+1 Rage)');
  });

  // ---- Rock Bottom ----------------------------------------------------------------------------------------------
  T.suite('hero_slate: Rock Bottom — over the shoulder, pits, lava, edges; III stuns its next turn', function (t) {
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_rock_bottom', lv);
      const sk = [{ id: 'sla_rock_bottom', level: lv }];
      const f = fight({ ai: true, slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 2 }] });
      const g = at(5, 4);
      t.eq(use(f.u, 'sla_rock_bottom', 5, 4), true, 'L' + lv + ': used');
      t.ok(g.x === 3 && g.y === 4, 'L' + lv + ': slammed onto the tile behind him');
      t.eq(g.hp, 28 - Lv.dmg, 'L' + lv + ': ' + Lv.dmg + ' damage');
      t.eq(has(g, 'stun'), !!Lv.stun, 'L' + lv + ': ' + (Lv.stun ? 'Stunned' : 'no stun'));
      t.eq(slotOf(f.u, 'sla_rock_bottom').cd, 2, 'L' + lv + ': cooldown 2');
      t.eq(f.u.ap, 1, 'L' + lv + ': 2 AP');
      f.u.ap = 0;
      pass();
      if (Lv.stun) {
        t.eq(f.u.hp, L5_HP, 'L' + lv + ': the stunned grunt lost its turn');
        t.ok(!has(g, 'stun'), 'L' + lv + ': stun gone at the end of that turn');
        f.u.ap = 0;
        pass();
        t.eq(f.u.hp, L5_HP - 3, 'L' + lv + ': next round it stabs again (4 − 1 armor)');
      } else {
        t.eq(f.u.hp, L5_HP - 3, 'L' + lv + ': no stun: it stabs right back');
      }
    }
    const sk = [{ id: 'sla_rock_bottom', level: 1 }];
    const RB = L('sla_rock_bottom', 1).dmg;
    let f = fight({ slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'pit'; } });
    let g = at(5, 4);
    const h0 = f.s.hype;
    use(f.u, 'sla_rock_bottom', 5, 4);
    t.ok(g.dead, 'pit behind him: gone');
    t.eq(f.s.hype - h0, 20, 'pit: environmental kill Hype');
    f = fight({ slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }], terrain: function (tl) { if (tl.x === 3 && tl.y === 4) tl.t = 'lava'; } });
    g = at(5, 4);
    use(f.u, 'sla_rock_bottom', 5, 4);
    t.ok(g.x === 3 && g.hp === 42 - 8 - RB && has(g, 'burn'), 'lava behind him: 8 lava + ' + RB + ' slam + Burn (' + g.hp + ')');
    f = fight({ slate: { x: 4, y: 4, skills: sk }, allies: [{ id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    g = at(5, 4);
    const kn = at(3, 4);
    use(f.u, 'sla_rock_bottom', 5, 4);
    t.ok(g.x === 5 && g.hp === 14 - RB && kn.hp === kn.maxHp, 'no room behind him: slammed in place, the ally is fine');
    f = fight({ slate: { x: 0, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 1, y: 4 }] });
    g = at(1, 4);
    use(f.u, 'sla_rock_bottom', 1, 4);
    t.ok(g.x === 1 && g.hp === 14 - RB, 'map edge behind him: slammed in place');
    f = fight({ slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_brute', x: 5, y: 4 }] });
    t.ok(!valid(f.u, 'sla_rock_bottom', 5, 4), 'immovable foes are too heavy to lift');
    // a held foe stays held when slammed behind him (still next to him: no special rule)
    f = fight({ slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 2 }] });
    g = at(5, 4);
    DD.Slate.grab(f.u, g, 1);
    use(f.u, 'sla_rock_bottom', 5, 4);
    t.ok(g.x === 3 && g.hp === 28 - RB && DD.Slate.heldBy(f.u) === g, 'held foe: ' + RB + ' (no bonus), still held behind him');
  });

  // ---- Blow a Gasket --------------------------------------------------------------------------------------------
  T.suite('hero_slate: Blow a Gasket — spend all Rage', function (t) {
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_gasket', lv);
      [0, 2, 5].forEach(function (r) {
        const f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_gasket', level: lv }] }, allies: [{ id: 'test_knight', x: 3, y: 4 }],
          enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 5, y: 5, hpMult: 3 }, { id: 'test_grunt', x: 3, y: 3, hpMult: 3 }, { id: 'test_archer', x: 6, y: 4 }] });
        setRage(f.u, r);
        const kn = at(3, 4);
        const want = Lv.dmg + Lv.per * r;
        t.ok(new RegExp('\\(' + want + ' right now\\)').test(desc('sla_gasket', lv, f.u)), 'L' + lv + ' R' + r + ': desc shows ' + want + ' right now');
        t.eq(use(f.u, 'sla_gasket', 4, 4), true, 'L' + lv + ' Rage ' + r + ': vented');
        // spent first: the runes are dark when it lands, so no flare bonus on top
        t.ok(at(5, 4).hp === 42 - want && at(5, 5).hp === 42 - want && at(3, 3).hp === 42 - want, 'L' + lv + ' Rage ' + r + ': ' + want + ' to each foe around him');
        t.eq(at(6, 4).hp, 10, 'L' + lv + ': a foe 2 away is out of it');
        t.eq(kn.hp, kn.maxHp, 'L' + lv + ': the ally next to him is fine');
        t.eq(rage(f.u), 0, 'L' + lv + ': all Rage spent');
        t.eq(f.u.hp, f.u.maxHp, 'L' + lv + ': no hidden heal');
        t.eq(slotOf(f.u, 'sla_gasket').cd, 3, 'L' + lv + ': cooldown 3');
      });
    }
    const f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_gasket', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    DD.Act.addStatus(f.u, 'silenced', { turns: 1 }, at(5, 4));
    t.eq(DD.Combat.canUse(f.u, slotOf(f.u, 'sla_gasket')), 'Silenced!', 'rune magic: silenced blocks it');
  });

  // ---- Get Over Here -------------------------------------------------------------------------------------------
  T.suite('hero_slate: Get Over Here — rune-chain pull', function (t) {
    for (let lv = 1; lv <= 3; lv++) {
      const Lv = L('sla_get_over_here', lv);
      const sk = [{ id: 'sla_get_over_here', level: lv }];
      let f = fight({ w: 10, slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 1 + Lv.range, y: 4 }, { id: 'test_grunt', x: 3, y: 6 }] });
      const g = at(1 + Lv.range, 4);
      t.ok(!valid(f.u, 'sla_get_over_here', 3, 6), 'L' + lv + ': straight lines only');
      t.eq(use(f.u, 'sla_get_over_here', 1 + Lv.range, 4), true, 'L' + lv + ': lashed at ' + Lv.range);
      t.ok(g.x === 2 && g.y === 4, 'L' + lv + ': yanked next to him');
      t.eq(g.hp, 14 - Lv.dmg, 'L' + lv + ': ' + Lv.dmg + ' damage');
      t.ok(!has(g, 'sla_grappled'), 'L' + lv + ': not grabbed (one rider: the pull)');
      t.eq(f.u.ap, 2, 'L' + lv + ': 1 AP');
      t.eq(slotOf(f.u, 'sla_get_over_here').cd, 2, 'L' + lv + ': cooldown 2');
      f = fight({ w: 10, slate: { x: 1, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 2 + Lv.range, y: 4 }] });
      t.ok(!valid(f.u, 'sla_get_over_here', 2 + Lv.range, 4), 'L' + lv + ': not ' + (Lv.range + 1));
    }
    let f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_get_over_here', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 4, y: 4 }], terrain: function (tl) { if (tl.x === 2 && tl.y === 4) tl.t = 'wall'; } });
    t.ok(!valid(f.u, 'sla_get_over_here', 4, 4), 'needs line of sight');
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_get_over_here', level: 3 }] }, enemies: [{ id: 'test_brute', x: 4, y: 4 }] });
    use(f.u, 'sla_get_over_here', 4, 4);
    t.ok(at(4, 4) && at(4, 4).defId === 'test_brute', 'immovable foes are not yanked');
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_get_over_here', level: 1 }] }, enemies: [{ id: 'test_boss', x: 4, y: 4 }] });
    use(f.u, 'sla_get_over_here', 4, 4);
    t.ok(at(2, 4) && at(2, 4).defId === 'test_boss', 'a pushable boss is yanked like by any pull');
    // something in the way: the pull stops at it (the engine's bump)
    f = fight({ w: 10, slate: { x: 1, y: 4, skills: [{ id: 'sla_get_over_here', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 3, y: 4 }] });
    use(f.u, 'sla_get_over_here', 5, 4);
    t.ok(at(4, 4) && at(4, 4).hp === 14 - 2 - 3 && at(3, 4).hp === 14 - 3, 'blocked: stops at the goblin in between, both bump for 3');
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_get_over_here', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 4, y: 4 }] });
    DD.Act.addStatus(f.u, 'silenced', { turns: 1 }, at(4, 4));
    t.eq(DD.Combat.canUse(f.u, slotOf(f.u, 'sla_get_over_here')), 'Silenced!', 'silenced blocks the rune-chain');
  });

  // ---- Tectonic Tantrum -------------------------------------------------------------------------------------------
  T.suite('hero_slate: Tectonic Tantrum — signature', function (t) {
    let f = fight({ w: 11, h: 11, slate: { x: 5, y: 5 }, allies: [{ id: 'test_knight', x: 4, y: 5 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 3 }, { id: 'test_grunt', x: 5, y: 3, hpMult: 3 }, { id: 'test_grunt', x: 5, y: 8, hpMult: 3 },
        { id: 'test_grunt', x: 9, y: 5, hpMult: 3 }] });
    const sig = f.u.signature;
    t.eq(DD.Combat.canUse(f.u, sig), 'Needs 100 Hype.', 'needs 100 Hype');
    f.s.hype = 100;
    const e = at(6, 5), n = at(5, 3), s3 = at(5, 8), far = at(9, 5), kn = at(4, 5);
    t.eq(DD.Combat.useSkill(f.u, sig, 5, 5), true, 'TANTRUM');
    t.ok(e.x === 8 && e.y === 5 && e.hp === 42 - 15, 'east foe: 15, knocked 2 east (at ' + e.x + ',' + e.y + ', ' + e.hp + ')');
    t.ok(n.x === 5 && n.y === 1 && n.hp === 42 - 15, 'north foe: knocked 2 north');
    t.ok(s3.x === 5 && s3.y === 8 && s3.hp === 42 && far.hp === 42, 'foes 3+ away are untouched');
    t.ok(kn.x === 4 && kn.hp === kn.maxHp, 'the ally stays put and unhurt');
    t.eq(rage(f.u), 5, 'then his Rage maxes out');
    t.ok(f.s.hype < 100, 'Hype spent');
    // the Rage comes after: a calm Slate deals 15, a flared one 17
    f = fight({ w: 11, h: 11, slate: { x: 5, y: 5 }, enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 3 }] });
    setRage(f.u, 3);
    f.s.hype = 100;
    DD.Combat.useSkill(f.u, f.u.signature, 5, 5);
    t.eq(at(8, 5).hp, 42 - 17, 'already flared: 15 + 2');
    // a knock into a foe outside the blast: the engine's bump (3 each)
    f = fight({ w: 11, h: 11, slate: { x: 5, y: 5 }, enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 3 }, { id: 'test_grunt', x: 8, y: 5, hpMult: 3 }] });
    f.s.hype = 100;
    const a = at(6, 5), b = at(8, 5);
    DD.Combat.useSkill(f.u, f.u.signature, 5, 5);
    t.ok(a.x === 7 && a.hp === 42 - 15 - 3, 'bump: stops short, 15 + 3');
    t.eq(b.hp, 42 - 3, 'bump: the one it hit took 3');
    // immovable foes just take the damage; map edges bump; pits YEET
    f = fight({ w: 7, h: 7, slate: { x: 5, y: 3 }, enemies: [{ id: 'test_brute', x: 4, y: 3 }, { id: 'test_grunt', x: 6, y: 3, hpMult: 3 }, { id: 'test_grunt', x: 5, y: 2 }],
      terrain: function (tl) { if (tl.x === 5 && tl.y === 0) tl.t = 'pit'; } });
    f.s.hype = 100;
    const brute = at(4, 3), bhp = brute.hp, g = at(6, 3), pg = at(5, 2);
    DD.Combat.useSkill(f.u, f.u.signature, 5, 3);
    t.ok(brute.x === 4 && brute.hp === bhp - (15 - brute.armor), 'immovable: not moved, still hurt');
    t.ok(g.x === 6 && g.hp === 42 - 15 - 3, 'edge: bonks against the edge (15 + 3)');
    t.ok(pg.dead, 'into the pit: YEET');
  });

  // ---- items ------------------------------------------------------------------------------------------------------
  T.suite('hero_slate: items — Mitts, Cardigan, Grudge Ledger', function (t) {
    let f = fight({ w: 11, slate: { x: 1, y: 4, items: ['sla_mitts'], skills: [{ id: 'sla_personal_space', level: 1 }, { id: 'sla_air_mail', level: 1 }] },
      enemies: [{ id: 'test_grunt', x: 2, y: 4, hpMult: 2 }] });
    t.ok(Math.abs(f.u.dmgBonus - 0.1) < 1e-9, 'Mitts: +10% damage');
    t.ok(valid(f.u, 'sla_personal_space', 6, 4) && !valid(f.u, 'sla_personal_space', 7, 4), 'Mitts: Personal Space throws 4 (3 + 1)');
    t.ok(/up to 4 tiles/.test(desc('sla_personal_space', 1, f.u)) && /up to 4 tiles/.test(desc('sla_air_mail', 1, f.u)), 'Mitts: the descs say 4 for him');
    t.ok(/up to 3 tiles/.test(desc('sla_personal_space', 1, null)), 'without them: 3');
    use(f.u, 'sla_personal_space', 6, 4);
    t.eq(at(6, 4).hp, 28 - Math.round(L('sla_personal_space', 1).dmg * 1.1), 'Mitts: the throw hits for its damage × 1.1');
    f = fight({ w: 11, slate: { x: 3, y: 3, items: ['sla_mitts'], skills: [{ id: 'sla_air_mail', level: 1 }] }, allies: [{ id: 'test_knight', x: 4, y: 3 }], enemies: [{ id: 'test_grunt', x: 9, y: 8 }] });
    t.ok(valid(f.u, 'sla_air_mail', 8, 3) && !valid(f.u, 'sla_air_mail', 9, 3), 'Mitts: Air Mail throws 4 (3 + 1)');
    // Cardigan: 2 Block for every Rage gained
    f = fight({ slate: { x: 1, y: 4, items: ['sla_cardigan'] }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
    t.eq(f.u.maxHp, L5_HP + 6, 'Cardigan: +6 max HP');
    t.eq(f.u.block, 0, 'Cardigan: no starting Block');
    DD.Act.damage(at(2, 4), f.u, 2);
    t.eq(f.u.block, 2, 'Cardigan: a hit (+1 Rage) → 2 Block');
    DD.Slate.gainRage(f.u, 2);
    t.eq(f.u.block, 6, 'Cardigan: +2 Rage → 4 more');
    f = fight({ slate: { x: 5, y: 5, items: ['sla_cardigan'] }, enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    f.s.hype = 100;
    DD.Combat.useSkill(f.u, f.u.signature, 5, 5);
    t.ok(rage(f.u) === 5 && f.u.block === 10, 'Cardigan: the Tantrum\'s 5 Rage → 10 Block');
    // Grudge Ledger: every grudge counts twice
    f = fight({ slate: { x: 1, y: 4, items: ['sla_ledger'] }, allies: [{ id: 'test_cleric', x: 1, y: 3 }], enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
    t.eq(rage(f.u), 0, 'Ledger: no starting Rage (no combat-start freebies)');
    t.ok(Math.abs(f.u.dmgBonus - 0.1) < 1e-9, 'Ledger: +10% damage');
    DD.Act.damage(at(2, 4), f.u, 2);
    t.eq(rage(f.u), 2, 'Ledger: a hit → 2 Rage');
    DD.Act.heal(at(1, 3), f.u, 1);
    t.ok(rage(f.u) === 4 && DD.Slate.flared(f.u), 'Ledger: a heal → 2 more (flared after two touches)');
    DD.Act.damage(at(2, 4), f.u, 2);
    t.eq(rage(f.u), 5, 'Ledger: still capped at 5');
  });

  // ---- combos with other heroes -----------------------------------------------------------------------------------
  T.suite('hero_slate: combos — water + lightning, pull into reach, Air Mail delivery, heals feed Rage', function (t) {
    const p0 = DD.problems.length;
    // 1. Personal Space into water → Wet → the mage's Chain Zap (lightning) + the water shocks and stuns it
    function zap(water) {
      const f = fight({ w: 10, slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] },
        allies: [{ id: 'test_mage', x: 4, y: 1, skills: [{ id: 'test_chain_zap', level: 1 }] }], enemies: [{ id: 'test_grunt', x: 2, y: 4, hpMult: 3 }],
        terrain: function (tl) { if (water && tl.x === 4 && tl.y === 4) tl.t = 'water'; } });
      const g = at(2, 4);
      use(f.u, 'sla_personal_space', 4, 4);
      const hp = g.hp;
      pass();   // the mage's turn
      const mage = DD.Combat.current();
      t.ok(mage && mage.defId === 'test_mage', 'zap: the mage acts next');
      const ok = DD.Combat.useSkill(mage, slotOf(mage, 'test_chain_zap'), g.x, g.y);
      return { ok: ok, lost: hp - g.hp, g: g };
    }
    const dry = zap(false), wet = zap(true);
    t.ok(dry.ok && wet.ok, 'the mage zaps the thrown goblin both times');
    t.ok(has(wet.g, 'stun') && !has(dry.g, 'stun'), 'thrown into water: the zap electrifies the pool and stuns it');
    t.ok(wet.lost > dry.lost + 3, 'Wet + shock: ' + wet.lost + ' damage vs ' + dry.lost + ' on dry ground');
    // 2. Get Over Here drags the backline archer into the knight's reach (heroes first: the knight acts next)
    let f = fight({ w: 10, slate: { x: 1, y: 4, skills: [{ id: 'sla_get_over_here', level: 1 }] }, allies: [{ id: 'test_knight', x: 2, y: 5 }],
      enemies: [{ id: 'test_archer', x: 5, y: 4 }] });
    const arch = at(5, 4);
    use(f.u, 'sla_get_over_here', 5, 4);
    t.ok(arch.x === 2 && arch.y === 4, 'pulled next to Slate, right in front of the knight');
    pass();
    const kn = DD.Combat.current();
    t.ok(kn && kn.defId === 'test_knight' && DD.Combat.useSkill(kn, kn.basic, 2, 4), 'the knight slashes it on his turn');
    // 3. Air Mail delivers the knight into the goblins: thud now, his own attack on his turn
    f = fight({ w: 11, slate: { x: 3, y: 3, skills: [{ id: 'sla_air_mail', level: 1 }] }, allies: [{ id: 'test_knight', x: 4, y: 3 }],
      enemies: [{ id: 'test_grunt', x: 8, y: 3 }, { id: 'test_grunt', x: 7, y: 4 }] });
    use(f.u, 'sla_air_mail', 7, 3);
    t.ok(at(8, 3).hp === 11 && at(7, 4).hp === 11, 'special delivery: 3 to each goblin next to the landing');
    pass();
    const kn2 = DD.Combat.current();
    t.ok(kn2 && kn2.x === 7 && kn2.y === 3 && DD.Combat.useSkill(kn2, kn2.basic, 8, 3), 'and the knight follows up on his turn');
    // 4. healers and buffers make him angrier: the cleric flares his runes for him
    f = fight({ slate: { x: 4, y: 4 }, allies: [{ id: 'test_cleric', x: 4, y: 6, skills: [{ id: 'test_heal', level: 1 }, { id: 'test_bless', level: 1 }] }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    DD.Act.damage(at(5, 4), f.u, 6);
    t.eq(rage(f.u), 1, 'hit once');
    pass();
    const cl = DD.Combat.current();
    t.ok(cl && cl.defId === 'test_cleric', 'the cleric\'s turn');
    DD.Combat.useSkill(cl, slotOf(cl, 'test_heal'), 4, 4);
    DD.Combat.useSkill(cl, slotOf(cl, 'test_bless'), 4, 4);
    t.ok(rage(f.u) === 3 && DD.Slate.flared(f.u), 'healed (+1) and Inspired (+1): runes flare ("Did I ASK?")');
    noErrors(t, 'combos', p0);
  });

  // ---- combos with the real cast (run in the full suite; skipped when the other hero files are isolated out) -------
  T.suite('hero_slate: combos with the cast — Betty\'s cheap shot, Corelos\' runes, Hjalmar\'s traps, Valdris\' forge', function (t) {
    const p0 = DD.problems.length;
    const kick = DD.getSkill('bet_kick');
    if (DD.getHero('betty') && kick) {
      // a held foe counts as Rooted for Betty's Kick 'Em While They're Down (noMove: "held count too")
      const lost = function (hold) {
        const f = fight({ slate: { x: 2, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'betty', x: 3, y: 5, skills: [{ id: 'bet_kick', level: 1 }] }],
          enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 3 }] });
        const g = at(3, 4);
        if (hold) t.eq(use(f.u, 'sla_hold_still', 3, 4), true, 'Slate grabs the goblin');
        f.u.ap = 0;
        pass();
        const b = DD.Combat.current();
        t.ok(b && b.defId === 'betty', 'Betty\'s turn');
        const hp = g.hp;
        t.ok(b && DD.Combat.useSkill(b, slotOf(b, 'bet_kick'), 3, 4), 'Betty kicks it' + (hold ? ' while it is held' : ''));
        return hp - g.hp;
      };
      const Lk = DD.skillLevel(kick, 1);
      const free = lost(false), held = lost(true);
      t.eq(held - free, Lk.down - Lk.dmg, 'held by Slate: Betty\'s kick is the cheap shot (' + free + ' → ' + held + ')');
    } else t.log('Betty not loaded: Hold Still → Kick \'Em While They\'re Down skipped');
    const glyph = DD.getSkill('cor_glyph');
    if (DD.getHero('corelos') && glyph) {
      // Corelos inscribes a rune; Slate throws a goblin onto it on his next turn: it bursts on the goblin and its neighbour
      const f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] }, allies: [{ id: 'corelos', x: 3, y: 6, skills: [{ id: 'cor_glyph', level: 1 }] }],
        enemies: [{ id: 'test_grunt', x: 2, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 4, y: 5, hpMult: 3 }] });
      const g = at(2, 4), nb = at(4, 5);
      f.u.ap = 0;
      pass();
      const c = DD.Combat.current();
      t.ok(c && c.defId === 'corelos' && DD.Combat.useSkill(c, slotOf(c, 'cor_glyph'), 4, 4), 'Corelos inscribes a rune at 4,4');
      t.ok(DD.Grid.tile(4, 4).obj && DD.Grid.tile(4, 4).obj.id === 'cor_rune', 'the rune is on the floor');
      t.ok(untilTurnOf(f.u), 'round 2: Slate\'s turn');
      const rune = DD.skillLevel(glyph, 1).rune, PS = L('sla_personal_space', 1).dmg;
      t.eq(use(f.u, 'sla_personal_space', 4, 4), true, 'Slate throws the goblin onto the rune');
      t.ok(g.x === 4 && g.y === 4, 'it landed on the rune');
      t.eq(42 - g.hp, PS + rune, 'thrown (' + PS + ') and burst (' + rune + ')');
      t.eq(42 - nb.hp, rune, 'the rune burst on its neighbour too (' + rune + ')');
    } else t.log('Corelos not loaded: throw onto a rune skipped');
    // [review v2] Hjalmar sets a Bear Trap; on Slate's next turn a goblin is thrown onto it (and another is dragged onto
    // one): every forced landing springs it — root + snap, and the crowd's Hype
    const bear = DD.getSkill('hja_bear_trap');
    if (DD.getHero('hjalmar') && bear) {
      const snap = DD.skillLevel(bear, 1).snap;
      const trapRun = function (hj, trap, how) {
        const f = fight({ slate: { x: 2, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }, { id: 'sla_hold_still', level: 1 }] },
          allies: [{ id: 'hjalmar', x: hj.x, y: hj.y, skills: [{ id: 'hja_bear_trap', level: 1 }] }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 3 }] });
        const g = at(3, 4);
        f.u.ap = 0;
        pass();
        const h = DD.Combat.current();
        t.ok(h && h.defId === 'hjalmar' && DD.Combat.useSkill(h, slotOf(h, 'hja_bear_trap'), trap.x, trap.y), how + ': Hjalmar sets a bear trap at ' + trap.x + ',' + trap.y);
        t.ok(untilTurnOf(f.u), how + ': round 2, Slate\'s turn');
        const hp = g.hp, hype = f.s.hype;
        if (how === 'throw') t.eq(use(f.u, 'sla_personal_space', trap.x, trap.y), true, how + ': Slate throws the goblin at the trap');
        else {
          t.eq(use(f.u, 'sla_hold_still', 3, 4), true, how + ': Slate grabs the goblin');
          t.ok(DD.Combat.move(f.u, 0, 4), how + ': and walks off with it');
        }
        const want = (how === 'throw' ? L('sla_personal_space', 1).dmg : L('sla_hold_still', 1).dmg) + snap;
        t.ok(g.x === trap.x && g.y === trap.y && has(g, 'root') && hp - g.hp === want, how + ': it landed on the trap: ' + want + ' damage and Rooted (' + (hp - g.hp) + ')');
        t.ok(!DD.Grid.tile(trap.x, trap.y).obj && f.s.hype > hype, how + ': the trap sprang (Hype ' + hype + ' → ' + f.s.hype + ')');
      };
      trapRun({ x: 4, y: 6 }, { x: 5, y: 4 }, 'throw');
      trapRun({ x: 1, y: 6 }, { x: 1, y: 4 }, 'drag');
    } else t.log('Hjalmar not loaded: throws onto his traps skipped');
    // [review v2] Valdris forges Slate a weapon: a buff from someone else (+1 Rage, Short Fuse), stacking with the flare
    const forge = DD.getSkill('val_forge_weapon');
    if (DD.getHero('valdris') && forge) {
      const f = fight({ slate: { x: 4, y: 4 }, allies: [{ id: 'valdris', x: 4, y: 6, skills: [{ id: 'val_forge_weapon', level: 1 }] }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
      const g = at(5, 4);
      DD.Act.damage(g, f.u, 4); DD.Act.damage(g, f.u, 4);
      t.eq(rage(f.u), 2, 'Valdris: two stabs, 2 Rage');
      f.u.ap = 0;
      pass();
      const v = DD.Combat.current();
      t.ok(v && v.defId === 'valdris' && DD.Combat.useSkill(v, slotOf(v, 'val_forge_weapon'), 4, 4), 'Valdris forges Slate a weapon');
      t.ok(rage(f.u) === 3 && DD.Slate.flared(f.u), 'a forge buff is someone else buffing him: 3 Rage, runes flare ("Did I ASK?")');
      t.ok(untilTurnOf(f.u), 'Valdris: back to Slate');
      const hp = g.hp;
      t.eq(use(f.u, 'sla_love_tap', 5, 4), true, 'Valdris: Love Tap with a fresh blade');
      t.eq(hp - g.hp, L('sla_love_tap', 1).dmg + 2 + DD.skillLevel(forge, 1).bonus, 'Valdris: 5 + 2 (flare) + ' + DD.skillLevel(forge, 1).bonus + ' (forged)');
    } else t.log('Valdris not loaded: forge buffs skipped');
    noErrors(t, 'combos with the cast', p0);
  });

  // ---- attacks of opportunity (v2) -------------------------------------------------------------------------------
  T.suite('hero_slate: attacks of opportunity — he holds the line; throws, slams, pulls, drags and Air Mail never provoke', function (t) {
    const p0 = DD.problems.length;
    const seen = [];
    const off = DD.Events.on('opportunity:attack', function (e) { seen.push(e); });
    function fresh() { seen.length = 0; }
    try {
      // 1. Slate walks away from a grunt: the preview says so, the grunt stabs him once, and that annoys him
      let f = fight({ slate: { x: 4, y: 4 }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
      let u = f.u, g = at(5, 4);
      const e = DD.Combat.reachable(u).get('2,4');
      t.ok(e && e.provokes.length === 1 && e.provokes[0] === g.id, 'walking off: the move preview knows the grunt strikes');
      const pv = DD.Combat.provokes(u, 2, 4);
      t.ok(pv.length === 1 && pv[0].dmg === 3, 'walking off: and how hard (4 − 1 armor): ' + JSON.stringify(pv.map(function (p) { return p.dmg; })));
      fresh();
      t.ok(DD.Combat.move(u, 2, 4), 'walking off: he walks');
      t.ok(seen.length === 1 && seen[0].attacker === g && seen[0].mover === u, 'walking off: one attack of opportunity, by the grunt');
      t.ok(u.x === 2 && u.y === 4 && u.hp === L5_HP - 3, 'walking off: stabbed on the way out (3), and he walked on');
      t.eq(rage(u), 1, 'walking off: the cheap shot is +1 Rage (Short Fuse)');
      t.ok(!DD.Combat.canUndo(), 'walking off: a move that provoked can\'t be undone');
      // 2. a grunt walking away from him eats a free Love Tap: 5, flared 7 — and the AI's estimate knows the flare
      [0, 3].forEach(function (r) {
        f = fight({ slate: { x: 4, y: 4 }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
        u = f.u; g = at(5, 4);
        setRage(u, r);
        const want = L('sla_love_tap', 1).dmg + (r >= 3 ? 2 : 0);
        t.eq(DD.AI.opportunityDmg(u, g, { x: 5, y: 4 }), want, 'Rage ' + r + ': the AI expects a ' + want + '-damage Love Tap');
        const ap = u.ap;
        fresh();
        DD.AI.moveTo(g, 7, 4);
        t.ok(seen.length === 1 && seen[0].attacker === u && seen[0].skillId === 'sla_love_tap', 'Rage ' + r + ': Slate strikes with Love Tap');
        t.eq(g.hp, 14 - want, 'Rage ' + r + ': ' + want + ' damage');
        t.ok(g.x === 7 && u.ap === ap && u.oppRound === DD.Combat.state.round, 'Rage ' + r + ': it walks on; free for Slate (no AP), his reaction of the round');
        t.eq(rage(u), r, 'Rage ' + r + ': hitting someone is not being touched (no Rage)');
      });
      // once per round: the second grunt walking off that round goes free; next round he strikes again
      f = fight({ slate: { x: 4, y: 4 }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 4, y: 5 }] });
      u = f.u;
      const a = at(5, 4), b = at(4, 5);
      fresh();
      DD.AI.moveTo(a, 7, 4);
      DD.AI.moveTo(b, 4, 7);
      t.ok(seen.length === 1 && a.hp === 9 && b.hp === 14 && b.y === 7, 'once a round: the second grunt walks off free');
      DD.Combat.endRound();
      t.ok(DD.Combat.current() === u && DD.Combat.state.round === 2, 'round 2, his turn');
      DD.Act.teleport(b, 4, 5, { fx: false, noEnter: true });
      fresh();
      DD.AI.moveTo(b, 4, 7);
      t.ok(seen.length === 1 && b.hp === 9, 'round 2: his reaction is back');
      // who can't strike: a stunned / asleep / frozen / sheeped Slate, nor a charmed one at his charmer; silence is fine
      ['stun', 'sleep', 'frozen', 'sheep', 'charmed', 'silenced'].forEach(function (sid) {
        f = fight({ slate: { x: 4, y: 4 }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
        u = f.u; g = at(5, 4);
        DD.Act.addStatus(u, sid, { turns: 1 }, g);
        fresh();
        DD.AI.moveTo(g, 7, 4);
        const strikes = sid === 'silenced';
        t.ok(seen.length === (strikes ? 1 : 0) && g.hp === (strikes ? 9 : 14), sid + ' Slate: ' + (strikes ? 'still strikes (Love Tap is no spell)' : 'no attack of opportunity'));
      });
      // 3. a held foe never swings at him while he drags it; a free one next to his path still does
      f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 6, y: 4 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 2 }, { id: 'test_grunt', x: 4, y: 5 }] });
      u = f.u;
      const held = at(5, 4), loose = at(4, 5), kn = at(6, 4);
      t.eq(use(u, 'sla_hold_still', 5, 4), true, 'drag: he grabs the east grunt');
      t.ok(!DD.Act.opportunityOf(held, u) && !!DD.Act.opportunityOf(loose, u), 'drag: the held grunt gets no attack of opportunity on him, the free one does');
      t.ok(!DD.Act.opportunityOf(held, kn), 'drag: [v3.7] the held grunt punishes nobody else either (the knight walks off freely: it can\'t attack)');
      const pv2 = DD.Combat.provokes(u, 2, 4);
      t.ok(pv2.length === 1 && pv2[0].unitId === loose.id, 'drag: the move preview lists the free grunt only');
      fresh();
      t.ok(DD.Combat.move(u, 2, 4), 'drag: he walks off with it');
      t.ok(seen.length === 1 && seen[0].attacker === loose, 'drag: one attack of opportunity, by the free grunt (the knight never swung at the dragged one)');
      t.ok(held.x === 3 && held.y === 4 && DD.Slate.heldBy(u) === held, 'drag: the held grunt came along (at ' + held.x + ',' + held.y + ')');
      t.eq(u.hp, L5_HP - 3, 'drag: only the free grunt\'s stab');
      // 4. forced movement never provokes: a knight with his reaction ready stands next to each victim
      function quiet(label, o, run, check) {
        const q = fight(o);
        const k = DD.Combat.heroes().filter(function (x) { return x.defId === 'test_knight'; })[0];
        fresh();
        run(q);
        t.ok(seen.length === 0 && (!k || !k.oppRound), label + ': nobody got an attack of opportunity');
        t.ok(check(q), label + ': it happened');
      }
      quiet('Personal Space', { slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] }, allies: [{ id: 'test_knight', x: 2, y: 5 }],
        enemies: [{ id: 'test_grunt', x: 2, y: 4 }] }, function (q) { use(q.u, 'sla_personal_space', 5, 4); },
      function () { return !!at(5, 4) && at(5, 4).defId === 'test_grunt'; });
      quiet('Rock Bottom', { slate: { x: 4, y: 4, skills: [{ id: 'sla_rock_bottom', level: 1 }] }, allies: [{ id: 'test_knight', x: 5, y: 5 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 2 }] }, function (q) { use(q.u, 'sla_rock_bottom', 5, 4); },
      function () { return !!at(3, 4) && at(3, 4).defId === 'test_grunt'; });
      quiet('Get Over Here', { slate: { x: 1, y: 4, skills: [{ id: 'sla_get_over_here', level: 1 }] }, allies: [{ id: 'test_knight', x: 5, y: 5 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4 }] }, function (q) { use(q.u, 'sla_get_over_here', 5, 4); },
      function () { return !!at(2, 4) && at(2, 4).defId === 'test_grunt'; });
      quiet('Putting My Foot Down', { slate: { x: 2, y: 4, skills: [{ id: 'sla_foot_down', level: 1 }] }, allies: [{ id: 'test_knight', x: 3, y: 5 }],
        enemies: [{ id: 'test_grunt', x: 3, y: 4 }] }, function (q) { use(q.u, 'sla_foot_down', 3, 4); },
      function () { return !!at(4, 4) && at(4, 4).defId === 'test_grunt'; });
      quiet('Tectonic Tantrum', { w: 11, h: 11, slate: { x: 5, y: 5 }, allies: [{ id: 'test_knight', x: 6, y: 6 }],
        enemies: [{ id: 'test_grunt', x: 6, y: 5, hpMult: 2 }] }, function (q) { q.s.hype = 100; DD.Combat.useSkill(q.u, q.u.signature, 5, 5); },
      function () { return !!at(8, 5) && at(8, 5).defId === 'test_grunt'; });
      // 5. Air Mail: the escape hatch — an ally in a brawl leaves without a scratch
      f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_air_mail', level: 1 }] }, allies: [{ id: 'test_mage', x: 4, y: 3 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 3 }] });
      const mage = at(4, 3);
      g = at(5, 3);
      t.ok(!!DD.Act.opportunityOf(g, mage), 'Air Mail: walking off, the mage would be stabbed');
      fresh();
      t.eq(use(f.u, 'sla_air_mail', 4, 1), true, 'Air Mail: mailed out of the brawl');
      t.ok(mage.x === 4 && mage.y === 1 && mage.hp === mage.maxHp && seen.length === 0 && !g.oppRound, 'Air Mail: she lands clear, unstabbed (no attack of opportunity)');
      // 6. [review v2] Get Off My Lawn: a taunted foe only swings at its taunter, so the mage walks off it for free; a
      //    foe out of earshot still stabs her, and a taunted one still punishes Slate himself walking away
      const lawn = function (yell) {
        const q = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_lawn', level: 1 }] }, allies: [{ id: 'test_mage', x: 5, y: 5 }],
          enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 6, y: 5 }] });
        const r = { q: q, near: at(5, 4), far: at(6, 5), mage: at(5, 5) };
        if (yell) t.eq(use(q.u, 'sla_lawn', 4, 4), true, 'Lawn: GET OFF MY LAWN');
        q.u.ap = 0;
        pass();   // the mage's turn (heroes first)
        t.ok(DD.Combat.current() === r.mage, 'Lawn: the mage\'s turn');
        fresh();
        t.ok(DD.Combat.move(r.mage, 5, 7), 'Lawn: the mage walks off both grunts');
        r.by = seen.map(function (e) { return e.attacker; });
        return r;
      };
      let lw = lawn(false);
      t.ok(lw.by.length === 2 && lw.by.indexOf(lw.near) >= 0 && lw.by.indexOf(lw.far) >= 0, 'Lawn control: without the yell both grunts stab her (' + lw.by.length + ')');
      lw = lawn(true);
      t.ok(DD.Act.hasStatus(lw.near, 'taunt') && !DD.Act.hasStatus(lw.far, 'taunt'), 'Lawn: the near grunt is Taunted, the one 3 tiles away is not');
      t.ok(lw.by.length === 1 && lw.by[0] === lw.far && !lw.near.oppRound, 'Lawn: only the untaunted grunt stabs her; the taunted one only has eyes for Slate');
      t.ok(!!DD.Act.opportunityOf(lw.near, lw.q.u), 'Lawn: Slate walking off his taunted grunt would still be stabbed');
    } finally { off(); }
    noErrors(t, 'attacks of opportunity', p0);
  });

  // ---- previews vs reality --------------------------------------------------------------------------------------
  /** A busy board: pits, lava, water, wall, barrels, keg, crate, boulder, an ally, several foes. */
  function busy(skills, rageN, extra) {
    const f = fight(Object.assign({
      w: 11, h: 9, seed: 21,
      slate: { x: 4, y: 4, level: 6, skills: skills },
      allies: [{ id: 'test_knight', x: 3, y: 4 }, { id: 'test_mage', x: 1, y: 1 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 4, y: 5 }, { id: 'test_archer', x: 4, y: 1 }, { id: 'test_minion', x: 7, y: 4 },
        { id: 'test_grunt', x: 6, y: 6, hpMult: 2 }, { id: 'test_minion', x: 4, y: 7 }],
      objects: [{ x: 4, y: 3, id: 'barrel_explosive' }, { x: 2, y: 2, id: 'keg' }, { x: 8, y: 2, id: 'crate' }, { x: 2, y: 4, id: 'sla_boulder' }],
      terrain: function (tl) {
        if (tl.x === 8 && tl.y === 4) tl.t = 'pit';
        if (tl.x === 4 && tl.y === 8) tl.t = 'lava';
        if (tl.x === 1 && tl.y >= 4 && tl.y <= 6) tl.t = 'water';
        if (tl.x === 6 && tl.y === 2) tl.t = 'wall';
      },
    }, extra || {}));
    if (rageN) setRage(f.u, rageN);
    f.s.hype = 100;
    f.u.ap = 10;
    return f;
  }
  function hpMap(s) { const m = {}; s.units.forEach(function (u) { m[u.id] = { hp: u.hp, dead: !!u.dead, downed: !!u.downed }; }); return m; }

  T.suite('hero_slate: previews match reality and leak nothing', function (t) {
    let checked = 0;
    const p0 = DD.problems.length;
    ALL_SKILLS.forEach(function (id) {
      const s = DD.getSkill(id);
      for (let lv = 1; lv <= s.levels.length; lv++) {
        [0, 3].forEach(function (rg) {
          const sk = POOL.indexOf(id) >= 0 ? [{ id: id, level: lv }] : [];
          const f0 = busy(sk, rg);
          if (id === 'sla_stress_ball') DD.Slate.grab(f0.u, at(5, 4), 1);   // its only target is the held foe
          const targets = DD.Targeting.validTargets(f0.u, slotOf(f0.u, id)).slice(0, 6);
          if (id === 'sla_stress_ball') t.eq(targets.length, 1, 'Stress Ball L' + lv + ': one target, the held foe');
          targets.forEach(function (tg) {
            const f = busy(sk, rg);
            const u = f.u, sl = slotOf(u, id);
            if (id === 'sla_rock_bottom' || id === 'sla_personal_space' || id === 'sla_stress_ball') DD.Slate.grab(u, at(5, 4), 1);   // a held foe in the mix
            if (id === 'sla_stress_ball') u.hp -= 10;   // room for the heal: the preview shows it on him
            const snap = function () {
              return JSON.stringify([f.s.units.map(function (x) { return [x.id, x.x, x.y, x.hp, x.block, (x.statuses || []).map(function (q) { return [q.id, q.stacks, q.turns, q.source]; })]; }),
                f.s.hype, f.s.grid.tiles.map(function (tl) { return [tl.t, tl.obj && tl.obj.id, tl.surface && tl.surface.id]; })]);
            };
            const before = snap();
            const prev = DD.Combat.preview(u, sl, tg.x, tg.y);
            t.ok(before === snap(), id + ' L' + lv + ' R' + rg + ' @' + tg.x + ',' + tg.y + ': preview left the fight untouched');
            const pre = hpMap(f.s), hype0 = f.s.hype;
            t.eq(DD.Combat.useSkill(u, sl, tg.x, tg.y), true, id + ' L' + lv + ' @' + tg.x + ',' + tg.y + ': used');
            f.s.units.forEach(function (x) {
              const b = pre[x.id];
              if (!b || b.dead) return;
              const e = prev.perUnit[x.id];
              const real = b.hp - x.hp, said = e ? (e.dmg || 0) - (e.heal || 0) : 0;
              if (real !== said) t.fail(id + ' L' + lv + ' R' + rg + ' @' + tg.x + ',' + tg.y + ': ' + x.name + ' HP ' + real + ' real vs ' + said + ' preview');
              const down = (x.dead && !b.dead) || (x.downed && !b.downed);
              if (down !== !!(e && e.lethal)) t.fail(id + ' L' + lv + ' @' + tg.x + ',' + tg.y + ': ' + x.name + ' lethal mismatch');
            });
            t.eq(f.s.hype - hype0, prev.hype, id + ' L' + lv + ' @' + tg.x + ',' + tg.y + ': Hype predicted');
            t.ok(!prev.uncertain, id + ' L' + lv + ' @' + tg.x + ',' + tg.y + ': no dice, so the preview is exact');
            checked++;
          });
        });
      }
    });
    t.ok(checked >= 60, 'compared ' + checked + ' previews');
    t.log('previews compared: ' + checked);
    noErrors(t, 'previews', p0);
  });

  // ---- v2 edge cases ----------------------------------------------------------------------------------------------
  T.suite('hero_slate: v2 edge cases — disabled users, not his turn, deaths mid-skill, no AP, odd targets', function (t) {
    const p0 = DD.problems.length;
    ['stun', 'sleep', 'frozen', 'sheep'].forEach(function (sid) {
      const f = busy(POOL.slice(0, 4).map(function (id) { return { id: id, level: 2 }; }), 0);
      DD.Act.addStatus(f.u, sid, { turns: 1 }, at(5, 4));
      DD.Combat.slotsOf(f.u).forEach(function (sl) { t.ok(DD.Combat.canUse(f.u, sl) !== true, sid + ': ' + sl.id + ' blocked'); });
    });
    // a stun from a foe's turn costs exactly his next turn (0 AP, the turn passes by itself)
    let f = fight({ allies: [{ id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    DD.Act.addStatus(f.u, 'stun', { turns: 1 }, at(8, 8));
    f.u.ap = 0;
    pass();                      // the knight's turn
    DD.Combat.current().ap = 0;
    pass();                      // round 2: Slate is stunned → his turn passes → the knight again
    t.ok(DD.Combat.current() && DD.Combat.current().defId === 'test_knight' && DD.Combat.state.round === 2, 'stunned: his round-2 turn passed by itself');
    t.ok(!has(f.u, 'stun'), 'and the stun is gone after it');
    DD.Combat.current().ap = 0;
    pass();
    t.ok(DD.Combat.current() === f.u && f.u.ap === 3, 'round 3: his turn again, 3 AP');
    // silenced: spells blocked, attacks fine
    f = busy([{ id: 'sla_gasket', level: 1 }, { id: 'sla_get_over_here', level: 1 }, { id: 'sla_hold_still', level: 1 }, { id: 'sla_personal_space', level: 1 }], 0);
    DD.Act.addStatus(f.u, 'silenced', { turns: 1 }, at(5, 4));
    t.ok(DD.Combat.canUse(f.u, slotOf(f.u, 'sla_gasket')) !== true && DD.Combat.canUse(f.u, slotOf(f.u, 'sla_get_over_here')) !== true, 'silenced: spells blocked');
    t.eq(DD.Combat.canUse(f.u, slotOf(f.u, 'sla_hold_still')), true, 'silenced: grabbing is not a spell');
    // charmed: can't hurt the charmer, can still throw it
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
    let g = at(2, 4);
    DD.Act.addStatus(f.u, 'charmed', { turns: 1 }, g);
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(g.x === 4 && g.hp === 14, 'charmed: the charmer is thrown but not hurt');
    // not his turn / not enough AP
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] }, allies: [{ id: 'test_knight', x: 1, y: 1 }], enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
    DD.Combat.setOrder(['test_knight']);
    DD.Combat.giveTurnTo(at(1, 1));
    t.ok(/Not Slate's turn|Not your turn/.test(String(DD.Combat.canUse(f.u, slotOf(f.u, 'sla_personal_space')))), 'on the knight\'s turn: "' + DD.Combat.canUse(f.u, slotOf(f.u, 'sla_personal_space')) + '"');
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 2, y: 4 }] });
    f.u.ap = 1;
    t.eq(DD.Combat.canUse(f.u, slotOf(f.u, 'sla_personal_space')), 'Not enough AP.', 'not enough AP');
    // the thrown foe dies on landing before it can crash (lava); the one it would hit is untouched
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] }, enemies: [{ id: 'test_minion', x: 2, y: 4 }, { id: 'test_grunt', x: 5, y: 4 }],
      terrain: function (tl) { if (tl.x === 4 && tl.y === 4) tl.t = 'lava'; } });
    g = at(2, 4);
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(g.dead && at(5, 4).hp === 14, 'dies in lava mid-throw, nothing else happens');
    // a 1-HP foe dies from its crash; the one it hit still takes the hit
    f = fight({ slate: { x: 1, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }] }, enemies: [{ id: 'test_minion', x: 2, y: 4 }, { id: 'test_grunt', x: 4, y: 4 }] });
    g = at(2, 4); g.hp = 1;
    use(f.u, 'sla_personal_space', 4, 4);
    t.ok(g.dead && at(4, 4).hp === 14 - L('sla_personal_space', 1).dmg, 'crash: thrown foe dies, the hit one still takes the hit');
    // Slate downed mid-skill (thorns): no errors, nothing weird
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_rock_bottom', level: 3 }] }, allies: [{ id: 'test_knight', x: 0, y: 0 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4);
    DD.Act.addStatus(g, 'thorns', { stacks: 50, turns: 2 }, g);
    f.u.hp = 1;
    use(f.u, 'sla_rock_bottom', 5, 4);
    t.ok(f.u.downed, 'Slate downed by thorns mid-slam');
    t.ok(!f.s.result, 'the fight goes on (the knight stands)');
    // a held victim slammed to death: nothing left over
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_rock_bottom', level: 3 }] }, enemies: [{ id: 'test_minion', x: 5, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }] });
    g = at(5, 4);
    DD.Slate.grab(f.u, g, 2);
    use(f.u, 'sla_rock_bottom', 5, 4);
    t.ok(g.dead && !DD.Slate.heldBy(f.u), 'held victim slammed to death: hold cleaned up');
    // pushes into pits / lava / water at the edge of the map
    f = fight({ w: 5, h: 5, slate: { x: 1, y: 2, skills: [{ id: 'sla_foot_down', level: 2 }] }, enemies: [{ id: 'test_grunt', x: 2, y: 2, hpMult: 3 }, { id: 'test_grunt', x: 3, y: 1, hpMult: 3 }],
      terrain: function (tl) { if (tl.x === 4 && tl.y === 2) tl.t = 'lava'; if (tl.x === 4 && tl.y === 1) tl.t = 'water'; } });
    use(f.u, 'sla_foot_down', 2, 2);
    const ga = at(4, 2), gb = at(4, 1);
    t.ok(ga && has(ga, 'burn') && ga.hp === 42 - 5 - 8, 'stomped into lava at the map edge (5 + 8, Burning)');
    t.ok(gb && has(gb, 'wet'), 'stomped into the water: Wet');
    // executes tolerate odd contexts (null target unit, nothing to throw, no ally to mail)
    f = fight({ slate: { x: 4, y: 4 }, enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    ALL_SKILLS.forEach(function (id) {
      const def = DD.getSkill(id);
      [{ x: 4, y: 6 }, { x: 0, y: 0 }, null].forEach(function (tg) {
        t.tryRun(id + ' odd target', function () {
          DD.Combat._action(function () { DD.Combat.resolveSkill(f.u, def, tg, { quiet: true }); });
        });
      });
    });
    t.ok(f.u.x === 4 && f.u.y === 4 && f.u.hp === f.u.maxHp, 'odd contexts did nothing silly');
    // a whole AI round with a hold, a taunt and a stun on the board: no errors, statuses tick per own turn
    f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 3 }, { id: 'sla_lawn', level: 1 }] },
      allies: [{ id: 'test_knight', x: 3, y: 3 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_archer', x: 4, y: 6 }, { id: 'test_minion', x: 8, y: 8 }] });
    t.eq(use(f.u, 'sla_hold_still', 5, 4), true, 'AI round: grabbed (III: until the end of his next 2 turns)');
    t.eq(use(f.u, 'sla_lawn', 4, 4), true, 'AI round: yelled');
    for (let i = 0; i < 4 && !f.s.result; i++) DD.Combat.endRound();
    // [review v2] exact: the III hold lasts through Slate's next 2 turns (he lets go at the end of his round-3 turn) and
    // the taunt covered round 1, so nothing of either is left by round 5
    t.ok(!DD.Slate.heldBy(f.u) && DD.Combat.state.units.every(function (x) { return !has(x, 'sla_grappled') && !has(x, 'taunt'); }), 'after 4 rounds no hold and no taunt is left');
    noErrors(t, 'edge cases', p0);
  });

  // ---- AutoPlay battles ---------------------------------------------------------------------------------------------
  /** v2 leveling: level 1 = the two starters; 3 = two more learned; 5 = four skills, two upgraded to II. */
  function slateKit(level, variant) {
    const one = function (id, lv) { return { id: id, level: lv || 1 }; };
    if (level <= 1) return [one('sla_hold_still'), one('sla_personal_space')];
    if (level <= 3) return variant ? [one('sla_hold_still'), one('sla_personal_space'), one('sla_foot_down'), one('sla_get_over_here')]
      : [one('sla_hold_still'), one('sla_personal_space'), one('sla_rocks_fall'), one('sla_lawn')];
    return variant ? [one('sla_hold_still', 2), one('sla_personal_space', 2), one('sla_rock_bottom'), one('sla_gasket')]
      : [one('sla_personal_space', 2), one('sla_air_mail'), one('sla_hold_still', 2), one('sla_lawn')];
  }
  function battles(t, acts, kinds, levels) {
    const used = {};
    let fights = 0, wins = 0, slateUses = 0;
    const p0 = DD.problems.length;
    acts.forEach(function (act) {
      levels.forEach(function (level) {
        kinds.forEach(function (kind, ki) {
          const enc = DD.getEncounter('test_a' + act + '_' + kind);
          if (!enc) return;
          const party = ['slate', 'test_knight', 'test_cleric', 'test_mage'].map(function (id) {
            return DD.Combat.makeRunHero(id === 'slate' ? { id: id, level: level, skills: slateKit(level, (act + ki) % 2) } : { id: id, level: level });
          });
          const rng = DD.RNG('sla-autoplay-v2:' + t.seed + ':' + act + ':' + level + ':' + kind);
          const setup = DD.Encounter.build(enc, party, { rng: rng, difficulty: 'normal', act: act });
          DD.Combat.start(setup, { seed: rng.int(1, 1e9), headless: true, difficulty: 'normal', kind: kind });
          const s = DD.Combat.state;
          DD.Act.addRule({ id: 'sla_usage_probe', name: 'Usage Probe', hooks: { onSkillUsed: function (ctx) {
            if (ctx.user && ctx.user.defId === 'slate' && !DD.Act.simulating) { used[ctx.skill.id] = (used[ctx.skill.id] || 0) + 1; slateUses++; }
          } } });
          const res = DD.AutoPlay.runBattle(30);
          fights++;
          if (res.result === 'victory') wins++;
          t.ok(res.result === 'victory' || res.result === 'defeat' || res.timeout, 'act ' + act + ' L' + level + ' ' + kind + ': battle finished (' + res.result + ', ' + res.rounds + ' rounds)');
          t.ok(Array.isArray(s.order) && s.order.length > 0, 'act ' + act + ' L' + level + ' ' + kind + ': initiative was rolled');
          s.units.forEach(function (x) {
            if (!x.dead && !x.downed && !DD.Grid.isWalkable(x.x, x.y, x)) t.fail('act ' + act + ' L' + level + ' ' + kind + ': ' + x.name + ' ended on an unwalkable tile');
          });
        });
      });
    });
    noErrors(t, 'battles', p0);
    t.log('fights ' + fights + ', wins ' + wins + ', Slate skill uses ' + slateUses + ': ' + JSON.stringify(used));
    return { used: used, fights: fights, wins: wins, uses: slateUses };
  }

  T.suite('hero_slate: AutoPlay v2 battles — acts 1-3 normal + elite at levels 1 / 3 / 5', function (t) {
    const r = battles(t, [1, 2, 3], ['normal', 'elite'], [1, 3, 5]);
    t.ok(r.fights >= 18, 'fought ' + r.fights);
    t.ok(r.uses >= r.fights, 'Slate acts in these fights (' + r.uses + ' skill uses)');
    t.ok(Object.keys(r.used).length >= 5, 'Slate uses a spread of his kit: ' + Object.keys(r.used).join(', '));
    // (the fixture elite is an immovable brute he can't lift, so his lifts shine in the boss suite below)
    const skillUses = r.uses - (r.used.sla_love_tap || 0);
    t.ok(skillUses >= r.fights / 2, 'not just Love Tap: ' + skillUses + ' uses of his skills');
    t.ok(r.wins >= r.fights / 2, 'the party wins most of them (' + r.wins + '/' + r.fights + ')');
  });

  T.suite('hero_slate: AutoPlay v2 battles — the fixture boss at levels 1 / 3 / 5', function (t) {
    const b = battles(t, [1, 2, 3], ['boss'], [1, 3, 5]);
    t.ok(b.fights >= 9, 'fought ' + b.fights);
    t.ok(b.uses >= b.fights, 'Slate acts in these fights (' + b.uses + ' skill uses)');
    t.ok(Object.keys(b.used).length >= 4, 'a spread of skills: ' + Object.keys(b.used).join(', '));
    t.ok(b.used.sla_personal_space > 0 && b.used.sla_hold_still > 0, 'the starting throw and grapple get used (the Overlord can be lifted)');
    t.ok(b.wins >= b.fights / 2, 'the party wins most of them (' + b.wins + '/' + b.fights + ')');
  });

  T.suite('hero_slate: AutoPlay finds the set pieces (pit throw, Tantrum) and tooltips render', function (t) {
    function probe() {
      const used = [];
      DD.Act.addRule({ id: 'sla_pick_probe', name: 'Probe', hooks: { onSkillUsed: function (ctx) { if (ctx.user && ctx.user.defId === 'slate' && !DD.Act.simulating) used.push(ctx.skill.id); } } });
      return used;
    }
    // a goblin between Slate and a pit: the throw is a YEET
    let f = fight({ slate: { x: 2, y: 4, skills: [{ id: 'sla_personal_space', level: 1 }, { id: 'sla_hold_still', level: 1 }] },
      enemies: [{ id: 'test_grunt', x: 3, y: 4 }, { id: 'test_archer', x: 8, y: 0 }], terrain: function (tl) { if (tl.x === 5 && tl.y === 4) tl.t = 'pit'; } });
    let used = probe();
    const g = at(3, 4);
    DD.AutoPlay.takeTurn();
    t.ok(used.indexOf('sla_personal_space') >= 0 && g.dead, 'AutoPlay throws the goblin into the pit (' + used.join(', ') + ')');
    // three foes around him and 100 Hype: TANTRUM
    f = fight({ w: 11, h: 11, slate: { x: 5, y: 5 }, enemies: [{ id: 'test_grunt', x: 6, y: 5 }, { id: 'test_grunt', x: 4, y: 5 }, { id: 'test_grunt', x: 5, y: 4 }] });
    f.s.hype = 100;
    used = probe();
    DD.AutoPlay.takeTurn();
    t.ok(used.indexOf('sla_tantrum') >= 0, 'AutoPlay throws a Tectonic Tantrum at 100 Hype (' + used.join(', ') + ')');
    // HUD / codex tooltips for every skill, item and status
    if (DD.UI && typeof DD.UI.skillTooltipHtml === 'function') {
      ALL_SKILLS.forEach(function (id) {
        for (let lv = 1; lv <= DD.getSkill(id).levels.length; lv++) {
          const h = DD.UI.skillTooltipHtml(id, lv, f.u);
          t.ok(typeof h === 'string' && h.length > 50 && !/undefined|NaN/.test(h), 'tooltip ' + id + ' L' + lv);
        }
      });
      ['sla_mitts', 'sla_cardigan', 'sla_ledger'].forEach(function (id) {
        const h = DD.UI.itemTooltipHtml(id);
        t.ok(typeof h === 'string' && h.length > 50 && !/undefined|NaN/.test(h), 'item tooltip ' + id);
      });
      [{ id: 'sla_rage', stacks: 3, turns: -1, source: null, data: {} }, { id: 'sla_grappled', stacks: 1, turns: 2, source: f.u.id, data: {} }].forEach(function (s) {
        const h = DD.UI.statusTooltipHtml(s);
        t.ok(typeof h === 'string' && h.length > 50 && !/undefined|NaN/.test(h), 'status tooltip ' + s.id);
      });
    } else t.log('DD.UI not loaded: tooltips skipped');
  });

  // ---- AutoPlay: grab and squeeze (D9 sustain) -------------------------------------------------------------------
  T.suite('hero_slate: AutoPlay grabs and squeezes (Stress Ball); Hold Still\'s autoplayValue', function (t) {
    const p0 = DD.problems.length;
    const AI = DD.Slate.HOLD_AI;
    t.ok(AI >= 1.5 && AI <= 2.5, 'HOLD_AI in the spec\'s 1.5-2.5 band (' + AI + ')');
    function probe() {
      const used = [];
      DD.Act.addRule({ id: 'sla_squeeze_probe', name: 'Probe', hooks: { onSkillUsed: function (ctx) { if (ctx.user && ctx.user.defId === 'slate' && !DD.Act.simulating) used.push(ctx.skill.id); } } });
      return used;
    }
    function hv(f, x, y) { return DD.Targeting.pure(function () { return DD.Slate.holdValue(DD.Targeting.buildCtx(f.u, slotOf(f.u, 'sla_hold_still'), { x: x, y: y })); }); }
    // [v3.7] every case also carries the lock (DD.Slate.lockValue: the held foe's expected damage, quick pass only)
    function lk(f, x, y) { return DD.Targeting.pure(function () { return DD.Slate.lockValue(DD.Targeting.buildCtx(f.u, slotOf(f.u, 'sla_hold_still'), { x: x, y: y })); }); }
    // Slate at 40% HP, a grunt next to him: AutoPlay grabs it and squeezes it (the same turn, or the next).
    // [v3.7 lift] the hold heal went 4 / 5 / 5 -> 5 / 6 / 6: Stress Ball I-III (4 / 5 / 6) now heals no more than the hold
    // heal of the same level, so the squeeze case pairs Hold Still I (hug 5) with Stress Ball III (6 + 5 damage)
    [1, 2].forEach(function (lv) {
      const ball = lv === 1 ? 1 : 3;
      const f = fight({ slate: { x: 4, y: 4, level: lv === 1 ? 1 : 5, skills: [{ id: 'sla_hold_still', level: 1 }, { id: 'sla_stress_ball', level: ball }] },
        enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 4 }] });
      f.u.hp = Math.round(f.u.maxHp * 0.4);
      const hp0 = f.u.hp;
      const used = probe();
      DD.AutoPlay.takeTurn();
      const first = used.slice();
      if (used.indexOf('sla_stress_ball') < 0 && !f.s.result) { untilTurnOf(f.u); DD.AutoPlay.takeTurn(); }
      const gi = used.indexOf('sla_hold_still'), si = used.indexOf('sla_stress_ball');
      t.ok(gi >= 0 && first.indexOf('sla_hold_still') >= 0, 'L' + lv + ': AutoPlay grabs on its first turn (' + first.join(', ') + ')');
      // [balance pass, Nov 18] Hold Still I's hold heal went 3 → 4 (T8), Stress Ball I's own heal: a squeeze at I trades
      // the hold heal for an equal one plus 3 damage, so AutoPlay rightly prefers Love Tap's 5 there; at II it squeezes
      if (lv > 1) t.ok(si > gi, 'Stress Ball III over hug I: and squeezes it the same turn or the next (' + used.join(', ') + ')');
      else t.ok(L('sla_stress_ball', 1).heal <= DD.Slate.HUG[0], 'L1: no squeeze asked (Stress Ball I heals ' + L('sla_stress_ball', 1).heal + ', the hold heal it replaces ' + DD.Slate.HUG[0] + '; ' + used.join(', ') + ')');
      t.ok(f.u.hp > hp0, 'L' + lv + ': Slate healed (' + hp0 + ' → ' + f.u.hp + ')');
      t.log('L' + lv + ': turn 1 ' + first.join(', ') + (used.length > first.length ? '; turn 2 ' + used.slice(first.length).join(', ') : ''));
    });
    // holdValue: HOLD_AI alone without Stress Ball; more with it ready (now, or next turn). [Nov 18] Every case also
    // carries the hold-heal term (hug × (1 + 0.8 × turns), priced by healWorth): `hug1` below is that term at level I.
    const hug1 = function (u) { return DD.AutoPlay.healWorth(u, L('sla_hold_still', 1).hug) * (1 + 0.8 * L('sla_hold_still', 1).turns); };
    let f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_brute', x: 3, y: 4 }] });
    f.u.hp = Math.round(f.u.maxHp * 0.4);
    const near = function (a, b) { return Math.abs(a - b) < 1e-9; };
    t.ok(lk(f, 5, 4) > 0, 'the lock is worth something: the grunt would stab him (' + lk(f, 5, 4) + ')');
    t.ok(near(hv(f, 5, 4), AI + hug1(f.u) + lk(f, 5, 4)), 'no Stress Ball socketed: holdValue = HOLD_AI + the hold heals + the lock (' + hv(f, 5, 4) + ')');
    t.eq(hv(f, 3, 4), 0, 'an immovable brute: nothing to hold, 0');
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }, { id: 'sla_stress_ball', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    const sb = L('sla_stress_ball', 1);
    f.u.hp = Math.round(f.u.maxHp * 0.4);   // below half: a heal is worth 1.5 a point
    let v = hv(f, 5, 4);
    t.ok(v > AI && near(v, AI + sb.heal * 1.5 + 0.5 * sb.dmg + hug1(f.u) + lk(f, 5, 4)), 'Stress Ball ready, Slate below half HP: HOLD_AI + heal × 1.5 + ½ dmg + the hold heals (' + v + ')');
    f.u.hp = f.u.maxHp - 2;
    v = hv(f, 5, 4);
    t.ok(near(v, AI + 2 * 0.8 + 0.5 * sb.dmg + 2 * 0.8 * 1.8 + lk(f, 5, 4)), 'Slate missing 2 HP: HOLD_AI + 2 × 0.8 + ½ dmg + 2 × 0.8 × 1.8 (' + v + ')');
    f.u.hp = f.u.maxHp;
    v = hv(f, 5, 4);
    t.ok(near(v, AI + 0.5 * sb.dmg + lk(f, 5, 4)), 'at full HP: the squeeze\'s damage only (no heal to price) (' + v + ')');
    const sl = slotOf(f.u, 'sla_stress_ball');
    f.u.hp = f.u.maxHp - 2;
    sl.cd = 1; sl.fresh = false;
    t.ok(hv(f, 5, 4) > AI + hug1(f.u) + lk(f, 5, 4), 'Stress Ball off cooldown by his next turn (cd 1, not fresh): still counted (the hold lasts through it)');
    sl.cd = 1; sl.fresh = true;
    t.ok(near(hv(f, 5, 4), AI + hug1(f.u) + lk(f, 5, 4)), 'Stress Ball just used (cd 1, fresh): not ready next turn, HOLD_AI + the hold heals only');
    sl.cd = 0; sl.fresh = false;
    // the quick pass prices the self-heal; the exact pass leaves it to the dry run. [Nov 18] Holding a foe with no squeeze
    // yet this turn, both subtract the hold heal the squeeze forfeits (HUG[0] for a direct grab, priced by healWorth)
    f.u.hp = Math.round(f.u.maxHp * 0.4);
    DD.Slate.grab(f.u, at(5, 4), 1);
    const ctx = DD.Targeting.buildCtx(f.u, sl, { x: 5, y: 4 });
    ctx.L = sb;
    const forfeit = DD.AutoPlay.healWorth(f.u, DD.Slate.HUG[0]);
    t.ok(near(forfeit, DD.Slate.HUG[0] * 1.5), 'the forfeit below half HP: hug × 1.5 (' + forfeit + ')');
    const q = DD.getSkill('sla_stress_ball').aiScore(ctx);
    t.ok(near(q, sb.heal * 1.5 - forfeit), 'Stress Ball aiScore (quick pass, below half HP): heal × 1.5 − the forfeited hold heal (' + q + ')');
    ctx.autoplay = { preview: null };
    t.ok(near(DD.getSkill('sla_stress_ball').aiScore(ctx), -forfeit), 'Stress Ball aiScore with ctx.autoplay (exact pass): − the forfeited hold heal');
    noErrors(t, 'AutoPlay squeeze', p0);
  });

  // ---- sprite ----------------------------------------------------------------------------------------------------
  T.suite('hero_slate: sprite, rune flare, holding pose, portrait and Boulder painter', function (t) {
    const p0 = DD.problems.length;
    const spec = DD.getHero('slate').sprite;
    const W = 160, H = 180;
    function paint(statuses, opts, unitIn) {
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const unit = unitIn || { id: 'sla_probe', defId: 'slate', kind: 'hero', statuses: statuses || [], flags: {}, data: {} };
      DD.Sprites.draw(c.getContext('2d'), spec, W / 2, H - 20, 2, Object.assign({ t: 1.3, unit: unit, still: true }, opts || {}));
      const d = c.getContext('2d').getImageData(0, 0, W, H).data;
      let px = 0, cyan = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 30) px++;
        if (d[i + 3] > 30 && d[i] < 170 && d[i + 1] > 200 && d[i + 2] > 215) cyan++;
      }
      return { px: px, cyan: cyan, data: d };
    }
    const calm = paint([]);
    const hot = paint([{ id: 'sla_rage', stacks: 5, turns: -1 }]);
    t.ok(calm.px > 2000, 'paints a big golem (' + calm.px + ' px)');
    t.ok(hot.cyan > calm.cyan * 2 + 40, 'runes flare cyan at Rage 3+ (' + calm.cyan + ' → ' + hot.cyan + ')');
    ['attack', 'cast', 'hurt', 'downed'].forEach(function (pose) { t.ok(paint([], { pose: pose, poseT: 0.4 }).px > 1000, 'pose ' + pose); });
    t.ok(paint([{ id: 'sla_rage', stacks: 4, turns: -1 }], { still: false, facing: -1 }).px > 1000, 'animated, facing left');
    // the holding pose reads the board: a Grappled foe sourced to him
    const f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    const free = paint(null, {}, f.u);
    use(f.u, 'sla_hold_still', 5, 4);
    const holding = paint(null, {}, f.u);
    let diff = 0;
    for (let i = 3; i < free.data.length; i += 4) if ((free.data[i] > 30) !== (holding.data[i] > 30)) diff++;
    t.ok(diff > 30, 'he reaches out while holding someone (' + diff + ' px differ)');
    const m = DD.Sprites.metrics('slate');
    t.ok(m.height > 44 && m.height < 56, 'about 50 px tall at zoom 1 (' + Math.round(m.height) + ')');
    const pc = DD.Sprites.portrait('slate', 64);
    t.ok(pc && pc.width === 64, 'portrait');
    const c = document.createElement('canvas');
    c.width = 80; c.height = 80;
    const ctx = c.getContext('2d');
    ctx.translate(40, 50);
    DD.getObject('sla_boulder').draw(DD.Iso.painter(ctx, {}), { id: 'sla_boulder', hp: 5, maxHp: 5, data: {} }, 0);
    const d = ctx.getImageData(0, 0, 80, 80).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 30) n++;
    t.ok(n > 300, 'Boulder painter draws (' + n + ' px)');
    t.eq(DD.problems.slice(p0).filter(function (w) { return /Sprite|sprite|Error in/.test(w); }).length, 0, 'no sprite warnings');
  });

  // ---- v2 requests (Nov 3): barrels, flyers --------------------------------------------------------------------------
  T.suite('hero_slate: v2 requests — Love Tap pops a barrel (his own blast, as previewed); Hold Still and Rock Bottom are for foes only; a thrown flyer floats over the lava', function (t) {
    const p0 = DD.problems.length;
    const f = fight({ slate: { skills: [{ id: 'sla_hold_still', level: 3 }, { id: 'sla_rock_bottom', level: 3 }] },
      objects: [{ x: 3, y: 4, id: 'barrel_explosive' }, { x: 2, y: 5, id: 'barrel_explosive' }], enemies: [{ id: 'test_grunt', x: 4, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }] });
    const u = f.u, g = at(4, 4), g0 = g.hp, r0 = rage(u);
    t.ok(!valid(u, 'sla_hold_still', 3, 4) && !valid(u, 'sla_hold_still', 2, 5), 'Hold Still: a barrel is not a foe to grab');
    t.ok(!valid(u, 'sla_rock_bottom', 3, 4) && !valid(u, 'sla_rock_bottom', 2, 5), 'Rock Bottom: nor one to slam');
    t.ok(!DD.Targeting.validTargets(u, slotOf(u, 'sla_hold_still')).some(function (q) { return q.obj; }) &&
      !DD.Targeting.validTargets(u, slotOf(u, 'sla_rock_bottom')).some(function (q) { return q.obj; }), '...neither lists a barrel among its targets');
    const love = DD.Targeting.validTargets(u, u.basic).filter(function (q) { return q.obj === 'barrel_explosive'; });
    t.eq(love.length, 2, 'Love Tap can be aimed at both adjacent barrels');
    const hp0 = u.hp;
    const prev = DD.Combat.preview(u, u.basic, 3, 4);
    t.eq(prev.detonates, 'barrel_explosive', 'the preview detonates it');
    t.eq(use(u, 'sla_love_tap', 3, 4), true, 'Love Tap on the barrel');
    t.ok(!DD.Grid.tile(3, 4).obj, 'it went off');
    t.eq(hp0 - u.hp, (prev.perUnit[u.id] || {}).dmg || 0, 'Slate eats his own blasts exactly as previewed (' + (hp0 - u.hp) + ')');
    t.eq(g0 - g.hp, (prev.perUnit[g.id] || {}).dmg || 0, 'the grunt too (' + (g0 - g.hp) + ')');
    t.eq(rage(u), r0, 'no Rage from his own blast (nobody ELSE hit him)');
    t.eq(u.ap, 2, '1 AP');
    // a flying foe thrown onto lava hovers there, unburnt (the floor is not its problem); a walker is not so lucky
    function lavaThrow(flying) {
      const l = fight({ slate: { skills: [{ id: 'sla_personal_space', level: 1 }] }, terrain: function (tl) { if (tl.x === 5 && tl.y === 4) tl.t = 'lava'; },
        enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 8, y: 8 }] });
      const v = at(3, 4), v0 = v.hp;
      v.flags.flying = flying;
      const pv = DD.Combat.preview(l.u, slotOf(l.u, 'sla_personal_space'), 5, 4);
      t.eq(use(l.u, 'sla_personal_space', 5, 4), true, (flying ? 'flyer' : 'walker') + ' thrown at the lava');
      return { v: v, lost: v0 - (v.dead ? 0 : v.hp), said: (pv.perUnit[v.id] || {}).dmg || 0 };
    }
    const fly = lavaThrow(true), walk = lavaThrow(false);
    t.ok(fly.v.x === 5 && fly.v.y === 4 && !fly.v.dead && !has(fly.v, 'burn'), 'the flyer comes down over the lava, unburnt');
    t.eq(fly.lost, fly.said, 'the flyer loses what the preview said (' + fly.lost + ')');
    t.ok(walk.v.dead || walk.lost > fly.lost || has(walk.v, 'burn'), 'a walker thrown there pays for the lava (' + walk.lost + ' lost)');
    noErrors(t, 'v2 requests', p0);
  });

  // ---- finish (Nov 14): the playtest findings held for the sustain build -----------------------------------------------
  T.suite('hero_slate: finish — Short Fuse says what counts: a buff status does, Block from an ally doesn\'t (heroes-6 / desc-sweep-6)', function (t) {
    const p0 = DD.problems.length;
    const f = fight({ slate: { x: 2, y: 4 }, allies: [{ id: 'valdris', x: 3, y: 4, level: 1, skills: ['val_forge_armour', 'val_forge_weapon'] }],
      enemies: [{ id: 'test_grunt', x: 8, y: 8 }], order: ['valdris'] });
    const v = DD.Combat.heroes().filter(function (u) { return u.defId === 'valdris'; })[0];
    if (!DD.Combat.isTurnOf(v)) DD.Combat.giveTurnTo(v);
    const sk = function (id) { return v.skills.filter(function (s) { return s.id === id; })[0]; };
    t.ok(DD.Combat.useSkill(v, sk('val_forge_armour'), f.u.x, f.u.y) && f.u.block > 0, 'Forge Armor gives Slate Block (' + f.u.block + ')');
    t.eq(rage(f.u), 0, 'Block from an ally: no Rage, as the text says');
    t.ok(DD.Combat.useSkill(v, sk('val_forge_weapon'), f.u.x, f.u.y), 'Forge Weapon (a buff status) on Slate');
    t.eq(rage(f.u), 1, 'a buff status: +1 Rage');
    // every text that states the rule names the exception
    const texts = [DD.getHero('slate').passive.desc, DD.getStatus('sla_rage').desc({ stacks: 1 })].concat((DD.defs.narration.tips || []).filter(function (l) { return /Slate gains Rage/.test(l); }));
    t.ok(texts.length === 3 && texts.every(function (x) { return /gives him a buff status \(Block doesn't count\)/.test(x); }), 'passive, Rage status and tip say "a buff status (Block doesn\'t count)": ' + texts.join(' | '));
    noErrors(t, 'short fuse text', p0);
  });

  T.suite('hero_slate: finish — range texts follow his range items: Hard Pass, Get Over Here and the throws (heroes-v1 / desc-sweep-5)', function (t) {
    const p0 = DD.problems.length;
    const f = fight({ slate: { x: 1, y: 4, skills: ['sla_rocks_fall', 'sla_get_over_here', 'sla_personal_space', 'sla_air_mail'] }, enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    const u = f.u;
    // "up to N tiles": the target range for Hard Pass / Get Over Here; the throw distance (range − the lift tile) for the throws
    const CASES = [['sla_rocks_fall', 0], ['sla_get_over_here', 0], ['sla_personal_space', 1], ['sla_air_mail', 1]];
    [0, 1].forEach(function (bonus) {
      u.rangeBonus = bonus;
      CASES.forEach(function (c) {
        [1, 2, 3].forEach(function (lv) {
          const n = DD.Targeting.range(u, DD.getSkill(c[0]), lv)[1] - c[1];
          const d = desc(c[0], lv, u);
          t.ok(new RegExp('up to ' + n + ' tile').test(d), c[0] + ' L' + lv + ' with +' + bonus + ' range: "up to ' + n + '" (' + d + ')');
        });
      });
    });
    u.rangeBonus = 0;
    // the Mitts still count, in a fight and on a codex card (a RunHero has no range bonus to ask)
    u.items = ['sla_mitts'];
    t.ok(/up to 4 tiles/.test(desc('sla_personal_space', 1, u)), 'Mitts in a fight: Personal Space I throws 4 (' + desc('sla_personal_space', 1, u) + ')');
    u.items = [];
    // Get Over Here with +2 range (two range items): a foe two tiles further still lands next to him ("pull it next to you")
    const g = fight({ slate: { x: 1, y: 4, skills: ['sla_get_over_here'] }, enemies: [{ id: 'test_grunt', x: 7, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }] });
    g.u.rangeBonus = 2;
    const foe = at(7, 4);
    t.eq(use(g.u, 'sla_get_over_here', 7, 4), true, 'Get Over Here I reaches 6 tiles with +2 range');
    t.ok(foe.x === 2 && foe.y === 4, 'and pulls the foe all the way next to him (' + foe.x + ',' + foe.y + ')');
    noErrors(t, 'range texts', p0);
  });

  T.suite('hero_slate: finish — move 4 (audit-8: the weakest hero was too slow to reach the fight in acts 2-3)', function (t) {
    const h = DD.getHero('slate');
    t.eq(h.stats.mov, 4, 'Slate moves 4 (was 3)');
    t.ok(h.stats.init === -2 && h.stats.hp === 32 && h.stats.armor === 1 && h.flags.immovable === true, 'the rest of the golem is unchanged (init −2, 32 HP, armor 1, immovable)');
    const f = fight({ slate: { x: 1, y: 4, level: 1 }, enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    t.ok(DD.Combat.move(f.u, 5, 4) && f.u.x === 5, 'he walks 4 tiles in one move (1,4 → 5,4)');
  });

  // ---- finish review (Nov 14): audit-7, the engine's cantMoveNext asks Grappled when the hold ends ---------------------
  T.suite('hero_slate: finish review — Grappled tells predictions when the hold ends (shading / AutoPlay danger, audit-7)', function (t) {
    const p0 = DD.problems.length;
    [[1, false], [3, true]].forEach(function (c) {
      const lv = c[0];
      const f = fight({ slate: { x: 2, y: 4, skills: [{ id: 'sla_hold_still', level: lv }] }, enemies: [{ id: 'test_grunt', x: 3, y: 4 }, { id: 'test_grunt', x: 8, y: 8 }] });
      const g = at(3, 4);
      g.hp = g.maxHp = 200;
      t.eq(use(f.u, 'sla_hold_still', 3, 4), true, 'Hold Still ' + lv + ' grabs the grunt on his turn');
      t.ok(has(g, 'sla_grappled') && DD.Act.cantMoveNext(g), 'L' + lv + ' grab turn: the grunt\'s next turn is a held one (predicted)');
      pass();
      t.ok(DD.Combat.isTurnOf(f.u) && has(g, 'sla_grappled'), 'L' + lv + ': Slate\'s next turn, the grunt still held');
      t.eq(DD.Act.cantMoveNext(g), c[1], 'L' + lv + ' next turn: ' + (c[1] ? 'the hold outlasts this turn, so its next turn is still held' : 'the hold ends with this turn, so the grunt is predicted free'));
      pass();
      t.eq(has(g, 'sla_grappled'), c[1], 'L' + lv + ': the prediction came true (held at its turn: ' + has(g, 'sla_grappled') + ')');
    });
    noErrors(t, 'grappled heldThrough', p0);
  });

  // ---- Nov 18 conditional heal: "It Is Not a Hug" (.tmp/heal/plan.md §4.1) ----------------------------------------
  T.suite('hero_slate: conditional heal (Nov 18)', function (t) {
    const p0 = DD.problems.length;
    const HUG = DD.Slate.HUG;
    const near = function (a, b) { return Math.abs(a - b) < 1e-9; };
    // balance pass (Nov 18, T8): the plan's 3/4/4 raised one step (hug I 3 [2*, 5], II / III = I + 1): 0.98 hold heals a fight
    // against T8's 1.0 over 1,800 campaign runs; holdValue prices the hug, so a bigger one buys grabs (docs/notes/balance.md)
    t.eq(JSON.stringify(HUG), '[5,6,6]', 'DD.Slate.HUG = [5, 6, 6] (v3.7 lift: was [4, 5, 5])');
    [1, 2, 3].forEach(function (lv) { t.eq(L('sla_hold_still', lv).hug, HUG[lv - 1], 'Hold Still L' + lv + ': hug ' + HUG[lv - 1] + ' (never a key named heal)'); });
    t.ok(!L('sla_hold_still', 1).heal && DD.getSkill('sla_hold_still').tags.indexOf('heal') < 0 && DD.getSkill('sla_hold_still').kind !== 'heal', 'no L.heal, no heal tag, not kind heal');
    /** The labelled lift heals while fn runs: [{ src, target, n, healed }]. */
    function lifts(fn) {
      const out = [], orig = DD.Act.heal;
      DD.Act.heal = function (src, target, n, opts) {
        const r = orig.apply(this, arguments);
        if (opts && opts.via === 'lift:slate') out.push({ src: src, target: target, n: n, healed: r });
        return r;
      };
      try { fn(); } finally { DD.Act.heal = orig; }
      return out;
    }
    function healStat(u) { const b = DD.Combat.state.stats.units[u.id]; return b ? b.heals : 0; }
    /** Slate at (2, 4) with Hold Still at lv (+ extra.skills), extra.enemies / extra.allies; foes pass their turns. */
    function grabFight(lv, extra) {
      const sk = [{ id: 'sla_hold_still', level: lv }].concat((extra && extra.skills) || []);
      return fight({ slate: { x: 2, y: 4, skills: sk }, enemies: extra.enemies, allies: extra.allies });
    }
    const ENEMY = [{ id: 'test_grunt', x: 3, y: 4, hpMult: 4 }, { id: 'test_grunt', x: 8, y: 8 }];

    // 1. fires: the grab turn's end and each held turn end after it, then he lets go (I/II: 2 heals, III: 3)
    [1, 2, 3].forEach(function (lv) {
      const f = grabFight(lv, { enemies: ENEMY });
      const u = f.u, g = at(3, 4);
      u.hp -= 20;
      t.eq(use(u, 'sla_hold_still', 3, 4), true, 'L' + lv + ': grabbed');
      const want = L('sla_hold_still', lv).turns + 1;
      const got = [];
      let calls = [];
      const h0 = healStat(u);
      for (let k = 0; k < want + 1; k++) {
        const hp = u.hp;
        calls = calls.concat(lifts(function () { pass(); }));
        got.push(u.hp - hp);
      }
      const exp = [];
      for (let k = 0; k < want; k++) exp.push(HUG[lv - 1]);
      exp.push(0);
      t.eq(got.join(','), exp.join(','), 'L' + lv + ': +' + HUG[lv - 1] + ' at the grab turn\'s end and each held turn end, then none (' + got.join(',') + ')');
      t.ok(!has(g, 'sla_grappled'), 'L' + lv + ': and he let go');
      t.eq(calls.length, want, 'L' + lv + ': one labelled heal per held turn end (' + calls.length + ')');
      t.ok(calls.every(function (c) { return c.src === u && c.target === u && c.n === HUG[lv - 1]; }), 'L' + lv + ': src and target are Slate, via lift:slate');
      t.eq(healStat(u) - h0, HUG[lv - 1] * want, 'L' + lv + ': his heals stat grows by it (src = Slate)');
      t.eq(rage(u), 0, 'L' + lv + ': his own hold heal gives him no Rage (nobody touched him)');
    });
    // a direct DD.Slate.grab heals the default (HUG[0])
    let f = grabFight(1, { enemies: ENEMY });
    f.u.hp -= 20;
    DD.Slate.grab(f.u, at(3, 4), 1);
    let hp = f.u.hp;
    pass();
    t.eq(f.u.hp - hp, HUG[0], 'a direct DD.Slate.grab: the default hug ' + HUG[0]);
    // full HP: the heal is still called (a fire for the sim), heals 0
    f = grabFight(1, { enemies: ENEMY });
    use(f.u, 'sla_hold_still', 3, 4);
    let calls = lifts(function () { pass(); });
    t.ok(calls.length === 1 && calls[0].healed === 0 && f.u.hp === f.u.maxHp, 'full HP: one labelled call that heals 0');

    // 2. doesn't fire otherwise: a Stress Ball turn, the foe killed / pushed apart / Slate stunned
    f = grabFight(1, { enemies: ENEMY, skills: [{ id: 'sla_stress_ball', level: 1 }] });
    f.u.hp -= 20;
    use(f.u, 'sla_hold_still', 3, 4);
    hp = f.u.hp;
    t.eq(use(f.u, 'sla_stress_ball', 3, 4), true, 'Stress Ball: squeezed on the grab turn');
    t.eq(f.u.hp - hp, L('sla_stress_ball', 1).heal, 'Stress Ball: its own ' + L('sla_stress_ball', 1).heal);
    t.ok(DD.Slate.squeezed(f.u), 'Stress Ball: the squeeze marker is this turn');
    hp = f.u.hp;
    calls = lifts(function () { pass(); });
    t.ok(f.u.hp === hp && calls.length === 0, 'Stress Ball turn: no hold heal at its end (one grapple heal per turn)');
    t.ok(has(at(3, 4), 'sla_grappled') && !DD.Slate.squeezed(f.u), 'next turn: still held, the marker is stale');
    hp = f.u.hp;
    pass();
    t.eq(f.u.hp - hp, HUG[0], 'next turn without a squeeze: the hold heal is back (+' + HUG[0] + ')');
    [['killed', function (c) { DD.Act.kill(c.g, c.u); }],
      ['pushed apart', function (c) { DD.Act.push(c.k, c.g, { x: 1, y: 0 }, 2); }],
      ['Slate stunned', function (c) { DD.Act.addStatus(c.u, 'stun', { turns: 1 }, c.g); }],
      ['Slate sheeped', function (c) { DD.Act.addStatus(c.u, 'sheep', { turns: 1 }, c.g); }]].forEach(function (cs) {
      const f2 = grabFight(1, { enemies: ENEMY, allies: [{ id: 'test_knight', x: 3, y: 3 }] });
      const c = { u: f2.u, g: at(3, 4), k: at(3, 3) };
      c.u.hp -= 20;
      use(c.u, 'sla_hold_still', 3, 4);
      cs[1](c);
      const hp2 = c.u.hp;
      const cl = lifts(function () { pass(); });
      t.ok(c.u.hp === hp2 && cl.length === 0, cs[0] + ': no hold heal (' + (c.u.hp - hp2) + ', ' + cl.length + ' calls)');
    });
    // 3. caps: one heal per turn end, even after a second grab that turn (one hold at a time)
    f = grabFight(3, { enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 4 }, { id: 'test_grunt', x: 1, y: 4, hpMult: 4 }] });
    f.u.hp -= 20;
    use(f.u, 'sla_hold_still', 3, 4);
    slotOf(f.u, 'sla_hold_still').cd = 0;
    use(f.u, 'sla_hold_still', 1, 4);
    hp = f.u.hp;
    calls = lifts(function () { pass(); });
    t.ok(f.u.hp - hp === HUG[2] && calls.length === 1, 'two grabs in a turn: one hold, one heal of ' + HUG[2] + ' (' + (f.u.hp - hp) + ')');
    // 4. never revives: a downed Slate's tick heals nobody and he stays down
    f = grabFight(1, { enemies: ENEMY, allies: [{ id: 'test_knight', x: 0, y: 0 }] });
    use(f.u, 'sla_hold_still', 3, 4);
    DD.Act.damage(null, f.u, 999);
    t.ok(f.u.downed && !has(at(3, 4), 'sla_grappled'), 'downed: he let go');
    DD.Act.addStatus(at(3, 4), 'sla_grappled', { turns: 1, silent: true }, f.u);   // a stale hold record, as if nothing released it
    calls = lifts(function () { DD.Slate.tickHold(f.u); });
    t.ok(f.u.downed && f.u.hp <= 0 && calls.length === 0, 'downed Slate + a stale hold: no heal call, still downed');

    // 5. desc == execute: the numbers from the level, the Stress Ball clause only when it is socketed
    [1, 2, 3].forEach(function (lv) {
      const Lv = L('sla_hold_still', lv);
      // [v3.7] the lock: it can't move or attack (a boss can still attack, lead Dec 8; an elite can still hit him)
      const base = 'Grab an adjacent foe: ' + Lv.dmg + ' damage. It is Grappled until the end of your next ' +
        (Lv.turns === 1 ? 'turn' : Lv.turns + ' turns') + ': it can\'t move or attack (a boss can still attack; an elite can still hit you) and is dragged along. You heal ' + Lv.hug + ' HP at each of your turn ends while you hold it';
      t.eq(desc('sla_hold_still', lv), base + '.', 'L' + lv + ' desc');
      t.eq(desc('sla_hold_still', lv, { id: 'p', statuses: [], flags: {}, data: {}, items: [], skills: [{ id: 'sla_stress_ball', level: 1 }] }),
        base + ' (not on a turn you squeeze it).', 'L' + lv + ' desc with Stress Ball socketed');
    });
    t.eq(desc('sla_hold_still', 1), 'Grab an adjacent foe: 4 damage. It is Grappled until the end of your next turn: it can\'t move or attack (a boss can still attack; an elite can still hit you) and is dragged along. You heal 5 HP at each of your turn ends while you hold it.', 'the plan\'s exact sentence (I), at the v3.7 lift\'s hug 5 (the balance pass\'s 4 + 1), [v3.7] with the lock (bosses exempt, lead Dec 8)');
    f = grabFight(3, { enemies: ENEMY });
    use(f.u, 'sla_hold_still', 3, 4);
    const gd = DD.getStatus('sla_grappled').desc(st(at(3, 4), 'sla_grappled'));
    t.ok(gd.indexOf('Slate heals ' + HUG[2] + ' HP at the end of each of his turns while he holds it.') > 0, 'Grappled (III) names the heal: ' + gd);
    t.ok(DD.getStatus('sla_grappled').desc({ id: 'sla_grappled', stacks: 1, turns: 1, source: null, data: {} }).indexOf('heals ' + HUG[0] + ' HP') >= 0, 'Grappled with no level stored: the default ' + HUG[0]);
    // 6. preview honesty: Hold Still's heal is delayed, so its preview shows none on Slate
    f = grabFight(1, { enemies: ENEMY });
    f.u.hp -= 20;
    const prev = DD.Combat.preview(f.u, slotOf(f.u, 'sla_hold_still'), 3, 4);
    const pe = prev.perUnit[f.u.id];
    t.ok(!pe || !(pe.heal > 0), 'Hold Still\'s preview shows no heal on Slate (the desc carries the turn-end heal)');
    t.eq((prev.perUnit[at(3, 4).id] || {}).dmg, L('sla_hold_still', 1).dmg, 'and its damage as before');

    // 7. AutoPlay: holdValue prices the hold heals (0 when the grab likely kills); Stress Ball's forfeit
    [1, 3].forEach(function (lv) {
      const f3 = grabFight(lv, { enemies: ENEMY });
      const Lv = L('sla_hold_still', lv);
      const hv = function () { return DD.Targeting.pure(function () { return DD.Slate.holdValue(DD.Targeting.buildCtx(f3.u, slotOf(f3.u, 'sla_hold_still'), { x: 3, y: 4 })); }); };
      // [v3.7] plus the lock (lockValue; 0 too when the grab kills)
      const lock = DD.Targeting.pure(function () { return DD.Slate.lockValue(DD.Targeting.buildCtx(f3.u, slotOf(f3.u, 'sla_hold_still'), { x: 3, y: 4 })); });
      const full = hv();
      t.ok(near(full, DD.Slate.HOLD_AI + lock), 'L' + lv + ' full HP: holdValue = HOLD_AI + the lock (nothing to heal)');
      f3.u.hp = Math.round(f3.u.maxHp * 0.4);
      const want = DD.Slate.HOLD_AI + DD.AutoPlay.healWorth(f3.u, Lv.hug) * (1 + 0.8 * Lv.turns) + lock;
      t.ok(near(hv(), want) && hv() > full, 'L' + lv + ' hurt: holdValue = HOLD_AI + healWorth(hug) × (1 + 0.8 × ' + Lv.turns + ') + the lock (' + hv() + ')');
      at(3, 4).hp = 2;
      t.ok(near(hv(), DD.Slate.HOLD_AI), 'L' + lv + ': a grab that kills holds nothing: no heal term');
    });
    f = grabFight(1, { enemies: ENEMY, skills: [{ id: 'sla_stress_ball', level: 1 }] });
    f.u.hp = Math.round(f.u.maxHp * 0.4);
    const sctx = function () { const c = DD.Targeting.buildCtx(f.u, slotOf(f.u, 'sla_stress_ball'), { x: 3, y: 4 }); c.L = L('sla_stress_ball', 1); return c; };
    const SB = DD.getSkill('sla_stress_ball');
    t.ok(near(SB.aiScore(sctx()), DD.AutoPlay.healWorth(f.u, 4)), 'Stress Ball, nobody held: no forfeit');
    use(f.u, 'sla_hold_still', 3, 4);
    const forfeit = DD.AutoPlay.healWorth(f.u, HUG[0]);
    t.ok(forfeit > 0 && near(SB.aiScore(sctx()), DD.AutoPlay.healWorth(f.u, 4) - forfeit), 'Stress Ball while holding, no squeeze yet: − the hold heal it forfeits (' + forfeit + ')');
    use(f.u, 'sla_stress_ball', 3, 4);
    t.ok(near(SB.aiScore(sctx()), DD.AutoPlay.healWorth(f.u, 4)), 'after a squeeze this turn: nothing left to forfeit');
    // 8. Radio Edit: Hold Still heals, so it is never bleeped
    const B = DD.BossSvammiel;
    t.eq(DD.getSkill('sla_hold_still').heals, true, 'Hold Still: heals: true');
    if (B && B.healsWith) [1, 2, 3].forEach(function (lv) { t.ok(B.healsWith(DD.getSkill('sla_hold_still'), L('sla_hold_still', lv), null), 'healsWith(Hold Still L' + lv + ')'); });
    else t.log('svammiel not loaded: healsWith checked as heals: true only');
    // 9. barks
    const hb = DD.getHero('slate').barks.hug || [];
    t.eq(hb.join(' | '), 'It is NOT a hug. | Hmph. Therapeutic. | Stop. Wiggling.', 'barks.hug: the three lines');
    // 10. Short Fuse: someone else's conditional heal annoys him (Sparrow's Juice Box share: +1 Rage, intended)
    if (DD.getHero('sparrow') && DD.getSkill('spa_juicebox')) {
      const f4 = fight({ slate: { x: 2, y: 4 }, allies: [{ id: 'sparrow', x: 2, y: 5, level: 1, skills: [{ id: 'spa_juicebox', level: 1 }] }],
        enemies: [{ id: 'test_grunt', x: 4, y: 5, hpMult: 3 }, { id: 'test_grunt', x: 8, y: 8 }], order: ['sparrow'] });
      const sp = DD.Combat.heroes().filter(function (x) { return x.defId === 'sparrow'; })[0];
      if (!DD.Combat.isTurnOf(sp)) DD.Combat.giveTurnTo(sp);
      f4.u.hp -= 20;
      DD.Act.addStatus(at(4, 5), 'bleed', { stacks: 2 }, null);
      const hp4 = f4.u.hp;
      const jb = sp.skills.filter(function (x) { return x.id === 'spa_juicebox'; })[0];
      t.ok(DD.Combat.useSkill(sp, jb, 4, 5), 'Sparrow drains the Bleeding grunt');
      t.ok(f4.u.hp > hp4 && rage(f4.u) === 1, 'Slate, the most hurt ally within 2, drinks along (+' + (f4.u.hp - hp4) + ') and gains 1 Rage (' + rage(f4.u) + ')');
    } else t.log('sparrow not loaded: run with isolate=slate,sparrow for the Short Fuse share check');
    noErrors(t, 'conditional heal', p0);
  });

  // ---- [v3.7] the lock ----------------------------------------------------------------------------------------------
  /**
   * Hits and skill uses by `who` while fn runs: { hits: [{ target, dealt, held, lock }], used: [skill ids], freedAt } (lock:
   * the lock nulled that hit, d.slaLock; freedAt: where it stood when its Grappled came off, if it did).
   */
  function watchFoe(who, fn) {
    const rec = { hits: [], used: [], freedAt: null };
    const tag = 'sla_lock_probe_' + who.id;
    DD.Act.addRule({ id: tag, name: 'Lock probe', silent: true, hooks: {
      onTakeDamage: function (d) { if (d && d.source === who && !DD.Act.simulating) rec.hits.push({ target: d.target, dealt: d.dealt || 0, held: has(who, 'sla_grappled'), lock: !!d.slaLock }); },
      onSkillUsed: function (ctx) { if (ctx && ctx.user === who && !DD.Act.simulating) rec.used.push(ctx.skill.id); },
      onStatusRemoved: function (u, s) { if (u === who && s && s.id === 'sla_grappled' && !DD.Act.simulating && !rec.freedAt) rec.freedAt = { x: u.x, y: u.y }; },
    } });
    try { fn(); } finally { if (DD.Act.removeRule) DD.Act.removeRule(tag); }
    return rec;
  }
  T.suite('hero_slate: v3.7 the lock — a held foe can\'t move or attack; an elite still hits Slate, nobody else', function (t) {
    const p0 = DD.problems.length;
    // 1. the fixture grunt, held: its turn deals 0 to anyone and it stays put; it waits (no loop of tries)
    let f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] },
      allies: [{ id: 'test_knight', x: 6, y: 4 }, { id: 'test_mage', x: 5, y: 5, hp: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    let g = at(5, 4), kn = at(6, 4), mg = at(5, 5);
    f.u.oppRound = DD.Combat.state.round;
    t.eq(use(f.u, 'sla_hold_still', 5, 4), true, 'grunt: grabbed');
    t.eq(DD.AI.estimate(g, f.u, 4), 0, 'grunt: DD.AI.estimate of its stab reads 0 (on Slate)');
    t.eq(DD.AI.estimate(g, kn, 4), 0, 'grunt: and on the knight');
    let rec = watchFoe(g, function () { t.ok(untilTurnOf(f.u), 'grunt: the round comes back to Slate'); });
    t.ok(rec.hits.every(function (h) { return h.dealt === 0; }) && f.u.hp === L5_HP && kn.hp === kn.maxHp && mg.hp === 4, 'grunt: its turn dealt 0 (' + rec.hits.length + ' swings, skills: ' + (rec.used.join(', ') || 'none') + ')');
    t.ok(g.x === 5 && g.y === 4 && has(g, 'sla_grappled'), 'grunt: it stayed put, still held');
    t.eq(rec.used.length, 0, 'grunt: it waited (its only skill is a stab)');
    // 2. the same grunt as an elite: it stabs Slate (full damage, Rage), never the knight or the wounded mage
    f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] },
      allies: [{ id: 'test_knight', x: 6, y: 4 }, { id: 'test_mage', x: 5, y: 5, hp: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4); kn = at(6, 4); mg = at(5, 5);
    g.tier = 'elite';
    f.u.oppRound = DD.Combat.state.round;
    t.eq(use(f.u, 'sla_hold_still', 5, 4), true, 'elite: grabbed');
    t.ok(DD.AI.estimate(g, f.u, 4) > 0 && DD.AI.estimate(g, kn, 4) === 0 && DD.AI.estimate(g, mg, 4) === 0, 'elite: its estimates hit Slate only');
    t.ok(DD.Targeting.shuns(g, kn) && !DD.Targeting.shuns(g, f.u), 'elite: it shuns everyone but its holder');
    rec = watchFoe(g, function () { untilTurnOf(f.u); });
    t.ok(f.u.hp === L5_HP - 3 && rage(f.u) === 1, 'elite: it stabbed Slate (4 − 1 armor, +1 Rage; at ' + f.u.hp + ')');
    t.ok(kn.hp === kn.maxHp && mg.hp === 4 && rec.hits.every(function (h) { return h.target === f.u; }), 'elite: nobody else was hit');
    t.ok(g.x === 5 && g.y === 4, 'elite: it did not move');
    // 3. reach and shading: a held grunt threatens nothing; an elite only its holder's tile
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4);
    use(f.u, 'sla_hold_still', 5, 4);
    t.eq(DD.AI.reachOf(g).tiles.size, 0, 'shading: a held grunt threatens no tile');
    // 4. attacks of opportunity: a held foe makes none, on anyone
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 5, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4); kn = at(5, 5);
    use(f.u, 'sla_hold_still', 5, 4);
    t.ok(!DD.Act.opportunityOf(g, kn) && !DD.Act.opportunityOf(g, f.u), 'no attack of opportunity on the knight or Slate');
    g.tier = 'elite';
    t.ok(!DD.Act.opportunityOf(g, kn), 'an elite held makes none either (it can\'t attack on someone else\'s turn)');
    // 5. a wind-up due on a held turn fizzles (an elite keeps one that lands on Slate)
    f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 7, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4); kn = at(7, 4);
    use(f.u, 'sla_hold_still', 5, 4);
    t.ok(!!DD.AI.makeIntent(g, 'test_grunt_stab', { x: 6, y: 4 }, { turns: 1, label: 'Big Stab', noCooldown: true }), 'a wind-up is pending (Big Stab)');
    const cancels = [];
    const offW = DD.Events.on('windup:cancel', function (e) { if (e && e.unit === g) cancels.push(e.reason); });
    untilTurnOf(f.u);
    offW();
    t.ok(cancels.indexOf('Grappled') >= 0 && !(g.intents || []).some(function (it) { return it.label === 'Big Stab'; }), 'a due wind-up fizzled (' + cancels.join(', ') + ')');
    // 5b. [v3.7 fix] one announced before the grab fizzles AT the grab, its marked tiles with it (the HUD number of an
    // elite's wind-up can't tell one that misses Slate from one that lands on him); an elite's that lands on him stays
    const marks = function (u) { return DD.AI.windups().filter(function (w) { return w.unit === u; }); };
    const atGrab = function (u, fn) {
      const why = [];
      const off = DD.Events.on('windup:cancel', function (e) { if (e && e.unit === u) why.push(e.reason); });
      try { fn(); } finally { off(); }
      return why;
    };
    f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 7, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4);
    t.ok(!!DD.AI.makeIntent(g, 'test_grunt_stab', { x: 6, y: 4 }, { turns: 1, label: 'Big Stab', noCooldown: true }) && marks(g).length === 1, 'grunt: a wind-up is marked before the grab');
    let why = atGrab(g, function () { t.eq(use(f.u, 'sla_hold_still', 5, 4), true, 'grunt: grabbed'); });
    t.ok(why.indexOf('Grappled') >= 0 && marks(g).length === 0, 'grunt: the grab fizzled it at once, nothing marked (' + why.join(', ') + ')');
    f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 7, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4); kn = at(7, 4);
    g.tier = 'elite';
    DD.AI.makeIntent(g, 'test_grunt_stab', { x: 6, y: 4 }, { turns: 1, label: 'Big Stab', noCooldown: true });
    DD.AI.makeIntent(g, 'test_grunt_stab', { x: 4, y: 4 }, { turns: 1, label: 'Slate Stab', noCooldown: true });
    t.eq(marks(g).length, 2, 'elite: two wind-ups marked (one away from Slate, one on him)');
    why = atGrab(g, function () { use(f.u, 'sla_hold_still', 5, 4); });
    const left = marks(g);
    t.ok(why.length === 1 && left.length === 1 && left[0].label === 'Slate Stab' && left[0].dmg > 0,
      'elite: the one that misses Slate fizzled at the grab; the one on him stays, its number shown (' + left.map(function (w) { return w.label + ' ' + w.dmg; }).join(', ') + ')');
    const hp0 = f.u.hp;
    untilTurnOf(f.u);
    t.ok(f.u.hp < hp0 && kn.hp === kn.maxHp, 'elite: Slate Stab landed on Slate (' + hp0 + ' → ' + f.u.hp + '), the knight untouched');
    // 6. [v3.7 measure] no shoves: an elite's sweep aimed at Slate knocked the hero beside him into a wall (bump damage is
    // environmental: modifyOutgoingDamage never sees it). A held foe's pushes move none of its foes; free, they do
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 5, y: 5 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }], terrain: function (tl) { if (tl.x === 5 && tl.y === 6) tl.t = 'wall'; } });
    g = at(5, 4); kn = at(5, 5);
    g.tier = 'elite';
    use(f.u, 'sla_hold_still', 5, 4);
    let kp = DD.Act.push(g, kn, { x: 0, y: 1 }, 2, { bump: 4 });
    t.ok(kp.moved === 0 && kn.x === 5 && kn.y === 5 && kn.hp === kn.maxHp, 'held elite: its push moves the knight nowhere, no bump (at ' + kn.x + ',' + kn.y + ', HP ' + kn.hp + ')');
    DD.Slate.release(g);
    kp = DD.Act.push(g, kn, { x: 0, y: 1 }, 2, { bump: 4 });
    t.ok(kn.hp < kn.maxHp, 'control, let go: the same push slams the knight into the wall (HP ' + kn.hp + ')');
    // 7. [lead decision, Dec 8] bosses are exempt from the lock: a held boss is held as in v3.6 (it can't walk and is
    // dragged along), but it attacks anyone, and its estimates, attacks of opportunity, pushes and wind-ups are untouched
    f = fight({ ai: true, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] },
      allies: [{ id: 'test_knight', x: 6, y: 4 }, { id: 'test_mage', x: 5, y: 5, hp: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4); kn = at(6, 4); mg = at(5, 5);
    const lockOf = function () { return DD.Targeting.pure(function () { return DD.Slate.lockValue(DD.Targeting.buildCtx(f.u, slotOf(f.u, 'sla_hold_still'), { x: 5, y: 4 })); }); };
    const plainLock = lockOf();
    g.tier = 'boss'; g.isBoss = true;
    f.u.oppRound = DD.Combat.state.round;
    t.ok(plainLock > 0 && lockOf() === 0, 'boss: AutoPlay prices no lock on it (lockValue ' + plainLock + ' as a grunt → 0)');
    t.ok(!!DD.AI.makeIntent(g, 'test_grunt_stab', { x: 6, y: 4 }, { turns: 1, label: 'Boss Stab', noCooldown: true }) && marks(g).length === 1, 'boss: a wind-up on the knight is marked');
    why = atGrab(g, function () { t.eq(use(f.u, 'sla_hold_still', 5, 4), true, 'boss: grabbed'); });
    const gs = st(g, 'sla_grappled');
    t.ok(DD.Slate.lockFree(g) && DD.Slate.holdsNow(gs, g) && !DD.Slate.locks(gs, g) && !DD.Slate.strongFoe(g), 'boss: held, lock-free');
    t.ok(why.length === 0 && marks(g).length === 1 && marks(g)[0].dmg > 0, 'boss: the grab fizzled nothing; its wind-up stays marked with its number');
    t.ok(DD.Combat.cantMove(g), 'boss: it still can\'t walk (Grappled\'s v3.6 noMove)');
    t.ok(DD.AI.estimate(g, kn, 4) > 0 && DD.AI.estimate(g, mg, 4) > 0, 'boss: its estimates on the others are untouched');
    t.ok(!DD.Targeting.shuns(g, kn) && !DD.Targeting.shuns(g, mg), 'boss: it shuns nobody');
    t.ok(!!DD.Act.opportunityOf(g, kn), 'boss: it still makes attacks of opportunity on the knight');
    let gd = DD.getStatus('sla_grappled').desc(gs);
    t.ok(gd.indexOf('Held by Slate: can\'t move, and is dragged along when he walks. A boss: it can still attack, and its wind-ups go off. Free once') === 0, 'boss: the Grappled tooltip says so: ' + gd);
    rec = watchFoe(g, function () { untilTurnOf(f.u); });
    // (the knight's round-1 Block soaks the stab itself: the hit is what counts)
    t.ok(rec.hits.some(function (h) { return h.target === kn && !h.lock; }), 'boss: its Boss Stab went off on the knight (' +
      rec.hits.map(function (h) { return h.target.defId + ' ' + h.dealt; }).join(', ') + ')');
    t.ok(!rec.hits.some(function (h) { return h.lock; }) && rec.hits.some(function (h) { return h.target !== f.u && h.dealt > 0; }),
      'boss: no hit nulled; it hit someone other than Slate (' + rec.hits.map(function (h) { return h.target.defId + ' ' + h.dealt; }).join(', ') + ')');
    t.ok(g.x === 5 && g.y === 4 && has(g, 'sla_grappled'), 'boss: it stayed put, still held');
    // its pushes still shove
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 5, y: 5 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }], terrain: function (tl) { if (tl.x === 5 && tl.y === 6) tl.t = 'wall'; } });
    g = at(5, 4); kn = at(5, 5);
    g.tier = 'boss'; g.isBoss = true;
    use(f.u, 'sla_hold_still', 5, 4);
    DD.Act.push(g, kn, { x: 0, y: 1 }, 2, { bump: 4 });
    t.ok(has(g, 'sla_grappled') && kn.hp < kn.maxHp, 'boss: held, its push still slams the knight into the wall (HP ' + kn.hp + ')');
    // a squad member (elite tier) the fight's boss objective names is a boss too; outside its squad fight it is an elite
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, allies: [{ id: 'test_knight', x: 6, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    g = at(5, 4); kn = at(6, 4);
    g.tier = 'elite';
    use(f.u, 'sla_hold_still', 5, 4);
    gd = DD.getStatus('sla_grappled').desc(st(g, 'sla_grappled'));
    t.ok(DD.Targeting.shuns(g, kn) && DD.AI.estimate(g, kn, 4) === 0 && gd.indexOf('can\'t move or attack (an elite: it can still hit Slate)') > 0,
      'an elite outside a squad fight: locked (it shuns the knight, estimate 0); tooltip: ' + gd);
    const ob0 = DD.Combat.state.objective;
    DD.Combat.state.objective = { type: 'boss', bossIds: ['test_grunt'], text: 'Slate test' };
    DD.Act.touch();
    t.ok(DD.Slate.lockFree(g) && !DD.Targeting.shuns(g, kn) && DD.AI.estimate(g, kn, 4) > 0,
      'the same elite named by the boss objective (a squad member: the League, the Coven, the goats): lock-free');
    DD.Combat.state.objective = ob0;
    DD.Act.touch();
    // the grunt's tooltip: no elite or boss clause
    f = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    use(f.u, 'sla_hold_still', 5, 4);
    gd = DD.getStatus('sla_grappled').desc(st(at(5, 4), 'sla_grappled'));
    t.ok(gd.indexOf('Held by Slate: can\'t move or attack, and is dragged along when he walks. A wind-up it would land while held fizzles. Free once') === 0, 'grunt: the Grappled tooltip: ' + gd);
    noErrors(t, 'the lock', p0);
  });

  /** Every act 1-3 enemy kind (no bosses) that he can lift: held through its turn, next to Slate and two allies. */
  T.suite('hero_slate: v3.7 the lock — every act 1-3 enemy kind, held: no damage but (an elite) on Slate, no move, no loop', function (t) {
    const p0 = DD.problems.length;
    const ids = Object.keys(DD.defs.enemies || {}).filter(function (id) {
      const d = DD.getEnemy(id);
      return d && !/^test_/.test(id) && d.act >= 1 && d.act <= 3 && d.tier !== 'boss' && !d.isBoss &&
        !(d.flags && (d.flags.immovable || d.flags.untargetable));
    }).sort();
    t.ok(ids.length >= 20, ids.length + ' liftable act 1-3 enemy kinds');
    const moved = [], hurt = [], loops = [], skipped = [], acted = [];
    let elites = 0, hitSlate = 0;
    ids.forEach(function (id, i) {
      const pa = DD.problems.length;
      const f = fight({ ai: true, w: 11, h: 9, seed: 411200 + i, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] },
        allies: [{ id: 'test_knight', x: 6, y: 4 }, { id: 'test_mage', x: 5, y: 5 }], enemies: [{ id: id, x: 5, y: 4, hpMult: 4 }] });
      const v = at(5, 4);
      if (!v || v.side !== 'enemy' || !DD.Slate.grab(f.u, v, 1)) { skipped.push(id); return; }
      f.u.oppRound = DD.Combat.state.round;
      const others = DD.Combat.heroes().filter(function (h) { return h !== f.u; });
      const hp0 = others.map(function (h) { return h.hp; });
      const elite = DD.Slate.strongFoe(v);
      if (elite) elites++;
      let back = false;
      const rec = watchFoe(v, function () { back = untilTurnOf(f.u); });
      if (!back && !(DD.Combat.state && DD.Combat.state.result)) loops.push(id);
      const bad = rec.hits.filter(function (h) { return h.dealt > 0 && !(elite && h.target === f.u); });
      if (bad.length || others.some(function (h, k) { return h.hp < hp0[k]; }) || (!elite && f.u.hp < L5_HP)) hurt.push(id + ' (' + rec.used.join('+') + ')');
      if (elite && rec.hits.some(function (h) { return h.target === f.u && h.dealt > 0; })) hitSlate++;
      if (rec.used.length) acted.push(id + ': ' + rec.used.join('+'));
      if (!v.dead && !v.downed && !(v.x === 5 && v.y === 4)) moved.push(id + ' (' + rec.used.join('+') + ' → ' + v.x + ',' + v.y + ')');
      const errs = DD.problems.slice(pa).filter(function (w) { return /^Error in /.test(w); });
      if (errs.length) t.ok(false, id + ': ' + errs[0].slice(0, 160));
    });
    t.eq(hurt.join(', '), '', 'held, none dealt damage (an elite: to Slate only)');
    t.eq(moved.join(', '), '', 'held, none moved itself');
    t.eq(loops.join(', '), '', 'held, every turn ended (no loop of tries)');
    t.log(ids.length + ' kinds, ' + elites + ' elites (' + hitSlate + ' hit Slate), skipped: ' + (skipped.join(', ') || 'none') + '; skills used while held: ' + (acted.join(' · ') || 'none'));
    noErrors(t, 'the lock sweep', p0);
  });

  /**
   * [v3.7 review; lead decision Dec 8] Every liftable act-4 or boss kind, held through its turn (two placements: the party
   * next to it, and at range). 17 boss kinds can be lifted (the plan assumed none could); bosses are EXEMPT from the lock:
   * a boss-tier kind, or a squad member the fight's boss objective names (set here as its real fight does), is held as in
   * v3.6 — no hit of its is nulled by the lock, and it still acts (its skills, on anyone). Every other kind (Svammiel's
   * imp, act-4 adds) gets the lock: no damage but an elite's on Slate, no move. No kind loops.
   */
  function squadKinds() {
    const out = {};
    Object.keys(DD.defs.encounters || {}).forEach(function (k) {
      const ob = DD.defs.encounters[k] && DD.defs.encounters[k].objective;
      if (ob && ob.type === 'boss' && Array.isArray(ob.bossIds)) ob.bossIds.forEach(function (id) { out[id] = true; });
    });
    return out;
  }
  T.suite('hero_slate: v3.7 the lock — liftable bosses and act-4 kinds, held: a boss acts as in v3.6, the rest are locked, no loop', function (t) {
    const p0 = DD.problems.length;
    const squad = squadKinds();
    const ids = Object.keys(DD.defs.enemies || {}).filter(function (id) {
      const d = DD.getEnemy(id);
      return d && !/^test_/.test(id) && (d.tier === 'boss' || d.boss || squad[id] || !(d.act >= 1 && d.act <= 3)) &&
        !(d.flags && (d.flags.immovable || d.flags.untargetable));
    }).sort();
    if (!ids.length) { t.log('no liftable boss or act-4 kind loaded (isolate?)'); t.ok(true, 'nothing to sweep'); return; }
    const places = [[{ id: 'test_knight', x: 6, y: 4 }, { id: 'test_mage', x: 5, y: 5 }], [{ id: 'test_knight', x: 8, y: 4 }, { id: 'test_mage', x: 5, y: 7 }]];
    const lockHits = [], hurt = [], moved = [], loops = [], skipped = [], acted = [], bossMoves = [], tips = [];
    let named = 0;
    let n = 0, bossTurns = 0, bossActs = 0, bossKinds = 0, lockedKinds = 0;
    ids.forEach(function (id, i) {
      const d = DD.getEnemy(id), boss = d.tier === 'boss' || !!d.boss || !!squad[id];
      if (boss) bossKinds++; else lockedKinds++;
      places.forEach(function (allies, k) {
        const pa = DD.problems.length;
        const f = fight({ ai: true, w: 11, h: 9, seed: 411300 + 2 * i + k, slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: 1 }] },
          allies: allies, enemies: [{ id: id, x: 5, y: 4, hpMult: 4 }] });
        const v = at(5, 4);
        if (!v || v.side !== 'enemy') { skipped.push(id); return; }
        // a squad member is a boss in its own fight (objective.bossIds); the sandbox's objective names nobody
        if (squad[id]) DD.Combat.state.objective = { type: 'boss', bossIds: [id], text: 'Slate test' };
        if (!DD.Slate.grab(f.u, v, 1)) { skipped.push(id); return; }
        n++;
        if (DD.Slate.lockFree(v) !== boss) t.ok(false, id + ': lockFree ' + DD.Slate.lockFree(v) + ', expected ' + boss);
        // the tooltip on it: the boss clause in its own pronouns (Galbraith he, the hags she, the Gardener it)
        if (boss && k === 0) {
          const pr = DD.Act.pronouns(v), gd = DD.getStatus('sla_grappled').desc(st(v, 'sla_grappled'));
          if (gd.indexOf('A boss: ' + pr.sub + ' can still attack, and ' + pr.pos + ' wind-ups go off.') < 0 || !/ while he holds (him|her|it|them)\.$/.test(gd)) tips.push(id + ': ' + gd);
          else if (pr.sub !== 'it') named++;
        }
        f.u.oppRound = DD.Combat.state.round;
        const others = DD.Combat.heroes().filter(function (h) { return h !== f.u; });
        const hp0 = others.map(function (h) { return h.hp; });
        const elite = DD.Slate.strongFoe(v);
        let back = false;
        const rec = watchFoe(v, function () { back = untilTurnOf(f.u); });
        const tag = id + ' (' + (rec.used.join('+') || 'waited') + ')';
        if (!back && !(DD.Combat.state && DD.Combat.state.result)) loops.push(id);
        if (rec.hits.some(function (h) { return h.lock; })) {
          if (boss) lockHits.push(tag);
        }
        if (boss) {
          bossTurns++;
          if (rec.used.length || rec.hits.length) bossActs++;
          const onOthers = rec.hits.filter(function (h) { return h.target !== f.u && h.dealt > 0; }).reduce(function (a, h) { return a + h.dealt; }, 0);
          acted.push(tag + (onOthers ? ' ' + onOthers + ' on others' : ''));
          if (!v.dead && !v.downed && !(v.x === 5 && v.y === 4)) bossMoves.push(tag + ' → ' + v.x + ',' + v.y);
        } else {
          // a held foe may still hex Slate himself (asleep, he lets go where it stands): what counts is what it does while held
          const fa = rec.freedAt, freed = !!fa && fa.x === 5 && fa.y === 4;
          const bad = rec.hits.some(function (h) { return h.dealt > 0 && h.held && !(elite && h.target === f.u); }) ||
            (!fa && others.some(function (h, j) { return h.hp < hp0[j]; }));
          if (bad) hurt.push(tag);
          if (fa ? !freed : !v.dead && !v.downed && !(v.x === 5 && v.y === 4)) moved.push(tag + ' → ' + v.x + ',' + v.y);
        }
        const errs = DD.problems.slice(pa).filter(function (w) { return /^Error in /.test(w); });
        if (errs.length) t.ok(false, id + ': ' + errs[0].slice(0, 160));
      });
    });
    t.eq(lockHits.join(', '), '', 'held bosses: no hit of theirs nulled by the lock (held as in v3.6)');
    t.eq(tips.join(' | '), '', 'held bosses: the Grappled tooltip gives the boss clause in its own pronouns (' + named + ' kinds he / she)');
    if (bossTurns) t.ok(bossActs > bossTurns / 2, 'held bosses still act: ' + bossActs + ' of ' + bossTurns + ' held turns used a skill or swung');
    t.eq(hurt.join(', '), '', 'held non-boss kinds: none hurt anyone but (an elite) Slate');
    t.eq(moved.join(', '), '', 'held non-boss kinds: none moved itself');
    t.eq(loops.join(', '), '', 'held, every turn ended (no loop of tries)');
    t.log(ids.length + ' kinds (' + bossKinds + ' bosses, ' + named + ' of them he / she, ' + lockedKinds + ' locked), ' + n + ' held turns; skipped: ' + (skipped.join(', ') || 'none'));
    t.log('held bosses, what they did: ' + (acted.join(' · ') || 'none') + '; moved while held (v3.6 rules: teleports): ' + (bossMoves.join(' · ') || 'none'));
    noErrors(t, 'the boss lock sweep', p0);
  });

  // ---- [v3.7] free aim ----------------------------------------------------------------------------------------------
  T.suite('hero_slate: v3.7 free aim — throws land on any tile in range and sight (foes, barrels, crates, pits, lava); Rock Bottom onto any tile next to him', function (t) {
    const p0 = DD.problems.length;
    const sk = [{ id: 'sla_personal_space', level: 1 }, { id: 'sla_air_mail', level: 1 }, { id: 'sla_rock_bottom', level: 1 }];
    const PS = L('sla_personal_space', 1).dmg, RB = L('sla_rock_bottom', 1).dmg, AM = L('sla_air_mail', 1);
    /** Slate at 4,4 with a grunt east (5,4) and one south (4,5), 28 HP each, a far grunt so the fight goes on. */
    function two(extra) {
      const f = fight(Object.assign({ w: 11, slate: { x: 4, y: 4, skills: sk },
        enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 2 }, { id: 'test_grunt', x: 4, y: 5, hpMult: 2 }, { id: 'test_grunt', x: 10, y: 8 }].concat((extra && extra.more) || []) }, extra || {}));
      f.e = at(5, 4); f.so = at(4, 5);
      return f;
    }
    function prevOf(f, id, x, y) { return DD.Combat.preview(f.u, slotOf(f.u, id), x, y); }
    // 1. off the line: the thing next to him nearest the landing flies (one click); the preview shows it
    let f = two();
    t.ok(valid(f.u, 'sla_personal_space', 6, 2) && valid(f.u, 'sla_personal_space', 2, 6), 'diagonal tiles in range are targets');
    let pv = prevOf(f, 'sla_personal_space', 6, 2);
    t.ok(pv.tiles.some(function (p) { return p.x === 5 && p.y === 4; }) && pv.tiles.some(function (p) { return p.x === 6 && p.y === 2; }), 'the aim shows where it is lifted from and where it lands');
    t.eq(use(f.u, 'sla_personal_space', 6, 2), true, 'thrown at 6,2');
    t.ok(f.e.x === 6 && f.e.y === 2 && f.e.hp === 28 - PS && f.so.hp === 28, 'the east grunt (3 from the landing; the south one is 5) flew there and took ' + PS);
    t.eq((pv.perUnit[f.e.id] || {}).dmg, PS, 'as previewed');
    f = two();
    t.eq(use(f.u, 'sla_personal_space', 2, 6), true, 'thrown at 2,6');
    t.ok(f.so.x === 2 && f.so.y === 6 && f.e.x === 5, 'south-west: the south grunt flew');
    // 2. the held foe flies first; with none held, a tie goes to the one in line with the aim
    f = two();
    let p = DD.Slate.planThrow(f.u, { x: 6, y: 5 }, L('sla_personal_space', 1).range, 'foe');
    t.ok(p && p.thing && p.thing.unit === f.e, 'a tie (both 2 from 6,5): the one in line with the aim (east)');
    DD.Slate.grab(f.u, f.so, 1);
    p = DD.Slate.planThrow(f.u, { x: 6, y: 5 }, L('sla_personal_space', 1).range, 'foe');
    t.ok(p && p.thing && p.thing.unit === f.so, 'holding the south grunt: it flies first');
    t.eq(use(f.u, 'sla_personal_space', 6, 5), true, 'the held one thrown');
    t.ok(f.so.x === 6 && f.so.y === 5 && !has(f.so, 'sla_grappled') && f.e.x === 5, 'it landed, and the hold is over');
    // 3. onto a foe: both take it, the thrown one drops on the nearest free tile
    f = two({ more: [{ id: 'test_grunt', x: 6, y: 2, hpMult: 2 }] });
    let b = at(6, 2);
    pv = prevOf(f, 'sla_personal_space', 6, 2);
    t.eq(use(f.u, 'sla_personal_space', 6, 2), true, 'onto a grunt');
    t.ok(f.e.hp === 28 - PS && b.hp === 28 - PS, 'both take ' + PS + ' (' + (28 - f.e.hp) + ', ' + (28 - b.hp) + ')');
    t.ok(DD.Grid.dist(f.e, b) === 1 && b.x === 6 && b.y === 2, 'the thrown one dropped next to it (at ' + f.e.x + ',' + f.e.y + ')');
    t.ok((pv.perUnit[f.e.id] || {}).dmg === PS && (pv.perUnit[b.id] || {}).dmg === PS, 'as previewed');
    // 4. onto an explosive barrel: it goes off (the thrown grunt dropped next to it takes the blast too)
    f = two({ more: [{ id: 'test_grunt', x: 7, y: 2, hpMult: 2 }], objects: [{ x: 6, y: 2, id: 'barrel_explosive' }] });
    b = at(7, 2);
    t.ok(valid(f.u, 'sla_personal_space', 6, 2), 'a barrel is a landing');
    pv = prevOf(f, 'sla_personal_space', 6, 2);
    t.eq(use(f.u, 'sla_personal_space', 6, 2), true, 'onto the barrel');
    t.ok(!DD.Grid.tile(6, 2).obj || DD.Grid.tile(6, 2).obj.id !== 'barrel_explosive', 'the barrel went off');
    t.eq(b.hp, 28 - 8, 'the blast: 8 to the grunt next to it');
    t.ok(DD.Grid.dist(f.e, { x: 6, y: 2 }) === 1 && f.e.hp === 28 - 8 - PS, 'the thrown grunt landed in it: 8 + ' + PS);
    t.ok((pv.perUnit[b.id] || {}).dmg === 8 && (pv.perUnit[f.e.id] || {}).dmg === 8 + PS, 'as previewed');
    // 5. onto a crate: it takes the hit (7 breaks its 6)
    f = two({ objects: [{ x: 6, y: 2, id: 'crate' }] });
    t.eq(use(f.u, 'sla_personal_space', 6, 2), true, 'onto a crate');
    t.ok(!DD.Grid.tile(6, 2).obj && f.e.hp === 28 - PS && DD.Grid.dist(f.e, { x: 6, y: 2 }) === 1, 'the crate broke, the grunt dropped next to it');
    // 6. into a pit off the line: YEET; onto lava: 8 + Burn, then the impact
    f = two({ terrain: function (tl) { if (tl.x === 6 && tl.y === 2) tl.t = 'pit'; } });
    t.eq(use(f.u, 'sla_personal_space', 6, 2), true, 'into a pit');
    t.ok(f.e.dead, 'YEETed');
    f = two({ terrain: function (tl) { if (tl.x === 6 && tl.y === 2) tl.t = 'lava'; } });
    t.eq(use(f.u, 'sla_personal_space', 6, 2), true, 'onto lava');
    t.ok(f.e.hp === 28 - 8 - PS && has(f.e, 'burn'), 'lava: 8 + ' + PS + ' and Burning');
    // 7. an object thrown off the line shatters on the foe it hits
    f = fight({ w: 11, slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 6, y: 2, hpMult: 2 }, { id: 'test_grunt', x: 10, y: 8 }], objects: [{ x: 5, y: 4, id: 'crate' }] });
    b = at(6, 2);
    t.eq(use(f.u, 'sla_personal_space', 6, 2), true, 'a crate thrown at a grunt');
    t.ok(b.hp === 28 - PS && !DD.Grid.tile(5, 4).obj && !DD.Grid.tile(6, 2).obj, 'it took ' + PS + ', the crate shattered');
    // 8. what is no landing: a friend, a wall, out of sight, nothing in reach
    f = two({ allies: [{ id: 'test_mage', x: 6, y: 2 }], terrain: function (tl) { if (tl.x === 7 && tl.y === 4) tl.t = 'wall'; } });
    t.ok(!valid(f.u, 'sla_personal_space', 6, 2), 'not onto a friend');
    t.ok(!valid(f.u, 'sla_personal_space', 7, 4), 'not into a wall');
    t.ok(!valid(f.u, 'sla_personal_space', 8, 4), 'not out of sight (past the wall)');
    f = fight({ slate: { x: 4, y: 4, skills: sk }, enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    t.eq(DD.Targeting.validTargets(f.u, slotOf(f.u, 'sla_personal_space')).length, 0, 'nothing next to him: no target at all');
    // 9. Air Mail off the line: onto a safe empty tile in sight; the landing thuds
    f = fight({ w: 11, slate: { x: 4, y: 4, skills: sk }, allies: [{ id: 'test_knight', x: 3, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 2, y: 1 }, { id: 'test_grunt', x: 10, y: 8 }], terrain: function (tl) { if (tl.x === 1 && tl.y === 3) tl.t = 'lava'; if (tl.x === 3 && tl.y === 2) tl.t = 'pit'; } });
    const kn = at(3, 4);
    t.ok(!valid(f.u, 'sla_air_mail', 1, 3) && !valid(f.u, 'sla_air_mail', 3, 2) && !valid(f.u, 'sla_air_mail', 2, 1), 'Air Mail: never into lava, a pit or onto a foe');
    t.eq(use(f.u, 'sla_air_mail', 2, 2), true, 'Air Mail at 2,2');
    t.ok(kn.x === 2 && kn.y === 2 && at(2, 1).hp === 14 - AM.thud, 'the knight landed off the line; the grunt next to it took ' + AM.thud);
    // 10. Rock Bottom onto any tile next to him: the held foe first, onto a foe, into a pit
    f = two();
    DD.Slate.grab(f.u, f.e, 1);
    t.ok(valid(f.u, 'sla_rock_bottom', 4, 3) && valid(f.u, 'sla_rock_bottom', 3, 4), 'Rock Bottom: empty tiles next to him are targets');
    pv = prevOf(f, 'sla_rock_bottom', 4, 3);
    t.eq(use(f.u, 'sla_rock_bottom', 4, 3), true, 'slammed north');
    t.ok(f.e.x === 4 && f.e.y === 3 && f.e.hp === 28 - RB && has(f.e, 'sla_grappled'), 'the held grunt came down north, took ' + RB + ', still held');
    t.eq((pv.perUnit[f.e.id] || {}).dmg, RB, 'as previewed');
    f = two();
    DD.Slate.grab(f.u, f.e, 1);
    t.eq(use(f.u, 'sla_rock_bottom', 4, 5), true, 'the held one slammed onto the south grunt');
    t.ok(f.e.hp === 28 - RB && f.so.hp === 28 - RB && DD.Grid.dist(f.e, f.so) === 1, 'both take ' + RB + '; it dropped next to it (at ' + f.e.x + ',' + f.e.y + ')');
    // [v3.7 review] aimed at a foe: holding none, that foe goes over his shoulder; holding it, the same; the desc says
    // which flies ("a held one first") and where an aimed-at foe goes
    f = two();
    t.eq(use(f.u, 'sla_rock_bottom', 4, 5), true, 'holding none, aimed at the south grunt');
    t.ok(f.so.x === 4 && f.so.y === 3 && f.so.hp === 28 - RB && f.e.hp === 28, 'it went over his shoulder (4,3) and took ' + RB + '; the east one is untouched');
    f = two();
    DD.Slate.grab(f.u, f.e, 1);
    t.eq(use(f.u, 'sla_rock_bottom', 5, 4), true, 'holding the east grunt, aimed at it');
    t.ok(f.e.x === 3 && f.e.y === 4 && f.e.hp === 28 - RB && f.so.hp === 28, 'it went behind him (3,4)');
    [1, 3].forEach(function (lv) {
      const Lv = L('sla_rock_bottom', lv);
      t.eq(desc('sla_rock_bottom', lv), 'Slam an adjacent foe (a held one first) beside you (aim at it: behind you, if there\'s room): it and what it lands on take ' +
        Lv.dmg + ' damage' + (Lv.stun ? '; it is Stunned for its next turn' : '') + '.', 'Rock Bottom ' + lv + ': the desc word for word');
    });
    f = two({ terrain: function (tl) { if (tl.x === 4 && tl.y === 3) tl.t = 'pit'; } });
    t.eq(use(f.u, 'sla_rock_bottom', 4, 3), true, 'into the pit north of him');
    t.ok(f.e.dead || f.so.dead, 'the grunt nearest it (east and south are both 2 away: east in DIRS order) went in');
    f = fight({ slate: { x: 4, y: 4, skills: sk }, allies: [{ id: 'test_mage', x: 4, y: 3 }], enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    t.ok(!valid(f.u, 'sla_rock_bottom', 4, 5) && !valid(f.u, 'sla_rock_bottom', 4, 3), 'no foe next to him: nothing to slam (and never an ally)');
    // 11. AutoPlay's landing values: a pit off the line is worth the foe (quick pass); AutoPlay throws a grunt in
    f = two({ terrain: function (tl) { if (tl.x === 6 && tl.y === 2) tl.t = 'pit'; } });
    p = DD.Slate.planThrow(f.u, { x: 6, y: 2 }, L('sla_personal_space', 1).range, 'foe');
    const lv = typeof p === 'string' ? 0 : DD.Slate.landingValue(f.u, p, PS);
    t.ok(p.drop && lv >= 28 - PS + 15, 'a pit landing: the grunt\'s HP after the hit + 15 (+ its threat) (' + lv + ')');
    DD.AutoPlay.takeTurn();
    t.ok(f.e.dead || f.so.dead, 'AutoPlay threw a grunt into the pit off the line');
    noErrors(t, 'free aim', p0);
  });

  // ---- v3.7 lift (THE HEALERS, docs/notes/hero-slate.md "v3.7 lift"): the flare hardens him; the hug is one bigger ---------
  T.suite('hero_slate: v3.7 lift — at 3+ Rage every skill hit on him deals 1 less (takenFlat; estimates honest); It Is Not a Hug heals 5 / 6 / 6', function (t) {
    const p0 = DD.problems.length;
    const G = DD.Slate.FLARE_GUARD;
    t.ok(G === 1 && DD.Slate.FLARE === 3, 'FLARE_GUARD 1 at FLARE 3+ Rage');
    // the texts: the Rage status and Short Fuse name the guard, exactly
    const rd = DD.getStatus('sla_rage').desc({ id: 'sla_rage', stacks: 3, turns: -1, data: {} });
    t.ok(rd.indexOf('At 3+ his runes flare: his skills deal +2 damage and he takes 1 less damage from every skill hit.') >= 0, 'Rage status desc: ' + rd);
    t.ok(DD.getHero('slate').passive.desc.indexOf('At 3+ Rage his runes flare: his skills deal +2 damage and he takes 1 less damage from every skill hit.') >= 0,
      'Short Fuse desc names the guard: ' + DD.getHero('slate').passive.desc);
    // a skill hit from a foe: full at Rage 0-2, 1 less at 3, 4 and 5; DD.AI.estimate says the same number every time
    let base = null;
    [0, 2, 3, 5].forEach(function (r) {
      const fr = fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 5 }] });
      const g = at(3, 4);
      setRage(fr.u, r);
      fr.u.block = 0;
      const est = DD.AI.estimate(g, fr.u, 6, null);
      const h0 = fr.u.hp;
      DD.Act.damage(g, fr.u, 6, { cause: 'skill' });
      const lost = h0 - fr.u.hp;
      if (base === null) base = lost;
      t.ok(base > 2, 'premise: a 6-damage skill hit lands (' + base + ' through armor)');
      t.eq(lost, base - (r >= 3 ? G : 0), 'Rage ' + r + ': the hit costs ' + lost + (r >= 3 ? ' (1 less)' : ' (full)'));
      t.eq(est, lost, 'Rage ' + r + ': DD.AI.estimate predicts it (' + est + ')');
    });
    // not a skill hit: a burn tick, a fall, terrain: no guard
    let f = fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 5 }] });
    setRage(f.u, 4);
    f.u.block = 0;
    let h0 = f.u.hp;
    DD.Act.damage(at(3, 4), f.u, 5, { cause: 'status', tags: ['burn'] });
    t.eq(h0 - f.u.hp, 5, 'a burn tick (cause status) at Rage 4: no guard');
    // an attack of opportunity is a skill hit: 1 less at Rage 3+
    function aoo(r) {
      const fa = fight({ slate: { x: 4, y: 4 }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
      setRage(fa.u, r);
      fa.u.block = 0;
      const hp = fa.u.hp;
      DD.Act.moveAlong(fa.u, [{ x: 3, y: 4 }], { provoke: true });
      return { lost: hp - fa.u.hp, rage: rage(fa.u) };
    }
    const calm = aoo(0), hot = aoo(3);
    t.ok(calm.lost > 0, 'premise: the grunt makes an attack of opportunity (' + calm.lost + ')');
    t.eq(calm.lost - hot.lost, G, 'an attack of opportunity at Rage 3+ deals 1 less (' + calm.lost + ' -> ' + hot.lost + ')');
    // a wind-up (the Test Overlord's Meteor) on him: 1 less at Rage 3+
    function meteor(r) {
      const fm = fight({ slate: { x: 2, y: 4 }, enemies: [{ id: 'test_boss', x: 8, y: 8 }] });
      const b = DD.Combat.state.units.filter(function (u) { return u.defId === 'test_boss'; })[0];
      setRage(fm.u, r);
      fm.u.block = 0;
      const it = DD.AI.windUp(b, 'test_boss_meteor', { x: fm.u.x, y: fm.u.y }, { anchor: 'ground' });
      const hp = fm.u.hp;
      DD.AI.resolveWindups(b);
      return { it: !!it, lost: hp - fm.u.hp };
    }
    const m0 = meteor(0), m3 = meteor(3);
    t.ok(m0.it && m0.lost > 0, 'premise: the meteor lands on him (' + m0.lost + ')');
    t.eq(m0.lost - m3.lost, G, 'a wind-up hit at Rage 3+ deals 1 less (' + m0.lost + ' -> ' + m3.lost + ')');
    // Blow a Gasket spends the Rage: the guard goes with it
    f = fight({ enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 5 }] });
    setRage(f.u, 4);
    DD.Slate.spendRage(f.u);
    f.u.block = 0;
    h0 = f.u.hp;
    DD.Act.damage(at(3, 4), f.u, 6, { cause: 'skill' });
    t.eq(h0 - f.u.hp, base, 'Rage spent: the full hit again (' + base + ')');
    // the hug: 5 / 6 / 6 at Hold Still I-III, the desc says it, the turn end pays it
    t.eq(JSON.stringify(DD.Slate.HUG), '[5,6,6]', 'HUG 5 / 6 / 6 (was 4 / 5 / 5)');
    [1, 2, 3].forEach(function (lv) {
      t.ok(desc('sla_hold_still', lv).indexOf('You heal ' + DD.Slate.HUG[lv - 1] + ' HP at each of your turn ends while you hold it') >= 0, 'Hold Still ' + lv + ' desc: heals ' + DD.Slate.HUG[lv - 1]);
      const fh = fight({ slate: { x: 4, y: 4, skills: [{ id: 'sla_hold_still', level: lv }] }, enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
      fh.u.hp = 10;
      t.eq(use(fh.u, 'sla_hold_still', 5, 4), true, 'Hold Still ' + lv + ': grabbed');
      const hp = fh.u.hp;
      pass();
      t.eq(fh.u.hp - hp, DD.Slate.HUG[lv - 1], 'Hold Still ' + lv + ': the grab turn\'s end heals ' + DD.Slate.HUG[lv - 1]);
    });
    noErrors(t, 'v3.7 lift', p0);
  });
})();
