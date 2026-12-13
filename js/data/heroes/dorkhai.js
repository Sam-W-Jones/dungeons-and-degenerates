/* Dungeons and Degenerates — js/data/heroes/dorkhai.js
 * Master Dorkhai the Grizzled, Human Guildmaster (he/him; h21, the 22nd hero; available from the start). Spec:
 * .tmp/h21/addendum-dorkhai.md (shared quest piece: .tmp/h21/addendum-quests.md). An old adventurer who runs the guild
 * now and came along "to supervise": he GIVES jobs to allies; the ally that finishes one earns a Guild Seal; when a
 * monster reaches the desk, the old sword still comes out.
 *   Jobs are DD.Quests records (source 'job', giverId = his unit): public notices (a WANTED foe, an escort client) any
 *   ally hero may claim, and personal jobs pinned on one ally hero (A Day's Work, Pest Control). Every job comes down
 *   ('expired') at the start of his next turn; his down withdraws them all. No summon ever holds a job; a summon's work
 *   counts for its owner. Staff can't claim: his own kill voids his bounty. A use whose jobs all come down unfinished
 *   costs nothing (its skill is ready again).
 *   The reward: Guild Seals (dor_seal, quest: 'reward'): +1 skill-hit damage per seal (2 from his level 5) on the holder's own skill hits and
 *   attacks of opportunity (o.flat), cap 3 (4 with The Grandfather Clause), lost on a down, dispellable.
 *   The Admin Fee (his ONE conditional heal, D9): when an ally finishes one of his jobs, once a round, he heals 4 (+3 with
 *   the Moth-Eaten Guild Coat) through DD.Act.heal(dork, dork, n, { via: 'lift:dorkhai' }) behind an active() check.
 *   Never a heal button, an HP threshold, a revive or a combat-start shield; he heals nobody else.
 *   The Hjalmar exchanges: both sides live HERE (DD.Dorkhai.HJ; hjalmar.js stays frozen, plan D12), barked with
 *   Act.bark on each unit, cosmetic DD.rng, never while simulating, only with both active; how they know each other
 *   stays vague (the user's call).
 *   No state.rng anywhere in his kit. Load time only registers (his four quest kinds through core's registry).
 * Registers: hero dorkhai, 11 skills (dor_*), 5 statuses, 4 quest kinds, 3 hero items, 3 tips. Test / debug API: DD.Dorkhai.
 */
