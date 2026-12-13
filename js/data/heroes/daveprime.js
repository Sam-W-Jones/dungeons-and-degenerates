/* Dungeons and Degenerates — js/data/heroes/daveprime.js
 * Dave Prime the Original, Skeleton Fighter (he/him; h25, the 25th hero; available from the start). Spec:
 * .tmp/h25/addendum-daveprime.md (plan .tmp/h25/plan.md D4, D8, D9, D11, D17-D19). A happy skeleton with a sword and a
 * smiley shield who calls in his fellow Daves for one hit each (how the Daves are related is never said).
 *   THE DAVES (plan D17, the one-shot guard): Davimoto, Draw! and Stepdave, No! are two skills on their own cooldowns.
 *   callDave() lands the Dave beside the foe (landing(): pure), summons it (opts.name: no state.rng draw; noFx, noHooks),
 *   strikes ONCE with DAVE PRIME as the damage source, and removes it in a finally through DD.Act.dismiss (feature-
 *   detected; the quiet in-file fallback otherwise) - NEVER Act.kill: no "defeated" log, no death hooks, Revenge Arc 0.
 *   Both summon defs zero any damage they would take (modifyFinalDamage), so a reaction to the strike never kills one.
 *   A call aimed at a breakable object breaks it and calls no Dave (D1: the engine skips execute).
 *   Proud of My Daves: each Dave that strikes gives him Beaming (+2 on his next sword / shield / skull attack, max 2).
 *   BRING IT IN, his ONE heal (plan D9; v3.7 lift): each Dave that strikes on his turn hugs him for 3 HP (4 with the Big
 *   Carton of Milk), so a turn when both strike heals 6 (8); was 4 (6), and only on a double. Self only, one hug per Dave
 *   per turn (data.dav.hug: a per-kind record), DD.Act.heal(u, u, n, { via: 'lift:daveprime' }) behind an active() check.
 *   v3.7 lift: armor 1 (the smiley-face shield; the Hi-Vis Tabard's +1 stacks).
 *   Huddle Up! (the shield's verb): Huddled holders take half damage from single-target hits by foes not next to them,
 *   until the start of his next turn (or his down: unhuddle()).
 *   Skeleton foes meet him (plan D11): DD.DavePrime.SKEL, barked on the foe and on him, cosmetic DD.rng, no effect.
 *   No state.rng anywhere in his kit. Load time only registers.
 * Registers: hero daveprime, 11 skills (dav_*), 2 summons, 2 statuses, 3 hero items, 3 tips. Test / debug / sim API:
 * DD.DavePrime (landing, SKEL, setCosmetic, stats, ...).
 */
