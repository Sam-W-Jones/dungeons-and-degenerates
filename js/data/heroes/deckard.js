/* Dungeons and Degenerates — js/data/heroes/deckard.js
 * Deckard the Trustworthy, Human Fey Warlock (he/him; h23, the 23rd hero; available from the start). A beguiler: charm,
 * swap-and-confuse, dazzle and mark from range, and a Dread form he chooses to enter. Spec: .tmp/h23/addendum-deckard.md.
 * - THE DREAD FORM (the user's correction, plan D17: it BUFFS HIM and ENEMIES FEAR HIM): Drop the Smile (1 AP) puts dec_dread
 *   on him for 2 turns, the one he casts it on counting (the cane adds one): +2 damage with every skill hit, 2 less damage
 *   from every skill hit he takes (1 before the v3.7 lift), and every damaging skill hit of his (the basic included, Dec 2) Frightens the foe. He is never
 *   afraid, never weakened, and nothing about the form costs him anything near foes.
 * - dec_fear (Frightened) sits on FOES (the user, Dec 2: "Flee"): on its next turn the foe FLEES, its full move away from him
 *   over safe ground (never onto a hazard, a ledge or a trigger tile, never through a wall), and that turn it never attacks
 *   him: it aims nothing at him (the status `shuns` him, Dec 4) and its hits on him land for nothing; otherwise its hits on
 *   him deal half damage. Bosses and immovable foes stand their ground: half damage only. Not stun-like and not one of
 *   Master Dorkhai's Pest Control controls (nothing here reads another hero).
 * - Dread Dividend (his ONE conditional heal, Nov 18): once a round, when a foe he Frightened is defeated, he heals himself
 *   5 (7 with the Silk Waistcoat; 4 / 6 before the Dec 2 tune), labelled 'lift:deckard' and behind an active() check. Never a button, a threshold
 *   or a revive. Healers of others stay Ellaria, Josiah and Valdris.
 * - He never betrays: nothing of his hurts or forces an ally. No Strings Attached costs only HIM HP; Fair Trade swaps him
 *   with a FOE; Gracious Exit moves only him. The doubt ("it is never entirely clear...") is cosmetic barks, once each a
 *   fight, on DD.rng, never while simulating. Fey, not infernal: deal, terms, favour, gift, glamour.
 * Registers: hero deckard, 11 skills (dec_*), 2 statuses, 3 items, 3 tips. No summons or objects. Engine: Frightened declares
 *   `shuns` (DD.Targeting.shuns, read by targeting.js and ai.js; the Dec 4 tune fix, docs/notes/hero-deckard.md "Deviations").
 * Public helpers for tests / the sim: DD.Deckard (stats(cs) = D18 kit counters, painters, constants).
 */
