/* Dungeons and Degenerates — tests/quests_tests.js
 * Suites "quests: …" for DD.Quests, the one quest piece (js/engine/quests.js; spec .tmp/h21/addendum-quests.md §15.1,
 * suites 1-12). Runs without either hero file: every suite registers its own test kinds (qst_t_*, owner 'test') and a
 * test reward status, and deletes them when it ends, so no other suite ever sees them. Fights are tests/fixtures.js
 * sandboxes. Run: tools/test.sh "suite=quests:&isolate=quests" (keep the colon).
 */
(function () {
  'use strict';
  const DD = window.DD;
  const T = window.DD_TEST;
  if (!DD || !T) return;

  function S() { return DD.Combat.state; }
  function A() { return DD.Act; }
  function Q() { return DD.Quests; }
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function unitOf(defId, n) { return S().units.filter(function (u) { return u.defId === defId && !u.dead; })[n || 0] || null; }
  function H(id, x, y, extra) { return Object.assign({ id: id, x: x, y: y, level: 3 }, extra || {}); }
  function E(x, y, id) { return { id: id || 'test_grunt', x: x, y: y }; }
  function slotOf(u, id) { return DD.Combat.slotsOf(u).filter(function (sl) { return sl.id === id; })[0]; }
  function manhattan(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function logTexts(s) { return s.log.map(function (e) { return e && e.text !== undefined ? e.text : String(e); }); }
  const PRONOUN = /\b(he|she|him|her|his|hers|they|them|their)\b/i;

  /** A quiet sandbox: never ends by itself, enemies never act on their own, heroes first. */
  function arena(cfg) {
    DD.Combat.sandbox(Object.assign({
      w: 9, h: 7, seed: 'quests-tests', noPlan: true, enemyAi: false, theme: 'cellar', cameo: false,
      objective: { type: 'custom', text: 'Quest test' }, encounter: { id: 'qst_arena', checkObjective: function () { return null; } },
      heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3)], enemies: [E(6, 1), E(6, 3)],
    }, cfg || {}));
    return S();
  }

  // ---- suite-local test kinds and the test reward status --------------------------------------------------------------
  const STAR = 'qst_t_star';
  function starDef() {
    return { id: STAR, name: 'Test Star', type: 'buff', icon: '⭐', color: '#ffd34d', quest: 'reward', decay: 'never', defaultTurns: -1,
      stacking: 'none', desc: function () { return 'A test reward.'; } };
  }
  function give(u) { if (u && !u.dead && !u.downed) A().addStatus(u, STAR, { turns: -1, silent: true }); }
  function activeFoes(s, defId) {
    return s.units.filter(function (u) { return u.side === 'enemy' && !u.dead && !u.downed && (!defId || u.defId === defId); });
  }
  /** "Kill N <target>": progress on a qualifying death (anyone's kill), the star for its holder, marks on targets. */
  function killKind(extra) {
    return Object.assign({
      id: 'qst_t_kill', owner: 'test', source: 'sidequest', name: 'Test Corpses', icon: '⚰️', keep: true,
      group: function (q) { return { key: 'tk:' + q.holder, title: 'Test sidequest', sub: 'from the test master', icon: '📜' }; },
      hooks: {
        onAnyDeath: function (q, s, dead) {
          if (dead && dead.side === 'enemy' && (!q.data.target || dead.defId === q.data.target)) Q().progress(q, 1, 'kill', q.holder);
        },
      },
      onDone: function (q, s, u) { give(u); },
      stuck: function (q, s) { return activeFoes(s, q.data.target).length < q.need - q.have; },
      marks: function (q, s) { return activeFoes(s, q.data.target).map(function (u) { return { unitId: u.id, mark: 'jar', color: '#4f5bd5' }; }); },
      potential: function (q) { return num(q.data.pot); },
      worth: function () { return 12; },
      endValue: function (q, s, u, x, y) { return u.id === q.holder && x === 0 && y === 0 ? 2 : 0; },
      report: function (q) { return { lost: num(q.data.lost), junk: 'not a number' }; },
    }, extra || {});
  }
  /** A personal job: N damage to foes by the holder (or its summons) before the deadline. */
  function workKind(extra) {
    return Object.assign({
      id: 'qst_t_work', owner: 'test', source: 'job', name: 'Test Work', icon: '🧰',
      group: function (q) { return { key: 'tw:' + q.giverId, title: 'Test jobs', sub: 'due at the next test turn', icon: '📌' }; },
      hooks: {
        onTakeDamage: function (q, s, d) {
          const src = d.credit || d.source;
          const o = src ? Q().ownerOf(src, s) : null;
          if (o && o.id === q.holder && d.target && d.target.side === 'enemy' && d.dealt > 0) Q().progress(q, d.dealt, 'hit', src);
        },
      },
      onDone: function (q, s, u) { give(u); },
      worth: function () { return 6; },
      closeCost: function (q, s, status) { return status === 'void' ? 5 : 0; },
      endValue: function () { return 3; },
    }, extra || {});
  }
  /** A public notice: any ally ending its turn next to the client claims it. */
  function standKind(extra) {
    return Object.assign({
      id: 'qst_t_stand', owner: 'test', source: 'job', public: true, name: 'Test Escort', icon: '🚩',
      group: function (q) { return { key: 'tw:' + q.giverId, title: 'Test jobs', sub: 'due at the next test turn', icon: '📌' }; },
      hooks: {
        onTurnEnd: function (q, s, u) {
          const c = Q().unit(s, q.subject);
          if (c && u && u.side === 'hero' && u.id !== c.id && manhattan(u, c) === 1) Q().complete(q, u, 'stood');
        },
      },
      onDone: function (q, s, u) { give(u); },
      marks: function (q) { return [{ unitId: q.subject, mark: 'client', color: '#d8b25a', at: 'feet' }]; },
      endValue: function (q, s, u, x, y) {
        const c = Q().unit(s, q.subject);
        return c && u.id !== c.id && Math.abs(x - c.x) + Math.abs(y - c.y) === 1 ? 3 : 0;
      },
    }, extra || {});
  }
  const OWNED = [];
  /** Register the suite's kinds (and the star), run fn, always delete them again. */
  function withKinds(defs, fn) {
    const made = [];
    let star = false;
    try {
      if (!DD.getStatus(STAR)) { DD.registerStatus(starDef()); star = true; }
      defs.forEach(function (d) { made.push(d.id); DD.registerQuestKind(d); });
      return fn();
    } finally {
      made.forEach(function (id) { delete DD.defs.questKinds[id]; });
      if (star) delete DD.defs.statuses[STAR];
      OWNED.length = 0;
    }
  }
  /** Count logic and cosmetic RNG draws while fn runs. */
  function draws(s, fn) {
    const n = { logic: 0, cosmetic: 0 };
    const next = s.rng.next, fork = s.rng.fork, cos = DD.rng.next;
    s.rng.next = function () { n.logic++; return next.apply(this, arguments); };
    s.rng.fork = function () { n.logic++; return fork.apply(this, arguments); };
    DD.rng.next = function () { n.cosmetic++; return cos.apply(this, arguments); };
    try { fn(); } finally { s.rng.next = next; s.rng.fork = fork; DD.rng.next = cos; }
    return n;
  }
  /** Count the quest events emitted while fn runs: { start, progress, done, closed }. */
  function events(fn) {
    const n = { start: 0, progress: 0, done: 0, closed: 0, closedAs: [] };
    const offs = ['start', 'progress', 'done', 'closed'].map(function (e) {
      return DD.Events.on('quest:' + e, function (d) { n[e]++; if (e === 'closed') n.closedAs.push(d && d.status); });
    });
    try { fn(); } finally { offs.forEach(function (off) { off(); }); }
    return n;
  }
  /** Remove (and count) the problems matching re since index p0, so an expected warning never fails the suite. */
  function takeProblems(p0, re) {
    let n = 0;
    for (let i = DD.problems.length - 1; i >= p0; i--) if (re.test(DD.problems[i])) { DD.problems.splice(i, 1); n++; }
    return n;
  }
  function snapshot(s) {
    return JSON.stringify({
      q: s.data.quests, rules: s.rules.map(function (r) { return r.id + '|' + r.name + '|' + r.desc; }),
      units: s.units.map(function (u) { return [u.id, u.hp, u.dead, u.downed, u.statuses.map(function (x) { return x.id + ':' + x.stacks; })]; }),
      stats: s.stats, mut: s.mutations, log: s.log.length, round: s.round,
    });
  }

  // ---- 1. registry -------------------------------------------------------------------------------------------------
  T.suite('quests: registry - registerQuestKind defaults and required fields, the real DD.Quests replaces the stand-in, every registered kind is valid', function (t) {
    t.ok(Q() && Q().stub === false, 'js/engine/quests.js assigned the real DD.Quests (stub false)');
    ['start', 'announce', 'progress', 'complete', 'close', 'closeAll', 'list', 'holding', 'pinnedOn', 'byUid', 'anyOpen', 'unit',
      'ownerOf', 'roundsLeft', 'rows', 'rowOf', 'marksOf', 'diff', 'gainOf', 'endValue', 'tally', 'report', 'kind', 'registerKind', 'drawMarks']
      .forEach(function (c) { t.ok(typeof Q()[c] === 'function', 'DD.Quests.' + c + '()'); });
    t.eq(Q().ROUNDS.normal + '/' + Q().ROUNDS.elite + '/' + Q().ROUNDS.boss, '5.5/7/9.5', 'ROUNDS 5.5 / 7 / 9.5 (BAL\'s knob)');
    t.eq(Q().STATUSES.join(), 'open,done,failed,expired,void,withdrawn,over', 'STATUSES');
    t.eq(Q().HOOKS.join(), 'onAnyDeath,onTakeDamage,onHealed,onStatusApplied,onStatusRemoved,onDowned,onTurnStart,onTurnEnd,onSkillUsed,onRoundStart', 'HOOKS (the ten dispatched hooks)');
    const p0 = DD.problems.length;
    withKinds([], function () {
      try {
        const k = DD.registerQuestKind({ id: 'qst_t_plain', owner: 'test', source: 'job', name: 'Plain' });
        t.ok(k.icon === '📜' && k.public === false && k.keep === false && k.hooks && !Object.keys(k.hooks).length, 'defaults: 📜, not public, not kept, no hooks');
        t.ok(DD.getQuestKind('qst_t_plain') === k && Q().kind('qst_t_plain') === k, 'DD.getQuestKind and DD.Quests.kind find it');
        t.eq(DD.problems.length, p0, 'no warning for a valid kind');
        DD.registerQuestKind({ id: 'qst_t_plain', owner: 'test', source: 'job', name: 'Plain again' });
        t.eq(takeProblems(p0, /duplicate id "qst_t_plain"/), 1, 'a duplicate id warns');
        DD.registerQuestKind({ id: 'qst_t_bad', icon: '?' });
        t.eq(takeProblems(p0, /qst_t_bad" is missing required field "(owner|source|name)"/), 3, 'owner, source and name are required (a warning each)');
        const fb = Q().registerKind({ id: 'qst_t_fallback', owner: 'test', source: 'sidequest', name: 'Fallback' });
        t.ok(DD.defs.questKinds.qst_t_fallback === fb && fb.icon === '📜', 'registerKind (the Q0 fallback) writes the same map with the defaults');
        t.eq(Q().kind('qst_t_no_such_kind'), null, 'an unknown kind → null');
      } finally {
        ['qst_t_plain', 'qst_t_bad', 'qst_t_fallback'].forEach(function (id) { delete DD.defs.questKinds[id]; });
      }
    });
    // every REAL registered kind (the heroes' kits): §3's static checks
    const allowed = Q().HOOKS.concat(['onObjectDestroyed']);
    const FNS = ['group', 'row', 'tip', 'onStart', 'onDone', 'onClose', 'onFightEnd', 'stuck', 'potential', 'worth', 'closeCost', 'endValue', 'marks', 'paintMark', 'report'];
    const real = Object.keys(DD.defs.questKinds).filter(function (id) { return !/^qst_t_/.test(id); });
    real.forEach(function (id) {
      const k = DD.defs.questKinds[id];
      t.ok(!!DD.getHero(k.owner), id + ': owner "' + k.owner + '" is a registered hero');
      t.ok(k.source === 'sidequest' || k.source === 'job', id + ': source is sidequest or job');
      t.ok(typeof k.name === 'function' || (typeof k.name === 'string' && k.name.length > 0 && k.name.length <= 30), id + ': a name of 1-30 characters (or a function)');
      const bad = Object.keys(k.hooks || {}).filter(function (h) { return allowed.indexOf(h) < 0 || typeof k.hooks[h] !== 'function'; });
      t.eq(bad.join(), '', id + ': every hook is a dispatched hook and a function');
      const notFn = FNS.filter(function (f) { return k[f] !== undefined && typeof k[f] !== 'function'; });
      t.eq(notFn.join(), '', id + ': every kind function is a function');
    });
    t.log(real.length + ' real quest kinds registered (' + (real.join(', ') || 'none yet') + ')');
  });

  // ---- 2. start ------------------------------------------------------------------------------------------------------
  T.suite('quests: start - uids from the state, the record, the silent qst_board rule once, onStart, the overlay, quest:start real only, no RNG', function (t) {
    let started = 0;
    withKinds([killKind({ onStart: function (q) { started++; q.data.began = true; } }), workKind(), standKind()], function () {
      const s = arena({ heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3), H('test_cleric', 1, 5)] });
      const k = unitOf('test_knight'), m = unitOf('test_mage'), c = unitOf('test_cleric');
      const log0 = s.log.length;
      t.ok(!s.data.quests && !s.rules.some(function (r) { return r.id === 'qst_board'; }), 'before any start: no quest root, no rule');
      t.ok(!Q().anyOpen(s) && Q().list(s).length === 0 && Q().rows(s).length === 0, 'anyOpen false, nothing listed');
      let q1, q2, q3;
      const ev = events(function () {
        const n = draws(s, function () {
          q1 = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 2, data: { target: 'test_grunt' } });
          q2 = Q().start(s, { kind: 'qst_t_work', holder: m.id, giverId: k.id, need: 10, pay: 2 });
          q3 = Q().start(s, { kind: 'qst_t_stand', holder: m, subject: c, giverId: k.id });
        });
        t.eq(n.logic + '/' + n.cosmetic, '0/0', 'no state.rng and no DD.rng draw in start');
      });
      t.ok(q1 && q1.uid === 'q1' && q2.uid === 'q2' && q3.uid === 'q3' && s.data.quests.seq === 3, 'uids q1, q2, q3 from the state\'s counter');
      t.eq(JSON.stringify([q1.kind, q1.source, q1.giverId, q1.holder, q1.subject, q1.name, q1.icon, q1.need, q1.have, q1.pay, q1.status, q1.stuck, q1.claimant, q1.round0, q1.doneRound, q1.closedRound, q1.how]),
        JSON.stringify(['qst_t_kill', 'sidequest', null, k.id, null, 'Test Corpses', '⚰️', 2, 0, 1, 'open', false, null, s.round, null, null, null]), 'the record\'s fields (source from the kind, name / icon resolved)');
      t.ok(q1.data.target === 'test_grunt' && q1.data.began === true, 'data kept; onStart ran on the record');
      t.eq(started, 1, 'onStart ran once');
      t.ok(q2.source === 'job' && q2.giverId === k.id && q2.holder === m.id && q2.pay === 2 && q2.need === 10, 'a given job: source job, giverId, pay');
      t.ok(q3.holder === null && q3.subject === c.id, 'a public notice: holder null (any ally may claim), subject the client');
      const rules = s.rules.filter(function (r) { return r.id === 'qst_board'; });
      t.eq(rules.length, 1, 'one qst_board rule for three starts');
      const r = rules[0];
      t.ok(r.silent === true && r.tracker === true && r.turns === -1 && r.icon === '📋', 'silent, tracker, permanent');
      t.ok(typeof r.name === 'string' && typeof r.desc === 'string', 'string name and desc (the chip shows strings only)');
      t.eq(r.name, '📋 Quests (3 open)', 'the chip\'s live name');
      t.eq(r.desc.split('\n').length, Q().rows(s).length, 'one desc line per tracker row');
      t.ok(!logTexts(s).slice(log0).some(function (l) { return /New rule/.test(l); }), 'no "New rule" log line');
      t.eq(ev.start, 3, 'quest:start once per record');
      const grunts = activeFoes(s, 'test_grunt');
      t.ok(grunts.length === 2 && grunts.every(function (g) { return (g.overlays || []).filter(function (o) { return o && o.id === 'qst_marks'; }).length === 1; }), 'the qst_marks overlay on every marked unit, once');
      t.ok((c.overlays || []).some(function (o) { return o.id === 'qst_marks'; }), '...and on the escort client');
      t.ok(!(k.overlays || []).length, 'no overlay on an unmarked unit');
      // defaults and the placeholder
      const q4 = Q().start(s, { kind: 'qst_t_work', holder: k, giverId: m.id });
      t.ok(q4.need === 1 && q4.pay === 1, 'need and pay default to 1');
      const q0 = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 0, name: 'Nothing today', icon: '📜' });
      t.ok(q0.name === 'Nothing today' && q0.icon === '📜', 'a given name / icon wins');
      t.ok(!Q().progress(q0, 5) && q0.status === 'open', 'a need-0 record is a placeholder that never completes');
      // in a dry run: the record exists on the copy only, no event
      const seq = s.data.quests.seq;
      let simQ = null;
      const ev2 = events(function () { DD.Targeting.simulate(function (sim) { simQ = Q().start(sim, { kind: 'qst_t_kill', holder: k.id, need: 1 }); }); });
      t.ok(simQ && simQ.uid === 'q' + (seq + 1), 'a dry run\'s record gets the uid the real one would');
      t.ok(s.data.quests.seq === seq && !Q().byUid(s, simQ.uid), 'the real state never sees it');
      t.eq(ev2.start, 0, 'no quest:start in a simulation');
      // an unknown kind
      const p0 = DD.problems.length;
      t.eq(Q().start(s, { kind: 'qst_t_nope', holder: k }), null, 'an unknown kind → null');
      t.eq(takeProblems(p0, /unknown quest kind "qst_t_nope"/), 1, '...with a warning');
      t.eq(JSON.stringify(JSON.parse(JSON.stringify(s.data.quests))), JSON.stringify(s.data.quests), 'state.data.quests is plain data (JSON round trip)');
    });
  });

  // ---- 3. progress / complete / close ----------------------------------------------------------------------------------
  T.suite('quests: progress, complete and close - clamping, completion once (status first), the claimant\'s owner, every close, closeAll, events real only, announce', function (t) {
    const seen = [];
    let reentry = null;
    const closes = [];
    withKinds([
      killKind({ onDone: function (q, s, u) { seen.push(q.status + ':' + (u && u.id)); reentry = Q().complete(q, u, 'again'); give(u); },
        onClose: function (q, s, status) { closes.push(q.uid + ':' + status); } }),
      workKind(), standKind(),
    ], function () {
      const s = arena({ heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3), H('test_summoner', 1, 5)] });
      const k = unitOf('test_knight'), m = unitOf('test_mage'), sm = unitOf('test_summoner');
      const q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 3 });
      t.ok(!Q().progress(q, -5) && q.have === 0, 'progress clamps at 0');
      let ev = events(function () {
        t.ok(!Q().progress(q, 2, 'kill') && q.have === 2 && q.status === 'open', '2/3: still open');
        t.ok(Q().progress(q, 1, 'kill') === true, 'reaching the need completes (progress returns true)');
      });
      t.ok(q.status === 'done' && q.claimant === k.id && q.doneRound === s.round && q.how === 'kill', 'done: claimant (the holder by default), doneRound, how');
      t.eq(seen.join(), 'done:' + k.id, 'onDone ran once, AFTER the status was set (it saw "done")');
      t.eq(reentry, false, 'a re-entrant complete from inside onDone returns false');
      t.ok(A().hasStatus(k, STAR), 'the kind\'s reward landed');
      t.ok(ev.progress === 2 && ev.done === 1, 'quest:progress per call, quest:done once');
      t.ok(!Q().complete(q, k) && !Q().progress(q, 1) && q.have === 3 && !Q().close(q, 'failed') && q.status === 'done', 'a closed record is inert (complete / progress / close → false)');
      // a summon's completion pays its owner
      const hound = A().summon(sm, 'test_hound', 2, 5, { noFx: true, silent: true }) || s.units.filter(function (u) { return u.kind === 'summon' && u.ownerId === sm.id; })[0];
      t.ok(!!hound && hound.ownerId === sm.id, 'premise: a summon with an owner');
      const pub = Q().start(s, { kind: 'qst_t_stand', subject: m, giverId: k.id });
      t.ok(Q().complete(pub, hound, 'stood') && pub.claimant === sm.id, 'a summon claims for its owner (ownerOf)');
      t.ok(A().hasStatus(sm, STAR) && !A().hasStatus(hound, STAR), 'the owner gets the reward, not the summon');
      t.ok(Q().ownerOf(hound, s) === sm && Q().ownerOf(k, s) === k && Q().ownerOf(hound.id, s) === sm && Q().unit(s, k.id) === k, 'ownerOf / unit');
      // every close status
      const st = ['failed', 'expired', 'void', 'withdrawn', 'over'];
      const recs = st.map(function () { return Q().start(s, { kind: 'qst_t_kill', holder: m, need: 5 }); });
      ev = events(function () { recs.forEach(function (r, i) { t.ok(Q().close(r, st[i], 'why ' + i), 'close ' + st[i]); }); });
      t.eq(recs.map(function (r) { return r.status; }).join(), st.join(), 'each record took its status');
      t.ok(recs.every(function (r, i) { return r.closedRound === s.round && r.how === 'why ' + i && r.claimant === null; }), 'closedRound and how set, no claimant');
      t.eq(closes.slice(-5).join(), recs.map(function (r, i) { return r.uid + ':' + st[i]; }).join(), 'the kind\'s onClose with each status');
      t.eq(ev.closedAs.join(), st.join(), 'quest:closed per close');
      const p0 = DD.problems.length;
      const bad = Q().start(s, { kind: 'qst_t_kill', holder: m, need: 5 });
      t.ok(!Q().close(bad, 'done') && !Q().close(bad, 'paid') && bad.status === 'open', 'close refuses "done" and unknown statuses');
      t.eq(takeProblems(p0, /DD\.Quests\.close: bad status/), 2, '...with a warning each');
      // closeAll: the giver's deadline
      const j1 = Q().start(s, { kind: 'qst_t_work', holder: m, giverId: k.id, need: 10 });
      const j2 = Q().start(s, { kind: 'qst_t_work', holder: sm, giverId: k.id, need: 10 });
      const j3 = Q().start(s, { kind: 'qst_t_work', holder: k, giverId: m.id, need: 10 });
      t.eq(Q().closeAll(s, { giverId: k.id, open: true }, 'expired', 'deadline'), 2, 'closeAll closes the giver\'s two open jobs');
      t.ok(j1.status === 'expired' && j2.status === 'expired' && j3.status === 'open', '...and only those');
      t.ok(Q().holding(s, k.id, 'job').length === 1 && Q().holding(s, k.id, 'sidequest').length === 0 && Q().pinnedOn(s, m.id).length === 0, 'holding / pinnedOn');
      t.ok(Q().list(s, { owner: 'test', kind: 'qst_t_work' }).length === 3 && Q().list(s, function (r) { return r.status === 'expired'; }).length === 3, 'list by filter and by predicate');
      // events real only: a completion in a dry run fires nothing and leaves the real record alone
      const ev3 = events(function () { DD.Targeting.simulate(function (sim) { Q().progress(Q().byUid(sim, j3.uid), 10, 'hit', k.id); }); });
      t.ok(ev3.progress === 0 && ev3.done === 0 && j3.status === 'open' && j3.have === 0, 'no event in a simulation; the real record untouched');
      // announce: the holder's quest_given bark, 60%, cosmetic RNG, only with the key and a giver other than the holder
      const def = DD.getHero('test_mage');
      const had = def.barks.quest_given, cos = DD.rng.next;
      try {
        const job = Q().start(s, { kind: 'qst_t_work', holder: m, giverId: k.id, need: 3 });
        t.ok(!Q().announce(job), 'no quest_given key: quiet');
        def.barks.quest_given = ['A test job? Splendid.'];
        DD.rng.next = function () { return 0.1; };
        t.ok(Q().announce(job) === true, 'with the key, a roll under 0.6 barks');
        DD.rng.next = function () { return 0.9; };
        t.ok(!Q().announce(job), '...a roll over 0.6 does not');
        DD.rng.next = function () { return 0.1; };
        const self = Q().start(s, { kind: 'qst_t_work', holder: m, giverId: m.id, need: 3 });
        const masterless = Q().start(s, { kind: 'qst_t_kill', holder: m, need: 3 });
        t.ok(!Q().announce(self) && !Q().announce(masterless), 'no bark for a giver = holder or an absent giver (giverId null)');
        let inSim = null;
        DD.Targeting.simulate(function (sim) { inSim = Q().announce(Q().byUid(sim, job.uid)); });
        t.eq(inSim, false, 'never in a simulation');
      } finally {
        DD.rng.next = cos;
        if (had === undefined) delete def.barks.quest_given; else def.barks.quest_given = had;
      }
    });
  });

  // ---- 4. dispatch -----------------------------------------------------------------------------------------------------
  T.suite('quests: dispatch - each hook reaches each open record once per engine event, in order; snapshot; closed skipped; DD.safe', function (t) {
    const log = [];
    const spyHooks = {};
    Q().HOOKS.forEach(function (h) {
      spyHooks[h] = function (q, s, a, b) {
        log.push({ h: h, uid: q.uid, a: a && a.id !== undefined ? a.id : a, b: b });
        if (h === 'onTakeDamage' && q.data.spawn) { q.data.spawn = false; Q().start(s, { kind: 'qst_t_spy', holder: q.holder }); }
        if (h === 'onTakeDamage' && q.data.closeUid) { const o = Q().byUid(s, q.data.closeUid); q.data.closeUid = null; Q().close(o, 'void', 'spy'); }
      };
    });
    const boom = { id: 'qst_t_boom', owner: 'test', source: 'job', name: 'Test Boom', hooks: { onTakeDamage: function () { throw new Error('quest kind exploded'); } } };
    withKinds([{ id: 'qst_t_spy', owner: 'test', source: 'sidequest', name: 'Test Spy', hooks: spyHooks }, boom], function () {
      const s = arena({ heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3)], enemies: [E(2, 1), E(6, 3)] });
      const k = unitOf('test_knight'), m = unitOf('test_mage'), g1 = unitOf('test_grunt', 0), g2 = unitOf('test_grunt', 1);
      const r1 = Q().start(s, { kind: 'qst_t_spy', holder: k }), r2 = Q().start(s, { kind: 'qst_t_spy', holder: m });
      function of(h) { return log.filter(function (e) { return e.h === h; }).map(function (e) { return e.uid; }).join(); }
      function clear() { log.length = 0; }
      clear(); A().damage(k, g1, 2);
      t.eq(of('onTakeDamage'), 'q1,q2', 'onTakeDamage: once per damage, each record, start order (never doubled by onDealDamage)');
      t.eq(log.length, 2, 'nothing else heard that hit');
      m.hp -= 5; clear(); A().heal(k, m, 2);
      t.eq(of('onHealed'), 'q1,q2', 'onHealed once per heal');
      t.ok(log[0].a === m.id && log[0].b === 2, '...with (unit, n)');
      clear(); A().addStatus(g1, 'slow', { turns: 2 }, k);
      t.eq(of('onStatusApplied'), 'q1,q2', 'onStatusApplied once per status that landed');
      clear(); A().removeStatus(g1, 'slow');
      t.eq(of('onStatusRemoved'), 'q1,q2', 'onStatusRemoved once per removal');
      clear(); DD.Combat.useSkill(k, slotOf(k, 'test_slash'), g1.x, g1.y);
      t.eq(of('onSkillUsed'), 'q1,q2', 'onSkillUsed once per use');
      t.ok(log.filter(function (e) { return e.h === 'onSkillUsed'; }).every(function (e) { return e.a === k.id; }), '...with the user');
      clear(); A().damage(k, g2, 999);
      t.ok(g2.dead && of('onAnyDeath') === 'q1,q2' && of('onTakeDamage') === 'q1,q2', 'onAnyDeath once per death (and the killing hit once)');
      // turns and rounds
      const round0 = s.round;
      clear(); DD.Combat.endTurn();
      t.eq(of('onTurnEnd'), 'q1,q2', 'onTurnEnd once for the acting unit');
      const starts = log.filter(function (e) { return e.h === 'onTurnStart'; });
      t.ok(starts.length >= 2 && starts.length % 2 === 0 && starts.every(function (e, i) { return e.uid === (i % 2 ? 'q2' : 'q1'); }), 'onTurnStart: each turn start reaches q1 then q2');
      let guard = 0;
      while (s.round === round0 && !s.result && guard++ < 12) DD.Combat.endTurn();
      t.ok(s.round === round0 + 1, 'premise: a new round (' + s.units.filter(function (u) { return !u.dead; }).length + '+ units fire onRoundStart each)');
      t.eq(of('onRoundStart'), 'q1,q2', 'onRoundStart once a round, not once per unit');
      t.ok(log.filter(function (e) { return e.h === 'onRoundStart'; }).every(function (e) { return e.a === s.round; }), '...with the round');
      // a record started inside a pass waits for the next event
      r1.data.spawn = true; clear(); A().damage(k, g1, 1);
      t.eq(of('onTakeDamage'), 'q1,q2', 'a record started by a hook does not hear the event that started it');
      clear(); A().damage(k, g1, 1);
      t.eq(of('onTakeDamage'), 'q1,q2,q3', '...it hears the next one');
      // a record closed earlier in the same pass is skipped
      r1.data.closeUid = r2.uid; clear(); A().damage(k, g1, 1);
      t.ok(r2.status === 'void' && of('onTakeDamage') === 'q1,q3', 'a record closed earlier in the pass is skipped');
      // a throwing kind: one DD.safe warning, the fight goes on, the others still hear it
      const bq = Q().start(s, { kind: 'qst_t_boom', holder: m, giverId: k.id });
      const hp = g1.hp, p0 = DD.problems.length;
      clear(); A().damage(k, g1, 1);
      t.eq(takeProblems(p0, /^Error in quest qst_t_boom onTakeDamage/), 1, 'a throwing kind is one "Error in quest …" warning through DD.safe');
      t.ok(g1.hp === hp - 1 && !s.result && of('onTakeDamage') === 'q1,q3', 'the hit landed, the fight goes on, the other records heard it');
      Q().close(bq, 'withdrawn');
      // a down
      clear(); A().damage(g1, m, 999);
      t.ok(m.downed && of('onDowned') === 'q1,q3', 'onDowned once per down');
    });
  });

  // ---- 5. the fight-end pass -------------------------------------------------------------------------------------------
  T.suite('quests: the fight-end pass - once with N units, the kinds\' onFightEnd before the "over" closes, a defeat, never in a dry run', function (t) {
    const seq = [];
    const endKind = { id: 'qst_t_end', owner: 'test', source: 'sidequest', name: 'Test Lap', keep: true,
      onFightEnd: function (q, s, result) { seq.push('end:' + q.uid + ':' + q.status + ':' + result); if (q.data.lap) Q().complete(q, q.holder, 'lap'); },
      onClose: function (q, s, status) { seq.push('close:' + q.uid + ':' + status); } };
    withKinds([endKind], function () {
      let s = arena({ heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3), H('test_cleric', 1, 5)] });
      const k = unitOf('test_knight');
      const r1 = Q().start(s, { kind: 'qst_t_end', holder: k, need: 2, data: { lap: true } });
      const r2 = Q().start(s, { kind: 'qst_t_end', holder: k, need: 2 });
      const r3 = Q().start(s, { kind: 'qst_t_end', holder: k, need: 1 });
      Q().complete(r3, k, 'early');
      const n = s.units.filter(function (u) { return !u.dead; }).length;
      const ev = events(function () { DD.Combat.finish('victory'); });
      t.ok(n >= 5, 'premise: ' + n + ' units fire onCombatEnd');
      t.eq(seq.join(' '), 'end:q1:open:victory end:q2:open:victory close:q2:over', 'one pass: each open record\'s onFightEnd (r1 completes on its lap), THEN the rest close over');
      t.ok(r1.status === 'done' && r1.how === 'lap' && r2.status === 'over' && r2.how === 'fight end' && r3.status === 'done' && r3.how === 'early', 'statuses after the pass');
      t.eq(s.data.quests.ended, 'victory', 'ended = the result (the pass ran once)');
      t.ok(ev.done === 1 && ev.closedAs.join() === 'over', 'quest:done for the lap, quest:closed for the over');
      seq.length = 0;
      const rule = s.rules.filter(function (r) { return r.id === 'qst_board'; })[0];
      rule.hooks.onCombatEnd(k, 'victory', rule);
      t.eq(seq.length, 0, 'a second onCombatEnd call does nothing');
      // a defeat
      s = arena();
      const d1 = Q().start(s, { kind: 'qst_t_end', holder: unitOf('test_knight'), need: 2 });
      seq.length = 0;
      DD.Combat.finish('defeat');
      t.ok(seq.join(' ') === 'end:q1:open:defeat close:q1:over' && d1.status === 'over' && s.data.quests.ended === 'defeat', 'a defeat: onFightEnd(…, "defeat"), then over');
      // never in a dry run
      s = arena();
      const v1 = Q().start(s, { kind: 'qst_t_end', holder: unitOf('test_knight'), need: 2, data: { lap: true } });
      seq.length = 0;
      let simStatus = null;
      DD.Targeting.simulate(function (sim) {
        DD.Combat.finish('victory');
        const r = sim.rules.filter(function (x) { return x.id === 'qst_board'; })[0];
        r.hooks.onCombatEnd(DD.Combat.byId(unitOf('test_knight').id), 'victory', r);
        simStatus = Q().byUid(sim, v1.uid).status + ':' + sim.data.quests.ended;
      });
      t.eq(simStatus, 'open:null', 'in a dry run the pass never runs (not even when the hook is called)');
      t.ok(seq.length === 0 && v1.status === 'open' && s.data.quests.ended === null && !s.result, 'the real fight untouched');
    });
  });

  // ---- 6. dry runs ------------------------------------------------------------------------------------------------------
  T.suite('quests: dry runs - a simulated completing action shows the done record and its reward on the copy; the real state is deep-equal before and after', function (t) {
    withKinds([killKind(), workKind()], function () {
      const s = arena({ enemies: [E(2, 1), E(6, 3)] });
      const k = unitOf('test_knight'), m = unitOf('test_mage'), g = unitOf('test_grunt');
      const q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 1, data: { target: 'test_grunt' } });
      const j = Q().start(s, { kind: 'qst_t_work', holder: k, giverId: m.id, need: 5 });
      Q().tally(s, 'test.before', 1);
      const before = snapshot(s);
      const out = DD.Targeting.simulate(function (sim) {
        A().damage(DD.Combat.byId(k.id), DD.Combat.byId(g.id), 999);
        const sq = Q().byUid(sim, q.uid), sj = Q().byUid(sim, j.uid);
        return { q: sq.status, j: sj.status + ':' + sj.have, star: A().hasStatus(DD.Combat.byId(k.id), STAR), dead: DD.Combat.byId(g.id).dead,
          tally: Q().tally(sim, 'test.before', 5), diff: Q().diff(s, sim) };
      });
      t.ok(out && out.dead && out.q === 'done' && /^done:\d+$/.test(out.j), 'the copy: the foe died, both records done (' + (out && out.j) + ')');
      t.ok(out && out.star, 'the reward status landed on the copy');
      t.eq(out && out.tally, 1, 'tally never moves in a dry run');
      t.eq(out && out.diff.map(function (d) { return d.uid + ':' + d.from + '→' + (d.uid === 'q2' ? 'n' : d.to) + ':' + d.done + ':' + d.status + ':' + d.created; }).join(' '),
        'q1:0→1:true:done:false q2:0→n:true:done:false', 'diff(real, sim) names both changes');
      t.eq(snapshot(s), before, 'the real state (records, units, rules, stats, counters, log) is deep-equal before and after');
      t.ok(q.status === 'open' && !A().hasStatus(k, STAR) && !g.dead, 'the real record open, no reward, the foe alive');
      // an AI-side dry run of the real damage (DD.AI estimate path): previews of a skill use too
      const prev = DD.Targeting.simulate(function () {
        DD.Combat.resolveSkill(DD.Combat.byId(k.id), slotOf(DD.Combat.byId(k.id), 'test_slash'), { x: g.x, y: g.y }, { pay: true });
        return Q().byUid(DD.Combat.state, q.uid).have;
      });
      t.ok(prev === 0 || prev === 1, 'a skill dry run runs the dispatch on the copy (have ' + prev + ')');
      t.eq(snapshot(s), before, '...and still leaves the real state alone');
    });
  });

  // ---- 7. stuck and re-marking ------------------------------------------------------------------------------------------
  T.suite('quests: stuck and re-marking - recomputed at turn starts and after events, clears, a stuck record still completes; the overlay follows newcomers', function (t) {
    withKinds([killKind()], function () {
      const s = arena({ enemies: [E(6, 1)] });
      const k = unitOf('test_knight'), g = unitOf('test_grunt');
      const q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 2, data: { target: 'test_archer' } });
      t.ok(q.stuck === true, 'no archer on the board: stuck at start');
      t.eq(Q().rowOf(q, s).progress + '|' + Q().rowOf(q, s).tone, '✗ can\'t finish|grey', 'its row greys');
      const a1 = A().spawn('test_archer', 7, 5, { silent: true });
      t.ok(!!a1 && q.stuck === true, 'premise: an archer arrives; nothing refreshed yet');
      DD.Combat.endTurn();
      t.ok(q.stuck === true, 'one archer for two: still stuck at the next turn start');
      t.ok((a1.overlays || []).filter(function (o) { return o.id === 'qst_marks'; }).length === 1, 'the newcomer got the mark overlay at the turn start');
      const a2 = A().spawn('test_archer', 7, 3, { silent: true });
      A().damage(k, g, 1);
      t.ok(q.stuck === false, 'a second archer: the next event clears stuck');
      t.ok((a2.overlays || []).some(function (o) { return o.id === 'qst_marks'; }), '...and marks it');
      A().damage(k, a1, 999);
      t.ok(q.have === 1 && q.stuck === false, 'one down, one to go: not stuck');
      q.data.target = 'test_brute';
      DD.Combat.endTurn();
      t.ok(q.stuck === true, 'the target changes to something absent: stuck again at a turn start');
      t.ok(Q().progress(q, 1, 'anyway') && q.status === 'done' && q.stuck === false, 'a stuck record still completes when progress comes anyway');
      // stuck runs on a dry run's copy too
      const q2 = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 1, data: { target: 'test_archer' } });
      const simStuck = DD.Targeting.simulate(function (sim) {
        Q().byUid(sim, q2.uid).data.target = 'test_brute';
        A().damage(DD.Combat.byId(k.id), DD.Combat.byId(g.id), 1);
        return Q().byUid(sim, q2.uid).stuck;
      });
      t.ok(simStuck === true && q2.stuck === false, 'stuck recomputed on the copy, the real record untouched');
    });
  });

  // ---- 8. rows ----------------------------------------------------------------------------------------------------------
  T.suite('quests: rows - open and kept rows, sections in first-start order, short names, pips, tones, task length, closing labels, no pronoun', function (t) {
    withKinds([killKind(), workKind(), standKind({ row: function (q) { return q.status === 'done' ? { progress: '✅ PAID (Test)', tone: 'done' } : null; } })], function () {
      const s = arena({ heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3), H('test_cleric', 1, 5)], enemies: [E(6, 1), E(6, 3), E(6, 5)] });
      const k = unitOf('test_knight'), m = unitOf('test_mage'), c = unitOf('test_cleric');
      const w = Q().start(s, { kind: 'qst_t_work', holder: m, giverId: k.id, need: 10 });
      const q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 2, data: { target: 'test_grunt' } });
      const p = Q().start(s, { kind: 'qst_t_stand', subject: c, giverId: k.id });
      Q().progress(w, 4); Q().progress(q, 1);
      let rs = Q().rows(s);
      t.eq(rs.map(function (r) { return r.uid; }).join(), 'q1,q3,q2', 'sections in first-start order (the job board first here), rows in start order inside');
      t.eq(rs.map(function (r) { return r.group.key; }).join(), 'tw:' + k.id + ',tw:' + k.id + ',tk:' + k.id, 'group keys from the kinds');
      const byUid = {};
      rs.forEach(function (r) { byUid[r.uid] = r; });
      t.eq([byUid.q1.who, byUid.q1.short, byUid.q1.text, byUid.q1.progress, byUid.q1.tone].join('|'), 'Wizzy McTest|McTest|Test Work|4/10|open', 'a job row: who, short (last word over 10 characters), task, count');
      t.eq([byUid.q2.who, byUid.q2.short, byUid.q2.progress, byUid.q2.icon].join('|'), 'Sir Testsalot|Testsalot|●○ 1/2|⚰️', 'pips for need ≤ 4');
      t.eq([byUid.q3.who, byUid.q3.short, byUid.q3.progress, String(byUid.q3.color)].join('|'), 'Any ally|Any ally|○|null', 'a public notice: Any ally, one pip, no hero colour');
      t.ok(byUid.q2.color === DD.getHero('test_knight').color, 'the holder\'s hero colour');
      t.ok(rs.every(function (r) { return r.text.length <= 30; }), 'task texts ≤ 30 characters');
      t.ok(rs.every(function (r) { return !PRONOUN.test([r.who, r.text, r.progress, r.group.title, r.group.sub].join(' ')); }), 'no pronoun in a row');
      // done / failed / closes
      Q().progress(q, 1);
      Q().complete(p, c.id === p.subject ? m : c, 'stood');
      Q().progress(w, 6);
      rs = Q().rows(s);
      t.eq(rs.map(function (r) { return r.uid; }).join(), 'q2', 'closed jobs leave (keep false); the kept sidequest stays');
      t.eq(rs[0].progress + '|' + rs[0].tone + '|' + rs[0].status, '✓ Done|done|done', 'a kept done row');
      t.eq(Q().rowOf(w, s).progress + '|' + Q().rowOf(w, s).tone, '✓ Done|done', 'rowOf gives a leaving row its closing label');
      t.eq(Q().rowOf(p, s).progress, '✅ PAID (Test)', 'a kind\'s row() supplies its own words');
      const f = Q().start(s, { kind: 'qst_t_kill', holder: m, need: 2, data: { target: 'test_grunt' } });
      Q().close(f, 'failed');
      const v = Q().start(s, { kind: 'qst_t_work', holder: c, giverId: k.id, need: 3 });
      Q().close(v, 'void');
      t.eq(Q().rowOf(f, s).progress + '|' + Q().rowOf(f, s).tone, '✗ Failed|bad', 'failed: bad tone');
      t.eq(Q().rowOf(v, s).progress + '|' + Q().rowOf(v, s).tone, 'VOID|grey', 'void: grey');
      const blank = Q().start(s, { kind: 'qst_t_kill', holder: c, need: 0, name: 'No test today' });
      t.eq(Q().rowOf(blank, s).progress + '|' + Q().rowOf(blank, s).tone, '—|grey', 'a need-0 placeholder: — and grey');
      t.eq(Q().rows(s).filter(function (r) { return r.group.key === 'tk:' + m.id; }).length, 1, 'a second holder of a kept kind gets its own section');
      const rule = s.rules.filter(function (r) { return r.id === 'qst_board'; })[0];
      t.eq(rule.desc.split('\n').length, Q().rows(s).length, 'the chip desc lists every row');
      t.eq(rule.name, '📋 Quests (1 open)', 'the chip name counts open records');
      t.ok(Q().rows(s).every(function (r) { return typeof r.text === 'string' && typeof r.progress === 'string'; }), 'strings only');
    });
  });

  // ---- 9. marks -----------------------------------------------------------------------------------------------------------
  T.suite('quests: marks - marksOf (≤ 2 head + 1 feet), the overlay once a unit, drawMarks on every look at every yaw: shapes only, no Math.random', function (t) {
    let painted = 0;
    const many = { id: 'qst_t_many', owner: 'test', source: 'job', name: 'Test Marks',
      marks: function (q) {
        const out = [];
        for (let i = 0; i < 3; i++) out.push({ unitId: q.holder, mark: 'notice' + i, color: '#efe2c0' });
        for (let i = 0; i < 2; i++) out.push({ unitId: q.holder, mark: 'ring' + i, color: '#d8b25a', at: 'feet' });
        return out;
      },
      paintMark: function (g, tt, mark, o) { painted++; g.rect(o.x - 5, o.y - 12 + o.bob, 10, 12, '#efe2c0'); g.circle(o.x, o.y - 12, 2, '#c0392b'); } };
    const plain = { id: 'qst_t_plainmark', owner: 'test', source: 'sidequest', name: 'Test Plain Mark',
      marks: function (q) { return [{ unitId: q.holder, mark: 'pin', color: '#4f5bd5' }]; } };
    withKinds([many, plain], function () {
      const s = arena();
      const k = unitOf('test_knight'), m = unitOf('test_mage');
      const q = Q().start(s, { kind: 'qst_t_many', holder: k, giverId: m.id });
      const ms = Q().marksOf(k, s);
      t.eq(ms.map(function (x) { return x.mark + '@' + x.at; }).join(), 'notice0@head,notice1@head,ring0@feet', 'at most two head marks and one at the feet (record order)');
      t.ok(Q().marksOf(m, s).length === 0 && Q().marksOf(null, s).length === 0, 'no marks elsewhere');
      DD.Combat.endTurn(); DD.Combat.endTurn();
      A().damage(k, unitOf('test_grunt'), 1);
      t.eq((k.overlays || []).filter(function (o) { return o.id === 'qst_marks'; }).length, 1, 'the overlay is added once a unit, however often it is re-ensured');
      if (!DD.Sprites || !DD.Iso || !DD.Sprites.drawUnit) { t.log('no renderer loaded: drawing skipped'); return; }
      Q().start(s, { kind: 'qst_t_plainmark', holder: k });
      // count g.text and Math.random inside the mark painter only
      const ov = k.overlays.filter(function (o) { return o.id === 'qst_marks'; })[0];
      const orig = ov.draw;
      const c = document.createElement('canvas');
      c.width = 220; c.height = 220;
      const ctx = c.getContext('2d');
      const proto = Object.getPrototypeOf(DD.Sprites.painter(ctx));
      const text = proto.text, rnd = Math.random;
      let inside = false, texts = 0, rnds = 0, calls = 0;
      proto.text = function () { if (inside) texts++; return text.apply(this, arguments); };
      Math.random = function () { if (inside) rnds++; return rnd(); };
      ov.draw = function (g, tt, o) { inside = true; calls++; try { return orig.call(this, g, tt, o); } finally { inside = false; } };
      const p0 = DD.problems.length;
      const looks = [null, { base: 'quadruped', palette: { skin: '#8a5a2b' } }, { base: 'custom', draw: function (g) { g.circle(0, -12, 10, '#888888'); } }];
      try {
        if (!k.vis && DD.FX.initVis) DD.FX.initVis(k);
        looks.forEach(function (look, li) {
          if (look) k.sprite = look; else delete k.sprite;
          [0, 90, 180, 270, 37.5].forEach(function (yaw, yi) {
            DD.Iso.withYaw(yaw, function () { DD.Sprites.drawUnit(ctx, k, 110, 190, 2, 0.4 + li + yi * 0.3); });
          });
        });
      } finally {
        proto.text = text; Math.random = rnd; ov.draw = orig; delete k.sprite;
      }
      t.eq(calls, 15, 'the overlay drew on 3 looks × 5 yaws');
      t.ok(painted >= 15, 'the kind\'s paintMark painted its marks (' + painted + ')');
      t.eq(texts, 0, 'never a g.text call (shapes only)');
      t.eq(rnds, 0, 'never Math.random');
      t.eq(DD.problems.slice(p0).filter(function (x) { return /qst|quest|overlay/i.test(x); }).join(' | '), '', 'no DD.safe warning from the painter');
      Q().close(q, 'expired');
      t.eq(Q().marksOf(k, s).map(function (x) { return x.mark; }).join(), 'pin', 'a closed record\'s marks leave (the default painter shows the rest)');
      const g = DD.Sprites.painter(ctx);
      let gt = 0;
      g.text = function () { gt++; };
      DD.Quests.drawMarks(g, 1.5, { unit: k });
      DD.Quests.drawMarks(g, 1.5, { unit: { id: 'nobody' } });
      DD.Quests.drawMarks(g, 1.5, null);
      t.eq(gt, 0, 'the default painter draws shapes only; a unit not in the fight or no options: nothing');
    });
  });

  // ---- 10. AutoPlay maths --------------------------------------------------------------------------------------------------
  T.suite('quests: AutoPlay maths - roundsLeft (clock and the foe-HP term), diff, gainOf (progress, potential, done, created, stuck, hostile, closeCost), endValue', function (t) {
    withKinds([killKind(), workKind(), standKind()], function () {
      const s = arena({ enemies: [E(2, 1), E(6, 3)] });
      const k = unitOf('test_knight'), m = unitOf('test_mage'), g1 = unitOf('test_grunt', 0), g2 = unitOf('test_grunt', 1);
      const round = s.round, kind = s.kind;
      try {
        s.round = 1;
        ['normal', 'elite', 'boss'].forEach(function (fk, i) { s.kind = fk; t.eq(Q().roundsLeft(s), [5.5, 7, 9.5][i], 'round 1 of a ' + fk + ' fight: ' + [5.5, 7, 9.5][i]); });
        s.kind = 'normal'; s.round = 3;
        s.stats.units[k.id] = Object.assign({ dmg: 0, taken: 0, kills: 0, heals: 0 }, s.stats.units[k.id], { dmg: 40 });
        s.stats.units[m.id] = Object.assign({ dmg: 0, taken: 0, kills: 0, heals: 0 }, s.stats.units[m.id], { dmg: 0 });
        g1.hp = 10; g1.block = 0; g2.hp = 15; g2.block = 5;
        t.near(Q().roundsLeft(s), 30 / 20 + 0.5, 1e-9, 'round 3: foes 30 HP+Block ÷ 20 dealt a round + 0.5 = 2 (under the clock\'s 3.5)');
        s.stats.units[k.id].dmg = 0;
        t.near(Q().roundsLeft(s), 3.5, 1e-9, 'no damage yet: the clock (5.5 − 3 + 1), the foe term floored at 10 a round');
        s.round = 30;
        t.eq(Q().roundsLeft(s), 1, 'never under 1');
        s.round = 1; s.kind = 'boss';
        t.ok(Q().roundsLeft(s) <= 9.5, 'never over the longest clock');
        t.eq(Q().roundsLeft(null) === 0 || Q().roundsLeft(null) === Q().roundsLeft(S()), true, 'no state: an answer, no throw');
      } finally { s.round = round; s.kind = kind; g1.hp = g1.maxHp; g2.hp = g2.maxHp; g2.block = 0; }
      const q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 2, data: { target: 'test_grunt' } });   // worth 12: per 6 (two grunts: not stuck)
      const w = Q().start(s, { kind: 'qst_t_work', holder: m, giverId: k.id, need: 5 });                     // worth 6, closeCost void 5
      const real = s;
      function gain(fn, actor) {
        return DD.Targeting.simulate(function (sim) { fn(sim); return { g: Q().gainOf(real, sim, actor || k), d: Q().diff(real, sim) }; });
      }
      t.near(gain(function (sim) { Q().progress(Q().byUid(sim, q.uid), 1); }).g, 6, 1e-9, 'one step of two for a worth-12 record: +6');
      t.near(gain(function (sim) { Q().byUid(sim, q.uid).have = 1; Q().complete(Q().byUid(sim, q.uid), k.id, 'x'); }).g, 12, 1e-9, 'done → the remaining need × per (2 × 6, whatever the have of the copy)');
      t.near(gain(function (sim) { Q().byUid(sim, q.uid).data.pot = 2; }).g, 6, 1e-9, 'progress lying ready on the board: 0.5 × per × 2');
      t.near(gain(function (sim) { Q().start(sim, { kind: 'qst_t_kill', holder: k, need: 1 }); }).g, 0, 1e-9, 'a record created in the copy adds nothing');
      const r = gain(function (sim) { Q().close(Q().byUid(sim, w.uid), 'void'); });
      t.near(r.g, -5, 1e-9, 'a dry run that spoils a record: −closeCost');
      t.eq(r.d.map(function (x) { return x.uid + ':' + x.status + ':' + x.created; }).join(), w.uid + ':void:false', 'diff names the closed record');
      t.near(gain(function (sim) { Q().close(Q().byUid(sim, q.uid), 'failed'); }).g, 0, 1e-9, 'a close without closeCost costs 0');
      const created = gain(function (sim) { Q().start(sim, { kind: 'qst_t_work', holder: k, giverId: m.id, need: 2 }); }).d;
      t.ok(created.length === 1 && created[0].created === true && created[0].uid === 'q3', 'diff flags a created record');
      t.near(gain(function (sim) { Q().progress(Q().byUid(sim, q.uid), 1); }, g1).g, 0, 1e-9, 'a foe actor gains nothing from the party\'s records (holder hostile to it)');
      q.stuck = true;
      t.near(gain(function (sim) { Q().progress(Q().byUid(sim, q.uid), 1); }).g, 0, 1e-9, 'a stuck record is worth 0');
      q.stuck = false;
      // endValue: the kinds summed over open, non-stuck records, current state
      const c = unitOf('test_mage');
      Q().start(s, { kind: 'qst_t_stand', subject: c, giverId: k.id });
      t.eq(Q().endValue(k, 0, 0), 2 + 3, 'endValue sums the kinds (kill 2 on (0, 0) + work 3; the escort 0 away from the client)');
      t.eq(Q().endValue(k, c.x + 1, c.y), 3 + 3, '...next to the client: work 3 + escort 3');
      q.stuck = true;
      t.eq(Q().endValue(k, 0, 0), 3, 'stuck records add nothing');
      q.stuck = false;
      const t0 = performance.now();
      let sum = 0;
      for (let i = 0; i < 1000; i++) sum += Q().endValue(k, i % 9, i % 7);
      const ms = performance.now() - t0;
      t.ok(isFinite(sum) && ms < 400, '1,000 endValue calls on a 3-record fight: ' + ms.toFixed(1) + ' ms');
      t.log('endValue ×1000: ' + ms.toFixed(1) + ' ms');
      const anyBefore = Q().anyOpen(s);
      Q().closeAll(s, { open: true }, 'over');
      t.ok(anyBefore && !Q().anyOpen(s) && Q().endValue(k, 0, 0) === 0, 'anyOpen false once nothing is open; endValue 0');
    });
  });

  // ---- 11. report, uptime, tally -------------------------------------------------------------------------------------------
  T.suite('quests: report, uptime and tally - report(s) is plain and pure, uptime counts reward statuses at hero turn starts after the first record, never in a dry run', function (t) {
    withKinds([killKind(), workKind()], function () {
      const s = arena({ heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3), H('test_summoner', 1, 5)], enemies: [E(2, 1), E(6, 3)] });
      const k = unitOf('test_knight'), m = unitOf('test_mage'), sm = unitOf('test_summoner');
      t.ok(!s.data.quests || !Object.keys(s.data.quests.uptime).length, 'no record yet: no uptime');
      DD.Combat.endTurn();
      t.ok(!s.data.quests, 'turns before the first record count nothing');
      const q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 1, data: { target: 'test_grunt', lost: 2 } });
      const w = Q().start(s, { kind: 'qst_t_work', holder: sm, giverId: k.id, need: 3, pay: 2 });
      const hound = A().summon(sm, 'test_hound', 2, 5, { noFx: true, silent: true });
      A().damage(k, unitOf('test_grunt', 0), 999);
      t.ok(q.status === 'done' && A().hasStatus(k, STAR), 'premise: the knight earned a star');
      if (hound) A().damage(hound, unitOf('test_grunt', 0), 5);
      t.ok(!hound || w.status === 'done' && w.claimant === sm.id, 'a summon\'s hits finish its owner\'s job');
      let guard = 0;
      const turns0 = s.turn;
      while (s.turn < turns0 + 8 && !s.result && guard++ < 20) DD.Combat.endTurn();
      const up = s.data.quests.uptime;
      t.ok(up[k.id] && up[k.id].turns >= 1 && up[k.id].held[STAR] === up[k.id].turns, 'the knight: every turn started holding the star counts');
      t.ok(up[m.id] && up[m.id].turns >= 1 && !up[m.id].held[STAR], 'the mage: turns, no star');
      t.ok(!hound || !up[hound.id], 'summons never count turns of their own');
      Q().tally(s, 'test.bonk', 2); Q().tally(s, 'test.bonk', 3); Q().tally(s, 'test.once');
      t.ok(s.data.quests.tally['test.bonk'] === 5 && s.data.quests.tally['test.once'] === 1, 'tally adds (default 1)');
      const before = JSON.stringify(s.data.quests);
      DD.Targeting.simulate(function (sim) {
        Q().tally(sim, 'test.bonk', 100);
        const rule = sim.rules.filter(function (r) { return r.id === 'qst_board'; })[0];
        rule.hooks.onTurnStart(DD.Combat.byId(k.id), rule);
      });
      t.eq(JSON.stringify(s.data.quests), before, 'uptime and tallies never move in a dry run');
      const rep = Q().report(s);
      t.eq(JSON.stringify(JSON.parse(JSON.stringify(rep))), JSON.stringify(rep), 'report(s) survives a JSON round trip');
      t.eq(JSON.stringify(s.data.quests), before, 'report(s) is pure');
      t.ok(rep.kind === s.kind && rep.round === s.round && rep.result === null, 'kind, round, result');
      const r0 = rep.records[0];
      t.eq([r0.kind, r0.owner, r0.source, r0.giver, r0.holder, r0.claimant, r0.need, r0.have, r0.pay, r0.status, r0.stuck, r0.doneRound !== null, r0.how].join('|'),
        'qst_t_kill|test|sidequest||test_knight|test_knight|1|1|1|done|false|true|kill', 'a record: def ids for giver / holder / claimant');
      t.eq(JSON.stringify(r0.extra), '{"lost":2}', 'the kind\'s report() extras (numbers only)');
      if (hound) t.eq([rep.records[1].giver, rep.records[1].holder, rep.records[1].claimant, rep.records[1].pay].join('|'), 'test_knight|test_summoner|test_summoner|2', 'a job: giver and claimant as def ids');
      t.ok(rep.uptime.test_knight && rep.uptime.test_knight.turns === up[k.id].turns && rep.uptime.test_knight.held[STAR] === up[k.id].held[STAR], 'uptime by hero def id');
      t.eq(rep.tally['test.bonk'], 5, 'tallies');
      t.ok(Q().report(null) === null || typeof Q().report(null) === 'object', 'report without a state does not throw');
    });
  });

  // ---- 11b. the sim's quest sections (h21:quests-grants, S1; addendum-quests §11.3) --------------------------------------
  T.suite('quests: S1 - the sim reads report(s) into "== quests", "== quests per hero", "== quests extras" and the raw R qst.* tallies', function (t) {
    const SIM = window.DD_SIM;
    if (!SIM || typeof SIM.recordQuests !== 'function') { t.skip('tests/sim/sim.js (DD_SIM.recordQuests) is not loaded'); return; }
    const rec = function (o) {
      return Object.assign({ kind: 'qst_t_kill', owner: 'test', source: 'sidequest', giver: null, holder: 'test_knight', claimant: null, need: 2, have: 0, pay: 1,
        status: 'open', stuck: false, round0: 1, doneRound: null, closedRound: null, how: null, extra: {} }, o);
    };
    try {
      SIM.reset();
      SIM.startRun(['test_knight', 'test_mage']);   // the heal sections (and so the quest ones after them) print for a page with heroes
      SIM.recordQuests({ kind: 'normal', round: 5, result: 'victory', records: [
        rec({ claimant: 'test_knight', have: 2, status: 'done', doneRound: 3, extra: { lost: 2 } }),
        rec({ kind: 'qst_t_work', source: 'job', giver: 'test_knight', holder: 'test_mage', need: 10, have: 4, status: 'expired', closedRound: 2 }),
      ], uptime: { test_knight: { turns: 4, held: { qst_t_star: 3 } }, test_mage: { turns: 4, held: {} } }, tally: { 'test.bonk': 5 } }, 'normal');
      SIM.recordQuests({ kind: 'boss', round: 9, result: 'defeat', records: [rec({ status: 'failed', stuck: true, closedRound: 4 })],
        uptime: { test_knight: { turns: 6, held: {} } }, tally: {} }, 'boss');
      SIM.recordQuests({ kind: 'normal', round: 3, result: 'victory', records: [], uptime: {}, tally: {} }, 'normal');
      const text = SIM.reportText([]);
      const at = function (h) { return text.indexOf(h); };
      t.ok(at('== conditional heals') >= 0 && at('== quests (fights with a quest record') > at('== conditional heals'), '"== quests" comes after "== conditional heals"');
      t.ok(at('== quests per hero') > at('== quests (') && at('== quests extras') > at('== quests per hero'), 'then "== quests per hero", then "== quests extras"');
      const line = function (re) { return text.split('\n').filter(function (l) { return re.test(l); })[0] || ''; };
      const kill = line(/^ {2}qst_t_kill +test /);
      t.ok(/^ {2}qst_t_kill +test +2 +1\.00 +50% +50% +0% +0% +0% +0% +50% +2\.0 +3\.0 +0\.50$/.test(kill), 'the kill kind: 2 fights, 1 a fight, half done, half failed, half stuck, need 2, done in round 3, 0.5 pay a fight: "' + kill + '"');
      const work = line(/^ {2}qst_t_work /);
      t.ok(/ 1 +1\.00 +0% +0% +100% /.test(work) && / 10\.0 +- +0\.00$/.test(work), 'the work kind: expired, need 10, never done: "' + work + '"');
      t.ok(!/^ {4}regular/m.test(text), 'no per-fight-kind rows under 20 fights');
      const per = text.slice(at('== quests per hero'), at('== quests extras')).split('\n');
      const kn = per.filter(function (l) { return /^ {2}test_knight /.test(l); })[0] || '';
      t.ok(/^ {2}test_knight +1\.00 +0\.50 +qst_t_star 30% \(10 turns, 2 fights\)$/.test(kn), 'per hero: held 1 a fight, done 0.5, the star held 3 of 10 turns: "' + kn + '"');
      const mg = per.filter(function (l) { return /^ {2}test_mage /.test(l); })[0] || '';
      t.ok(/^ {2}test_mage +1\.00 +0\.00 +- \(4 turns, 1 fights\)$/.test(mg), 'the mage held one job, did none, no reward: "' + mg + '"');
      const ex = line(/^ {2}test +bonk/);
      t.eq(ex.trim(), 'test       bonk 2.5 · lost 1 (2 fights)', 'extras per fight with that owner (the kinds\' report() and the tallies)');
      const raw = SIM.rawText();
      const R = function (k) { const m = raw.split('\n').filter(function (l) { return l.indexOf('R\t' + k + '\t') === 0; })[0]; return m ? +m.split('\t')[2] : 0; };
      t.eq([R('qst.qst_t_kill.normal.fights'), R('qst.qst_t_kill.normal.done'), R('qst.qst_t_kill.normal.doneRounds'), R('qst.qst_t_kill.boss.failed'), R('qst.qst_t_kill.boss.stuck'), R('qst.qst_t_kill.boss.need')].join(','),
        '1,1,3,1,1,2', 'R qst.<kind>.<fightKind>.<field>');
      t.eq([R('qst.qst_t_work.normal.expired'), R('qst.qst_t_work.normal.need'), R('qst.qst_t_work.normal.given')].join(','), '1,10,1', 'the job kind\'s raw row');
      t.eq([R('qst.hero.test_knight.held'), R('qst.hero.test_knight.done'), R('qst.hero.test_knight.turns'), R('qst.hero.test_knight.held:qst_t_star'), R('qst.hero.test_knight.fights')].join(','),
        '2,1,10,3,2', 'R qst.hero.<defId>.<field> (held, done, turns, held:<status>, fights)');
      t.eq([R('qst.x.test._fights'), R('qst.x.test.lost'), R('qst.x.test.bonk')].join(','), '2,2,5', 'R qst.x.<owner>.<key> (and _fights, the denominator)');
      // a real report from a sandbox fight goes in as well
      withKinds([killKind()], function () {
        const s = arena();
        const q = Q().start(s, { kind: 'qst_t_kill', holder: unitOf('test_knight'), need: 1, data: { target: 'test_grunt' } });
        A().damage(unitOf('test_knight'), unitOf('test_grunt'), 999);
        t.eq(q.status, 'done', 'premise: done');
        SIM.reset();
        SIM.recordQuests(Q().report(s), 'elite');
        const raw2 = SIM.rawText();
        t.ok(raw2.split('\n').indexOf('R\tqst.qst_t_kill.elite.done\t1') >= 0 && raw2.split('\n').indexOf('R\tqst.hero.test_knight.done\t1') >= 0,
          'a real report: R qst.qst_t_kill.elite.done 1 and R qst.hero.test_knight.done 1');
      });
    } finally { SIM.reset(); }
  });

  // ---- 12. determinism ------------------------------------------------------------------------------------------------------
  T.suite('quests: determinism - a scripted sandbox fight with two test kinds plays twice to identical records and logs; no piece call draws', function (t) {
    withKinds([killKind(), workKind()], function () {
      function play() {
        const s = arena({ seed: 'quests-determinism', heroes: [H('test_knight', 1, 1), H('test_mage', 1, 3)], enemies: [E(2, 1), E(3, 3), E(6, 5)] });
        const k = unitOf('test_knight'), m = unitOf('test_mage');
        let n = { logic: 0, cosmetic: 0 };
        function piece(fn) { const d = draws(s, fn); n.logic += d.logic; n.cosmetic += d.cosmetic; }
        let q, w;
        piece(function () {
          q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 2, data: { target: 'test_grunt' } });
          w = Q().start(s, { kind: 'qst_t_work', holder: m, giverId: k.id, need: 12 });
        });
        DD.Combat.useSkill(k, slotOf(k, 'test_slash'), unitOf('test_grunt', 0).x, unitOf('test_grunt', 0).y);
        A().damage(m, unitOf('test_grunt', 1), 6);
        let guard = 0;
        const t0 = s.turn;
        while (s.turn < t0 + 4 && !s.result && guard++ < 12) DD.Combat.endTurn();
        A().damage(k, unitOf('test_grunt', 0), 999);
        A().damage(m, unitOf('test_grunt', 0), 999);
        piece(function () {
          Q().rows(s); Q().marksOf(k, s); Q().roundsLeft(s); Q().report(s); Q().endValue(k, 1, 1); Q().list(s, { open: true });
          Q().diff(s, s); Q().gainOf(s, s, k); Q().announce(w);
        });
        DD.Combat.finish('victory');
        // unit ids come from a page-wide counter: compare them as "<defId>#<index>"
        const ids = s.units.map(function (u, i) { return { id: String(u.id), as: '<' + u.defId + '#' + i + '>' }; })
          .sort(function (x, y) { return y.id.length - x.id.length; });
        function norm(str) { ids.forEach(function (e) { str = str.split(e.id).join(e.as); }); return str; }
        return { recs: norm(JSON.stringify(s.data.quests.list)), log: norm(logTexts(s).join('\n')), rules: norm(s.rules.map(function (r) { return r.name + '|' + r.desc; }).join('¦')), n: n, w: w.status, q: q.status };
      }
      // the cosmetic RNG (narration, barks) starts both plays from the same state, like the integrator's party
      const cos0 = DD.rng.getState();
      const a = play();
      const cos1 = DD.rng.getState();
      DD.rng.setState(cos0);
      const b = play();
      DD.rng.setState(cos1);
      t.ok(a.q === 'done', 'premise: the sidequest completed (' + a.q + '), the job ' + a.w);
      t.eq(b.recs, a.recs, 'identical records');
      t.eq(b.log, a.log, 'identical logs');
      t.eq(b.rules, a.rules, 'identical chips');
      t.eq(a.n.logic + '/' + a.n.cosmetic, '0/0', 'the piece\'s calls drew nothing (state.rng / DD.rng)');
    });
  });

  // ---- 13. review (h21): the piece with both REAL kits registered (addendum-quests §13-§15) -----------------------------
  // Skipped unless priscilla.js and dorkhai.js are loaded (tools/test.sh "suite=quests: review&isolate=priscilla,dorkhai,…").
  function realReady(t, more) {
    const ids = ['priscilla', 'dorkhai'].concat(more || []);
    const miss = ids.filter(function (id) { return !DD.getHero(id); });
    if (miss.length || !DD.Priscilla || !DD.Dorkhai || !DD.getQuestKind('dor_q_bounty') || !DD.getQuestKind('pri_q_corpses')) {
      t.skip('not loaded: ' + (miss.join(', ') || 'the quest kinds'));
      return false;
    }
    return true;
  }
  /** A sandbox with her errand pinned (cfg.errand, else the blank note); it ends on its own once no foe stands. */
  function realFight(cfg) {
    cfg = cfg || {};
    DD.Priscilla.force(cfg.errand || 'pri_q_blank');
    try {
      DD.Combat.sandbox(Object.assign({
        w: 9, h: 9, seed: 'quests-review', enemyAi: false, cameo: false, enemies: [],
        objective: { type: 'custom', text: 'Quest review' },
        encounter: { id: 'qst_review', checkObjective: function (s) {
          return s.units.some(function (u) { return u.side === 'enemy' && !u.dead && !u.downed; }) ? null : 'victory';
        } },
      }, cfg, { heroes: (cfg.heroes || []).map(function (h) { return Object.assign({ level: 1, skills: [] }, h); }) }));
    } finally { DD.Priscilla.force(null); }
    return S();
  }
  function heroOf(defId) { return S().units.filter(function (u) { return u.defId === defId && u.kind === 'hero'; })[0] || null; }
  function postJob(t, d, id, target, level) {
    d.ap = 9;
    A().resetCooldowns(d);
    let sl = d.skills.filter(function (x) { return x.id === id; })[0];
    if (!sl) { sl = A().makeSlot(id, level || 1); d.skills.push(sl); }
    const why = DD.Combat.canUse(d, sl);
    const ok = why === true && DD.Combat.useSkill(d, sl, target.x, target.y);
    t.ok(ok, 'posted ' + id + ' on ' + target.name + (why === true ? '' : ' (' + why + ')'));
    return ok;
  }
  /** Everything a dry run could leak into: records, rules, units (statuses, cooldowns, overlays), objects, counters, RNG. */
  function deepSnap(s) {
    return JSON.stringify({
      data: s.data, rules: s.rules.map(function (r) { return [r.id, r.name, r.desc, r.turns]; }),
      units: s.units.map(function (u) {
        return [u.id, u.x, u.y, u.hp, u.block, u.ap, u.apBank, !!u.dead, !!u.downed,
          (u.statuses || []).map(function (x) { return [x.id, x.stacks, x.turns, x.data || null]; }),
          (u.skills || []).map(function (sl) { return sl.id + ':' + sl.cd; }), (u.overlays || []).map(function (o) { return o && o.id; })];
      }),
      objs: s.grid.tiles.filter(function (tl) { return tl.obj; }).map(function (tl) { return [tl.x, tl.y, tl.obj.id, tl.obj.label || '', tl.obj.data || null]; }),
      stats: s.stats, mut: s.mutations, log: s.log.length, hype: s.hype, rng: s.rng.getState(), round: s.round, result: s.result || null,
    });
  }
  /** Every real kind hook call while fn runs, in order: [{ uid, hook }] (a hooks object shared by kinds is wrapped once). */
  function hookCalls(fn) {
    const calls = [], undo = [], done = [];
    Object.keys(DD.defs.questKinds).forEach(function (id) {
      const k = DD.defs.questKinds[id];
      if (!k || !k.hooks || done.indexOf(k.hooks) >= 0) return;
      done.push(k.hooks);
      Object.keys(k.hooks).forEach(function (h) {
        const f = k.hooks[h];
        if (typeof f !== 'function') return;
        k.hooks[h] = function (q) { if (!DD.Act.simulating) calls.push({ uid: q.uid, hook: h }); return f.apply(this, arguments); };
        undo.push(function () { k.hooks[h] = f; });
      });
    });
    try { fn(); } finally { undo.forEach(function (u) { u(); }); }
    return calls;
  }
  function countBy(calls, hook) {
    const n = {};
    calls.forEach(function (c) { if (c.hook === hook) n[c.uid] = (n[c.uid] || 0) + 1; });
    return n;
  }
  function sealsOn(u) { return DD.Dorkhai.sealsOf(u); }

  T.suite('quests: review (h21) - both real kits: her sidequest and his jobs at once, one deed advances every record once in start order, the dry run leaks nothing, the final kill completes both, report(cs) and "== quests" agree', function (t) {
    if (!realReady(t)) return;
    const p0 = DD.problems.length;
    const s = realFight({ errand: 'pri_q_corpses', order: ['dorkhai', 'priscilla', 'test_knight'],
      heroes: [{ id: 'dorkhai', x: 2, y: 4, hp: 20 }, { id: 'priscilla', x: 3, y: 4 }, { id: 'test_knight', x: 5, y: 6 }],
      enemies: [{ id: 'test_grunt', x: 4, y: 4 }, { id: 'test_grunt', x: 6, y: 6 }, { id: 'test_grunt', x: 5, y: 2 }] });
    const d = heroOf('dorkhai'), p = heroOf('priscilla'), k = heroOf('test_knight');
    const g = s.units.filter(function (u) { return u.side === 'enemy'; });
    const side = DD.Priscilla.recordOf(p, s);
    t.ok(!!side && side.kind === 'pri_q_corpses' && side.status === 'open' && side.holder === p.id && side.giverId === null, 'her errand: Corpses, open, hers, no giver (her absent master)');
    t.ok(side.need >= 1 && side.need <= 2, 'need within the spare rule (3 foes: ≤ 2): ' + side.need);
    t.eq(DD.Combat.current(), d, 'premise: his turn first');
    postJob(t, d, 'dor_dead_alive', g[0]);
    postJob(t, d, 'dor_days_work', p);
    const bounty = Q().list(s, { kind: 'dor_q_bounty' })[0], work = Q().list(s, { kind: 'dor_q_work' })[0];
    t.ok(!!bounty && bounty.holder === null && bounty.subject === g[0].id && !!work && work.holder === p.id, 'a public WANTED notice and A Day\'s Work on her (her sidequest never blocks a job)');
    // 13.1.2: two rows for her, one in each section, her section first (her errand started first)
    const rows = Q().rows(s);
    const keys = rows.map(function (r) { return r.group.key; }).filter(function (key, i, a) { return a.indexOf(key) === i; });
    t.eq(keys.length, 2, 'two sections');
    t.ok(/^pri:/.test(keys[0]) && /^dor:/.test(keys[1]), 'her sidequest\'s section first, then his jobs (' + keys.join(' / ') + ')');
    t.eq(rows.filter(function (r) { return r.holder === p.id; }).length, 2, 'two rows name her: her errand and his job');
    t.eq(rows.map(function (r) { return r.group.title; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' / '), 'Priscilla\'s sidequest / Master Dorkhai\'s jobs', 'section titles');
    t.eq(rows.map(function (r) { return r.group.sub; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' / '), 'from her master / due at his next turn', 'section sub-lines');
    rows.forEach(function (r) { t.ok(r.text.length <= 30 && !PRONOUN.test(r.who) && !PRONOUN.test(r.progress), 'row "' + r.who + ' · ' + r.text + ' · ' + r.progress + '": ≤ 30, no pronoun'); });
    t.ok(Q().marksOf(p, s).some(function (m) { return m.mark === 'notice'; }) && Q().marksOf(g[0], s).some(function (m) { return m.mark === 'wanted'; }), 'his notice over her, the WANTED poster on the foe');

    // 13.1.3 previewed: her kill of the WANTED foe, on a dry-run copy
    const have0 = side.have, hp0 = d.hp;
    const heals = [], heal0 = A().heal;
    A().heal = function (src, tg, n, o) { const r = heal0.apply(this, arguments); heals.push((A().simulating ? 'sim ' : '') + (src && src.defId) + '>' + (tg && tg.defId) + ' ' + n + '=' + r + ' ' + (o && o.via)); return r; };
    const before = deepSnap(s);
    const sim = DD.Targeting.simulate(function (c) {
      A().damage(DD.Combat.byId(p.id), DD.Combat.byId(g[0].id), 999);
      const cp = DD.Combat.byId(p.id), cd = DD.Combat.byId(d.id);
      return { side: Q().byUid(c, side.uid).have, bounty: Q().byUid(c, bounty.uid).status + ':' + Q().byUid(c, bounty.uid).claimant,
        work: Q().byUid(c, work.uid).status, seals: sealsOn(cp), dhp: cd.hp, diff: Q().diff(s, c).length };
    });
    t.ok(!!sim, 'the dry run ran');
    t.eq(sim && sim.side, have0 + 1, 'copy: her own kill bagged on the spot');
    t.eq(sim && sim.bounty, 'done:' + p.id, 'copy: the bounty paid to her');
    t.eq(sim && sim.seals, 2, 'copy: two seals (the bounty and A Day\'s Work her 999 finished)');
    t.eq(sim && sim.dhp, Math.min(d.maxHp, hp0 + DD.Dorkhai.feeOf(d)), 'copy: the Admin Fee once (' + DD.Dorkhai.feeOf(d) + ' HP), not once per job');
    t.eq(deepSnap(s), before, 'the real state is deep-equal after the dry run (records, rules, units, objects, stats, counters, log, RNG)');

    // the real kill: each open record hears each event once, in start order; no logic RNG inside the dispatch
    // (the engine's own enemy loot draws on state.rng: only draws made inside the qst_board rule's hooks count here)
    const ruleHooks = s.rules.filter(function (r) { return r.id === Q().RULE_ID; })[0].hooks;
    let inRule = 0, ruleDraws = 0;
    const nx0 = s.rng.next, fk0 = s.rng.fork, rh0 = {};
    Object.keys(ruleHooks).forEach(function (h) {
      rh0[h] = ruleHooks[h];
      ruleHooks[h] = function () { inRule++; try { return rh0[h].apply(this, arguments); } finally { inRule--; } };
    });
    s.rng.next = function () { if (inRule) ruleDraws++; return nx0.apply(this, arguments); };
    s.rng.fork = function () { if (inRule) ruleDraws++; return fk0.apply(this, arguments); };
    let calls;
    try { calls = hookCalls(function () { A().damage(p, g[0], 999); }); } finally {
      s.rng.next = nx0; s.rng.fork = fk0;
      Object.keys(rh0).forEach(function (h) { ruleHooks[h] = rh0[h]; });
    }
    t.eq(ruleDraws, 0, 'no state.rng draw inside the dispatch (the piece, her bag, his pay)');
    const td = countBy(calls, 'onTakeDamage'), ad = countBy(calls, 'onAnyDeath');
    t.ok(Object.keys(td).every(function (uid) { return td[uid] === 1; }) && Object.keys(ad).every(function (uid) { return ad[uid] === 1; }),
      'every record heard each event at most once (onTakeDamage ' + JSON.stringify(td) + ', onAnyDeath ' + JSON.stringify(ad) + ')');
    const tdOrder = calls.filter(function (c) { return c.hook === 'onTakeDamage'; }).map(function (c) { return c.uid; });
    t.eq(tdOrder.join(), tdOrder.slice().sort(function (a, b) { return +a.slice(1) - +b.slice(1); }).join(), 'in start order (' + tdOrder.join(' ') + ')');
    t.ok(td[side.uid] === 1 || ad[side.uid] === 1, 'her sidequest heard the deed');
    t.eq(side.have, have0 + 1, 'real: her own kill bagged on the spot');
    t.ok(bounty.status === 'done' && bounty.claimant === p.id, 'real: the bounty paid to her');
    t.ok(work.status === 'done' && work.claimant === p.id, 'real: her damage finished A Day\'s Work');
    t.eq(sealsOn(p), 2, 'real: two seals on her (one per job)');
    t.eq(d.hp, Math.min(d.maxHp, hp0 + DD.Dorkhai.feeOf(d)), 'real: the Admin Fee fired once this round');
    t.ok(A().hasStatus(p, 'dor_seal') && (side.status === 'open' || side.status === 'done'), 'her record judged the same deed by its own rule');

    // the final kill completes both; the fight-end pass runs once and closes the rest
    if (side.status === 'open') {
      A().damage(k, g[1], 999);                     // not her kill: the specimen drops out of her reach
      t.ok(side.status === 'open', 'a far drop does not bag itself');
    }
    postJob(t, d, 'dor_dead_alive', g[2]);
    const bounty2 = Q().list(s, { kind: 'dor_q_bounty' })[1];
    if (g[1].dead === false) A().damage(k, g[1], 999);
    const fe = { n: 0 };
    const rule = s.rules.filter(function (r) { return r.id === Q().RULE_ID; })[0];
    const ce0 = rule.hooks.onCombatEnd;
    rule.hooks.onCombatEnd = function () { fe.n++; return ce0.apply(this, arguments); };
    let order = [];
    try {
      order = hookCalls(function () { A().damage(p, g[2], 999); });
    } finally { rule.hooks.onCombatEnd = ce0; }
    t.eq(s.result, 'victory', 'the last kill ended the fight');
    t.ok(order.some(function (c) { return c.uid === bounty2.uid && c.hook === 'onAnyDeath'; }), 'the final death reached the open records before the end');
    t.eq(side.status, 'done', 'the final kill completed her sidequest (' + side.have + '/' + side.need + ')');
    t.ok(bounty2.status === 'done' && bounty2.claimant === p.id, 'and the second bounty, paid to her');
    t.eq(s.data.quests.ended, 'victory', 'the fight-end pass ran');
    t.ok(fe.n >= 1, 'the rule\'s onCombatEnd fired ' + fe.n + ' times (once per non-dead unit); the pass ran once');
    t.eq(Q().list(s, { open: true }).length, 0, 'nothing open after the pass');
    t.ok(A().hasStatus(p, 'pri_gold_star') && sealsOn(p) === 3, 'both rewards on her: the Gold Star and 3 seals (the cap)');
    A().heal = heal0;
    t.eq(heals.filter(function (h) { return !/^sim /.test(h); }).map(function (h) { return h.replace(/ \d+=\d+ /, ' '); }).join(' | '), 'dorkhai>dorkhai lift:dorkhai | priscilla>priscilla lift:priscilla',
      'the only real heals: one Admin Fee (him, lift:dorkhai) and her biscuit (her, lift:priscilla): ' + heals.join(' | '));
    t.eq(d.hp, Math.min(d.maxHp, hp0 + DD.Dorkhai.feeOf(d)), 'still one Admin Fee this round (once a round)');

    // report(cs) and the sim's "== quests" read the same fight
    const rep = Q().report(s);
    t.eq(JSON.stringify(JSON.parse(JSON.stringify(rep))), JSON.stringify(rep), 'report(cs) survives a JSON round trip');
    t.eq(rep.records.map(function (r) { return r.kind + ':' + r.status + ':' + r.claimant; }).join(' '),
      'pri_q_corpses:done:priscilla dor_q_bounty:done:priscilla dor_q_work:done:priscilla dor_q_bounty:done:priscilla', 'report records: kinds, statuses, claimants (def ids)');
    t.eq(rep.records[1].giver + '/' + rep.records[0].giver, 'dorkhai/null', 'givers: his def id; her master: null');
    const SIM = window.DD_SIM;
    if (SIM && typeof SIM.recordQuests === 'function') {
      try {
        SIM.reset();
        SIM.startRun(['priscilla', 'dorkhai', 'test_knight']);
        SIM.recordQuests(rep, 'normal');
        const text = SIM.reportText([]);
        const line = function (re) { return text.split('\n').filter(function (l) { return re.test(l); })[0] || ''; };
        t.ok(/^ {2}dor_q_bounty +dorkhai +1 +2\.00 +100% /.test(line(/^ {2}dor_q_bounty /)), '"== quests": 2 bounties in 1 fight, 100% done: "' + line(/^ {2}dor_q_bounty /) + '"');
        t.ok(/^ {2}pri_q_corpses +priscilla +1 +1\.00 +100% /.test(line(/^ {2}pri_q_corpses /)), '"== quests": her errand done: "' + line(/^ {2}pri_q_corpses /) + '"');
        const per = line(/^ {2}priscilla +\d/);
        t.ok(/^ {2}priscilla +2\.00 +4\.00 /.test(per), '"== quests per hero": she held 2 (errand, job) and claimed 4: "' + per + '"');
        const raw = SIM.rawText();
        t.ok(raw.split('\n').indexOf('R\tqst.dor_q_bounty.normal.done\t2') >= 0 && raw.split('\n').indexOf('R\tqst.hero.priscilla.done\t4') >= 0, 'raw: R qst.dor_q_bounty.normal.done 2, R qst.hero.priscilla.done 4');
      } finally { SIM.reset(); }
    } else t.log('DD_SIM not loaded: the "== quests" read is skipped');
    t.eq(DD.problems.slice(p0).filter(function (x) { return /Error in|quest/i.test(x); }).join(' | '), '', 'no swallowed error or quest warning');
  });

  T.suite('quests: review (h21) - her down withdraws only his job and keeps her sidequest; a revive never reopens a closed record; a summon\'s kill pays its owner and drops her specimen', function (t) {
    if (!realReady(t)) return;
    const s = realFight({ errand: 'pri_q_corpses', order: ['dorkhai', 'priscilla', 'test_summoner'],
      heroes: [{ id: 'dorkhai', x: 2, y: 4 }, { id: 'priscilla', x: 3, y: 4 }, { id: 'test_knight', x: 2, y: 6 }, { id: 'test_summoner', x: 4, y: 6 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4 }, { id: 'test_grunt', x: 6, y: 6 }, { id: 'test_grunt', x: 7, y: 2 }, { id: 'test_grunt', x: 7, y: 7 }] });
    const d = heroOf('dorkhai'), p = heroOf('priscilla'), k = heroOf('test_knight'), sm = heroOf('test_summoner');
    const side = DD.Priscilla.recordOf(p, s);
    // 13.3: a summon's kill of a WANTED foe pays its owner hero; anyone's kill drops her specimen
    const hound = s.units.filter(function (u) { return u.defId === 'test_hound'; })[0];
    const g0 = s.units.filter(function (u) { return u.side === 'enemy'; })[0];
    postJob(t, d, 'dor_dead_alive', g0);
    const wanted = Q().list(s, { kind: 'dor_q_bounty' })[0];
    const specs0 = s.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'pri_specimen'; }).length;
    t.ok(!!hound && !!wanted, 'premise: the hound and a WANTED notice');
    if (hound && wanted) {
      A().damage(hound, g0, 999);
      t.ok(wanted.status === 'done' && wanted.claimant === sm.id, 'the hound\'s kill pays its owner (claimant ' + wanted.claimant + ')');
      t.ok(sealsOn(sm) === 1 && sealsOn(hound) === 0, 'the seal on the owner hero, never the summon');
      const specs1 = s.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'pri_specimen'; }).length;
      t.ok(specs1 === specs0 + 1 || side.have === 1, 'the summon\'s kill dropped her specimen (' + specs0 + ' → ' + specs1 + ', have ' + side.have + ')');
      t.ok(Q().rows(s).every(function (r) { return r.holder !== hound.id; }), 'no row names the summon as a holder');
    }
    postJob(t, d, 'dor_days_work', p);
    postJob(t, d, 'dor_escort', k);
    const work = Q().list(s, { kind: 'dor_q_work' })[0], esc = Q().list(s, { kind: 'dor_q_escort' })[0];
    A().damage(null, p, 999);
    t.ok(p.downed, 'premise: she is down');
    t.eq(work.status, 'withdrawn', 'his job on her: withdrawn');
    t.eq(side.status, 'open', 'her sidequest stays open (she bags again once revived)');
    t.eq(esc.status, 'open', 'a public notice on someone else is untouched');
    t.eq(Q().rows(s).filter(function (r) { return r.uid === side.uid; }).length, 1, 'her row stays in the tracker');
    // a closed record stays closed whatever happens next
    A().revive ? A().revive(p, 5, null) : A().heal(null, p, 5);
    t.eq(work.status, 'withdrawn', 'a revive never reopens the withdrawn job');
    t.eq(Q().progress(work, 99, 'test'), false, 'progress on a closed record: false');
    t.eq(Q().complete(work, p, 'test'), false, 'complete on a closed record: false');
  });

  T.suite('quests: review (h21) - Betty kills a WANTED foe that is also her corpse target: his leftovers heal, the specimen is Nibbled and still counts, the bounty pays Betty', function (t) {
    if (!realReady(t, ['betty'])) return;
    const s = realFight({ errand: 'pri_q_corpses', order: ['dorkhai', 'betty', 'priscilla'],
      heroes: [{ id: 'dorkhai', x: 2, y: 4 }, { id: 'priscilla', x: 1, y: 6 }, { id: 'betty', x: 4, y: 4 }],
      enemies: [{ id: 'test_grunt', x: 5, y: 4 }, { id: 'test_grunt', x: 7, y: 6 }, { id: 'test_grunt', x: 7, y: 2 }] });
    const d = heroOf('dorkhai'), b = heroOf('betty'), p = heroOf('priscilla');
    const g = s.units.filter(function (u) { return u.side === 'enemy'; })[0];
    const side = DD.Priscilla.recordOf(p, s);
    postJob(t, d, 'dor_dead_alive', g);
    const bounty = Q().list(s, { kind: 'dor_q_bounty' })[0];
    b.hp = Math.max(1, b.maxHp - 10);
    const hp0 = b.hp, l0 = s.log.length;
    A().damage(b, g, 999);
    const logs = s.log.slice(l0).map(function (e) { return e && e.text !== undefined ? e.text : String(e); });
    t.ok(b.hp > hp0, 'Betty\'s own kill still heals him (' + hp0 + ' → ' + b.hp + ')');
    t.ok(bounty.status === 'done' && bounty.claimant === b.id, 'the bounty pays Betty');
    t.ok(logs.some(function (x) { return /Betty eats the WANTED poster\. Payment stands\./.test(x); }), 'log: "Betty eats the WANTED poster. Payment stands."');
    const spec = s.grid.tiles.filter(function (tl) { return tl.obj && tl.obj.id === 'pri_specimen'; })[0];
    t.ok(!!spec && /\(Nibbled\)/.test(spec.obj.label || '') && side.status === 'open', 'her specimen dropped Nibbled (' + (spec && spec.obj.label) + ')');
    t.ok(Q().list(s, { open: true }).indexOf(side) >= 0 && side.have === 0, 'her sidequest still open: the drop waits for her to bag it (it still counts)');
  });

  /** AutoPlay's real moves while fn runs: [{ who, kind: 'skill' | 'move', x, y }]. */
  function apWatch(fn) {
    const C = DD.Combat, log = [], use = C.useSkill, move = C.move;
    C.useSkill = function (u, slot, x, y) { const ok = use.apply(this, arguments); if (ok && !A().simulating) log.push({ who: u.defId, kind: 'skill', id: slot && slot.id, x: x, y: y }); return ok; };
    C.move = function (u, x, y) { const ok = move.apply(this, arguments); if (ok && !A().simulating) log.push({ who: u.defId, kind: 'move', x: x, y: y }); return ok; };
    try { fn(); } finally { C.useSkill = use; C.move = move; }
    return log;
  }
  T.suite('quests: review (h21) - AutoPlay with the real kinds: Kiri shoots the WANTED foe first, spends her last AP to finish A Day\'s Work, ends her turn beside the escort client', function (t) {
    if (!realReady(t, ['kiri'])) return;
    if (!DD.AutoPlay || typeof DD.AutoPlay.takeTurn !== 'function') { t.skip('no AutoPlay'); return; }
    // A2: two grunts Kiri can kill with one arrow each; the notice goes on the one she would NOT shoot first
    function scene(postOn) {
      const s = realFight({ order: ['dorkhai', 'kiri'], heroes: [{ id: 'dorkhai', x: 1, y: 5 }, { id: 'kiri', x: 1, y: 4 }],
        enemies: [{ id: 'test_grunt', x: 4, y: 3 }, { id: 'test_grunt', x: 4, y: 5 }] });
      const gs = s.units.filter(function (u) { return u.side === 'enemy'; });
      gs.forEach(function (g) { g.hp = 4; });
      if (postOn != null) postJob(t, heroOf('dorkhai'), 'dor_dead_alive', gs[postOn]);
      DD.Combat.giveTurnTo(heroOf('kiri'));
      const shot = apWatch(function () { DD.AutoPlay.takeTurn(); }).filter(function (e) { return e.kind === 'skill'; })[0] || null;
      return { s: s, gs: gs, shot: shot };
    }
    const base = scene(null);
    t.ok(!!base.shot, 'premise: Kiri shoots without a notice (' + JSON.stringify(base.shot) + ')');
    if (base.shot) {
      const other = base.gs[0].x === base.shot.x && base.gs[0].y === base.shot.y ? 1 : 0;
      const w = scene(other);
      const b = Q().list(w.s, { kind: 'dor_q_bounty' })[0];
      t.ok(!!w.shot && w.shot.x === w.gs[other].x && w.shot.y === w.gs[other].y, 'with the WANTED notice on the other grunt, her first arrow goes there (' + JSON.stringify(w.shot) + ')');
      t.ok(!!b && b.status === 'done' && b.claimant === heroOf('kiri').id, 'and the bounty is hers');
    }
    // A3: Kiri ends beside the escort client while a foe stands within 2 of it
    function guard(post) {
      const s = realFight({ order: ['dorkhai', 'kiri', 'test_knight'], heroes: [{ id: 'dorkhai', x: 1, y: 7 }, { id: 'kiri', x: 1, y: 2 }, { id: 'test_knight', x: 3, y: 5 }],
        enemies: [{ id: 'test_grunt', x: 5, y: 5, hpMult: 6 }] });
      if (post) postJob(t, heroOf('dorkhai'), 'dor_escort', heroOf('test_knight'));
      DD.Combat.giveTurnTo(heroOf('kiri'));
      apWatch(function () { DD.AutoPlay.takeTurn(); });
      const kr = heroOf('kiri'), kn = heroOf('test_knight');
      const next = Math.abs(kr.x - kn.x) + Math.abs(kr.y - kn.y) === 1, at = kr.x + ',' + kr.y;
      if (DD.Combat.current() === kr) DD.Combat.endTurn();
      return { s: s, next: next, at: at };
    }
    // A2: a Day's Work holder spends its last AP on the hit that reaches the quota
    {
      const s = realFight({ order: ['dorkhai', 'kiri'], heroes: [{ id: 'dorkhai', x: 1, y: 6 }, { id: 'kiri', x: 1, y: 4 }],
        enemies: [{ id: 'test_grunt', x: 4, y: 4, hpMult: 4 }] });
      postJob(t, heroOf('dorkhai'), 'dor_days_work', heroOf('kiri'));
      const w = Q().list(s, { kind: 'dor_q_work' })[0];
      DD.Combat.giveTurnTo(heroOf('kiri'));
      const kr = heroOf('kiri');
      Q().progress(w, w.need - 3, 'test');
      kr.ap = 1;
      apWatch(function () { DD.AutoPlay.takeTurn(); });
      t.ok(w.status === 'done' && w.claimant === kr.id && kr.ap === 0, 'her last AP went on the arrow that finished the job (' + w.status + ', ' + w.have + '/' + w.need + ', AP ' + kr.ap + ')');
    }
    const g0 = guard(false);
    t.log('without the notice Kiri ends at ' + g0.at + (g0.next ? ' (beside the knight anyway)' : ''));
    const g1 = guard(true);
    const e = Q().list(g1.s, { kind: 'dor_q_escort' })[0];
    t.ok(g1.next, 'with the escort notice she ends her turn beside the client (' + g1.at + ')');
    t.ok(!!e && e.status === 'done' && e.claimant === heroOf('kiri').id, 'and the escort pays her (' + (e && e.status) + ')');
  });

  T.suite('quests: review (h21) - board marks of both kits on real looks (a humanoid, Phat Gus and Benedick\'s custom looks, Pebbles the quadruped) at every yaw: shapes only, no Math.random, no DD.safe warning', function (t) {
    if (!realReady(t, ['gus', 'benedick', 'pebbles'])) return;
    if (!DD.Sprites || !DD.Sprites.drawUnit || !DD.Iso) { t.skip('no renderer loaded'); return; }
    const s = realFight({ errand: 'pri_q_acorn', order: ['dorkhai', 'gus', 'priscilla'],
      heroes: [{ id: 'dorkhai', x: 2, y: 4 }, { id: 'priscilla', x: 3, y: 2 }, { id: 'gus', x: 3, y: 4, skills: ['gus_have_one'] }, { id: 'benedick', x: 2, y: 6 }, { id: 'pebbles', x: 4, y: 6 }],
      enemies: [{ id: 'test_grunt', x: 6, y: 4 }, { id: 'test_grunt', x: 7, y: 6 }] });
    const d = heroOf('dorkhai'), gus = heroOf('gus'), ben = heroOf('benedick'), peb = heroOf('pebbles'), p = heroOf('priscilla');
    const side = DD.Priscilla.recordOf(p, s);
    t.log('her errand: ' + (side && side.kind));
    postJob(t, d, 'dor_days_work', gus);
    postJob(t, d, 'dor_pest', ben);
    postJob(t, d, 'dor_escort', peb);
    postJob(t, d, 'dor_dead_alive', s.units.filter(function (u) { return u.side === 'enemy'; })[0]);
    const targets = [gus, ben, peb, d, s.units.filter(function (u) { return u.side === 'enemy'; })[0]];
    targets.forEach(function (u) { t.ok(Q().marksOf(u, s).length > 0 || u === d, u.name + ': marks ' + Q().marksOf(u, s).map(function (m) { return m.mark + '@' + m.at; }).join(',')); });
    const c = document.createElement('canvas');
    c.width = 240; c.height = 240;
    const ctx = c.getContext('2d');
    const proto = Object.getPrototypeOf(DD.Sprites.painter(ctx));
    const text = proto.text, rnd = Math.random;
    let inside = false, texts = 0, rnds = 0, drew = 0;
    const p0 = DD.problems.length;
    const wraps = [];
    targets.forEach(function (u) {
      (u.overlays || []).forEach(function (o) {
        if (!o || o.id !== Q().OVERLAY_ID) return;
        const f = o.draw;
        o.draw = function () { inside = true; drew++; try { return f.apply(this, arguments); } finally { inside = false; } };
        wraps.push(function () { o.draw = f; });
      });
    });
    proto.text = function () { if (inside) texts++; return text.apply(this, arguments); };
    Math.random = function () { if (inside) rnds++; return rnd(); };
    try {
      targets.forEach(function (u) {
        if (!u.vis && DD.FX.initVis) DD.FX.initVis(u);
        [0, 45, 90, 135, 180, 225, 270, 315, 37.5, 200].forEach(function (yaw, i) {
          DD.Iso.withYaw(yaw, function () { DD.Sprites.drawUnit(ctx, u, 120, 200, 2, 0.3 + i * 0.41); });
        });
      });
      // Benedick's other forms carry the overlay through a form change (ARCH §7.3)
      if (DD.Benedick && typeof DD.Benedick.setForm === 'function') {
        ['shell', 'dragon'].forEach(function (f) {
          t.tryRun('Benedick as ' + f, function () { DD.Benedick.setForm(ben, f); DD.Iso.withYaw(90, function () { DD.Sprites.drawUnit(ctx, ben, 120, 200, 2, 1.7); }); });
        });
      }
    } finally {
      proto.text = text; Math.random = rnd; wraps.forEach(function (w) { w(); });
    }
    t.ok(drew >= 40, 'the overlay drew on every marked look at every yaw (' + drew + ')');
    t.eq(texts, 0, 'never a g.text call (shapes only)');
    t.eq(rnds, 0, 'never Math.random');
    t.eq(DD.problems.slice(p0).filter(function (x) { return /qst|quest|overlay|paintMark/i.test(x); }).join(' | '), '', 'no DD.safe warning from a mark painter');
  });

  T.suite('quests: review (h21) - complete() handed a unit object from the real state inside a dry run pays the copy\'s unit, never the real one', function (t) {
    withKinds([killKind()], function () {
      const s = arena();
      const k = unitOf('test_knight');
      const q = Q().start(s, { kind: 'qst_t_kill', holder: k, need: 1, data: { target: 'test_grunt' } });
      const before = snapshot(s);
      const out = DD.Targeting.simulate(function (sim) {
        const ok = Q().complete(Q().byUid(sim, q.uid), k, 'stale');   // k: the REAL unit object, not the copy's
        return { ok: ok, copy: A().hasStatus(DD.Combat.byId(k.id), STAR), claimant: Q().byUid(sim, q.uid).claimant };
      });
      t.ok(out && out.ok && out.copy && out.claimant === k.id, 'the copy\'s record is done and the copy\'s knight holds the reward');
      t.ok(!A().hasStatus(k, STAR) && q.status === 'open', 'the real knight has no reward and the real record is open');
      t.eq(snapshot(s), before, 'the real state is deep-equal');
    });
  });

  T.suite('quests: review (h21) - S1 by fight kind: "== quests per hero" splits reward uptime by fight kind (T9: the star in normal fights, the seals in boss fights) and raw=1 carries it', function (t) {
    const SIM = window.DD_SIM;
    if (!SIM || typeof SIM.recordQuests !== 'function') { t.skip('tests/sim/sim.js (DD_SIM.recordQuests) is not loaded'); return; }
    const rec = { kind: 'qst_t_kill', owner: 'test', source: 'sidequest', giver: null, holder: 'test_knight', claimant: 'test_knight', need: 1, have: 1, pay: 1,
      status: 'done', stuck: false, round0: 1, doneRound: 2, closedRound: null, how: 'kill', extra: {} };
    try {
      SIM.reset();
      SIM.startRun(['test_knight']);
      SIM.recordQuests({ kind: 'normal', round: 5, result: 'victory', records: [rec], uptime: { test_knight: { turns: 24, held: { qst_t_star: 6 } } }, tally: {} }, 'normal');
      SIM.recordQuests({ kind: 'boss', round: 9, result: 'victory', records: [rec], uptime: { test_knight: { turns: 20, held: { qst_t_star: 15 } } }, tally: {} }, 'boss');
      SIM.recordQuests({ kind: 'elite', round: 4, result: 'victory', records: [rec], uptime: { test_knight: { turns: 5, held: { qst_t_star: 5 } } }, tally: {} }, 'elite');
      const text = SIM.reportText([]);
      const per = text.slice(text.indexOf('== quests per hero'), text.indexOf('== quests extras')).split('\n');
      const i = per.findIndex(function (l) { return /^ {2}test_knight /.test(l); });
      t.ok(i >= 0 && / qst_t_star 53% \(49 turns, 3 fights\)$/.test(per[i]), 'the all-fights line: 26 of 49 turns (' + per[i] + ')');
      t.eq((per[i + 1] || '').replace(/\s+/g, ' ').trim(), 'regular qst_t_star 25% (24 turns)', 'then regular fights: 6 of 24');
      t.eq((per[i + 2] || '').replace(/\s+/g, ' ').trim(), 'boss qst_t_star 75% (20 turns)', 'then boss fights: 15 of 20 (elite, 5 turns, under 20: no row)');
      const raw = SIM.rawText().split('\n');
      t.ok(raw.indexOf('R\tqst.hero.test_knight.k.boss.turns\t20') >= 0 && raw.indexOf('R\tqst.hero.test_knight.k.boss.held:qst_t_star\t15') >= 0 &&
        raw.indexOf('R\tqst.hero.test_knight.k.elite.held:qst_t_star\t5') >= 0, 'raw: R qst.hero.<id>.k.<fightKind>.turns / .held:<status>');
    } finally { SIM.reset(); }
  });

  // The grants' content-only fallbacks (addendum-quests §16), proved at run time: each grant is switched off for the
  // suite only (restored in finally, never left off) and the same fights are played with AutoPlay. Gated: revert=1.
  T.suite('quests: zz grant reverts (revert=1 only) - A1 / A2 / A3 off one at a time: fights still end cleanly, the records still close, the quest rates fall back', function (t) {
    if (t.param('revert', '0') !== '1') { t.skip('revert=1 only'); return; }
    if (!realReady(t, ['kiri', 'betty', 'buga', 'josiah']) || !DD.Encounter || !DD.AutoPlay) return;
    const n = Math.max(1, +t.param('n', 6) || 6);
    const encs = Object.keys(DD.defs.encounters).map(function (k) { return DD.defs.encounters[k]; })
      .filter(function (e) { return !/^(test_|mgt_|mg_)/.test(e.id) && e.kind !== 'boss' && e.act >= 1 && e.act <= 3 && !e.gauntlet && !e.finale; });
    const Qx = Q(), gain0 = Qx.gainOf, end0 = Qx.endValue;
    const flagged = Object.keys(DD.defs.statuses).filter(function (id) { return DD.defs.statuses[id].quest; });
    const flags = {};
    flagged.forEach(function (id) { flags[id] = DD.defs.statuses[id].quest; });
    function play(mode) {
      const rng = DD.RNG('qst-revert:' + n);
      const out = { fights: 0, wins: 0, pri: 0, priDone: 0, dor: 0, dorDone: 0, open: 0, errors: 0, ms: 0 };
      const t0 = performance.now();
      const p0 = DD.problems.length;
      if (/A1/.test(mode)) flagged.forEach(function (id) { delete DD.defs.statuses[id].quest; });
      if (/A2/.test(mode)) Qx.gainOf = function () { return 0; };
      if (/A3/.test(mode)) Qx.endValue = function () { return 0; };
      try {
        for (let i = 0; i < n; i++) {
          const enc = encs[rng.int(0, encs.length - 1)];
          const lvl = enc.act === 1 ? 2 : enc.act === 2 ? 3 : 5;
          const party = (/base/.test(mode) ? ['buga', 'betty', 'kiri', 'josiah'] : ['priscilla', 'dorkhai', 'kiri', 'betty']).map(function (id) {
            const h = DD.getHero(id);
            return DD.Combat.makeRunHero({ id: id, level: lvl, skills: h.startingSkills.map(function (sid) { return { id: sid, level: 1 }; }) });
          });
          const setup = DD.safe('build ' + enc.id, DD.Encounter.build, DD.Encounter, [enc, party, { rng: DD.RNG(rng.int(1, 1e9)), difficulty: 'normal', act: enc.act }]);
          if (!setup || !setup.grid) continue;
          DD.Combat.start(setup, { seed: rng.int(1, 1e9), headless: true, difficulty: 'normal', kind: enc.kind });
          const res = DD.AutoPlay.runBattle(30);
          const rep = Qx.report(DD.Combat.state);
          out.fights++;
          if (res && res.result === 'victory') out.wins++;
          rep.records.forEach(function (r) {
            if (r.status === 'open') out.open++;
            if (r.owner === 'priscilla' && r.kind !== 'pri_q_blank') { out.pri++; if (r.status === 'done') out.priDone++; }
            if (r.owner === 'dorkhai') { out.dor++; if (r.status === 'done') out.dorDone++; }
          });
        }
      } finally {
        flagged.forEach(function (id) { DD.defs.statuses[id].quest = flags[id]; });
        Qx.gainOf = gain0; Qx.endValue = end0;
      }
      out.errors = DD.problems.slice(p0).filter(function (x) { return /Error in|quest/i.test(x); }).length;
      out.ms = Math.round(performance.now() - t0);
      return out;
    }
    const line = function (m, o) {
      return m.padEnd(8) + ' fights ' + o.fights + ' wins ' + o.wins + ' · her errands done ' + o.priDone + '/' + o.pri + ' · his jobs paid ' + o.dorDone + '/' + o.dor +
        ' · left open ' + o.open + ' · errors ' + o.errors + ' · ' + (o.ms / Math.max(1, o.fights)).toFixed(0) + ' ms a fight';
    };
    ['all on', 'A1 off', 'A2 off', 'A3 off', 'A2A3 off', 'base'].forEach(function (m) {
      const o = play(m === 'all on' ? '' : m);
      t.log(line(m, o));
      t.ok(o.fights > 0 && o.open === 0 && o.errors === 0, m + ': fights end cleanly, every record closed, no errors');
    });
    t.ok(Qx.gainOf === gain0 && Qx.endValue === end0 && flagged.every(function (id) { return DD.defs.statuses[id].quest === flags[id]; }), 'every grant restored');
  });

  T.suite('quests: marks - a head mark is drawn enlarged (x1.5 or more) and lifted clear of the HP bar', function (t) {
    let scale = 0, lift = 0;
    const big = { id: 'qst_t_big', owner: 'test', source: 'sidequest', name: 'Test Big Mark',
      marks: function (q) { return [{ unitId: q.holder, mark: 'pin', color: '#4f5bd5' }]; },
      paintMark: function (g) { scale = g.ctx.getTransform().a; lift = g.ctx.getTransform().f; } };
    withKinds([big], function () {
      if (!DD.Sprites || !DD.Sprites.painter) { t.log('no renderer loaded'); return; }
      const s = arena();
      const k = unitOf('test_knight');
      Q().start(s, { kind: 'qst_t_big', holder: k });
      const c = document.createElement('canvas');
      c.width = 220; c.height = 220;
      const g = DD.Sprites.painter(c.getContext('2d'));
      g.head = { x: 0, y: -30, r: 8 };
      Q().drawMarks(g, 0, { unit: k });
      t.ok(scale >= 1.5, 'the head mark is painted at x' + scale.toFixed(2));
      t.ok(lift <= -30 - 8 - 12, 'and its anchor sits well above the head top (' + lift.toFixed(1) + ')');
    });
  });
})();
