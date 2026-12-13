/* Dungeons and Degenerates — tests/content/hero_dorkhai.js
 * Suites "hero_dorkhai: …" for js/data/heroes/dorkhai.js (owner: HERO-DORKHAI; spec .tmp/h21/addendum-dorkhai.md §19, the
 * shared piece .tmp/h21/addendum-quests.md): the hero def, posting jobs (records on DD.Quests, refusals, previews), the
 * deadline, refunds, each job kind at every level, Sweeten the Deal, Morning Briefing, Guild Seals, the Admin Fee (his one
 * conditional heal: the D9 guard), the melee fallback, PAYDAY!, the items, HUD previews, the piece's dispatch for his kinds,
 * v2 edge cases, AutoPlay (prices, choices, fixture battles, determinism), combos with the cast (skipped when a hero file
 * isn't loaded), the Hjalmar exchanges (vague by lint), Priscilla and the other quest-giver, the sprite / marks / FX
 * painters at every yaw and the zz sim (sim=1 only).
 * Run: bash tools/test.sh "suite=hero_dorkhai&isolate=heroes/dorkhai,hero_dorkhai"
 *      (+ heroes/hjalmar,heroes/priscilla,heroes/betty,heroes/biz for the exchanges and combos)
 */
(function () {
  'use strict';
  const T = window.DD_TEST;
  const DD = window.DD;
  if (!T || !DD) return;

  const HERO = 'dorkhai';
  const JOBS = ['dor_dead_alive', 'dor_days_work', 'dor_escort', 'dor_pest', 'dor_briefing'];
  const POOL = ['dor_dead_alive', 'dor_days_work', 'dor_escort', 'dor_pest', 'dor_sweeten', 'dor_briefing', 'dor_old_habits', 'dor_fired', 'dor_seen_it'];
  const ALL = ['dor_old_school', 'dor_payday'].concat(POOL);
  const ITEMS = ['dor_grandfather', 'dor_guild_coat', 'dor_good_pen'];
  const STATUSES = ['dor_seal', 'dor_wanted', 'dor_job', 'dor_escort', 'dor_seen'];
  const KINDS = ['dor_q_bounty', 'dor_q_work', 'dor_q_pest', 'dor_q_escort'];
  const BARK_KEYS = ['select', 'start', 'move', 'kill', 'hurt', 'lowhp', 'downed', 'revive', 'ally_down', 'levelup', 'victory', 'idle', 'signature'];
  const CUSTOM_BARKS = ['post', 'bounty', 'escort', 'escort_self', 'pest', 'briefing', 'paid', 'gold', 'overqualified', 'expired', 'void', 'fee',
    'habits', 'fired', 'parry', 'sweeten', 'confiscated', 'opportunity', 'subcontract', 'paid_summon', 'priscilla_job', 'gus_job', 'betty_bounty'];
  const RESERVED = ['Master Dorkhai', 'Old School', 'Dead or Alive', 'A Day\'s Work', 'Escort Mission', 'Pest Control', 'Sweeten the Deal',
    'Morning Briefing', 'Old Habits', 'You\'re Fired!', 'Seen It All Before', 'PAYDAY!', 'The Guild Pays', 'Guild Seal', 'Wanted', 'On the Job',
    'Under Escort', 'Unimpressed', 'The Grandfather Clause', 'Moth-Eaten Guild Coat', 'The Good Pen'];
  const TEXT_ONLY = ['Admin Fee', 'Employee of the Month'];   // reserved words that are texts, never registered names
  const CONTEMPT = /\b(traitor|dropout|freak|ugly|stupid|filthy|vermin|runt)s?\b/i;
  const VAGUE = /\d|\byears?\b|\bowes?\b|\bowed\b|\bdebts?\b|\bwars?\b|remember when|back when we|when we were|used to|\bpartners?\b|apprentice|\bboss(es)?\b|job at/i;

  // ---- helpers -----------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function Dz() { return DD.Dorkhai; }
  function Q() { return DD.Quests; }
  function ready(t) {
    if (!DD.getHero(HERO) || !Dz()) { t.skip('dorkhai.js not loaded'); return false; }
    if (!Q() || Q().stub) { t.skip('DD.Quests not loaded'); return false; }
    return true;
  }
  /** Sandbox that never ends on its own, 9×9 stone; heroes act in cfg.order (default: Dorkhai first); enemies pass. */
  function fight(cfg) {
    cfg = cfg || {};
    const heroes = (cfg.heroes || [{ x: 2, y: 4 }]).map(function (h) { const o = Object.assign({ id: HERO, level: 1 }, h); if (o.id === HERO && !o.skills) o.skills = []; return o; });
    DD.Combat.sandbox(Object.assign({
      w: 9, h: 9, seed: 7, enemyAi: false, enemies: [], order: [HERO],
      objective: { type: 'custom', text: 'Guild test' }, encounter: { id: 'dor_test_arena', checkObjective: function () { return null; } },
    }, cfg, { heroes: heroes }));
    return DD.Combat.state;
  }
  function Dk() { return DD.Combat.heroes().filter(function (u) { return u.defId === HERO; })[0]; }
  function hero(id) { return DD.Combat.heroes().filter(function (u) { return u.defId === id; })[0]; }
  function foe(id, i) { return DD.Combat.state.units.filter(function (u) { return u.defId === id && !u.dead; })[i || 0]; }
  function has(u, id) { return A().hasStatus(u, id); }
  function st(u, id) { return A().getStatus(u, id); }
  function seals(u) { return Dz().sealsOf(u); }
  function words(s) { return String(s).split(/\s+/).filter(Boolean).length; }
  function norm(s) { return String(s || '').toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function desc(id, level, user) { return DD.skillDesc(DD.getSkill(id), level, user || null); }
  /** The slot for a skill: his basic / signature (Hype filled), or a socket at that level (added if missing). */
  function give(u, id, level) {
    if (id === 'dor_payday') { DD.Combat.state.hype = 100; return u.signature; }
    if (id === 'dor_old_school') return u.basic;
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
  function post(t, u, id, target, level, label) {
    refresh(u);
    const sl = give(u, id, level);
    return use(t, u, sl, target.x, target.y, label || id) ? sl : null;
  }
  function recs(filter) { return Q().list(DD.Combat.state, filter || {}); }
  function rec(kind, i) { return recs({ kind: kind })[i || 0] || null; }
  function canTarget(id, u, target) { const d = DD.getSkill(id); return d.target.canTarget({ user: u, targetUnit: target, L: d.levels[0] }); }
  /** Every DD.Act.heal call made while fn runs: [{ src, target, n, via, healed, sim }]. */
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
  function lifts(calls) { return calls.filter(function (x) { return !x.sim && x.via === 'lift:dorkhai'; }); }
  function logged(re, fn) {
    const list = [], orig = A().log;
    A().log = function (msg) { if (re.test(String(msg))) list.push(String(msg)); return orig.apply(this, arguments); };
    try { fn(); } finally { A().log = orig; }
    return list;
  }
  function texts(fn) {
    const list = [], orig = DD.FX.text;
    DD.FX.text = function (where, txt) { list.push(String(txt)); return orig.apply(this, arguments); };
    try { fn(); } finally { DD.FX.text = orig; }
    return list;
  }
  /** Every bark (unit, key-or-text) tried while fn runs, the cosmetic roll forced to `roll` (0: every maybeBark speaks). */
  function barks(fn, roll) {
    const list = [], b = A().bark, rn = DD.rng.next;
    A().bark = function (who, key) { const r = b.apply(this, arguments); list.push({ who: who, key: String(key), text: r }); return r; };
    DD.rng.next = function () { return roll === undefined ? 0 : roll; };
    try { fn(); } finally { A().bark = b; DD.rng.next = rn; }
    return list;
  }
  function keysOf(list, u) { return list.filter(function (x) { return !u || x.who === u; }).map(function (x) { return x.key; }); }
  /** The real state's quest-relevant fingerprint (records, statuses, HP, AP, cooldowns, Hype). */
  function fp() {
    const s = DD.Combat.state;
    return JSON.stringify({ q: s.data && s.data.quests ? s.data.quests.list.map(function (q) { return [q.uid, q.status, q.have, q.pay]; }) : [],
      u: s.units.map(function (u) { return [u.id, u.hp, u.ap, u.block, (u.statuses || []).map(function (x) { return x.id + x.stacks; }).join('+'),
        DD.Combat.slotsOf(u).map(function (x) { return x.cd; }).join('')]; }), h: s.hype, r: s.rng.getState() });
  }
  function textOf(h) {
    const parts = [h.blurb, h.role, h.epithet, h.race, h.cls, h.passive.name, h.passive.desc];
    ALL.forEach(function (id) { const s = DD.getSkill(id); parts.push(s.name); for (let lv = 1; lv <= s.levels.length; lv++) parts.push(desc(id, lv)); parts.push(s.flavor || ''); });
    ITEMS.forEach(function (id) { const it = DD.getItem(id); parts.push(it.name, it.desc, it.flavor || ''); });
    STATUSES.forEach(function (id) { const sd = DD.getStatus(id); parts.push(sd.name, sd.desc({ stacks: 2, data: {} })); });
    Object.keys(h.barks).forEach(function (k) { Array.prototype.push.apply(parts, h.barks[k]); });
    Array.prototype.push.apply(parts, hjLines());
    Array.prototype.push.apply(parts, myTips());
    return parts.join(' \n ');
  }
  function hjLines() {
    const out = [];
    Object.keys(Dz().HJ).forEach(function (k) { Dz().HJ[k].forEach(function (pair) { pair.forEach(function (l) { out.push(l[1]); }); }); });
    return out;
  }
  function myTips() { return (DD.defs.narration.tips || []).filter(function (l) { return /Master Dorkhai|Guild Seal|Staff can't claim/.test(l); }); }
  /** Words with a capital that do not start a sentence and aren't emphasis (all caps), "I", or his names. */
  function properNouns(line) {
    const out = [];
    String(line).split(/(?<=[.!?…])\s+/).forEach(function (sent) {
      sent.replace(/^[^A-Za-z]+/, '').split(/\s+/).slice(1).forEach(function (w) {
        const c = w.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, '');
        if (!c || !/^[A-Z]/.test(c) || c === c.toUpperCase() || /^I('|$)/.test(c)) return;
        if (['Dorkhai', 'Hjalmar', 'Master'].indexOf(c.replace(/'s$/, '')) >= 0) return;
        out.push(c);
      });
    });
    return out;
  }
  /** Turn off the cosmetic Hjalmar moments for a block (they draw DD.rng; most suites never care). */
  function heroLoaded(id) { return !!DD.getHero(id); }
  /** Is AutoPlay's quest term live (A2 / A3, QUESTS-GRANTS)? Probed by a spy, never assumed. */
  function grantProbe() {
    const out = { a2: false, a3: false };
    if (!DD.AutoPlay || typeof DD.AutoPlay.takeTurn !== 'function') return out;
    fight({ heroes: [{ x: 2, y: 4, skills: [] }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }], order: ['test_knight', HERO] });
    const k = hero('test_knight'), u = Dk();
    Q().start(DD.Combat.state, { kind: 'dor_q_work', holder: k, giverId: u.id, need: 10, pay: 1, data: { use: 1, skill: 'dor_days_work' } });
    const g = Q().gainOf, e = Q().endValue;
    Q().gainOf = function () { out.a2 = true; return g.apply(this, arguments); };
    Q().endValue = function () { out.a3 = true; return e.apply(this, arguments); };
    try {
      DD.AutoPlay.takeTurn();
      if (DD.AutoPlay.restAt) DD.AutoPlay.restAt(k, 3, 3);
    } finally { Q().gainOf = g; Q().endValue = e; }
    return out;
  }

  // ---- 1. definition --------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: definition, pool, statuses, kinds, barks, items, names, pronouns (he/him; allies "it"), text rules', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    t.ok(h.name === 'Master Dorkhai' && h.epithet === 'the Grizzled' && h.race === 'Human' && h.cls === 'Guildmaster', 'Master Dorkhai the Grizzled, Human Guildmaster');
    t.eq(h.role, 'Quest-giver · pays in seals · still swings', 'role (40 characters)');
    t.eq(h.complexity, 2, 'complexity ★★');
    t.eq(h.color, '#a3423a', 'sealing-wax red');
    t.eq(h.unlock, null, 'available from the start (unlock: null)');
    t.eq(h.pronoun, 'he', 'pronoun: he ("His gameplay")');
    t.eq(JSON.stringify(h.stats), JSON.stringify({ hp: 32, ap: 3, mov: 4, armor: 1, init: 1 }), 'stats 32 HP (h21:balance it3: 30 -> 32) / 3 AP / move 4 (lead, Nov 28: 3 -> 4) / armor 1 / init +1');
    t.eq(h.growth.hp, 4, '+4 HP a level');
    t.ok(h.stats.hp + 3 * h.growth.hp === 44 && 44 >= 29, 'level 4: 44 HP (the act-3 floor is 29)');
    t.eq(JSON.stringify(h.flags), '{}', 'flags {}: no hop, not immovable, no pocket slot (the narrator tips stay true)');
    t.ok(!h.consumableSlots && !(h.passive && h.passive.consumableSlots), 'no consumableSlots');
    t.eq(h.basic, 'dor_old_school', 'basic: Old School');
    t.eq(h.signature, 'dor_payday', 'signature: PAYDAY!');
    t.eq(DD.getSkill(h.signature).hype, 100, 'the signature costs 100 Hype');
    t.eq(JSON.stringify(h.startingSkills), JSON.stringify(['dor_dead_alive', 'dor_days_work']), 'starters: Dead or Alive + A Day\'s Work');
    t.eq(JSON.stringify(h.skillPool.slice().sort()), JSON.stringify(POOL.slice().sort()), 'a pool of 9 (the 2 starters included)');
    t.ok(h.skillPool.indexOf(h.basic) < 0 && h.skillPool.indexOf(h.signature) < 0, 'basic and signature are never socketed');
    const own = Object.keys(DD.defs.skills).filter(function (k) { return DD.defs.skills[k].owner === HERO; }).sort();
    t.eq(JSON.stringify(own), JSON.stringify(ALL.slice().sort()), '11 skills owned by dorkhai');
    t.eq(JSON.stringify(h.summons), '[]', 'no summons');
    t.eq(JSON.stringify(Object.keys(h.passive.hooks).sort()), JSON.stringify(['modifyCost', 'onCombatEnd', 'onCombatStart', 'onCostPaid', 'onDowned', 'onMove', 'onTurnStart']),
      'passive hooks: the seven on the known list');
    // statuses
    const seal = DD.getStatus('dor_seal');
    t.ok(seal && seal.type === 'buff' && seal.stacking === 'stack' && seal.maxStacks === 4 && seal.decay === 'never' && seal.defaultTurns === -1 && seal.showStacks === true &&
      seal.quest === 'reward' && seal.icon === '🏵️', 'dor_seal: a rest-of-fight stacking buff (max 4), quest: reward, shows its count from 1');
    ['dor_wanted', 'dor_job', 'dor_escort'].forEach(function (id) {
      const sd = DD.getStatus(id);
      t.ok(sd && sd.quest === 'mark' && sd.decay === 'never' && sd.stacking === 'none', id + ': a mark (quest: mark), never decays');
    });
    t.eq(DD.getStatus('dor_wanted').type, 'debuff', 'Wanted is a debuff (a foe\'s cleanse removes it)');
    t.ok(DD.getStatus('dor_job').type === 'buff' && DD.getStatus('dor_escort').type === 'buff', 'On the Job and Under Escort are buffs (OVERRULED! dispels them)');
    t.ok(!DD.getStatus('dor_seen').quest && DD.getStatus('dor_seen').decay === 'turnStart', 'dor_seen: no quest flag, gone at his next turn start');
    t.eq(seal.desc({ stacks: 2 }), 'Silver Seal: +2 damage with every skill hit (attacks of opportunity too; not traps, poison or summons) for the rest of the fight.', 'seal desc, word for word');
    t.eq(seal.desc({ stacks: 4 }).indexOf('Employee of the Month Seal: +4'), 0, 'the fourth tier is Employee of the Month');
    // kinds
    KINDS.forEach(function (id) {
      const k = DD.getQuestKind(id);
      t.ok(k && k.owner === HERO && k.source === 'job' && k.keep === false, id + ': registered, owner dorkhai, source job, rows not kept');
    });
    t.ok(DD.getQuestKind('dor_q_bounty').public && DD.getQuestKind('dor_q_escort').public && !DD.getQuestKind('dor_q_work').public && !DD.getQuestKind('dor_q_pest').public,
      'bounties and escorts are public notices; A Day\'s Work and Pest Control are personal');
    // every skill: levels, pure descs, word caps, tags
    ALL.forEach(function (id) {
      const s = DD.getSkill(id);
      if (POOL.indexOf(id) >= 0) t.ok(s.levels.length === 3, id + ': 3 levels');
      const tags = s.tags || [];
      t.ok(tags.indexOf('fire') < 0 && tags.indexOf('heal') < 0 && tags.indexOf('gold') < 0 && s.kind !== 'heal' && s.kind !== 'spell', id + ': no fire / heal / gold tag, not kind heal, not a spell');
      s.levels.forEach(function (L, i) { t.ok(!Object.keys(L).some(function (k) { return /heal/i.test(k); }), id + ' L' + (i + 1) + ': no level key about healing'); });
      const cap = id === 'dor_payday' ? 30 : JOBS.indexOf(id) >= 0 ? 40 : 30;
      for (let lv = 1; lv <= s.levels.length; lv++) {
        const d = desc(id, lv);
        t.ok(!/undefined|NaN|\[object/.test(d) && d.length > 10, id + ' L' + lv + ' desc pure with user === null: ' + d);
        t.ok(words(d) <= cap, id + ' L' + lv + ' desc ≤ ' + cap + ' words (' + words(d) + ')');
      }
      t.eq(JOBS.indexOf(id) >= 0, tags.indexOf('job') >= 0, id + ': the job tag on exactly the five posts');
    });
    t.eq(desc('dor_dead_alive', 1), 'Post a bounty on a foe within 6 that isn\'t a minion or a boss (no sight needed), until your next turn: the ally who defeats it, or whose summon does, earns a Guild Seal.', 'Dead or Alive I, word for word');
    t.eq(desc('dor_dead_alive', 3), 'Post a bounty on a foe within 7 that isn\'t a minion or a boss (no sight needed), until your next turn: it is Marked 3; the ally who defeats it, or whose summon does, earns a Guild Seal.', 'Dead or Alive III');
    t.eq(desc('dor_days_work', 1), 'Give an ally within 4 a day\'s work (no sight needed): if its damage to foes plus its healing of others (its summons\' too) adds up to 8 before your next turn, it earns a Guild Seal.', 'A Day\'s Work I');
    t.eq(desc('dor_escort', 3), 'Escort an ally within 5, or yourself (no sight needed): the first other ally to end its turn next to it with a foe within 3 of it, before your next turn, earns a Guild Seal and 5 Block.', 'Escort Mission III');
    t.eq(desc('dor_pest', 1), 'Pest control for an ally within 4 (no sight needed): if it Stuns, Roots, Slows, Taunts, Charms or Confuses a foe before your next turn (sleeps, freezes, slips and sheep count), it earns a Guild Seal.', 'Pest Control I (sheep included: plan:critic)');
    t.eq(desc('dor_sweeten', 1), 'Sweeten one of your open jobs on a unit within 6 (no sight needed): it pays 1 more Guild Seal.', 'Sweeten the Deal I');
    t.eq(desc('dor_briefing', 3), 'Gather round: every ally within 3 of you not on one of your jobs gets a day\'s work (damage to foes plus healing of others: 8 before your next turn earns a Guild Seal).', 'Morning Briefing III');
    t.eq(desc('dor_old_habits', 3), 'Draw the old sword: deal 11 damage to an adjacent foe, 15 if you haven\'t moved this turn.', 'Old Habits III');
    t.eq(desc('dor_fired', 3), 'Deal 6 damage to an adjacent foe and knock it back 2 tiles. It drops any wind-up it was charging.', 'You\'re Fired! III');
    t.eq(desc('dor_seen_it', 3), 'Until your next turn, the first two hits foes land on you deal half damage.', 'Seen It All Before III');
    t.eq(desc('dor_payday', 1), 'Every ally hero earns a Guild Seal, wherever it is, and so do you.', 'PAYDAY!');
    t.eq(h.passive.name, 'The Guild Pays', 'passive: The Guild Pays');
    t.eq(h.passive.desc, 'Allies who finish his jobs earn Guild Seals (+1 skill-hit damage per seal (2 from his level 5), rest of the fight, 3 at most). A use whose jobs all come down ' +
      'unfinished costs nothing: the skill is ready again. Admin Fee: once a round, a finished job heals him 4 HP.', 'passive desc, word for word');
    // the addendum's exact text is 49 words (its "40 words" miscounts): the cap follows the text (notes, Deviations)
    t.ok(words(h.passive.desc) <= 53, 'passive ≤ 53 words (h21:balance it3: the level-5 seal clause) (' + words(h.passive.desc) + ')');
    // the forget rule speaks only for his LAST socketed job skill
    JOBS.forEach(function (id) {
      const d = DD.getSkill(id);
      t.eq(DD.resolve(d.forgetWarning, null, { skills: [{ id: id, level: 1 }, { id: 'dor_old_habits', level: 2 }] }, ''), Dz().LAST_JOB_WARNING, id + ': warns when it is his last job skill');
      t.eq(DD.resolve(d.forgetWarning, null, { skills: [{ id: id, level: 1 }, { id: id === 'dor_pest' ? 'dor_escort' : 'dor_pest', level: 1 }] }, ''), '', id + ': silent beside another job skill');
    });
    ['dor_old_habits', 'dor_fired', 'dor_seen_it', 'dor_sweeten'].forEach(function (id) { t.ok(DD.getSkill(id).forgetWarning === undefined, id + ': no forgetWarning'); });
    // barks
    BARK_KEYS.forEach(function (k) { t.ok((h.barks[k] || []).length >= 3 && h.barks[k].length <= 6, 'barks.' + k + ': 3-6 lines'); });
    CUSTOM_BARKS.forEach(function (k) { t.ok((h.barks[k] || []).length >= 2, 'custom barks.' + k + ': 2+ lines'); });
    let longest = 0;
    Object.keys(h.barks).forEach(function (k) { h.barks[k].forEach(function (l) { longest = Math.max(longest, l.length); t.ok(typeof l === 'string' && l.length > 0 && l.length <= 70, 'bark ≤ 70: ' + JSON.stringify(l)); }); });
    hjLines().forEach(function (l, i) { if (!/^Master Dorkhai and Hjalmar exchange/.test(l)) t.ok(l.length <= 70, 'HJ line ≤ 70: ' + l); });
    t.log('the longest bubble: ' + longest + ' characters');
    const heroWords = [];
    Object.keys(DD.defs.heroes).forEach(function (id) {
      if (/^test_/.test(id) || id === HERO) return;
      String(DD.getHero(id).name).split(/[^A-Za-z]+/).forEach(function (w) { if (w.length >= 3 && /^[A-Z]/.test(w) && w !== 'The') heroWords.push(w); });
    });
    ['Hjalmar', 'Priscilla', 'Betty', 'Phat', 'Gus', 'Biz'].forEach(function (w) { if (heroWords.indexOf(w) < 0) heroWords.push(w); });
    t.ok(h.barks.swap.length >= 2 && h.barks.swap.every(function (l) {
      return /\{ally\}/.test(l) && !/\{(?!ally\})/.test(l) && !heroWords.some(function (w) { return new RegExp('\\b' + w + '\\b').test(l); });
    }), '2+ swap barks with {ally}, naming no hero');
    t.ok(h.barks.select.every(function (l) { return !heroWords.some(function (w) { return new RegExp('\\b' + w + '\\b').test(l); }); }), 'no select line names another hero');
    // text rules
    const text = textOf(h);
    t.ok(!/\b(she|her|hers|herself)\b/i.test(text), 'no she/her anywhere in his texts (he/him; allies are "it")');
    t.ok(!/\b(Hjalmarino|Spooder)\b/.test(text), 'no line names Hjalmarino or Spooder');
    t.ok(!/\bMaster\b(?! Dorkhai)/.test(text), 'every "master" that isn\'t his own name is lower-case');
    t.ok(!/apprentice|\bstudent|\bpupil|\bteacher|\bmy master\b/i.test(text), 'never "apprentice", "student", "pupil", "teacher" or "my master" (he says "rookie")');
    t.ok(!/fine print|\bdenied\b|in triplicate|Form 27-B/i.test(text), 'lane checks: no "fine print", "denied", "in triplicate" or "Form 27-B" (Corelos\', Buga\'s, Grimble\'s)');
    t.ok(!/goblin/i.test(text), 'no string of his names goblins');
    t.ok(!CONTEMPT.test(text), 'the contempt-word lint (Priscilla\'s list; "pest" checked below)');
    text.split(/\n/).forEach(function (l) { if (/\bpests?\b/i.test(l) && !/pest control/i.test(l)) t.fail('"pest" outside the job\'s name: ' + l); });
    t.ok(!/Svammiel|\bAct IV\b|\bact 4\b|fourth act|Under the Table/i.test(text), 'nothing of his mentions act 4');
    // job texts say "it" / "the ally" for allies, never a pronoun
    JOBS.concat(['dor_sweeten', 'dor_payday']).forEach(function (id) {
      for (let lv = 1; lv <= DD.getSkill(id).levels.length; lv++) t.ok(!/\b(he|him|his|she|her)\b/.test(desc(id, lv)), id + ' L' + lv + ': allies are "it" (no he / she)');
    });
    // items
    const its = ITEMS.map(function (id) { return DD.getItem(id); });
    t.ok(its.every(function (it) { return it && it.hero === HERO; }), '3 hero items');
    t.eq(its.map(function (it) { return it.slot + '/' + it.rarity; }).join(','), 'weapon/legendary,armor/rare,trinket/rare', 'legendary weapon, rare armor, rare trinket');
    t.ok(its.every(function (it) { return !it.stats.block && !it.stats.heal; }), 'no starting Block, no healing stat');
    t.eq(DD.getItem('dor_grandfather').desc, '+10% damage. Guild Seals Master Dorkhai pays stack up to 4, not 3. The fourth is Employee of the Month.', 'Grandfather Clause desc');
    t.eq(DD.getItem('dor_guild_coat').desc, '+5 max HP. The Admin Fee heals Master Dorkhai 3 more HP (7 in all).', 'Guild Coat desc (v3.7 lift: 2 more, 6 in all)');
    t.eq(DD.getItem('dor_good_pen').desc, 'The first job Master Dorkhai posts each fight costs 0 AP.', 'Good Pen desc');
    // names unique
    const names = {};
    function add(kind, id, nm) { if (/^test_|^qst_t_/.test(id)) return; const k = norm(nm); (names[k] = names[k] || []).push(kind + ':' + id); }
    Object.keys(DD.defs.skills).forEach(function (k) { const s = DD.defs.skills[k]; add(s.owner === 'enemy' ? 'enemy skill' : 'skill', s.id, s.name); });
    Object.keys(DD.defs.items).forEach(function (k) { add('item', k, DD.defs.items[k].name); });
    Object.keys(DD.defs.consumables || {}).forEach(function (k) { add('consumable', k, DD.defs.consumables[k].name); });
    Object.keys(DD.defs.passives || {}).forEach(function (k) { add('passive', k, DD.defs.passives[k].name); });
    Object.keys(DD.defs.scars || {}).forEach(function (k) { add('scar', k, DD.defs.scars[k].name); });
    Object.keys(DD.defs.statuses || {}).forEach(function (k) { add('status', k, DD.defs.statuses[k].name); });
    Object.keys(DD.defs.enemies).forEach(function (k) { add('enemy', k, DD.defs.enemies[k].name); });
    Object.keys(DD.defs.summons || {}).forEach(function (k) { add('summon', k, DD.defs.summons[k].name); });
    Object.keys(DD.defs.heroes).forEach(function (k) { add('hero', k, DD.defs.heroes[k].name); });
    Object.keys(DD.defs.heroes).forEach(function (k) { const p = DD.defs.heroes[k].passive; if (p && p.name) add('hero passive', k, p.name); });
    Object.keys(DD.defs.questKinds || {}).forEach(function (k) { if (DD.defs.questKinds[k].owner !== HERO) add('quest kind', k, typeof DD.defs.questKinds[k].name === 'string' ? DD.defs.questKinds[k].name : ''); });
    RESERVED.forEach(function (nm) { const list = names[norm(nm)] || []; t.eq(list.length, 1, 'reserved name "' + nm + '" is used once (' + list.join(', ') + ')'); });
    TEXT_ONLY.forEach(function (nm) { t.eq((names[norm(nm)] || []).length, 0, '"' + nm + '" is no other registered name'); });
    // the Radio Edit chip
    const chip = function (id) { return (DD.getSkill(id).name + ' (' + h.name + ') is bleeped: it can\'t be used this fight.').length; };
    t.ok(ALL.every(function (id) { return chip(id) <= 90; }), 'every Radio Edit chip fits (≤ 90)');
    t.eq(chip('dor_fired'), 71, 'You\'re Fired! chip: 71');
    // tips and the sprite
    t.eq(myTips().length, 3, 'three loading tips');
    t.ok(myTips().every(function (l) { return l.length <= 140; }), 'tips ≤ 140');
    const probs = T.contentHelpers && T.contentHelpers.spriteProblems;
    if (probs) t.eq(probs(h.sprite).length, 0, 'sprite spec valid ' + JSON.stringify(probs(h.sprite)));
    t.ok(h.sprite === Dz().DOR_SPRITE && h.sprite.base === 'humanoid' && typeof h.sprite.overlay === 'function', 'a stock humanoid with his overlay');
  });

  // ---- 2. posting -------------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: posting — each job skill puts its record, status and mark in range without sight; the refusals in order; one personal job an ally; her sidequest never blocks; previews and echoes', function (t) {
    if (!ready(t)) return;
    // a wall between him and everyone: no sight needed
    const wall = function (tl) { if (tl.x === 4 && tl.y >= 1 && tl.y <= 7) tl.t = 'wall'; };
    fight({ terrain: wall, heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 6, y: 4 }, { id: 'test_cleric', x: 5, y: 3 }, { id: 'test_mage', x: 5, y: 5 },
      { id: 'test_summoner', x: 1, y: 1 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }, { id: 'test_minion', x: 7, y: 2 }, { id: 'test_boss', x: 7, y: 7 }] });
    const u = Dk(), k = hero('test_knight'), c = hero('test_cleric'), m = hero('test_mage'), sm = hero('test_summoner'), g = foe('test_grunt');
    const hound = DD.Combat.state.units.filter(function (x) { return x.defId === 'test_hound'; })[0];
    t.ok(!DD.Grid.los(u, k) && !DD.Grid.los(u, g), 'the wall blocks sight to the knight and the grunt');
    const rng0 = DD.Combat.state.rng.getState();
    // previews: the job card as text badges, side-effect free
    refresh(u);
    const dw0 = give(u, 'dor_days_work', 1);
    const f0 = fp();
    const pv = DD.Combat.preview(u, dw0, k.x, k.y);
    t.eq(fp(), f0, 'a preview leaves the fight untouched');
    t.ok(pv.perUnit[k.id] && /^🧰 Day's work: 8 · 🏵️/.test(pv.perUnit[k.id].text), 'A Day\'s Work previews "🧰 Day\'s work: 10 · 🏵️" (' + (pv.perUnit[k.id] || {}).text + ')');
    // post each kind
    post(t, u, 'dor_days_work', k, 1);
    let q = rec('dor_q_work');
    t.ok(q && q.holder === k.id && q.giverId === u.id && q.need === 8 && q.pay === 1 && q.source === 'job' && q.status === 'open', 'a dor_q_work record: holder, giver, need 8, pay 1');
    t.ok(has(k, 'dor_job') && st(k, 'dor_job').data.uid === q.uid, 'On the Job on the knight, carrying the record\'s uid');
    t.eq(Q().marksOf(k).map(function (x) { return x.mark; }).join(), 'notice', 'the notice mark over the holder');
    t.ok(/A Day's Work: 0 of 8 damage or healing done/.test(DD.getStatus('dor_job').desc(st(k, 'dor_job'))), 'the status chip reads the live record');
    t.eq(canTarget('dor_days_work', u, k), 'Already on a job: A Day\'s Work.', 'a second personal job is refused');
    t.eq(canTarget('dor_pest', u, k), 'Already on a job: A Day\'s Work.', '… whatever the kind');
    post(t, u, 'dor_pest', c, 1);
    t.ok(rec('dor_q_pest') && rec('dor_q_pest').holder === c.id && has(c, 'dor_job'), 'Pest Control on the cleric');
    post(t, u, 'dor_dead_alive', g, 1);
    q = rec('dor_q_bounty');
    t.ok(q && q.holder === null && q.subject === g.id && has(g, 'dor_wanted') && Q().marksOf(g).map(function (x) { return x.mark; }).join() === 'wanted', 'a public bounty: no holder, the foe the subject, Wanted and the poster');
    post(t, u, 'dor_escort', m, 1);
    q = rec('dor_q_escort');
    t.ok(q && q.holder === null && q.subject === m.id && has(m, 'dor_escort'), 'a public escort on the mage');
    t.eq(Q().marksOf(m).map(function (x) { return x.mark + '@' + x.at; }).sort().join(), 'client@feet,pennant@head', 'the brass ring at its feet, the pennant over its head');
    // three personal jobs + a bounty + an escort at once
    post(t, u, 'dor_days_work', m, 1, 'a third personal job (the mage, also a client)');
    t.eq(recs({ open: true, giverId: u.id }).length, 5, 'three personal jobs, a bounty and an escort open at once');
    // refusals, in order
    t.eq(canTarget('dor_days_work', u, hound), 'The guild only hires heroes. Its owner can take the job.', 'a summon: the guild only hires heroes');
    t.eq(canTarget('dor_escort', u, hound), 'The guild only hires heroes. Its owner can take the job.', 'a summon is never a client');
    t.eq(canTarget('dor_days_work', u, Object.assign({}, g)), 'Not a member.', 'a foe (charmed to the party) is never hired');
    t.eq(canTarget('dor_days_work', u, Object.assign({}, sm, { downed: true })), 'Down. The guild doesn\'t bill the unconscious.', 'downed');
    t.eq(canTarget('dor_dead_alive', u, foe('test_minion')), 'The guild doesn\'t post bounties on minions. Beneath us.', 'no bounties on minions');
    t.eq(canTarget('dor_dead_alive', u, foe('test_boss')), 'No bounty on the boss. That\'s the whole job.', 'no bounty on the boss');
    t.eq(canTarget('dor_dead_alive', u, g), 'Already wanted.', 'one bounty per foe');
    t.eq(canTarget('dor_escort', u, m), 'Already under escort.', 'one escort per client');
    t.eq(canTarget('dor_escort', u, u), true, 'he can be his own client');
    t.ok(DD.Targeting.validTargets(u, give(u, 'dor_days_work', 1)).every(function (p) { return !(p.x === hound.x && p.y === hound.y); }), 'the hound is never a valid target');
    // her sidequest (or any other source) never blocks one of his jobs
    DD.registerQuestKind({ id: 'qst_t_dor_side', owner: 'test', source: 'sidequest', name: 'Test errand' });
    try {
      Q().start(DD.Combat.state, { kind: 'qst_t_dor_side', holder: sm, giverId: null });
      t.eq(canTarget('dor_days_work', u, sm), true, 'a sidequest on the ally never blocks his job');
      post(t, u, 'dor_days_work', sm, 1, 'a job for the sidequest holder');
      t.eq(Q().holding(DD.Combat.state, sm.id).length, 2, 'the ally holds both');
    } finally { delete DD.defs.questKinds.qst_t_dor_side; }
    // an Echo Chamber echo posts nothing
    const n0 = recs().length;
    DD.Combat._action(function () { DD.Combat.resolveSkill(u, give(u, 'dor_dead_alive', 1), { x: foe('test_minion').x, y: foe('test_minion').y }, { extra: { rpEcho: true } }); });
    t.eq(recs().length, n0, 'an echo of a post posts nothing');
    t.eq(DD.Combat.state.rng.getState(), rng0, 'no state.rng draw from any post, preview or refusal');
  });

  // ---- 3. the deadline -------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: the deadline — everything comes down expired at his next turn start (both initiative orders; stunned, asleep or a sheep too); his down withdraws all; fight end closes over', function (t) {
    if (!ready(t)) return;
    [[HERO, 'test_knight'], ['test_knight', HERO]].forEach(function (order) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }], order: order });
      const u = Dk(), k = hero('test_knight');
      DD.Combat.giveTurnTo(u);
      post(t, u, 'dor_days_work', k, 1);
      DD.Combat.giveTurnTo(k);
      t.eq(rec('dor_q_work').status, 'open', order.join('→') + ': still open during the ally\'s turn');
      DD.Combat.endTurn();
      if (DD.Combat.current() !== u) DD.Combat.giveTurnTo(u);
      t.eq(rec('dor_q_work').status, 'expired', order.join('→') + ': expired at his next turn start');
      t.ok(!has(k, 'dor_job'), order.join('→') + ': the status comes off with it');
    });
    ['stun', 'sleep', 'sheep'].forEach(function (id) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }] });
      const u = Dk(), k = hero('test_knight');
      post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
      A().addStatus(u, id, { turns: 2 }, foe('test_grunt'));
      DD.Combat.giveTurnTo(u);
      t.eq(rec('dor_q_bounty').status, 'expired', 'expired when he starts the turn ' + id);
    });
    // his down withdraws everything at once (the log), seals already paid stay
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }, { id: 'test_cleric', x: 2, y: 5 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }] });
    let u = Dk();
    const k = hero('test_knight'), c = hero('test_cleric');
    post(t, u, 'dor_days_work', k, 1);
    post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
    Q().complete(Q().start(DD.Combat.state, { kind: 'dor_q_pest', holder: c, giverId: u.id, data: { use: 99, skill: 'dor_pest' } }), c, 'test');
    t.eq(seals(c), 1, 'a seal paid before his down');
    const logs = logged(/medical leave/, function () { A().damage(null, u, 999); });
    t.ok(u.downed, 'he is down');
    t.ok(recs({ giverId: u.id }).filter(function (q) { return q.status === 'open'; }).length === 0 && recs({ status: 'withdrawn' }).length === 2, 'every open job withdrawn at once');
    t.eq(logs.join(), 'Master Dorkhai is down. His jobs come off the board: medical leave.', 'one log line');
    t.eq(seals(c), 1, 'seals already paid stay paid');
    // fight end closes over; nothing carries
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }] });
    u = Dk();
    post(t, u, 'dor_days_work', hero('test_knight'), 1);
    DD.Combat.finish('victory');
    t.eq(rec('dor_q_work').status, 'over', 'the fight end closes it over');
    t.ok(!has(hero('test_knight'), 'dor_job'), 'its status comes off');
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }] });
    t.eq(recs().length, 0, 'nothing carries to the next fight');
  });

  // ---- 4. refunds -------------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: refunds (never punishing) — a use whose jobs all come down unfinished gets its skill back that turn; Briefing with one paid doesn\'t; void and withdrawn refund, over doesn\'t; nothing else changes', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }, { id: 'test_cleric', x: 2, y: 5 }, { id: 'test_mage', x: 1, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 7, y: 4 }, { id: 'test_grunt', x: 7, y: 6 }] });
    const u = Dk(), k = hero('test_knight'), c = hero('test_cleric'), m = hero('test_mage');
    const sl = post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
    t.eq(sl.cd, 1, 'Dead or Alive on cooldown after the post');
    DD.Combat.giveTurnTo(k);
    const before = DD.Combat.state.units.map(function (x) { return x.id + ':' + x.hp; }).join(), hype0 = DD.Combat.state.hype;
    const fx = texts(function () { DD.Combat.giveTurnTo(u); });
    t.eq(rec('dor_q_bounty').status, 'expired', 'the bounty came down');
    t.eq(sl.cd, 0, 'its cooldown is 0 at once');
    t.eq(DD.Combat.canUse(u, sl), true, 'usable that very turn');
    t.ok(fx.indexOf('📜 Ready again') >= 0, '📜 Ready again over him');
    t.eq(DD.Combat.state.units.map(function (x) { return x.id + ':' + x.hp; }).join(), before, 'nobody lost HP');
    t.eq(DD.Combat.state.hype, hype0, 'no Hype moved');
    t.ok(DD.Combat.state.units.every(function (x) { return !(x.statuses || []).some(function (s2) { return /^dor_/.test(s2.id); }); }), 'no penalty status anywhere');
    // Briefing with one of three paid: no refund
    const br = post(t, u, 'dor_briefing', u, 1);
    const three = recs({ kind: 'dor_q_work', open: true });
    t.eq(three.length, 3, 'three allies briefed');
    Q().complete(three[0], hero('test_knight'), 'test');
    DD.Combat.giveTurnTo(k);
    DD.Combat.giveTurnTo(u);
    t.ok(br.cd > 0, 'Briefing with one job paid stays on cooldown (' + br.cd + ')');
    t.eq(three.filter(function (q) { return q.status === 'expired'; }).length, 2, 'the other two came down');
    // void refunds (his own kill), withdrawn refunds (the holder down), over doesn't
    const sl2 = post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
    A().damage(u, foe('test_grunt'), 999);
    t.eq(recs({ kind: 'dor_q_bounty' }).pop().status, 'void', 'his own kill voids the bounty');
    t.eq(sl2.cd, 0, 'void refunds');
    const sl3 = post(t, u, 'dor_days_work', c, 1);
    A().damage(null, c, 999);
    t.ok(c.downed && recs({ kind: 'dor_q_work' }).pop().status === 'withdrawn', 'the holder down: withdrawn');
    t.eq(sl3.cd, 0, 'withdrawn refunds');
    const sl4 = post(t, u, 'dor_days_work', m, 1);
    const cd4 = sl4.cd;
    DD.Combat.finish('victory');
    t.ok(cd4 > 0 && sl4.cd === cd4 && recs({ kind: 'dor_q_work' }).pop().status === 'over', 'over (the fight end) refunds nothing');
  });

  // ---- 5. Dead or Alive -----------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: Dead or Alive at every level — range 6 / 7 / 7 (h21:balance it2: was 5 / 6 / 6); paid on an ally\'s kill, a summon\'s (to its owner), a fall with credit; void on his kill, a foe-side kill, no credit, a cleanse; III Marked 3; over at a win', function (t) {
    if (!ready(t)) return;
    const def = DD.getSkill('dor_dead_alive');
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }] });
    [6, 7, 7].forEach(function (r, i) { t.eq(DD.Targeting.range(Dk(), def, i + 1)[1], r, 'level ' + (i + 1) + ': range ' + r); });
    t.eq(DD.Combat.cooldownOf(Dk(), def, 1), 1, 'cd 1');
    function arena() {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_summoner', x: 4, y: 6 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 5, y: 6 }, { id: 'test_archer', x: 6, y: 2 }] });
      return { u: Dk(), k: hero('test_knight'), sm: hero('test_summoner'), g: foe('test_grunt', 0), g2: foe('test_grunt', 1), ar: foe('test_archer') };
    }
    // an ally hero's kill pays it
    let a = arena();
    post(t, a.u, 'dor_dead_alive', a.g, 1);
    A().damage(a.k, a.g, 99);
    let q = rec('dor_q_bounty');
    t.ok(q.status === 'done' && q.claimant === a.k.id && seals(a.k) === 1, 'the knight\'s kill: paid, one seal');
    t.eq(seals(a.sm), 0, 'one kill pays one claimant');
    // a summon's kill pays its owner
    a = arena();
    const hound = DD.Combat.state.units.filter(function (x) { return x.defId === 'test_hound'; })[0];
    post(t, a.u, 'dor_dead_alive', a.g2, 1);
    A().damage(hound, a.g2, 99);
    q = rec('dor_q_bounty');
    t.ok(q.status === 'done' && q.claimant === a.sm.id && seals(a.sm) === 1 && seals(hound) === 0, 'the hound\'s kill pays its owner, never the hound');
    // a fall / trap / barrel with credit
    a = arena();
    post(t, a.u, 'dor_dead_alive', a.g, 1);
    A().damage(a.k, a.g, 99, { cause: 'fall' });
    t.ok(rec('dor_q_bounty').status === 'done' && seals(a.k) === 1, 'a fall credited to the knight pays it');
    // void: his own kill (bark void always), a foe-side kill, no credit, a cleanse
    a = arena();
    post(t, a.u, 'dor_dead_alive', a.g, 1);
    const b1 = barks(function () { A().damage(a.u, a.g, 99); }, 0.99);
    q = rec('dor_q_bounty');
    t.ok(q.status === 'void' && q.how === 'staff', 'his own kill: void (staff can\'t claim)');
    t.ok(keysOf(b1, a.u).indexOf('void') >= 0 || (heroLoaded('hjalmar') && hero('hjalmar')), 'the void bark plays on the staff rule');
    a = arena();
    post(t, a.u, 'dor_dead_alive', a.g, 1);
    A().damage(a.ar, a.g, 99);
    t.eq(rec('dor_q_bounty').status, 'void', 'a foe-side kill: void');
    a = arena();
    post(t, a.u, 'dor_dead_alive', a.g, 1);
    A().damage(null, a.g, 99);
    t.eq(rec('dor_q_bounty').status, 'void', 'a death with no credit: void');
    a = arena();
    post(t, a.u, 'dor_dead_alive', a.g, 1);
    A().cleanse(a.g, 'debuff');
    t.ok(rec('dor_q_bounty').status === 'void' && rec('dor_q_bounty').how === 'cleansed', 'its Wanted cleansed: void');
    // III: Marked 3
    a = arena();
    post(t, a.u, 'dor_dead_alive', a.g, 3);
    t.ok(has(a.g, 'marked') && st(a.g, 'marked').stacks === 3, 'III: Marked 3');
    // a foe still standing when the fight is won: over (no pay, no refund)
    a = arena();
    const sl = post(t, a.u, 'dor_dead_alive', a.g, 1);
    DD.Combat.finish('victory');
    t.ok(rec('dor_q_bounty').status === 'over' && sl.cd === 1, 'the WANTED foe standing at a win: over, no refund');
  });

  // ---- 6. A Day's Work --------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: A Day\'s Work at every level — need 8 / 8 / 8 (h21:balance it1: I 10 -> 8), range 4 / 5 / 5, cd 1 / 1 / 0; damage to foes (dealt + blocked + overkill) and healing of others count; summons count for the owner', function (t) {
    if (!ready(t)) return;
    const def = DD.getSkill('dor_days_work');
    fight({ heroes: [{ x: 2, y: 4 }] });
    [[4, 8, 1], [5, 8, 1], [5, 8, 0]].forEach(function (x, i) {
      t.eq(DD.Targeting.range(Dk(), def, i + 1)[1], x[0], 'level ' + (i + 1) + ': range ' + x[0]);
      t.eq(def.levels[i].need, x[1], 'level ' + (i + 1) + ': need ' + x[1]);
      t.eq(DD.Combat.cooldownOf(Dk(), def, i + 1), x[2], 'level ' + (i + 1) + ': cd ' + x[2]);
    });
    function arena(level) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 3, y: 5, hp: 10 }, { id: 'test_summoner', x: 3, y: 3 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 6, y: 6 }] });
      post(t, Dk(), 'dor_days_work', hero('test_knight'), level || 1);
      return rec('dor_q_work');
    }
    let q = arena(1);
    const k = hero('test_knight'), c = hero('test_cleric'), g = foe('test_grunt');
    g.block = 3;
    A().damage(k, g, 5);
    t.eq(q.have, 5, 'dealt + blocked: 2 HP + 3 Block = 5');
    A().damage(k, c, 4);
    A().damage(k, k, 2);
    t.eq(q.have, 5, 'damage to an ally or itself never counts');
    A().heal(k, k, 5);
    t.eq(q.have, 5, 'healing itself never counts');
    A().heal(k, c, 1);
    t.eq(q.have, 6, 'healing another ally counts (+1)');
    A().heal(k, c, 0);
    A().damage(k, foe('test_grunt', 1), 1, { cause: 'surface' });
    t.eq(q.have, 7, 'credit-only damage (a surface credited to it) counts');
    t.eq(q.status, 'open', '7 of 8: still open');
    A().damage(k, g, 1);
    t.ok(q.status === 'done' && seals(k) === 1, 'paid exactly at the need');
    // overkill counts
    q = arena(1);
    A().damage(hero('test_knight'), foe('test_grunt'), 30);
    t.ok(q.status === 'done', 'a 30-damage hit on a 14-HP foe counts whole (overkill counts)');
    // a summon's damage and heals count for its owner
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_summoner', x: 3, y: 3 }, { id: 'test_knight', x: 4, y: 3, hp: 20 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    post(t, Dk(), 'dor_days_work', hero('test_summoner'), 2);
    q = rec('dor_q_work');
    const hound = DD.Combat.state.units.filter(function (x) { return x.defId === 'test_hound'; })[0];
    A().damage(hound, foe('test_grunt'), 4);
    t.eq(q.have, 4, 'the hound\'s damage counts for its owner');
    A().heal(hound, hero('test_knight'), 4);
    t.ok(q.status === 'done' && seals(hero('test_summoner')) === 1 && seals(hound) === 0, 'its heal finishes the owner\'s 8 (II); the owner is paid');
    // partial work is lost when it expires
    q = arena(1);
    A().damage(hero('test_knight'), foe('test_grunt'), 5);
    DD.Combat.giveTurnTo(hero('test_knight'));
    DD.Combat.giveTurnTo(Dk());
    t.ok(q.status === 'expired' && q.have === 5, 'came down at 5 of 10');
    post(t, Dk(), 'dor_days_work', hero('test_knight'), 1);
    t.eq(recs({ kind: 'dor_q_work' }).pop().have, 0, 'a new job starts from 0');
  });

  // ---- 7. Pest Control ---------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: Pest Control at every level — stun, sleep, frozen, root, slow, taunt, charmed, confused, sheep (and Slipped) pay; weak, dazzled, marked, vulnerable, burn, bleed, poison never; immune never; summons pay the owner', function (t) {
    if (!ready(t)) return;
    const def = DD.getSkill('dor_pest');
    fight({ heroes: [{ x: 2, y: 4 }] });
    [[4, 2], [5, 1], [6, 1]].forEach(function (x, i) {
      t.eq(DD.Targeting.range(Dk(), def, i + 1)[1], x[0], 'level ' + (i + 1) + ': range ' + x[0]);
      t.eq(DD.Combat.cooldownOf(Dk(), def, i + 1), x[1], 'level ' + (i + 1) + ': cd ' + x[1]);
    });
    function arena() {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_summoner', x: 3, y: 3 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_boss', x: 7, y: 7 }] });
      post(t, Dk(), 'dor_pest', hero('test_knight'), 1);
      return rec('dor_q_pest');
    }
    const pays = ['stun', 'sleep', 'frozen', 'root', 'slow', 'taunt', 'charmed', 'confused', 'sheep'];
    if (DD.getStatus('hja_slipped')) pays.push('hja_slipped');
    pays.forEach(function (id) {
      const q = arena();
      A().addStatus(foe('test_grunt'), id, { turns: 1 }, hero('test_knight'));
      t.ok(q.status === 'done' && q.how === id && seals(hero('test_knight')) === 1, id + ' on a foe pays');
    });
    ['weak', 'dazzled', 'marked', 'vulnerable', 'burn', 'bleed', 'poison'].forEach(function (id) {
      const q = arena();
      A().addStatus(foe('test_grunt'), id, { turns: 1 }, hero('test_knight'));
      t.eq(q.status, 'open', id + ' never pays');
    });
    let q = arena();
    A().addStatus(foe('test_boss'), 'sheep', { turns: 1 }, hero('test_knight'));
    t.ok(!has(foe('test_boss'), 'sheep') && q.status === 'open', 'a refused status (the boss shrugs off Sheep) never pays');
    A().addStatus(hero('test_summoner'), 'root', { turns: 1 }, hero('test_knight'));
    t.eq(q.status, 'open', 'a control on an ally never pays');
    A().addStatus(foe('test_grunt'), 'root', { turns: 1 }, hero('test_summoner'));
    t.eq(q.status, 'open', 'someone else\'s control never pays');
    // a summon's status pays its owner
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_summoner', x: 3, y: 3 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    post(t, Dk(), 'dor_pest', hero('test_summoner'), 1);
    q = rec('dor_q_pest');
    const hound = DD.Combat.state.units.filter(function (x) { return x.defId === 'test_hound'; })[0];
    A().addStatus(foe('test_grunt'), 'taunt', { turns: 1 }, hound);
    t.ok(q.status === 'done' && seals(hero('test_summoner')) === 1, 'the hound\'s Taunt pays its owner');
    // Hjalmar's trap sprung in the enemy phase pays him (his file loaded)
    if (heroLoaded('hjalmar') && DD.Hjalmar && DD.Hjalmar.setTrap) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'hjalmar', x: 3, y: 3 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
      post(t, Dk(), 'dor_pest', hero('hjalmar'), 1);
      q = rec('dor_q_pest');
      const hj = hero('hjalmar');
      DD.Combat._action(function () { DD.Hjalmar.setTrap(hj, 5, 4, 'peel', {}); });
      const g = foe('test_grunt');
      DD.Combat._action(function () { DD.Hjalmar.spring(5, 4, g); });
      t.ok(q.status === 'done' && seals(hj) === 1, 'his banana peel, sprung on a foe, pays him (' + q.status + ', ' + (q.how || '-') + ')');
    } else t.log('hjalmar.js not loaded: the trap case is covered in combos when it is');
  });

  // ---- 8. Escort Mission -------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: Escort Mission at every level — paid to the first other ally ending its turn next to the client with a foe within 3 (h21:balance it2: 2 -> 3); never the client or him; no foe, no pay; client down: void; III 5 Block', function (t) {
    if (!ready(t)) return;
    const def = DD.getSkill('dor_escort');
    fight({ heroes: [{ x: 2, y: 4 }] });
    [[4, 2], [5, 1], [5, 1]].forEach(function (x, i) {
      t.eq(DD.Targeting.range(Dk(), def, i + 1)[1], x[0], 'level ' + (i + 1) + ': range ' + x[0]);
      t.eq(DD.Combat.cooldownOf(Dk(), def, i + 1), x[1], 'level ' + (i + 1) + ': cd ' + x[1]);
    });
    function arena(level, foeAt) {
      fight({ heroes: [{ x: 2, y: 3 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 4, y: 5 }, { id: 'test_summoner', x: 7, y: 7 }],
        enemies: [{ id: 'test_grunt', x: foeAt ? foeAt.x : 5, y: foeAt ? foeAt.y : 3 }], order: [HERO, 'test_cleric', 'test_knight', 'test_summoner'] });
      post(t, Dk(), 'dor_escort', hero('test_knight'), level || 1);
      return rec('dor_q_escort');
    }
    let q = arena(1);
    DD.Combat.giveTurnTo(hero('test_cleric'));
    DD.Combat.endTurn();
    t.ok(q.status === 'done' && q.claimant === hero('test_cleric').id && seals(hero('test_cleric')) === 1, 'the cleric ends its turn beside the knight, a foe within 3: paid');
    q = arena(1);
    DD.Combat.giveTurnTo(hero('test_knight'));
    DD.Combat.endTurn();
    t.eq(q.status, 'open', 'the client ending its own turn never pays');
    q = arena(1, { x: 8, y: 8 });
    DD.Combat.giveTurnTo(hero('test_cleric'));
    DD.Combat.endTurn();
    t.eq(q.status, 'open', 'no foe within 3 of the client: no pay');
    t.eq(Dz().DANGER, 3, 'the danger clause: within 3');
    q = arena(1, { x: 4, y: 1 });
    DD.Combat.giveTurnTo(hero('test_cleric'));
    DD.Combat.endTurn();
    t.eq(q.status, 'done', 'a foe exactly 3 from the client: paid');
    q = arena(1, { x: 4, y: 0 });
    DD.Combat.giveTurnTo(hero('test_cleric'));
    DD.Combat.endTurn();
    t.eq(q.status, 'open', 'a foe 4 from the client: no pay');
    q = arena(1);
    A().damage(null, hero('test_knight'), 999);
    t.eq(q.status, 'void', 'the client down: void');
    // III: the guard gains 5 Block that lasts through the foes' turns
    q = arena(3);
    DD.Combat.giveTurnTo(hero('test_cleric'));
    DD.Combat.endTurn();
    t.ok(q.status === 'done' && hero('test_cleric').block === 5, 'III: the guard is paid and gains 5 Block');
    // his own escort: never paid to him
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 4, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 3 }], order: [HERO, 'test_knight'] });
    post(t, Dk(), 'dor_escort', Dk(), 1, 'Escort on himself');
    q = rec('dor_q_escort');
    t.eq(q.subject, Dk().id, 'he is his own client');
    DD.Combat.endTurn();
    t.eq(q.status, 'open', 'his own turn end beside himself pays nothing');
    if (DD.Combat.current() !== hero('test_knight')) DD.Combat.giveTurnTo(hero('test_knight'));
    DD.Combat.endTurn();
    t.ok(q.status === 'done' && seals(hero('test_knight')) === 1, 'the knight guarding the old man is paid');
    // a summon ending its turn by the client pays its owner (it ends its turn on its owner's)
    fight({ heroes: [{ x: 2, y: 3 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_summoner', x: 7, y: 7 }], enemies: [{ id: 'test_grunt', x: 5, y: 3 }] });
    const hound = DD.Combat.state.units.filter(function (x) { return x.defId === 'test_hound'; })[0];
    post(t, Dk(), 'dor_escort', hero('test_knight'), 1);
    q = rec('dor_q_escort');
    hound.x = 3; hound.y = 4; A().touch();
    DD.Combat.giveTurnTo(hero('test_summoner'));
    DD.Combat.endTurn();
    t.ok(q.status === 'done' && seals(hero('test_summoner')) === 1, 'the hound beside the client pays its owner');
  });

  // ---- 9. Sweeten the Deal ---------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: Sweeten the Deal — 0 AP, cd 3 / 3 / 2, range 6 / 7 / 7; pays 2 (the cap holds); once a job; the refusals; the Good Pen ignores it', function (t) {
    if (!ready(t)) return;
    const def = DD.getSkill('dor_sweeten');
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 3, y: 6 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
    const u = Dk(), k = hero('test_knight'), c = hero('test_cleric');
    [[6, 3], [7, 3], [7, 2]].forEach(function (x, i) {
      t.eq(DD.Targeting.range(u, def, i + 1)[1], x[0], 'level ' + (i + 1) + ': range ' + x[0]);
      t.eq(DD.Combat.cooldownOf(u, def, i + 1), x[1], 'level ' + (i + 1) + ': cd ' + x[1]);
    });
    t.eq(DD.Combat.costOf(u, def, 1).ap, 0, '0 AP');
    t.eq(canTarget('dor_sweeten', u, k), 'No open job of yours to sweeten.', 'nothing to sweeten yet');
    post(t, u, 'dor_days_work', k, 1);
    u.ap = 0;
    const sw = give(u, 'dor_sweeten', 1);
    use(t, u, sw, k.x, k.y, 'Sweeten at 0 AP left');
    const q = rec('dor_q_work');
    t.ok(q.pay === 2 && q.data.sweet === true, 'the job pays 2 now');
    t.eq(Q().rowOf(q).progress, '0/8 🏵️×2', 'the row shows 🏵️×2');
    t.ok(/earn 2 Guild Seals/.test(DD.getStatus('dor_job').desc(st(k, 'dor_job'))), 'the job chip says 2 Guild Seals');
    t.eq(canTarget('dor_sweeten', u, k), 'Already sweetened.', 'once a job');
    t.eq(canTarget('dor_sweeten', u, c), 'No open job of yours to sweeten.', 'not on an ally without a job');
    // Silver + 2 → Gold (the cap)
    A().addStatus(k, 'dor_seal', { stacks: 2 }, u);
    Q().progress(q, 10, 'test', k);
    t.eq(seals(k), 3, 'Silver + 2 stops at Gold (3)');
    // the WANTED foe too; the Good Pen ignores it
    fight({ heroes: [{ x: 2, y: 4, items: ['dor_good_pen'] }, { id: 'test_knight', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
    const u2 = Dk(), g = foe('test_grunt');
    const dl = give(u2, 'dor_dead_alive', 1);
    u2.ap = 3;
    t.eq(DD.Combat.costOf(u2, DD.getSkill('dor_sweeten'), 1).ap, 0, 'Sweeten is 0 AP anyway');
    use(t, u2, dl, g.x, g.y, 'the bounty (free with the pen)');
    t.eq(u2.ap, 3, 'the pen paid for the first job');
    use(t, u2, give(u2, 'dor_sweeten', 1), g.x, g.y, 'Sweeten the bounty');
    t.eq(rec('dor_q_bounty').pay, 2, 'the WANTED foe pays 2');
  });

  // ---- 10. Morning Briefing ----------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: Morning Briefing — radius 2 / 3 / 3, need 10 / 10 / 8, cd 3 / 3 / 2, 2 AP; skips allies on his jobs and summons; "Nobody to brief."; one shared use', function (t) {
    if (!ready(t)) return;
    const def = DD.getSkill('dor_briefing');
    fight({ heroes: [{ x: 4, y: 4 }, { id: 'test_knight', x: 5, y: 4 }, { id: 'test_cleric', x: 4, y: 6 }, { id: 'test_mage', x: 7, y: 4 }, { id: 'test_summoner', x: 3, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 8, y: 8 }] });
    const u = Dk();
    t.eq(DD.Combat.costOf(u, def, 1).ap, 2, '2 AP');
    [[3, 10], [3, 10], [2, 8]].forEach(function (x, i) {
      t.eq(DD.Combat.cooldownOf(u, def, i + 1), x[0], 'level ' + (i + 1) + ': cd ' + x[0]);
      t.eq(def.levels[i].need, x[1], 'level ' + (i + 1) + ': need ' + x[1]);
    });
    t.eq(def.levels.map(function (L) { return L.r; }).join(), '2,3,3', 'radius 2 / 3 / 3');
    post(t, u, 'dor_days_work', hero('test_knight'), 1);
    post(t, u, 'dor_briefing', u, 1);
    const list = recs({ kind: 'dor_q_work' });
    t.eq(list.map(function (q) { return DD.Combat.byId(q.holder).defId; }).join(), 'test_knight,test_summoner,test_cleric',
      'the summoner and the cleric (within 2, by position) get a day\'s work; the knight already had one; the mage is 3 away; never the hound');
    t.ok(list[1].data.use === list[2].data.use && list[1].data.skill === 'dor_briefing', 'one shared use id');
    t.ok(list[1].need === 10, 'need 10 at I');
    refresh(u);
    t.eq(DD.Combat.canUse(u, give(u, 'dor_briefing', 1)), 'Nobody to brief.', 'everyone within 2 is on a job: nobody to brief');
    t.ok(DD.Combat.canUse(u, give(u, 'dor_briefing', 2)) === true, 'II reaches the mage at 3');
  });

  // ---- 11. Guild Seals ----------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: Guild Seals — +1 / +2 / +3 on own skill hits and attacks of opportunity (o.flat, never doubled); nothing on DoTs or summons; cap 3 (4); never lowers; lost on a down; OVERRULED! confiscates; never a summon', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_summoner', x: 5, y: 3 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    const u = Dk(), k = hero('test_knight'), g = foe('test_grunt');
    const hound = DD.Combat.state.units.filter(function (x) { return x.defId === 'test_hound'; })[0];
    [1, 2, 3].forEach(function (n) {
      Dz().addSeals(k, 1, u);
      t.eq(seals(k), n, n + ' seal(s)');
      const hp0 = g.hp;
      DD.Combat._action(function () { DD.Combat.resolveSkill(k, k.basic, { x: g.x, y: g.y }, {}); });
      t.eq(hp0 - g.hp, 5 + n, 'Test Slash 5 + ' + n);
      const o = { attacker: k, mover: g, flat: 0, mult: 1, cancel: false };
      DD.Hooks.fire('modifyOpportunity', k, o);
      t.eq(o.flat, n, 'modifyOpportunity adds ' + n + ' (o.flat)');
      if (DD.AI.opportunityDmg) t.eq(DD.AI.opportunityDmg(k, g, { x: g.x, y: g.y }), 5 + n, 'the AI\'s attack-of-opportunity estimate reads 5 + ' + n + ', never doubled');
      t.eq(DD.getStatus('dor_seal').telegraphFlat(st(k, 'dor_seal')), n, 'telegraphFlat ' + n);
    });
    let hp0 = g.hp;
    A().damage(k, g, 3, { cause: 'status', tags: ['burn'] });
    t.eq(hp0 - g.hp, 3, 'a DoT tick gets nothing');
    Dz().addSeals(hero('test_summoner'), 2, u);
    hp0 = g.hp;
    DD.Combat._action(function () { DD.Combat.resolveSkill(hound, hound.skills[0], { x: g.x, y: g.y }, {}); });
    t.eq(hp0 - g.hp, DD.skillLevel(DD.getSkill(hound.skills[0].id), 1).dmg, 'the owner\'s seals never ride on its summon\'s hits');
    t.eq(Dz().addSeals(hound, 1, u), 0, 'a summon never holds a seal');
    t.eq(Dz().addSeals(k, 1, u), 0, 'cap 3: Gold is the top without the Grandfather Clause');
    t.eq(seals(k), 3, 'never lowers, never above the cap');
    t.ok(/^Gold Seal/.test(DD.getStatus('dor_seal').desc(st(k, 'dor_seal'))), 'the tier name in the tooltip');
    u.items = ['dor_grandfather'];
    t.eq(Dz().capOf(u), 4, 'the Grandfather Clause raises the cap to 4');
    t.eq(Dz().addSeals(k, 2, u), 1, 'Gold + 2 stops at Employee of the Month');
    t.ok(/^Employee of the Month Seal: \+4/.test(DD.getStatus('dor_seal').desc(st(k, 'dor_seal'))), 'Employee of the Month');
    u.items = [];
    t.ok(Dz().SEAL_LEVEL === 5 && Dz().SEAL_HI === 2 && Dz().perOf(u) === 1, 'a level-1 giver: 1 a seal (2 from his level 5: the suite below)');
    t.ok(/\+1 skill-hit damage per seal \(2 from his level 5\)/.test(DD.getHero(HERO).passive.liveDesc(u)), 'the live passive below level 5');
    // a payment at the cap counts as done and fires the fee
    u.hp = 10;
    post(t, u, 'dor_days_work', k, 1);
    const calls = healCalls(function () { Q().progress(rec('dor_q_work'), 10, 'test', k); });
    t.ok(rec('dor_q_work').status === 'done' && rec('dor_q_work').data.paid === 0 && lifts(calls).length === 1, 'at the cap: done, no seal landed, the fee fires');
    // OVERRULED! (a buff dispel) confiscates; a down wipes them
    const b = barks(function () {
      const fx = texts(function () { A().cleanse(k, 'buff'); });
      t.ok(fx.indexOf('Seals confiscated!') >= 0 && seals(k) === 0, 'a buff dispel takes them: "Seals confiscated!"');
    });
    t.ok(keysOf(b, u).indexOf('confiscated') >= 0, 'his "confiscated" bark');
    t.eq(rec('dor_q_work').status, 'done', 'the job stays done (no second pay)');
    Dz().addSeals(k, 2, u);
    A().damage(null, k, 999);
    t.ok(k.downed && seals(k) === 0, 'a down wipes them');
    t.ok(DD.getSkill('dor_days_work').target.filter === 'ally' && DD.getSkill('dor_dead_alive').target.filter === 'enemy', 'no job targets him: seals reach him only through PAYDAY!');
  });

  // ---- 12. the Admin Fee (D9) -------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: Guild Seals from his level 5 (h21:balance it3, knob 5) — 2 a hit per seal on skill hits and attacks of opportunity; the tooltip, telegraph, live passive and sealWorth follow', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4, level: 5 }, { id: 'test_knight', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    const u5 = Dk(), k5 = hero('test_knight'), g5 = foe('test_grunt');
    t.eq(Dz().perOf(u5), 2, 'a level-5 giver: 2 a seal');
    t.ok(/Guild Seals \(\+2 skill-hit damage per seal,/.test(DD.getHero(HERO).passive.liveDesc(u5)), 'the live passive at level 5 says +2');
    Dz().addSeals(k5, 2, u5);
    const hp5 = g5.hp;
    DD.Combat._action(function () { DD.Combat.resolveSkill(k5, k5.basic, { x: g5.x, y: g5.y }, {}); });
    t.eq(hp5 - g5.hp, 5 + 4, 'Silver from a level-5 giver: Test Slash 5 + 4');
    const o5 = { attacker: k5, mover: g5, flat: 0, mult: 1, cancel: false };
    DD.Hooks.fire('modifyOpportunity', k5, o5);
    t.eq(o5.flat, 4, 'attacks of opportunity: +4');
    t.eq(DD.getStatus('dor_seal').telegraphFlat(st(k5, 'dor_seal')), 4, 'telegraphFlat 4');
    t.ok(/^Silver Seal: \+4 damage/.test(DD.getStatus('dor_seal').desc(st(k5, 'dor_seal'))), 'the tooltip says +4');
    t.near(Dz().sealWorth(k5, 1, u5, DD.Combat.state), 2 * Dz().sealWorth(k5, 1, Object.assign({}, u5, { level: 1 }), DD.Combat.state), 1e-9, 'sealWorth doubles with the giver\'s level 5');
  });

  T.suite('hero_dorkhai: the Admin Fee (Nov 18, D9) — his one conditional heal: +4 via lift:dorkhai when an ally finishes a job (7 with the coat since the v3.7 lift, was 6; h21:balance it1: FEE 3 -> 4), once a round; never otherwise; no threshold; no shield; no revive', function (t) {
    if (!ready(t)) return;
    function arena(items, hp) {
      fight({ heroes: [{ x: 2, y: 4, items: items || [], hp: hp === undefined ? 10 : hp }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 3, y: 5 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 6, y: 6 }] });
      return Dk();
    }
    let u = arena();
    post(t, u, 'dor_days_work', hero('test_knight'), 1);
    post(t, u, 'dor_pest', hero('test_cleric'), 1);
    let calls = healCalls(function () { A().damage(hero('test_knight'), foe('test_grunt'), 10); });
    let l = lifts(calls);
    t.ok(l.length === 1 && l[0].src === u && l[0].target === u && l[0].n === 4 && l[0].healed === 4, 'an ally finishes his job: +4 to him, via lift:dorkhai');
    t.eq(calls.filter(function (x) { return !x.sim && x.target !== u; }).length, 0, 'he heals nobody else');
    calls = healCalls(function () { A().addStatus(foe('test_grunt'), 'root', { turns: 1 }, hero('test_cleric')); });
    t.ok(rec('dor_q_pest').status === 'done' && lifts(calls).length === 0, 'a second job the same round: no second fee');
    const r0 = DD.Combat.state.round;
    DD.Combat.endRound();
    if (DD.Combat.current() !== u) DD.Combat.giveTurnTo(u);
    t.eq(DD.Combat.state.round, r0 + 1, 'a new round');
    post(t, u, 'dor_days_work', hero('test_cleric'), 1);
    calls = healCalls(function () { A().damage(hero('test_cleric'), foe('test_grunt'), 10); });
    t.eq(lifts(calls).length, 1, 'the next round: another fee');
    // the coat
    u = arena(['dor_guild_coat']);
    t.eq(Dz().feeOf(u), 7, 'the Moth-Eaten Guild Coat: 7 (v3.7 lift: was 6)');
    t.ok(/heals him 7 HP/.test(DD.getHero(HERO).passive.liveDesc(u)), 'the live passive text says 7');
    post(t, u, 'dor_days_work', hero('test_knight'), 1);
    calls = healCalls(function () { A().damage(hero('test_knight'), foe('test_grunt'), 10); });
    t.ok(lifts(calls).length === 1 && lifts(calls)[0].healed === 7, '7 with the coat');
    // never on expiry, void, withdrawal, Sweeten, PAYDAY!, while downed
    u = arena();
    calls = healCalls(function () {
      post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
      A().damage(u, foe('test_grunt'), 99);                                     // void
      post(t, u, 'dor_days_work', hero('test_knight'), 1);
      post(t, u, 'dor_sweeten', hero('test_knight'), 1);                         // Sweeten
      A().damage(null, hero('test_knight'), 999);                                // withdrawn
      post(t, u, 'dor_days_work', hero('test_cleric'), 1);
      DD.Combat.giveTurnTo(hero('test_cleric'));
      DD.Combat.giveTurnTo(u);                                                   // expired
      DD.Combat.state.hype = 100;
      use(t, u, u.signature, u.x, u.y, 'PAYDAY!');                              // PAYDAY!
    });
    t.eq(lifts(calls).length, 0, 'no fee on a void, a Sweeten, a withdrawal, an expiry or PAYDAY!');
    u = arena();
    post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
    A().damage(null, u, 999);
    t.ok(u.downed && rec('dor_q_bounty').status === 'withdrawn', 'his down withdraws the bounty');
    calls = healCalls(function () { A().damage(hero('test_knight'), foe('test_grunt'), 99); });
    t.eq(calls.filter(function (x) { return x.target === u; }).length, 0, 'never while downed (never a revive)');
    // no heal button: every use with nobody delivering leaves his HP alone
    u = arena();
    const hp0 = u.hp;
    calls = healCalls(function () {
      POOL.forEach(function (id) {
        refresh(u);
        const sl = give(u, id, 3), tg = DD.Combat.targets(u, sl)[0];
        if (tg && DD.Combat.canUse(u, sl) === true) DD.Combat.useSkill(u, sl, tg.x, tg.y);
      });
    });
    t.eq(lifts(calls).length + calls.filter(function (x) { return !x.sim && x.src === u; }).length, 0, 'no skill of his heals by itself');
    t.ok(u.hp <= hp0, 'his HP never rose (' + hp0 + ' → ' + u.hp + ')');
    // no threshold: the same rule at 1 HP and at full HP (a 0-HP call)
    [1, 32].forEach(function (hp) {
      const v = arena([], hp);
      post(t, v, 'dor_days_work', hero('test_knight'), 1);
      const c2 = healCalls(function () { A().damage(hero('test_knight'), foe('test_grunt'), 10); });
      t.ok(lifts(c2).length === 1 && lifts(c2)[0].healed === (hp === 1 ? 4 : 0), 'at ' + hp + ' HP the fee is called the same way (healed ' + (lifts(c2)[0] || {}).healed + ')');
    });
    // combat start: HP and Block neutral (no shield)
    fight({ heroes: [{ x: 2, y: 4, hp: 20, items: ITEMS }, { id: 'test_knight', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
    t.ok(Dk().hp === 20 && Dk().block === 0, 'combat start leaves HP and Block alone (no shield)');
    t.ok(!DD.Combat.state.units.some(function (x) { return x !== Dk() && x.block > 0 && x.defId !== 'test_knight'; }), 'nobody gets Block from him at combat start');
  });

  // ---- 13. melee --------------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: the old sword — Old School (6, attacks of opportunity), Old Habits 7 / 9 / 11 (+3 / +3 / +4 standing still), You\'re Fired! 4 / 5 / 6 + knockback 2 (III drops a wind-up), Seen It All Before halves the first hit', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
    let u = Dk(), g = foe('test_grunt');
    t.ok(DD.Act.opportunitySlot ? DD.Act.opportunitySlot(u) === u.basic : true, 'he makes attacks of opportunity with Old School');
    let hp0 = g.hp;
    use(t, u, u.basic, g.x, g.y, 'Old School');
    t.eq(hp0 - g.hp, 6, 'Old School: 6 (lead, Nov 28: 5 -> 6)');
    [[7, 3], [9, 3], [11, 4]].forEach(function (x, i) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
      u = Dk(); g = foe('test_grunt');
      hp0 = g.hp;
      post(t, u, 'dor_old_habits', g, i + 1, 'Old Habits ' + (i + 1) + ' standing still');
      t.eq(hp0 - g.hp, x[0] + x[1], 'standing still: ' + (x[0] + x[1]));
      fight({ heroes: [{ x: 1, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
      u = Dk(); g = foe('test_grunt');
      DD.Combat.move(u, 2, 4);
      hp0 = g.hp;
      post(t, u, 'dor_old_habits', g, i + 1, 'Old Habits ' + (i + 1) + ' after a walk');
      t.eq(hp0 - g.hp, x[0], 'after a walk: ' + x[0]);
    });
    fight({ heroes: [{ x: 1, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
    u = Dk(); g = foe('test_grunt');
    A().push(g, u, { x: 1, y: 0 }, 1);
    t.ok(u.x === 2 && Dz().peek(u).movedTurn !== DD.Combat.state.turn, 'pushed one tile: not "moved"');
    hp0 = g.hp;
    post(t, u, 'dor_old_habits', g, 1);
    t.eq(hp0 - g.hp, 10, 'a push is not moving: still 10');
    // You're Fired!
    [4, 5, 6].forEach(function (dmg, i) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }] });
      u = Dk(); g = foe('test_grunt');
      hp0 = g.hp;
      post(t, u, 'dor_fired', g, i + 1);
      t.ok(hp0 - g.hp === dmg && g.x === 5, 'You\'re Fired! ' + (i + 1) + ': ' + dmg + ' and knocked back 2 (' + g.x + ')');
    });
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 10 }, { id: 'test_grunt', x: 2, y: 5, hpMult: 10 }] });
    u = Dk(); g = foe('test_grunt');
    const g2 = foe('test_grunt', 1);
    g.intents = [{ skill: 'test_grunt_stab', target: { x: 2, y: 4 }, data: {} }];
    g2.intents = [{ skill: 'test_grunt_stab', target: { x: 2, y: 4 }, data: { unstoppable: true } }];
    post(t, u, 'dor_fired', g, 3);
    t.eq(g.intents.length, 0, 'III: it drops its wind-up');
    post(t, u, 'dor_fired', g2, 3);
    t.eq(g2.intents.length, 1, 'III: an unstoppable wind-up stays');
    // Seen It All Before
    [[1, 2], [1, 1], [2, 1]].forEach(function (x, i) {
      fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 3, y: 4 }] });
      u = Dk(); g = foe('test_grunt');
      t.eq(DD.Combat.cooldownOf(u, DD.getSkill('dor_seen_it'), i + 1), x[1], 'Seen It All Before ' + (i + 1) + ': cd ' + x[1]);
      post(t, u, 'dor_seen_it', u, i + 1);
      const est0 = DD.AI.estimate(g, u, 10);
      t.ok(est0 < 9, 'the AI\'s estimate sees the parry (' + est0 + ')');
      A().damage(u, u, 1, { cause: 'status' });
      hp0 = u.hp;
      A().damage(g, u, 3, { cause: 'status', tags: ['burn'] });
      t.eq(hp0 - u.hp, 3, 'a DoT never spends it');
      const sk = DD.getSkill('test_grunt_stab');
      const hits = [];
      for (let k2 = 0; k2 < 3; k2++) { hp0 = u.hp; A().damage(g, u, 10, { skill: sk }); hits.push(hp0 - u.hp); }
      t.eq(hits.join(','), x[0] === 2 ? '4,4,9' : '4,9,9', 'level ' + (i + 1) + ': the first ' + x[0] + ' hit(s) halved (10 → 5 − armor 1)');
    });
  });

  // ---- 14. PAYDAY! ---------------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: PAYDAY! — a seal on every active ally hero (anywhere, never summons, the cap held) and one on him; no fee, no record; 100 Hype; 1 AP', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 1, y: 1 }, { id: 'test_knight', x: 8, y: 8 }, { id: 'test_summoner', x: 7, y: 1 }, { id: 'test_cleric', x: 1, y: 8 }], enemies: [{ id: 'test_grunt', x: 5, y: 5 }] });
    const u = Dk(), k = hero('test_knight');
    const hound = DD.Combat.state.units.filter(function (x) { return x.defId === 'test_hound'; })[0];
    Dz().addSeals(k, 3, u);
    A().damage(null, hero('test_cleric'), 999);
    t.eq(DD.Combat.costOf(u, DD.getSkill('dor_payday'), 1).ap, 1, '1 AP');
    const calls = healCalls(function () { use(t, u, give(u, 'dor_payday'), u.x, u.y, 'PAYDAY!'); });
    t.ok(seals(hero('test_summoner')) === 1 && seals(k) === 3 && seals(u) === 1, 'the far summoner earns one, Gold stays Gold, he earns one');
    t.eq(seals(hound), 0, 'never a summon');
    t.eq(seals(hero('test_cleric')), 0, 'a downed hero gets nothing');
    t.eq(DD.Combat.state.hype, 0, '100 Hype spent');
    t.ok(lifts(calls).length === 0 && recs().length === 0, 'no fee and no record (a bonus, not a job)');
  });

  // ---- 15. items --------------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: items — the Grandfather Clause (+10%, cap 4, live texts), the Moth-Eaten Guild Coat (+5 HP, the fee 7), the Good Pen (first job post free once a fight, Briefing too, never Sweeten or PAYDAY!, previews pure)', function (t) {
    if (!ready(t)) return;
    t.eq(DD.getItem('dor_grandfather').stats.dmg, 0.1, 'the Grandfather Clause: +10% damage');
    fight({ heroes: [{ x: 2, y: 4, items: ['dor_grandfather', 'dor_guild_coat'] }] });
    const u = Dk();
    t.eq(u.maxHp, 37, 'the coat: +5 max HP (32 + 5)');
    t.ok(/3 at most|4 at most/.test(DD.getHero(HERO).passive.liveDesc(u)) && /4 at most/.test(DD.getHero(HERO).passive.liveDesc(u)), 'the live passive says 4 at most');
    t.eq(Dz().capOf(u), 4, 'cap 4');
    // the Good Pen
    fight({ heroes: [{ x: 2, y: 4, items: ['dor_good_pen'] }, { id: 'test_knight', x: 3, y: 4 }, { id: 'test_cleric', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
    const v = Dk();
    const br = give(v, 'dor_briefing', 1);
    t.eq(DD.Combat.costOf(v, DD.getSkill('dor_briefing'), 1).ap, 0, 'the first job post is free (Briefing too)');
    const pv0 = Dz().peek(v).penUsed;
    DD.Combat.preview(v, br, v.x, v.y);
    t.eq(Dz().peek(v).penUsed, pv0, 'a preview leaves the pen unused');
    v.ap = 3;
    use(t, v, br, v.x, v.y, 'a free Briefing');
    t.ok(v.ap === 3 && Dz().peek(v).penUsed, '0 AP paid, the pen is used');
    t.eq(DD.Combat.costOf(v, DD.getSkill('dor_dead_alive'), 1).ap, 1, 'the second post costs 1');
    t.eq(DD.Combat.costOf(v, DD.getSkill('dor_payday'), 1).ap, 1, 'PAYDAY! is never free');
    fight({ heroes: [{ x: 2, y: 4, items: ['dor_good_pen'] }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
    t.eq(DD.Combat.costOf(Dk(), DD.getSkill('dor_old_habits'), 1).ap, 2, 'never a melee skill');
    t.ok(!Dz().peek(Dk()).penUsed, 'a new fight: the pen is fresh');
  });

  // ---- 16. previews ------------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: HUD previews match reality — every skill × level; posts are text badges equal to the posted job; a holder\'s lethal hit on a WANTED foe previews its seal and his fee, his own previews none', function (t) {
    if (!ready(t)) return;
    function arena() {
      fight({ heroes: [{ x: 2, y: 4, hp: 15 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 3, y: 4, hpMult: 3 }, { id: 'test_grunt', x: 5, y: 4 }] });
    }
    const cases = { dor_dead_alive: function () { return foe('test_grunt', 1); }, dor_days_work: function () { return hero('test_knight'); },
      dor_escort: function () { return hero('test_cleric'); }, dor_pest: function () { return hero('test_knight'); }, dor_old_habits: function () { return foe('test_grunt'); },
      dor_fired: function () { return foe('test_grunt'); }, dor_seen_it: function () { return Dk(); }, dor_briefing: function () { return Dk(); },
      dor_old_school: function () { return foe('test_grunt'); }, dor_payday: function () { return Dk(); } };
    Object.keys(cases).forEach(function (id) {
      for (let lv = 1; lv <= DD.getSkill(id).levels.length; lv++) {
        arena();
        const u = Dk(), tg = cases[id]();
        refresh(u);
        const sl = give(u, id, lv), s = DD.Combat.state;
        const before = {};
        s.units.forEach(function (o) { before[o.id] = { hp: o.hp, x: o.x, y: o.y }; });
        const f0 = fp();
        const prev = DD.Combat.preview(u, sl, tg.x, tg.y);
        t.eq(fp(), f0, id + ' L' + lv + ': the preview left the fight untouched');
        if (!use(t, u, sl, tg.x, tg.y, id + ' L' + lv)) continue;
        if (typeof DD.getSkill(id).preview === 'function') {
          const got = recs().map(function (q) { return q.holder != null ? q.holder : q.subject; });
          const badged = Object.keys(prev.perUnit).filter(function (k2) { return prev.perUnit[k2].text; });
          t.ok(got.length >= 1 && JSON.stringify(badged.slice().sort()) === JSON.stringify(got.slice().sort()),
            id + ' L' + lv + ': a text badge on exactly the units that got a job (' + badged.join() + ' / ' + got.join() + ')');
          continue;
        }
        s.units.forEach(function (o) {
          const b = before[o.id], e = prev.perUnit[o.id];
          if (!b) return;
          t.eq(b.hp - o.hp, e ? (e.dmg || 0) - (e.heal || 0) : 0, id + ' L' + lv + ': ' + o.name + ' HP change = preview');
        });
      }
    });
    // the WANTED foe: a holder's lethal hit previews its seal and his fee; his own lethal hit previews none
    arena();
    const u = Dk(), k = hero('test_knight'), g = foe('test_grunt', 1);
    post(t, u, 'dor_dead_alive', g, 1);
    g.hp = 3;
    DD.Combat.giveTurnTo(k);
    k.ap = 3;
    const pk = DD.Combat.preview(k, k.basic, g.x, g.y);
    t.ok(pk.perUnit[k.id] && (pk.perUnit[k.id].statuses || []).indexOf('dor_seal') >= 0, 'the knight\'s kill previews its Guild Seal');
    t.ok(pk.perUnit[u.id] && pk.perUnit[u.id].heal === 4, 'and the Admin Fee on him (+4)');
    t.eq(rec('dor_q_bounty').status, 'open', 'the real record is still open');
    DD.Combat.giveTurnTo(u);
    post(t, u, 'dor_dead_alive', g, 1);
    g.x = 3; g.y = 3;
    A().touch();
    u.ap = 3;
    const pu = DD.Combat.preview(u, u.basic, g.x, g.y);
    t.ok(!Object.keys(pu.perUnit).some(function (id) { return (pu.perUnit[id].statuses || []).indexOf('dor_seal') >= 0; }), 'his own lethal hit previews no seal (staff can\'t claim)');
  });

  // ---- 17. the piece's dispatch for his kinds ----------------------------------------------------------------------
  T.suite('hero_dorkhai: the piece for his kinds — once per event, dry runs never leak, the chip strings, marksOf, rows and tips, report(cs) with his records, seal uptime and tallies', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 3 }] });
    const s = DD.Combat.state, u = Dk(), k = hero('test_knight'), g = foe('test_grunt');
    post(t, u, 'dor_days_work', k, 1);
    const q = rec('dor_q_work');
    const ev = [];
    const off = DD.Events.on('quest:progress', function (e) { ev.push(e.n); });
    A().damage(k, g, 3);
    off();
    t.eq(ev.join(), '3', 'one damage, one progress event (+3)');
    const rule = s.rules.filter(function (r) { return r.id === Q().RULE_ID; })[0];
    t.ok(rule && typeof rule.name === 'string' && typeof rule.desc === 'string', 'the rule chip has a string name and desc');
    t.eq(rule.name, '📋 Quests (1 open)', 'the chip counts the open records');
    t.ok(rule.desc.indexOf('🧰 Sir Testsalot · A Day\'s Work · 3/8') >= 0, 'the chip\'s desc lists the row (' + rule.desc + ')');
    const row = Q().rows(s)[0];
    t.ok(row.group.key === 'dor:' + u.id && row.group.title === 'Master Dorkhai\'s jobs' && row.group.sub === 'due at his next turn', 'his section: Master Dorkhai\'s jobs · due at his next turn');
    const tip = DD.getQuestKind('dor_q_work').tip(q, s);
    t.ok(Array.isArray(tip) && tip[tip.length - 1] === Dz().FOOTER && tip.indexOf('Pays 1 Guild Seal (+1 damage on each of that ally\'s skill hits per seal).') >= 0, 'the tooltip lines: condition, pay, footer');
    // a dry run that completes it leaks nothing
    const f0 = fp();
    DD.Combat.giveTurnTo(k);
    const f1 = fp();
    DD.Combat.preview(k, k.basic, g.x, g.y);
    g.hp = 5;
    DD.Combat.preview(k, k.basic, g.x, g.y);
    t.ok(fp() !== f0 && q.status === 'open' && seals(k) === 0, 'previews of the completing hit leave the record open and the seal unpaid');
    g.hp = g.maxHp;
    t.ok(f1.length > 0, 'fingerprinted');
    // purity of the kind functions on a real record
    ['group', 'row', 'tip', 'stuck', 'worth', 'marks', 'chance'].forEach(function (fn) {
      const k2 = DD.getQuestKind('dor_q_work');
      const a = fp();
      DD.safe('dor ' + fn, k2[fn], k2, [q, s]);
      t.eq(fp(), a, 'the kind\'s ' + fn + ' is pure');
    });
    // pay the job, then his turn (the escort and its marks), then the knight's next hit carries the seal
    Q().progress(q, 10, 'test', k);
    t.eq(seals(k), 1, 'paid: one seal');
    DD.Combat.giveTurnTo(u);
    post(t, u, 'dor_escort', hero('test_cleric'), 1);
    t.eq(Q().marksOf(hero('test_cleric'), s).map(function (m) { return m.mark; }).sort().join(), 'client,pennant', 'the client\'s ring and pennant');
    // report(cs): records, uptime, tallies (real only)
    const hp0 = g.hp;
    DD.Combat.giveTurnTo(k);
    DD.Combat._action(function () { DD.Combat.resolveSkill(k, k.basic, { x: g.x, y: g.y }, {}); });
    t.eq(hp0 - g.hp, 6, 'a seal on the next hit');
    const rep = JSON.parse(JSON.stringify(Q().report(s)));
    const mine = rep.records.filter(function (r) { return r.owner === HERO; });
    t.ok(mine.length === 2 && mine[0].kind === 'dor_q_work' && mine[0].status === 'done' && mine[0].claimant === 'test_knight' && mine[0].extra.seals === 1,
      'report(cs) carries his records (the paid one with extra.seals 1)');
    t.ok(rep.uptime.test_knight && rep.uptime.test_knight.held.dor_seal >= 1, 'dor_seal uptime counted at the knight\'s turn starts');
    t.ok(rep.tally['dorkhai.sealDmg'] >= 1, 'the seal\'s damage tallied (' + rep.tally['dorkhai.sealDmg'] + ')');
  });

  // ---- 18. v2 edge cases ---------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: v2 edge cases (stun, sleep, sheep, Silence, 0 AP, not his turn, null targets, a charmed holder, a holder down mid-skill, a cleanse, a revive, Encore! resetting his cooldowns)', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 5, y: 6 }] });
    const u = Dk(), k = hero('test_knight'), c = hero('test_cleric'), g = foe('test_grunt');
    refresh(u);
    A().addStatus(u, 'silenced', { turns: 1 }, g);
    t.eq(DD.Combat.canUse(u, give(u, 'dor_days_work', 1)), true, 'Silenced: his jobs still go up (paperwork isn\'t magic)');
    A().removeStatus(u, 'silenced');
    ['stun', 'sleep', 'sheep'].forEach(function (id) {
      A().addStatus(u, id, { turns: 1 }, g);
      t.ok(DD.Combat.canUse(u, give(u, 'dor_dead_alive', 1)) !== true, id + ': no posting');
      A().removeStatus(u, id, { silent: true });
    });
    u.ap = 0;
    t.eq(DD.Combat.canUse(u, give(u, 'dor_days_work', 1)), 'Not enough AP.', '0 AP: no 1-AP post');
    refresh(u);
    DD.Combat.giveTurnTo(k);
    t.ok(DD.Combat.canUse(u, give(u, 'dor_days_work', 1)) !== true, 'not his turn');
    DD.Combat.giveTurnTo(u);
    // null targets: an empty tile does nothing and throws nothing
    t.tryRun('null target', function () { DD.Combat._action(function () { DD.Combat.resolveSkill(u, give(u, 'dor_days_work', 1), { x: 0, y: 0 }, {}); }); });
    t.tryRun('null escort', function () { DD.Combat._action(function () { DD.Combat.resolveSkill(u, give(u, 'dor_escort', 1), { x: 0, y: 0 }, {}); }); });
    t.eq(recs().length, 0, 'no record from an empty tile');
    // a charmed holder keeps its job; its hits on heroes are not "damage to foes"
    post(t, u, 'dor_days_work', k, 1);
    A().addStatus(k, 'charmed', { turns: 1 }, g);
    A().damage(k, c, 5);
    t.ok(rec('dor_q_work').status === 'open' && rec('dor_q_work').have === 0, 'charmed: the job stays, hits on heroes don\'t count');
    A().removeStatus(k, 'charmed', { silent: true });
    // a cleanse of the job: withdrawn
    A().cleanse(k, 'buff');
    t.eq(rec('dor_q_work').status, 'withdrawn', 'a buff dispel on the holder withdraws the job');
    // a holder down mid-window, revived: a new job is possible
    post(t, u, 'dor_days_work', c, 1);
    A().damage(null, c, 999);
    t.eq(recs({ kind: 'dor_q_work' }).pop().status, 'withdrawn', 'the holder down: withdrawn');
    A().revive(c, 0.5);
    t.eq(canTarget('dor_days_work', u, c), true, 'revived: it can take a new job');
    // Encore! (cooldowns reset): a second post the same turn
    refresh(u);
    const sl = give(u, 'dor_dead_alive', 1);
    use(t, u, sl, g.x, g.y, 'the first bounty');
    A().resetCooldowns(u);
    u.ap = 9;
    use(t, u, sl, foe('test_grunt', 1).x, foe('test_grunt', 1).y, 'Encore! (cooldowns reset), then a second bounty the same turn');
    t.eq(recs({ kind: 'dor_q_bounty', open: true }).length, 2, 'two bounties open');
    t.eq(canTarget('dor_dead_alive', u, g), 'Already wanted.', 'still one bounty a foe');
  });

  // ---- 19. AutoPlay ---------------------------------------------------------------------------------------------------
  function battles(t, plans, tag) {
    const tot = { fought: 0, wins: 0, timeouts: 0, posted: 0, paid: 0, fees: 0, feeHp: 0, uses: {}, prints: [], problems: 0, kinds: {} };
    plans.forEach(function (p, i) {
      const enc = DD.getEncounter(p.enc);
      if (!enc) { t.fail('fixture encounter ' + p.enc + ' missing'); return; }
      const sl = Math.min(3, 1 + Math.floor((p.level - 1) / 2));
      const party = [HERO, 'test_knight', 'test_cleric', 'test_mage'].map(function (id) {
        if (id === HERO) return DD.Combat.makeRunHero({ id: id, level: p.level, items: p.items || [], skills: p.skills.map(function (sid) { return { id: sid, level: sl }; }) });
        const h = DD.getHero(id);
        return DD.Combat.makeRunHero({ id: id, level: p.level, skills: h.startingSkills.map(function (sid) { return { id: sid, level: sl }; }) });
      });
      const setup = DD.Encounter.build(enc, party, { rng: DD.RNG('dor-ap-' + (tag || '') + i + ':' + t.seed), difficulty: 'normal', act: enc.act });
      DD.Combat.start(setup, { seed: 700 + i, headless: true, difficulty: 'normal', kind: enc.kind });
      const counts = {};
      A().addRule({ id: 'dor_usage_probe', name: 'Usage probe', silent: true, hooks: {
        onSkillUsed: function (ctx) { if (!A().simulating && ctx.user && ctx.user.defId === HERO && ctx.skill && !ctx.opportunity) counts[ctx.skill.id] = (counts[ctx.skill.id] || 0) + 1; },
      } });
      const p0 = DD.problems.length;
      let r = null;
      const calls = healCalls(function () { t.tryRun(p.enc + ' L' + p.level + ' battle', function () { r = DD.AutoPlay.runBattle(30); }); });
      A().removeRule('dor_usage_probe');
      tot.problems += DD.problems.length - p0;
      lifts(calls).forEach(function (x) { tot.fees++; tot.feeHp += x.healed || 0; });
      if (!r) return;
      const s = DD.Combat.state, mine = Q().list(s, { owner: HERO });
      tot.posted += mine.length;
      tot.paid += mine.filter(function (q) { return q.status === 'done'; }).length;
      mine.forEach(function (q) { tot.kinds[q.kind] = (tot.kinds[q.kind] || 0) + 1; });
      tot.fought++;
      if (r.result === 'victory') tot.wins++;
      if (r.timeout) tot.timeouts++;
      Object.keys(counts).forEach(function (k) { tot.uses[k] = (tot.uses[k] || 0) + counts[k]; });
      tot.prints.push([r.result, r.rounds, s.units.map(function (o) { return o.defId + ':' + o.hp + ':' + o.x + ',' + o.y + ':' + (o.statuses || []).map(function (x) { return x.id + x.stacks; }).join('+'); }).join('|'), s.round, s.hype,
        mine.map(function (q) { return q.kind + q.status + q.have; }).join()].join('/'));
      t.log(p.enc + ' L' + p.level + ' → ' + r.result + ' in ' + r.rounds + ' rounds; Master Dorkhai: ' + JSON.stringify(counts) + ' · jobs ' + mine.map(function (q) { return q.kind.slice(6) + ':' + q.status; }).join(' '));
    });
    return tot;
  }
  const PLANS = [
    { enc: 'test_a1_normal', level: 1, skills: ['dor_dead_alive', 'dor_days_work'] },
    { enc: 'test_a1_elite', level: 1, skills: ['dor_dead_alive', 'dor_days_work'] },
    { enc: 'test_a1_normal', level: 3, skills: ['dor_dead_alive', 'dor_days_work', 'dor_old_habits'] },
    { enc: 'test_a2_normal', level: 3, skills: ['dor_dead_alive', 'dor_days_work', 'dor_pest'] },
    { enc: 'test_a1_boss', level: 3, skills: ['dor_dead_alive', 'dor_days_work', 'dor_escort'] },
    { enc: 'test_a2_elite', level: 3, skills: ['dor_days_work', 'dor_briefing', 'dor_sweeten'] },
    { enc: 'test_a2_elite', level: 5, skills: ['dor_dead_alive', 'dor_days_work', 'dor_fired', 'dor_seen_it'], items: ['dor_grandfather'] },
    { enc: 'test_a3_normal', level: 5, skills: ['dor_dead_alive', 'dor_briefing', 'dor_pest', 'dor_sweeten'], items: ['dor_good_pen'] },
    { enc: 'test_a2_boss', level: 5, skills: ['dor_days_work', 'dor_escort', 'dor_old_habits', 'dor_dead_alive'], items: ['dor_guild_coat'] },
    { enc: 'test_a3_elite', level: 5, skills: ['dor_dead_alive', 'dor_days_work', 'dor_briefing', 'dor_old_habits'] },
  ];
  T.suite('hero_dorkhai: AutoPlay prices and choices — sealWorth, feeWorth, chances, worth (the seal only), closeCost, endValue; posts on the fit, never a stunned ally; any holder pursues (A2 / A3 probed)', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4, hp: 12 }, { id: 'test_knight', x: 3, y: 4 }, { id: 'test_cleric', x: 2, y: 6 }, { id: 'test_mage', x: 1, y: 2 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_brute', x: 7, y: 7 }] });
    const s = DD.Combat.state, u = Dk(), k = hero('test_knight'), c = hero('test_cleric'), m = hero('test_mage'), g = foe('test_grunt');
    const rl = Q().roundsLeft(s);
    t.eq(rl, 5.5, 'round 1 of a normal fight: 5.5 rounds left (the piece\'s clock)');
    t.near(Dz().sealWorth(k, 1, u, s), 0.9 * Dz().hitsPerTurn(k) * 5.5, 1e-9, 'sealWorth = 0.9 × hits a turn × rounds left');
    Dz().addSeals(k, 3, u);
    t.eq(Dz().sealWorth(k, 1, u, s), 0, 'a capped ally: 0');
    A().removeStatus(k, 'dor_seal', { silent: true });
    t.ok(Dz().feeWorth(u, s) > 0, 'feeWorth > 0 while he is hurt');
    Dz().peek(u).feeRound = s.round;
    t.eq(Dz().feeWorth(u, s), 0, 'feeWorth 0 once the fee fired this round');
    Dz().peek(u).feeRound = -1;
    // chances on fixtures
    const work = { kind: 'dor_q_work', holder: k.id, giverId: u.id, need: 10, have: 0, pay: 1 };
    t.log('the knight\'s best turn on the grunt: ' + Dz().bestTurn(k, g, s));
    t.ok(Dz().chance(work, s) === 0.35, 'A Day\'s Work on the knight beside a foe (9 of 10 in reach): 0.35 (' + Dz().chance(work, s) + ')');
    A().addStatus(k, 'stun', { turns: 1 }, g);
    t.eq(Dz().chance(work, s), 0.05, 'a stunned holder: 0.05');
    A().removeStatus(k, 'stun', { silent: true });
    const pest = { kind: 'dor_q_pest', holder: m.id, giverId: u.id, need: 1, have: 0, pay: 1 };
    t.ok(Dz().chance(pest, s) === 0.7 || Dz().chance(pest, s) === 0.1, 'Pest Control reads a ready control (' + Dz().chance(pest, s) + ')');
    const bounty = { kind: 'dor_q_bounty', subject: g.id, holder: null, giverId: u.id, need: 1, have: 0, pay: 1 };
    const cb = Dz().chance(bounty, s);
    t.ok(cb >= 0.05 && cb <= 0.9, 'bounty chance clamped to 0.05-0.9 (' + cb.toFixed(2) + ')');
    t.ok(Dz().worth(work, s) > 0 && Dz().worth(work, s) === Dz().sealWorth(k, 1, u, s), 'worth = the seal only (no fee in it)');
    const kb = DD.getQuestKind('dor_q_bounty');
    t.near(kb.closeCost(bounty, s, 'void'), 0.5 * Dz().chance(bounty, s) * Dz().worth(bounty, s), 1e-9, 'closeCost(void) = 0.5 × chance × worth');
    t.eq(kb.closeCost(bounty, s, 'expired'), 0, 'no closeCost for anything else');
    // the escort's end value
    post(t, u, 'dor_escort', k, 1);
    const qe = rec('dor_q_escort'), ke = DD.getQuestKind('dor_q_escort');
    t.ok(ke.endValue(qe, s, c, 3, 5) > 0, 'the cleric ending beside the client (a foe within 3) is worth its seal');
    t.eq(ke.endValue(qe, s, c, 2, 7), 0, 'away from the client: 0');
    t.eq(ke.endValue(qe, s, u, 3, 5), 0, 'never him');
    t.eq(ke.endValue(qe, s, k, 3, 5), 0, 'never the client');
    // posting values: the fit, never a stunned ally
    refresh(u);
    const dw = give(u, 'dor_days_work', 1);
    const ctxK = DD.Targeting.buildCtx(u, dw, { x: c.x, y: c.y });
    const vC = Dz().postValue(ctxK);
    A().addStatus(c, 'stun', { turns: 1 }, g);
    const vS = Dz().postValue(DD.Targeting.buildCtx(u, dw, { x: c.x, y: c.y }));
    t.ok(vS < vC, 'a stunned ally is worth less than a ready one (' + vS.toFixed(2) + ' < ' + vC.toFixed(2) + ')');
    A().removeStatus(c, 'stun', { silent: true });
    const pay = DD.Targeting.buildCtx(u, give(u, 'dor_payday'), { x: u.x, y: u.y });
    t.ok(DD.getSkill('dor_payday').autoplayValue(pay) > 15, 'PAYDAY! in round 1 of a normal fight is worth > 15 (' + DD.getSkill('dor_payday').autoplayValue(pay).toFixed(1) + ')');
    t.eq(DD.getSkill('dor_sweeten').autoplayValue(DD.Targeting.buildCtx(u, give(u, 'dor_sweeten', 1), { x: m.x, y: m.y })), 0, 'Sweeten with nothing open on the unit: 0');
    t.ok(DD.getSkill('dor_sweeten').autoplayValue(DD.Targeting.buildCtx(u, give(u, 'dor_sweeten', 1), { x: k.x, y: k.y })) > 0, 'Sweeten beside an open job: > 0');
    // A2 / A3: any holder pursues (QUESTS-GRANTS)
    const probe = grantProbe();
    t.log('quest grants probed: A2 ' + probe.a2 + ', A3 ' + probe.a3);
    if (!probe.a2) t.log('SKIP: A2 (simGain += DD.Quests.gainOf) not live yet: the WANTED pull and the last-AP quota are not asserted');
    else {
      // the knight shoots (slashes) the WANTED foe over another adjacent one when the kill is there
      fight({ heroes: [{ x: 2, y: 3 }, { id: 'test_knight', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 4, y: 5 }], order: [HERO, 'test_knight'] });
      const g1 = foe('test_grunt', 0), g2 = foe('test_grunt', 1);
      g1.hp = 9; g2.hp = 4;
      post(t, Dk(), 'dor_dead_alive', g1, 1);
      DD.Combat.giveTurnTo(hero('test_knight'));
      DD.AutoPlay.takeTurn();
      t.ok(rec('dor_q_bounty').status === 'done', 'A2: the knight finishes the WANTED foe over a weaker one (bounty ' + rec('dor_q_bounty').status + ')');
    }
    if (!probe.a3) t.log('SKIP: A3 (restAt += DD.Quests.endValue) not live yet: the guard\'s end tile is not asserted');
    else {
      fight({ heroes: [{ x: 2, y: 3 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 6, y: 6 }], enemies: [{ id: 'test_grunt', x: 5, y: 3 }], order: [HERO, 'test_cleric', 'test_knight'] });
      post(t, Dk(), 'dor_escort', hero('test_knight'), 1);
      t.ok(DD.AutoPlay.restAt(hero('test_cleric'), 4, 5) > DD.AutoPlay.restAt(hero('test_cleric'), 6, 6), 'A3: the tile beside the client is worth more to a guard');
    }
  });
  T.suite('hero_dorkhai: AutoPlay battles at levels 1 / 3 / 5 (fixture party, items at 5): jobs posted and paid, a fee somewhere, no errors; deterministic', function (t) {
    if (!ready(t)) return;
    const res = battles(t, PLANS);
    const f = Math.max(1, res.fought);
    t.log('uses: ' + JSON.stringify(res.uses) + ' · wins ' + res.wins + '/' + res.fought + ' · posted ' + res.posted + ' (' + (res.posted / f).toFixed(2) + '/fight) · paid ' + res.paid +
      ' (' + (res.paid / f).toFixed(2) + '/fight) · kinds ' + JSON.stringify(res.kinds) + ' · fees ' + res.fees + ' (' + res.feeHp + ' HP)');
    t.eq(res.timeouts, 0, 'no timeouts');
    t.eq(res.problems, 0, 'no warnings or swallowed errors');
    t.ok(res.posted / f >= 2, '≥ 2 jobs posted a fight (' + (res.posted / f).toFixed(2) + ')');
    t.ok(res.paid / f >= 1, '≥ 1 paid a fight (' + (res.paid / f).toFixed(2) + ')');
    t.ok(res.fees > 0, 'an Admin Fee somewhere in the batch (' + res.fees + ')');
    t.ok(res.wins >= Math.ceil(res.fought * 0.5), 'the party mostly wins (' + res.wins + '/' + res.fought + ')');
    const a = battles(t, PLANS.slice(0, 2), 'det'), b = battles(t, PLANS.slice(0, 2), 'det');
    t.eq(JSON.stringify(a.prints), JSON.stringify(b.prints), 'two seeded runs are bit-identical');
  });

  // ---- 20. combos with the cast ---------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: combos with the cast (skip what isn\'t loaded) — Betty eats the poster, Biz\'s robots subcontract, a corgi pays Ellaria, Gus\'s Haste, Valdris\' Forge Weapon stacks, Basanos keeps seals through a transform', function (t) {
    if (!ready(t)) return;
    let ran = 0;
    if (heroLoaded('betty')) {
      ran++;
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'betty', x: 4, y: 4 }, { id: 'test_knight', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 4, y: 5 }] });
      const u = Dk(), b = hero('betty');
      post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
      const lg = logged(/WANTED poster/, function () { A().damage(b, foe('test_grunt'), 99); });
      t.ok(rec('dor_q_bounty').claimant === b.id && lg.join() === 'Betty eats the WANTED poster. Payment stands.', 'Betty\'s kill: paid, and he eats the poster');
      post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
      b.hp = 10;
      const hp0 = b.hp;
      A().damage(hero('test_knight'), foe('test_grunt'), 99);
      t.ok(b.hp > hp0 && recs({ kind: 'dor_q_bounty' }).pop().claimant === hero('test_knight').id, 'Betty\'s leftovers still fire beside a WANTED foe the knight kills');
    }
    if (heroLoaded('biz')) {
      ran++;
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'biz', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
      const u = Dk(), bz = hero('biz');
      const bot = DD.Combat.state.units.filter(function (x) { return x.ownerId === bz.id && active(x); })[0];
      post(t, u, 'dor_pest', bz, 1);
      if (bot) {
        const b = barks(function () { A().addStatus(foe('test_grunt'), 'confused', { turns: 1 }, bot); });
        t.ok(rec('dor_q_pest').status === 'done' && seals(bz) === 1 && seals(bot) === 0, 'a construct\'s Confuse pays Biz');
        t.ok(keysOf(b, u).indexOf('subcontract') >= 0, 'his "subcontract" bark');
      } else t.log('no construct beside Biz in the sandbox');
    }
    if (heroLoaded('ellaria')) {
      ran++;
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'ellaria', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
      const u = Dk(), el = hero('ellaria');
      const pet = DD.Combat.state.units.filter(function (x) { return x.ownerId === el.id; })[0] ||
        DD.Act.summon(el, DD.getHero('ellaria').summons[0], 5, 4, { noFx: true });
      post(t, u, 'dor_dead_alive', foe('test_grunt'), 1);
      if (pet) { A().damage(pet, foe('test_grunt'), 99); t.ok(rec('dor_q_bounty').claimant === el.id && seals(el) === 1, 'a corgi\'s kill pays Ellaria'); }
    }
    if (heroLoaded('valdris')) {
      ran++;
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'valdris', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 5 }] });
      const k = hero('test_knight');
      Dz().addSeals(k, 2, Dk());
      A().addStatus(k, 'val_forged', { stacks: 2, turns: 1 }, hero('valdris'));
      const hp0 = foe('test_grunt').hp;
      DD.Combat._action(function () { DD.Combat.resolveSkill(k, k.basic, { x: 5, y: 4 }, {}); });
      t.eq(hp0 - foe('test_grunt').hp, 9, 'Forge Weapon (+2) stacks with two seals (+2): 5 + 4');
    }
    if (heroLoaded('basanos')) {
      ran++;
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'basanos', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
      const bs = hero('basanos');
      Dz().addSeals(bs, 2, Dk());
      const tr = DD.getSkill('bas_transform') ? 'bas_transform' : null;
      if (tr) { DD.Combat.giveTurnTo(bs); refresh(bs); const sl = A().makeSlot(tr, 1); bs.skills.push(sl); DD.Combat.useSkill(bs, sl, bs.x, bs.y); }
      t.eq(seals(bs), 2, 'Basanos keeps his seals through a transform');
    }
    if (heroLoaded('gus')) {
      ran++;
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'gus', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4 }] });
      const b = barks(function () { post(t, Dk(), 'dor_pest', hero('gus'), 1); });
      t.ok(keysOf(b, Dk()).indexOf('gus_job') >= 0, 'a job for Phat Gus: his gus_job bark');
    }
    if (!ran) t.log('no shipped hero loaded (isolated run): combos skipped');
    function active(x) { return !!x && !x.dead && !x.downed; }
  });

  // ---- 21. the Hjalmar exchanges --------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: the Hjalmar exchanges — only with both active, first speaker then the other, never in a dry run, the hello once at his first turn start (never with Biz), B / B\' / C / D / E / F; the vagueness lint', function (t) {
    if (!ready(t)) return;
    const HJ = Dz().HJ;
    // the lint over every HJ line and every bark of his naming Hjalmar
    const lines = hjLines().concat([].concat.apply([], Object.keys(DD.getHero(HERO).barks).map(function (k) { return DD.getHero(HERO).barks[k]; })).filter(function (l) { return /Hjalmar/.test(l); }));
    t.ok(lines.length >= 40, lines.length + ' lines checked');
    lines.forEach(function (l) {
      t.ok(!VAGUE.test(l), 'vague: ' + l);
      t.eq(properNouns(l).join(), '', 'no proper noun but Dorkhai / Hjalmar / Master: ' + l);
    });
    Object.keys(HJ).forEach(function (k) {
      HJ[k].forEach(function (pair) {
        pair.forEach(function (l) {
          if (l[0] === 'H') {
            t.ok(!/\bMaster\b/.test(l[1]) && !/\b(she|her)\b/i.test(l[1]), 'Hjalmar never says "Master", never she/her: ' + l[1]);
            t.ok(!/\b(sorry|apologi[sz]e)\b/i.test(l[1].replace(/^Sorry\? Never heard of it/, '')), 'Hjalmar is never sorry: ' + l[1]);
          }
          if (l[0] === 'D' || l[0] === 'H') t.ok(l[1].length <= 70, 'bubble ≤ 70: ' + l[1]);
        });
      });
    });
    t.ok(HJ.hello.length >= 3 && HJ.job.length >= 3 && HJ.paid.length >= 3 && HJ.expired.length >= 3 && HJ.down.length >= 3 && HJ.staff.length >= 2 && HJ.client.length >= 1,
      'every moment has its lines');
    if (!heroLoaded('hjalmar')) { t.log('hjalmar.js not loaded: the played exchanges are checked with heroes/hjalmar in the isolate'); return; }
    function arena(extra) {
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'hjalmar', x: 3, y: 4 }, { id: 'test_knight', x: 4, y: 4 }].concat(extra || []), enemies: [{ id: 'test_grunt', x: 5, y: 4 }],
        order: ['test_knight', HERO, 'hjalmar'] });
      return { u: Dk(), hj: hero('hjalmar') };
    }
    // A: the hello at his first turn start, once, never with Biz
    let a = arena();
    let b = barks(function () { DD.Combat.giveTurnTo(a.u); });
    const hello = b.filter(function (x) { return x.text; });
    t.ok(hello.length >= 2 && (hello[0].who === a.u || hello[0].who === a.hj) && hello[1].who !== hello[0].who, 'A: two bubbles, one each, at his first turn start');
    t.ok(HJ.hello.some(function (p) { return p[0][1] === hello[0].text && p[1][1] === hello[1].text; }), 'A: a pair from HJ.hello, in order');
    b = barks(function () { DD.Combat.giveTurnTo(a.hj); DD.Combat.giveTurnTo(a.u); });
    t.eq(b.filter(function (x) { return HJ.hello.some(function (p) { return p[0][1] === x.text; }); }).length, 0, 'A: once a fight');
    if (heroLoaded('biz')) {
      a = arena([{ id: 'biz', x: 1, y: 6 }]);
      b = barks(function () { DD.Combat.giveTurnTo(a.u); });
      t.eq(b.filter(function (x) { return HJ.hello.some(function (p) { return p[0][1] === x.text || p[1][1] === x.text; }); }).length, 0, 'A: skipped with Biz an active hero (one Hjalmar gag per fight start)');
    }
    // B: a job for Hjalmar (replaces post); B': Hjalmar the client
    a = arena();
    DD.Combat.giveTurnTo(a.u);
    b = barks(function () { post(t, a.u, 'dor_days_work', a.hj, 1); });
    t.ok(HJ.job.some(function (p) { return b.some(function (x) { return x.who === a.u && x.text === p[0][1]; }) && b.some(function (x) { return x.who === a.hj && x.text === p[1][1]; }); }), 'B: Dorkhai, then Hjalmar');
    t.ok(keysOf(b, a.u).indexOf('post') < 0, 'B replaces the post bark');
    b = barks(function () { post(t, a.u, 'dor_escort', a.hj, 1); });
    t.ok(b.some(function (x) { return x.who === a.hj && x.text === HJ.client[0][1][1]; }), 'B\': the escort on Hjalmar');
    // C: Hjalmar paid
    b = barks(function () { Q().progress(rec('dor_q_work'), 10, 'test', a.hj); });
    t.ok(HJ.paid.some(function (p) { return b.some(function (x) { return x.text === p[0][1]; }) && b.some(function (x) { return x.text === p[1][1]; }); }), 'C: Hjalmar paid');
    // D: his job comes down; F: the staff rule; E: Dorkhai goes down
    a = arena();
    DD.Combat.giveTurnTo(a.u);
    post(t, a.u, 'dor_pest', a.hj, 1);
    b = barks(function () { DD.Combat.giveTurnTo(a.hj); DD.Combat.giveTurnTo(a.u); });
    t.ok(HJ.expired.some(function (p) { return b.some(function (x) { return x.text === p[0][1]; }); }), 'D: Hjalmar\'s job comes down');
    post(t, a.u, 'dor_dead_alive', foe('test_grunt'), 1);
    b = barks(function () { A().damage(a.u, foe('test_grunt'), 99); });
    t.ok(HJ.staff.some(function (p) { return b.some(function (x) { return x.who === a.hj && x.text === p[0][1]; }); }), 'F: the staff rule, Hjalmar first');
    b = barks(function () { A().damage(null, a.u, 999); });
    t.ok(HJ.down.some(function (p) { return b.some(function (x) { return x.who === a.hj && x.text === p[0][1]; }); }), 'E: Hjalmar\'s line when Dorkhai goes down');
    // never in a dry run, never without both active
    a = arena();
    DD.Combat.giveTurnTo(a.u);
    refresh(a.u);
    b = barks(function () { DD.Combat.preview(a.u, give(a.u, 'dor_days_work', 1), a.hj.x, a.hj.y); });
    t.eq(b.filter(function (x) { return x.text; }).length, 0, 'a preview barks nothing');
    A().damage(null, a.hj, 999);
    b = barks(function () { post(t, a.u, 'dor_escort', a.u, 1); A().damage(a.u, foe('test_grunt'), 99); });
    t.ok(!b.some(function (x) { return x.who === a.hj; }), 'Hjalmar down: nothing from him');
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }] });
    t.eq(Dz().moment(Dk(), 'hello'), false, 'no Hjalmar in the fight: no moment');
  });

  // ---- 22. Priscilla and the other quest-giver ---------------------------------------------------------------------------
  T.suite('hero_dorkhai: Priscilla and the other quest-giver — her sidequest and his job at once (two sections), her down withdraws only his, priscilla_job then her quest_given; never "apprentice" / "my master"', function (t) {
    if (!ready(t)) return;
    const h = DD.getHero(HERO);
    t.ok(h.barks.priscilla_job.every(function (l) { return /Priscilla/.test(l) && !/\bMaster\b/.test(l); }), 'priscilla_job names her; "master" lower-case (hers)');
    t.ok(h.barks.idle.filter(function (l) { return /Priscilla/.test(l); }).length === 1, 'one idle line names her (party-filtered)');
    if (!heroLoaded('priscilla')) { t.log('priscilla.js not loaded: the played beat is checked with heroes/priscilla in the isolate'); return; }
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'priscilla', x: 3, y: 4 }, { id: 'test_knight', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 6, y: 6 }] });
    const s = DD.Combat.state, u = Dk(), p = hero('priscilla');
    const side = Q().holding(s, p.id, 'sidequest');
    t.log('her sidequest records at combat start: ' + side.length);
    const b = barks(function () { post(t, u, 'dor_days_work', p, 1); });
    const order = b.filter(function (x) { return x.text; }).map(function (x) { return (x.who === u ? 'D:' : 'P:') + x.key; });
    t.ok(order[0] === 'D:priscilla_job', 'his priscilla_job first (' + order.join(' ') + ')');
    if (DD.getHero('priscilla').barks.quest_given) t.ok(order.indexOf('P:quest_given') > 0, 'then her quest_given reply (DD.Quests.announce)');
    const rows = Q().rows(s).filter(function (r) { return r.holder === p.id; });
    if (side.length) t.ok(rows.length === 2 && rows[0].group.key !== rows[1].group.key, 'two rows, one in each section');
    A().damage(null, p, 999);
    t.eq(rec('dor_q_work').status, 'withdrawn', 'her down withdraws his job');
    if (side.length) t.eq(side[0].status === 'open' || side[0].status === 'done' || side[0].status === 'failed', true, 'her sidequest is untouched by his rule');
  });

  // ---- 23. sprite and painters -----------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: sprite and painters — every pose at five yaws, the portrait, the board, his marks on a humanoid / custom look / quadruped (shapes only, no Math.random), the four FX painters at every yaw', function (t) {
    if (!ready(t)) return;
    const spec = Dz().DOR_SPRITE;
    if (!DD.Sprites) { t.log('no DD.Sprites'); return; }
    const p0 = DD.problems.length;
    const cv = document.createElement('canvas');
    cv.width = 160; cv.height = 140;
    const ctx = cv.getContext('2d');
    const rnd = Math.random, ov0 = spec.overlay;
    let rnds = 0, inside = false;
    Math.random = function () { if (inside) rnds++; return rnd(); };
    function mine(fn) { return function () { inside = true; try { return fn.apply(this, arguments); } finally { inside = false; } }; }
    spec.overlay = mine(ov0);
    let ovCalls = 0;
    // a copy for the direct draws: the sprite module caches its normalised form per spec object (a patched overlay on the
    // registered spec may never be called once another suite drew him)
    const spy = Object.assign({}, spec, { overlay: mine(function () { ovCalls++; return ov0.apply(this, arguments); }) });
    try {
      const fake = { id: 'dor_fake', defId: HERO, kind: 'hero', statuses: [], items: [], vis: {} };
      ['idle', 'attack', 'cast', 'hurt', 'downed'].forEach(function (pose) {
        [1, -1].forEach(function (fc) {
          [{}, { still: true }, { walk: 0.3 }, { lying: 0.5 }, { lying: 1 }, { poseT: 0.7 }, { blink: true }].forEach(function (o) {
            t.tryRun('pose ' + pose, function () { DD.Sprites.draw(ctx, spy, 80, 120, 2, Object.assign({ pose: pose, t: 1.3, facing: fc, unit: fake }, o)); });
          });
        });
      });
      t.tryRun('portrait', function () { const p = DD.Sprites.portrait(spy, 64); t.ok(!!p && p.width > 0, 'a portrait'); });
      // the board at five yaws with every kind of job open
      fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }, { id: 'test_cleric', x: 3, y: 5 }], enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_web_spinner', x: 5, y: 6 }] });
      post(t, Dk(), 'dor_days_work', hero('test_knight'), 1);
      post(t, Dk(), 'dor_dead_alive', foe('test_web_spinner'), 1);
      post(t, Dk(), 'dor_escort', hero('test_cleric'), 1);
      if (DD.Render && typeof DD.Render.renderTo === 'function') {
        const board = document.createElement('canvas');
        board.width = 320; board.height = 220;
        [0, 90, 180, 270, 37.5].forEach(function (yaw) {
          t.tryRun('board at yaw ' + yaw, function () { DD.Render.renderTo(board, { state: DD.Combat.state, width: 320, height: 220, yaw: yaw }); });
        });
      }
      // his marks painted on three looks at five yaws: shapes only
      if (DD.Sprites.drawUnit && DD.Iso) {
        const k = hero('test_knight');
        const proto = Object.getPrototypeOf(DD.Sprites.painter(ctx));
        const text = proto.text;
        let texts = 0;
        proto.text = function () { texts++; return text.apply(this, arguments); };
        const kb = DD.getQuestKind('dor_q_work'), orig = kb.paintMark;
        let painted = 0;
        kb.paintMark = mine(function () { painted++; return orig.apply(this, arguments); });
        try {
          if (!k.vis && DD.FX.initVis) DD.FX.initVis(k);
          [null, { base: 'quadruped', palette: { skin: '#8a5a2b' } }, { base: 'custom', draw: function (g) { g.circle(0, -12, 10, '#888888'); } }].forEach(function (look) {
            if (look) k.sprite = look; else delete k.sprite;
            [0, 90, 180, 270, 37.5].forEach(function (yaw) { DD.Iso.withYaw(yaw, function () { DD.Sprites.drawUnit(ctx, k, 110, 130, 2, 1.1); }); });
          });
        } finally { proto.text = text; kb.paintMark = orig; delete k.sprite; }
        t.ok(painted >= 15, 'the notice painted on 3 looks × 5 yaws (' + painted + ')');
        t.eq(texts, 0, 'never a g.text call (shapes only; also his overlay)');
      }
      // every mark shape and the four FX painters, directly
      const g = DD.Sprites.painter(ctx);
      ['notice', 'wanted', 'client', 'pennant'].forEach(function (mk) {
        t.tryRun('mark ' + mk, mine(function () { Dz().painters.paintMark(g, 1.2, { mark: mk, color: '#c0392b', at: mk === 'client' ? 'feet' : 'head' }, { x: 0, y: -40, bob: 1, phase: 0.3 }); }));
      });
      const P = Dz().painters;
      ['drawNoticeFlight', 'drawStamp', 'drawSlash', 'drawCameDown'].forEach(function (name) {
        [0, 90, 180, 270, 37.5].forEach(function (yaw) {
          DD.Iso.withYaw(yaw, function () {
            const view = { zoom: 1.5, width: 320, height: 220, local: function (a, b) { return DD.Iso.local(a, b); } };
            [0, 0.25, 0.5, 0.75, 1].forEach(function (p) { t.tryRun(name + ' yaw ' + yaw + ' p ' + p, mine(function () { P[name](ctx, 80, 90, p, view, { heavy: true }); })); });
          });
        });
        t.tryRun(name + ' without a view', function () { P[name](ctx, 80, 90, 0.5, null, {}); });
      });
    } finally { Math.random = rnd; spec.overlay = ov0; }
    t.ok(ovCalls >= 70, 'his overlay really ran for every pose (' + ovCalls + ' calls)');
    t.eq(rnds, 0, 'no Math.random in his painters');
    t.eq(DD.problems.length - p0, 0, 'no DD.safe warning from any of it' + (DD.problems.length > p0 ? ': ' + DD.problems.slice(p0, p0 + 3).join(' | ') : ''));
  });

  // ---- 24. zz sim -------------------------------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: zz balance sim (sim=1 only)', function (t) {
    if (t.param('sim', '0') !== '1') { t.skip('sim=1 only'); return; }
    if (!ready(t) || !DD.Encounter) return;
    const runs = Math.max(1, +t.param('n', 2) || 2);
    const encs = Object.keys(DD.defs.encounters).map(function (k) { return DD.defs.encounters[k]; })
      .filter(function (e) { return !/^(test_|mgt_|mg_)/.test(e.id) && e.kind !== 'boss' && e.act >= 1 && e.act <= 3 && !e.gauntlet && !e.finale; });
    const pool = Object.keys(DD.defs.heroes).filter(function (k) { return k.indexOf('test_') !== 0 && k !== HERO; });
    const rng = DD.RNG('dor-sim:' + t.seed);
    const kinds = {}, uses = {};
    let fights = 0, wins = 0, seals0 = 0, fees = 0, feeHp = 0, payday = 0, sealDmg = 0, dmg = 0, partyDmg = 0;
    function oneFight(enc) {
      const others = pool.length >= 3 ? rng.sample(pool, 3) : ['test_knight', 'test_cleric', 'test_mage'];
      const ids = rng.shuffle([HERO].concat(others));
      const lvl = enc.act === 1 ? 2 : enc.act === 2 ? 3 : 5;
      const party = ids.map(function (id) {
        const h = DD.getHero(id);
        const extra = (h.skillPool || []).filter(function (sid) { return h.startingSkills.indexOf(sid) < 0; });
        const pick = rng.sample(extra, enc.act === 1 ? 1 : 2);
        const sl = Math.min(3, 1 + Math.floor((lvl - 1) / 2));
        return DD.Combat.makeRunHero({ id: id, level: lvl, skills: h.startingSkills.concat(pick).map(function (sid) { return { id: sid, level: sl }; }) });
      });
      const setup = DD.safe('build ' + enc.id, DD.Encounter.build, DD.Encounter, [enc, party, { rng: DD.RNG(rng.int(1, 1e9)), difficulty: 'normal', act: enc.act }]);
      if (!setup || !setup.grid) return;
      DD.Combat.start(setup, { seed: rng.int(1, 1e9), headless: true, difficulty: 'normal', kind: enc.kind });
      A().addRule({ id: 'dor_sim_probe', name: 'probe', silent: true, hooks: {
        onSkillUsed: function (ctx) { if (!A().simulating && ctx.user && ctx.user.defId === HERO && ctx.skill && !ctx.opportunity) uses[ctx.skill.id] = (uses[ctx.skill.id] || 0) + 1; },
      } });
      let res = null;
      const calls = healCalls(function () { res = DD.AutoPlay.runBattle(30); });
      A().removeRule('dor_sim_probe');
      lifts(calls).forEach(function (x) { fees++; feeHp += x.healed || 0; });
      const s = DD.Combat.state, rep = Q().report(s);
      fights++;
      if (res && res.result === 'victory') wins++;
      rep.records.filter(function (r) { return r.owner === HERO; }).forEach(function (r) {
        const k = kinds[r.kind] || (kinds[r.kind] = { posted: 0, done: 0 });
        k.posted++;
        if (r.status === 'done') { k.done++; seals0 += r.extra.seals || 0; }
      });
      payday += rep.tally['dorkhai.payday'] || 0;
      sealDmg += rep.tally['dorkhai.sealDmg'] || 0;
      s.units.filter(function (u) { return u.kind === 'hero'; }).forEach(function (u) {
        const us = s.stats.units[u.id] || {};
        partyDmg += us.dmg || 0;
        if (u.defId === HERO) dmg += us.dmg || 0;
      });
    }
    encs.forEach(function (enc) { for (let i = 0; i < runs; i++) oneFight(enc); });
    const f = Math.max(1, fights);
    Object.keys(kinds).sort().forEach(function (k) { t.log(k + ': posted ' + (kinds[k].posted / f).toFixed(2) + '/fight · paid ' + (100 * kinds[k].done / Math.max(1, kinds[k].posted)).toFixed(0) + '%'); });
    t.log('seals paid ' + (seals0 / f).toFixed(2) + '/fight · seal damage ' + (sealDmg / f).toFixed(1) + ' · fee fires ' + (fees / f).toFixed(2) + ' (' + (feeHp / f).toFixed(1) + ' HP) · PAYDAY! ' + payday);
    t.log('his damage ' + (dmg / f).toFixed(1) + '/fight vs the party\'s ' + (partyDmg / f / 4).toFixed(1) + ' a hero · uses ' + JSON.stringify(uses) + ' · fights ' + fights + ', wins ' + wins);
    t.ok(fights > 0, 'simulated');
  });

  // ---- review (h21:review-dorkhai) -------------------------------------------------------------------------------------
  T.suite('hero_dorkhai: review — a real attack of opportunity carries the seals once; his report() fields never share a name with his tallies (the sim adds them by name); the board stays off his face', function (t) {
    if (!ready(t)) return;
    // the knight with two seals strikes a grunt walking away: Test Slash 5 + 2 (o.flat), never + 4 (doubled) or + 0
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 4, y: 4 }], enemies: [{ id: 'test_grunt', x: 5, y: 4, hpMult: 10 }] });
    const u = Dk(), k = hero('test_knight'), g = foe('test_grunt');
    Dz().addSeals(k, 2, u);
    t.eq(DD.AI.opportunityDmg(k, g, { x: g.x, y: g.y }), 7, 'the AI\'s and the HUD\'s "provokes" number: 5 + 2');
    const hp0 = g.hp;
    let o = null;
    DD.Combat._action(function () { o = A().opportunityAttack(k, g, { x: 6, y: 4 }); });
    t.ok(!!o, 'the attack of opportunity resolves');
    t.eq(hp0 - g.hp, 7, 'it lands 5 + 2: the seals ride on o.flat once');
    // a use that comes down unfinished (cooldown still running): the record says refund 1, the tally counts the early skill
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }], order: [HERO, 'test_knight'] });
    const v = Dk();
    post(t, v, 'dor_escort', hero('test_knight'), 1);
    DD.Combat.giveTurnTo(hero('test_knight'));
    DD.Combat.giveTurnTo(v);
    t.eq(rec('dor_q_escort').status, 'expired', 'the escort came down');
    Dz().addSeals(hero('test_knight'), 1, v);
    const rep = JSON.parse(JSON.stringify(Q().report(DD.Combat.state)));
    const fields = {};
    rep.records.filter(function (r) { return r.owner === HERO; }).forEach(function (r) { Object.keys(r.extra || {}).forEach(function (k2) { fields[k2] = 1; }); });
    const tallies = Object.keys(rep.tally).filter(function (k2) { return k2.indexOf(HERO + '.') === 0; }).map(function (k2) { return k2.slice(HERO.length + 1); });
    t.ok(fields.refund && tallies.length > 0, 'both carried (fields ' + Object.keys(fields).join() + ' · tallies ' + tallies.join() + ')');
    t.eq(tallies.filter(function (k2) { return fields[k2]; }).join(), '', 'no tally shares a name with a report() field (the "== quests extras" line would add them)');
    // the notice board on his back never covers his head (the overlay paints over the body: at head height it hid his face)
    if (!DD.Sprites || !DD.Sprites.draw) return;
    // a copy of the spec: the sprite module caches its normalised form per spec object, so a patched overlay on the
    // registered one may never be called
    const ov = Dz().DOR_SPRITE.overlay, cv = document.createElement('canvas');
    cv.width = 120; cv.height = 120;
    let board = null, H = null;
    const spec = Object.assign({}, Dz().DOR_SPRITE, { overlay: function (g) {
      H = g.head;
      const rect = g.rect;
      g.rect = function (x, y, w, h, fill) { if (fill === '#b98a55' && !board) board = { x: x, y: y, w: w, h: h }; return rect.apply(this, arguments); };
      try { return ov.apply(this, arguments); } finally { g.rect = rect; }
    } });
    DD.Sprites.draw(cv.getContext('2d'), spec, 60, 110, 2, { pose: 'idle', t: 1, facing: 1, still: true });
    const nx = board && H ? Math.max(board.x, Math.min(H.x, board.x + board.w)) : 0, ny = board && H ? Math.max(board.y, Math.min(H.y, board.y + board.h)) : 0;
    const gap = board && H ? Math.hypot(nx - H.x, ny - H.y) / H.r : 0;
    t.ok(board && H && gap >= 0.8, 'the cork board stays off his face: its nearest corner is ' + gap.toFixed(2) + ' head radii from the head\'s centre (≥ 0.8)');
  });

  // Invariants over AutoPlay battles with the real cast (the reviewer's harness, kept): every job of his is down after his
  // turn start, every holder an ally hero (never a summon), every bounty on a non-boss non-minion foe, every client a hero,
  // no orphan mark and no record without its mark at any turn start, seals only on ally heroes, the fee only on him, no
  // state.rng draw from a post, nothing open after the fight, no warning. Parties whose heroes aren't loaded are skipped.
  T.suite('hero_dorkhai: review — invariants over AutoPlay battles with the real cast (Hjalmar, Priscilla, Betty, Gus, Biz, Ellaria, a no-healer party)', function (t) {
    if (!ready(t) || !DD.Encounter) return;
    const PARTIES = [['dorkhai', 'hjalmar', 'kiri', 'betty'], ['dorkhai', 'priscilla', 'gus', 'betty'], ['dorkhai', 'biz', 'ellaria', 'hjalmar'],
      ['dorkhai', 'slate', 'corelos', 'marwyn'], ['dorkhai', 'test_knight', 'test_cleric', 'test_mage']];
    const ENCS = ['a1_goblin_ambush', 'a1_mimic_hoard', 'a3_tax_season', 'boss_rat_king', 'test_a1_normal', 'test_a2_elite'];
    const hdef = DD.getHero(HERO), ots = hdef.passive.hooks.onTurnStart, start0 = Q().start, bark0 = A().bark, execs = {};
    const bad = [], agg = { fights: 0, posts: 0, paid: 0, fees: 0, hj: 0, helloBiz: 0, kinds: {} };
    let biz = false;
    function note(msg) { if (bad.indexOf(msg) < 0) bad.push(msg); }
    hdef.passive.hooks.onTurnStart = function (u) {
      const r = ots.apply(this, arguments), s = DD.Combat.state;
      if (!A().simulating && u && u.defId === HERO && s && Q().list(s, { giverId: u.id, open: true }).length) note('a job of his still open after his turn start');
      return r;
    };
    Q().start = function (s) {
      const q = start0.apply(this, arguments);
      if (q && !A().simulating && q.source === 'job') {
        agg.posts++;
        agg.kinds[q.kind] = (agg.kinds[q.kind] || 0) + 1;
        const h = q.holder != null ? Q().unit(s, q.holder) : null, sub = q.subject != null ? Q().unit(s, q.subject) : null;
        if (h && (h.kind !== 'hero' || h.side !== 'hero' || h.defId === HERO)) note('a holder that is not an ally hero: ' + h.defId);
        if (q.kind === 'dor_q_bounty' && (!sub || sub.side !== 'enemy' || A().isBoss(sub) || sub.tier === 'minion')) note('a bounty on ' + (sub && sub.defId));
        if (q.kind === 'dor_q_escort' && (!sub || sub.kind !== 'hero')) note('an escort client that is not a hero: ' + (sub && sub.defId));
      }
      return q;
    };
    JOBS.concat(['dor_sweeten', 'dor_payday']).forEach(function (id) {
      const d = DD.getSkill(id);
      execs[id] = d.execute;
      d.execute = function () {
        const s = DD.Combat.state, r0 = JSON.stringify(s.rng.getState());
        const r = execs[id].apply(this, arguments);
        if (JSON.stringify(s.rng.getState()) !== r0) note('state.rng moved by ' + id);
        return r;
      };
    });
    const HELLO = {};
    Dz().HJ.hello.forEach(function (p) { p.forEach(function (l) { HELLO[l[1]] = 1; }); });
    A().bark = function (who, key) {
      const r = bark0.apply(this, arguments);
      if (r && who && who.defId === 'hjalmar' && !/^[a-z_]+$/.test(String(key))) { agg.hj++; if (biz && HELLO[r]) agg.helloBiz++; }
      return r;
    };
    const rule = { id: 'dor_review_probe', name: 'Review probe', silent: true, hooks: {
      onTurnStart: function () {
        const s = DD.Combat.state;
        if (A().simulating || !s) return;
        s.units.forEach(function (x) {
          (x.statuses || []).forEach(function (si) {
            if (si.id === 'dor_seal' && (x.kind !== 'hero' || x.side !== 'hero' || !(si.stacks >= 1 && si.stacks <= 4))) note('a seal on ' + x.defId + ' ×' + si.stacks);
            if (['dor_job', 'dor_wanted', 'dor_escort'].indexOf(si.id) >= 0) {
              const q = si.data && Q().byUid(s, si.data.uid);
              if (!q || q.status !== 'open') note('an orphan ' + si.id + ' on ' + x.defId);
            }
          });
        });
        Q().list(s, { owner: HERO, open: true }).forEach(function (q) {
          const on = Q().unit(s, q.holder != null ? q.holder : q.subject);
          const sid = q.kind === 'dor_q_bounty' ? 'dor_wanted' : q.kind === 'dor_q_escort' ? 'dor_escort' : 'dor_job';
          if (!on || !A().hasStatus(on, sid)) note('an open ' + q.kind + ' without its mark');
        });
      },
    } };
    let n = 0;
    try {
      PARTIES.forEach(function (ids) {
        if (ids.some(function (id) { return !DD.getHero(id); })) { t.log('skipped (not loaded): ' + ids.join()); return; }
        ENCS.forEach(function (eid, ei) {
          const enc = DD.getEncounter(eid);
          if (!enc || (/^test_/.test(eid) !== /^test_/.test(ids[1]))) return;
          const lvl = enc.act === 1 ? 2 : 5, sl = enc.act === 1 ? 1 : 3, pool = ['dor_escort', 'dor_pest', 'dor_briefing', 'dor_sweeten', 'dor_old_habits', 'dor_fired'];
          const party = ids.map(function (id) {
            const sk = id === HERO ? ['dor_dead_alive', 'dor_days_work', pool[(ei + n) % pool.length]] : DD.getHero(id).startingSkills.slice();
            return DD.Combat.makeRunHero({ id: id, level: lvl, skills: sk.map(function (x) { return { id: x, level: sl }; }),
              items: id === HERO && enc.act > 1 ? [['dor_guild_coat', 'dor_good_pen', 'dor_grandfather'][n % 3]] : [] });
          });
          n++;
          DD.Combat.start(DD.Encounter.build(enc, party, { rng: DD.RNG('dor-review-' + n), difficulty: 'normal', act: enc.act }), { seed: 91300 + n, headless: true, difficulty: 'normal', kind: enc.kind });
          A().addRule(rule);
          biz = ids.indexOf('biz') >= 0;
          const p0 = DD.problems.length;
          let r = null;
          const calls = healCalls(function () { t.tryRun(eid + ' · ' + ids.join(), function () { r = DD.AutoPlay.runBattle(30); }); });
          const s = DD.Combat.state;
          if (DD.problems.length > p0) note('warnings: ' + DD.problems.slice(p0, p0 + 2).join(' | '));
          const feeRounds = {};
          calls.forEach(function (c) {
            if (c.sim) return;
            if (c.via === 'lift:dorkhai') {
              agg.fees++;
              if (c.src !== c.target || c.target.defId !== HERO) note('an Admin Fee on someone else');
              if (c.healed > 0 && feeRounds[c.round]) note('two Admin Fees in one round');
              if (c.healed > 0) feeRounds[c.round] = 1;
            } else if (c.src && c.src.defId === HERO) note('he healed through ' + c.via);
          });
          Q().list(s, { owner: HERO }).forEach(function (q) {
            if (q.status === 'open') note('open after the fight: ' + q.kind);
            if (q.status === 'done') agg.paid++;
          });
          agg.fights++;
          t.log(eid + ' [' + ids.join() + '] ' + (r ? r.result + ' in ' + r.rounds : '-') + ' · ' + Q().list(s, { owner: HERO }).map(function (q) { return q.kind.slice(6) + ':' + q.status; }).join(' '));
        });
      });
    } finally {
      hdef.passive.hooks.onTurnStart = ots; Q().start = start0; A().bark = bark0;
      Object.keys(execs).forEach(function (id) { DD.getSkill(id).execute = execs[id]; });
    }
    t.log(JSON.stringify(agg));
    bad.forEach(function (b) { t.log('BROKEN: ' + b); });
    t.ok(agg.fights >= 2 && agg.posts >= agg.fights, agg.fights + ' battles, ' + agg.posts + ' jobs posted');
    t.ok(agg.paid > 0 && agg.fees > 0, agg.paid + ' paid, ' + agg.fees + ' Admin Fees');
    t.eq(agg.helloBiz, 0, 'no hello with Biz in the fight');
    t.eq(bad.length, 0, 'no invariant broken');
  });
  T.suite('hero_dorkhai: QA fixes (h21) — Undo gives back the standing-still bonus, the Admin Fee waits for a real heal, a paid row keeps its tier, the log names the job, the texts', function (t) {
    if (!ready(t)) return;
    fight({ heroes: [{ x: 2, y: 4 }], enemies: [{ id: 'test_grunt', x: 6, y: 4, hpMult: 10 }] });
    let u = Dk();
    DD.Combat.move(u, 3, 4);
    t.eq(Dz().peek(u).movedTurn, DD.Combat.state.turn, 'a walk: he has moved');
    t.ok(DD.Combat.canUndo() && DD.Combat.undo() && u.x === 2, 'Undo takes the walk back');
    t.ok(Dz().peek(u).movedTurn !== DD.Combat.state.turn, 'and the standing-still bonus comes back with it');
    DD.Combat.move(u, 3, 4);
    t.eq(Dz().peek(u).movedTurn, DD.Combat.state.turn, 'a walk after the undo: moved again');
    // the Admin Fee: a payout at full HP does not use up the round's chance
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }] });
    u = Dk();
    t.eq(Dz().adminFee(u), 0, 'full HP: the fee heals nothing');
    u.hp = u.maxHp - 6;
    t.ok(Dz().adminFee(u) > 0, 'the same round, hurt: the fee still pays');
    t.eq(Dz().adminFee(u), 0, 'and only once a round');
    // a paid row keeps the tier it was paid at; the pay log names the job; A Day's Work names him, not the ally
    fight({ heroes: [{ x: 2, y: 4 }, { id: 'test_knight', x: 3, y: 4 }, { id: 'test_cleric', x: 2, y: 5 }], enemies: [{ id: 'test_grunt', x: 7, y: 4 }] });
    u = Dk();
    const k = hero('test_knight'), g = foe('test_grunt');
    const work = logged(/gives .* a day's work/, function () { post(t, u, 'dor_days_work', k, 1); });
    t.ok(work.length === 1 && /before Master Dorkhai's next turn\.$/.test(work[0]) && !/before his/.test(work[0]), 'A Day\'s Work: "before Master Dorkhai\'s next turn" (' + work[0] + ')');
    post(t, u, 'dor_dead_alive', g, 1);
    const pay = logged(/delivers/, function () { Q().complete(rec('dor_q_bounty'), k, 'test'); });
    t.ok(pay.length === 1 && /delivers: WANTED: Test Grunt\. PAID/.test(pay[0]), 'the pay log names the foe (' + pay[0] + ')');
    const kd = DD.getQuestKind('dor_q_bounty'), done = rec('dor_q_bounty');
    t.eq(done.data.tier, 'Copper', 'the tier is stored at pay time');
    Dz().addSeals(k, 2, u);
    t.eq(kd.row(done, DD.Combat.state).progress, '✅ PAID (Copper)', 'later seals do not change a paid row');
    t.ok(kd.tip(rec('dor_q_work') || done, DD.Combat.state).some(function (l) { return /^Pays 1 Guild Seal \(\+\d damage on each of that ally's skill hits per seal\)\.$/.test(l); }), 'the tooltip says what a seal does');
    // the Hjalmar lines stay vague: no stamp
    t.ok(!/stamp/i.test(JSON.stringify(Dz().HJ) + JSON.stringify(DD.getHero(HERO).barks.idle)), 'no invented stamp in the Hjalmar lines');
  });
})();