(function () {
  'use strict';
  const DD = window.DD;
  const U = DD.util;

  const HERO = 'deckard';
  const DREAD = 'dec_dread', FEAR = 'dec_fear';
  const CANE = 'dec_cane', COAT = 'dec_waistcoat', RING = 'dec_ring';
  const FORM_DMG = 2;            // +damage with every skill hit while in the form
  const TAKEN = -2;              // damage taken per skill hit while in the form (v3.7 lift: -1 -> -2)
  const LESS = -TAKEN;           // the same, as the texts say it ("2 less")
  const FEAR_MULT = 0.5;         // a Frightened foe's hits on him (0 on the turn it flees: it never attacks him then)
  const FLEE_PROVOKE = 15;       // how much farther (x10 per tile) a fleeing foe must get to risk an attack of opportunity
  const DIV = 5, DIV_COAT = 7;   // Dread Dividend (tune Dec 2, D4: was 4 / 6)
  const SIG_TURNS = 3;
  const FEAR_VALUE = 5;          // AutoPlay's price of one Frightened foe (damage-equivalent; never shown; h23 balance it1: 3 -> 5)
  const SMILE_NEAR_BASE = 26, SMILE_NEAR_CAP = 44;   // AutoPlay: the basic-only form with a foe in reach (tune Dec 2, D2: was 14 / 32)
  const DOUBT_CHANCE = 0.25, HUSH_CHANCE = 0.2;
  const VIOLET = '#6a4c9c', VELVET = '#2b2142', SILK = '#cfd2e6', WISP = '#9fe6c8', DREAD_COL = '#9b87d6';
  const COUNTERS = ['turns', 'formEntries', 'formTurns', 'fearApplied', 'flinches', 'halvedHits', 'halvedSaved', 'formDmg', 'takenSaved',
    'charms', 'trades', 'examples', 'exampleBonusHits', 'divFires', 'divHp', 'allyHarm'];
  const FORGET = 'His Dread form. Without it he has no buff and nothing frightens his foes.';

  // ---- helpers ------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function G() { return DD.Grid; }
  function S() { return DD.Combat && DD.Combat.state; }
  function FX() { return DD.FX; }
  function active(u) { return !!u && !u.dead && !u.downed; }
  function byId(id) { return id && DD.Combat ? DD.Combat.byId(id) : null; }
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function hostile(a, b) { return !!a && !!b && G().hostile(a, b); }
  function isDeck(u) { return !!u && u.kind === 'hero' && u.defId === HERO; }
  /** The status instance st sits on unit u (status hooks fire for an attacker's and a target's statuses alike). */
  function holds(u, st) { return !!u && !!st && Array.isArray(u.statuses) && u.statuses.indexOf(st) >= 0; }
  /** A hit of the holder's own skill on a foe (attacks of opportunity are not part of the form). */
  function skillHit(d) {
    return !!d && d.cause === 'skill' && !d.opportunity && !!d.source && !!d.target && d.target !== d.source && hostile(d.source, d.target);
  }
  function hasItem(user, id) {
    if (!user) return false;
    const items = user.items;
    if (Array.isArray(items)) return items.indexOf(id) >= 0;
    if (items && typeof items === 'object') { for (const k in items) if (items[k] === id) return true; }
    return !!(user.runHero && user.runHero !== user && hasItem(user.runHero, id));
  }
  function has(u, id) { return A().hasStatus(u, id); }
  function inForm(u) { return !!u && has(u, DREAD); }
  /** A range number as targeting resolves it for this user (range items, Dazzle, modifyRange hooks). No user: the number. */
  function reach(user, id, L, base) {
    const d = DD.getSkill(id);
    if (!user || !d || !DD.Targeting || typeof DD.Targeting.reach !== 'function') return base;
    return DD.Targeting.reach(d, L || d.levels[0], user, base);
  }
  function formTurns(user, L) { return ((L && L.turns) || 2) + (hasItem(user, CANE) ? 1 : 0); }
  function sigTurns(user) { return SIG_TURNS + (hasItem(user, CANE) ? 1 : 0); }
  function divN(user) { return hasItem(user, COAT) ? DIV_COAT : DIV; }
  /** The level of one of his skills for a unit or a RunHero (1 when not found). */
  function levelOf(user, id) {
    const list = user && Array.isArray(user.skills) ? user.skills : [];
    for (let i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i].level || 1;
    return 1;
  }

  // ---- his per-fight scratch and the D18 counters (real fights only) --------------------------------------
  function fresh() {
    const c = {};
    COUNTERS.forEach(function (k) { c[k] = 0; });
    return { divRound: -1, moments: {}, flinchLogged: {}, feared: [], c: c };
  }
  function dd(u) { const d = u.data || (u.data = {}); return d.dec || (d.dec = fresh()); }
  function count(u, key, n) {
    if (!u || A().simulating) return;
    const c = dd(u).c;
    c[key] = (c[key] || 0) + (n === undefined ? 1 : n);
  }

  // ---- statuses ---------------------------------------------------------------------------------------
  DD.registerStatus({
    id: DREAD, name: 'Dread Form', icon: '🌑', color: VELVET, type: 'buff', stacking: 'refresh', maxStacks: 1,
    decay: 'turnEnd', skipFresh: false, showTurns: true, defaultTurns: 2,
    desc: function () {
      return 'Dread form: +' + FORM_DMG + ' damage with every skill hit, ' + LESS + ' less damage from every skill hit he takes, and every foe his ' +
        'skills damage (Courtesy Bolt included) is Frightened.';
    },
    telegraphFlat: function () { return FORM_DMG; },
    takenFlat: function (st, unit, d) { return d && d.cause === 'skill' ? TAKEN : 0; },
    hooks: {
      modifyOutgoingDamage: function (d, st) { if (skillHit(d) && holds(d.source, st)) d.flat += FORM_DMG; },
      onDealDamage: function (d, st) {
        if (!d || !holds(d.source, st) || !skillHit(d) || !(d.dealt + d.blocked > 0)) return;
        const src = d.source, f = d.target;
        count(src, 'formDmg', FORM_DMG);
        if (!d.skill || !active(f) || !(f.hp > 0)) return;
        const inst = A().addStatus(f, FEAR, { turns: 1 }, src);
        if (inst && !A().simulating) {
          count(src, 'fearApplied');
          const list = dd(src).feared;
          if (list.indexOf(f.id) < 0) list.push(f.id);
          FX().text(f, '😨', { color: DREAD_COL, size: 15, parallel: true });
        }
      },
      onTakeDamage: function (d, st) {
        if (!d || !holds(d.target, st) || d.cause !== 'skill' || !(d.dealt + d.blocked > 0)) return;
        count(d.target, 'takenSaved');
      },
    },
    onRemove: function (u, st, reason) {
      if (reason !== 'expired' || !isDeck(u) || A().simulating) return;
      A().log(u.name + '\'s smile is back. Somehow worse.', 'hero');
    },
  });

  /** A tile a fleeing foe may cross or stop on: in bounds, no object, surface, hazard, trigger terrain or (for a walker) drop. */
  function safeStep(x, y, unit) {
    const tl = G().tile(x, y);
    if (!tl || !G().inBounds(x, y) || tl.obj || tl.surface) return false;
    if (!G().isFlying(unit) && G().isDrop(x, y)) return false;
    return !G().hazardAt(x, y, unit) && !G().terrain(tl).onEnter;
  }
  /**
   * Where a Frightened foe runs to: the reachable tile (its full move, walls and foes in the way as for any walk) farthest
   * from him over safe tiles only; an attack of opportunity on the way costs it FLEE_PROVOKE (it risks one to gain 2 tiles).
   * Null when no tile is farther than where it stands. Pure (reads the grid only).
   */
  function fleeSpot(src, unit) {
    const reach = G().reachable(unit, DD.Combat.effectiveMov(unit), { aoo: true });
    let best = null, bestSc = dist(unit, src) * 10;
    reach.forEach(function (e) {
      if (!e.path || !e.path.length || !e.path.every(function (p) { return safeStep(p.x, p.y, unit); })) return;
      const sc = dist(e, src) * 10 - (e.provokes ? e.provokes.length : 0) * FLEE_PROVOKE - (e.cost || 0) * 0.01;
      if (sc > bestSc) { best = e; bestSc = sc; }
    });
    return best;
  }
  /** Is this the turn the foe holding fear st fled (or cowered) on? Then it never attacks him and walks no farther. */
  function fledNow(st) { const s = S(); return !!st && !!s && st.fled === s.turn; }

  let flinching = 0;   // inside a flee: what the walk sets off is his (allyHarm)
  /**
   * A Frightened foe's turn start (the user, Dec 2: "Flee"): it runs its full move away from him over safe ground, then
   * walks no farther and never attacks him that turn. Bosses and immovable foes stand their ground (half damage only);
   * a charmed, polymorphed or stunned foe does nothing different. A rooted or cornered one cowers where it is.
   */
  function flee(unit, st) {
    flinching++;
    try { flee2(unit, st); } finally { flinching--; }
  }
  function flee2(unit, st) {
    const src = byId(st && st.source), s = S();
    if (!s || !active(src) || !active(unit) || !hostile(src, unit)) return;
    if (A().isImmovable(unit) || A().isBoss(unit)) return;
    if (has(unit, 'charmed') || has(unit, 'sheep') || A().isStunned(unit)) return;
    const to = A().cantMove(unit) ? null : fleeSpot(src, unit);
    const x0 = unit.x, y0 = unit.y;
    // its own walk (it provokes like any walk): only safe tiles, so it never sets off a tile effect that could reach an ally
    if (to) A().moveAlong(unit, to.path, { provoke: true });
    st.fled = s.turn;
    if (!active(unit) || A().simulating) return;
    const moved = unit.x !== x0 || unit.y !== y0;
    if (moved) count(src, 'flinches');
    FX().text(unit, moved ? '😨💨' : '😨', { color: DREAD_COL, size: 15, parallel: true });
    const d = dd(src);
    if (!d.flinchLogged[unit.id]) {
      d.flinchLogged[unit.id] = true;
      A().log(moved ? unit.name + ' flees from ' + src.name + ' in terror. A tactical retreat, it insists.' :
        unit.name + ' is too scared of ' + src.name + ' to go near him.', 'status');
    }
    if (moved) A().maybeBark(src, 'fear', 0.4);
  }
  /** Its hits on him: nothing on the turn it fled (it never attacks him then), half otherwise. */
  function fearMult(st) { return fledNow(st) ? 0 : FEAR_MULT; }

  DD.registerStatus({
    id: FEAR, name: 'Frightened', icon: '😨', color: DREAD_COL, type: 'debuff', stacking: 'refresh', maxStacks: 1,
    decay: 'turnEnd', showTurns: true, defaultTurns: 1,
    desc: function () {
      return 'Afraid of Deckard: on its turn it flees, its full move away from him (never onto a hazard), and never attacks him; ' +
        'its hits on him deal half damage. Bosses stand their ground: half damage only.';
    },
    // after it fled it walks no farther this turn (it may still act on others from where it ended)
    noMove: function (st) { return fledNow(st); },
    // ...and aims nothing at him that turn (Dec 4, the user's "Flee": he is left alone): no attack, no skill, no status rider,
    // no area centred on him, no wind-up that tracks him (DD.Targeting.shuns, read by the targeting rules and the AI). An area
    // aimed elsewhere may still reach him; its hit on him is 0 (fearMult). Pure: the AI's and AutoPlay's dry runs see the same
    shuns: function (st, unit, other) { return !!other && other.id === st.source && fledNow(st); },
    heldThrough: function () { return false; },
    hooks: {
      onTurnStart: flee,
      modifyOutgoingDamage: function (d, st) { if (d && holds(d.source, st) && d.target && d.target.id === st.source) d.mult *= fearMult(st); },
      // pure: DD.AI.estimate (enemy planning, AutoPlay's danger model) reads the same numbers, so a fleeing foe never picks him
      estimateDealt: function (e, st) { if (e && holds(e.attacker, st) && e.target && e.target.id === st.source) e.mult *= fearMult(st); },
      onDealDamage: function (d, st) {
        if (!d || !holds(d.source, st) || !d.target || d.target.id !== st.source || !(d.dealt + d.blocked > 0)) return;
        const deck = byId(st.source);
        if (!deck) return;
        count(deck, 'halvedHits');
        count(deck, 'halvedSaved', d.dealt + d.blocked);   // about as much again would have landed unhalved
      },
    },
  });

  // ---- the passive: Form of Dread and Dread Dividend -------------------------------------------------------
  function passiveDesc(user) {
    const turns = user ? ' for ' + plural(formTurns(user, DD.skillLevel(DD.getSkill('dec_drop_smile'), levelOf(user, 'dec_drop_smile'))), 'turn') : '';
    return 'Drop the Smile puts him in Dread form' + turns + ': +' + FORM_DMG + ' damage per skill hit, ' + LESS + ' less damage taken per skill hit, and every ' +
      'foe his skills damage (Courtesy Bolt included) is Frightened. On its turn a Frightened foe flees its full move away from him and never attacks him; ' +
      'its hits on him deal half damage (bosses stand their ground). Dread Dividend: once a round, when a foe he Frightened is defeated, he heals ' + (user ? divN(user) : DIV) + ' HP.';
  }
  function start(u) { u.data = u.data || {}; u.data.dec = fresh(); }

  /** Dread Dividend: the death of a foe he Frightened (any killer; die() leaves its statuses) heals him, once a round. */
  function dividend(u, dead) {
    const s = S();
    if (!active(u) || !s || !dead || dead === u || !isDeck(u)) return 0;
    const fear = A().getStatus(dead, FEAR);
    if (!fear || fear.source !== u.id) return 0;
    const d = dd(u);
    if (d.divRound === s.round) return 0;
    const healed = A().heal(u, u, divN(u), { via: 'lift:deckard', silent: true });   // a heal of 0 does not spend the round
    if (!(healed > 0)) return 0;
    d.divRound = s.round;
    if (!A().simulating) {
      count(u, 'divFires');
      count(u, 'divHp', healed);
      FX().text(u, '+' + healed + ' 😨 Dividend', { color: DREAD_COL, size: 14, parallel: true });
      A().log(u.name + ' enjoys the moment and feels ' + healed + ' HP better.', 'hero');
    }
    return healed;
  }

  /** His turn start: the counters, and the cosmetic doubt (barks only: nothing in the game changes). */
  function moments(u) {
    if (!active(u) || !isDeck(u) || A().simulating) return;
    const s = S(), d = dd(u);
    count(u, 'turns');
    if (inForm(u)) count(u, 'formTurns');
    if (!s) return;
    if (!d.moments.doubt && s.units.some(function (o) { return o !== u && active(o) && o.kind === 'hero' && o.side === 'hero' && dist(o, u) <= 3; })) {
      if (A().maybeBark(u, 'doubt', DOUBT_CHANCE)) d.moments.doubt = true;
    }
    if (!d.moments.hush && s.units.some(function (o) { return active(o) && hostile(u, o) && dist(o, u) <= 3; })) {
      if (A().maybeBark(u, 'hush', HUSH_CHANCE)) d.moments.hush = true;
    }
  }

  /** The log line for the foes a skill frightened (once per skill use). */
  function flushFear(ctx) {
    const u = ctx && ctx.user;
    if (!isDeck(u) || !u.data || !u.data.dec) return;
    const list = u.data.dec.feared;
    if (!list.length) return;
    u.data.dec.feared = [];
    if (A().simulating) return;
    A().log(list.length === 1 ? ((byId(list[0]) || {}).name || 'A foe') + ' remembers an urgent appointment elsewhere.' : list.length + ' foes remember urgent appointments elsewhere.', 'status');
  }

  /**
   * allyHarm (D18): a hit of one of his skills on a non-foe (cause "skill"), or anything a flinch he caused sets off (a chain
   * reaction included). Must stay 0 in every fight. Not counted: a barrel the player aims at (the engine's object rule), a
   * consumable he throws and the effects of a random blessing he carries (none of those is his kit).
   */
  function harm(d) {
    if (A().simulating || !d || !isDeck(d.source) || !d.target || d.target === d.source || hostile(d.source, d.target)) return;
    const sk = A().currentSkill();
    if (!(d.dealt + d.blocked > 0) || !(flinching > 0 || (d.cause === 'skill' && sk && sk.user === d.source && SKILLS[sk.skill.id]))) return;
    count(d.source, 'allyHarm', Math.max(1, d.dealt));
  }

  const PASSIVE = {
    name: 'Form of Dread', desc: passiveDesc(null), liveDesc: passiveDesc,
    hooks: { onCombatStart: start, onAnyDeath: dividend, onTurnStart: moments, onSkillUsed: flushFear, onDealDamage: harm },
  };

  // ---- skills ----------------------------------------------------------------------------------------------
  const SKILLS = {};
  function skill(def) { def.owner = def.owner || HERO; SKILLS[def.id] = def; return DD.registerSkill(def); }
  function foeOk(u, f) { return active(u) && active(f) && hostile(u, f); }
  /**
   * AutoPlay's price of the fear a damaging skill of his (the basic included) puts on foes while he is in the form (about 5 a
   * foe: it flees and leaves him alone, half damage to him; the dry run prices neither). Never shown to the player.
   */
  function fearScore(ctx) {
    const u = ctx && ctx.user;
    if (!inForm(u)) return 0;
    const list = ctx.foes && ctx.foes.length ? ctx.foes : ctx.targetUnit ? [ctx.targetUnit] : [];
    return FEAR_VALUE * list.filter(function (f) { return active(f) && hostile(u, f) && !has(f, FEAR); }).length;
  }
  /** Cosmetic: a pale violet bolt. */
  function bolt(from, to) { FX().projectile(from, to, { kind: 'bolt', color: VIOLET, trail: true }); }

  // Basic: Courtesy Bolt
  skill({
    id: 'dec_basic', name: 'Courtesy Bolt', icon: '✨', kind: 'attack', tags: ['ranged', 'fey'], ap: 1, cooldown: 0,
    levels: [{ dmg: 5 }],
    target: { type: 'unit', range: [1, 4], los: true, filter: 'enemy' },
    desc: function (L, user) { return 'Deals ' + L.dmg + ' damage to a foe within ' + reach(user, 'dec_basic', L, 4) + '.'; },
    flavor: 'He apologises first. It helps nobody, but it is polite.',
    aiScore: function (ctx) { return fearScore(ctx); },
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOk(u, f)) return;
      bolt(u, f);
      A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['ranged', 'fey'] });
    },
  });

  // Starter: Drop the Smile (the form)
  skill({
    id: 'dec_drop_smile', name: 'Drop the Smile', icon: '🌑', kind: 'buff', tags: ['self', 'fey'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ turns: 2, cd: 4 }, { turns: 2, cd: 3 }, { turns: 3, cd: 4 }],
    target: { type: 'self' },
    canUse: function (ctx) { return ctx && ctx.user && inForm(ctx.user) ? 'Already frightening.' : true; },
    desc: function (L, user) {
      return 'Slips into Dread form for ' + plural(formTurns(user, L), 'turn') + ', this one counting: +' + FORM_DMG + ' damage per skill hit, ' + LESS + ' less taken per skill hit, ' +
        'and every foe his skills damage (Courtesy Bolt included) is Frightened: it flees from him. Sweet Nothings and Fair Trade deal no damage.';
    },
    flavor: 'Nobody has ever seen what is under it. Nobody has asked twice.',
    forgetWarning: FORGET,
    preview: function (ctx) {
      const o = {};
      if (ctx && ctx.user) o[ctx.user.id] = { text: '🌑 Dread form: +' + FORM_DMG + ' damage, ' + LESS + ' less taken, every foe he damages is Frightened' };
      return o;
    },
    aiScore: function (ctx) { return smileScore(ctx); },
    execute: function (ctx) {
      const u = ctx.user;
      if (!active(u) || inForm(u)) return;
      if (!A().addStatus(u, DREAD, { turns: formTurns(u, ctx.L) }, u)) return;
      count(u, 'formEntries');
      count(u, 'formTurns');   // the casting turn is spent in the form too
      FX().text(u, 'Smile: off.', { color: DREAD_COL, size: 15 });
      FX().shake(2, 120);
      FX().sound('buff', { vol: 0.5 });
      A().log(u.name + ' stops smiling. The room gets colder.', 'hero');
      A().maybeBark(u, 'dread', 1);
    },
  });

  /** Is a damaging skill of his ready after paying `reserve` AP (any socketed or signature skill with damage, off cooldown)? */
  function damagerReady(u, reserve) {
    return DD.Combat.slotsOf(u).some(function (sl) {
      const def = sl && sl.id !== 'dec_basic' && sl.id !== 'dec_drop_smile' ? DD.getSkill(sl.id) : null;
      if (!def || (sl.cd || 0) > 0) return false;
      const L = DD.skillLevel(def, sl.level || 1);
      return num(L.dmg) > 0 && DD.Combat.costOf(u, def, sl.level || 1).ap <= (u.ap || 0) - reserve;
    });
  }
  /**
   * AutoPlay's price of the form (never shown): nothing unless a foe is within 5 after one move and 1 AP remains after the cast. The rest of
   * the turn buys +2 per skill hit and fear (about 5 a foe, from every damaging hit, the basic included); the next turn about 0.8 of that. AutoPlay
   * compares gross values, so the AP the cast itself costs, and the charm it would otherwise lose to, are added back.
   */
  function smileScore(ctx) {
    const u = ctx && ctx.user, s = S();
    if (!active(u) || !s || inForm(u) || !ctx.skill) return 0;
    const cost = DD.Combat.costOf(u, ctx.skill, ctx.level).ap;
    if ((u.ap || 0) - cost < 1) return 0;
    const foes = s.units.filter(function (f) { return active(f) && hostile(u, f) && f.kind !== 'object'; });
    if (!foes.some(function (f) { return dist(u, f) <= 5 + (u.mov || 4); })) return 0;   // within 5 after one move
    const near = foes.filter(function (f) { return dist(u, f) <= 4; }).length;
    const lights = DD.Combat.slotsOf(u).some(function (sl) { return sl.id === 'dec_lights' && !(sl.cd > 0); });
    const shots = (u.ap || 0) - cost;   // the basic: +2 a shot, and each shot frightens a foe in reach (tune Dec 2, D1)
    const thisTurn = FORM_DMG * shots + FEAR_VALUE * Math.min(shots, near);
    // tune Dec 2 (D2): with a foe in reach the form beats a plain shot or a step (about +10 over it), never a kill shot (those
    // read 15+ over a plain shot); with none in reach yet it waits for the step in, as before
    const basic = near > 0 ? Math.min(SMILE_NEAR_CAP, thisTurn * 1.8 + SMILE_NEAR_BASE) : Math.min(32, thisTurn * 1.8 + 14);
    if (!damagerReady(u, cost)) return basic;
    // a fear skill ready (h23 balance it2); never below the basic-only price (tune Dec 2, D2: a socketed 2-AP skill used to make it LOWER)
    return Math.max(basic, Math.min(44, (lights ? Math.min(3, Math.max(1, near)) : 1) * (FORM_DMG + 3) * 1.8 + 22));
  }

  // Starter: Sweet Nothings (a charm)
  function charmRefusal(ctx) {
    const f = ctx && ctx.targetUnit;
    if (!f) return 'Pick a foe.';
    if (A().isBoss(f)) return 'Too important to flatter.';
    if (A().immuneTo(f, 'charmed')) return 'Not interested.';
    return true;
  }
  skill({
    id: 'dec_sweet', name: 'Sweet Nothings', icon: '💘', kind: 'spell', tags: ['ranged', 'fey', 'charm'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ range: 4, cd: 4 }, { range: 5, cd: 3 }, { range: 5, cd: 3, mark: 3 }],
    target: { type: 'unit', range: function (L) { return [1, L.range]; }, los: true, filter: 'enemy', canTarget: charmRefusal },
    desc: function (L, user) {
      return 'Charms a foe within ' + reach(user, 'dec_sweet', L, L.range) + ' for 1 turn' + (L.mark ? ' and Marks it ' + L.mark : '') + '. Not bosses.';
    },
    flavor: 'Whispered. Warm. Entirely about you.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOk(u, f) || charmRefusal(ctx) !== true) return;
      FX().particles(f, { kind: 'hearts', count: 8, color: '#ff9fd0', parallel: true });
      FX().projectile(u, f, { kind: 'orb', color: '#e6a8d8', ms: 240 });
      if (!A().addStatus(f, 'charmed', { turns: 1 }, u)) return;
      count(u, 'charms');
      if (ctx.L.mark) A().addStatus(f, 'marked', { stacks: ctx.L.mark }, u);
      FX().text(f, '💘', { color: '#ff9fd0', size: 15 });
      A().maybeBark(u, 'charm', 0.5);
    },
  });

  // Fair Trade (swap places with a foe and Confuse it)
  function badTile(x, y, unit) {
    if (!G().tile(x, y)) return true;
    if (!G().isFlying(unit) && G().isDrop(x, y)) return true;
    return !!G().hazardAt(x, y, unit);
  }
  function tradeRefusal(ctx) {
    const u = ctx && ctx.user, f = ctx && ctx.targetUnit;
    if (!f) return 'Pick a foe.';
    if (A().isBoss(f) || A().isImmovable(f)) return 'It won\'t budge.';
    const t = G().tile(f.x, f.y);
    const tu = u ? G().tile(u.x, u.y) : null;
    if ((t && t.obj) || (tu && tu.obj)) return 'Something is in the way.';
    if (u && (badTile(u.x, u.y, f) || badTile(f.x, f.y, u))) return 'Not onto that.';
    return true;
  }
  skill({
    id: 'dec_trade', name: 'Fair Trade', icon: '🤝', kind: 'spell', tags: ['ranged', 'fey', 'swap'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ range: 4, cd: 3 }, { range: 5, cd: 2 }, { range: 5, cd: 2, block: 4 }],
    target: { type: 'unit', range: function (L) { return [1, L.range]; }, los: true, filter: 'enemy', canTarget: tradeRefusal },
    desc: function (L, user) {
      return 'Swaps places with a foe within ' + reach(user, 'dec_trade', L, L.range) + ' and Confuses it for 1 turn' + (L.block ? ', then gains ' + L.block + ' Block' : '') + '. Not bosses.';
    },
    flavor: 'You get the spot with the monsters. He gets everything else.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOk(u, f) || tradeRefusal(ctx) !== true) return;
      if (!A().swap(u, f, { force: true, src: u })) return;
      count(u, 'trades');
      if (active(f)) A().addStatus(f, 'confused', { turns: 1 }, u);
      if (ctx.L.block && active(u)) A().addBlock(u, ctx.L.block);
      FX().text(f, '🤝', { color: SILK, size: 15, parallel: true });
      A().log(u.name + ' trades places with ' + f.name + '. It looks confused. He looks delighted.', 'hero');
      A().maybeBark(u, 'trade', 0.5);
    },
  });

  // Wicked Glamour (8 + Dazzle)
  skill({
    id: 'dec_glamour', name: 'Wicked Glamour', icon: '✨', kind: 'spell', tags: ['ranged', 'fey'], ap: 2, cooldown: 1,
    aiScore: function (ctx) { return fearScore(ctx); },
    levels: [{ dmg: 8 }, { dmg: 10 }, { dmg: 12 }],
    target: { type: 'unit', range: [1, 4], los: true, filter: 'enemy' },
    desc: function (L, user) { return 'Deals ' + L.dmg + ' damage to a foe within ' + reach(user, 'dec_glamour', L, 4) + ' and Dazzles it for 1 turn.'; },
    flavor: 'It\'s a lovely illusion. The bruise is sincere.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOk(u, f)) return;
      FX().projectile(u, f, { kind: 'orb', color: WISP, ms: 240 });
      FX().particles(f, { kind: 'glitter', count: 10, color: WISP, parallel: true });
      A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['ranged', 'fey'] });
      if (active(f)) A().addStatus(f, 'dazzled', { turns: 1 }, u);
    },
  });

  // Fairy Lights, Darling (AoE Mark; foes only)
  skill({
    id: 'dec_lights', name: 'Fairy Lights, Darling', icon: '🧚', kind: 'attack', tags: ['aoe', 'fey'], ap: 2, cooldown: 2,
    aiScore: function (ctx) { return fearScore(ctx); },
    levels: [{ dmg: 4, mark: 2 }, { dmg: 5, mark: 2 }, { dmg: 6, mark: 3 }],
    target: { type: 'tile', range: [1, 4], los: true, filter: 'any' },
    area: { shape: 'circle', size: 1 },
    desc: function (L, user) {
      return 'Deals ' + L.dmg + ' damage to each foe in a radius-1 circle within ' + reach(user, 'dec_lights', L, 4) + ' and Marks each for ' + L.mark + '.';
    },
    flavor: 'Pretty, aren\'t they? Do keep looking.',
    execute: function (ctx) {
      const u = ctx.user, p = ctx.target;
      if (!p) return;
      FX().projectile(u, p, { kind: 'orb', color: WISP, ms: 240 });
      FX().explosion(p, { radius: 1, color: WISP, ms: 260 });
      ctx.tiles.forEach(function (q, i) { FX().tile(q.x, q.y, 'glow', { color: WISP, parallel: i > 0 }); });
      ctx.foes.forEach(function (f) {
        if (!foeOk(u, f)) return;
        A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['aoe', 'fey'] });
        if (active(f)) A().addStatus(f, 'marked', { stacks: ctx.L.mark }, u);
      });
    },
  });

  // No Strings Attached (costs only him)
  function hpOf(L, user) { return Math.max(1, ((L && L.cost) || 3) - (hasItem(user, RING) ? 1 : 0)); }
  function giftRefusal(ctx) {
    const u = ctx && ctx.user, a = ctx && ctx.targetUnit;
    if (!a) return 'Pick an ally.';
    if (a === u) return 'A gift is for somebody else.';
    if (a.kind !== 'hero') return 'Heroes only.';
    if (!active(a)) return 'Too late for gifts.';
    if (has(a, 'empowered')) return 'Already got the gift.';
    return true;
  }
  skill({
    id: 'dec_strings', name: 'No Strings Attached', icon: '🎁', kind: 'buff', tags: ['ally', 'fey'], ap: 1, cooldown: 2,
    hpCost: function (L, user) { return hpOf(L, user); },
    levels: [{ cost: 3, range: 4 }, { cost: 2, range: 5 }, { cost: 2, range: 5, block: 3 }],
    target: { type: 'unit', range: function (L) { return [1, L.range]; }, los: false, filter: 'ally', canTarget: giftRefusal },
    desc: function (L, user) {
      return 'Costs ' + hpOf(L, user) + ' HP. An ally within ' + reach(user, 'dec_strings', L, L.range) + ' becomes Empowered: its next damaging skill deals +50% damage.' +
        (L.block ? ' It also gains ' + L.block + ' Block.' : '');
    },
    flavor: 'It is a gift. Do not ask what it is wrapped in.',
    execute: function (ctx) {
      const u = ctx.user, a = ctx.targetUnit;
      if (!active(u) || !active(a) || giftRefusal(ctx) !== true) return;
      FX().beam(u, a, { color: SILK, width: 2 });
      if (!A().addStatus(a, 'empowered', {}, u)) return;
      if (ctx.L.block) A().addBlock(a, ctx.L.block);
      FX().text(a, '🎁', { color: SILK, size: 15, parallel: true });
      A().log(u.name + ' offers ' + a.name + ' a gift, no strings attached. It costs him ' + hpOf(ctx.L, u) + ' HP. ' + a.name + ' doesn\'t ask what the other terms are.', 'hero');
      A().maybeBark(u, 'deal', 0.6);
    },
    autoplayValue: function (ctx) {
      const u = ctx && ctx.user, a = ctx && ctx.targetUnit;
      if (!active(u) || !active(a)) return 0;
      return 0.5 * bestReadyDamage(a);
    },
  });
  /** The most damage one of the ally's ready skills would deal (a price for Empowered; never shown). */
  function bestReadyDamage(a) {
    let best = 0;
    DD.Combat.slotsOf(a).forEach(function (sl) {
      const def = sl && DD.getSkill(sl.id);
      if (!def || (sl.cd || 0) > 0) return;
      const d = num(DD.skillLevel(def, sl.level || 1).dmg);
      if (d > best && DD.Combat.costOf(a, def, sl.level || 1).ap <= (a.ap || 0)) best = d;
    });
    return best;
  }

  // Make an Example (the payoff on the Frightened)
  skill({
    id: 'dec_example', name: 'Make an Example', icon: '😇', kind: 'attack', tags: ['ranged', 'fey'], ap: 2, cooldown: 1,
    levels: [{ dmg: 5, bonus: 4, range: 3 }, { dmg: 6, bonus: 5, range: 4 }, { dmg: 7, bonus: 6, range: 4 }],
    target: { type: 'unit', range: function (L) { return [1, L.range]; }, los: true, filter: 'enemy' },
    desc: function (L, user) { return 'Deals ' + L.dmg + ' damage to a foe within ' + reach(user, 'dec_example', L, L.range) + ', plus ' + L.bonus + ' if it is already Frightened.'; },
    flavor: 'He is not angry. He is disappointed. In public.',
    aiScore: function (ctx) {
      const f = ctx && ctx.targetUnit;
      const bonus = !ctx || ctx.autoplay || !f || !has(f, FEAR) ? 0 : num(ctx.L && ctx.L.bonus);
      return bonus + fearScore(ctx);
    },
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOk(u, f)) return;
      const bonus = has(f, FEAR) ? ctx.L.bonus : 0;   // read BEFORE the hit: the form's own fear never self-triggers it
      bolt(u, f);
      FX().particles(f, { kind: 'glitter', count: 6, color: VIOLET, parallel: true });
      count(u, 'examples');
      if (bonus) count(u, 'exampleBonusHits');
      A().damage(u, f, ctx.L.dmg + bonus, { skill: ctx.skill, tags: ['ranged', 'fey'] });
    },
  });

  // Gracious Exit (a move that never provokes)
  function tkey(x, y) { return x + ',' + y; }
  function walkable(u, x, y, fly) { return G().inBounds(x, y) && G().isWalkable(x, y, u) && (fly || !G().isDrop(x, y)); }
  function foeSpots(u, s) {
    let k = '';
    for (let i = 0; i < s.units.length; i++) { const o = s.units[i]; if (active(o) && hostile(u, o)) k += o.x + ',' + o.y + ';'; }
    return k;
  }
  const routeCache = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** Every tile within len steps: { 'x,y': { x, y, h, path } }, the route over the fewest hurtful tiles, then the shortest. */
  function exitRoutes(u, len) {
    const s = S(), fly = G().isFlying(u), start = tkey(u.x, u.y), DIRS = U.DIRS;
    const ck = [u.id, u.x, u.y, len, fly ? 1 : 0, s ? s.mutations || 0 : 0, s ? s.turn || 0 : 0, s ? foeSpots(u, s) : ''].join(':');
    if (s && routeCache) { const c = routeCache.get(s); if (c && c.key === ck) return c.routes; }
    const pain = {}, best = {};
    let layer = {};
    layer[start] = { x: u.x, y: u.y, h: 0, path: [] };
    for (let d = 1; d <= len; d++) {
      const next = {};
      for (const k in layer) {
        const c = layer[k];
        for (let i = 0; i < DIRS.length; i++) {
          const nx = c.x + DIRS[i].x, ny = c.y + DIRS[i].y, nk = tkey(nx, ny);
          if (nk === start || !walkable(u, nx, ny, fly) || !G().canStep(u, c, { x: nx, y: ny })) continue;
          const o = G().unitAt(nx, ny);
          if (o && o !== u && hostile(u, o)) continue;   // passes allies, never foes
          if (pain[nk] === undefined) pain[nk] = G().hazardAt(nx, ny, u) ? 1 : 0;
          const h = c.h + pain[nk];
          if (next[nk] && next[nk].h <= h) continue;
          next[nk] = { x: nx, y: ny, h: h, path: c.path.concat([{ x: nx, y: ny }]) };
        }
      }
      for (const k in next) if (!best[k] || next[k].h < best[k].h) best[k] = next[k];
      layer = next;
    }
    if (s && routeCache) routeCache.set(s, { key: ck, routes: best });
    return best;
  }
  function exitPath(u, to, len) {
    if (!u || !to || (to.x === u.x && to.y === u.y) || !(len >= 1) || dist(u, to) > len) return null;
    if (!walkable(u, to.x, to.y, G().isFlying(u)) || G().unitAt(to.x, to.y)) return null;
    const r = exitRoutes(u, len)[tkey(to.x, to.y)];
    return r ? r.path.map(function (q) { return { x: q.x, y: q.y }; }) : null;
  }
  function exitLen(user, skill, level, fallback) {
    if (!user || !skill) return fallback;
    const r = DD.Targeting.range(user, skill, level || 1);
    return r && r[1] >= 1 ? r[1] : fallback;
  }
  skill({
    id: 'dec_exit', name: 'Gracious Exit', icon: '🎩', kind: 'move', tags: ['self', 'fey'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ len: 3, cd: 3 }, { len: 4, cd: 3 }, { len: 4, cd: 2 }],
    target: {
      type: 'tile', range: function (L) { return [1, L.len]; }, los: false, filter: 'empty',
      canTarget: function (ctx) {
        const len = exitLen(ctx.user, ctx.skill, ctx.level, (ctx.L || {}).len || 3);
        return exitPath(ctx.user, ctx.target, len) ? true : 'No graceful way there.';
      },
    },
    canUse: function (ctx) { return ctx && ctx.user && A().cantMove(ctx.user) ? 'Can\'t move! No exit.' : true; },
    desc: function (L, user) { return 'Moves up to ' + plural(reach(user, 'dec_exit', L, L.len), 'tile') + ' without provoking.'; },
    flavor: 'He thanks the host and is somewhere else.',
    aiScore: function (ctx) {
      const u = ctx && ctx.user, s = S();
      if (!active(u) || !s || !ctx.L) return 0;
      const near = s.units.some(function (f) { return active(f) && hostile(u, f) && dist(u, f) <= 2; });
      return near && damagerReady(u, 1) ? 2 : 0;
    },
    execute: function (ctx) {
      const u = ctx.user;
      if (!active(u) || A().cantMove(u)) return;
      const path = exitPath(u, ctx.target, exitLen(u, ctx.skill, ctx.level, ctx.L.len));
      if (!path) return;
      FX().text(u, '🎩', { color: SILK, size: 15 });
      const walked = A().moveAlong(u, path) || [];
      if (walked.length) A().maybeBark(u, 'move', 0.3);
    },
  });

  // Lovely Hair, Honestly (Inspired)
  function hairRefusal(ctx) {
    const a = ctx && ctx.targetUnit;
    if (!a) return 'Pick an ally.';
    if (a.kind !== 'hero') return 'Heroes only.';
    return active(a) ? true : 'Too late for compliments.';
  }
  skill({
    id: 'dec_lovely', name: 'Lovely Hair, Honestly', icon: '💇', kind: 'buff', tags: ['ally', 'fey'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ turns: 2, cd: 3 }, { turns: 2, cd: 2 }, { turns: 3, cd: 2 }],
    target: { type: 'unit', range: [1, 5], los: false, filter: 'ally', canTarget: hairRefusal },
    desc: function (L, user) { return 'An ally within ' + reach(user, 'dec_lovely', L, 5) + ' is Inspired for ' + L.turns + ' turns: it deals 25% more damage.'; },
    flavor: 'A compliment, perfectly timed, with a little something extra.',
    execute: function (ctx) {
      const u = ctx.user, a = ctx.targetUnit;
      if (!active(u) || !active(a) || hairRefusal(ctx) !== true) return;
      FX().particles(a, { kind: 'glitter', count: 8, color: SILK, parallel: true });
      if (!A().addStatus(a, 'inspired', { turns: ctx.L.turns }, u)) return;
      FX().text(a, '💇', { color: SILK, size: 15, parallel: true });
      A().log(u.name + ' tells ' + a.name + ' they look wonderful. ' + a.name + ' glows. It is slightly too warm a compliment.', 'hero');
      A().maybeBark(u, 'flatter', 0.6);
    },
  });

  // Signature: Entirely Without Malice
  skill({
    id: 'dec_signature', name: 'Entirely Without Malice', icon: '🦌', kind: 'attack', tags: ['aoe', 'fey', 'signature'], ap: 2, hype: 100,
    levels: [{ dmg: 8, turns: SIG_TURNS }],
    target: { type: 'self' },
    area: { shape: 'circle', size: 4 },
    desc: function (L, user) {
      return 'Enters Dread form for ' + sigTurns(user) + ' turns (this one counting), then deals ' + L.dmg + ' damage, plus the form\'s ' + FORM_DMG + ', to every foe within 4. They are Frightened.';
    },
    flavor: 'Allow me to introduce a friend of mine. Do not make eye contact.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!active(u)) return;
      FX().banner('ENTIRELY WITHOUT MALICE', { sub: 'My patron would like a word.', color: SILK });
      FX().flash(VELVET, 240);
      FX().shake(5, 260);
      if (!inForm(u)) { count(u, 'formEntries'); count(u, 'formTurns'); }
      A().addStatus(u, DREAD, { turns: sigTurns(u) }, u);   // the form first, so its +2 lands on every hit below
      ctx.foes.forEach(function (f, i) {
        if (!foeOk(u, f)) return;
        FX().beam(u, f, { color: VIOLET, width: 2, parallel: i > 0 });
        A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['aoe', 'fey'] });
      });
      A().log(u.name + ' introduces a friend. The foes have somewhere to be.', 'hero');
    },
  });

  // ---- items (legendary weapon, rare armor, rare trinket) -------------------------------------------------------------
  DD.registerItem({
    id: CANE, name: 'The Gentleman\'s Cane', slot: 'weapon', rarity: 'legendary', icon: '🦯', hero: HERO, stats: { dmg: 0.1 },
    desc: '+10% damage. His Dread form lasts 1 turn longer (Drop the Smile 3 / 3 / 4 turns, Entirely Without Malice 4).',
    flavor: 'Silver-handled. Heavy for its size. It has never once been dropped.',
    hooks: {},   // formTurns / sigTurns read it
  });
  DD.registerItem({
    id: COAT, name: 'Silk Waistcoat of Unlimited Confidence', slot: 'armor', rarity: 'rare', icon: '🦺', hero: HERO, stats: { hp: 4 },
    desc: '+4 max HP. Dread Dividend heals ' + DIV_COAT + ' instead of ' + DIV + '.',
    flavor: 'A fine fit. It was a lovely gift. Do not ask from whom.',
    hooks: {},   // divN reads it (tests/sim/sim.js WORN['lift:deckard'])
  });
  DD.registerItem({
    id: RING, name: 'The Very Nice Ring', slot: 'trinket', rarity: 'rare', icon: '💍', hero: HERO, stats: {},
    desc: 'Sweet Nothings and Fair Trade reach 1 farther. No Strings Attached costs 1 less HP (never below 1).',
    flavor: 'It fits. It always fits. That is what worries people.',
    hooks: { modifyRange: function (m) { if (m && m.skill && (m.skill.id === 'dec_sweet' || m.skill.id === 'dec_trade')) m.max += 1; } },
  });

  // ---- sprite: a tall, slim human in dark finery with a faint, unsettling glamour -----------------------------------
  const DEC_PAL = { skin: '#e8d4c6', cloth: VELVET, cloth2: VIOLET, hair: '#1c1830', metal: SILK, eye: '#d6f0a0', accent: WISP, outline: '#140f24',
    velvet: VELVET, dusk: VIOLET, silk: SILK, moth: '#e9e6d6', wisp: WISP, streak: '#c9ccdb', leaf: '#9fc7a6', shadow: 'rgba(15,10,30,0.55)',
    cuff: '#efe9dc', smile: '#d9c9b0' };
  /** A status id in the painter's statuses (a Set of ids from the renderer) or on the unit. */
  function stHas(o, id) {
    const st = o && o.statuses;
    if (st) return st instanceof Set ? st.has(id) : Array.isArray(st) ? st.indexOf(id) >= 0 : !!st[id];
    return !!(o && o.unit && o.unit.statuses && has(o.unit, id));
  }
  /**
   * Overlay painter (facing space, origin at the feet; placed from g.head / g.hands so it turns with the view): a silver streak
   * in the dark hair, a pinned leaf, lace cuffs, a pale moth, a lantern wisp and a ghost outline of the head that
   * flickers on g.t. In the Dread form: a long thin shadow, two symmetric shadow antlers over the head, glowing eyes, a
   * wider smile and a white wisp. Shapes only, no Math.random.
   */
  function decOverlay(g, t, o) {
    if (!g || !g.head) return;
    o = o || {};
    const H = g.head, r = H.r, still = !!o.still, lying = num(o.lying);
    const time = still ? 0 : num(t);
    const form = stHas(o, DREAD);
    const lw = Math.max(0.6, r * 0.08);
    if (form) {
      // the shadow on the ground: radial, no direction
      g.ellipse(0, 1.5, 24, 5.5, 'rgba(15,10,30,0.4)', null);
      g.ellipse(0, 1.5, 15, 3.4, 'rgba(15,10,30,0.35)', null);
    }
    // glamour flicker: a one-pixel-offset ghost outline of the head
    const fl = Math.sin(time * 2.1);
    g.circle(H.x + 0.9 + fl * 0.5, H.y, r, null, 'rgba(190,170,240,' + (0.28 + 0.12 * Math.sin(time * 3.3)).toFixed(3) + ')');
    // sleek dark hair with one silver streak
    g.line(H.x - r * 0.34, H.y - r * 0.96, H.x + r * 0.12, H.y - r * 0.36, '#c9ccdb', Math.max(0.8, r * 0.13));
    // a pinned silver leaf on the lapel
    const lx = H.x + r * 0.5, ly = H.y + r * 1.5;
    g.poly([[lx, ly - 2.2], [lx + 1.7, ly], [lx, ly + 2.2], [lx - 1.7, ly]], '#9fc7a6', '#3a5a48', 0.5);
    // lace cuffs
    if (g.hands && lying < 0.5) {
      [g.hands.front, g.hands.back].forEach(function (h) { if (h) g.rect(h.x - 2.4, h.y - 3.6, 4.8, 1.8, '#efe9dc', '#9a9486', 0.4); });
    }
    // a tiny pale moth on the shoulder
    const flap = still ? 0.6 : 0.4 + 0.5 * Math.abs(Math.sin(time * 5));
    const mx = H.x - r * 1.05, my = H.y + r * 0.95;
    g.ellipse(mx - 1.6, my, 1.7 * flap + 0.4, 1.2, '#e9e6d6', null);
    g.ellipse(mx + 1.6, my, 1.7 * flap + 0.4, 1.2, '#e9e6d6', null);
    g.circle(mx, my, 0.7, '#6a6a60', null);
    // the lantern's wisp, pulsing (white in the form)
    if (g.hands && g.hands.back) {
      const b = g.hands.back, pulse = 0.5 + 0.5 * Math.sin(time * 2.6);
      g.glow(b.x, b.y - 3.6, 4.5 + pulse * 2.5, form ? '#ffffff' : WISP, 0.45 + 0.25 * pulse);
    }
    if (!form) return;
    // two symmetric shadow antlers over his head, tines on both sides
    const hx = H.x, top = H.y - r * 0.85, ac = 'rgba(43,33,66,0.9)', aw = Math.max(1, r * 0.17);
    [-1, 1].forEach(function (sd) {
      const bx = hx + sd * r * 0.38;
      g.line(bx, top, hx + sd * r * 0.8, top - r * 1.1, ac, aw);
      g.line(hx + sd * r * 0.62, top - r * 0.62, hx + sd * r * 1.25, top - r * 0.9, ac, aw * 0.8);
      g.line(hx + sd * r * 0.8, top - r * 1.1, hx + sd * r * 0.55, top - r * 1.7, ac, aw * 0.8);
      g.line(hx + sd * r * 0.8, top - r * 1.1, hx + sd * r * 1.1, top - r * 1.55, ac, aw * 0.8);
    });
    // glowing eyes and the smile widened by one stroke
    g.glow(H.x + r * 0.3, H.y - r * 0.08, r * 0.55, '#d6f0a0', 0.7);
    g.glow(H.x + r * 0.78, H.y - r * 0.08, r * 0.45, '#d6f0a0', 0.55);
    g.line(H.x + r * 0.05, H.y + r * 0.42, H.x + r * 0.8, H.y + r * 0.36, '#d9c9b0', lw * 1.6);
  }
  const DEC_SPRITE = {
    base: 'humanoid', build: 'slim', outfit: 'coat', palette: DEC_PAL,
    head: { size: 1, ears: 'none', horns: 'none', hair: 'short', beard: 'none', hat: 'none', face: 'none', eyes: 'normal', mouth: 'smile', blush: false },
    wings: 'none', tail: 'none', mainhand: 'cane', offhand: 'lantern', bling: [], extras: ['cape'],
    aura: { kind: 'sparkles', color: WISP }, overlay: decOverlay,
  };

  // ---- the hero ---------------------------------------------------------------------------------------------------------
  DD.registerHero({
    id: HERO, name: 'Deckard', epithet: 'the Trustworthy', race: 'Human', cls: 'Fey Warlock',
    role: 'Beguiler · Dread form · ranged control', complexity: 2,
    blurb: 'A human warlock whose patron is a very polite archfey. Deckard offers you a gift, a compliment and a charming little ' +
      'curse, and nobody has ever quite worked out whose side he is on. When he drops the smile, the Dread form makes him hit ' +
      'harder, and the monsters he hurts suddenly remember somewhere else to be.',
    color: VIOLET, unlock: null, pronoun: 'he',
    stats: { hp: 26, ap: 3, mov: 4, armor: 0, init: 2 }, growth: { hp: 4 }, flags: {}, resist: {},
    sprite: DEC_SPRITE,
    basic: 'dec_basic', signature: 'dec_signature',
    passive: PASSIVE,
    startingSkills: ['dec_drop_smile', 'dec_sweet'],
    skillPool: ['dec_drop_smile', 'dec_sweet', 'dec_trade', 'dec_glamour', 'dec_lights', 'dec_strings', 'dec_example', 'dec_exit', 'dec_lovely'],
    summons: [],
    barks: {
      select: ['How may I be of service? To you, specifically.', 'Ah. You came. Splendid. I did hope.', 'Whatever you need. Terms to follow.',
        'I was just thinking about you. Not like that.', 'You\'ll find I\'m very easy to trust.'],
      start: ['Shall we? I\'d hate to be rude.', 'Smile, everyone. It\'s for the best.', 'Nobody worry. I\'m on your side. Today.',
        'Lovely party. Terribly lovely. Stay close.', 'Do relax. I\'ll handle the awful bits.'],
      move: ['Pardon me.', 'Don\'t mind me. Nobody does.', 'Soft steps. Softer smiles.', 'Just passing through. Always.', 'Mind the shadows. They mind you.'],
      kill: ['Nothing personal. It was entirely personal.', 'There. Tidy. I do so hate a mess.', 'Another satisfied customer.',
        'Oh, was that yours? Terribly sorry.', 'One fewer opinion in the room.'],
      hurt: ['Ow. How rude.', 'That wasn\'t in the terms.', 'Careful. I bruise. And I remember.', 'Noted. Every bit of it.', 'Rude. I was being so nice.'],
      lowhp: ['Ah. Now we\'re negotiating.', 'I\'d like to renegotiate my position.', 'This is the part where I smile harder.', 'Anyone feeling generous? Anyone at all?'],
      downed: ['Do pick me up. I\'ll remember it. Gently.', 'This isn\'t the end. It\'s a pause.', 'Pity. I had a lovely speech.', 'Remember this when I\'m gone. Or don\'t.'],
      revive: ['Back. Did you miss me? Did you?', 'You\'ve done me a favour. I never forget one.', 'How kind. How very, very kind.', 'Still here. Still smiling.'],
      ally_down: ['Oh, no. Oh, dear. ...Oh, dear.', 'I\'ll look after their things. Carefully.', 'A tragedy. I\'m devastated. Really.',
        'Don\'t look at me. I was here the whole time.', 'Poor thing. They looked so trusting.'],
      levelup: ['I feel stronger. Don\'t you feel safer?', 'More of me. For everyone\'s benefit.', 'A new trick. For friends only.',
        'My patron is pleased. Mostly.', 'A little more of the Other Side. Free, this time.'],
      victory: ['See? Nobody betrayed anyone. This time.', 'I had a lovely time. Do check your pockets.', 'You trusted me and it worked out! Marvellous.',
        'A perfect afternoon. Nobody important was hurt.', 'Lovely. We should do this again. Soon.'],
      idle: ['I would never. ...Never, I said.', 'Friends! Look how many of us there are.', 'Tell me, what do you want most? Just curious.',
        'Sorry, was I smiling? I do that when I think.', 'Your secret is safe with me. Whichever it is.', 'I\'d never leave. Why would I leave?',
        'Ellaria calls me "a bit much". I\'m touched.', 'Marwyn trusts me so. It\'s touching. It\'s useful.', 'Syllamin and I are both fey. We don\'t discuss it.',
        'Zarathor\'s patron is louder than mine. Mine listens.', 'Slate has lovely shoulders. For standing behind.'],
      signature: ['Allow me to introduce a friend of mine.', 'My patron would like a word. Several.', 'Entirely without malice. Entirely.',
        'Do forgive the draught. Terribly tall, my patron.'],
      swap: ['{ally}, darling, do trade places. I insist.', 'Take my spot, {ally}. It\'s perfectly safe. Mostly.', 'After you, {ally}. No, truly. After you.',
        '{ally}! Lead on! I\'m right behind you. Right behind.'],
      dread: ['Don\'t mind my face. It does that.', 'Let me take off the nice part.', 'Smile\'s off. Shall we begin?', 'I\'m told this is the frightening bit.'],
      fear: ['Oh, there it is. That look. Lovely.', 'Yes. Run. Tell the others about me.', 'Shh. It\'s alright. It\'s not alright.'],
      deal: ['No strings. Don\'t check. Please don\'t check.', 'A gift! A gift is a gift is a gift.', 'Take it. Everyone takes it.'],
      flatter: ['Honestly, your hair. I\'m not joking.', 'Radiant. Look at you. Don\'t look at me.', 'You should be so proud. I am. Of me, for noticing.'],
      charm: ['I only want what\'s best for you.', 'Oh, I do love a good listener.', 'You\'re so right. About everything. Now come here.'],
      trade: ['A fair exchange. Mostly fair.', 'Your place for mine. Delighted.', 'Switch with me, friend.'],
      doubt: ['I wonder what you\'d do if I stopped helping.', 'Your back is right there. Hm. No.', 'Don\'t worry. I only think about it sometimes.',
        'Loyalty is so fragile. Kidding. Mostly.'],
      hush: ['...Hm.', 'Hush, now.', 'Nobody speak. Lovely.'],
      quest_given: ['A job for me? How thoughtful. Terms?', 'Work! For me! You shouldn\'t have. Truly.', 'Delighted. I\'ll be ever so thorough.'],
      quest_done: ['Paid! I\'ll remember your generosity.', 'Delightful. Do add it to the list of favours.', 'Done and dusted. Pleasure was mine. Mostly.'],
    },
  });

  // ---- loading-screen tips -----------------------------------------------------------------------------------------------
  DD.registerNarration('tips', [
    'Deckard\'s Dread form lasts two of his turns, this one included. Drop the Smile, then Fairy Lights, Darling frightens the whole room.',
    'A Frightened foe flees from Deckard on its turn and will not attack him. Make an Example hits it harder.',
    'No Strings Attached costs Deckard HP, not the ally. He insists it is a gift.',
  ]);

  // ---- the sim's window onto his kit (plan D18): per-fight counters, pure and JSON-safe ----------------------------------------
  function stats(cs) {
    const out = {};
    COUNTERS.forEach(function (k) { out[k] = 0; });
    const units = (cs && cs.units) || [];
    units.forEach(function (u) {
      const c = isDeck(u) && u.data && u.data.dec && u.data.dec.c;
      if (!c) return;
      COUNTERS.forEach(function (k) { out[k] += num(c[k]); });
    });
    return out;
  }

  // ---- test / debug API -------------------------------------------------------------------------------------------------------
  DD.Deckard = {
    HERO: HERO, FORM_DMG: FORM_DMG, TAKEN: TAKEN, FEAR_MULT: FEAR_MULT, FLEE_PROVOKE: FLEE_PROVOKE, fleeSpot: fleeSpot, DIV: DIV, DIV_COAT: DIV_COAT, SIG_TURNS: SIG_TURNS,
    DOUBT_CHANCE: DOUBT_CHANCE, HUSH_CHANCE: HUSH_CHANCE, COUNTERS: COUNTERS.slice(), FORGET: FORGET, BARKS: DD.getHero(HERO) ? DD.getHero(HERO).barks : null,
    DEC_SPRITE: DEC_SPRITE, PASSIVE: PASSIVE, SKILLS: SKILLS,
    stats: stats, inForm: inForm, formTurns: formTurns, sigTurns: sigTurns, divN: divN, hpOf: hpOf, passiveDesc: passiveDesc, dividend: dividend,
    moments: moments, smileScore: smileScore, exitPath: exitPath, tradeRefusal: tradeRefusal, charmRefusal: charmRefusal,
    painters: { decOverlay: decOverlay },
  };
})();
