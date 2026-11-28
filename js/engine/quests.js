/* Dungeons and Degenerates — js/engine/quests.js
 * DD.Quests (ARCHITECTURE §5.12; h21, normative spec .tmp/h21/addendum-quests.md §3-§12): the ONE quest piece. Heroes'
 * kits register quest kinds with core's DD.registerQuestKind; this piece only tracks, dispatches, shows, prices and
 * reports their records. Records live in state.data.quests (plain data: previews and dry runs copy it). The first
 * start of a fight adds the silent permanent rule qst_board, a hook source of every unit, which hands every damage,
 * heal, status, death, down, turn, skill use and round start to each open record's kind, and runs ONE fight-end pass
 * (the kinds' onFightEnd, then every open record closes 'over'). Its chip (a string name and desc, refreshed after
 * every change) is the tracker until the HUD panel lands. Marks are one unit overlay ('qst_marks') painted by the
 * kinds (shapes only). No RNG of any kind here: uids come from a counter in state. No module-level per-fight state
 * (the marks cache is a WeakMap keyed by the state object). No hero is named here.
 */
(function () {
  'use strict';
  const DD = window.DD;

  const RULE_ID = 'qst_board';
  const OVERLAY_ID = 'qst_marks';
  const ROUNDS = { normal: 5.5, elite: 7, boss: 9.5 };   // the sims' mean fight lengths 5.3 / 7.1 / 9.3-9.6 (BAL's knob)
  const STATUSES = ['open', 'done', 'failed', 'expired', 'void', 'withdrawn', 'over'];
  const CLOSES = ['failed', 'expired', 'void', 'withdrawn', 'over'];
  const HOOKS = ['onAnyDeath', 'onTakeDamage', 'onHealed', 'onStatusApplied', 'onStatusRemoved', 'onDowned', 'onTurnStart',
    'onTurnEnd', 'onSkillUsed', 'onRoundStart'];
  // the default closing words (a kind's row() gives its own: "✅ PAID (Silver)", "See me.", "Came down · no charge")
  const CLOSED_LABEL = { done: '✓ Done', failed: '✗ Failed', expired: 'Expired', void: 'VOID', withdrawn: 'Withdrawn', over: '—' };
  const HEAD_MARKS = 2, FEET_MARKS = 1, HEAD_GAP = 20, HEAD_LIFT = 16, MARK_SCALE = 1.6;

  function S() { return DD.Combat ? DD.Combat.state : null; }
  function simulating() { return !!(DD.Act && DD.Act.simulating); }
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function kindOf(id) { return DD.getQuestKind ? DD.getQuestKind(id) : null; }
  function active(u) { return !!u && !u.dead && !u.downed; }
  function idOf(x) { return x && typeof x === 'object' ? (x.id == null ? null : x.id) : (x == null ? null : x); }
  function bump(s) { if (s) s.mutations = (s.mutations || 0) + 1; }
  function emit(name, data) { if (!simulating() && DD.Events) DD.Events.emit(name, data); }
  function safe(q, what, fn, thisArg, args) { return DD.safe('quest ' + (q ? q.kind : '?') + ' ' + what, fn, thisArg, args); }

  /** This fight's quest root (make: create it on first use). */
  function root(s, make) {
    if (!s) return null;
    if (!s.data) { if (!make) return null; s.data = {}; }
    let qs = s.data.quests;
    if (!qs && make) qs = s.data.quests = { seq: 0, list: [], ended: null, since: null, round: 0, uptime: {}, tally: {} };
    return qs || null;
  }

  // ---- lookups ------------------------------------------------------------------------------------------------------
  /** The unit with that id (or that unit's id) in THAT state. */
  function unit(s, id) {
    s = s || S();
    id = idOf(id);
    if (!s || !s.units || id == null) return null;
    for (let i = 0; i < s.units.length; i++) if (s.units[i].id === id) return s.units[i];
    return null;
  }
  /** A summon's owner hero by u.ownerId (in s), else the unit itself (an id is looked up first). */
  function ownerOf(u, s) {
    s = s || S();
    if (u != null && typeof u !== 'object') u = unit(s, u);
    if (!u) return null;
    if (u.ownerId != null) { const o = unit(s, u.ownerId); if (o) return o; }
    return u;
  }
  function list(s, filter) {
    s = s || S();
    const qs = root(s);
    if (!qs) return [];
    if (typeof filter === 'function') return qs.list.filter(function (q) { return !!filter(q); });
    const f = filter || {};
    return qs.list.filter(function (q) {
      if (f.open !== undefined && (q.status === 'open') !== !!f.open) return false;
      if (f.status !== undefined && q.status !== f.status) return false;
      if (f.kind !== undefined && q.kind !== f.kind) return false;
      if (f.source !== undefined && q.source !== f.source) return false;
      if (f.holder !== undefined && q.holder !== idOf(f.holder)) return false;
      if (f.subject !== undefined && q.subject !== idOf(f.subject)) return false;
      if (f.giverId !== undefined && q.giverId !== idOf(f.giverId)) return false;
      if (f.claimant !== undefined && q.claimant !== idOf(f.claimant)) return false;
      if (f.owner !== undefined) { const k = kindOf(q.kind); if (!k || k.owner !== f.owner) return false; }
      return true;
    });
  }
  function holding(s, unitId, source) {
    const f = { open: true, holder: unitId };
    if (source) f.source = source;
    return list(s, f);
  }
  function pinnedOn(s, unitId) { return list(s, { open: true, subject: unitId }); }
  function byUid(s, uid) {
    const qs = root(s || S());
    if (!qs || uid == null) return null;
    for (let i = 0; i < qs.list.length; i++) if (qs.list[i].uid === uid) return qs.list[i];
    return null;
  }
  function anyOpen(s) {
    const qs = root(s || S());
    if (!qs) return false;
    for (let i = 0; i < qs.list.length; i++) if (qs.list[i].status === 'open') return true;
    return false;
  }

  // ---- the rule and the refresh ------------------------------------------------------------------------------------
  function ruleOf(s) {
    const rs = s && s.rules;
    if (!rs) return null;
    for (let i = 0; i < rs.length; i++) if (rs[i] && rs[i].id === RULE_ID) return rs[i];
    return null;
  }
  function ensureRule(s) {
    if (!s || ruleOf(s)) return;
    const r = { id: RULE_ID, name: '📋 Quests (1 open)', icon: '📋', silent: true, turns: -1, tracker: true, desc: '', hooks: RULE_HOOKS };
    if (S() === s && DD.Act && DD.Act.addRule) DD.Act.addRule(r);
    else { (s.rules || (s.rules = [])).push(r); bump(s); }
  }
  /** The rule's chip is the tracker until the HUD panel lands (H1): a string name and one desc line per row. */
  function syncRule(s) {
    const r = ruleOf(s);
    if (!r) return;
    const rs = rows(s);
    let open = 0;
    list(s).forEach(function (q) { if (q.status === 'open') open++; });
    const name = '📋 Quests (' + open + ' open)';
    const desc = rs.length ? rs.map(function (w) { return w.icon + ' ' + w.who + ' · ' + w.text + ' · ' + w.progress; }).join('\n') : 'No quests.';
    if (r.name !== name || r.desc !== desc) { r.name = name; r.desc = desc; bump(s); }
  }
  /** After every change and every dispatched event: stuck for open records; the chip and the overlays (real only). */
  function refresh(s) {
    const qs = root(s);
    if (!qs) return;
    for (let i = 0; i < qs.list.length; i++) {
      const q = qs.list[i];
      if (q.status !== 'open') continue;
      const k = kindOf(q.kind);
      if (!k || typeof k.stuck !== 'function') continue;
      const st = !!safe(q, 'stuck', k.stuck, k, [q, s]);
      if (st !== q.stuck) { q.stuck = st; bump(s); }
    }
    if (simulating()) return;
    syncRule(s);
    ensureOverlays(s);
  }

  // ---- records ---------------------------------------------------------------------------------------------------------
  function start(s, spec) {
    s = s || S();
    spec = spec || {};
    const k = kindOf(spec.kind);
    if (!k) { DD.warn('DD.Quests.start: unknown quest kind "' + spec.kind + '"'); return null; }
    if (!s) return null;
    const qs = root(s, true);
    const need = spec.need === undefined ? 1 : Math.max(0, Math.floor(num(spec.need)));
    const pay = spec.pay === undefined ? 1 : Math.max(0, num(spec.pay));
    const q = {
      uid: 'q' + (++qs.seq), kind: k.id, source: k.source, giverId: idOf(spec.giverId),
      holder: k.public ? null : idOf(spec.holder), subject: idOf(spec.subject),
      name: '', icon: spec.icon || k.icon || '📜',
      need: need, have: 0, pay: pay, status: 'open', stuck: false, claimant: null,
      round0: s.round || 0, doneRound: null, closedRound: null, how: null,
      data: spec.data && typeof spec.data === 'object' ? spec.data : {},
    };
    q.name = spec.name !== undefined ? String(spec.name)
      : typeof k.name === 'function' ? String(safe(q, 'name', k.name, k, [q, s]) || k.id) : String(k.name || k.id);
    if (qs.since == null) qs.since = s.round || 0;
    qs.list.push(q);
    bump(s);
    ensureRule(s);
    if (typeof k.onStart === 'function') safe(q, 'onStart', k.onStart, k, [q, s]);
    refresh(s);
    emit('quest:start', { uid: q.uid, kind: q.kind, quest: q });
    return q;
  }

  /** The cosmetic "you've got a quest" beat a giver calls after its own post (real only; the holder's quest_given bark). */
  function announce(q) {
    if (!q || simulating() || !q.giverId || !q.holder || q.holder === q.giverId) return false;
    const h = unit(S(), q.holder);
    if (!active(h) || h.kind !== 'hero') return false;
    const def = DD.getHero(h.defId);
    if (!def || !def.barks || !def.barks.quest_given) return false;
    return !!DD.Act.maybeBark(h, 'quest_given', 0.6);
  }

  function progressIn(s, q, n, how, by) {
    if (!q || q.status !== 'open') return false;
    q.have = Math.max(0, num(q.have) + num(n));
    bump(s);
    emit('quest:progress', { uid: q.uid, kind: q.kind, quest: q, n: num(n), how: how == null ? null : how });
    if (q.need > 0 && q.have >= q.need) return completeIn(s, q, by != null ? by : q.holder, how);
    refresh(s);
    return false;
  }
  function completeIn(s, q, by, how) {
    if (!q || q.status !== 'open') return false;
    const k = kindOf(q.kind);
    // [review h21] a unit object is looked up by id in THIS state first: a kind handing over a unit from another state
    // (the real one inside a dry run) still pays the copy's unit, so a preview never lands its reward on the real fight
    const byU = by != null && typeof by === 'object' ? unit(s, by) || by : unit(s, by);
    const cu = byU ? ownerOf(byU, s) : null;
    // the status FIRST: a second event of the same action finds it closed (the reward lands once)
    q.status = 'done';
    q.claimant = cu ? cu.id : idOf(by);
    q.doneRound = s ? s.round || 0 : null;
    q.how = how == null ? null : String(how);
    q.stuck = false;
    bump(s);
    if (k && typeof k.onDone === 'function') safe(q, 'onDone', k.onDone, k, [q, s, cu, how]);
    if (!simulating()) {
      if (cu && q.giverId && cu.id !== q.giverId && active(cu) && cu.kind === 'hero') {
        const def = DD.getHero(cu.defId);
        if (def && def.barks && def.barks.quest_done) DD.Act.maybeBark(cu, 'quest_done', 0.5);
      }
      emit('quest:done', { uid: q.uid, kind: q.kind, quest: q, claimant: q.claimant, how: q.how });
    }
    refresh(s);
    return true;
  }
  function closeIn(s, q, status, how) {
    if (!q || q.status !== 'open') return false;
    if (CLOSES.indexOf(status) < 0) { DD.warn('DD.Quests.close: bad status "' + status + '" for ' + q.uid + ' (' + q.kind + ')'); return false; }
    const k = kindOf(q.kind);
    q.status = status;
    q.closedRound = s ? s.round || 0 : null;
    q.how = how == null ? null : String(how);
    bump(s);
    if (k && typeof k.onClose === 'function') safe(q, 'onClose', k.onClose, k, [q, s, status]);
    emit('quest:closed', { uid: q.uid, kind: q.kind, quest: q, status: status, how: q.how });
    refresh(s);
    return true;
  }
  function closeAll(s, filter, status, how) {
    s = s || S();
    if (CLOSES.indexOf(status) < 0) { DD.warn('DD.Quests.closeAll: bad status "' + status + '"'); return 0; }
    let n = 0;
    list(s, filter).forEach(function (q) { if (q.status === 'open' && closeIn(s, q, status, how)) n++; });
    return n;
  }

  // ---- dispatch (the rule's hooks) -----------------------------------------------------------------------------------
  /** Each engine event reaches each open record once, in start order, over a snapshot (a record started here waits). */
  function fireKinds(s, hook, args) {
    const qs = root(s);
    if (!qs || !qs.list.length) return;
    const snap = [];
    for (let i = 0; i < qs.list.length; i++) if (qs.list[i].status === 'open') snap.push(qs.list[i]);
    if (!snap.length) return;
    for (let i = 0; i < snap.length; i++) {
      const q = snap[i];
      if (q.status !== 'open') continue;
      const k = kindOf(q.kind);
      const fn = k && k.hooks ? k.hooks[hook] : null;
      if (typeof fn === 'function') safe(q, hook, fn, k, [q, s].concat(args));
    }
    refresh(s);
  }
  /** Uptime (real only): every hero turn start after the first record; quest: 'reward' statuses held. */
  function countUptime(s, u) {
    const qs = root(s);
    if (!qs || qs.since == null || simulating() || !u || u.kind !== 'hero') return;
    const e = qs.uptime[u.id] || (qs.uptime[u.id] = { def: u.defId, turns: 0, held: {} });
    e.turns++;
    (u.statuses || []).forEach(function (st) {
      const d = DD.getStatus(st.id);
      if (d && d.quest === 'reward') e.held[st.id] = (e.held[st.id] || 0) + 1;
    });
  }
  /** The ONE fight-end pass (real only): the kinds' onFightEnd, then every record still open closes 'over'. */
  function fightEnd(s, result) {
    const qs = root(s);
    if (!qs || qs.ended || simulating()) return;
    qs.ended = result || s.result || 'victory';
    const snap = qs.list.filter(function (q) { return q.status === 'open'; });
    snap.forEach(function (q) {
      if (q.status !== 'open') return;
      const k = kindOf(q.kind);
      if (k && typeof k.onFightEnd === 'function') safe(q, 'onFightEnd', k.onFightEnd, k, [q, s, qs.ended]);
    });
    qs.list.slice().forEach(function (q) { if (q.status === 'open') closeIn(s, q, 'over', 'fight end'); });
    refresh(s);
  }
  // shared by every qst_board rule (functions are shared by the copies, like every rule's)
  const RULE_HOOKS = {
    onAnyDeath: function (none, dead, d) { fireKinds(S(), 'onAnyDeath', [dead, d]); },
    onTakeDamage: function (d) { fireKinds(S(), 'onTakeDamage', [d]); },
    onHealed: function (u, n, src) { fireKinds(S(), 'onHealed', [u, n, src || null]); },
    onStatusApplied: function (u, inst, src) { fireKinds(S(), 'onStatusApplied', [u, inst, src || null]); },
    onStatusRemoved: function (u, inst, reason) { fireKinds(S(), 'onStatusRemoved', [u, inst, reason]); },
    onDowned: function (u, d) { fireKinds(S(), 'onDowned', [u, d]); },
    onTurnStart: function (u) {
      const s = S();
      fireKinds(s, 'onTurnStart', [u]);
      refresh(s);
      countUptime(s, u);
    },
    onTurnEnd: function (u) { fireKinds(S(), 'onTurnEnd', [u]); },
    onSkillUsed: function (ctx) { fireKinds(S(), 'onSkillUsed', [ctx ? ctx.user : null, ctx]); },
    onRoundStart: function (u, round) {
      const s = S(), qs = root(s);
      if (!qs || qs.round === round) return;   // fireAll calls a rule once per active unit: the first call only
      qs.round = round;
      fireKinds(s, 'onRoundStart', [round]);
    },
    // only fired once RULES grants Q5 (deferred, D14): dispatched the same way if it ever is
    onObjectDestroyed: function (obj, tile, src) { fireKinds(S(), 'onObjectDestroyed', [obj, tile, src]); },
    onCombatEnd: function (u, result) { fightEnd(S(), result); },
  };

  // ---- rows (the tracker's model, pure) --------------------------------------------------------------------------------
  function heroColor(u) {
    const d = u && u.kind === 'hero' ? DD.getHero(u.defId) : null;
    return d && d.color ? d.color : null;
  }
  function pips(have, need) {
    const h = Math.max(0, Math.min(need, Math.floor(have)));
    return new Array(h + 1).join('●') + new Array(need - h + 1).join('○');
  }
  function groupOf(q, s, k) {
    const g = k && typeof k.group === 'function' ? safe(q, 'group', k.group, k, [q, s]) : null;
    if (g && g.key != null) return { key: String(g.key), title: String(g.title || ''), sub: String(g.sub || ''), icon: g.icon || (k && k.icon) || '📜' };
    const owner = k && DD.getHero(k.owner);
    const title = (owner ? owner.name + '\'s ' : '') + (q.source === 'job' ? 'jobs' : 'sidequest');
    return { key: q.source + ':' + (q.giverId || (k && k.owner) || q.kind), title: title, sub: '', icon: (k && k.icon) || '📜' };
  }
  function rowOf(q, s) {
    s = s || S();
    if (!q) return null;
    const k = kindOf(q.kind);
    const h = q.holder != null ? unit(s, q.holder) : null;
    const who = h ? String(h.name) : q.holder != null ? String(q.holder) : 'Any ally';
    const words = who.split(/\s+/);
    const short = who.length <= 10 ? who : words[words.length - 1];
    let progress, tone;
    if (q.status === 'open') {
      if (q.stuck) { progress = '✗ can\'t finish'; tone = 'grey'; }
      else if (q.need <= 0) { progress = '—'; tone = 'grey'; }
      else { progress = q.need <= 4 ? pips(q.have, q.need) + (q.need > 1 ? ' ' + Math.min(q.have, q.need) + '/' + q.need : '') : Math.min(q.have, q.need) + '/' + q.need; tone = 'open'; }
    } else {
      progress = CLOSED_LABEL[q.status] || q.status;
      tone = q.status === 'done' ? 'done' : q.status === 'failed' ? 'bad' : 'grey';
    }
    const row = {
      uid: q.uid, kind: q.kind, group: groupOf(q, s, k), icon: q.icon, who: who, short: short, color: heroColor(h),
      text: q.name, progress: progress, tone: tone, stuck: !!q.stuck, status: q.status, holder: q.holder, subject: q.subject, mark: null,
    };
    if (k && typeof k.row === 'function') {
      const r = safe(q, 'row', k.row, k, [q, s]);
      if (r && typeof r === 'object') ['text', 'progress', 'icon', 'tone', 'mark'].forEach(function (f) { if (r[f] != null) row[f] = r[f]; });
    }
    row.text = String(row.text);
    row.progress = String(row.progress);
    return row;
  }
  /** Every open record plus every closed one whose kind keeps its row, grouped (sections in first-start order). */
  function rows(s) {
    s = s || S();
    const out = [], order = {};
    let n = 0;
    list(s).forEach(function (q) {
      const k = kindOf(q.kind);
      if (q.status !== 'open' && !(k && k.keep)) return;
      const r = rowOf(q, s);
      if (!r) return;
      if (order[r.group.key] === undefined) order[r.group.key] = n++;
      out.push(r);
    });
    return out.map(function (r, i) { return { r: r, i: i }; })
      .sort(function (a, b) { return order[a.r.group.key] - order[b.r.group.key] || a.i - b.i; })
      .map(function (x) { return x.r; });
  }

  // ---- marks (one overlay per marked unit; kinds paint shapes) ------------------------------------------------------
  const markCache = new WeakMap();   // state → { m: mutations, by: { unitId: [marks] } }: derived, never state
  function allMarks(s) {
    if (!s) return {};
    const c = markCache.get(s);
    if (c && c.m === s.mutations) return c.by;
    const by = {};
    list(s, { open: true }).forEach(function (q) {
      const k = kindOf(q.kind);
      if (!k || typeof k.marks !== 'function') return;
      const ms = safe(q, 'marks', k.marks, k, [q, s]);
      if (!Array.isArray(ms)) return;
      ms.forEach(function (m) {
        if (!m || m.unitId == null) return;
        (by[m.unitId] || (by[m.unitId] = [])).push({ uid: q.uid, kind: q.kind, mark: m.mark, color: m.color || null, at: m.at === 'feet' ? 'feet' : 'head' });
      });
    });
    // at most two marks above the head and one at the feet (record order); the tracker carries the rest
    for (const id in by) {
      let h = 0, f = 0;
      by[id] = by[id].filter(function (m) { return m.at === 'feet' ? f++ < FEET_MARKS : h++ < HEAD_MARKS; });
    }
    markCache.set(s, { m: s.mutations, by: by });
    return by;
  }
  function marksOf(u, s) {
    s = s || S();
    const id = idOf(u);
    if (!s || id == null) return [];
    return (allMarks(s)[id] || []).slice();
  }
  function ensureOverlays(s) {
    const by = allMarks(s);
    for (const id in by) {
      const u = unit(s, id);
      if (!u || !by[id].length) continue;
      const ov = u.overlays || (u.overlays = []);
      if (!ov.some(function (o) { return o && o.id === OVERLAY_ID; })) ov.push({ id: OVERLAY_ID, draw: drawMarks });
    }
  }
  function hash(str) {
    let h = 7;
    str = String(str);
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100003;
    return h;
  }
  /** A kind without paintMark still shows its mark: a small pin in the mark's colour (shapes only). */
  function defaultMark(g, t, mark, o) {
    const c = mark.color || '#ffd34d';
    if (mark.at === 'feet') { g.ellipse(o.x, o.y, 11, 5, null, c); return; }
    g.poly([{ x: o.x - 4, y: o.y - 9 + o.bob }, { x: o.x + 4, y: o.y - 9 + o.bob }, { x: o.x, y: o.y + o.bob }], c);
    g.circle(o.x, o.y - 10 + o.bob, 3, c);
  }
  /** The qst_marks overlay painter: reads marksOf(unit) live; never text, never an emoji, never Math.random. */
  function drawMarks(g, t, o) {
    const u = o && o.unit, s = S();
    if (!u || !s || !g || unit(s, u.id) !== u) return;
    const ms = marksOf(u, s);
    if (!ms.length) return;
    let hx = 0, hy;
    if (g.head && isFinite(g.head.y)) { hx = num(g.head.x); hy = g.head.y - num(g.head.r); }
    else {
      const M = DD.Sprites && DD.Sprites.metrics ? DD.Sprites.metrics(u) : null;
      hy = -(M && M.height > 0 ? M.height / (M.scale || 1) : 44);
    }
    hy -= HEAD_LIFT;   // clears the HP bar as well as the head
    const phase = (hash(u.id) % 628) / 100;
    const time = num(t);
    let hi = 0;
    ms.forEach(function (m) {
      const k = kindOf(m.kind);
      const feet = m.at === 'feet';
      const ax = feet ? 0 : hx, ay = feet ? 0 : hy - HEAD_GAP * hi;
      if (!feet) hi++;
      const fn = k && typeof k.paintMark === 'function' ? k.paintMark : defaultMark;
      g.ctx.save();
      let at;
      if (feet) at = { x: 0, y: 0, unit: u, phase: phase, bob: 0 };
      else {
        // head marks: drawn MARK_SCALE times larger about their anchor, on a pale pulsing halo, so they read at a glance
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + phase);
        g.ctx.translate(ax, ay);
        g.ctx.scale(MARK_SCALE, MARK_SCALE);
        g.circle(0, -5, 8.5, 'rgba(255,250,225,' + (0.55 + 0.2 * pulse).toFixed(2) + ')', null);
        at = { x: 0, y: 0, unit: u, phase: phase, bob: 1.5 * Math.sin(time * 2.2 + phase) };
      }
      safe(m, 'paintMark', fn, k, [g, time, m, at]);
      g.ctx.restore();
    });
  }

  // ---- AutoPlay maths (pure) ----------------------------------------------------------------------------------------
  /** Rounds still to play, this one included: the clock (ROUNDS), from round 2 also how fast the party really kills. */
  function roundsLeft(s) {
    s = s || S();
    if (!s) return 0;
    const fk = s.kind === 'boss' ? 'boss' : s.kind === 'elite' ? 'elite' : 'normal';
    const r = Math.max(1, s.round || 1);
    let est = Q.ROUNDS[fk] - r + 1;
    if (r > 1) {
      let foeHp = 0, dealt = 0;
      const stats = (s.stats && s.stats.units) || {};
      (s.units || []).forEach(function (u) {
        if (!u.dead && !u.downed && u.side === 'enemy') foeHp += (u.hp || 0) + (u.block || 0);
        const st = stats[u.id];
        if (st && u.side === 'hero') dealt += st.dmg || 0;
      });
      est = Math.min(est, foeHp / Math.max(10, dealt / (r - 1)) + 0.5);
    }
    const top = Math.max(Q.ROUNDS.normal, Q.ROUNDS.elite, Q.ROUNDS.boss);
    return Math.max(1, Math.min(top, est));
  }
  function diff(real, sim) {
    const out = [];
    list(sim).forEach(function (q) {
      const r = byUid(real, q.uid);
      if (!r) { out.push({ uid: q.uid, kind: q.kind, holder: q.holder, from: 0, to: q.have, done: q.status === 'done', status: q.status, created: true }); return; }
      if (r.have === q.have && r.status === q.status) return;
      out.push({ uid: q.uid, kind: q.kind, holder: q.holder, from: r.have, to: q.have, done: q.status === 'done' && r.status !== 'done', status: q.status, created: false });
    });
    return out;
  }
  function gainOf(real, sim, actor) {
    let g = 0;
    list(real, { open: true }).forEach(function (r) {
      const k = kindOf(r.kind), q = byUid(sim, r.uid);
      if (!k || !q || r.stuck) return;
      const h = r.holder != null ? unit(real, r.holder) : null;
      if (h && actor && DD.Grid && DD.Grid.hostile(actor, h)) return;   // a record held across the line is not ours
      const per = num(typeof k.worth === 'function' ? safe(r, 'worth', k.worth, k, [r, real]) : 0) / Math.max(1, r.need);
      if (q.status === 'open' || q.status === 'done') {
        const to = q.status === 'done' ? r.need : Math.min(q.have, r.need);
        g += (to - r.have) * per;
        if (q.status === 'open' && typeof k.potential === 'function') {
          g += 0.5 * per * (num(safe(q, 'potential', k.potential, k, [q, sim])) - num(safe(r, 'potential', k.potential, k, [r, real])));
        }
      } else if (typeof k.closeCost === 'function') g -= num(safe(r, 'closeCost', k.closeCost, k, [r, real, q.status]));
    });
    return isFinite(g) ? g : 0;
  }
  function endValue(u, x, y) {
    const s = S();
    if (!s || !u) return 0;
    let v = 0;
    list(s, { open: true }).forEach(function (q) {
      if (q.stuck) return;
      const k = kindOf(q.kind);
      if (k && typeof k.endValue === 'function') v += num(safe(q, 'endValue', k.endValue, k, [q, s, u, x, y]));
    });
    return v;
  }

  // ---- tallies and the sim's report -----------------------------------------------------------------------------------
  function tally(s, key, n) {
    s = s || S();
    if (!s || key == null) return 0;
    if (simulating()) { const qs0 = root(s); return qs0 ? num(qs0.tally[key]) : 0; }
    const qs = root(s, true);
    qs.tally[key] = num(qs.tally[key]) + num(n === undefined ? 1 : n);
    return qs.tally[key];
  }
  function defIdOf(s, id) { const u = id != null ? unit(s, id) : null; return u ? u.defId : null; }
  function report(s) {
    s = s || S();
    if (!s) return null;
    const qs = root(s);
    const out = { kind: s.kind || 'normal', round: s.round || 0, result: s.result || null, records: [], uptime: {}, tally: {} };
    if (!qs) return out;
    qs.list.forEach(function (q) {
      const k = kindOf(q.kind);
      const extra = {};
      if (k && typeof k.report === 'function') {
        const x = safe(q, 'report', k.report, k, [q, s]);
        if (x && typeof x === 'object') for (const f in x) if (isFinite(+x[f]) && x[f] !== null && x[f] !== '') extra[f] = +x[f];
      }
      out.records.push({
        kind: q.kind, owner: k ? k.owner : null, source: q.source, giver: defIdOf(s, q.giverId), holder: defIdOf(s, q.holder),
        claimant: defIdOf(s, q.claimant), need: q.need, have: q.have, pay: q.pay, status: q.status, stuck: !!q.stuck,
        round0: q.round0, doneRound: q.doneRound, closedRound: q.closedRound, how: q.how == null ? null : String(q.how), extra: extra,
      });
    });
    for (const id in qs.uptime) {
      const e = qs.uptime[id], u = unit(s, id), o = u ? ownerOf(u, s) : null;
      const def = (o && o.defId) || e.def;
      const t = out.uptime[def] || (out.uptime[def] = { turns: 0, held: {} });
      t.turns += num(e.turns);
      for (const st in e.held) t.held[st] = num(t.held[st]) + num(e.held[st]);
    }
    for (const key in qs.tally) out.tally[key] = num(qs.tally[key]);
    return out;
  }

  const Q = {
    stub: false,
    RULE_ID: RULE_ID, OVERLAY_ID: OVERLAY_ID,
    ROUNDS: ROUNDS, STATUSES: STATUSES, HOOKS: HOOKS,
    start: start,
    announce: announce,
    progress: function (q, n, how, by) { return progressIn(S(), q, n, how, by); },
    complete: function (q, by, how) { return completeIn(S(), q, by, how); },
    close: function (q, status, how) { return closeIn(S(), q, status, how); },
    closeAll: closeAll,
    list: list, holding: holding, pinnedOn: pinnedOn, byUid: byUid, anyOpen: anyOpen,
    unit: unit, ownerOf: ownerOf,
    roundsLeft: roundsLeft,
    rows: rows, rowOf: rowOf,
    marksOf: marksOf, drawMarks: drawMarks,
    diff: diff, gainOf: gainOf, endValue: endValue,
    tally: tally, report: report,
    kind: function (id) { return kindOf(id); },
    // the Q0 fallback only (a hero file's DD.afterLoad when core's registry is missing); never called at load time
    registerKind: function (def) {
      if (DD.registerQuestKind) return DD.registerQuestKind(def);
      if (!def || !def.id) return def;
      (DD.defs.questKinds || (DD.defs.questKinds = {}))[def.id] = def;
      return def;
    },
  };
  DD.Quests = Q;
})();