(function () {
  'use strict';
  const DD = window.DD;
  const U = DD.util;

  const HERO = 'daveprime', DAVIMOTO = 'dav_davimoto', STEPDAVE = 'dav_stepdave';
  const BEAMING = 'dav_beaming', HUDDLED = 'dav_huddled';
  const SWORD = 'dav_sword', TABARD = 'dav_tabard', MILK = 'dav_milk';
  const NAME = { davimoto: 'Davimoto', stepdave: 'Stepdave' };
  const SUMMON = { davimoto: DAVIMOTO, stepdave: STEPDAVE };
  const CALL = { davimoto: 'dav_draw', stepdave: 'dav_trip' };
  const HUG = 3, HUG_MILK = 4;          // Bring It In (plan D9), per Dave (v3.7 lift: was 4 / 6 for the double only)
  const BEAM = 2, BEAM_MAX = 2;         // Beaming: +2 per stack on his next sword / shield / skull attack
  const SWORD_FLAT = 2;                 // The Original Sword (Probably): +2 on the two calls
  const SKEL_CHANCE = 0.7;              // the skeleton-foe exchange (cosmetic)
  const DOUBLE_WORTH = 5, TRIP_FIRST = 3;   // AutoPlay only (damage-equivalent, never shown): the second Dave of a turn; trip first
  const HOLD_PAIR = 12;                     // AutoPlay only: keep both calls for next turn's double (h25 balance, holdPair)
  const READY_NOW = 4;                     // AutoPlay only: a call ready and useful at his turn start, not yet used (h25 balance it3)
  // SKY: his sky-blue eyes, moved off cyan (QA DP-QA-3: '#7fe3ff' matched the Skeleton Intern's '#7af0ff')
  const LIME = '#cdf23a', SKY = '#58a8ff', BONE = '#efe6cf', SUNNY = '#ffd23f', INK = '#2a2520', PETAL = '#ffc6d9';
  const WALKER = { flags: {} };
  // the 8 tiles around a tile: U.DIRS order (N, E, S, W), then the diagonals
  const RING = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

  // ---- helpers ------------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function G() { return DD.Grid; }
  function S() { return DD.Combat && DD.Combat.state; }
  function active(u) { return !!u && !u.dead && !u.downed; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function byPos(a, b) { return a.y - b.y || a.x - b.x; }
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function isDave(u) { return !!u && u.kind === 'hero' && u.defId === HERO; }
  function isDaveSummon(u) { return !!u && u.kind === 'summon' && (u.defId === DAVIMOTO || u.defId === STEPDAVE); }
  function hostile(a, b) { return !!a && !!b && G().hostile(a, b); }
  function has(u, id) { return !!u && A().hasStatus(u, id); }
  function tagged(list, tag) { return Array.isArray(list) && list.indexOf(tag) >= 0; }
  function line(list) { return U.line(list, DD.rng); }
  function byId(id) { return id && DD.Combat && DD.Combat.byId ? DD.Combat.byId(id) : null; }
  /** Items on a combat unit (an array of ids, or { weapon, armor, trinket }) or a run hero. */
  function hasItem(user, id) {
    if (!user) return false;
    const items = user.items;
    if (Array.isArray(items)) return items.indexOf(id) >= 0;
    if (items && typeof items === 'object') { for (const k in items) if (items[k] === id) return true; }
    return !!(user.runHero && user.runHero !== user && hasItem(user.runHero, id));
  }
  /** The skill's range as the card shows it (range bonuses, Dazzle): the number a desc prints. */
  function reach(user, id, base) {
    const d = DD.getSkill(id);
    if (!user || !d || !DD.Targeting || typeof DD.Targeting.reach !== 'function') return base;
    return DD.Targeting.reach(d, null, user, base);
  }
  function slotOf(u, id) {
    if (!u || !DD.Combat || !DD.Combat.slotsOf) return null;
    const list = DD.Combat.slotsOf(u) || [];
    for (let i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
    return null;
  }
  function slotReady(u, id) { const sl = slotOf(u, id); return !!sl && !(sl.cd > 0); }
  function foesOf(u) {
    const s = S();
    return s && s.units ? s.units.filter(function (x) { return active(x) && x.kind && hostile(u, x); }) : [];
  }
  function beamStacks(u) { const st = u ? A().getStatus(u, BEAMING) : null; return st ? clamp(st.stacks || 0, 0, BEAM_MAX) : 0; }
  /** Proud Pet Parent on him (the Blessing's own instance): its % as a fraction, 0 without it. */
  function petOf(u) {
    const list = (u && u.passives) || [];
    for (let i = 0; i < list.length; i++) if (list[i] && list[i].id === 'rp_proud_pet_parent' && list[i].L) return list[i];
    return null;
  }
  function petPct(u) { const p = petOf(u); return p ? num(p.L.pct) / 100 : 0; }
  function sim() { return !!A().simulating; }

  // ---- bookkeeping (unit.data.dav lives on Dave Prime; dry runs deep-copy it; the Daves hold nothing) ----------------
  function freshKit() {
    return { turns: 0, draws: 0, trips: 0, drawReady: 0, tripReady: 0, drawUsedReady: 0, tripUsedReady: 0, readyIdle: 0, refusedRoom: 0,
      cut: 0, tripped: 0, ownDmg: 0, doubles: 0, heals: 0, healHp: 0, beamBonus: 0, huddles: 0, huddled: 0, halved: 0, sig: 0, chats: 0,
      lingered: 0, allyHarm: 0, boopBump: 0 };
  }
  function fresh() {
    return { turn: -1, struck: {}, hug: { turn: -1 }, doubleTurn: -1, beamHit: false, skelSaid: false,
      ready: { turn: -1, davimoto: false, stepdave: false }, used: {}, kit: freshKit() };
  }
  /** Read-only view (queries, descs and scores never create it). */
  function peek(u) { return (u && u.data && u.data.dav) || null; }
  /** A real-fight counter (never while simulating: HUD previews, estimates and AutoPlay dry runs run on copies). */
  function tally(u, key, n) {
    if (!u || sim()) return;
    const d = peek(u);
    if (d && d.kit) d.kit[key] = (d.kit[key] || 0) + (n === undefined ? 1 : n);
  }

  // ---- where a Dave lands (pure, deterministic: the HUD hint, the preview and the dry run agree) ----------------------
  /** p is the tile one step past the foe along the larger axis of (foe - u) (ties: the x axis). */
  function isBehind(u, foe, p) {
    const dx = foe.x - u.x, dy = foe.y - u.y;
    const b = Math.abs(dx) >= Math.abs(dy) ? { x: foe.x + U.sign(dx), y: foe.y } : { x: foe.x, y: foe.y + U.sign(dy) };
    return p.x === b.x && p.y === b.y;
  }
  /**
   * The tile a Dave lands on beside `foe`: a free, walkable, non-drop tile among its 8 neighbours. Davimoto: behind the foe
   * first, then the farthest from Dave Prime; Stepdave: the side towards him (the nearest). Hazards last, drops never, ties
   * top-left first. null: no room.
   */
  function landing(u, foe, kind) {
    if (!u || !foe || !G() || !S()) return null;
    let best = null, bs = Infinity;
    RING.forEach(function (d) {
      const p = { x: foe.x + d.x, y: foe.y + d.y };
      if (!G().isFree(p.x, p.y, WALKER) || G().isDrop(p.x, p.y)) return;
      const far = dist(u, p);
      let sc = G().hazardAt(p.x, p.y, WALKER) ? 100 : 0;
      if (kind === 'davimoto') sc += (isBehind(u, foe, p) ? 0 : 50) - far;
      else sc += far;
      if (sc < bs || (sc === bs && best && byPos(p, best) < 0)) { bs = sc; best = p; }
    });
    return best;
  }
  /** Davalanche!: the free tile next to Dave Prime nearest `toward` (hazards last, drops never, ties top-left); null: none. */
  function nearSpot(u, toward) {
    if (!u || !G() || !S()) return null;
    let best = null, bs = Infinity;
    RING.forEach(function (d) {
      const p = { x: u.x + d.x, y: u.y + d.y };
      if (!G().isFree(p.x, p.y, WALKER) || G().isDrop(p.x, p.y)) return;
      const sc = (G().hazardAt(p.x, p.y, WALKER) ? 100 : 0) + (toward ? dist(p, toward) : 0);
      if (sc < bs || (sc === bs && best && byPos(p, best) < 0)) { bs = sc; best = p; }
    });
    return best;
  }

  // ---- THE DAVES: one-shot calls (plan D17) ------------------------------------------------------------------------
  /** Proud Pet Parent stays honest (addendum 5.6): the arriving Dave gets the Blessing's +HP, counted once. */
  function adopt(u, o) {
    const p = petOf(u);
    if (!p || !o) return;
    p.data = p.data || {};
    p.data.pets = p.data.pets || {};
    if (p.data.pets[o.id]) return;
    p.data.pets[o.id] = 1;
    o.maxHp += num(p.L.hp);
    o.hp += num(p.L.hp);
    A().touch();
  }
  function tileAt(p) { return { x: p.x, y: p.y, h: DD.FX.tileH ? DD.FX.tileH(p.x, p.y) : 0 }; }
  function fxCustom(p, ms, draw, extra) {
    if (sim() || !p) return;
    DD.FX.custom('custom', Object.assign({ at: tileAt(p), ms: ms, layer: 'world', draw: draw }, extra || {}));
  }
  // ---- a Dave's lines (QA voice-1 / DP-QA-4; cosmetic: DD.rng, never while simulating) ---------------------------------
  // One bubble a call at most, said while the Dave stands on the board beside the foe: an 'arrive' line once it has landed
  // or a 'strike' line after its hit, never both, then it lingers HOLD_MS so the line can be read and leaves with no float
  // over the bubble. A call with no bubble may leave with a 'leave' line as the walk-off float (it fades with the Dave). The
  // engine's own summon bark finds no 'spawn' pool on the Daves, so it never pops up on Dave Prime's tile.
  const SAY_ARRIVE = 0.3, SAY_STRIKE = 0.3, SAY_LEAVE = 0.5;
  const HOLD_MS = 650, ARRIVE_MS = 1500, STRIKE_MS = 950;
  /** The call's one roll: 'arrive' | 'strike' | null (real calls only). */
  function sayRoll() {
    if (sim()) return null;
    const r = DD.rng.next();
    return r < SAY_ARRIVE ? 'arrive' : r < SAY_ARRIVE + SAY_STRIKE ? 'strike' : null;
  }
  /** A bubble on the Dave for ms (its text, '' when nothing was said). */
  function speak(o, key, ms) { return sim() || !o || o.dead ? '' : A().bark(o, key, { dur: ms }); }
  /** The Dave's arrival (FX only): it shows beside Dave Prime, dashes / hops to its tile, and readies the hit. true: it spoke. */
  function arriveFx(u, o, foe, kind, say) {
    if (sim() || !o) return false;
    const from = tileAt(u), to = tileAt(o);
    DD.FX.initVis(o, { hidden: true });
    let said = false;
    if (kind === 'davimoto') {
      DD.FX.particles(u, { kind: 'leaves', count: 10, color: PETAL });
      DD.FX.spawn(o, { at: from, ms: 120 });
      DD.FX.jump(o, from, to, { arc: 6, ms: 220 });
      A().face(o, foe);
      if (say === 'arrive') said = !!speak(o, 'arrive', ARRIVE_MS);
      fxCustom(foe, 260, drawSlash);
      if (!said) DD.FX.text(o, '*click*', { color: '#f4f4f4', size: 13 });
    } else {
      DD.FX.particles(u, { kind: 'dust', count: 8, color: BONE });
      DD.FX.spawn(o, { at: from, ms: 120 });
      DD.FX.jump(o, from, to, { arc: 12, ms: 320 });
      A().face(o, foe);
      if (say === 'arrive') said = !!speak(o, 'arrive', ARRIVE_MS);
      DD.FX.lunge(o, foe);
      DD.FX.text(foe, 'BONK!', { color: '#ffe08a', size: 16 });
    }
    return said;
  }
  /**
   * The Dave leaves: Act.dismiss (never Act.kill), or the quiet fallback when the engine has none. said: it has a bubble up
   * (it lingers, then leaves with no float over it); otherwise a leave line may be the walk-off float.
   */
  function vanish(o, kind, said) {
    if (!o || o.dead) return;
    const leave = kind === 'davimoto'
      ? { fx: 'flee', text: '*bows*', log: 'Davimoto sheathes the blade and walks away.' }
      : { fx: 'fall', text: '*clatter*', log: 'Stepdave falls apart, apologetically.' };
    if (!sim()) {
      if (said) { DD.FX.wait(HOLD_MS); leave.text = null; }
      else if (DD.rng.next() < SAY_LEAVE) leave.text = line(((DD.getSummon(SUMMON[kind]) || {}).barks || {}).leave) || leave.text;
    }
    if (typeof A().dismiss === 'function') { A().dismiss(o, sim() ? { fx: leave.fx } : leave); return; }
    // fallback (docs/notes/hero-daveprime.md Deviations): the boss-flee fields, public API only; no death of any kind
    o.dead = true; o.fled = true; o.dismissed = true; o.hp = 0; o.block = 0; o.intents = [];
    A().touch();
    DD.FX.death(o, { cause: leave.fx });
    if (!sim()) { if (leave.text) DD.FX.text(o, leave.text, { color: '#ffdf6b', size: 16 }); A().log(leave.log, 'hero'); }
  }
  /** A Dave's hit: Dave Prime is the source (his items, statuses, credit, Hype). Davimoto ignores Block and armor. */
  function strike(u, f, n, ctx, kind) {
    if (!u || !active(f)) return 0;
    const dav = kind === 'davimoto';
    return A().damage(u, f, n, { skill: ctx && ctx.skill, tags: ['dave', kind], ignoreBlock: dav, ignoreArmor: dav });
  }
  /** Note the call for the sim's counters (real only): used on a turn it was ready, and called this turn. */
  function noteCall(u, kind, ctx) {
    if (sim()) return;
    const d = peek(u), s = S();
    if (!d || !s) return;
    tally(u, kind === 'davimoto' ? 'draws' : 'trips');
    if (ctx && ctx.rpEcho) return;
    if (d.ready.turn === s.turn && d.ready[kind] && !d.used[kind]) tally(u, kind === 'davimoto' ? 'drawUsedReady' : 'tripUsedReady');
    d.used[kind] = true;
  }
  /**
   * One call: land -> summon (no state.rng: opts.name) -> adopt -> arrive -> strike (Dave Prime the source) -> finally vanish
   * -> struck (Beaming, Bring It In). The Dave never outlives this function.
   */
  function callDave(u, kind, foe, ctx, strikeFn) {
    if (!u || !active(foe)) return 0;
    const land = landing(u, foe, kind);
    const o = land ? A().summon(u, SUMMON[kind], land.x, land.y, { name: NAME[kind], noFx: true, noHooks: true }) : null;
    const say = o ? sayRoll() : null;
    let said = false;
    if (o) { adopt(u, o); said = arriveFx(u, o, foe, kind, say); }
    let out = 0;
    try {
      out = strikeFn(o);
      if (say === 'strike') said = !!speak(o, 'strike', STRIKE_MS);
    } finally { if (o) vanish(o, kind, said); }
    noteCall(u, kind, ctx);
    struck(u, kind);
    return out;
  }
  /** A Dave turned up and struck: +1 Beaming (max 2) and its hug (Bring It In, v3.7: every Dave, once a turn each). */
  function struck(u, kind) {
    const s = S(), d = peek(u);
    if (!s || !d || !active(u)) return;
    A().addStatus(u, BEAMING, { stacks: 1, turns: 1 }, u);
    if (d.turn !== s.turn) { d.turn = s.turn; d.struck = {}; }
    d.struck[kind] = true;
    if (d.struck.davimoto && d.struck.stepdave && d.doubleTurn !== s.turn) { d.doubleTurn = s.turn; tally(u, 'doubles'); }
    bringItIn(u, kind);
  }
  /** Did this Dave already strike on his current turn (pure: AutoPlay's finish-the-double term)? */
  function struckNow(u, kind) {
    const s = S(), d = peek(u);
    return !!s && !!d && d.turn === s.turn && !!d.struck[kind];
  }
  /**
   * AutoPlay only (pure; h25 balance): a call that was NOT ready at his turn start (he walks to it) while the other call
   * is free now or next turn and has not struck yet would split the pair for a single; hold it for next turn's double.
   * A call that was ready at turn start is never held (T7: used when ready), nor one Group Chat freed this turn.
   */
  function holdPair(u, kind) {
    const s = S(), d = peek(u), chat = slotOf(u, 'dav_group_chat');
    if (!s || !d || !d.ready || d.ready.turn !== s.turn || d.ready[kind] || (chat && chat.usedThisTurn)) return 0;
    const other = kind === 'davimoto' ? 'stepdave' : 'davimoto';
    const sl = slotOf(u, CALL[other]);
    if (!sl || struckNow(u, other)) return 0;
    return sl.cd === 0 || (sl.cd === 1 && !sl.fresh) ? -HOLD_PAIR : 0;
  }
  /** AutoPlay only (pure; h25 balance it3): +READY_NOW on a call that was ready and useful at his turn start and is unused. */
  function readyNow(u, kind) {
    const s = S(), d = peek(u);
    return s && d && d.ready && d.ready.turn === s.turn && d.ready[kind] && !(d.used && d.used[kind]) ? READY_NOW : 0;
  }
  function hugHp(u) { return hasItem(u, MILK) ? HUG_MILK : HUG; }
  /**
   * AutoPlay quick pass only (v3.7 lift; the exact pass dry-runs the real hug): the hug the call's Dave would give him,
   * priced by AutoPlay's shared healWorth; 0 once that Dave hugged him this turn, on an object hit (no Dave), at full HP,
   * and for anyone but Dave Prime holding the call (bringItIn needs his own data.dav: no hug comes).
   */
  function hugQuick(ctx, kind) {
    const u = ctx && ctx.user, s = S(), d = peek(u);
    if (!ctx || ctx.autoplay || ctx.targetObj || !isDave(u) || !d || !active(u) || !s) return 0;
    if (d && d.hug && d.hug.turn === s.turn && d.hug[kind]) return 0;
    return DD.AutoPlay && typeof DD.AutoPlay.healWorth === 'function' ? num(DD.AutoPlay.healWorth(u, hugHp(u))) : 0;
  }
  /**
   * Bring It In: his ONE heal. The Dave `kind` that just struck hugs him on the way out: hugHp, self only, once per Dave
   * per turn (d.hug: { turn, davimoto, stepdave }), active() first; a hug that heals 0 does not use up that Dave's turn.
   */
  function bringItIn(u, kind) {
    const s = S(), d = peek(u);
    if (!active(u) || !s || !d || !NAME[kind]) return 0;
    if (!d.hug || d.hug.turn !== s.turn) d.hug = { turn: s.turn };
    if (d.hug[kind]) return 0;
    d.hug[kind] = true;
    if (!sim()) A().log(NAME[kind] + ' hugs Dave Prime on the way out.', 'hero');
    const healed = A().heal(u, u, hugHp(u), { via: 'lift:daveprime' });
    if (!(healed > 0)) d.hug[kind] = false;
    if (healed > 0 && !sim()) {
      tally(u, 'heals');
      tally(u, 'healHp', healed);
      DD.FX.text(u, '+' + healed + ' 🤗 Bring it in!', { color: LIME, size: 13, parallel: true });
      A().maybeBark(u, 'hug', 0.6);
    }
    return healed;
  }
  /** Daves still standing after one of his skills (must never happen: the sim's lingered counter). */
  function lingering(u) {
    const s = S();
    return s && s.units ? s.units.filter(function (x) { return isDaveSummon(x) && x.ownerId === u.id && active(x); }).length : 0;
  }

  // ---- the sim's "ready and useful" reading (his turn start; pure) ----------------------------------------------------
  /** 'ready' (off cooldown once the turn's tick is done, AP for it, a foe in range with a landing tile), 'room', or null. */
  function callState(u, kind) {
    const id = CALL[kind], sl = slotOf(u, id), def = DD.getSkill(id), s = S();
    if (!sl || !def || !s || !active(u) || has(u, 'sheep')) return null;
    const cdAfter = sl.cd > 0 ? (sl.fresh ? sl.cd : sl.cd - 1) : 0;
    if (cdAfter > 0) return null;
    const c = DD.Combat.costOf ? DD.Combat.costOf(u, def, sl.level) : { ap: def.ap };
    if ((u.ap || 0) < num(c.ap)) return null;
    return DD.Targeting.pure(function () {
      const rg = DD.Targeting.range(u, def, sl.level);
      const near = s.units.filter(function (f) {
        const k = dist(u, f);
        return active(f) && hostile(u, f) && k >= rg[0] && k <= rg[1] && DD.Targeting.unitMatches(u, f, 'enemy', true);
      });
      if (!near.length) return null;
      return near.some(function (f) { return !!landing(u, f, kind); }) ? 'ready' : 'room';
    });
  }

  // ---- skeleton foes meet Dave Prime (plan D11; cosmetic: DD.rng, never simulating, no effect) ------------------------
  // Each exchange: [['F', the foe's line], ['D', Dave Prime's line]]. A joke, never contempt; no hero named.
  // QA voice-6: the smile and hi-vis jokes are Svammiel's and the League's; the foes' own jokes are the bones and the sword.
  // QA voice-2: an intern or a dancer draws its own exchanges AND the 'any' ones (skelLines), so act 2 varies.
  const SKEL = {
    any: [
      [['F', 'You have ALL your bones? Show-off.'], ['D', 'It\'s the milk! I can share!']],
      [['F', 'Wait. We get SWORDS? Since when?'], ['D', 'Since now! Pointy end first! Sorry!']],
      [['F', 'Dave? Is that you? You look great!'], ['D', 'Thanks! You too! Sorry about all this!']],
      [['F', 'Oh no. It\'s the happy one.'], ['D', 'Hi! Love the pelvis! No hard feelings!']],
    ],
    intern: [
      [['F', 'Wait. You\'re a skeleton too? Are you salaried?'], ['D', 'Hi! Love the lanyard! Sorry in advance!']],
      [['F', 'Do skeletons get overtime? Asking for me.'], ['D', 'Ask your manager! Then duck!']],
    ],
    dancer: [
      [['F', 'Ooh. A soloist.'], ['D', 'Love the moves! Sorry in advance!']],
      [['F', 'You call that footwork?'], ['D', 'It\'s called a shamble! It\'s very in!']],
    ],
  };
  const SKEL_IDS = { a3_backup_dancer: 1, dm_cameo_skeleton: 1 };
  let cosmeticOn = true;
  /** Test switch: false = no skeleton exchange ever plays (and DD.rng is never drawn for one). */
  function setCosmetic(on) { cosmeticOn = on !== false; return cosmeticOn; }
  function skelFoe(f) { return !!f && ((f.tags || []).indexOf('skeleton') >= 0 || !!SKEL_IDS[f.defId]); }
  function skelPool(f) { return f.defId === 'a2_skeleton_intern' || f.defId === 'lich_intern' ? 'intern' : f.defId === 'a3_backup_dancer' ? 'dancer' : 'any'; }
  /** At his turn start: the nearest skeleton foe and he trade one line each; once a fight (the first time one is there). */
  function skelMoment(u) {
    const s = S(), d = peek(u);
    if (sim() || !cosmeticOn || !active(u) || !s || !d || d.skelSaid) return false;
    const list = s.units.filter(function (x) { return active(x) && hostile(u, x) && skelFoe(x); })
      .sort(function (a, b) { return dist(a, u) - dist(b, u) || byPos(a, b); });
    if (!list.length) return false;
    d.skelSaid = true;
    if (DD.rng.next() >= SKEL_CHANCE) return false;
    const f = list[0];
    line(skelLines(skelPool(f))).forEach(function (l) { A().bark(l[0] === 'F' ? f : u, l[1]); });
    return true;
  }
  /** The exchanges a skeleton foe of `pool` can draw: its own, then the 'any' ones (QA voice-2). */
  function skelLines(pool) { return pool === 'any' ? SKEL.any : (SKEL[pool] || []).concat(SKEL.any); }

  // ---- passive: Proud of My Daves + Bring It In ---------------------------------------------------------------------
  function passiveDesc(user) {
    return 'Each time Davimoto or Stepdave turns up and strikes, Dave Prime gains 1 Beaming (max ' + BEAM_MAX + '). While Beaming, his next sword, ' +
      'shield or skull attack deals +' + BEAM + ' damage per Beaming to each foe it hits. Bring It In: each Dave that strikes also hugs him on ' +
      'the way out, and Dave Prime heals ' + hugHp(user) + ' HP (once per Dave per turn).';
  }
  function start(u) {
    if (!isDave(u)) return;
    const d = u.data || (u.data = {});
    d.dav = fresh();
  }
  function ownTag(tags) { return tagged(tags, 'sword') || tagged(tags, 'shield') || tagged(tags, 'skull'); }
  function outgoing(d) {
    const u = d && d.source;
    if (!isDave(u) || d.cause !== 'skill' || d.reflect) return;
    if (tagged(d.tags, 'dave')) {
      const pct = petPct(u);
      if (pct) d.mult *= 1 + pct;
      const sid = d.skill && d.skill.id;
      if ((sid === 'dav_draw' || sid === 'dav_trip') && hasItem(u, SWORD)) d.flat += SWORD_FLAT;
      return;
    }
    if (ownTag(d.tags)) {
      const n = beamStacks(u);
      if (n > 0) { d.flat += BEAM * n; d.davBeam = BEAM * n; }
    }
  }
  /** estimateDealt: mirrors outgoing, plus the armor Davimoto ignores (AI.estimate always subtracts armor). */
  function outEst(e) {
    const u = e && e.attacker, sk = e && e.skill;
    if (!isDave(u) || !sk) return;
    const tags = sk.tags || [];
    if (tagged(tags, 'dave')) {
      const pct = petPct(u);
      if (pct) e.mult *= 1 + pct;
      if ((sk.id === 'dav_draw' || sk.id === 'dav_trip') && hasItem(u, SWORD)) e.flat += SWORD_FLAT;
      if ((sk.id === 'dav_draw' || sk.id === 'dav_signature') && e.target) e.flat += num(e.target.armor);
      return;
    }
    if (ownTag(tags)) e.flat += BEAM * beamStacks(u);
  }
  function dealt(d) {
    const u = d && d.source;
    if (!isDave(u) || !d.target) return;
    const data = peek(u);
    if (data && d.davBeam && num(d.dealt) + num(d.blocked) > 0) data.beamHit = true;
    if (sim() || !data) return;
    const t = d.target, n = Math.max(0, num(d.dealt));
    if (hostile(u, t)) {
      const sid = d.skill && d.skill.id;
      if (tagged(d.tags, 'dave') && sid === 'dav_draw') tally(u, 'cut', n);
      else if (tagged(d.tags, 'dave') && sid === 'dav_trip') tally(u, 'tripped', n);
      else tally(u, 'ownDmg', n);
      if (d.davBeam && n > 0) tally(u, 'beamBonus', Math.min(d.davBeam, n));
      return;
    }
    // allyHarm (D18) is a hit of one of HIS skills on a non-foe (Deckard's rule). What the world does with his hits is not
    // his kit: a barrel he breaks exploding, an item's knockback, the cursed Flail's backswing. Boop's bumps are apart.
    if (t === u || isDaveSummon(t) || !(n > 0)) return;
    const sk = A().currentSkill && A().currentSkill();
    const mine = !!sk && sk.user === u && !!sk.skill && sk.skill.owner === HERO;
    if (d.cause === 'bump') { if (mine && sk.skill.id === 'dav_boop') tally(u, 'boopBump', n); return; }
    if (mine && d.cause === 'skill' && !tagged(d.tags, 'item_flail')) tally(u, 'allyHarm', n);
  }
  /** After any skill of his: Beaming is spent by the attack it boosted (a 0 hit keeps it); the lingered guard. */
  function spend(ctx) {
    const u = ctx && ctx.user;
    if (!isDave(u)) return;
    const d = peek(u);
    if (d && d.beamHit) { A().removeStatus(u, BEAMING, { silent: true }); d.beamHit = false; }
    if (!sim()) { const n = lingering(u); if (n) tally(u, 'lingered', n); }
  }
  function turnStart(u) {
    if (!isDave(u)) return;
    unhuddle(u, 'expired');
    if (sim()) return;
    const d = peek(u), s = S();
    if (!d || !s) return;
    tally(u, 'turns');
    const n = lingering(u);
    if (n) tally(u, 'lingered', n);
    const a = callState(u, 'davimoto'), b = callState(u, 'stepdave');
    d.ready = { turn: s.turn, davimoto: a === 'ready', stepdave: b === 'ready' };
    d.used = {};
    if (a === 'ready') tally(u, 'drawReady');
    if (b === 'ready') tally(u, 'tripReady');
    if (a === 'room' || b === 'room') tally(u, 'refusedRoom');
    skelMoment(u);
  }
  function turnEnd(u) {
    if (!isDave(u) || sim()) return;
    const d = peek(u), s = S();
    if (!d || !s || d.ready.turn !== s.turn) return;
    const idle = (d.ready.davimoto && !d.used.davimoto ? 1 : 0) + (d.ready.stepdave && !d.used.stepdave ? 1 : 0);
    if (idle) tally(u, 'readyIdle', idle);
  }
  function end(u, result) {
    if (!isDave(u) || result !== 'victory' || sim() || !active(u)) return;
    A().log('Dave Prime high-fives everyone. Twice.', 'hero');
  }
  /** His down (or death) takes the shield away: every Huddled he gave ends (QA DP-QA-1). */
  function down(u) { if (isDave(u)) unhuddle(u, 'removed'); }
  const PASSIVE = {
    name: 'Proud of My Daves', icon: '😁', desc: passiveDesc(null), liveDesc: passiveDesc,
    hooks: { onCombatStart: start, modifyOutgoingDamage: outgoing, estimateDealt: outEst, onDealDamage: dealt, onSkillUsed: spend,
      onTurnStart: turnStart, onTurnEnd: turnEnd, onCombatEnd: end, onDowned: down, onDeath: down },
  };

  // ---- statuses ---------------------------------------------------------------------------------------------------
  DD.registerStatus({
    id: BEAMING, name: 'Beaming', icon: '😁', color: LIME, type: 'buff', stacking: 'stack', maxStacks: BEAM_MAX, decay: 'turnEnd',
    defaultTurns: 1, showTurns: true,
    desc: function (st) {
      return 'So proud of the Daves: the next sword, shield or skull attack deals +' + BEAM * clamp((st && st.stacks) || 1, 1, BEAM_MAX) +
        ' damage to each foe it hits. Ends after that attack, or at the end of the next turn.';
    },
  });
  /** Single-target hits only (no area): the shape the skill uses. */
  function singleHit(sk) { return !sk || !sk.area || !sk.area.shape || sk.area.shape === 'single'; }
  function halves(src, tgt, sk, cause) {
    return cause === 'skill' && !!src && !!tgt && src !== tgt && hostile(src, tgt) && dist(src, tgt) >= 2 && singleHit(sk);
  }
  function huddleHalf(d, st) {
    if (!d || !d.target || d.reflect || d.opportunity || !halves(d.source, d.target, d.skill, d.cause)) return;
    d.mult *= 0.5;
    d.davHuddle = st && st.source;
  }
  function huddleEst(e) {
    if (e && !e.opportunity && halves(e.attacker, e.target, e.skill, 'skill')) e.mult *= 0.5;
  }
  /** The HP Huddled saved (about what got through: a half), counted for the Dave Prime who gave it. */
  function huddleSaved(d, st) {
    if (sim() || !d || !st || !d.davHuddle || d.davHuddle !== st.source) return;
    const g = byId(st.source);
    if (isDave(g)) tally(g, 'halved', Math.max(0, num(d.dealt) + num(d.blocked)));
  }
  /**
   * QA DP-QA-1: Huddled lasts to the start of HIS next turn on every holder (an ally who acts after him keeps it through the
   * foes that act after that ally), so the cover and the estimates made on his turn hold for the whole round. His turn
   * start (or his down) removes every Huddled he gave; the holder's own 'turnStart' decay over 2 turns is only a backstop.
   */
  function unhuddle(u, reason) {
    const s = S();
    if (!u || !s || !s.units) return 0;
    let n = 0;
    s.units.forEach(function (x) {
      const st = x && !x.dead ? A().getStatus(x, HUDDLED) : null;
      if (st && st.source === u.id) { A().removeStatus(x, HUDDLED, { reason: reason }); n++; }
    });
    return n;
  }
  DD.registerStatus({
    id: HUDDLED, name: 'Huddled', icon: '🫂', color: SKY, type: 'buff', stacking: 'refresh', maxStacks: 1, decay: 'turnStart',
    defaultTurns: 2, showTurns: false,
    desc: function () {
      return 'Behind Dave Prime\'s shield: single-target hits from foes not next to the holder deal half damage. Ends at the start of Dave Prime\'s ' +
        'next turn, or when he goes down.';
    },
    hooks: { modifyIncomingDamage: huddleHalf, estimateTaken: huddleEst, onTakeDamage: huddleSaved },
  });

  // ---- sprites (house style; pure: t for motion, no Math.random; mirrored with the facing, so yaw-safe) ----------------
  const DAV_PAL = { skin: BONE, cloth: LIME, cloth2: '#c9ced6', accent: '#ff8a3d', eye: SKY, metal: '#cfd6de',
    shield: SUNNY, wood: '#7a5a3a', outline: INK };
  /**
   * The grin (face side is +x). QA DP-QA-3: the skull face's own teeth bar (a small rect with a thick outline: the same
   * black bar the skeleton foes wear) is painted over in bone first; then one wide open smile, corners up, dark inside, a
   * white row of teeth along the top and a single thin outline, plus two dimples. Reads as a grin, not a moustache.
   */
  function grin(g, H, wide) {
    const r = H.r, lw = g.lw || 1.8, fx = num(H.fx) || r * 0.24;
    const bx = H.x + fx + r * 0.05, by = H.y + r * 0.66;
    g.rect(bx - r * 0.34 - lw * 0.6, by - r * 0.1 - lw * 0.6, r * 0.68 + lw * 1.2, r * 0.2 + lw * 1.2, BONE, null, lw * 0.6);
    const w = r * (wide ? 0.52 : 0.46), mx = bx, my = H.y + r * 0.54, top = my - r * 0.07;
    const mouth = function (c) { c.moveTo(mx - w, top); c.quadraticCurveTo(mx, my + r * 0.12, mx + w, top); c.quadraticCurveTo(mx, my + r * 0.64, mx - w, top); c.closePath(); };
    const c = g.ctx;
    c.save();
    g.path(mouth, '#4a1f26', null);
    c.clip();
    g.path(function (p) { p.moveTo(mx - w, top); p.quadraticCurveTo(mx, my + r * 0.12, mx + w, top); p.lineTo(mx + w, top + r * 0.14); p.quadraticCurveTo(mx, my + r * 0.27, mx - w, top + r * 0.14); p.closePath(); }, '#fbf7ea', null);
    c.restore();
    g.path(mouth, null, INK, Math.max(0.5, r * 0.06));
    g.arc(mx - w - r * 0.04, top - r * 0.02, r * 0.1, Math.PI * 0.45, Math.PI * 1.15, INK, Math.max(0.45, r * 0.045));
    g.arc(mx + w + r * 0.04, top - r * 0.02, r * 0.1, -Math.PI * 0.15, Math.PI * 0.55, INK, Math.max(0.45, r * 0.045));
  }
  /**
   * The smiley shield's face (QA DP-QA-3 / SCR-2): a flat yellow disc over the base shield's metal boss and seam, then bold
   * eyes and a wide smile, so it reads as a face at game zoom. (x, y): the shield's centre (drawOffhand: hand - (0.5, 1)).
   */
  function shieldFace(g, x, y) {
    g.circle(x, y, 4.7, SUNNY, null);
    g.circle(x - 1.85, y - 1.15, 0.8, INK, null);
    g.circle(x + 1.85, y - 1.15, 0.8, INK, null);
    g.arc(x, y - 0.3, 2.65, Math.PI * 0.17, Math.PI * 0.83, INK, 0.9);
  }
  /** A small smiley (eyes and a smile) of radius k at (x, y). */
  function smiley(g, x, y, k, ink) {
    g.circle(x - k * 0.35, y - k * 0.2, Math.max(0.35, k * 0.13), ink, null);
    g.circle(x + k * 0.35, y - k * 0.2, Math.max(0.35, k * 0.13), ink, null);
    g.arc(x, y, k * 0.5, Math.PI * 0.15, Math.PI * 0.85, ink, Math.max(0.45, k * 0.14));
  }
  /** A tidy heap of bones, the grinning skull on top and the smiley shield leaning on it (the downed pose). */
  function boneHeap(g, t) {
    const bones = [[-9, -2, -3, -4], [-4, -1, 5, -3], [2, -2, 10, -1], [-7, -4, 1, -6], [-1, -5, 7, -6]];
    bones.forEach(function (b) {
      g.line(b[0], b[1], b[2], b[3], BONE, 2);
      g.circle(b[0], b[1], 1.1, BONE, null);
      g.circle(b[2], b[3], 1.1, BONE, null);
    });
    g.circle(9, -6, 5, SUNNY, INK);
    smiley(g, 9, -6, 3.2, INK);
    const bob = Math.sin(num(t) * 2) * 0.3;
    g.circle(-1, -11 + bob, 5.5, BONE, INK);
    g.ellipse(-2.6, -12 + bob, 1.3, 1.5, '#1d1418', null);
    g.ellipse(0.8, -12 + bob, 1.3, 1.5, '#1d1418', null);
    g.circle(-2.6, -12 + bob, 0.55, SKY, null);
    g.circle(0.8, -12 + bob, 0.55, SKY, null);
    g.arc(-0.9, -9.6 + bob, 2.2, Math.PI * 0.1, Math.PI * 0.9, INK, 0.7);
  }
  function daveOverlay(g, t, o) {
    if (!g) return;
    o = o || {};
    const pose = g.pose;
    if (pose === 'downed') { boneHeap(g, o.still ? 0 : t); return; }
    if (!g.head || num(o.lying) > 0.3) return;
    t = o.still ? 0 : num(t);   // portraits (still) show the grin, the shield face and the bands too (QA SCR-2)
    const H = g.head, r = H.r;
    const sh = H.y + r * 0.8, hip = -7, w = 13.5;
    const b = g.hands && g.hands.back, c = g.ctx;
    // (2) the hi-vis tabard: two silver reflective bands across the body, a faint sheen sweeping along them; they stop at
    // the shield's rim (the shield hangs in front of the body; QA SCR-2: the band was painted across it)
    c.save();
    if (b) { c.beginPath(); c.rect(-40, -90, 80, 110); c.moveTo(b.x - 0.5 + 6.4, b.y - 1); c.arc(b.x - 0.5, b.y - 1, 6.4, 0, Math.PI * 2); c.clip('evenodd'); }
    [0.38, 0.72].forEach(function (k, i) {
      const y = sh + (hip - sh) * k;
      g.rect(-w * 0.45, y - 0.9, w * 0.9, 1.8, '#dfe5ea', null);
      const sx = -w * 0.45 + ((t * 0.35 + i * 0.4) % 1) * w * 0.9;
      g.rect(sx, y - 0.9, 1.6, 1.8, 'rgba(255,255,255,0.85)', null);
    });
    c.restore();
    // (1) the grin (wider when cheering or swinging)
    grin(g, H, pose === 'cast' || pose === 'attack');
    // (3) the smiley shield (the shield hangs from the off hand in every pose)
    if (b) shieldFace(g, b.x - 0.5, b.y - 1);
    // (4) bony knuckles on the sword hand (the shield covers the other)
    const f = g.hands && g.hands.front;
    if (f) for (let i = -1; i <= 1; i++) g.circle(f.x + i * 0.9, f.y + 1.1, 0.45, '#d8cfb6', null);
    // (5) poses: attack = the free hand goes up top for the high five; cast = both arms up, cheering
    if (pose === 'attack' && b) {
      const hx = b.x - 2, hy = H.y - r * 0.2;
      g.line(b.x, b.y - 2, hx, hy, BONE, 1.6);
      for (let i = 0; i < 4; i++) g.line(hx, hy, hx - 1.5 + i, hy - 3, BONE, 0.9);
    }
    if (pose === 'cast') {
      for (let i = 0; i < 3; i++) {
        const a = t * 4 + i * 2.1;
        g.circle(H.x + Math.cos(a) * r * 1.3, H.y - r * 1.2 + Math.sin(a) * 2, 0.9, LIME, null);
      }
    }
  }
  const DAV_SPRITE = {
    base: 'humanoid', scale: 1, build: 'normal', outfit: 'tunic', palette: DAV_PAL,
    head: { size: 1.05, ears: 'none', hair: 'none', beard: 'none', hat: 'none', face: 'skull', eyes: 'glow', mouth: 'none' },
    mainhand: 'sword', offhand: 'shield', extras: ['scarf'], overlay: daveOverlay,
  };
  /** Davimoto: a gold crest on the helmet, lacquered shoulder plates, a katana, a small smiley on the back plate. */
  function davimotoOverlay(g, t, o) {
    if (!g || !g.head) return;
    o = o || {};
    if (num(o.lying) > 0.3 || o.still || g.pose === 'downed') return;
    const H = g.head, r = H.r, pose = g.pose;
    // the kabuto's crescent crest (symmetric)
    g.poly([[H.x - r * 0.9, H.y - r * 1.5], [H.x - r * 0.25, H.y - r * 0.85], [H.x, H.y - r * 1.02], [H.x + r * 0.25, H.y - r * 0.85],
      [H.x + r * 0.9, H.y - r * 1.5], [H.x + r * 0.2, H.y - r * 1.02], [H.x, H.y - r * 1.15], [H.x - r * 0.2, H.y - r * 1.02]], '#d4a017', '#6b4f0a');
    // lacquered shoulder plates
    const sy = H.y + r * 0.95;
    g.rect(-9.5, sy, 6, 3.4, '#8e1b1b', '#2a1010', 1);
    g.rect(3.5, sy, 6, 3.4, '#8e1b1b', '#2a1010', 1);
    g.line(-9, sy + 1.7, -4, sy + 1.7, '#c9a34a', 0.6);
    g.line(4, sy + 1.7, 9, sy + 1.7, '#c9a34a', 0.6);
    // a stern flat line over the teeth
    g.line(H.x + r * 0.02, H.y + r * 0.5, H.x + r * 0.62, H.y + r * 0.5, INK, Math.max(0.5, r * 0.07));
    // the small yellow smiley crest on the back plate (behind him: -x)
    g.circle(-4.5, sy + 6, 2.2, SUNNY, INK);
    smiley(g, -4.5, sy + 6, 1.6, INK);
    // the katana: sheathed at the hip at rest, drawn with a white arc when it strikes
    const f = g.hands && g.hands.front;
    if (pose === 'attack' && f) {
      g.line(f.x, f.y, f.x + 13, f.y - 9, '#e9eef2', 1.3);
      g.line(f.x + 1, f.y - 0.5, f.x + 12.5, f.y - 8.6, '#ffffff', 0.5);
      g.circle(f.x + 0.6, f.y - 0.4, 1.3, '#c9a34a', null);
      g.line(f.x - 2.5, f.y + 1.6, f.x, f.y, '#2a1a1a', 1.4);
      g.arc(f.x + 2, f.y - 2, 12, -Math.PI * 0.55, -Math.PI * 0.05, 'rgba(255,255,255,0.7)', 0.9);
    } else {
      g.line(-6, -9, 7, -4.5, '#2a1a1a', 1.8);
      g.line(-8.5, -10, -6, -9, '#c9a34a', 1.8);
      g.circle(-6, -9, 0.9, '#c9a34a', null);
    }
  }
  const DAVIMOTO_SPRITE = {
    base: 'humanoid', scale: 1, build: 'slim', outfit: 'armor',
    palette: { skin: '#e9dfc6', cloth: '#8e1b1b', cloth2: '#2a1a1a', metal: '#c9a34a', accent: '#d4a017', eye: '#ffe9a8', outline: '#1a1010' },
    head: { size: 1, hair: 'none', beard: 'none', hat: 'helmet', face: 'skull', eyes: 'glow', mouth: 'none' },
    mainhand: 'none', offhand: 'none', extras: ['sash'], overlay: davimotoOverlay,
  };
  /** Stepdave: an argyle sweater, a propeller beanie, taped glasses with googly pupils, a femur at the wrong angle. */
  function stepdaveOverlay(g, t, o) {
    if (!g || !g.head) return;
    o = o || {};
    if (num(o.lying) > 0.3 || o.still || g.pose === 'downed') return;
    t = num(t);
    const H = g.head, r = H.r, pose = g.pose;
    const sh = H.y + r * 0.8, hip = -7.5;
    // the argyle: mustard diamonds down the sweater
    for (let i = 0; i < 3; i++) {
      const cy = sh + 2.5 + i * ((hip - sh - 3) / 2.4), cx = (i % 2 ? 1.6 : -1.6);
      g.poly([[cx, cy - 1.6], [cx + 1.5, cy], [cx, cy + 1.6], [cx - 1.5, cy]], '#d6a54a', null);
    }
    // a crooked smiley sticker
    g.circle(3, sh + 4, 1.6, SUNNY, null);
    smiley(g, 3, sh + 4, 1.2, INK);
    // the femur sticking out at the wrong angle
    g.line(-4, hip - 1, -10, hip - 5, BONE, 1.6);
    g.circle(-10, hip - 5, 1, BONE, null);
    g.circle(-10.6, hip - 4.2, 0.9, BONE, null);
    // mismatched socks: one striped
    g.rect(-3.6, -2.6, 2.4, 1.6, '#ffffff', null);
    g.line(-3.6, -2.1, -1.2, -2.1, '#e0473c', 0.5);
    g.line(-3.6, -1.4, -1.2, -1.4, '#e0473c', 0.5);
    g.rect(1.4, -2.6, 2.4, 1.6, '#4fa3e0', null);
    // the propeller beanie (symmetric; the propeller spins by t)
    const top = H.y - r * 0.9;
    g.arc(H.x, top + r * 0.35, r * 0.78, Math.PI, Math.PI * 2, '#3a2d66', 0.8, '#7a6bb3');
    g.line(H.x, top - r * 0.38, H.x, top - r * 0.05, INK, 0.7);
    const spin = Math.cos(t * 9) * r * 0.7;
    g.ellipse(H.x, top - r * 0.42, Math.abs(spin) + 0.4, r * 0.1, '#e0473c', null);
    g.circle(H.x, top - r * 0.42, 0.6, SUNNY, null);
    // taped round glasses over the sockets, googly pupils that wobble
    const ey = H.y - r * 0.08;
    [H.x + r * 0.08, H.x + r * 0.58].forEach(function (ex, i) {
      g.circle(ex, ey, r * 0.27, 'rgba(255,255,255,0.75)', INK);
      const wob = Math.sin(t * 7 + i * 1.9) * r * 0.08;
      g.circle(ex + wob, ey + Math.cos(t * 6 + i) * r * 0.06, r * 0.1, INK, null);
    });
    g.line(H.x + r * 0.35, ey - r * 0.1, H.x + r * 0.33, ey + r * 0.1, '#f4f0e0', Math.max(0.8, r * 0.12));
    // a goofy open grin
    g.ellipse(H.x + r * 0.33, H.y + r * 0.55, r * 0.26, r * 0.16, '#1d1418', null);
    g.rect(H.x + r * 0.2, H.y + r * 0.42, r * 0.12, r * 0.1, '#fbf7ea', null);
    // the trip: arms flailing
    if (pose === 'attack') {
      g.line(-4, sh + 1, -9, sh - 6 + Math.sin(t * 20) * 1.5, BONE, 1.3);
      g.line(4, sh + 1, 9, sh - 5 + Math.cos(t * 20) * 1.5, BONE, 1.3);
    }
  }
  const STEPDAVE_SPRITE = {
    base: 'humanoid', scale: 0.92, build: 'slim', outfit: 'tunic',
    palette: { skin: '#ece2c8', cloth: '#7a6bb3', cloth2: '#d6a54a', eye: '#ffffff', outline: INK },
    head: { size: 1.1, hair: 'none', beard: 'none', hat: 'none', face: 'skull', eyes: 'glow', mouth: 'none' },
    mainhand: 'none', offhand: 'none', extras: [], overlay: stepdaveOverlay,
  };

  // ---- FX painters (cosmetic, skipped while simulating; draw(c, x, y, p, view): billboards and circles, yaw-safe) ----
  function zoomOf(view) { return (view && view.zoom) || 1; }
  function ease(p) { p = clamp(num(p), 0, 1); return 1 - (1 - p) * (1 - p); }
  /** Davimoto's cut: a white streak across the foe, fading. */
  function drawSlash(c, x, y, p, view) {
    const z = zoomOf(view);
    p = clamp(num(p), 0, 1);
    const cy = y - 20 * z, k = ease(p), len = 26 * z;
    c.save();
    c.globalAlpha *= 1 - p * 0.85;
    c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.lineWidth = 3 * z * (1 - p * 0.5);
    c.beginPath(); c.moveTo(x - len * 0.5, cy + 8 * z); c.lineTo(x - len * 0.5 + len * k, cy + 8 * z - 16 * z * k); c.stroke();
    c.strokeStyle = PETAL; c.lineWidth = 1.2 * z;
    c.beginPath(); c.moveTo(x - len * 0.45, cy + 9.5 * z); c.lineTo(x - len * 0.45 + len * k * 0.9, cy + 9.5 * z - 14 * z * k); c.stroke();
    c.restore();
  }
  /** Heads Up!: his own grinning skull, spinning (the grin shows at any spin). */
  function drawSkull(c, x, y, p, view) {
    const z = zoomOf(view), a = num(p) * Math.PI * 4, r = 5 * z;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = BONE; c.strokeStyle = INK; c.lineWidth = Math.max(0.6, 0.9 * z);
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#1d1418';
    c.beginPath(); c.arc(-r * 0.38, -r * 0.15, r * 0.24, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(r * 0.38, -r * 0.15, r * 0.24, 0, Math.PI * 2); c.fill();
    c.fillStyle = SKY;
    c.beginPath(); c.arc(-r * 0.38, -r * 0.15, r * 0.09, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(r * 0.38, -r * 0.15, r * 0.09, 0, Math.PI * 2); c.fill();
    c.strokeStyle = INK; c.lineWidth = Math.max(0.5, 0.7 * z);
    c.beginPath(); c.arc(0, r * 0.15, r * 0.45, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    c.restore();
  }
  /** Huddle Up!: a smiley-shield ring rising around a holder. */
  function drawRing(c, x, y, p, view) {
    const z = zoomOf(view);
    p = clamp(num(p), 0, 1);
    const k = ease(p), rx = 17 * z, ry = 8 * z;
    c.save();
    c.globalAlpha *= 1 - p * 0.7;
    c.strokeStyle = SKY; c.lineWidth = 2 * z;
    c.beginPath(); c.ellipse(x, y - 2 * z - k * 6 * z, rx, ry, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = SUNNY; c.strokeStyle = INK; c.lineWidth = Math.max(0.5, 0.8 * z);
    const sy = y - 30 * z - k * 6 * z, sr = 4.5 * z;
    c.beginPath(); c.arc(x, sy, sr, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = INK;
    c.beginPath(); c.arc(x - sr * 0.35, sy - sr * 0.2, sr * 0.13, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x + sr * 0.35, sy - sr * 0.2, sr * 0.13, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(x, sy, sr * 0.5, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    c.restore();
  }
  /** Big Friendly Swing: a white circle swept around him. */
  function drawSwing(c, x, y, p, view) {
    const z = zoomOf(view);
    p = clamp(num(p), 0, 1);
    const a0 = Math.PI * 2 * ease(p);
    c.save();
    c.globalAlpha *= 1 - p * 0.6;
    c.strokeStyle = '#f4f8fb'; c.lineCap = 'round'; c.lineWidth = 2.6 * z;
    c.beginPath(); c.ellipse(x, y - 12 * z, 30 * z, 14 * z, 0, a0 - 1.6, a0); c.stroke();
    c.restore();
  }

  // ---- skills -----------------------------------------------------------------------------------------------------
  function skill(def) { def.owner = def.owner || HERO; return DD.registerSkill(def); }
  function davTarget(range, kind, why) {
    return { type: 'unit', range: range, filter: 'enemy', los: false,
      canTarget: function (ctx) {
        if (!ctx || !ctx.targetUnit) return true;   // an object tile: the engine hits the object and never asks (D1)
        return landing(ctx.user, ctx.targetUnit, kind) ? true : why;
      } };
  }

  // Up Top! (basic; also his attack of opportunity)
  skill({
    id: 'dav_basic', name: 'Up Top!', icon: '✋', kind: 'attack', tags: ['melee', 'sword'], ap: 1, cooldown: 0,
    levels: [{ dmg: 5, block: 2 }],
    target: { type: 'unit', range: [1, 1], filter: 'enemy', los: true },
    desc: function (L) { return 'Deal ' + L.dmg + ' damage to an adjacent foe, then gain ' + L.block + ' Block.'; },
    flavor: 'A high five, with a sword. He always leaves his hand up afterwards. Nobody ever slaps it.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      A().face(u, f);
      DD.FX.lunge(u, f);
      A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['melee', 'sword'] });
      if (active(u)) A().addBlock(u, ctx.L.block);
      if (!sim()) DD.FX.text(u, '✋ Up top!', { color: LIME, size: 13 });
    },
  });

  skill({
    id: 'dav_draw', name: 'Davimoto, Draw!', icon: '⚔️', kind: 'attack', tags: ['dave', 'davimoto'], ap: 2, cooldown: 2,
    levels: [{ dmg: 8 }, { dmg: 10 }, { dmg: 12 }],
    target: davTarget([1, 4], 'davimoto', 'No room for Davimoto next to that foe.'),
    desc: function (L, user) {
      return 'Davimoto appears beside a foe within ' + reach(user, 'dav_draw', 4) + ' and cuts it for ' + L.dmg + ' damage that ignores Block and armor, then vanishes.';
    },
    flavor: '"The blade is drawn once." It is then put away very, very slowly, for effect.',
    forgetWarning: 'Davimoto lives in here. Forget it and the samurai stops answering. It will not say why.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f) || f === u) return;
      if (!sim()) A().maybeBark(u, 'draw', 0.4);
      callDave(u, 'davimoto', f, ctx, function () { return strike(u, f, ctx.L.dmg, ctx, 'davimoto'); });
    },
    // AI only: aim the cut at the armoured (the dry run prices the damage); finish the double when Stepdave already struck;
    // h25 balance: keep the pair while walking in (holdPair), use it when it was ready at turn start (readyNow); v3.7: the
    // quick pass prices Davimoto's hug (hugQuick)
    aiScore: function (ctx) {
      const u = ctx && ctx.user, f = ctx && ctx.targetUnit;
      if (!f) return 0;
      return (f.block > 0 || f.armor > 0 ? 1 : 0) + (struckNow(u, 'stepdave') ? DOUBLE_WORTH : 0) + holdPair(u, 'davimoto') + readyNow(u, 'davimoto') +
        hugQuick(ctx, 'davimoto');
    },
  });

  skill({
    id: 'dav_trip', name: 'Stepdave, No!', icon: '🦴', kind: 'attack', tags: ['dave', 'stepdave', 'debuff'], ap: 1, cooldown: 2,
    levels: [{ dmg: 4 }, { dmg: 5 }, { dmg: 5, root: 1 }],   // h25 balance it2: 3 / 4 / 4 -> 4 / 5 / 5 (addendum §22 LOW knob 2)
    target: davTarget([1, 3], 'stepdave', 'No room for Stepdave to fall over there.'),
    desc: function (L, user) {
      return 'Stepdave shambles to a foe within ' + reach(user, 'dav_trip', 3) + ' and trips onto it: ' + L.dmg + ' damage, and it is Vulnerable (takes 25% more damage)' +
        (L.root ? ' and Rooted' : '') + ' for 1 turn. Then Stepdave falls apart.';
    },
    flavor: 'Stepdave was going for a heroic leap. It nailed the trip part.',
    forgetWarning: 'Stepdave lives in here. Forget it and Stepdave stops answering. It was never good with phones.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f) || f === u) return;
      if (!sim()) A().maybeBark(u, 'trip', 0.4);
      callDave(u, 'stepdave', f, ctx, function () {
        const n = strike(u, f, ctx.L.dmg, ctx, 'stepdave');
        if (active(f)) {
          A().addStatus(f, 'vulnerable', { turns: 1 }, u);
          if (ctx.L.root && active(f)) A().addStatus(f, 'root', { turns: 1 }, u);
        }
        if (!sim()) DD.FX.particles(f, { kind: 'dust', count: 10, color: BONE });
        return n;
      });
    },
    // AI only: trip first when Davimoto is ready and the AP covers both (Vulnerable before the cut; the double earns the
    // hugs, v3.7); finish the double when Davimoto already struck; a Root that keeps a far foe away at III;
    // h25 balance: holdPair and readyNow as for the draw; v3.7: the quick pass prices Stepdave's hug (hugQuick)
    aiScore: function (ctx) {
      const u = ctx && ctx.user, f = ctx && ctx.targetUnit;
      if (!u || !f) return 0;
      return (slotReady(u, 'dav_draw') && (u.ap || 0) >= 3 ? TRIP_FIRST : 0) + (struckNow(u, 'davimoto') ? DOUBLE_WORTH : 0) +
        (ctx.L && ctx.L.root && !has(f, 'root') && dist(u, f) > 1 ? 1 : 0) + holdPair(u, 'stepdave') + readyNow(u, 'stepdave') + hugQuick(ctx, 'stepdave');
    },
  });

  // Huddle Up!: the shield's verb
  function huddleHolders(u, r) {
    const s = S();
    if (!s || !u) return [];
    const out = [u];
    s.units.forEach(function (x) {
      if (x === u || !active(x) || hostile(u, x) || isDaveSummon(x) || (x.kind !== 'hero' && x.kind !== 'summon')) return;
      if (dist(u, x) <= r) out.push(x);
    });
    return out;
  }
  skill({
    id: 'dav_huddle', name: 'Huddle Up!', icon: '🛡️', kind: 'buff', tags: ['defend', 'shield', 'ally'], ap: 1, cooldown: 2,
    levels: [{ r: 1 }, { r: 2 }, { r: 2, block: 3 }],
    target: { type: 'self' },
    desc: function (L) {
      return 'You and allies ' + (L.r === 1 ? 'next to you' : 'within ' + L.r + ' of you') + ' are Huddled until the start of your next turn, or until you go down: ' +
        'single-target hits from foes not next to them deal half damage' + (L.block ? '. You gain ' + L.block + ' Block.' : '.');
    },
    flavor: 'Everybody behind the shield! It is a small shield. Everybody squeeze.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u) return;
      const list = huddleHolders(u, ctx.L.r);
      list.forEach(function (x, i) {
        A().addStatus(x, HUDDLED, { turns: 2 }, u);   // ends at his next turn start (unhuddle); 2 turns: a backstop only
        fxCustom(x, 650, drawRing, { parallel: i > 0 });
      });
      if (ctx.L.block) A().addBlock(u, ctx.L.block);
      if (!sim()) {
        tally(u, 'huddles');
        tally(u, 'huddled', list.length);
        A().maybeBark(u, 'huddle', 0.5);
      }
    },
    // AI only: worth it when foes stand 2+ tiles away (the ones it halves), the more holders the better
    aiScore: function (ctx) {
      const u = ctx && ctx.user;
      if (!u) return 0;
      const covered = huddleHolders(u, (ctx.L && ctx.L.r) || 1).length;
      const far = Math.min(3, foesOf(u).filter(function (f) { return dist(u, f) >= 2; }).length);
      return far ? covered * far * 1.5 : -6;
    },
  });

  skill({
    id: 'dav_boop', name: 'Shield Boop', icon: '🙂', kind: 'attack', tags: ['melee', 'shield', 'push'], ap: 1, cooldown: 1,
    levels: [{ dmg: 3, push: 2 }, { dmg: 4, push: 2 }, { dmg: 5, push: 3 }],
    target: { type: 'unit', range: [1, 1], filter: 'enemy', los: true },
    desc: function (L) { return 'Boop an adjacent foe with your shield: ' + L.dmg + ' damage, and push it ' + L.push + ' tiles.'; },
    flavor: 'Boop. It is a very firm boop.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      const dir = U.dirTo(u, f);
      A().face(u, f);
      DD.FX.lunge(u, f);
      A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['melee', 'shield', 'push'] });
      if (active(f) && (dir.x || dir.y)) A().push(u, f, dir, ctx.L.push);
    },
  });

  skill({
    id: 'dav_heads_up', name: 'Heads Up!', icon: '💀', kind: 'attack', tags: ['ranged', 'skull'], ap: 1, cooldown: 2,
    levels: [{ dmg: 4 }, { dmg: 5 }, { dmg: 6 }],
    target: { type: 'unit', range: [1, 4], filter: 'enemy', los: true },
    desc: function (L, user) { return 'Throw your own skull at a foe within ' + reach(user, 'dav_heads_up', 4) + ': ' + L.dmg + ' damage, and it is Dazzled for 1 turn.'; },
    flavor: 'He shouts the warning AFTER throwing. Every single time. It always rolls back.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      if (!sim()) DD.FX.projectile(u, f, { kind: 'custom', draw: drawSkull, arc: 0.6, ms: 300, color: BONE });
      A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['ranged', 'skull'] });
      if (active(f)) A().addStatus(f, 'dazzled', { turns: 1 }, u);
      if (!sim()) {
        DD.FX.projectile(f, u, { kind: 'custom', draw: drawSkull, arc: 0.3, ms: 260, color: BONE });
        A().maybeBark(u, 'skull', 0.5);
      }
    },
  });

  skill({
    id: 'dav_swing', name: 'Big Friendly Swing', icon: '🌀', kind: 'attack', tags: ['melee', 'sword', 'aoe'], ap: 2, cooldown: 2,
    levels: [{ dmg: 5 }, { dmg: 6 }, { dmg: 7 }],
    target: { type: 'self' }, area: { shape: 'adjacent' },
    desc: function (L) { return 'Swing your sword all the way round: each adjacent foe takes ' + L.dmg + ' damage.'; },
    flavor: 'A big, happy, all-the-way-round hello.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u) return;
      fxCustom(u, 320, drawSwing);
      ctx.foes.slice().sort(byPos).forEach(function (f) {
        if (active(f)) A().damage(u, f, ctx.L.dmg, { skill: ctx.skill, tags: ['melee', 'sword', 'aoe'] });
      });
    },
  });

  skill({
    id: 'dav_cheer', name: 'You Got This!', icon: '📣', kind: 'buff', tags: ['ally', 'inspire'], ap: 1, cooldown: 2,
    levels: [{ r: 3, turns: 1 }, { r: 4, turns: 1 }, { r: 4, turns: 2 }],
    target: { type: 'unit', range: function (L) { return [1, L.r]; }, filter: 'ally', los: false },
    desc: function (L, user) {
      return 'Cheer on an ally within ' + reach(user, 'dav_cheer', L.r) + ': it is Inspired (deals 25% more damage) for ' + L.turns + (L.turns === 1 ? ' turn.' : ' turns.');
    },
    flavor: 'He believes in you. He believes in everyone. He once believed in a door.',
    execute: function (ctx) {
      const u = ctx.user, a = ctx.targetUnit;
      if (!u || !active(a)) return;
      A().addStatus(a, 'inspired', { turns: ctx.L.turns }, u);
      if (!sim()) {
        DD.FX.text(a, 'You got this!', { color: LIME, size: 13 });
        DD.FX.particles(a, { kind: 'glitter', count: 8 });
      }
    },
    // AI only: a steady 3, a little more for a hero ally (the one with the big hits)
    aiScore: function (ctx) { const a = ctx && ctx.targetUnit; return a ? 3 + (a.kind === 'hero' ? 0.5 : 0) : 0; },
  });

  function chatProblem(u) {
    const sl = [slotOf(u, 'dav_draw'), slotOf(u, 'dav_trip')].filter(Boolean);
    if (!sl.length) return 'No Daves on speed dial.';
    if (!sl.some(function (x) { return x.cd > 0; })) return 'Both Daves are already free.';
    return true;
  }
  skill({
    id: 'dav_group_chat', name: 'Dave Group Chat', icon: '📱', kind: 'utility', tags: ['dave'], ap: 1,
    cooldown: function (L) { return L.cd; },
    levels: [{ cd: 4 }, { cd: 3 }, { cd: 2 }],
    target: { type: 'self' },
    canUse: function (ctx) { return chatProblem(ctx.user); },
    desc: function () { return 'Davimoto, Draw! and Stepdave, No! are ready to use again.'; },
    flavor: 'Dave Prime: "u up?" Davimoto: "Always." Stepdave: "who is this"',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u) return;
      let n = 0;
      ['dav_draw', 'dav_trip'].forEach(function (id) { const sl = slotOf(u, id); if (sl && sl.cd > 0) { A().setCooldown(u, id, 0); n++; } });
      if (!sim()) {
        if (n) tally(u, 'chats');
        DD.FX.text(u, '📱 bzzt', { color: SKY, size: 13 });
        A().maybeBark(u, 'chat', 0.5);
        A().log('Dave Prime messages the Daves. Everyone replies with a thumbs-up.', 'hero');
      }
    },
    // AI only: worth it only with a call on cooldown and the AP left to use it
    aiScore: function (ctx) {
      const u = ctx && ctx.user;
      if (!u) return 0;
      const left = (u.ap || 0) - 1;
      const cd = function (id) { const sl = slotOf(u, id); return sl ? sl.cd : 0; };
      const v = (cd('dav_draw') > 0 && left >= 2 ? 6 : 0) + (cd('dav_trip') > 0 && left >= 1 ? 3 : 0);
      return v || -6;
    },
  });

  skill({
    id: 'dav_reassemble', name: 'Pull Yourself Together', icon: '🧩', kind: 'utility', tags: ['move', 'teleport'], ap: 1, cooldown: 2,
    levels: [{ r: 3 }, { r: 4 }, { r: 5 }],
    target: { type: 'tile', range: function (L) { return [1, L.r]; }, los: false, filter: 'empty',
      canTarget: function (ctx) {
        const p = ctx.target;
        return p && G().isFree(p.x, p.y, ctx.user) && !G().isDrop(p.x, p.y) ? true : 'No room to reassemble there.';
      } },
    desc: function (L, user) {
      return 'Fall to pieces and reassemble on an empty tile within ' + reach(user, 'dav_reassemble', L.r) + '. It never provokes attacks of opportunity.';
    },
    flavor: 'He has done this so often he could do it with his eyes closed. He has no eyelids.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u || !ctx.target) return;
      const from = { x: u.x, y: u.y };
      if (!sim()) DD.FX.particles(from, { kind: 'dust', count: 12, color: BONE });
      if (!A().teleport(u, ctx.target.x, ctx.target.y, { fx: false })) return;
      if (!sim()) {
        DD.FX.jump(u, tileAt(from), tileAt(ctx.target));
        DD.FX.text(u, 'Ta-da!', { color: LIME, size: 13 });
      }
    },
    // AI only: into a fight (a tile next to a foe when he is next to none), or out of a crowd (2+ foes next to him)
    aiScore: function (ctx) {
      const u = ctx && ctx.user, p = ctx && ctx.target;
      if (!u || !p) return 0;
      const fs = foesOf(u);
      const nowNext = fs.filter(function (f) { return dist(u, f) === 1; }).length;
      const thenNext = fs.filter(function (f) { return dist(p, f) === 1; }).length;
      return (thenNext && !nowNext ? 3 : 0) + (nowNext >= 2 ? 3 : 0);
    },
  });

  function sigFoes(u) {
    return foesOf(u).filter(function (f) { return dist(u, f) <= 2; });
  }
  /** Davalanche!: a Dave stays hidden until the FX queue reaches its own beat, then pops in (QA DP-QA-5). */
  function sigArrive(o, kind, color) {
    if (sim() || !o) return;
    DD.FX.initVis(o, { hidden: true });
    DD.FX.particles(o, { kind: kind, count: 8, color: color });
    DD.FX.spawn(o, { ms: 160 });
  }
  skill({
    // 🎉 a Dave party (QA DP-QA-6: 💀 is Heads Up!'s, his own skull)
    id: 'dav_signature', name: 'Davalanche!', icon: '🎉', kind: 'attack', tags: ['signature', 'dave', 'davimoto', 'stepdave', 'aoe'], ap: 2, cooldown: 0, hype: 100,
    levels: [{ dmg: 10, r: 2 }],
    target: { type: 'self' }, area: { shape: 'circle', size: 2 },
    canUse: function (ctx) { return ctx && ctx.user && sigFoes(ctx.user).length ? true : 'No foes close enough for a Davalanche.'; },
    desc: function (L) {
      return 'Davimoto cuts every foe within ' + L.r + ' of you for ' + L.dmg + ' damage that ignores Block and armor. Then Stepdave trips each one still standing: Vulnerable for 1 turn.';
    },
    flavor: 'Two Daves, very fast, from every direction. It feels like more.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u) return;
      const list = ctx.foes.filter(active).sort(function (a, b) { return dist(u, a) - dist(u, b) || byPos(a, b); });
      if (!sim()) {
        tally(u, 'sig');
        DD.FX.banner('DAVALANCHE!', { sub: 'Every Dave. Both of them.', color: LIME, ms: 900 });
        DD.FX.shake(7, 380);
      }
      if (!list.length) return;
      // Davimoto: one cut for every foe (no free tile next to him: no unit, the cuts still land)
      const p1 = nearSpot(u, list[0]);
      const o1 = p1 ? A().summon(u, DAVIMOTO, p1.x, p1.y, { name: NAME.davimoto, noFx: true, noHooks: true }) : null;
      if (o1) { adopt(u, o1); sigArrive(o1, 'leaves', PETAL); }
      try {
        list.forEach(function (f, i) {
          if (!active(f)) return;
          if (!sim()) { DD.FX.beam(o1 || u, f, { color: '#ffffff', width: 2, parallel: i > 0 }); fxCustom(f, 260, drawSlash, { parallel: true }); }
          strike(u, f, ctx.L.dmg, ctx, 'davimoto');
        });
      } finally { if (o1) vanish(o1, 'davimoto', false); }
      struck(u, 'davimoto');
      // Stepdave: only if somebody is still standing, trips each of them (it shows up only once the cuts are done)
      const left = list.filter(active);
      if (left.length) {
        const p2 = nearSpot(u, left[0]);
        const o2 = p2 ? A().summon(u, STEPDAVE, p2.x, p2.y, { name: NAME.stepdave, noFx: true, noHooks: true }) : null;
        if (o2) { adopt(u, o2); sigArrive(o2, 'dust', BONE); }
        let tripped = 0;
        try {
          left.forEach(function (f, i) {
            if (!active(f)) return;
            if (!sim()) DD.FX.lunge(o2 || u, f, { parallel: i > 0 });
            A().addStatus(f, 'vulnerable', { turns: 1 }, u);
            tripped++;
          });
        } finally { if (o2) vanish(o2, 'stepdave', false); }
        if (tripped) struck(u, 'stepdave');
      }
      if (!sim()) A().maybeBark(u, 'signature', 0.8);
    },
  });

  // ---- the Daves (one-shot: hp 1, no AP, no move, no skills; damage to them is zeroed: they leave, never die) ----------
  function zeroHit(d) { d.amount = 0; }
  DD.registerSummon({
    id: DAVIMOTO, name: 'Davimoto', hp: 1, mov: 0, ap: 0, armor: 0, tags: [], flags: {}, resist: {}, pronoun: 'it',
    sprite: DAVIMOTO_SPRITE, skills: [], hooks: { modifyFinalDamage: zeroHit },
    // 'arrive' (not 'spawn': the engine's summon bark would pop it up on Dave Prime's tile), 'strike' and 'leave' are said
    // by callDave / vanish (QA voice-1: no line repeats the '*click*' / '*bows*' floats or the log)
    barks: {
      arrive: ['Davimoto. I come.', 'The blade is ready.', 'One cut. As always.', 'I was Dave before Dave was Dave.', '*a single falling leaf*'],
      strike: ['Already cut.', 'Clean.', 'It is done.', 'Hm.', 'Too slow. Not you. Everyone.'],
      leave: ['Do not follow me.', 'Until the next cut.', 'Smile less, Prime.', 'The cut is done. So am I.', '*walks away, does not look back*'],
    },
    desc: 'A samurai skeleton of very few words. Davimoto, Draw! calls it in: it appears beside a foe, cuts once and walks away. It never stays for a turn.',
  });
  DD.registerSummon({
    id: STEPDAVE, name: 'Stepdave', hp: 1, mov: 0, ap: 0, armor: 0, tags: [], flags: {}, resist: {}, pronoun: 'it',
    sprite: STEPDAVE_SPRITE, skills: [], hooks: { modifyFinalDamage: zeroHit },
    barks: {
      arrive: ['Hi! Hi! It\'s me! Stepdave!', 'Am I late? I\'m late. Hi!', 'Okay okay okay okay okay.', 'Technically also a Dave! Ask anyone!', 'Don\'t worry! I\'ve practised this!'],
      strike: ['Whoa whoa WHOA...', 'My femur! Sorry! SORRY!', 'I meant to do that! Mostly!', 'Did it work? Tell me it worked.', 'Sorry! Sorry! Are you okay?'],
      leave: ['Bye! I\'ll pick up my bits later!', 'That went great! Ow!', 'Tell Davimoto I helped!', 'Nailed it! Well, I nailed the floor!', '*a femur rolls away*'],
    },
    desc: 'A shambling, dorky skeleton. Stepdave, No! calls it in: it trips onto a foe, falls apart and is gone. It never stays for a turn.',
  });

  // ---- items ------------------------------------------------------------------------------------------------------
  DD.registerItem({
    id: SWORD, name: 'The Original Sword (Probably)', slot: 'weapon', rarity: 'legendary', icon: '🗡️', hero: HERO, stats: { dmg: 0.1 },
    desc: '+10% damage. Davimoto, Draw! and Stepdave, No! deal +2 damage.',
    flavor: 'Dave Prime\'s first sword. Davimoto says it was Davimoto\'s. Stepdave says it was a spoon.',
    hooks: {},   // the passive's outgoing reads it
  });
  DD.registerItem({
    id: TABARD, name: 'Hi-Vis Tabard', slot: 'armor', rarity: 'rare', icon: '🦺', hero: HERO, stats: { hp: 4, armor: 1 },
    desc: '+4 max HP, +1 armor.',
    flavor: 'So nobody mistakes him for the other skeletons. Somebody still does. Every time.',
  });
  DD.registerItem({
    id: MILK, name: 'Big Carton of Milk', slot: 'trinket', rarity: 'rare', icon: '🥛', hero: HERO, stats: {},
    desc: 'Each Dave\'s hug (Bring It In) heals ' + HUG_MILK + ' HP instead of ' + HUG + '.',
    flavor: 'Good for the bones. He has so many bones.',
    hooks: {},   // hugHp reads it (tests/sim/sim.js WORN['lift:daveprime'])
  });

  // ---- the hero ---------------------------------------------------------------------------------------------------
  DD.registerHero({
    id: HERO, name: 'Dave Prime', epithet: 'the Original', race: 'Skeleton', cls: 'Fighter',
    role: 'Sword & shield · calls in the Daves', complexity: 2,
    blurb: 'A skeleton who is delighted to be here, and "here" in general. He swings a sword, hides behind a shield with a ' +
      'smiley face painted on it and, when things get serious, calls in the other Daves. Davimoto, a samurai of very few ' +
      'words, cuts once and is gone. Stepdave trips over its own femur onto a foe and falls apart until next time. ' +
      'Dave Prime insists he is the original. Nobody has ever settled it.',
    color: LIME, unlock: null, pronoun: 'he',
    stats: { hp: 32, ap: 3, mov: 4, armor: 1, init: 1 }, growth: { hp: 4 },   // h25 balance it2: HP 30 -> 32; v3.7 lift: armor 0 -> 1
    flags: {}, resist: {},
    sprite: DAV_SPRITE,
    basic: 'dav_basic', signature: 'dav_signature',
    passive: PASSIVE,
    startingSkills: ['dav_draw', 'dav_trip'],
    skillPool: ['dav_draw', 'dav_trip', 'dav_huddle', 'dav_boop', 'dav_heads_up', 'dav_swing', 'dav_cheer', 'dav_group_chat', 'dav_reassemble'],
    summons: [DAVIMOTO, STEPDAVE],
    barks: {
      select: ['Dave Prime! Skeleton! Sword! Shield! Big smile! Let\'s go!', 'Hi! I\'m Dave. The original. Ask the others. Actually, don\'t.',
        'Good news: I\'m dead! Better news: I\'m still here!', 'Sword? Check. Shield? Check. Smile? Always!', 'Hello! I\'m a skeleton! A friendly one!'],
      start: ['Morning, everyone! Lovely day for a fight!', 'Shields up! Spirits up!', 'Oh, a fight! Hello, everybody! Sorry in advance!',
        'Nobody panic! I\'ve already died once. It\'s fine!', 'Everybody smile! Even you, monsters! Especially you!'],
      swap: ['Rattle rattle, {ally}! Your turn up front!', 'Clickety-clack, {ally}! Mind my elbows, they\'re pointy!', 'Elbows in, {ally}! Bony fella coming through!'],
      move: ['Hup two, hup two!', '*cheerful rattling*', 'On my way! Clackety clack!', 'Friendly skeleton, passing through!', 'Stretching the old legs. The very old legs.'],
      kill: ['Got \'em! High five! ...Anyone? Up top?', 'Good fight! You did great!', 'Aw. Bye! No hard feelings!', 'And THAT\'S how the Daves do it!', 'Down you go! Gently!'],
      hurt: ['Ow! Ha! Right in the ribs!', 'Tickles! The ribs are very ticklish!', 'Just a scratch! On a bone!', 'Oof! Still smiling!',
        'Hit the shield next time! It\'s right here! It\'s smiling!'],
      lowhp: ['Running a bit low on bones here!', 'Still happy! Slightly less intact!', 'Okay! Bit worried now! Still happy! Mostly happy!',
        'Just a few bones loose! Totally fine!', 'If I fall apart, collect the pieces!'],
      downed: ['Whoops! Bit of assembly needed!', 'I\'m fine! I\'m just... in several places!', 'Back in a jiffy! Don\'t step on my skull!',
        'Still smiling! Down here! By the ankle!', 'Tell the Daves I said hi!'],
      revive: ['Back together! Mostly the right way round!', 'Ha! You can\'t keep a good Dave down!', 'Thanks, friend! Has anyone seen my other foot?',
        'Rattled! Reassembled! Ready!', 'Up again! Best day ever!'],
      ally_down: ['No no no! Up you get, buddy!', 'Hang in there! Think happy thoughts!', 'Being down is temporary! I\'d know!', 'Hey! Leave my friend alone!',
        'Somebody help! I only have bones to offer!'],
      levelup: ['Level up! Stronger bones! It must be the milk!', 'A new trick! Wait till the other Daves see this!', 'Ooh, I learned something! Best day!',
        'Even more Dave than before!', 'Growth! Not in height. In spirit!'],
      victory: ['We did it! High fives all round!', 'We won! Everybody hug! Careful, I\'m pointy!', 'That was SO much fun! Can we go again?',
        'Good game, everyone! Even the monsters!', 'Another win for the nice skeletons!'],
      idle: ['Did you know I have 206 bones? I counted. Twice.', 'Being a skeleton is great. No hair to brush!', 'I\'d smile wider, but this is the maximum!',
        'Davimoto never smiles. I\'m working on it.', 'Stepdave fell apart again. Love that one.', 'I\'m not undead. I\'m un-sad!',
        'Who\'s the original Dave? Me! It\'s right there in the name!'],
      signature: ['DAVALANCHE! Everybody, it\'s a Dave party!', 'Daves! ASSEMBLE! Mind the loose bits!', 'All the Daves! All at once! Best day EVER!',
        'Here we Dave! Here we Dave! Here we Dave!', 'Davimoto! Stepdave! Group photo!'],
      draw: ['Davimoto! Your moment! Be cool!', 'Paging Davimoto! Bring the pointy stick!', 'Davimoto, you\'re up! Do the slow sword thing!'],
      trip: ['Stepdave! Go get \'em! Carefully! CAREFULLY!', 'You can do it, Stepdave!', 'Stepdave, buddy, you\'re up! Mind the... oh no.'],
      hug: ['Bring it in, Daves! Group hug!', 'Aww! Love you guys! Mind the sword!', 'Hugs! Rattle rattle rattle!'],
      huddle: ['Everybody behind the shield!', 'Squeeze in! There\'s room! Sort of!', 'Huddle up! The smile\'s got us!'],
      skull: ['Heads up! Literally!', 'Catch! Throw it back, please!', 'I\'ll be needing that back!'],
      chat: ['Daves! Group chat! Who\'s free?', 'New message: FIGHT NOW. Thumbs up?', 'Calling all Daves! Why is everyone on read?'],
      quest_given: ['A job? I love jobs!', 'Ooh, a quest! For me? Yay!', 'Count on me! I\'ll smile the whole time!'],
      quest_done: ['Done! Did I do good? I did good!', 'Job\'s done! Do I get a sticker?', 'Finished! That was fun! More?'],
    },
  });

  // ---- loading-screen tips ----------------------------------------------------------------------------------------
  DD.registerNarration('tips', [
    'Davimoto and Stepdave each turn up, strike once and vanish. A Dave\'s hit counts as Dave Prime\'s own, and no Silence stops the call.',
    'Every Dave that strikes hugs Dave Prime on the way out: ' + HUG + ' HP each, once a turn. Call both on one turn for ' + (2 * HUG) + '.',
    'Up Top! is a high five with a sword: every hit on a foe also gives Dave Prime 2 Block.',
  ]);

  // ---- the sim's window (plan D18): per-fight counters, pure and JSON-safe --------------------------------------------
  /** Kit counters for the fight `cs` (DD.Combat.state read after it ended); null without him. */
  function stats(cs) {
    cs = cs || S();
    const u = cs && cs.units ? cs.units.filter(isDave)[0] : null;
    const d = peek(u);
    if (!d || !d.kit) return null;
    const out = {};
    Object.keys(freshKit()).forEach(function (k) { out[k] = num(d.kit[k]); });
    return out;
  }

  // ---- test / debug API ------------------------------------------------------------------------------------------------
  DD.DavePrime = {
    HERO: HERO, DAVIMOTO: DAVIMOTO, STEPDAVE: STEPDAVE, BEAMING: BEAMING, HUDDLED: HUDDLED, CALL: CALL, NAME: NAME,
    HUG: HUG, HUG_MILK: HUG_MILK, BEAM: BEAM, BEAM_MAX: BEAM_MAX, SWORD_FLAT: SWORD_FLAT, SKEL: SKEL, SKEL_CHANCE: SKEL_CHANCE,
    RING: RING, KIT_FIELDS: Object.keys(freshKit()),
    landing: landing, nearSpot: nearSpot, isBehind: isBehind, callState: callState, setCosmetic: setCosmetic, skelMoment: skelMoment,
    skelExchanges: skelLines, unhuddle: unhuddle,
    stats: stats, peek: peek, struck: struck, bringItIn: bringItIn, hugHp: hugHp, hugQuick: hugQuick, passiveDesc: passiveDesc, halves: halves,
    PASSIVE: PASSIVE, DAV_SPRITE: DAV_SPRITE, DAVIMOTO_SPRITE: DAVIMOTO_SPRITE, STEPDAVE_SPRITE: STEPDAVE_SPRITE,
    painters: { daveOverlay: daveOverlay, davimotoOverlay: davimotoOverlay, stepdaveOverlay: stepdaveOverlay,
      drawSlash: drawSlash, drawSkull: drawSkull, drawRing: drawRing, drawSwing: drawSwing },
  };
})();