(function () {
  'use strict';
  const DD = window.DD;
  const U = DD.util;

  const HERO = 'dorkhai';
  const SEAL = 'dor_seal', WANTED = 'dor_wanted', JOB = 'dor_job', ESCORT = 'dor_escort', SEEN = 'dor_seen';
  const K_BOUNTY = 'dor_q_bounty', K_WORK = 'dor_q_work', K_PEST = 'dor_q_pest', K_ESCORT = 'dor_q_escort';
  const KINDS = [K_BOUNTY, K_WORK, K_PEST, K_ESCORT];
  const TIER = ['', 'Copper', 'Silver', 'Gold', 'Employee of the Month'];
  const CAP = 3, CAP_GRANDFATHER = 4, FEE = 4, COAT_FEE = 3;   // h21:balance it1: FEE 3 -> 4 (knob 2); v3.7 lift: COAT_FEE 2 -> 3
  const SEAL_LEVEL = 5, SEAL_HI = 2;   // a seal adds SEAL_HI a hit from his level SEAL_LEVEL (h21:balance it3: knob 5)
  // Pest Control pays for a stun-like (Act.isStunLike: stun, sleep, frozen, Slipped) or one of these on a foe
  const CONTROL = ['root', 'slow', 'taunt', 'charmed', 'confused', 'sheep'];
  const DANGER = 3;   // Escort Mission's danger clause: a foe within this of the client (h21:balance it2: 2 -> 3, knob 4)
  // AutoPlay's control read: a ready skill whose tags or level keys name one of these
  const CONTROL_RE = /stun|root|slow|taunt|sleep|charm|confus|freez|frost|sheep|polymorph|slip/i;
  const GRANDFATHER = 'dor_grandfather', COAT = 'dor_guild_coat', PEN = 'dor_good_pen';
  const RED = '#a3423a', WAX = '#c0392b', BRASS = '#d8b25a', PAPER = '#efe2c0', CORK = '#b98a55', INK = '#2a211c';
  const JOB_SKILLS = ['dor_dead_alive', 'dor_days_work', 'dor_escort', 'dor_pest', 'dor_briefing'];
  const FOOTER = 'A job from Master Dorkhai: due at the start of his next turn. Failing costs nothing.';
  const LAST_JOB_WARNING = 'His last job skill. Without it Master Dorkhai has no quests to give, and nobody earns a Guild Seal.';

  // The Hjalmar exchanges (the user: familiar, how left vague). Each entry: [[speaker, line], [speaker, line]] with the
  // speaker 'D' (Master Dorkhai) or 'H' (Hjalmar); a third ['log', text] is a log line after the pair. Only Hjalmar
  // drops the title. No named job, place, debt, amount, year or event (the vagueness lint in his suite).
  const HJ = {
    hello: [
      [['D', 'Hjalmar.'], ['H', 'Dorkhai.'], ['log', 'Master Dorkhai and Hjalmar exchange a look. Neither of them explains it.']],
      [['H', 'Ooh ooh! Dorkhai! You got OLD!'], ['D', 'One of us had to.']],
      [['H', 'Hee hee! Dorkhai! Like old times!'], ['D', 'Nothing like old times. Behave.']],
      [['H', 'I didn\'t do it! Whatever it was! Back then!'], ['D', 'We\'ll talk about back then later, Hjalmar.']],
      [['D', 'Well, well. Hjalmar. Everybody hold on to your hats.'], ['H', 'Hee hee! Too late! Check your heads!']],
      [['D', 'Hjalmar. Still alive. Still not sorry, I\'d wager.'], ['H', 'Sorry? Never heard of it! Hee hee!']],
    ],
    job: [
      [['D', 'Hjalmar. One job. No bananas. I mean it this time.'], ['H', 'Ooh ooh! A job! Is there a banana in it?']],
      [['D', 'Hjalmar. A job. Do it properly. For once.'], ['H', 'Hee hee. I always do it properly. Ish.']],
      [['D', 'Don\'t make me regret this, Hjalmar.'], ['H', 'You ALWAYS say that!']],
      [['D', 'Hjalmar. The usual.'], ['H', 'Ooh ooh! The usual! ...What\'s the usual again?']],
      [['D', 'Sign here, Hjalmar. Your own name this time.'], ['H', 'Hee hee! I signed it with a banana.']],
    ],
    client: [
      [['D', 'Somebody escort Hjalmar. Mostly to keep an eye on him.'], ['H', 'Hee hee. Good luck with that.']],
    ],
    paid: [
      [['D', '...Not bad, Hjalmar. Don\'t let it go to your head.'], ['H', 'Too late! Hee hee!']],
      [['H', 'Hee hee! Told you I still had it!'], ['D', 'You never had it. You had luck.']],
      [['H', 'Ooh! Nice work, Dorkhai. Shame if something went missing.'], ['D', 'Don\'t, Hjalmar.']],
      [['H', 'Ooh ooh! Job done! Where\'s my seal?'], ['D', 'Paid. And I\'m counting my pockets.']],
      [['D', 'Hjalmar finished a job. Somebody write that down.'], ['H', 'Ta-da! Legit monkey! For a day!']],
    ],
    expired: [
      [['D', 'Hjalmar. Of course.'], ['H', 'I was busy! Busy pranking!']],
      [['D', 'Some things never change, Hjalmar.'], ['H', 'Hee hee. You knew. You always know.']],
      [['D', 'Expired. You\'re a constant, Hjalmar.'], ['H', 'Next time! Probably! Maybe!']],
    ],
    down: [
      [['H', 'Dorkhai! Get up, old man! Who else is gonna yell at me?']],
      [['H', 'Old man! Up! Who\'ll yell at me now?!']],
      [['H', 'Hey! You don\'t get to go first either!']],
    ],
    staff: [
      [['H', 'Hee hee hee! Staff can\'t claim bounties!'], ['D', 'I know the rules, Hjalmar.']],
      [['H', 'Ooh ooh! Rules are rules, Dorkhai!'], ['D', 'Don\'t.']],
    ],
  };
  // each moment's chance (the hello: his first turn start, once a fight; skipped when Biz is an active hero)
  const HJ_CHANCE = { hello: 0.6, job: 0.6, client: 1, paid: 0.7, expired: 0.6, down: 0.6, staff: 0.7 };

  // ---- helpers ------------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function G() { return DD.Grid; }
  function S() { return DD.Combat && DD.Combat.state; }
  function Q() { return DD.Quests; }
  function active(u) { return !!u && !u.dead && !u.downed; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function byPos(a, b) { return a.y - b.y || a.x - b.x; }
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function isDork(u) { return !!u && u.kind === 'hero' && u.defId === HERO; }
  /** An ally hero of the party (base side 'hero'): the only kind of unit that holds a job or a seal. */
  function isAllyHero(u) { return !!u && u.kind === 'hero' && u.side === 'hero'; }
  /** A foe by base side (a charmed enemy on loan is still a foe for his jobs); never an object. */
  function isFoeUnit(u) { return !!u && u.side === 'enemy' && !!u.kind; }
  function hostile(a, b) { return !!a && !!b && G().hostile(a, b); }
  /** The status instance st sits on unit u (status hooks fire for an attacker's and a mover's sources alike). */
  function holds(u, st) { return !!u && !!st && Array.isArray(u.statuses) && u.statuses.indexOf(st) >= 0; }
  /** A hit of the holder's own skill on a foe (attacks of opportunity go through modifyOpportunity instead). */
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
  function reach(user, id, L, base) {
    const d = DD.getSkill(id);
    if (!user || !d || !DD.Targeting || typeof DD.Targeting.reach !== 'function') return base;
    return DD.Targeting.reach(d, L || d.levels[0], user, base);
  }
  function dataOf(u) {
    const d = u.data || (u.data = {});
    return d.dor || (d.dor = fresh());
  }
  function fresh() { return { feeRound: -1, movedTurn: -1, hello: false, firstPaid: {}, useSeq: 0, penUsed: false, moments: {} }; }
  /** Read-only view of his bookkeeping (queries, descs and scores never create it). */
  function peek(u) { return (u && u.data && u.data.dor) || null; }
  function unitIn(s, id) { return Q() && Q().unit ? Q().unit(s, id) : null; }
  /** A summon's owner hero (by ownerId, in s), else the unit itself. */
  function ownerOf(u, s) {
    if (!u) return null;
    if (Q() && Q().ownerOf) return Q().ownerOf(u, s || S()) || u;
    return u;
  }
  function healWorth(u, n) {
    if (DD.AutoPlay && typeof DD.AutoPlay.healWorth === 'function') return DD.AutoPlay.healWorth(u, n);
    n = Number(n);
    if (!active(u) || !(n > 0)) return 0;
    const miss = (u.maxHp || 0) - (u.hp || 0);
    return miss > 0 ? Math.min(n, miss) * (miss > u.maxHp / 2 ? 1.5 : 0.8) : 0;
  }
  function line(list) { return U.line(list, DD.rng); }
  function article(w) { return /^[AEIOU]/.test(w) ? 'an ' : 'a '; }
  function shortName(u) {
    const n = String((u && u.name) || '?');
    if (n.length <= 10) return n;
    const w = n.split(/\s+/);
    return w[w.length - 1];
  }
  function clip(text, n) { text = String(text); return text.length <= n ? text : text.slice(0, n - 1) + '…'; }
  function inFight(u) { const s = S(); return !!s && !!u && Array.isArray(s.units) && s.units.indexOf(u) >= 0; }
  function hjalmarOf(s) {
    return s && s.units ? s.units.filter(function (x) { return x.kind === 'hero' && x.defId === 'hjalmar' && active(x); })[0] || null : null;
  }
  function bizActive(s) { return !!s && !!s.units && s.units.some(function (x) { return x.kind === 'hero' && x.defId === 'biz' && active(x); }); }

  // ---- money: seals and the fee ----------------------------------------------------------------------------------
  function capOf(giver) { return hasItem(giver, GRANDFATHER) ? CAP_GRANDFATHER : CAP; }
  function feeOf(u) { return FEE + (hasItem(u, COAT) ? COAT_FEE : 0); }
  /** Damage a seal adds to each hit: 1, SEAL_HI from the giver's level SEAL_LEVEL (h21:balance it3, knob 5). */
  function perOf(giver) { return giver && (giver.level || 1) >= SEAL_LEVEL ? SEAL_HI : 1; }
  function perSeal(st) { return Math.max(1, (st && st.data && st.data.per) || 1); }
  function sealsOf(u) {
    const st = u && Array.isArray(u.statuses) ? A().getStatus(u, SEAL) : null;
    return st ? Math.max(0, st.stacks || 0) : 0;
  }
  function tierOf(n) { return TIER[clamp(Math.round(n || 0), 0, 4)] || ''; }
  /** n more seals on a hero, never above the giver's cap and never lower; returns how many landed (0 at the cap). */
  function addSeals(u, n, giver) {
    if (!isAllyHero(u) || !active(u)) return 0;
    const cap = capOf(giver), cur = sealsOf(u);
    const next = Math.max(cur, Math.min(cap, cur + Math.max(0, Math.round(n || 0))));
    if (next <= cur) return 0;
    const inst = A().addStatus(u, SEAL, { stacks: next - cur, silent: true }, giver || u);
    if (!inst) return 0;
    inst.data = inst.data || {};
    inst.data.cap = Math.max(inst.data.cap || 0, cap);
    inst.data.per = Math.max(inst.data.per || 1, perOf(giver));
    if (inst.stacks !== next) { inst.stacks = next; A().touch(); }
    if (next >= 3 && cur < 3 && !A().simulating) Q().tally(S(), 'dorkhai.gold', 1);
    return next - cur;
  }
  /**
   * The Admin Fee (his ONE conditional heal, D9): called from his kinds' onDone after the seal lands. Once a round,
   * only while he is active, only himself; the same at any HP (no threshold).
   */
  function adminFee(dork) {
    const s = S(), d = peek(dork);
    if (!active(dork) || !s || !d || d.feeRound === s.round) return 0;
    d.feeRound = s.round;
    const healed = A().heal(dork, dork, feeOf(dork), { via: 'lift:dorkhai' });
    if (!(healed > 0)) d.feeRound = -1;   // a fee that healed nothing does not use up the round's chance
    if (healed > 0 && !A().simulating) {
      DD.FX.text(dork, '+' + healed + ' 📎 Admin fee', { color: BRASS, size: 13, parallel: true });
      A().log(dork.name + ' stamps the file closed and feels ' + healed + ' HP younger.', 'hero');
      A().maybeBark(dork, 'fee', 0.3);
    }
    return healed;
  }
  /** A buff dispel took a hero's seals (OVERRULED!): the beat, never a refund. */
  function confiscated(u, st, reason) {
    if (reason !== 'cleansed' || !u || A().simulating) return;
    DD.FX.text(u, 'Seals confiscated!', { color: '#ffb0a0', size: 14 });
    A().log(u.name + '\'s Guild Seals are confiscated.', 'hero');
    const s = S();
    if (s) Q().tally(s, 'dorkhai.confiscated', 1);
    const dork = s ? s.units.filter(function (x) { return isDork(x) && active(x); })[0] : null;
    if (dork) A().maybeBark(dork, 'confiscated', 0.6);
  }

  // ---- AutoPlay prices (pure; every one reads the state it is given) ---------------------------------------------------
  function canAct(u) {
    return active(u) && !A().isStunned(u) && !A().hasStatus(u, 'sheep');
  }
  function hitsArea(u) {
    return DD.Combat.slotsOf(u).some(function (sl) {
      const d = DD.getSkill(sl.id);
      const L = d && DD.skillLevel(d, sl.level || 1);
      return !!(L && L.dmg > 0 && d.area && d.area.shape && d.area.shape !== 'single');
    });
  }
  function hitsPerTurn(u) { return (DD.Combat.turnAp(u) || 3) / 2 + (hitsArea(u) ? 0.5 : 0); }
  function roundsLeft(s) { return Q() && typeof Q().roundsLeft === 'function' ? num(Q().roundsLeft(s)) : 5.5; }
  /** n more seals on u: 0.9 × hits a turn × rounds left, per seal still under the cap. */
  function sealWorth(u, n, giver, s) {
    const room = Math.max(0, capOf(giver) - sealsOf(u)), k = Math.min(n || 0, room);
    if (k <= 0 || !active(u)) return 0;
    return 0.9 * k * perOf(giver) * hitsPerTurn(u) * roundsLeft(s);
  }
  function feeWorth(dork, s) {
    const d = peek(dork);
    if (!active(dork) || (d && s && d.feeRound === s.round)) return 0;
    return 0.6 * healWorth(dork, feeOf(dork));
  }
  /** Is it this unit's turn right now (its cooldowns won't tick again before it acts)? */
  function actingNow(a, s) { return !!s && !!s.current && (s.current === a.id || (a.ownerId != null && s.current === a.ownerId)); }
  /** The ready slots of a unit that pass test(def, L): [{ def, L, level, ap, max }]. */
  function readySlots(a, s, test) {
    const out = [];
    const now = actingNow(a, s);
    DD.Combat.slotsOf(a).forEach(function (sl) {
      if (!sl || (sl.cd || 0) > (now ? 0 : 1)) return;
      const def = DD.getSkill(sl.id);
      if (!def || def.hype > 0) return;
      const L = DD.skillLevel(def, sl.level || 1);
      if (!L || !test(def, L)) return;
      const r = DD.Targeting.range(a, def, sl.level || 1);
      out.push({ def: def, L: L, level: sl.level || 1, ap: DD.Combat.costOf(a, def, sl.level || 1).ap, max: r ? r[1] : 1 });
    });
    return out;
  }
  function moveOf(a) { return Math.max(0, num(DD.Combat.effectiveMov ? DD.Combat.effectiveMov(a) : a.mov)); }
  /** A unit's best turn of damage on a foe: its two best ready damaging skills that fit its turn AP (0 out of reach). */
  function bestTurn(a, foe, s) {
    if (!canAct(a) || !active(foe)) return 0;
    const ap = DD.Combat.turnAp(a) || a.maxAp || 3, mv = moveOf(a);
    const hits = readySlots(a, s, function (def, L) { return L.dmg > 0; }).filter(function (o) {
      return o.ap <= ap && dist(a, foe) <= mv + o.max;
    }).map(function (o) { return { v: num(DD.AI.estimate(a, foe, o.L.dmg, o.def.element || null, false, o.def)), ap: o.ap }; })
      .sort(function (x, y) { return y.v - x.v; });
    if (!hits.length) return 0;
    let v = hits[0].v;
    for (let i = 1; i < hits.length; i++) if (hits[0].ap + hits[i].ap <= ap) { v += hits[i].v; break; }
    return v;
  }
  function allyHeroes(s, not) {
    return (s && s.units ? s.units : []).filter(function (x) { return isAllyHero(x) && active(x) && (!not || not.indexOf(x.id) < 0); });
  }
  function foesIn(s) { return (s && s.units ? s.units : []).filter(function (x) { return isFoeUnit(x) && active(x); }); }
  function summonsOf(a, s) { return (s && s.units ? s.units : []).filter(function (x) { return x.ownerId === a.id && active(x); }); }
  /** WANTED: the best ally hero ≠ the giver's best turn on the foe + 0.6 × the second best, over its HP + Block. */
  function bountyChance(foe, giverId, s) {
    if (!active(foe)) return 0;
    const turns = allyHeroes(s, [giverId]).map(function (a) {
      let v = bestTurn(a, foe, s);
      summonsOf(a, s).forEach(function (m) { v = Math.max(v, bestTurn(m, foe, s)); });
      return { a: a, v: v };
    }).sort(function (x, y) { return y.v - x.v; });
    const pool = turns.length ? turns[0].v + (turns[1] ? 0.6 * turns[1].v : 0) : 0;
    return clamp(0.8 * pool / Math.max(1, (foe.hp || 0) + (foe.block || 0)), 0.05, 0.85);   // sanity 90400: 46% paid at the old 1.0 / 0.9
  }
  function bestClaimant(foe, giverId, s) {
    const list = allyHeroes(s, [giverId]);
    let best = null, bv = -1;
    list.forEach(function (a) { const v = foe ? bestTurn(a, foe, s) : 0; if (v > bv) { bv = v; best = a; } });
    return best;
  }
  /** A Day's Work: what the holder can do this window (damage on a foe in reach, a heal on a hurt other ally, its summons). */
  function workEstimate(a, s) {
    let dmg = 0, heal = 0, pet = 0;
    foesIn(s).forEach(function (f) { dmg = Math.max(dmg, bestTurn(a, f, s)); });
    const hurt = allyHeroes(s, [a.id]).concat((s.units || []).filter(function (x) { return x.kind === 'summon' && x.side === 'hero' && active(x); }))
      .map(function (x) { return (x.maxHp || 0) - (x.hp || 0); }).filter(function (m) { return m > 0; }).sort(function (x, y) { return y - x; });
    if (canAct(a) && hurt.length) {
      readySlots(a, s, function (def, L) { return L.heal > 0; }).forEach(function (o) { heal = Math.max(heal, Math.min(o.L.heal, hurt[0])); });
    }
    summonsOf(a, s).forEach(function (m) { foesIn(s).forEach(function (f) { pet = Math.max(pet, bestTurn(m, f, s)); }); });
    return dmg + heal + pet;
  }
  function workChance(a, need, have, s) {
    if (!canAct(a)) return 0.05;
    const left = Math.max(1, (need || 0) - (have || 0)), est = workEstimate(a, s);
    return est >= left ? 0.75 : est >= 0.6 * left ? 0.35 : 0.1;   // sanity 90400: 52% paid at 0.85 / 0.5 / 0.15
  }
  /** Pest Control: a ready control of the holder or its summons with a foe in reach, or an armed trap of Hjalmar's by a foe. */
  function pestChance(a, s) {
    if (!canAct(a)) return 0.05;
    const foes = foesIn(s);
    function controlReady(u) {
      const mv = moveOf(u);
      return readySlots(u, s, function (def, L) {
        return (def.tags || []).some(function (t) { return CONTROL_RE.test(t); }) || Object.keys(L).some(function (k) { return CONTROL_RE.test(k); });
      }).some(function (o) { return foes.some(function (f) { return dist(u, f) <= mv + o.max; }); });
    }
    if (controlReady(a) || summonsOf(a, s).some(controlReady)) return 0.7;
    if (a.defId === 'hjalmar' && DD.Hjalmar && typeof DD.Hjalmar.traps === 'function') {
      const traps = DD.safe('dorkhai pest traps', DD.Hjalmar.traps, DD.Hjalmar, [a]) || [];
      if (traps.some(function (t) { return foes.some(function (f) { return dist(f, t) <= 2; }); })) return 0.7;
    }
    return 0.1;
  }
  function foeNear(client, s, r) { return foesIn(s).some(function (f) { return dist(f, client) <= r; }); }
  /** Escort: some ally hero ≠ the client, ≠ the giver can reach a tile next to the client this window. */
  function escortGuards(client, giverId, s) {
    return allyHeroes(s, [giverId, client.id]).filter(function (a) { return canAct(a) && dist(a, client) - 1 <= moveOf(a); })
      .sort(function (x, y) { return dist(x, client) - dist(y, client) || byPos(x, y); });
  }
  function escortChance(client, giverId, s) {
    if (!active(client) || !escortGuards(client, giverId, s).length) return 0.05;
    return foeNear(client, s, DANGER) ? 0.6 : foeNear(client, s, DANGER + 2) ? 0.25 : 0.05;   // sanity 90400: 32% paid at 0.75 / 0.35
  }
  /** Each kind's own chance (the piece ignores it; posting values, closeCost and the (long shot) badge read it). */
  function chance(q, s) {
    if (!q || !s) return 0;
    if (q.kind === K_BOUNTY) return bountyChance(unitIn(s, q.subject), q.giverId, s);
    if (q.kind === K_ESCORT) { const c = unitIn(s, q.subject); return c ? escortChance(c, q.giverId, s) : 0; }
    const h = unitIn(s, q.holder);
    if (!h) return 0;
    return q.kind === K_PEST ? pestChance(h, s) : workChance(h, q.need, q.have, s);
  }
  /** The claimant a value is priced for: the holder, else the ally the chance read picks. */
  function claimantFor(q, s) {
    if (q.holder != null) return unitIn(s, q.holder);
    const subj = unitIn(s, q.subject);
    if (q.kind === K_BOUNTY) return bestClaimant(subj, q.giverId, s);
    if (q.kind === K_ESCORT && subj) return escortGuards(subj, q.giverId, s)[0] || null;
    return null;
  }
  /** worth (addendum-quests §10.2): the seal ONLY (the fee is a heal the engine prices in a holder's dry run). */
  function worth(q, s) {
    const c = claimantFor(q, s);
    return c ? sealWorth(c, q.pay || 1, unitIn(s, q.giverId), s) : 0;
  }
  /** What posting this job is worth now: chance × (the seal + the fee no posting dry run sees). */
  function postValueOf(spec, s) {
    const fake = { kind: spec.kind, holder: spec.holder != null ? spec.holder.id : null, subject: spec.subject != null ? spec.subject.id : null,
      giverId: spec.giver.id, need: spec.need || 1, have: 0, pay: 1 };
    return chance(fake, s) * (worth(fake, s) + feeWorth(spec.giver, s));
  }
  /** autoplayValue of a job post (the record its dry run creates adds nothing in A2). */
  function postValue(ctx) {
    const u = ctx && ctx.user, s = S();
    if (!u || !s || !ctx.skill) return 0;
    const id = ctx.skill.id, t = ctx.targetUnit, L = ctx.L || {};
    if (id === 'dor_briefing') {
      return briefable(u, L.r || 2, s).reduce(function (v, a) {
        return v + postValueOf({ kind: K_WORK, holder: a, giver: u, need: L.need || 10 }, s);
      }, 0);
    }
    if (!t || jobRefusal(id, u, t, s) !== true) return 0;
    if (id === 'dor_dead_alive') return postValueOf({ kind: K_BOUNTY, subject: t, giver: u }, s);
    if (id === 'dor_days_work') return postValueOf({ kind: K_WORK, holder: t, giver: u, need: L.need || 10 }, s);
    if (id === 'dor_pest') return postValueOf({ kind: K_PEST, holder: t, giver: u }, s);
    if (id === 'dor_escort') return postValueOf({ kind: K_ESCORT, subject: t, giver: u }, s);
    return 0;
  }
  /** ' (long shot)' on the aim badge when the holder's chance is under 0.2 (the hover teaches the fit). */
  function longShot(kind, a, u, need, s) {
    if (!s || !a || !u || !inFight(u)) return '';
    const c = chance({ kind: kind, holder: a.id, subject: null, giverId: u.id, need: need || 1, have: 0, pay: 1 }, s);
    return c < 0.2 ? ' (long shot)' : '';
  }

  // ---- the four quest kinds (DD.Quests records; hooks get (q, s, ...engine args)) ------------------------------
  function giverOf(q, s) { return unitIn(s, q.giverId); }
  function group(q, s) {
    const g = giverOf(q, s);
    return { key: 'dor:' + q.giverId, title: (g ? g.name : 'Master Dorkhai') + '\'s jobs', sub: 'due at his next turn', icon: '📌' };
  }
  function payText(q, s) {
    const n = q.pay || 1, per = perOf(giverOf(q, s));
    return 'Pays ' + n + ' Guild Seal' + (n === 1 ? '' : 's') + (q.data && q.data.block ? ' and ' + q.data.block + ' Block' : '') +
      ' (+' + per + ' damage on each of that ally\'s skill hits per seal).';
  }
  function taskText(q, s) {
    const subj = q.subject != null ? unitIn(s, q.subject) : null;
    if (q.kind === K_BOUNTY) return clip('WANTED: ' + (subj ? subj.name : 'a foe'), 30);
    if (q.kind === K_ESCORT) return clip('Escort: ' + (subj ? shortName(subj) : 'a client'), 30);
    return q.name;
  }
  function row(q, s) {
    const text = taskText(q, s);
    if (q.status === 'open') {
      if (q.stuck) return { text: text };
      const need = Math.max(1, q.need || 1), have = Math.min(need, Math.max(0, Math.floor(q.have || 0)));
      const prog = need <= 4 ? new Array(have + 1).join('●') + new Array(need - have + 1).join('○') : have + '/' + need;
      return { text: text, progress: prog + ((q.pay || 1) > 1 ? ' 🏵️×' + q.pay : ''), tone: 'open' };
    }
    if (q.status === 'done') {
      const c = q.claimant != null ? unitIn(s, q.claimant) : null;
      const tier = q.data && typeof q.data.tier === 'string' ? q.data.tier : (c && sealsOf(c) ? tierOf(sealsOf(c)) : '');
      return { text: text, progress: tier ? '✅ PAID (' + tier + ')' : '✅ PAID', tone: 'done' };
    }
    const label = { expired: 'Came down · no charge', void: 'VOID', withdrawn: 'Withdrawn', over: '—', failed: 'Came down · no charge' }[q.status] || q.status;
    return { text: text, progress: label, tone: 'grey' };
  }
  function tip(q, s) {
    const subj = q.subject != null ? unitIn(s, q.subject) : null;
    const lines = [];
    if (q.kind === K_BOUNTY) {
      lines.push('WANTED: ' + (subj ? subj.name : 'a foe'));
      lines.push('The ally who defeats it, or whose summon does, earns the pay (staff can\'t claim).');
    } else if (q.kind === K_WORK) {
      lines.push('A Day\'s Work: ' + Math.min(q.have || 0, q.need) + ' of ' + q.need + ' damage to foes or healing of others (its summons\' too).');
    } else if (q.kind === K_PEST) {
      lines.push('Pest Control: Stun, Root, Slow, Taunt, Charm or Confuse a foe (sleeps, freezes, slips and sheep count).');
    } else {
      lines.push('Escort: ' + (subj ? subj.name : 'a client'));
      lines.push('The first other ally to end its turn next to it with a foe within ' + DANGER + ' of it earns the pay.');
    }
    lines.push(payText(q, s));
    lines.push(FOOTER);
    return lines;
  }
  /** Take the job's status off its unit (silent; only the one of this record). */
  function dropMark(s, q) {
    const id = q.kind === K_BOUNTY ? WANTED : q.kind === K_ESCORT ? ESCORT : JOB;
    const u = unitIn(s, q.kind === K_BOUNTY || q.kind === K_ESCORT ? q.subject : q.holder);
    const st = u ? A().getStatus(u, id) : null;
    if (st && st.data && st.data.uid === q.uid) A().removeStatus(u, id, { silent: true });
  }
  /** THE PAY (onDone): the seal on the claimant (an ally hero; a summon's work pays its owner), Escort III's Block, the beat, the fee. */
  function onDone(q, s, claimant, how) {
    const giver = giverOf(q, s);
    q.data = q.data || {};
    let landed = 0;
    if (isAllyHero(claimant)) landed = addSeals(claimant, q.pay || 1, giver);
    q.data.paid = landed;
    q.data.tier = isAllyHero(claimant) && sealsOf(claimant) ? tierOf(sealsOf(claimant)) : '';   // a paid row keeps the tier it was paid at
    if (q.data.block && active(claimant)) A().addBlock(claimant, q.data.block);
    dropMark(s, q);
    if (!A().simulating) payBeat(q, s, giver, claimant, landed);
    if (giver && isAllyHero(claimant) && claimant.id !== q.giverId) adminFee(giver);
  }
  function payBeat(q, s, giver, c, landed) {
    if (!c) return;
    const n = sealsOf(c), by = q.data && q.data.byId != null ? unitIn(s, q.data.byId) : null;
    fxCustom(c, 520, drawStamp);
    DD.FX.shake(3, 120);
    DD.FX.particles(c, { kind: 'coins', count: 8, color: BRASS, parallel: true });
    DD.FX.sound('hit', { vol: 0.5 });
    DD.FX.sound('buy', { vol: 0.6 });
    if (landed > 0) {
      DD.FX.text(c, '🏵️ PAID!', { color: BRASS, size: 15 });
      DD.FX.text(c, n >= 4 ? 'EMPLOYEE OF THE MONTH!' : n >= 3 ? 'GOLD SEAL!' : n === 2 ? 'SILVER SEAL!' : 'COPPER SEAL', { color: WAX, size: 14, parallel: true });
      A().log(c.name + ' delivers: ' + taskText(q, s) + '. PAID: ' + c.name + ' holds ' + article(tierOf(n)) + tierOf(n) + ' Seal now.', 'hero');
      if (DD.rng.next() < 0.3) A().log('The guild keeps ten percent. Of the glory.', 'hero');
    } else if (!active(c) || n < capOf(giver)) {
      A().log(c.name + ' delivers: ' + taskText(q, s) + ', from the floor. The guild doesn\'t pay the unconscious.', 'hero');
      return;
    } else {
      DD.FX.text(c, '🤝 ' + tierOf(n) + ' already', { color: BRASS, size: 13 });
      A().log(c.name + ' delivers: ' + taskText(q, s) + '. The seals are maxed out, so the guild pays in handshakes.', 'hero');
    }
    if (c.defId === 'biz' && landed > 0 && giver) {
      const d = dataOf(giver);
      if (!d.firstPaid.biz) { d.firstPaid.biz = true; A().log('The guild pays Biz. His robots can invoice him.', 'hero'); }
    }
    if (!giver || !active(giver)) return;
    if (q.kind === K_BOUNTY && by && by.kind === 'hero' && by.defId === 'betty') {
      A().log('Betty eats the WANTED poster. Payment stands.', 'hero');
      A().maybeBark(giver, 'betty_bounty', 0.7);
      return;
    }
    if (by && by.kind === 'summon') {
      if (c.defId === 'biz') A().bark(giver, 'subcontract'); else A().maybeBark(giver, 'paid_summon', 0.5);
      return;
    }
    if (c.defId === 'hjalmar' && moment(giver, 'paid')) return;
    if (landed > 0 && n >= 3 && n - landed < 3) { A().bark(giver, 'gold'); return; }
    if (landed <= 0) { A().bark(giver, 'overqualified'); return; }
    A().maybeBark(giver, 'paid', 0.5);
  }
  /** Any other close: the mark comes off, the beat, and the refund (a use whose records all came down unfinished). */
  function onClose(q, s, status) {
    q.data = q.data || {};
    dropMark(s, q);
    const giver = giverOf(q, s);
    if (status !== 'over' && giver) refund(q, s, giver);
    if (A().simulating || status === 'over' || q.how === 'medical') return;
    closeBeat(q, s, status, giver);
  }
  function refund(q, s, giver) {
    const same = Q().list(s, function (r) { return r.giverId === q.giverId && r.data && r.data.use === q.data.use; });
    if (same.some(function (r) { return r.status === 'open' || r.status === 'done'; })) return;
    if (same.some(function (r) { return r.status === 'over'; })) return;
    const slot = DD.Combat.slotsOf(giver).filter(function (sl) { return sl.id === q.data.skill; })[0];
    q.data.refund = true;
    if (!slot || !(slot.cd > 0)) return;
    A().setCooldown(giver, q.data.skill, 0);
    if (!A().simulating) {
      DD.FX.text(giver, '📜 Ready again', { color: PAPER, size: 12, parallel: true });
      // not 'dorkhai.refund': the sim adds tallies and the kinds' report() fields by name, and report.refund counts the
      // uses the rule refunded; this one counts only the refunds that put a skill back early (a cooldown still running)
      Q().tally(s, 'dorkhai.ready', 1);
    }
  }
  function closeBeat(q, s, status, giver) {
    const subj = q.subject != null ? unitIn(s, q.subject) : null, h = q.holder != null ? unitIn(s, q.holder) : null;
    const on = subj || h;
    if (on) {
      DD.FX.text(on, status === 'expired' ? 'Came down · no charge' : status === 'void' ? 'VOID' : 'Withdrawn', { color: '#b8b2a4', size: 12, parallel: true });
      if (status === 'expired') fxCustom(on, 600, drawCameDown);
    }
    if (status === 'expired') {
      if (q.kind === K_BOUNTY) A().log('Nobody claimed the bounty on ' + (subj ? subj.name : 'the foe') + '. It comes down.', 'hero');
      else if (q.kind === K_ESCORT) A().log('Nobody guarded ' + (subj ? subj.name : 'the client') + '. The escort job comes down.', 'hero');
      else A().log((h ? h.name : 'The ally') + '\'s job comes down unfinished. No charge: it goes back on the board.', 'hero');
      if (giver && active(giver) && !(h && h.defId === 'hjalmar' && moment(giver, 'expired'))) A().maybeBark(giver, 'expired', 0.3);
    } else if (status === 'void') {
      if (q.kind === K_BOUNTY) {
        const staff = q.how === 'staff';
        A().log('The bounty on ' + (subj ? subj.name : 'the foe') + ' is void' + (staff ? ': staff can\'t claim.' : '.'), 'hero');
        if (giver && active(giver)) {
          if (staff) { if (!moment(giver, 'staff')) A().bark(giver, 'void'); } else A().maybeBark(giver, 'void', 0.4);
        }
      } else A().log('The escort job on ' + (subj ? subj.name : 'the client') + ' is void.', 'hero');
    } else if (status === 'withdrawn') {
      A().log((h ? h.name : 'The ally') + '\'s job is withdrawn. The guild doesn\'t bill the unconscious.', 'hero');
    }
  }
  function report(q) { return { seals: (q.data && q.data.paid) || 0, refund: q.data && q.data.refund ? 1 : 0 }; }
  /** A record held by one ally that it can no longer finish (the holder gone). */
  function holderStuck(q, s) { return !active(unitIn(s, q.holder)); }
  function closeIfMine(q, s, u, inst, reason, statusId, close) {
    if (!u || !inst || inst.id !== statusId || reason !== 'cleansed' || !inst.data || inst.data.uid !== q.uid) return;
    Q().close(q, close, 'cleansed');
  }
  function marksOn(id, mark, color, at) { return id == null ? [] : [{ unitId: id, mark: mark, color: color, at: at || 'head' }]; }
  // escort: is a foe within DANGER of the client (cached per state and mutations: endValue runs for every candidate tile)
  const nearCache = new WeakMap();
  function clientThreatened(s, client) {
    if (!s || !client) return false;
    let c = nearCache.get(s);
    if (!c || c.m !== s.mutations) { c = { m: s.mutations, by: {} }; nearCache.set(s, c); }
    if (c.by[client.id] === undefined) c.by[client.id] = active(client) && foeNear(client, s, DANGER);
    return c.by[client.id];
  }
  function common(id, name, icon, pub, extra) {
    return Object.assign({
      id: id, owner: HERO, source: 'job', public: pub, name: name, icon: icon, keep: false,
      group: group, row: row, tip: tip, onDone: onDone, onClose: onClose, report: report, worth: worth, chance: chance,
      paintMark: paintMark,
    }, extra);
  }
  const BOUNTY = common(K_BOUNTY, 'WANTED', '📌', true, {
    hooks: {
      onAnyDeath: function (q, s, dead, d) {
        if (!dead || dead.id !== q.subject) return;
        const credit = d && (d.credit || d.source);
        const cu = credit ? ownerOf(credit, s) : null;
        q.data = q.data || {};
        q.data.byId = credit ? credit.id : null;
        if (cu && isAllyHero(cu) && cu.id !== q.giverId) Q().complete(q, cu, 'kill');
        else Q().close(q, 'void', cu && cu.id === q.giverId ? 'staff' : cu ? 'foe' : 'no credit');
      },
      onStatusRemoved: function (q, s, u, inst, reason) { if (u && u.id === q.subject) closeIfMine(q, s, u, inst, reason, WANTED, 'void'); },
    },
    marks: function (q) { return marksOn(q.subject, 'wanted', WAX); },
    stuck: function (q, s) { return !active(unitIn(s, q.subject)) || !allyHeroes(s, [q.giverId]).length; },
    closeCost: function (q, s, status) { return status === 'void' ? 0.5 * chance(q, s) * worth(q, s) : 0; },
  });
  const WORK = common(K_WORK, 'A Day\'s Work', '🧰', false, {
    hooks: {
      onTakeDamage: function (q, s, d) {
        if (!d || !isFoeUnit(d.target) || !d.credit) return;
        const o = ownerOf(d.credit, s);
        if (!o || o.id !== q.holder) return;
        const n = (d.dealt || 0) + (d.blocked || 0) + (d.overkill || 0);   // overkill counts (it is damage dealt)
        if (n > 0) { q.data.byId = d.credit.id; Q().progress(q, n, 'damage', o); }
      },
      onHealed: function (q, s, u, n, src) {
        if (!(n > 0) || !src || !u || u.side !== 'hero' || u.id === q.holder) return;
        const o = ownerOf(src, s);
        if (o && o.id === q.holder) { q.data.byId = src.id; Q().progress(q, n, 'heal', o); }
      },
      onDowned: function (q, s, u) { if (u && u.id === q.holder) Q().close(q, 'withdrawn', 'down'); },
      onStatusRemoved: function (q, s, u, inst, reason) { if (u && u.id === q.holder) closeIfMine(q, s, u, inst, reason, JOB, 'withdrawn'); },
    },
    marks: function (q) { return marksOn(q.holder, 'notice', WAX); },
    stuck: holderStuck,
  });
  const PEST = common(K_PEST, 'Pest Control', '🐀', false, {
    hooks: {
      onStatusApplied: function (q, s, u, inst, src) {
        if (!inst || !src || !isFoeUnit(u) || !active(u)) return;
        if (!(A().isStunLike(inst.id) || CONTROL.indexOf(inst.id) >= 0)) return;
        const o = ownerOf(src, s);
        if (o && o.id === q.holder) { q.data.byId = src.id; Q().complete(q, o, inst.id); }
      },
      onDowned: function (q, s, u) { if (u && u.id === q.holder) Q().close(q, 'withdrawn', 'down'); },
      onStatusRemoved: function (q, s, u, inst, reason) { if (u && u.id === q.holder) closeIfMine(q, s, u, inst, reason, JOB, 'withdrawn'); },
    },
    marks: function (q) { return marksOn(q.holder, 'notice', WAX); },
    stuck: holderStuck,
  });
  /** Escort: would `unit` (or its owner) finish it by ending its turn on (x, y)? */
  function guardsAt(q, s, unit, x, y) {
    const client = unitIn(s, q.subject);
    if (!client || !active(client) || !unit || !active(unit)) return null;
    if (Math.abs(x - client.x) + Math.abs(y - client.y) !== 1) return null;
    const o = ownerOf(unit, s);
    if (!isAllyHero(o) || o.id === q.subject || o.id === q.giverId) return null;
    return clientThreatened(s, client) ? o : null;
  }
  const ESCORT_KIND = common(K_ESCORT, 'Escort Mission', '🚩', true, {
    hooks: {
      onTurnEnd: function (q, s, unit) {
        const o = unit ? guardsAt(q, s, unit, unit.x, unit.y) : null;
        if (!o) return;
        q.data.byId = unit.id;
        Q().complete(q, o, 'guard');
      },
      onDowned: function (q, s, u) { if (u && u.id === q.subject) Q().close(q, 'void', 'client down'); },
      onStatusRemoved: function (q, s, u, inst, reason) { if (u && u.id === q.subject) closeIfMine(q, s, u, inst, reason, ESCORT, 'void'); },
    },
    marks: function (q) { return marksOn(q.subject, 'client', BRASS, 'feet').concat(marksOn(q.subject, 'pennant', RED)); },
    stuck: function (q, s) { return !active(unitIn(s, q.subject)); },
    endValue: function (q, s, unit, x, y) {
      const o = guardsAt(q, s, unit, x, y);
      return o ? sealWorth(o, q.pay || 1, giverOf(q, s), s) : 0;
    },
  });

  // ---- posting ---------------------------------------------------------------------------------------------------
  /** Open records of his (this giver) in s. */
  function jobsOf(s, giverId, open) {
    if (!Q() || !s) return [];
    return Q().list(s, { giverId: giverId, open: open === undefined ? true : open });
  }
  function personalJob(s, unitId, giverId) {
    return Q().holding(s, unitId, 'job').filter(function (r) { return r.giverId === giverId; })[0] || null;
  }
  function pinned(s, unitId, giverId, kind) {
    return Q().pinnedOn(s, unitId).filter(function (r) { return r.giverId === giverId && r.kind === kind; })[0] || null;
  }
  /** The §5.4 refusals, in order (true when the unit can take this job). */
  function jobRefusal(skillId, u, t, s) {
    if (!t || !s) return true;
    if (skillId === 'dor_dead_alive') {
      if (t.tier === 'minion') return 'The guild doesn\'t post bounties on minions. Beneath us.';
      if (A().isBoss(t)) return 'No bounty on the boss. That\'s the whole job.';
      if (pinned(s, t.id, u.id, K_BOUNTY)) return 'Already wanted.';
      return true;
    }
    if (t.kind === 'summon') return 'The guild only hires heroes. Its owner can take the job.';
    if (t.side !== 'hero' || t.kind !== 'hero') return 'Not a member.';
    if (t.downed) return 'Down. The guild doesn\'t bill the unconscious.';
    if (skillId === 'dor_escort') return pinned(s, t.id, u.id, K_ESCORT) ? 'Already under escort.' : true;
    const own = personalJob(s, t.id, u.id);
    if (own) return 'Already on a job: ' + own.name + '.';
    return true;
  }
  function canTargetJob(skillId) {
    return function (ctx) {
      const t = ctx && ctx.targetUnit, u = ctx && ctx.user;
      if (!t || !u) return true;
      return jobRefusal(skillId, u, t, S());
    };
  }
  /** Allies Morning Briefing would brief: active ally heroes within r, not him, not on a job of his (by position). */
  function briefable(u, r, s) {
    if (!u || !s || !Q()) return [];
    return allyHeroes(s, [u.id]).filter(function (a) { return dist(a, u) <= r && !personalJob(s, a.id, u.id); }).sort(byPos);
  }
  function nextUse(u) { const d = dataOf(u); d.useSeq = (d.useSeq || 0) + 1; return d.useSeq; }
  /** Post one job: the record, its status (with the record's uid), the notice FX, the log and the bark (not the announce). */
  function post(u, kind, target, opts) {
    const s = S();
    if (!s || !Q() || !active(u) || !active(target)) return null;
    const pub = kind === K_BOUNTY || kind === K_ESCORT;
    const q = Q().start(s, { kind: kind, holder: pub ? null : target, subject: pub ? target : null, giverId: u.id, need: opts.need || 1, pay: 1,
      data: { use: opts.use, skill: opts.skill, sweet: false, block: opts.block || 0, refund: false } });
    if (!q) return null;
    const sid = kind === K_BOUNTY ? WANTED : kind === K_ESCORT ? ESCORT : JOB;
    const inst = A().addStatus(target, sid, { silent: true }, u);
    if (inst) { inst.data = inst.data || {}; inst.data.uid = q.uid; }
    if (!A().simulating) {
      DD.FX.projectile(u, target, { kind: 'custom', draw: drawNoticeFlight, color: PAPER, arc: true, ms: opts.delay ? 420 + opts.delay : 420 });
      DD.FX.text(target, { [K_BOUNTY]: '📌 WANTED', [K_WORK]: '🧰 A Day\'s Work!', [K_PEST]: '🐀 Pest Control!', [K_ESCORT]: '🚩 Escort!' }[kind],
        { color: kind === K_BOUNTY ? WAX : PAPER, size: 14, parallel: !!opts.delay });
      DD.FX.sound('buff', { vol: 0.5 });
    }
    return q;
  }
  /** The bark after a personal post (the named keys first), then the holder's reply through DD.Quests.announce. */
  function postBark(u, a, q, key, chance0) {
    if (A().simulating) return;
    if (a.defId === 'priscilla') A().bark(u, 'priscilla_job');
    else if (a.defId === 'gus') A().bark(u, 'gus_job');
    else if (!(a.defId === 'hjalmar' && moment(u, 'job'))) A().maybeBark(u, key, chance0);
    Q().announce(q);
  }
  function personalExecute(kind, logText) {
    return function (ctx) {
      const u = ctx.user, a = ctx.targetUnit, s = S();
      if (ctx.rpEcho || !active(u) || !active(a) || jobRefusal(ctx.skill.id, u, a, s) !== true) return;
      const q = post(u, kind, a, { use: nextUse(u), skill: ctx.skill.id, need: ctx.L.need || 1 });
      if (!q) return;
      if (!A().simulating) A().log(logText(u, a, ctx.L), 'hero');
      postBark(u, a, q, kind === K_PEST ? 'pest' : 'post', 0.4);
    };
  }

  // ---- the Hjalmar moments ------------------------------------------------------------------------------------------
  /** Play one exchange (cosmetic DD.rng, never simulating, only with both active, at most once a fight a moment). */
  function moment(dork, key) {
    if (A().simulating || !active(dork)) return false;
    const s = S(), d = peek(dork), hj = hjalmarOf(s);
    if (!s || !d || !hj || d.moments[key]) return false;
    if (DD.rng.next() >= (HJ_CHANCE[key] === undefined ? 0.6 : HJ_CHANCE[key])) return false;
    d.moments[key] = true;
    exchange(dork, hj, line(HJ[key]));
    return true;
  }
  function exchange(dork, hj, pair) {
    (pair || []).forEach(function (l) {
      if (l[0] === 'log') A().log(l[1], 'hero');
      else A().bark(l[0] === 'H' ? hj : dork, l[1]);
    });
  }
  /** E: Hjalmar's line when Dorkhai goes down (only Hjalmar speaks). */
  function downMoment(dork) {
    const s = S(), d = peek(dork), hj = hjalmarOf(s);
    if (A().simulating || !s || !d || !hj || d.moments.down) return false;
    if (DD.rng.next() >= HJ_CHANCE.down) return false;
    d.moments.down = true;
    exchange(dork, hj, line(HJ.down));
    return true;
  }

  // ---- the passive's hooks ------------------------------------------------------------------------------------------
  function start(u) {
    if (!isDork(u)) return;
    const d = u.data || (u.data = {});
    d.dor = fresh();
  }
  /** His turn start (stunned, asleep or a sheep too): every job of his comes down (refunds ride onClose), then the hello. */
  function openTheHall(u) {
    if (!isDork(u)) return;
    const s = S();
    if (!s || !Q()) return;
    Q().closeAll(s, { giverId: u.id }, 'expired', 'deadline');
    const d = dataOf(u);
    if (d.hello) return;
    d.hello = true;
    if (!bizActive(s)) moment(u, 'hello');
  }
  function moved(u) {
    if (!isDork(u)) return;
    const s = S();
    if (!s) return;
    const d = dataOf(u);
    d.prevMoved = d.movedTurn;   // Undo takes the walk (and the standing-still bonus it cost) back
    d.movedTurn = s.turn;
  }
  /** Combat.undo (a walk or a swap): he has not moved this turn after all. */
  function onUndone(e) {
    const u = e && e.unit, d = u && isDork(u) ? peek(u) : null;
    if (d && typeof d.prevMoved === 'number') { d.movedTurn = d.prevMoved; d.prevMoved = -1; }
  }
  DD.afterLoad(function () { if (DD.Events && DD.Events.on) DD.Events.on('move:undone', onUndone); });
  function medicalLeave(u) {
    if (!isDork(u)) return;
    const s = S();
    if (!s || !Q()) return;
    const n = Q().closeAll(s, { giverId: u.id }, 'withdrawn', 'medical');
    if (A().simulating) return;
    if (n > 0) A().log(u.name + ' is down. His jobs come off the board: medical leave.', 'hero');
    downMoment(u);
  }
  function books(u) {
    if (!isDork(u) || A().simulating) return;
    const s = S();
    if (!s || !Q()) return;
    const all = Q().list(s, { giverId: u.id });
    if (!all.length) return;
    const paid = all.filter(function (q) { return q.status === 'done'; }).length;
    const held = s.units.filter(function (x) { return isAllyHero(x) && x !== u && sealsOf(x) > 0; }).sort(byPos)
      .map(function (x) { return x.name + ': ' + tierOf(sealsOf(x)) + '.'; });
    A().log('Guild books: ' + all.length + ' job' + (all.length === 1 ? '' : 's') + ' posted, ' + paid + ' paid.' + (held.length ? ' ' + held.join(' ') : ''), 'hero');
  }
  function isJobSkill(def) { return !!def && (def.tags || []).indexOf('job') >= 0; }
  /** The Good Pen: the first job he posts each fight costs 0 AP (pure: it only reads his bookkeeping). */
  function goodPen(c) {
    if (!c || !isDork(c.unit) || !isJobSkill(c.skill) || !hasItem(c.unit, PEN)) return;
    const d = peek(c.unit);
    if (d && !d.penUsed) c.ap = 0;
  }
  function penSpent(p) {
    if (!p || !isDork(p.unit) || p.consumable || !isJobSkill(p.skill) || !hasItem(p.unit, PEN)) return;
    const d = peek(p.unit);
    if (d && !d.penUsed && !(p.ap > 0)) d.penUsed = true;
  }

  // ---- FX painters (cosmetic; draw(c, x, y, p, view); yaw-safe: vertical shapes and circles) ------------------------------
  function zoomOf(view) { return (view && view.zoom) || 1; }
  function ease(p) { p = clamp(num(p), 0, 1); return 1 - (1 - p) * (1 - p); }
  function tileAt(p) { return { x: p.x, y: p.y, h: DD.FX.tileH ? DD.FX.tileH(p.x, p.y) : 0 }; }
  function fxCustom(p, ms, draw) {
    if (A().simulating || !p) return;
    DD.FX.custom('custom', { at: tileAt(p), ms: ms, layer: 'world', draw: draw });
  }
  /** A folded parchment notice with a red seal dot, tumbling along the projectile's arc. */
  function drawNoticeFlight(c, x, y, p, view) {
    const z = zoomOf(view), a = Math.sin(num(p) * Math.PI * 3) * 0.5, s = 5 * z;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = Math.max(0.6, 0.8 * z);
    c.beginPath(); c.rect(-s, -s * 0.8, s * 2, s * 1.6); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-s, -s * 0.8); c.lineTo(0, 0); c.lineTo(s, -s * 0.8); c.stroke();
    c.fillStyle = WAX; c.beginPath(); c.arc(0, 0, 1.6 * z, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  /** PAID: a red wax disc drops onto the claimant, squashes on contact, a gold ring spreads; no lettering. */
  function drawStamp(c, x, y, p, view) {
    const z = zoomOf(view);
    p = clamp(num(p), 0, 1);
    const top = y - 46 * z, fall = p < 0.35 ? ease(p / 0.35) : 1;
    const cy = top - 26 * z * (1 - fall);
    const squash = p >= 0.35 && p < 0.55 ? 1 - (p - 0.35) / 0.2 * 0.3 : 1;
    c.save();
    c.globalAlpha *= p > 0.8 ? Math.max(0, 1 - (p - 0.8) / 0.2) : 1;
    if (p >= 0.35) {
      const k = (p - 0.35) / 0.65, r = (8 + 16 * k) * z;
      c.strokeStyle = 'rgba(216,178,90,' + (0.8 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 2 * z;
      c.beginPath(); c.ellipse(x, cy, r, r * 0.5, 0, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = WAX; c.strokeStyle = '#5e1f1c'; c.lineWidth = 1.2 * z;
    c.beginPath(); c.ellipse(x, cy, 12 * z * (2 - squash), 12 * z * squash * 0.7, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath(); c.ellipse(x - 3.5 * z, cy - 3 * z * squash, 3.4 * z, 1.7 * z, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  /** Old Habits: a wide pale arc with a brass glint (heavier when he stood his ground). */
  function drawSlash(c, x, y, p, view, evt) {
    const z = zoomOf(view), heavy = !!(evt && evt.heavy);
    p = clamp(num(p), 0, 1);
    const a0 = -2.6 + 2.2 * ease(p), cy = y - 18 * z, r = (heavy ? 22 : 17) * z;
    c.save();
    c.globalAlpha *= 1 - p * 0.8;
    c.strokeStyle = '#eef2f6'; c.lineCap = 'round'; c.lineWidth = (heavy ? 4 : 2.6) * z;
    c.beginPath(); c.arc(x, cy, r, a0 - 1.1, a0); c.stroke();
    c.fillStyle = BRASS;
    c.beginPath(); c.arc(x + Math.cos(a0) * r, cy + Math.sin(a0) * r, 1.8 * z, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  /** A job came down: the notice drifts to the floor and fades. */
  function drawCameDown(c, x, y, p, view) {
    const z = zoomOf(view);
    p = clamp(num(p), 0, 1);
    const cy = y - 40 * z + 34 * z * ease(p), sway = Math.sin(p * 9) * 4 * z;
    c.save();
    c.globalAlpha *= 1 - p;
    c.translate(x + sway, cy);
    c.rotate(Math.sin(p * 7) * 0.4);
    c.fillStyle = PAPER; c.strokeStyle = '#8a8478'; c.lineWidth = 0.8 * z;
    c.beginPath(); c.rect(-4 * z, -5 * z, 8 * z, 10 * z); c.fill(); c.stroke();
    c.restore();
  }

  // ---- board marks (the piece's qst_marks overlay calls paintMark: shapes only, never text) --------------------------------
  function paintMark(g, t, mark, o) {
    if (!g || !mark || !o) return;
    const x = num(o.x), y = num(o.y), bob = num(o.bob);
    if (mark.mark === 'client') {
      const a = 0.35 + 0.15 * Math.sin(num(t) * 1.4 + num(o.phase));
      g.ctx.save();
      g.ctx.globalAlpha *= a + 0.15;
      g.ellipse(x, y, 13, 6, null, BRASS);
      g.ellipse(x, y, 10.5, 4.6, null, g.rgba ? g.rgba(BRASS, 0.6) : BRASS);
      g.ctx.restore();
      return;
    }
    if (mark.mark === 'pennant') {
      const fl = Math.sin(num(t) * 3 + num(o.phase)) * 1.2;
      g.line(x, y + bob, x, y - 12 + bob, '#5a4030', 1.2);
      g.poly([[x, y - 12 + bob], [x + 7, y - 9.5 + bob + fl * 0.5], [x, y - 7 + bob]], RED, '#3a1512', 0.8);
      return;
    }
    if (mark.mark === 'wanted') {
      const px = x - 6, py = y - 15 + bob;
      g.rect(px, py, 12, 14, PAPER, INK);
      g.line(px + 2.2, py + 2.4, px + 9.8, py + 2.4, INK, 0.9);
      g.circle(x, py + 7.4, 2.6, null, INK);
      g.circle(x - 0.9, py + 7, 0.35, INK, null);
      g.circle(x + 0.9, py + 7, 0.35, INK, null);
      g.line(x - 1, py + 8.5, x + 1, py + 8.5, INK, 0.5);
      g.circle(px + 10, py + 12, 1.9, WAX, '#5e1f1c');
      return;
    }
    // 'notice': a parchment notice with a red pin, bobbing over the holder
    const px = x - 4, py = y - 11 + bob;
    g.rect(px, py, 8, 9.5, PAPER, INK);
    g.line(px + 1.6, py + 3.2, px + 6.4, py + 3.2, '#8a8478', 0.6);
    g.line(px + 1.6, py + 5.2, px + 6.4, py + 5.2, '#8a8478', 0.6);
    g.line(px + 1.6, py + 7.2, px + 5, py + 7.2, '#8a8478', 0.6);
    g.circle(x, py + 0.6, 1.4, mark.color || WAX, '#5e1f1c');
  }

  // ---- the sprite: a stocky grey-haired human in a sealing-wax red guild coat, the notice board on his back -----------------
  const DOR_PAL = { skin: '#e2b48f', cloth: '#8e2f2a', cloth2: '#5e1f1c', pants: '#3a3430', boots: '#2a211c', hair: '#b4b2ab',
    beard: '#a9a69f', metal: '#cfd3d8', eye: '#3b3a36', accent: BRASS, leather: '#5a4030', belt: '#3a2a1e', paper: PAPER, cork: CORK,
    wax: WAX, outline: '#1d1a17' };
  function hash(str) { let h = 7; str = String(str || ''); for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100003; return h; }
  /** Overlay painter (facing space, origin at the feet, +y down; placed from g.head / g.hands, so it turns with the view). */
  function dorOverlay(g, t, o) {
    if (!g || !g.head) return;
    o = o || {};
    const H = g.head, r = H.r, still = !!o.still, pose = g.pose, lying = num(o.lying);
    const ph = (hash(o.unit && o.unit.id) % 628) / 100;
    const atk = pose === 'attack', cast = pose === 'cast';
    const shY = H.y + r * 0.8;
    // the little cork notice board strapped to his back, three pinned notices. It sits beyond his back edge below the
    // head (Biz's backpack precedent): the overlay paints over the body, so a board at head height covered his face.
    const bx = -14, by = shY - 1.5;
    g.rect(bx, by, 8.5, 10, CORK, '#3a2614');
    g.line(bx + 7.5, by + 1.5, 1.5, shY + 5.5, '#3a2a1e', 1);
    const flutter = still ? 0 : Math.sin(t * 1.7 + ph) * 0.12;
    const notes = [[bx + 1, by + 1.2, 3.2, 3.8], [bx + 4.5, by + 1.6, 3, 3.4], [bx + 2, by + 5.6, 4.4, 3.4]];
    notes.forEach(function (n, i) {
      if (i === 0 && cast && lying < 0.5) return;   // the top notice lifts off on every post (the notice FX takes it on)
      g.ctx.save();
      g.ctx.translate(n[0] + n[2] / 2, n[1]);
      if (i === 2) g.ctx.rotate(flutter);
      g.rect(-n[2] / 2, 0, n[2], n[3], PAPER, null);
      g.circle(0, 0.4, 0.55, WAX, null);
      g.ctx.restore();
    });
    // the brass guild badge on his chest (a small shield, a red wax dot, a glint now and then)
    const cx = 2.6, cy = shY + 4.2;
    g.poly([[cx - 2.2, cy - 2.2], [cx + 2.2, cy - 2.2], [cx + 2.2, cy + 0.4], [cx, cy + 2.6], [cx - 2.2, cy + 0.4]], BRASS, '#5a4030', 0.7);
    g.circle(cx, cy - 0.2, 0.8, WAX, null);
    const glint = still ? 0 : Math.max(0, Math.sin(t * 0.9 + ph) - 0.9) * 10;
    if (glint > 0) g.glow(cx + 1, cy - 1.2, 3, '#fff6d0', 0.6 * glint);
    // his ledger in the off hand: the stock book's cover tinted leather with brass corner caps
    if (g.hands && g.hands.back) {
      const b = g.hands.back;
      g.rect(b.x - 2.6, b.y - 3.4, 5.2, 6.6, '#5a4030', g.outline);
      g.rect(b.x - 2.6, b.y - 3.4, 1.3, 1.3, BRASS, null);
      g.rect(b.x + 1.3, b.y - 3.4, 1.3, 1.3, BRASS, null);
      g.rect(b.x - 2.6, b.y + 1.9, 1.3, 1.3, BRASS, null);
      g.rect(b.x + 1.3, b.y + 1.9, 1.3, 1.3, BRASS, null);
    }
    // a quill tucked behind the ear
    // (short, inside the hair line: a longer one poked out of his head like a stick)
    g.line(H.x - r * 0.78, H.y - r * 0.05, H.x - r * 1.08, H.y - r * 0.55, PAPER, 1.1);
    g.line(H.x - r * 0.78, H.y - r * 0.05, H.x - r * 0.86, H.y - r * 0.17, INK, 0.9);
    // heavy grey eyebrows (lowered when he swings, one raised when he posts) and a pale scar through the near one
    const drop = atk ? 1 : 0, raise = cast ? -1.2 : 0;
    g.line(H.x + r * 0.12, H.y - r * 0.4 + drop, H.x + r * 0.62, H.y - r * 0.36 + drop + raise, '#d6d3cc', 2);
    g.line(H.x + r * 0.62, H.y - r * 0.4 + drop, H.x + r * 0.86, H.y - r * 0.34 + drop, '#c9c6bf', 1.4);
    g.line(H.x + r * 0.32, H.y - r * 0.58, H.x + r * 0.44, H.y - r * 0.12, 'rgba(255,236,220,0.75)', 0.6);
  }
  const DOR_SPRITE = {
    base: 'humanoid', scale: 1.04, palette: DOR_PAL, build: 'stocky', outfit: 'coat',
    head: { size: 1, ears: 'none', horns: 'none', hair: 'short', beard: 'short', hat: 'none', face: 'none', eyes: 'normal', mouth: 'frown', blush: false },
    wings: 'none', tail: 'none', mainhand: 'sword', offhand: 'book', bling: [], extras: ['belt', 'pouches'],
    overlay: dorOverlay,
  };

  // ---- statuses --------------------------------------------------------------------------------------------------
  DD.registerStatus({
    id: SEAL, name: 'Guild Seal', icon: '🏵️', color: WAX, type: 'buff', stacking: 'stack', maxStacks: CAP_GRANDFATHER,
    decay: 'never', defaultTurns: -1, showStacks: true,
    desc: function (st) {
      const n = Math.max(1, (st && st.stacks) || 1);
      return TIER[Math.min(n, 4)] + ' Seal: +' + n * perSeal(st) + ' damage with every skill hit (attacks of opportunity too; not traps, poison or summons) for the rest of the fight.';
    },
    telegraphFlat: function (st) { return ((st && st.stacks) || 0) * perSeal(st); },
    hooks: {
      modifyOutgoingDamage: function (d, st) { if (skillHit(d) && holds(d.source, st)) d.flat += (st.stacks || 0) * perSeal(st); },
      // pure: the HUD's move preview, paths and the AI's attack-of-opportunity estimates read it (never doubled)
      modifyOpportunity: function (o, st) { if (o && holds(o.attacker, st)) o.flat += (st.stacks || 0) * perSeal(st); },
      onDealDamage: function (d, st) {
        if (A().simulating || !d || !holds(d.source, st) || !(d.dealt + d.blocked > 0)) return;
        if (skillHit(d) || (d.opportunity && hostile(d.source, d.target))) Q().tally(S(), 'dorkhai.sealDmg', (st.stacks || 0) * perSeal(st));
      },
    },
    onRemove: function (u, st, reason) { confiscated(u, st, reason); },
    quest: 'reward',
  });
  function markDesc(fallback, fn) {
    return function (st) {
      const s = S(), q = st && st.data && st.data.uid && Q() ? Q().byUid(s, st.data.uid) : null;
      return q ? fn(q, s) : fallback;
    };
  }
  function sealsText(q) { return (q.pay || 1) > 1 ? q.pay + ' Guild Seals' : 'a Guild Seal'; }
  DD.registerStatus({
    id: WANTED, name: 'Wanted', icon: '📌', color: WAX, type: 'debuff', stacking: 'none', decay: 'never', defaultTurns: -1,
    desc: markDesc('WANTED: the ally who defeats it earns a Guild Seal from Master Dorkhai (staff can\'t claim). Comes down at the start of his next turn.',
      function (q) { return 'WANTED: the ally who defeats it earns ' + sealsText(q) + ' from Master Dorkhai (staff can\'t claim). Comes down at the start of his next turn.'; }),
    quest: 'mark',
  });
  DD.registerStatus({
    id: JOB, name: 'On the Job', icon: '📝', color: PAPER, type: 'buff', stacking: 'none', decay: 'never', defaultTurns: -1,
    desc: markDesc('On a job for Master Dorkhai: finish it before his next turn to earn a Guild Seal. Failing costs nothing.', function (q) {
      if (q.kind === K_PEST) {
        return 'Pest Control: Stun, Root, Slow, Taunt, Charm or Confuse a foe before Master Dorkhai\'s next turn to earn ' + sealsText(q) + '. Failing costs nothing.';
      }
      return 'A Day\'s Work: ' + Math.min(q.have || 0, q.need) + ' of ' + q.need + ' damage or healing done. Finish before Master Dorkhai\'s next turn to earn ' +
        sealsText(q) + '. Failing costs nothing.';
    }),
    quest: 'mark',
  });
  DD.registerStatus({
    id: ESCORT, name: 'Under Escort', icon: '🚩', color: RED, type: 'buff', stacking: 'none', decay: 'never', defaultTurns: -1,
    desc: markDesc('Guard wanted: the first other ally to end its turn next to it with a foe within ' + DANGER + ' earns a Guild Seal from Master Dorkhai. Comes down at the start of his next turn.',
      function (q) {
        return 'Guard wanted: the first other ally to end its turn next to it with a foe within ' + DANGER + ' earns ' + sealsText(q) + (q.data && q.data.block ? ' and ' + q.data.block + ' Block' : '') +
          ' from Master Dorkhai. Comes down at the start of his next turn.';
      }),
    quest: 'mark',
  });
  /** Seen It All Before: halves a hostile skill hit (attacks of opportunity too) and spends a stack; DoTs, floors and falls never do. */
  function parryHit(d) { return !!d && d.cause === 'skill' && !!d.source && !!d.target && hostile(d.source, d.target); }
  DD.registerStatus({
    // 'Unimpressed', not the addendum's "Seen It All Before": that is the skill's name (display names stay unique)
    id: SEEN, name: 'Unimpressed', icon: '🥱', color: '#cfc6b0', type: 'buff', stacking: 'refresh', maxStacks: 2,
    decay: 'turnStart', defaultTurns: 1, showStacks: true,
    desc: function (st) {
      return (st && st.stacks > 1 ? 'The next two hits a foe lands on him deal half damage.' : 'The next hit a foe lands on him deals half damage.') +
        ' Until his next turn.';
    },
    hooks: {
      modifyIncomingDamage: function (d, st) {
        if (!parryHit(d) || !holds(d.target, st) || !(st.stacks > 0)) return;
        d.mult *= 0.5;
        st.stacks -= 1;
        A().touch();
        if (!A().simulating) {
          DD.FX.text(d.target, '🥱 Seen it.', { color: '#e8e0c8', size: 13, parallel: true });
          A().maybeBark(d.target, 'parry', 0.5);
        }
        if (st.stacks <= 0) A().removeStatus(d.target, SEEN, { silent: true });
      },
      // pure: DD.AI and the HUD see the parry while it holds
      estimateTaken: function (e, st) { if (e && holds(e.target, st) && st.stacks > 0) e.mult *= 0.5; },
    },
  });

  // ---- descs --------------------------------------------------------------------------------------------------------
  function d(user, id, L, base) { return reach(user, id, L, base); }
  const SKILLS = {};
  function skill(def) { SKILLS[def.id] = def; DD.registerSkill(def); }
  function forgetWarning(L, rh) {
    const list = rh && Array.isArray(rh.skills) ? rh.skills : [];
    const n = list.filter(function (sl) { const id = sl && (sl.id || sl); return JOB_SKILLS.indexOf(id) >= 0; }).length;
    return n === 1 ? LAST_JOB_WARNING : '';
  }

  // ---- basic attack -----------------------------------------------------------------------------------------------
  skill({
    id: 'dor_old_school', name: 'Old School', owner: HERO, icon: '🗡️', kind: 'attack', tags: ['melee', 'sword'], ap: 1, cooldown: 0,
    levels: [{ dmg: 6 }],
    target: { type: 'unit', range: [1, 1], filter: 'enemy' },
    desc: function (L) { return 'Deal ' + L.dmg + ' damage to an adjacent foe.'; },
    flavor: 'The sword is older than the guild. So is the technique. Both still work.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!active(u) || !hostile(u, f) || !active(f)) return;
      DD.FX.lunge(u, f);
      DD.FX.particles(f, { kind: 'sparks', count: 6, color: '#dfe3e8', parallel: true });
      DD.FX.sound('slash');
      A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['melee', 'sword'] });
      if (ctx.opportunity) A().maybeBark(u, 'opportunity', 0.4);
    },
  });

  // ---- starters -----------------------------------------------------------------------------------------------------
  skill({
    id: 'dor_dead_alive', name: 'Dead or Alive', owner: HERO, icon: '📌', kind: 'utility', tags: ['job', 'bounty', 'mark'], ap: 1, cooldown: 1,
    levels: [{ range: 6 }, { range: 7 }, { range: 7, mark: 3 }],   // h21:balance it2: I range 5 -> 6 (knob 3); II / III 7 so each upgrade still shows
    target: { type: 'unit', range: function (L) { return [1, L.range]; }, los: false, filter: 'enemy', canTarget: canTargetJob('dor_dead_alive') },
    desc: function (L, user) {
      return 'Post a bounty on a foe within ' + d(user, 'dor_dead_alive', L, L.range) + ' that isn\'t a minion or a boss (no sight needed), until your next turn: ' +
        (L.mark ? 'it is Marked ' + L.mark + '; ' : '') + 'the ally who defeats it, or whose summon does, earns a Guild Seal.';
    },
    flavor: 'Dead is preferred. Alive is paperwork.',
    forgetWarning: forgetWarning,
    preview: function (ctx) {
      const f = ctx && ctx.targetUnit;
      if (!f) return {};
      const o = {};
      o[f.id] = { text: '📌 WANTED · ' + (ctx.L.mark ? 'Marked ' + ctx.L.mark + ' · ' : '') + '🏵️' };
      return o;
    },
    autoplayValue: postValue,
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit, s = S();
      if (ctx.rpEcho || !active(u) || !active(f) || !hostile(u, f) || jobRefusal('dor_dead_alive', u, f, s) !== true) return;
      const q = post(u, K_BOUNTY, f, { use: nextUse(u), skill: 'dor_dead_alive' });
      if (!q) return;
      if (ctx.L.mark) A().addStatus(f, 'marked', { stacks: ctx.L.mark }, u);
      if (!A().simulating) {
        DD.FX.particles(f, { kind: 'dust', count: 6, color: PAPER, parallel: true });
        DD.FX.sound('debuff', { vol: 0.4 });
        A().log(u.name + ' posts a bounty on ' + f.name + '. The ally who defeats it earns a Guild Seal.', 'hero');
        A().maybeBark(u, 'bounty', 0.6);
      }
    },
  });
  skill({
    id: 'dor_days_work', name: 'A Day\'s Work', owner: HERO, icon: '🧰', kind: 'buff', tags: ['job', 'ally'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ range: 4, need: 8, cd: 1 }, { range: 5, need: 8, cd: 1 }, { range: 5, need: 8, cd: 0 }],   // h21:balance it1: I need 10 -> 8 (knob 1)
    target: { type: 'unit', range: function (L) { return [1, L.range]; }, los: false, filter: 'ally', canTarget: canTargetJob('dor_days_work') },
    desc: function (L, user) {
      return 'Give an ally within ' + d(user, 'dor_days_work', L, L.range) + ' a day\'s work (no sight needed): if its damage to foes plus its healing of others ' +
        '(its summons\' too) adds up to ' + L.need + ' before your next turn, it earns a Guild Seal.';
    },
    flavor: 'Honest work. Fair pay. Some of the pay is a sticker.',
    forgetWarning: forgetWarning,
    preview: function (ctx) {
      const a = ctx && ctx.targetUnit, o = {};
      if (!a) return o;
      o[a.id] = { text: '🧰 Day\'s work: ' + ctx.L.need + ' · 🏵️' + longShot(K_WORK, a, ctx.user, ctx.L.need, S()) };
      return o;
    },
    autoplayValue: postValue,
    execute: personalExecute(K_WORK, function (u, a, L) {
      return u.name + ' gives ' + a.name + ' a day\'s work: ' + L.need + ' damage or healing before ' + u.name + '\'s next turn.';
    }),
  });

  // ---- the pool -----------------------------------------------------------------------------------------------------
  skill({
    id: 'dor_escort', name: 'Escort Mission', owner: HERO, icon: '🚩', kind: 'buff', tags: ['job', 'escort', 'ally'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ range: 4, cd: 2 }, { range: 5, cd: 1 }, { range: 5, cd: 1, block: 5 }],
    target: { type: 'unit', range: function (L) { return [0, L.range]; }, los: false, filter: 'allyOrSelf', canTarget: canTargetJob('dor_escort') },
    desc: function (L, user) {
      return 'Escort an ally within ' + d(user, 'dor_escort', L, L.range) + ', or yourself (no sight needed): the first other ally to end its turn next to it ' +
        'with a foe within ' + DANGER + ' of it, before your next turn, earns a Guild Seal' + (L.block ? ' and ' + L.block + ' Block.' : '.');
    },
    flavor: 'Nobody likes escort missions. That\'s why they pay.',
    forgetWarning: forgetWarning,
    preview: function (ctx) {
      const c = ctx && ctx.targetUnit, o = {};
      if (c) o[c.id] = { text: '🚩 Guard wanted · 🏵️' + (ctx.L.block ? ' · +' + ctx.L.block + ' Block' : '') };
      return o;
    },
    autoplayValue: postValue,
    execute: function (ctx) {
      const u = ctx.user, c = ctx.targetUnit, s = S();
      if (ctx.rpEcho || !active(u) || !active(c) || jobRefusal('dor_escort', u, c, s) !== true) return;
      const q = post(u, K_ESCORT, c, { use: nextUse(u), skill: 'dor_escort', block: ctx.L.block || 0 });
      if (!q || A().simulating) return;
      A().log(u.name + ' posts an escort job for ' + c.name + '. Guard wanted.', 'hero');
      if (c === u) A().bark(u, 'escort_self');
      else if (!(c.defId === 'hjalmar' && moment(u, 'client'))) A().maybeBark(u, 'escort', 0.5);
    },
  });
  skill({
    id: 'dor_pest', name: 'Pest Control', owner: HERO, icon: '🐀', kind: 'buff', tags: ['job', 'pest', 'ally'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ range: 4, cd: 2 }, { range: 5, cd: 1 }, { range: 6, cd: 1 }],
    target: { type: 'unit', range: function (L) { return [1, L.range]; }, los: false, filter: 'ally', canTarget: canTargetJob('dor_pest') },
    desc: function (L, user) {
      return 'Pest control for an ally within ' + d(user, 'dor_pest', L, L.range) + ' (no sight needed): if it Stuns, Roots, Slows, Taunts, Charms or Confuses ' +
        'a foe before your next turn (sleeps, freezes, slips and sheep count), it earns a Guild Seal.';
    },
    flavor: 'Rats, cultists, the odd haunted boot: if it squeaks, the guild has a form for it.',
    forgetWarning: forgetWarning,
    preview: function (ctx) {
      const a = ctx && ctx.targetUnit, o = {};
      if (a) o[a.id] = { text: '🐀 Pest control · 🏵️' + longShot(K_PEST, a, ctx.user, 1, S()) };
      return o;
    },
    autoplayValue: postValue,
    execute: personalExecute(K_PEST, function (u, a) { return u.name + ' hires ' + a.name + ' for pest control.'; }),
  });
  /** The open job of his a unit holds (a personal job) or carries (WANTED, a client) that isn't sweetened yet. */
  function sweetenable(s, u, t) {
    if (!s || !u || !t || !Q()) return null;
    const own = personalJob(s, t.id, u.id) || Q().pinnedOn(s, t.id).filter(function (r) { return r.giverId === u.id; })[0] || null;
    return own;
  }
  skill({
    id: 'dor_sweeten', name: 'Sweeten the Deal', owner: HERO, icon: '🍯', kind: 'utility', tags: ['bonus'], ap: 0,
    cooldown: function (L) { return L.cd; },
    levels: [{ range: 6, cd: 3 }, { range: 7, cd: 3 }, { range: 7, cd: 2 }],
    target: {
      type: 'unit', range: function (L) { return [0, L.range]; }, los: false, filter: 'any',
      canTarget: function (ctx) {
        const t = ctx && ctx.targetUnit, u = ctx && ctx.user;
        if (!t || !u) return true;
        const q = sweetenable(S(), u, t);
        if (!q) return 'No open job of yours to sweeten.';
        return q.data && q.data.sweet ? 'Already sweetened.' : true;
      },
    },
    desc: function (L, user) {
      return 'Sweeten one of your open jobs on a unit within ' + d(user, 'dor_sweeten', L, L.range) + ' (no sight needed): it pays 1 more Guild Seal.';
    },
    flavor: 'Danger money. Don\'t tell the others.',
    preview: function (ctx) {
      const t = ctx && ctx.targetUnit, o = {};
      if (t) o[t.id] = { text: '🍯 Pays 2' };
      return o;
    },
    autoplayValue: function (ctx) {
      const u = ctx && ctx.user, t = ctx && ctx.targetUnit, s = S();
      const q = sweetenable(s, u, t);
      if (!q || (q.data && q.data.sweet)) return 0;
      const c = claimantFor(q, s);
      return c ? chance(q, s) * (sealWorth(c, (q.pay || 1) + 1, u, s) - sealWorth(c, q.pay || 1, u, s)) : 0;
    },
    execute: function (ctx) {
      const u = ctx.user, t = ctx.targetUnit, s = S();
      const q = sweetenable(s, u, t);
      if (!active(u) || !q || (q.data && q.data.sweet)) return;
      q.pay = (q.pay || 1) + 1;
      q.data = q.data || {};
      q.data.sweet = true;
      A().touch();
      if (A().simulating) return;
      DD.FX.text(t, '🍯 Pays ' + q.pay, { color: '#e8b04a', size: 14 });
      DD.FX.particles(t, { kind: 'bubbles', count: 5, color: '#e8b04a', parallel: true });
      A().log(u.name + ' sweetens the job on ' + t.name + ': it pays ' + q.pay + ' Guild Seals now.', 'hero');
      A().maybeBark(u, 'sweeten', 0.4);
    },
  });
  skill({
    id: 'dor_briefing', name: 'Morning Briefing', owner: HERO, icon: '☕', kind: 'utility', tags: ['job', 'aoe', 'ally'], ap: 2,
    cooldown: function (L) { return L.cd; },
    levels: [{ r: 2, need: 10, cd: 3 }, { r: 3, need: 10, cd: 3 }, { r: 3, need: 8, cd: 2 }],
    target: { type: 'self' }, area: { shape: 'circle', size: function (L) { return L.r; } },
    canUse: function (ctx) {
      const u = ctx && ctx.user;
      if (!u || !inFight(u)) return true;
      return briefable(u, (ctx.L && ctx.L.r) || 2, S()).length ? true : 'Nobody to brief.';
    },
    desc: function (L) {
      return 'Gather round: every ally within ' + L.r + ' of you not on one of your jobs gets a day\'s work (damage to foes plus healing of others: ' +
        L.need + ' before your next turn earns a Guild Seal).';
    },
    flavor: 'Coffee\'s cold, the jobs are dangerous and the pay is fair. Any questions? No. Good.',
    forgetWarning: forgetWarning,
    preview: function (ctx) {
      const u = ctx && ctx.user, o = {};
      briefable(u, ctx.L.r, S()).forEach(function (a) { o[a.id] = { text: '🧰 Day\'s work: ' + ctx.L.need + ' · 🏵️' }; });
      return o;
    },
    autoplayValue: postValue,
    execute: function (ctx) {
      const u = ctx.user, s = S();
      if (ctx.rpEcho || !active(u)) return;
      const list = briefable(u, ctx.L.r, s);
      if (!list.length) return;
      const use = nextUse(u), recs = [];
      list.forEach(function (a, i) {
        const q = post(u, K_WORK, a, { use: use, skill: 'dor_briefing', need: ctx.L.need, delay: i * 90 });
        if (q) recs.push({ q: q, a: a });
      });
      if (A().simulating) return;
      DD.FX.text(u, '☕ Briefing!', { color: PAPER, size: 15 });
      A().log(u.name + ' holds a briefing. Everyone within earshot has a job now.', 'hero');
      A().bark(u, 'briefing');
      recs.forEach(function (r) {
        if (r.a.defId === 'hjalmar') moment(u, 'job');
        Q().announce(r.q);
      });
    },
  });
  skill({
    id: 'dor_old_habits', name: 'Old Habits', owner: HERO, icon: '⚔️', kind: 'attack', tags: ['melee', 'sword'], ap: 2, cooldown: 1,
    levels: [{ dmg: 7, still: 10 }, { dmg: 9, still: 12 }, { dmg: 11, still: 15 }],   // still: the whole hit standing still (+3 / +3 / +4)
    target: { type: 'unit', range: [1, 1], filter: 'enemy' },
    desc: function (L) { return 'Draw the old sword: deal ' + L.dmg + ' damage to an adjacent foe, ' + L.still + ' if you haven\'t moved this turn.'; },
    flavor: 'He keeps the old sword under the desk. He has never once had to look for it.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit, s = S();
      if (!active(u) || !active(f) || !hostile(u, f)) return;
      const dd = peek(u), still = !(dd && s && dd.movedTurn === s.turn);
      DD.FX.lunge(u, f);
      if (!A().simulating) DD.FX.custom('custom', { at: tileAt(f), ms: 260, layer: 'world', draw: drawSlash, heavy: still });
      DD.FX.sound('slash');
      A().damage(u, f, still ? ctx.L.still : ctx.L.dmg, { skill: ctx.skill, tags: ['melee', 'sword'] });
      if (still) A().maybeBark(u, 'habits', 0.4);
    },
  });
  /** A wind-up You're Fired! III can drop (not an unstoppable one). */
  function cancellable(f) { return !!f && Array.isArray(f.intents) && f.intents.some(function (it) { return !(it && it.data && it.data.unstoppable); }); }
  skill({
    id: 'dor_fired', name: 'You\'re Fired!', owner: HERO, icon: '🚪', kind: 'attack', tags: ['melee', 'push'], ap: 1, cooldown: 2,
    levels: [{ dmg: 4, push: 2 }, { dmg: 5, push: 2 }, { dmg: 6, push: 2, cancel: true }],
    target: { type: 'unit', range: [1, 1], filter: 'enemy' },
    desc: function (L) {
      return 'Deal ' + L.dmg + ' damage to an adjacent foe and knock it back ' + L.push + ' tiles.' + (L.cancel ? ' It drops any wind-up it was charging.' : '');
    },
    flavor: 'Effective immediately. Security will see you out. He is security.',
    aiScore: function (ctx) { const f = ctx && ctx.targetUnit; return ctx && ctx.L && ctx.L.cancel && cancellable(f) ? 4 : 0; },
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!active(u) || !active(f) || !hostile(u, f)) return;
      DD.FX.lunge(u, f);
      DD.FX.text(f, 'YOU\'RE FIRED!', { color: WAX, size: 16 });
      DD.FX.shake(4, 200);
      DD.FX.sound('push');
      A().bark(u, 'fired');
      A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['melee', 'push'] });
      if (!active(f)) return;
      A().knockback(u, f, ctx.L.push);
      if (ctx.L.cancel && active(f) && cancellable(f)) {
        if (DD.AI && DD.AI.cancelIntents) DD.AI.cancelIntents(f, 'Wind-up dropped!', { keepUnstoppable: true });
        else A().cancelIntents(f, 'Wind-up dropped!');
      }
      if (!A().simulating) A().log(u.name + ' fires ' + f.name + '. It leaves at speed.', 'hero');
    },
  });
  skill({
    id: 'dor_seen_it', name: 'Seen It All Before', owner: HERO, icon: '🥱', kind: 'buff', tags: ['self', 'parry'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ hits: 1, cd: 2 }, { hits: 1, cd: 1 }, { hits: 2, cd: 1 }],
    target: { type: 'self' },
    desc: function (L) {
      return L.hits > 1 ? 'Until your next turn, the first two hits foes land on you deal half damage.' :
        'Until your next turn, the first hit a foe lands on you deals half damage.';
    },
    flavor: 'He has seen that move before. He has seen every move before. Twice.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!active(u)) return;
      A().addStatus(u, SEEN, { stacks: ctx.L.hits, turns: 1 }, u);
      if (!A().simulating) DD.FX.text(u, '🥱', { color: '#e8e0c8', size: 15 });
    },
  });

  // ---- signature ------------------------------------------------------------------------------------------------------
  skill({
    id: 'dor_payday', name: 'PAYDAY!', owner: HERO, icon: '💰', kind: 'buff', tags: ['signature', 'bonus', 'ally'], ap: 1, cooldown: 0, hype: 100,
    levels: [{ seals: 1 }],
    target: { type: 'self' },
    desc: function () { return 'Every ally hero earns a Guild Seal, wherever it is, and so do you.'; },
    flavor: 'Once a year the guild pays everyone at once. Nobody knows which day. Today, apparently.',
    autoplayValue: function (ctx) {
      const u = ctx && ctx.user, s = S();
      if (!u || !s) return 0;
      return allyHeroes(s, [u.id]).reduce(function (v, a) { return v + sealWorth(a, 1, u, s); }, 0) + sealWorth(u, 1, u, s);
    },
    execute: function (ctx) {
      const u = ctx.user, s = S();
      if (!active(u) || !s) return;
      if (!A().simulating) {
        DD.FX.banner('PAYDAY!', { sub: 'Everybody gets paid. Management too.', color: BRASS });
        DD.FX.flash('#f4e3a1', 160);
        DD.FX.sound('buy');
      }
      allyHeroes(s, [u.id]).sort(byPos).forEach(function (a, i) {
        const got = addSeals(a, ctx.L.seals || 1, u);
        if (A().simulating) return;
        DD.FX.particles(a, { kind: 'coins', count: 14, color: BRASS, parallel: true, ms: 40 * i });
        if (!got) DD.FX.text(a, '(already ' + tierOf(sealsOf(a)) + ')', { color: BRASS, size: 12, parallel: true });
        else fxCustom(a, 520, drawStamp);
      });
      addSeals(u, ctx.L.seals || 1, u);
      if (A().simulating) return;
      for (let i = 0; i < 3; i++) DD.FX.sound('coin', { vol: 0.5 });
      Q().tally(s, 'dorkhai.payday', 1);
      A().log('PAYDAY! ' + u.name + ' pays everyone. He pays himself too. Nobody is surprised.', 'hero');
    },
  });

  // ---- passive: The Guild Pays ------------------------------------------------------------------------------------------
  function passiveDesc(user) {
    const seal = user && (user.level || 1) >= SEAL_LEVEL ? '+' + SEAL_HI + ' skill-hit damage per seal' : '+1 skill-hit damage per seal (' + SEAL_HI + ' from his level ' + SEAL_LEVEL + ')';
    return 'Allies who finish his jobs earn Guild Seals (' + seal + ', rest of the fight, ' + capOf(user) + ' at most). A use whose ' +
      'jobs all come down unfinished costs nothing: the skill is ready again. Admin Fee: once a round, a finished job heals him ' + feeOf(user) + ' HP.';
  }
  const PASSIVE = {
    name: 'The Guild Pays',
    desc: passiveDesc(null),
    liveDesc: passiveDesc,
    hooks: {
      onCombatStart: start,
      onTurnStart: openTheHall,
      onMove: moved,
      onDowned: medicalLeave,
      onCombatEnd: books,
      modifyCost: goodPen,
      onCostPaid: penSpent,
    },
  };

  // ---- hero -----------------------------------------------------------------------------------------------------------
  DD.registerHero({
    id: HERO, name: 'Master Dorkhai', epithet: 'the Grizzled', race: 'Human', cls: 'Guildmaster',
    role: 'Quest-giver · pays in seals · still swings', complexity: 2,
    blurb: 'A grizzled, grey-haired guildmaster from Solhaven who came along "to supervise". He hands out quests on the spot: a bounty on ' +
      'a foe, a day\'s work, an escort nobody wants. Every ally who delivers before his next turn earns a Guild Seal that ' +
      'makes its hits land harder for the rest of the fight. When a monster reaches him, the old sword still comes out.',
    color: RED, unlock: null, pronoun: 'he',
    stats: { hp: 32, ap: 3, mov: 4, armor: 1, init: 1 }, growth: { hp: 4 }, flags: {}, resist: {},
    sprite: DOR_SPRITE,
    basic: 'dor_old_school', signature: 'dor_payday',
    passive: PASSIVE,
    startingSkills: ['dor_dead_alive', 'dor_days_work'],
    skillPool: ['dor_dead_alive', 'dor_days_work', 'dor_escort', 'dor_pest', 'dor_sweeten', 'dor_briefing', 'dor_old_habits', 'dor_fired', 'dor_seen_it'],
    summons: [],
    barks: {
      select: ['Master Dorkhai. Guild business. Make it quick.', 'I don\'t adventure anymore. I supervise.', 'Jobs for everyone. Pay on completion. No refunds.',
        'Old? Seasoned. There\'s a difference.', 'Fine. But I\'m billing the guild for the boots.'],
      start: ['Right, rookies. Jobs are going up. Pay on delivery.', 'Everyone stay alive. The paperwork is murder.', 'Monsters. Again. Adventurers these days.',
        'Weapons out. Paperwork ready. In that order.', 'Hjalmar hasn\'t changed a bit. That\'s not a compliment.'],
      move: ['I\'m coming. My knees are not.', 'Don\'t rush me. I\'ve outlived faster men.', 'My knees have filed a formal complaint.', 'Make way. Guild business.',
        'Mind the coat. It\'s older than you.'],
      kill: ['Closed. File it.', 'That\'s how it\'s done, rookies. Take notes.', 'Next.', 'Still got the arm for it.', 'No bounty on that one. Did it for free. Tell nobody.'],
      hurt: ['Hey! I\'m management!', 'That\'ll cost you. Itemised.', 'My back! My actual back!', 'Ow. I\'ve had worse from a filing cabinet.'],
      lowhp: ['I am too old for this. Literally.', 'Somebody fill out my injury report.', 'Bit of help here. The guild will reimburse you.', 'Not dead yet. Too much paperwork.'],
      downed: ['File this... under \'early retirement\'...', 'Tell the guild... I want a plaque...', 'Paperwork\'s... in the top drawer...', 'Out of... office...'],
      revive: ['Old men bounce. Slowly.', 'Back on the clock. Unfortunately.', 'Right. Where was I? Ah, yes. Yelling.', 'Up. Nobody touch my ledger.'],
      ally_down: ['{downed}! Up! You\'re still on the clock!', 'Get up, {downed}! I didn\'t sign off on that!', '{downed}, you haven\'t finished your paperwork!',
        'Rookie down! Somebody do something useful!', 'Hjalmar, up. You don\'t get to go first.'],
      levelup: ['Old dog. New tricks. Same grumbling.', 'Promoted. Fine. I\'ll frame it.', 'Still learning. Don\'t tell the rookies.',
        'Experience. The one thing you can\'t post a job for.'],
      victory: ['...I\'m proud of you lot. Don\'t make it weird.', 'Good work. Don\'t let it go to your heads.', 'Jobs done. Invoices sent. Go home.',
        'Not bad, rookies. Not bad at all.', 'Hjalmar. ...Good work. Never tell anyone I said that.'],
      idle: ['Hjalmar. I know that grin. Whatever it is, put it back.', 'Hjalmar, I know that look. I always know.', 'Betty, the notice board is not a snack.',
        'Phat Gus. Pest control. Try not to eat the pests.', 'Priscilla. Your master\'s errand first, then mine.',
        'Adventurers these days. In my day we... no. Same, actually.'],
      signature: ['PAYDAY! Don\'t get used to it!', 'Everybody gets paid! Management too!', 'Bonuses all round. Management takes one.', 'The guild pays. Today, anyway.'],
      swap: ['Shift change, {ally}. Your post, my post.', 'Swap, {ally}. Reassignment. Don\'t argue.', 'After you, {ally}. Seniority has its perks.'],
      post: ['There. A job. Try not to die doing it.', 'Job\'s yours, rookie. Due before my next turn.', 'Sign here. Pay\'s on completion.', 'New posting. Read it. Then do it.'],
      bounty: ['WANTED. Dead. We\'re not fussy about the alive part.', 'There\'s a price on that one. Go get rich.', 'Bounty\'s up. Staff can\'t claim it, so don\'t look at me.'],
      escort: ['Escort mission. Nobody likes them. Do it anyway.', 'Somebody stand next to that one. Paid position.', 'Bodyguard wanted. Must enjoy standing still.'],
      escort_self: ['Somebody escort the old man. Paid position.', 'Guard the management. It pays.'],
      pest: ['Pest control. If it squeaks, stop it squeaking.', 'Pin something down. Anything. It pays.', 'Something\'s loose. Pin it down. Paperwork after.'],
      briefing: ['Gather round. Jobs for everyone.', 'Briefing! Eyes front, mouths shut.', 'One job each. No swapping.'],
      paid: ['Paid. Stamped. Filed.', '...Acceptable. Here\'s your seal.', 'Job done. I\'ll pretend I\'m not impressed.', 'Good work. The guild noticed. I noticed.'],
      gold: ['Gold seal. Frame it. I mean it.', 'Gold. Haven\'t stamped one of those in a while.', 'Top of the board. Act like it.'],
      overqualified: ['Gold already? Have a handshake. That\'s all I\'ve got.', 'Maxed out, rookie. The guild\'s out of wax.'],
      expired: ['Deadline\'s passed. Back on the board. No hard feelings.', 'Unfinished. Happens. I\'ll repost it.', 'Expired. No charge. Next.'],
      void: ['...Nobody saw that. Bounty void.', 'Staff can\'t claim bounties. I know. I wrote the rule.', 'Conflict of interest. Nobody gets paid.'],
      fee: ['Ahh. A closed file. Better than a nap.', 'Paid in full. I feel ten years younger. Eight.', 'Admin fee. Ah, that\'s the stuff.'],
      habits: ['An old man doesn\'t chase. He waits.', 'I didn\'t come to you. You came to me.', 'Old habits. Sharp ones.'],
      fired: ['You\'re FIRED!', 'Clear your desk!', 'Don\'t let the door hit you. Actually, do.'],
      parry: ['Seen it.', 'Seen that one before. Twice.', 'Old trick. Older man.'],
      sweeten: ['Fine. Double pay. Don\'t tell the others.', 'Sweetened. Now it\'s worth your while.', 'The reward\'s been raised. Don\'t make me regret it.'],
      confiscated: ['Those seals were EARNED!', 'Revoked?! On whose authority?!'],
      opportunity: ['Where do you think you\'re going?', 'Not past me, you don\'t.'],
      subcontract: ['You subcontracted my job, Biz. ...Fine. It counts.', 'Biz, your robot did the work. You get the seal. Somehow.'],
      paid_summon: ['The pet did the job. The owner gets paid. Guild rules.', 'Paid. Yes, for the pet\'s work. Guild rules.'],
      priscilla_job: ['Priscilla. A job. Not from your master. From me.', 'Priscilla, extra credit. Guild rates.', 'Do your master\'s errand. Then do mine, Priscilla.'],
      gus_job: ['Phat Gus, the guild does not pay in acorns. Stop asking.', 'Phat Gus. A job. Eat AFTER the job.'],
      betty_bounty: ['Betty, that was the receipt. ...Fine. Paid.', 'Betty ate the evidence. The bounty stands. Somehow.'],
    },
  });

  // ---- hero items (legendary weapon, rare armor, rare trinket) -----------------------------------------------------------
  DD.registerItem({
    id: GRANDFATHER, name: 'The Grandfather Clause', slot: 'weapon', rarity: 'legendary', icon: '🗡️', hero: HERO,
    stats: { dmg: 0.1 },
    desc: '+10% damage. Guild Seals Master Dorkhai pays stack up to 4, not 3. The fourth is Employee of the Month.',
    flavor: 'His old sword. GRANDFATHERED IN is engraved on the blade. Nobody has ever made him hand it in.',
    hooks: {},   // capOf reads it
  });
  DD.registerItem({
    id: COAT, name: 'Moth-Eaten Guild Coat', slot: 'armor', rarity: 'rare', icon: '🧥', hero: HERO,
    stats: { hp: 5 },
    desc: '+5 max HP. The Admin Fee heals Master Dorkhai ' + COAT_FEE + ' more HP (' + (FEE + COAT_FEE) + ' in all).',
    flavor: 'Guild red, brass buttons, a pocket for every form. The moths have filed a claim on the left sleeve.',
    hooks: {},   // feeOf reads it: the same heal made bigger (tests/sim/sim.js WORN['lift:dorkhai'])
  });
  DD.registerItem({
    id: PEN, name: 'The Good Pen', slot: 'trinket', rarity: 'rare', icon: '🖋️', hero: HERO,
    stats: {},
    desc: 'The first job Master Dorkhai posts each fight costs 0 AP.',
    flavor: 'Nobody borrows the good pen. Nobody touches the good pen. He will know.',
    hooks: {},   // the passive's modifyCost / onCostPaid read it
  });

  // ---- loading-screen tips ---------------------------------------------------------------------------------------------
  DD.registerNarration('tips', [
    'Master Dorkhai\'s jobs come down at the start of his next turn. Failing one costs nothing: the skill is ready again.',
    'Each Guild Seal adds 1 damage to every skill hit for the rest of the fight, 2 once Master Dorkhai is level ' + SEAL_LEVEL + '. Three is Gold.',
    'A summon\'s work counts for its owner\'s job. The guild pays the owner, not the dog. Staff can\'t claim bounties.',
  ]);

  // ---- the four quest kinds (core's registry at load time; never DD.Quests at load) -----------------------------------------
  [BOUNTY, WORK, PEST, ESCORT_KIND].forEach(function (k) { DD.registerQuestKind(k); });

  // ---- test / debug API -------------------------------------------------------------------------------------------------
  DD.Dorkhai = {
    HERO: HERO, CAP: CAP, CAP_GRANDFATHER: CAP_GRANDFATHER, FEE: FEE, COAT_FEE: COAT_FEE, DANGER: DANGER, SEAL_LEVEL: SEAL_LEVEL, SEAL_HI: SEAL_HI, TIER: TIER, CONTROL: CONTROL, HJ: HJ, HJ_CHANCE: HJ_CHANCE,
    DOR_SPRITE: DOR_SPRITE, PASSIVE: PASSIVE, KINDS: KINDS, JOB_SKILLS: JOB_SKILLS, LAST_JOB_WARNING: LAST_JOB_WARNING, FOOTER: FOOTER,
    capOf: capOf, feeOf: feeOf, perOf: perOf, sealsOf: sealsOf, addSeals: addSeals, adminFee: adminFee, sealWorth: sealWorth, feeWorth: feeWorth,
    postValue: postValue, chance: chance, worth: worth, jobsOf: jobsOf, jobRefusal: jobRefusal, briefable: briefable, hitsPerTurn: hitsPerTurn,
    bestTurn: bestTurn, passiveDesc: passiveDesc, forgetWarning: forgetWarning, peek: peek, tierOf: tierOf, moment: moment, exchange: exchange,
    painters: { dorOverlay: dorOverlay, paintMark: paintMark, drawNoticeFlight: drawNoticeFlight, drawStamp: drawStamp, drawSlash: drawSlash, drawCameDown: drawCameDown },
  };
})();
