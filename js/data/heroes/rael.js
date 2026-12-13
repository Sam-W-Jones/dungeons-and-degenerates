/* Dungeons and Degenerates — js/data/heroes/rael.js
 * Rai'el the Controlled, Elf Wildfire Druid (he/him; h23, the 24th hero; available from the start). Spec:
 * .tmp/h23/addendum-rael.md. An elf who has watched forests burn and grow back for centuries and calls fire gardening.
 * Pebbles's master (how that began is never said). Ranged fire spells, a Flaming Orb he steers, a fire that spreads.
 *   The orb: a flying hero-side summon (rae_orb_summon, one at a time, 10 / 12 / 14 HP by the level of Flaming Orb) that
 *   rides his turn with 2 AP of its own, never provokes, is fire-proof and has ONE skill, Scorch: every foe on the 8
 *   tiles around it takes fire damage. It warms up for a turn (0 AP on the turn it is conjured), acts on 3 of his turns
 *   and burns out at the end of the last (the user, Dec 2: a lifetime; Short Wick shows the count). Foes only, ever.
 *   Wildfire: its own surface (rae_wildfire) that hurts only the other side, so it feeds no Hot Dog and burns no ally.
 *   Every Burn he (or the orb) applies goes through kindle(): Burn plus the status Kindled, so Controlled Burn can tell
 *   "his fire" from anybody else's. A Kindled foe that dies Burning passes the fire on (Burn 2 to the foes next to it)
 *   and, once a round, toasts a marshmallow (so does a Scorch of his orb that hits a foe: the v3.7 lift): Marshmallow
 *   Break, his ONE heal (3 HP, 5 with Marshmallow on a Stick),
 *   through DD.Act.heal(r, r, n, { via: 'lift:rael' }) behind an active() check. Never a heal button, an HP threshold,
 *   a revive or a combat-start shield; he heals nobody else.
 *   FRIENDLY FIRE IS A RULE WITH A TEST: nothing of his burns an ally (the one exception is plain oil / brambles / webs
 *   the player lights on purpose with Wildfire: counted apart as oilBurn).
 *   The pair: DD.Rael.PEB (nine moments, both voices) is barked on the units with Act.bark, only with both ACTIVE
 *   (pdown: Pebbles is the one down), cosmetic DD.rng, never while simulating, once a fight a moment. NO gameplay bonus:
 *   nothing in his numbers, scores, prices, items or descs reads Pebbles (pebbles.js stays frozen, plan D12).
 *   No state.rng anywhere in his kit. Load time only registers.
 * Registers: hero rael, 12 skills (rae_*, the orb's rae_scorch included), 1 summon, 1 surface, 2 statuses, 3 hero items,
 * 3 tips. Test / debug API: DD.Rael (PEB, stats, setCosmetic, ...).
 */
(function () {
  'use strict';
  const DD = window.DD;
  const U = DD.util;

  const HERO = 'rael', ORB = 'rae_orb_summon', WILD = 'rae_wildfire', KINDLED = 'rae_kindled';
  const PILOT = 'rae_pilot_light', ROBE = 'rae_robe', MARSH = 'rae_marshmallow';
  const NAME = 'Rai\'el';
  // rae_scorch.aiScore per foe in its ring, plus per extra foe (AI only, no power). h23 it1: 2 -> 4; Dec 2 tune: 4 / 1.5 -> 14 / 4
  // (the orb burns out anyway: it dives on one foe and much more on two)
  const SCORCH_BASE = 14, SCORCH_EXTRA = 4;
  // Scorch by the level of Flaming Orb (the conjure's desc reads it too). Dec 2 tune: 3 / 4 / 4 + Burn 1 -> R2 (it1) 4 / 5 / 5 -> R3 (it3)
  // 5 / 6 / 6 + Burn 1 (R3 unpaired: he read under 0.80 forced after it1-it2, so no step came off his other spells)
  const SCORCH_LV = [{ dmg: 5 }, { dmg: 6 }, { dmg: 6, burn: 1 }];
  const ORB_SIGHT = 7;   // the conjure scores up with foes within this of the tile: the orb flies 3 a turn, so 7 is two turns from a fight (the addendum said 4: AutoPlay then never opened with it)
  // the orb's HP by the level of Flaming Orb (hpMult on the summon's 10). Dec 2 tune it2: 8 / 10 / 12 -> 10 / 12 / 14 (it died before
  // its first Scorch in most conjures)
  const ORB_HP = [10, 12, 14];
  const BUMP = 3;   // the engine's bump damage (Act.push default)
  const JUMP_BURN = 2, MARSH_HEAL = 3, MARSH_HEAL_ITEM = 5, KINDLE_TURNS = 3, WILD_CAP = 13;
  // the user (Dec 2): the orb has a lifetime. It acts on ORB_LIFE of his turns, then goes out at the end of the last one
  // (the count lives on the orb, rae_wick only shows it); Flaming Orb's cooldown 3 / 3 / 2 lets him recast about then
  const ORB_LIFE = 3, WICK = 'rae_wick';
  const EMBER = '#c8512a', FLAME = '#ff7a1f', GOLD = '#ffd34d', ASH = '#8d8a84';
  const FLY = { flags: { flying: true } };
  const RING = [{ x: -1, y: -1 }, { x: 0, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 0 }, { x: 1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 1 }];
  const ORTH = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

  // ---- helpers ------------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function G() { return DD.Grid; }
  function S() { return DD.Combat && DD.Combat.state; }
  function active(u) { return !!u && !u.dead && !u.downed; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function byPos(a, b) { return a.y - b.y || a.x - b.x; }
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function isRael(u) { return !!u && u.kind === 'hero' && u.defId === HERO; }
  function hostile(a, b) { return !!a && !!b && G().hostile(a, b); }
  function has(u, id) { return !!u && A().hasStatus(u, id); }
  function burnOf(u) { const st = u ? A().getStatus(u, 'burn') : null; return st ? Math.max(0, st.stacks || 0) : 0; }
  function line(list) { return U.line(list, DD.rng); }
  function plural(n, w) { return n === 1 ? w : w + 's'; }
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
  function byId(id) { return id && DD.Combat && DD.Combat.byId ? DD.Combat.byId(id) : null; }
  /** A summon's owner hero (the unit itself for a hero). */
  function ownerOf(u) { return u && u.kind === 'summon' ? byId(u.ownerId) : u || null; }
  /** His orb: the living flying orb that is his (or null). */
  function orbOf(r, s) {
    s = s || S();
    if (!s || !r || !s.units) return null;
    for (let i = 0; i < s.units.length; i++) {
      const u = s.units[i];
      if (u.kind === 'summon' && u.defId === ORB && u.ownerId === r.id && active(u)) return u;
    }
    return null;
  }
  function tileOf(x, y) { return G().tile(x, y); }
  /** A tile a walker could stand on (not a wall): Wildfire's base set. */
  function open(x, y) {
    const t = tileOf(x, y);
    if (!t) return false;
    const td = G().terrain(t);
    return !td || td.walkable !== false || !!td.pit || !!td.liquid;
  }
  function burningTile(x, y) {
    const t = tileOf(x, y);
    return !!(t && t.surface && (t.surface.id === 'fire' || t.surface.id === WILD));
  }
  /** Hostile active units on the 8 tiles around a position (relative to `who`), nearest the top-left first. */
  function ringFoes(who, pos, not) {
    const s = S();
    const out = [];
    if (!s || !who || !pos) return out;
    RING.forEach(function (d) {
      const u = G().unitAt(pos.x + d.x, pos.y + d.y);
      if (active(u) && u !== not && hostile(who, u)) out.push(u);
    });
    return out;
  }

  // ---- bookkeeping (unit.data.rae lives on Rai'el; dry runs deep-copy it; the orb holds nothing) ---------------------
  function fresh() {
    return { healRound: -1, moments: {}, refund: false, hello: false, orbs: [], oil: 0,
      st: { turns: 0, conjures: 0, orbTurns: 0, orbDeaths: 0, orbBurnouts: 0, scorchUses: 0, scorchHits: 0, scorchDmg: 0, raelDmg: 0, burnJumps: 0, jumpBurn: 0,
        marshFires: 0, marshHp: 0, wildfireTiles: 0, wildfireBurns: 0, allyHarm: 0, oilBurn: 0, pebExchanges: 0, firstConjureRound: 0 } };
  }
  function dataOf(u) {
    const d = u.data || (u.data = {});
    return d.rae || (d.rae = fresh());
  }
  /** Read-only view (queries, descs and scores never create it). */
  function peek(u) { return (u && u.data && u.data.rae) || null; }
  /** A real-fight counter (never while simulating: HUD previews, estimates and AutoPlay dry runs run on copies). */
  function tally(r, key, n) {
    if (!r || A().simulating) return;
    const d = peek(r);
    if (d && d.st) d.st[key] = (d.st[key] || 0) + (n === undefined ? 1 : n);
  }

  // ---- the one Burn door -----------------------------------------------------------------------------------------
  /** Burn + Kindled on a foe. `hero` is Rai'el even when the orb acts (so Burn kills credit him). Returns the Burn status or null. */
  function kindle(foe, stacks, hero) {
    if (!active(foe) || !(stacks > 0)) return null;
    const inst = A().addStatus(foe, 'burn', { stacks: stacks }, hero || null);
    if (inst && active(foe)) A().addStatus(foe, KINDLED, { turns: KINDLE_TURNS, silent: true }, hero || null);
    return inst;
  }
  function fireHit(src, foe, n, skill) {
    return A().damage(src, foe, n, { element: 'fire', skill: skill || null, tags: ['fire'] });
  }

  // ---- friendly fire: a guard that measures it (real fights only) -------------------------------------------------
  /** Other heroes and hero-side summons that are not his own orb: the units whose HP / Burn his skills must never change. */
  function bystanders(r) {
    const s = S();
    return s && s.units ? s.units.filter(function (u) {
      return !u.dead && u !== r && u.kind && !hostile(r, u) && !(u.kind === 'summon' && u.defId === ORB && u.ownerId === r.id);
    }) : [];
  }
  function snap(r) { return bystanders(r).map(function (u) { return [u, u.hp, burnOf(u)]; }); }
  function harmSince(list) {
    let n = 0;
    list.forEach(function (e) { const u = e[0]; n += Math.max(0, e[1] - Math.max(0, u.hp)) + Math.max(0, burnOf(u) - e[2]); });
    return n;
  }
  let guarding = 0, flailHarm = 0;   // inside guarded(): the HP the generic cursed Flail's backswing took from bystanders
  /** Run fn; any HP lost or Burn gained by a bystander is allyHarm, except what plain oil / brambles / webs did (oilBurn). */
  function guarded(r, fn) {
    if (A().simulating || !peek(r)) return fn();
    const before = snap(r), oil0 = peek(r).oil, flail0 = flailHarm;
    // a wearer's item (Big Stick, Mjölnir's Cousin Darryl) may knock a foe back from the hit it reacts to, and the ENGINE's bump
    // then costs the ally behind it 3: not his kit (his own pushes pay no ally a bump), so it is measured apart and not counted.
    // The same for the cursed Flail of Uncontrolled Flailing's backswing (2 to each adjacent ally, tag item_flail; Dec 4 fix)
    const knock = A().knockback;
    let item = 0, out;
    A().knockback = function () {
      const b = snap(r);
      try { return knock.apply(this, arguments); } finally { item += harmSince(b); }
    };
    guarding++;
    try { out = fn(); } finally {
      guarding--;
      A().knockback = knock;
      const harm = harmSince(before), oil = peek(r).oil - oil0;
      item += flailHarm - flail0;
      if (harm - oil - item > 0) tally(r, 'allyHarm', harm - oil - item);
    }
    return out;
  }
  /** A wearer's Flail backswing (his passive's onDealDamage: the wearer is the source) during a guarded skill: the item's, not his kit's. */
  function flailBackswing(d) {
    if (!(guarding > 0) || A().simulating || !d || !d.target || !Array.isArray(d.tags) || d.tags.indexOf('item_flail') < 0 || hostile(d.source, d.target)) return;
    flailHarm += Math.max(0, d.dealt || 0);
  }

  // ---- Wildfire: the tile set, lighting a tile --------------------------------------------------------------------
  /** The Wildfire patch aimed at ctx.target: a plus, one step further over tiles that already burn, at most 13 (pure). */
  function wildfireTiles(ctx) {
    const c = ctx && ctx.target;
    if (!c) return [];
    const base = [{ x: c.x, y: c.y }].concat(ORTH.map(function (d) { return { x: c.x + d.x, y: c.y + d.y }; })).filter(function (p) { return open(p.x, p.y); });
    const seen = {}, out = [];
    function add(p) {
      const k = p.x + ',' + p.y;
      if (seen[k] || !open(p.x, p.y)) return;
      seen[k] = 1;
      out.push(p);
    }
    base.forEach(add);
    base.forEach(function (p) { if (burningTile(p.x, p.y)) ORTH.forEach(function (d) { add({ x: p.x + d.x, y: p.y + d.y }); }); });
    out.sort(function (a, b) { return dist(a, c) - dist(b, c) || byPos(a, b); });
    return out.slice(0, WILD_CAP);
  }
  function reactsToFire(x, y) {
    const t = tileOf(x, y);
    if (!t) return false;
    if (t.surface && t.surface.id !== 'fire' && t.surface.id !== WILD) {
      const sd = DD.getSurface(t.surface.id);
      if (sd && sd.react && sd.react.fire) return true;
    }
    if (t.obj) {
      const od = DD.getObject(t.obj.id);
      if ((t.obj.react && t.obj.react.fire) || (od && od.react && od.react.fire)) return true;
    }
    return false;
  }
  /**
   * Light one tile. Oil, brambles, webs, barrels and the like burn as the world's own fire (the desc says so); a tile
   * that already burns stays as it is; anything else becomes Wildfire (foes only are hurt by it). Returns true when lit.
   */
  function lightTile(x, y, turns, burn, user, plain) {
    const t = tileOf(x, y);
    if (!t) return false;
    if (t.surface && t.surface.id === 'fire') return false;
    if (reactsToFire(x, y)) {
      if (plain) return false;   // Cinder Step and the signature never set off oil, brambles or webs (real fire would burn allies)
      const before = snap(user);
      A().applyElement(x, y, 'fire', user, { noUnits: true });
      if (!A().simulating && peek(user)) { const h = harmSince(before); if (h > 0) { peek(user).oil += h; tally(user, 'oilBurn', h); } }
      return true;
    }
    if (!A().setSurface(x, y, WILD, turns)) return false;
    if (t.surface && t.surface.id === WILD) t.surface.data = { owner: user ? user.id : null, burn: burn };
    tally(user, 'wildfireTiles');
    return true;
  }

  // ---- the Pebbles pair (no gameplay bonus: lines only) ----------------------------------------------------------
  // Each entry: [['R', line], ['P', line]] with 'R' = Rai'el and 'P' = Pebbles (any order, one to three entries); an
  // optional ['log', text] is a log line after the pair. How the two met is never said: no number, year, place, debt,
  // war or origin (the vagueness lint in his suite). Rai'el's only word for himself is the lower-case "master", in hello.
  const PEB = {
    hello: [
      [['R', 'Pebbles. Sit. Don\'t light the carpet.'], ['P', 'BORK! Too late! It was already on fire!'], ['log', 'Pebbles drops a flaming stick at Rai\'el\'s feet. Rai\'el pretends not to see it.']],
      [['R', 'Good morning, Pebbles. Have you eaten?'], ['P', 'Rai\'el! I ate a candle! Is that okay? I\'m fine!']],
      [['R', 'Stay close, Pebbles. Closer. Not that close.'], ['P', 'Closer! Closer! Rai\'el is the BEST!'], ['log', 'Rai\'el scratches Pebbles behind the ears. Nobody has ever seen who is walking whom.']],
      [['R', 'For the record, I am his master.'], ['P', 'He\'s my PERSON! I just let him come along!']],
      [['R', 'Heel, Pebbles.'], ['P', 'I AM heeling! I\'m heeling SO hard!']],
      [['P', 'Rai\'el! Look! A monster! Can I keep it?'], ['R', 'No. Not that one. Not any of them.']],
    ],
    orb: [
      [['R', 'Meet the orb. Be nice to it.'], ['P', 'A BALL! IS IT MY BALL?! BORK!']],
      [['R', 'That is not a ball, Pebbles.'], ['P', 'It\'s warm! It\'s round! It\'s a ball! Fetch!']],
      [['R', 'Pebbles. Do not fetch the orb.'], ['P', '...Okay. Can I fetch it a little?'], ['log', 'Pebbles fetches the orb. The orb allows it, once.']],
      [['P', 'Rai\'el made a little sun! A tiny sun!'], ['R', 'Small sun. Please don\'t lick it.']],
      [['R', 'It\'s warming up. Give it a turn.'], ['P', 'I\'ll keep it warm! I\'m very warm!'], ['log', 'Pebbles stares at the orb. The orb stares back. Rai\'el sighs.']],
    ],
    fire: [
      [['R', 'Let it spread. Nature will do the rest.'], ['P', 'Spread! Spread! I love it when it spreads!']],
      [['R', 'Controlled burn. Everyone stay calm.'], ['P', 'I\'m calm! I\'m on fire, but calm! Like Rai\'el does!']],
      [['P', 'Rai\'el! The floor is hot! GOOD hot!'], ['R', 'I know. I did that. On purpose. Mostly.']],
      [['R', 'A small fire. Tidy. Responsible.'], ['P', 'Can I make it bigger? Bigger is better! Please?']],
    ],
    kill: [
      [['R', 'Ashes to ashes. Pebbles, don\'t eat that.'], ['P', 'Too late! It tastes like Tuesday!']],
      [['P', 'I did that! Rai\'el, did you see?'], ['R', 'Good boy. Whoever did it.']],
      [['R', 'Another one for the compost.'], ['P', 'Compost! I\'ll dig the hole! Where\'s the hole?']],
      [['R', 'See how it jumped? That\'s wildfire, boy.'], ['P', 'It JUMPED! Can I jump too?! I\'ll jump!']],
    ],
    hurt: [
      [['P', 'Rai\'el! No hitting my person!'], ['R', 'I\'m fine, Pebbles. Singed. It\'s character.']],
      [['R', 'Stay back, Pebbles. I have this.'], ['P', 'You do NOT have this! I\'m coming!']],
      [['P', 'BAD monster! Nobody hurts Rai\'el!'], ['R', 'Thank you. Still, stay behind me.']],
    ],
    down: [
      [['P', 'RA\'EL! No no no. Wake up! I\'ll lick you till you do!']],
      [['P', 'Rai\'el? This isn\'t a nap! Is it a nap?']],
      [['P', 'Get up, get UP! I\'ll be so good!']],
      [['P', 'Who hurt my person? WHO?!']],
    ],
    pdown: [
      [['R', 'Pebbles. Pebbles, up. Up, boy. Please.']],
      [['R', 'Good boy. Rest. I have the fire now.']],
      [['R', 'Stay with me, boy.'], ['P', '...Is it walkies?']],
      [['R', 'Whoever did that: I\'m about to be uncontrolled.']],
    ],
    sig: [
      [['R', 'Pebbles. Cover your ears.'], ['P', 'My ears are on fire! They always are! BORK!']],
      [['P', 'Rai\'el made the BIG fire! The biggest!'], ['R', 'Please call it a controlled burn.']],
    ],
    victory: [
      [['R', 'Enough. Let it cool. Everyone, cool.'], ['P', 'Can we light another? A small one?']],
      [['P', 'We won! Rai\'el, we WON!'], ['R', 'We did. Now sit. Don\'t light anything.'], ['P', '...Too late.'], ['log', 'Pebbles and Rai\'el agree, loudly, on who is walking whom.']],
      [['R', 'Good dog. Good boy. Good fire.'], ['P', 'I\'m all three! Triple good boy!']],
    ],
  };
  // each moment's chance (the test switch below turns every moment off; the cosmetic roll is DD.rng, never state.rng)
  const PEB_CHANCE = { hello: 0.9, orb: 0.6, fire: 0.5, kill: 0.4, hurt: 0.4, down: 1, pdown: 1, sig: 1, victory: 0.7 };
  let cosmeticOn = true;
  /** Test switch: false = no Pebbles exchange ever plays (and DD.rng is never drawn for one). */
  function setCosmetic(on) { cosmeticOn = on !== false; return cosmeticOn; }
  /** An ACTIVE Pebbles hero unit in the fight (the only partner of the pair), or null. */
  function pebblesOf(s) {
    return s && s.units ? s.units.filter(function (x) { return x.kind === 'hero' && x.defId === 'pebbles' && active(x); })[0] || null : null;
  }
  /** Play one exchange: only with both active (pdown: `peb` is the downed Pebbles), once a fight a moment, never simulating. */
  function moment(r, key, peb) {
    if (A().simulating || !cosmeticOn || !active(r)) return false;
    const s = S(), d = peek(r), p = peb || pebblesOf(s);
    if (!s || !d || !p || !PEB[key] || d.moments[key]) return false;
    if (DD.rng.next() >= (PEB_CHANCE[key] === undefined ? 0.5 : PEB_CHANCE[key])) return false;
    d.moments[key] = true;
    exchange(r, p, line(PEB[key]));
    tally(r, 'pebExchanges');
    return true;
  }
  function exchange(r, p, pair) {
    (pair || []).forEach(function (l) {
      if (l[0] === 'log') A().log(l[1], 'hero');
      else A().bark(l[0] === 'P' ? p : r, l[1]);
    });
  }

  // ---- passive: Controlled Burn + Marshmallow Break ---------------------------------------------------------------
  function marshHeal(r) { return hasItem(r, MARSH) ? MARSH_HEAL_ITEM : MARSH_HEAL; }
  function passiveDesc(user) {
    return 'When a foe his fire set Burning dies while still Burning, the fire jumps: foes next to it gain Burn ' + JUMP_BURN + '. Marshmallow Break: that, ' +
      'or a Scorch of his orb that hits a foe, heals Rai\'el ' + marshHeal(user) + ' HP, once a round.';
  }
  function start(u) {
    if (!isRael(u)) return;
    const d = u.data || (u.data = {});
    d.rae = fresh();
  }
  /** His turn start: the stats' turn counters, the orb's turn if it has AP, and the hello (his first turn of a fight). */
  function turnStart(u) {
    if (!isRael(u) || A().simulating) return;
    const d = peek(u);
    if (!d) return;
    tally(u, 'turns');
    const orb = orbOf(u);
    if (orb && orb.ap > 0) tally(u, 'orbTurns');
    if (!d.hello) { d.hello = true; moment(u, 'hello'); }
  }
  function hurt(d) {
    if (!d || !isRael(d.target) || !(d.dealt > 0) || A().simulating || !active(d.target) || !(d.target.hp > 0)) return;   // a killing blow is the down moment's
    if (d.source && !hostile(d.target, d.source)) return;
    moment(d.target, 'hurt');
  }
  function dealt(d) {
    flailBackswing(d);
    if (!d || !isRael(d.source) || A().simulating || !d.target || !hostile(d.source, d.target)) return;
    tally(d.source, 'raelDmg', Math.max(0, d.dealt || 0));
  }
  function down(u) { if (isRael(u)) { if (!A().simulating) downMoment(u); } }
  /** Pebbles speaks when Rai'el goes down (one line, only Pebbles). */
  function downMoment(r) {
    const s = S(), d = peek(r), p = pebblesOf(s);
    if (A().simulating || !cosmeticOn || !s || !d || !p || d.moments.down) return false;
    if (DD.rng.next() >= PEB_CHANCE.down) return false;
    d.moments.down = true;
    exchange(r, p, line(PEB.down));
    tally(r, 'pebExchanges');
    return true;
  }
  function allyDown(u, downed) {
    if (!isRael(u) || !downed || downed.defId !== 'pebbles' || A().simulating) return;
    moment(u, 'pdown', downed);
  }
  function end(u, result) {
    if (!isRael(u) || result !== 'victory' || A().simulating || !active(u)) return;
    A().log('Controlled burn complete. Nobody checked the controls.', 'hero');
    moment(u, 'victory');
  }
  /** Marshmallow Break: once a round, only while he is active, only himself; the same at any HP. A heal of 0 spends nothing. */
  function marshmallow(r) {
    const s = S(), d = peek(r);
    if (!active(r) || !s || !d || d.healRound === s.round) return 0;
    d.healRound = s.round;
    const healed = A().heal(r, r, marshHeal(r), { via: 'lift:rael' });
    if (!(healed > 0)) d.healRound = -1;
    if (healed > 0 && !A().simulating) {
      tally(r, 'marshFires');
      tally(r, 'marshHp', healed);
      DD.FX.text(r, '+' + healed + ' 🍡 Marshmallow', { color: '#ffd9a0', size: 13, parallel: true });
      A().log(r.name + ' toasts a marshmallow and feels ' + healed + ' HP better.', 'hero');
      A().maybeBark(r, 'marshmallow', 0.5);
    }
    return healed;
  }
  /** A Kindled foe died Burning (his fire): the fire jumps to the foes next to it, then the marshmallow. */
  function burnJump(unit, dead) {
    if (!isRael(unit) || !active(unit) || !dead || !hostile(unit, dead)) return;
    if (!has(dead, KINDLED) || !has(dead, 'burn')) { moment(unit, 'kill'); return; }   // any other foe death still earns the pair's kill exchange
    const near = ringFoes(unit, dead, dead);
    let lit = 0;
    near.forEach(function (g) {
      if (!active(g)) return;
      if (kindle(g, JUMP_BURN, unit)) {
        lit++;
        if (!A().simulating) A().log('The fire jumps to ' + g.name + '.', 'hero');
      }
    });
    if (!A().simulating) {
      tally(unit, 'burnJumps');
      tally(unit, 'jumpBurn', lit * JUMP_BURN);
      DD.FX.particles(dead, { kind: 'fire', count: 10 });
      if (!moment(unit, 'kill') && lit) A().maybeBark(unit, 'spread', 0.3);   // a pair exchange replaces the bark (two bubbles at once crowd him)
    }
    marshmallow(unit);
  }
  const PASSIVE = {
    name: 'Controlled Burn', icon: '🔥', desc: passiveDesc(null), liveDesc: passiveDesc,
    hooks: { onCombatStart: start, onAnyDeath: burnJump, onTurnStart: turnStart, onTakeDamage: hurt, onDealDamage: dealt,
      onDowned: down, onAllyDowned: allyDown, onCombatEnd: end },
  };

  // ---- the orb's lifetime and its end: the wick, burning out, the Pilot Light refund ---------------------------------
  function orbLife(o) { return (o && o.data && o.data.raeOrb) || null; }
  /** Show the turns left on the orb (rae_wick, display only: a dispel or a cleanse never changes the count). */
  function wick(o, left) {
    if (!active(o)) return;
    const st = A().getStatus(o, WICK) || A().addStatus(o, WICK, { turns: left, silent: true }, null);
    if (st) st.turns = left;
  }
  /** The orb's turn end (it shares his turn group): the conjuring turn does not count; the last one puts it out. */
  function orbTick(o) {
    const L = orbLife(o);
    if (!L || L.out || !active(o)) return;
    if (L.fresh) { L.fresh = false; return; }
    L.left = Math.max(0, L.left - 1);
    if (L.left > 0) { wick(o, L.left); return; }
    L.out = true;
    if (!A().simulating) { A().log('The Flaming Orb burns out.', 'hero'); DD.FX.particles(o, { kind: 'smoke', count: 10 }); }
    const hp0 = o.hp;
    // the orb's own end: no kill credit for anyone, and the kill's damage stat is taken back (Biz's self-destruct precedent)
    if (A().kill(o, o, { cause: 'other', force: true, text: 'Out!' })) {
      const st = A().statOf(o);
      if (st) st.dmg = Math.max(0, st.dmg - hp0);
    }
  }
  function orbDown(unit) {
    const r = ownerOf(unit), d = peek(r), L = orbLife(unit);
    if (!r || r === unit || !d) return;
    if (!A().simulating) {
      tally(r, L && L.out ? 'orbBurnouts' : 'orbDeaths');
      const o = d.orbs.filter(function (x) { return x.id === unit.id; })[0];
      if (o && o.end === null) o.end = (S() && S().round) || o.born;
    }
    if (L && L.out) return;   // burning out is not being destroyed: no refund, no lament
    if (hasItem(r, PILOT) && !d.refund && active(r)) {
      d.refund = true;
      A().setCooldown(r, 'rae_orb', 0);
      if (!A().simulating) A().log('The Eternal Pilot Light relights: Flaming Orb is ready again.', 'hero');
    }
    if (!A().simulating && active(r)) A().maybeBark(r, 'orb_down', 0.6);
  }

  // ---- status and surface -----------------------------------------------------------------------------------------
  DD.registerStatus({
    id: KINDLED, name: 'Kindled', icon: '🔥', color: FLAME, type: 'debuff', stacking: 'refresh', maxStacks: 1, decay: 'turnEnd',
    defaultTurns: KINDLE_TURNS, showTurns: true,
    desc: function () { return 'Rai\'el\'s fire is on it. If it dies Burning, the fire jumps to the foes next to it.'; },
  });
  // display only (decay never: the orb's own count turns it down at the end of each of his turns, see orbTick)
  DD.registerStatus({
    id: WICK, name: 'Short Wick', icon: '🕯️', color: GOLD, type: 'buff', stacking: 'refresh', maxStacks: 1, decay: 'never',
    defaultTurns: ORB_LIFE, showTurns: true,
    desc: function (st) {
      const n = Math.max(1, (st && st.turns) || 1);
      return 'Rai\'el\'s turns left: ' + n + '. It burns out at the end of the last one.';
    },
  });

  /** Wildfire hurts the other side only (base side: a charmed foe on loan still burns; the orb and heroes never do). */
  function wildFoe(unit) { return !!unit && unit.side !== 'hero'; }
  function wildBurn(unit, tile, n) {
    if (!active(unit) || !wildFoe(unit)) return;
    const sf = tile && tile.surface, data = (sf && sf.data) || {};
    const src = byId(data.owner);
    if (kindle(unit, n === undefined ? Math.max(1, data.burn || 1) : n, active(src) ? src : null)) tally(active(src) ? src : null, 'wildfireBurns');
  }
  DD.registerSurface({
    id: WILD, name: 'Wildfire', color: 'rgba(255,120,30,0.55)', turns: 2,
    hazard: function (unit) { return wildFoe(unit); }, hazardStatus: 'burn', hazardElement: 'fire', hazardDmg: 0,
    desc: 'Foes that enter it catch Burn (Wildfire), and Burn 1 for ending a turn there. Rai\'el\'s side walks through. Water or frost puts it out. Flyers float over it.',
    react: { water: { surface: null }, frost: { surface: null } },
    onEnter: function (unit, tile) { wildBurn(unit, tile); },
    onTurnEnd: function (unit, tile) { wildBurn(unit, tile, 1); },
    draw: drawWildfire,
  });

  // ---- sprites (house style; pure: t for motion, no Math.random; yaw-safe: anchors and circles) -------------------------
  function hash(str) { let h = 7; str = String(str || ''); for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100003; return h; }
  /** The flat Wildfire painter: low flames and drifting embers, seeded by the tile (the renderer clips it to the tile). */
  function drawWildfire(g, sf, t) {
    const tl = g.tile || { x: 0, y: 0 };
    const seed = (tl.x * 7 + tl.y * 13) % 5;
    t = t || 0;
    g.diamond(0, 0, 30, 15, 'rgba(120,28,6,0.38)', null);
    for (let i = 0; i < 5; i++) {
      const k = (i + seed) % 5;
      const bx = -17 + k * 8.5 + (i % 2) * 2.5, by = -3 + ((i * 5 + seed * 3) % 7) - 3;
      const h = 6 + 3 * Math.sin(t * 5 + i * 1.7 + seed) + (i % 3) * 1.5;
      const sway = Math.sin(t * 3.1 + i * 2.3 + seed) * 1.6;
      g.poly([[bx - 3.2, by], [bx + sway, by - h], [bx + 3.2, by]], i % 2 ? '#ff6a1c' : '#ff8d2e', null);
      g.poly([[bx - 1.5, by], [bx + sway * 0.7, by - h * 0.62], [bx + 1.5, by]], GOLD, null);
    }
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.5 + i / 3 + seed * 0.17) % 1;
      g.circle(-9 + i * 9 + Math.sin(t * 2 + i + seed) * 2, -3 - p * 16, 0.8 + (1 - p) * 0.6, 'rgba(255,210,120,' + (0.9 * (1 - p)).toFixed(2) + ')', null);
    }
  }
  const RAE_PAL = { skin: '#e8cfae', hair: '#b9b3a8', cloth: '#3b3a2c', cloth2: '#1f1a14', accent: '#e2631f', eye: '#ffb347',
    metal: '#c9a15b', wood: '#6b4a2b', outline: '#1a120d' };
  /** Overlay: a scorched hem with embers, a burnt match behind the ear, a small flame over the free hand, a wisp of staff smoke. */
  function raelOverlay(g, t, o) {
    if (!g || !g.head) return;
    o = o || {};
    if (num(o.lying) > 0.3 || o.still) return;
    t = t || 0;
    const H = g.head, r = H.r, pose = g.pose, cast = pose === 'cast' || pose === 'attack';
    const ph = (hash(o.unit && o.unit.id) % 628) / 100;
    // (1) the hem: ragged char marks with a few flickering embers (at the feet, so it turns with the view)
    for (let i = 0; i < 5; i++) {
      const x = -8 + i * 4, fl = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.9 + ph);
      g.poly([[x - 1.6, -1], [x, -4.2 - (i % 2) * 1.2], [x + 1.6, -1]], '#1f1a14', null);
      if (fl > 0.55) g.circle(x, -2.6 - fl * 1.4, 0.6 + fl * 0.4, 'rgba(255,150,60,' + (0.5 + fl * 0.4).toFixed(2) + ')', null);
    }
    // (2) the burnt match tucked behind his ear (short, inside the hair line)
    g.line(H.x - r * 0.78, H.y - r * 0.05, H.x - r * 1.04, H.y - r * 0.5, '#c9a15b', 1.1);
    g.circle(H.x - r * 1.05, H.y - r * 0.52, 0.85, '#7a2d08', null);
    // (3) a small flame floating a hand's width over the free hand: three tongues and three orbiting motes
    const h = g.hands && g.hands.back;
    if (h && pose !== 'downed') {
      const k = cast ? 1.5 : 1, fx = h.x, fy = h.y - 4.5 * k;
      g.glow(fx, fy - 1, 4 * k, 'rgba(255,150,50,0.9)', 0.5);
      for (let i = 0; i < 3; i++) {
        const lean = (i - 1) * 1.5 + Math.sin(t * 5 + i * 2 + ph) * 0.7, hh = (3.8 + (i === 1 ? 1.6 : 0) + Math.sin(t * 6 + i) * 0.6) * k;
        g.poly([[fx + (i - 1) * 1.7 - 1.4 * k, fy], [fx + (i - 1) * 1.1 + lean, fy - hh], [fx + (i - 1) * 1.7 + 1.4 * k, fy]], i === 1 ? GOLD : '#ff8d2e', null);
      }
      for (let i = 0; i < 3; i++) {
        const a = t * 2.4 + i * 2.1 + ph;
        g.circle(fx + Math.cos(a) * 4.2 * k, fy - 2 + Math.sin(a) * 1.6 * k, 0.6, GOLD, null);
      }
    }
    // (4) a thin wisp from the staff hand
    const f = g.hands && g.hands.front;
    if (f) {
      for (let i = 0; i < 3; i++) {
        const p = (t * 0.45 + i / 3) % 1;
        g.circle(f.x + Math.sin(t * 1.7 + i * 2) * 1.2, f.y - 11 - p * 9, 0.9 + p * 1.2, 'rgba(141,138,132,' + (0.5 * (1 - p)).toFixed(2) + ')', null);
      }
    }
  }
  const RAE_SPRITE = {
    base: 'humanoid', scale: 1, build: 'slim', outfit: 'robe', palette: RAE_PAL,
    head: { size: 1, ears: 'elf', hair: 'long', beard: 'none', hat: 'none', face: 'none', eyes: 'glow', mouth: 'smile' },
    mainhand: 'staff', offhand: 'none', extras: ['sash'], aura: { kind: 'smoke', color: ASH }, overlay: raelOverlay,
  };
  /** The orb: a radially symmetric little sun (identical at every yaw): floor glow, body, core, six tongues, three embers. */
  function drawOrb(g, t) {
    t = t || 0;
    const pose = g && g.pose;
    if (pose === 'downed') {
      g.circle(0, -9, 5.5, '#4a2a1c', '#2a140c');
      g.circle(0, -9, 2.4, '#7a3a1c', null);
      return;
    }
    const k = pose === 'attack' ? 1.25 : 1, hit = pose === 'hurt';
    g.glow(0, -22, 16 * k, 'rgba(255,150,50,0.9)', 0.55);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + t * 1.2, w = 0.24;
      const tip = (16 + Math.sin(t * 5 + i * 1.7) * 1.6) * k, base = 9 * k;
      g.poly([[Math.cos(a - w) * base, -22 + Math.sin(a - w) * base], [Math.cos(a) * tip, -22 + Math.sin(a) * tip], [Math.cos(a + w) * base, -22 + Math.sin(a + w) * base]],
        i % 2 ? '#ff7a1f' : '#ffa12e', null);
    }
    g.circle(0, -22, 10 * k, hit ? '#ffffff' : '#ff9a2e', '#7a2d08');
    g.circle(0, -22, 6.4 * k, hit ? '#ffffff' : GOLD, null);
    g.circle(0, -22, 3 * k, '#fff4d0', null);
    for (let i = 0; i < 3; i++) {
      const a = -t * 2.2 + i * 2.094;
      g.circle(Math.cos(a) * 14 * k, -22 + Math.sin(a) * 14 * k, 1.1, GOLD, null);
    }
  }
  const ORB_SPRITE = {
    base: 'custom', scale: 0.9, height: 28, width: 28, headY: -22, hover: 14,
    palette: { skin: '#ff9a2e', accent: GOLD, outline: '#7a2d08' },
    bounds: { l: -18, r: 18, t: -38, b: 6 }, portrait: { x: 0, y: -22, r: 14 }, draw: drawOrb,
  };

  // ---- skills -----------------------------------------------------------------------------------------------------
  function skill(def) { def.owner = def.owner || HERO; return DD.registerSkill(def); }
  function foesNear(who, pos, r) {
    const s = S();
    return s && s.units ? s.units.filter(function (x) { return active(x) && x.kind && hostile(who, x) && dist(x, pos) <= r; }) : [];
  }
  function flame(from, to, color) { DD.FX.projectile(from, to, { kind: 'bolt', color: color || '#ffb347' }); }

  // basic
  skill({
    id: 'rae_basic', name: 'Strike a Match', icon: '🔥', kind: 'attack', tags: ['ranged', 'fire'], ap: 1, cooldown: 0,
    levels: [{ dmg: 3, burn: 1 }],
    target: { type: 'unit', range: [1, 4], filter: 'enemy', los: true },
    desc: function (L, user) { return 'Deal ' + L.dmg + ' fire damage to a foe within ' + reach(user, 'rae_basic', 4) + ' and Burn it ' + L.burn + '.'; },
    flavor: 'He carries a whole box. He has never once used one on a candle.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      guarded(u, function () {
        flame(u, f);
        DD.FX.particles(f, { kind: 'fire', count: 6 });
        fireHit(u, f, ctx.L.dmg, ctx.skill);
        if (active(f)) kindle(f, ctx.L.burn, u);
      });
    },
  });

  // Flaming Orb: the conjure
  function orbProblem(user) { return orbOf(user) ? 'The orb is already out. Steer it.' : true; }
  skill({
    id: 'rae_orb', name: 'Flaming Orb', icon: '🔆', kind: 'summon', tags: ['summon', 'fire', 'sphere'], ap: 2,
    cooldown: function (L) { return L.cd; },
    levels: [{ hp: ORB_HP[0], sc: SCORCH_LV[0].dmg, cd: 3 }, { hp: ORB_HP[1], sc: SCORCH_LV[1].dmg, cd: 3 }, { hp: ORB_HP[2], sc: SCORCH_LV[2].dmg, scb: SCORCH_LV[2].burn, cd: 2 }],
    target: { type: 'tile', range: [1, 4], los: false, filter: 'empty',
      canTarget: function (ctx) {
        const p = ctx.target;
        return p && G().isFree(p.x, p.y, FLY) && !G().isDrop(p.x, p.y) ? true : 'No room for an orb there.';
      } },
    canUse: function (ctx) { return orbProblem(ctx.user); },
    desc: function (L, user) {
      return 'Conjure a Flaming Orb (' + L.hp + ' HP, Scorch ' + L.sc + (L.scb ? ' and Burn ' + L.scb : '') + ') on a free tile within ' +
        reach(user, 'rae_orb', 4) + '. It flies, acts on your turn from the next one, burns out after ' + ORB_LIFE + ' of your turns, and only one can be out. Click it or press Tab to steer it.';
    },
    flavor: 'A small sun, on loan from the part of the forest that was on fire anyway.',
    forgetWarning: 'The little sun lives in here. Without it Rai\'el is a druid with a match.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u || !ctx.target || orbOf(u)) return;
      const orb = A().summon(u, ORB, ctx.target.x, ctx.target.y, { level: ctx.level, hpMult: ctx.L.hp / 10, name: 'Flaming Orb' });
      if (!orb) return;
      (orb.data || (orb.data = {})).raeOrb = { left: ORB_LIFE, fresh: true, out: false };
      wick(orb, ORB_LIFE);
      if (A().simulating) return;
      const d = peek(u);
      if (d) {
        d.orbs.push({ id: orb.id, born: (S() && S().round) || 0, end: null });
        tally(u, 'conjures');
        if (!d.st.firstConjureRound) d.st.firstConjureRound = (S() && S().round) || 1;
      }
      DD.FX.particles(orb, { kind: 'fire', count: 14 });
      if (!moment(u, 'orb')) A().maybeBark(u, 'orb', 0.6);
    },
    // a crowd the orb can reach in two turns, not already in its face; into an empty room it is pointless (the +8 AutoPlay
    // adds for any summon cancels). Dec 2 tune: a bonus for a tile within 4 of foes was tried and dropped (the warming orb died first)
    aiScore: function (ctx) {
      if (!ctx || !ctx.target || !ctx.user) return 0;
      const near = Math.min(3, foesNear(ctx.user, ctx.target, ORB_SIGHT).length);
      return near ? 2 * near - 3 * foesNear(ctx.user, ctx.target, 1).length : -8;
    },
  });

  skill({
    id: 'rae_stick', name: 'Flaming Stick', icon: '🪵', kind: 'spell', tags: ['ranged', 'fire'], ap: 2, cooldown: 1,
    levels: [{ dmg: 7, burn: 1 }, { dmg: 9, burn: 1 }, { dmg: 11, burn: 2 }],
    target: { type: 'unit', range: [1, 5], filter: 'enemy', los: true },
    desc: function (L, user) { return 'Hurl a burning stick at a foe within ' + reach(user, 'rae_stick', 5) + ': ' + L.dmg + ' fire damage and Burn ' + L.burn + '.'; },
    flavor: 'The classic. Somebody has been waiting a long time for someone to throw it.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      guarded(u, function () {
        DD.FX.projectile(u, f, { kind: 'bolt', color: '#ff9a2e', arc: true });
        DD.FX.particles(f, { kind: 'fire', count: 8 });
        fireHit(u, f, ctx.L.dmg, ctx.skill);
        if (active(f)) kindle(f, ctx.L.burn, u);
      });
    },
  });

  skill({
    id: 'rae_wildfire', name: 'Wildfire', icon: '🌋', kind: 'spell', tags: ['fire', 'surface', 'aoe'], ap: 2, cooldown: 2,
    levels: [{ burn: 2, turns: 2 }, { burn: 2, turns: 3 }, { burn: 3, turns: 3 }],
    target: { type: 'tile', range: [1, 4], los: false, filter: 'any' },
    area: { shape: 'custom', fn: wildfireTiles },
    desc: function (L, user) {
      return 'Set a plus-shaped patch ablaze within ' + reach(user, 'rae_wildfire', 4) + '; tiles that already burn spread it 1 tile further. Foes there gain Burn ' +
        L.burn + ' and foes only are hurt: allies walk through. Oil, brambles and webs in it burn as real fire, which spreads along the whole slick and burns allies too. Lasts ' + L.turns + ' rounds.';
    },
    flavor: 'Nature\'s reset button, but local. Only the foes get reset.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u || !ctx.target) return;
      guarded(u, function () {
        DD.FX.projectile(u, ctx.target, { kind: 'fireball', color: FLAME, arc: true });
        ctx.tiles.forEach(function (p, i) {
          lightTile(p.x, p.y, ctx.L.turns, ctx.L.burn, u);
          DD.FX.tile(p.x, p.y, 'glow', { color: FLAME, parallel: i > 0 });
        });
        ctx.foes.forEach(function (f) { if (active(f)) { if (kindle(f, ctx.L.burn, u)) tally(u, 'wildfireBurns'); } });
        if (!moment(u, 'fire')) A().maybeBark(u, 'wildfire', 0.4);
      });
    },
    // Dec 2 tune (AI only): the foes in the patch, and a little for each foe right beside it (where foes will stand next)
    aiScore: function (ctx) {
      if (!ctx || !ctx.foes || !ctx.tiles) return 0;
      const inside = {};
      ctx.tiles.forEach(function (p) { inside[p.x + ',' + p.y] = 1; });
      const edge = foesNear(ctx.user, ctx.target || ctx.user, 3).filter(function (f) {
        return !inside[f.x + ',' + f.y] && ORTH.some(function (d) { return inside[(f.x + d.x) + ',' + (f.y + d.y)]; });
      }).length;
      return ctx.foes.length * 3 + edge;
    },
  });

  function burningProblem(ctx) { return ctx.targetUnit && burnOf(ctx.targetUnit) > 0 ? true : 'It isn\'t burning. Light it first.'; }
  skill({
    id: 'rae_flashover', name: 'Flashover', icon: '💥', kind: 'spell', tags: ['ranged', 'fire', 'combo'], ap: 1, cooldown: 2,
    levels: [{ per: 2, cap: 8, adj: 1 }, { per: 3, cap: 12, adj: 1 }, { per: 3, cap: 12, adj: 2 }],
    target: { type: 'unit', range: [1, 4], filter: 'enemy', los: true, canTarget: burningProblem },
    desc: function (L, user) {
      return 'Detonate a Burning foe within ' + reach(user, 'rae_flashover', 4) + ': ' + L.per + ' fire damage per Burn stack (at most ' + L.cap +
        '), its Burn ends, and foes next to it gain Burn ' + L.adj + '.';
    },
    flavor: 'In fire safety, "flashover" is when everything flammable in a room ignites at once. In Rai\'el\'s, it is Thursday.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      guarded(u, function () {
        const n = burnOf(f), at = { x: f.x, y: f.y };
        DD.FX.projectile(u, f, { kind: 'bolt', color: '#ffd34d' });
        DD.FX.explosion(f, { radius: 1, color: FLAME });
        fireHit(u, f, Math.min(ctx.L.cap, ctx.L.per * n), ctx.skill);
        if (active(f)) A().removeStatus(f, 'burn', { silent: true });
        ringFoes(u, at, f).forEach(function (g) { if (active(g)) kindle(g, ctx.L.adj, u); });
      });
    },
    aiScore: function (ctx) { return ctx && ctx.targetUnit ? 1.5 * ringFoes(ctx.user, ctx.targetUnit, ctx.targetUnit).length : 0; },
  });

  skill({
    id: 'rae_fan', name: 'Fan the Flames', icon: '🪭', kind: 'utility', tags: ['ranged', 'fire'], ap: 1, cooldown: 2,
    levels: [{ cap: 2 }, { cap: 3 }, { cap: 4 }],
    target: { type: 'unit', range: [1, 4], filter: 'enemy', los: true, canTarget: burningProblem },
    desc: function (L, user) { return 'A Burning foe within ' + reach(user, 'rae_fan', 4) + ' gains as many Burn stacks as it has, at most ' + L.cap + '.'; },
    flavor: 'He blows on it gently. The way you do with a baby bird. Or a hay barn.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      guarded(u, function () {
        DD.FX.particles(f, { kind: 'fire', count: 10 });
        kindle(f, Math.min(ctx.L.cap, burnOf(f)), u);
      });
    },
    aiScore: function (ctx) { return ctx && ctx.targetUnit ? Math.min(ctx.L.cap, burnOf(ctx.targetUnit)) * 1.5 : 0; },
  });

  // Backdraft and Heat Haze read his orb's tiles
  /**
   * Push a foe with the engine's bump switched off, then pay the bump ourselves from what the push really hit: a collision
   * with an ALLY (anything of his side, a corgi, a robot, the orb) costs nobody anything; a foe, an object or a wall keeps
   * the engine's 3 damage (the preview shows it). Deciding after the push, not before, so no slide, hook or footprint can
   * route the damage into an ally (the 30-seed Ellaria sim found 8 fights of it with a pre-scan of the path).
   */
  function pushAway(u, f, dir, n) {
    const res = A().push(u, f, dir, n, { bump: 0 });
    if (!res || !res.blockedBy || !active(f)) return res;
    const hit = res.hitUnit;
    if (hit && !hostile(u, hit)) return res;
    if (res.blockedBy !== 'unit' && res.blockedBy !== 'object' && res.blockedBy !== 'wall' && res.blockedBy !== 'edge' && res.blockedBy !== 'height') return res;
    DD.FX.text(f, 'BONK!', { color: '#ffe08a', size: 16 });
    A().damage(u, f, BUMP, { cause: 'bump', tags: ['bump'] });
    if (hit && active(hit)) A().damage(u, hit, BUMP, { cause: 'bump', tags: ['bump'] });
    // the object a foe is pushed into is not hit (Dec 2 tune: a brazier broken by the bump splashed real fire on an ally
    // beside it, allyHarm in 1 fight in 100; his pushes never set off the world's fire, only Wildfire's own lighting does)
    return res;
  }
  function orbRing(ctx) {
    const u = ctx && ctx.user, orb = u ? orbOf(u, ctx.state) : null;
    return orb ? RING.map(function (d) { return { x: orb.x + d.x, y: orb.y + d.y }; }) : [];
  }
  function hazeTiles(ctx) {
    const u = ctx && ctx.user, orb = u ? orbOf(u, ctx.state) : null;
    return orb ? G().shape('circle', { x: orb.x, y: orb.y }, null, (ctx.L && ctx.L.r) || 1, null) : [];
  }
  function resetTiles(ctx) {
    const u = ctx && ctx.user;
    if (!u) return [];
    const c = orbOf(u, ctx.state) || u;
    return G().shape('circle', { x: c.x, y: c.y }, null, 3, null);
  }
  skill({
    id: 'rae_backdraft', name: 'Backdraft', icon: '🚪', kind: 'attack', tags: ['aoe', 'fire', 'push', 'sphere'], ap: 1, cooldown: 3,
    levels: [{ dmg: 3, push: 1 }, { dmg: 4, push: 1 }, { dmg: 5, push: 2 }],
    target: { type: 'self' }, area: { shape: 'custom', fn: orbRing },
    canUse: function (ctx) { return orbOf(ctx.user, ctx.state) ? true : 'No orb out. Nothing to open the door on.'; },
    desc: function (L) {
      return 'Foes next to the orb take ' + L.dmg + ' fire damage and are pushed ' + L.push + (L.push === 1 ? ' tile' : ' tiles') + ' away from it.';
    },
    flavor: 'Opening a door at the wrong time, on purpose.',
    execute: function (ctx) {
      const u = ctx.user, orb = orbOf(u);
      if (!u || !orb) return;
      guarded(u, function () {
        DD.FX.explosion(orb, { radius: 1, color: FLAME });
        DD.FX.shake(5, 250);
        const foes = ctx.foes.slice();
        foes.forEach(function (f) { if (active(f)) { DD.FX.particles(f, { kind: 'fire', count: 6 }); fireHit(u, f, ctx.L.dmg, ctx.skill); } });
        foes.sort(function (a, b) { return dist(b, orb) - dist(a, orb) || byPos(a, b); }).forEach(function (f) {
          if (!active(f)) return;
          const dir = U.dirTo(orb, f);
          if (dir.x || dir.y) pushAway(u, f, dir, ctx.L.push);
        });
      });
    },
    aiScore: function (ctx) {
      const orb = ctx && ctx.user ? orbOf(ctx.user, ctx.state) : null;
      if (!orb || !ctx.foes) return 0;
      let v = ctx.foes.length * 2;
      ctx.foes.forEach(function (f) {
        const d = U.dirTo(orb, f);
        if ((d.x || d.y) && G().hazardAt(f.x + d.x, f.y + d.y, f)) v += 3;
      });
      return v;
    },
  });

  skill({
    id: 'rae_cinder_step', name: 'Cinder Step', icon: '👣', kind: 'utility', tags: ['fire', 'teleport'], ap: 1, cooldown: 2,
    levels: [{ turns: 2, range: 4 }, { turns: 2, range: 5 }, { turns: 3, range: 5, block: 3 }],
    target: { type: 'tile', range: function (L) { return [1, L.range]; }, los: false, filter: 'empty',
      canTarget: function (ctx) {
        const p = ctx.target;
        return p && G().isFree(p.x, p.y, ctx.user) && !G().isDrop(p.x, p.y) ? true : 'No room to land there.';
      } },
    desc: function (L, user) {
      return 'Vanish in a puff of ash and reappear on a free tile within ' + reach(user, 'rae_cinder_step', L.range) + '; a Wildfire (Burn 2) burns where you stood (plain ground only) for ' +
        L.turns + ' rounds' + (L.block ? ' and you gain ' + L.block + ' Block.' : '.');
    },
    flavor: 'He leaves in a tidy puff of ash. The ash is, for once, not a foe.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u || !ctx.target) return;
      guarded(u, function () {
        const from = { x: u.x, y: u.y };
        DD.FX.particles(from, { kind: 'smoke', count: 12 });
        if (!A().teleport(u, ctx.target.x, ctx.target.y)) return;
        lightTile(from.x, from.y, ctx.L.turns, 2, u, true);
        if (ctx.L.block) A().addBlock(u, ctx.L.block);
        if (!A().simulating) A().log(u.name + ' steps out in a puff of ash.', 'hero');
        moment(u, 'fire');
      });
    },
    aiScore: function (ctx) {
      if (!ctx || !ctx.user || !ctx.target) return 0;
      let v = foesNear(ctx.user, ctx.user, 2).length ? 4 : 0;
      if (foesNear(ctx.user, ctx.target, 5).filter(function (f) { return G().los(ctx.target, f); }).length >= 2) v += 2;
      return v;
    },
  });

  skill({
    id: 'rae_potato', name: 'Hot Potato', icon: '🥔', kind: 'spell', tags: ['ranged', 'fire', 'chain'], ap: 2, cooldown: 1,
    levels: [{ dmg: 5, hop: 4 }, { dmg: 6, hop: 5 }, { dmg: 7, hop: 6 }],
    target: { type: 'unit', range: [1, 4], filter: 'enemy', los: true },
    desc: function (L, user) {
      return 'Deal ' + L.dmg + ' fire damage to a foe within ' + reach(user, 'rae_potato', 4) + ', then ' + L.hop + ' to the nearest other foe within 2 of it.';
    },
    flavor: 'Catch! No, it is not a ball. Drop it. DROP it.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!u || !active(f)) return;
      guarded(u, function () {
        const at = { x: f.x, y: f.y };
        flame(u, f, '#ff9a2e');
        fireHit(u, f, ctx.L.dmg, ctx.skill);
        const next = foesNear(u, at, 2).filter(function (x) { return x !== f; })
          .sort(function (a, b) { return dist(a, at) - dist(b, at) || byPos(a, b); })[0];
        if (!next) return;
        flame(at, next, '#ff9a2e');
        fireHit(u, next, ctx.L.hop, ctx.skill);
      });
    },
    aiScore: function (ctx) {
      return ctx && ctx.targetUnit && foesNear(ctx.user, ctx.targetUnit, 2).filter(function (x) { return x !== ctx.targetUnit; }).length ? 2 : 0;
    },
  });

  skill({
    id: 'rae_haze', name: 'Heat Haze', icon: '♨️', kind: 'spell', tags: ['aoe', 'sphere', 'weak'], ap: 1, cooldown: 2,
    levels: [{ r: 1, turns: 1 }, { r: 2, turns: 1 }, { r: 2, turns: 2 }],
    target: { type: 'self' }, area: { shape: 'custom', fn: hazeTiles },
    canUse: function (ctx) { return orbOf(ctx.user, ctx.state) ? true : 'Needs the little sun.'; },
    desc: function (L) {
      return 'Foes within ' + L.r + ' of your orb (counted in steps, no diagonals) are Weakened (25% less damage) for ' + L.turns + (L.turns === 1 ? ' turn.' : ' turns.');
    },
    flavor: 'The air above the orb wobbles. Foes feel faintly like Tuesday.',
    execute: function (ctx) {
      const u = ctx.user, orb = orbOf(u);
      if (!u || !orb) return;
      DD.FX.particles(orb, { kind: 'smoke', count: 12 });
      ctx.foes.forEach(function (f) { if (active(f)) A().addStatus(f, 'weak', { turns: ctx.L.turns }, u); });
    },
    aiScore: function (ctx) { return ctx && ctx.foes && ctx.foes.length >= 2 ? ctx.foes.length * 2 : 0; },
  });

  skill({
    id: 'rae_signature', name: 'Nature\'s Reset Button', icon: '🔴', kind: 'attack', tags: ['signature', 'fire', 'aoe'], ap: 2, cooldown: 0, hype: 100,
    levels: [{ dmg: 10, burn: 2, turns: 2 }],
    target: { type: 'self' }, area: { shape: 'custom', fn: resetTiles },
    desc: function (L) {
      return 'Every foe within 3 of your orb (of you, with no orb out) takes ' + L.dmg + ' fire damage and Burn ' + L.burn +
        '; that ground burns as Wildfire (Burn ' + L.burn + ') for ' + L.turns + ' rounds, on plain ground only (oil, brambles and webs are left alone). Foes only.';
    },
    flavor: 'Press once. Regrow later. Please call it a controlled burn.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!u) return;
      guarded(u, function () {
        const c = orbOf(u) || u;
        if (!A().simulating) {
          DD.FX.banner('NATURE\'S RESET BUTTON', { sub: 'Press once. Regrow later.', color: FLAME, ms: 900 });
          DD.FX.explosion(c, { radius: 3, color: FLAME });
          DD.FX.shake(9, 450);
        }
        ctx.tiles.forEach(function (p) { lightTile(p.x, p.y, ctx.L.turns, ctx.L.burn, u, true); });
        ctx.foes.forEach(function (f) {
          if (!active(f)) return;
          fireHit(u, f, ctx.L.dmg, ctx.skill);
          if (active(f)) kindle(f, ctx.L.burn, u);
        });
        if (!moment(u, 'sig')) A().maybeBark(u, 'signature', 1);
      });
    },
  });

  // the orb's one skill: Scorch (owner 'summon'; once a turn by its own gate, a cooldown of 1 would make it every other turn)
  skill({
    id: 'rae_scorch', name: 'Scorch', owner: 'summon', icon: '☀️', kind: 'attack', tags: ['aoe', 'fire'], ap: 1, cooldown: 0,
    levels: SCORCH_LV,
    target: { type: 'self' }, area: { shape: 'square', size: 1 },
    canUse: function (ctx) { return ctx.slot && ctx.slot.usedThisTurn ? 'Already scorched this turn.' : true; },
    desc: function (L) { return 'Every foe next to this orb takes ' + L.dmg + ' fire damage' + (L.burn ? ' and Burn ' + L.burn : '') + '. Allies are never hurt.'; },
    flavor: 'It does not aim. It simply is, loudly, next to you.',
    execute: function (ctx) {
      const orb = ctx.user, r = ownerOf(orb);
      if (!orb || !r) return;
      const run = function () {
        if (!A().simulating) { DD.FX.explosion(orb, { radius: 1, color: FLAME }); DD.FX.particles(orb, { kind: 'fire', count: 8 }); }
        let hits = 0, total = 0;
        ctx.foes.forEach(function (f) {
          if (!active(f)) return;
          total += fireHit(orb, f, ctx.L.dmg, ctx.skill);
          hits++;
          if (ctx.L.burn && active(f)) kindle(f, ctx.L.burn, r);
        });
        tally(r, 'scorchUses');
        tally(r, 'scorchHits', hits);
        tally(r, 'scorchDmg', total);
        A().maybeBark(orb, 'attack', 0.3);
        // v3.7 lift: he toasts one on the orb. Marshmallow Break's own gate (once a round, active, self only) decides
        if (hits > 0) marshmallow(r);
      };
      if (peek(r)) guarded(r, run); else run();
    },
    // worth the dive: a little for one foe, more for a crowd (h23: the addendum priced one foe at 0, and the sim saw 0.9 Scorches a fight)
    aiScore: function (ctx) { const n = ctx && ctx.foes ? ctx.foes.length : 0; return n ? SCORCH_BASE * n + SCORCH_EXTRA * (n - 1) : 0; },
  });

  // ---- the orb ----------------------------------------------------------------------------------------------------
  DD.registerSummon({
    id: ORB, name: 'Flaming Orb', hp: 10, mov: 3, ap: 2, armor: 0,
    tags: ['elemental', 'fire', 'sphere'], flags: { flying: true, noProvoke: true }, resist: { fire: 0 }, pronoun: 'it',
    sprite: ORB_SPRITE,
    skills: ['rae_scorch'],
    hooks: { onDeath: orbDown, onTurnEnd: orbTick },
    barks: {
      spawn: ['*fwoomp*', '*a small, round, warm opinion*', '*crackles, waiting*'],
      attack: ['*FWOOSH*', '*crackle crackle*'],
      hurt: ['*sputter*', '*flicker*'],
      death: ['*pff*', '*goes out, a little embarrassed*'],
    },
    desc: 'Rai\'el\'s Flaming Orb: a small sun on a leash made of etiquette. Flies 3, acts on Rai\'el\'s turn from the turn after it is conjured, never provokes, ' +
      'fire-proof. ' + ORB_HP[0] + ', ' + ORB_HP[1] + ' or ' + ORB_HP[2] + ' HP by the level of Flaming Orb. Burns out after ' + ORB_LIFE + ' of Rai\'el\'s turns (Short Wick counts them down).',
  });

  // ---- items ------------------------------------------------------------------------------------------------------
  DD.registerItem({
    id: PILOT, name: 'The Eternal Pilot Light', slot: 'weapon', rarity: 'legendary', icon: '🔥', hero: HERO, stats: { dmg: 0.1 },
    desc: '+10% damage. Once a fight, when your Flaming Orb is destroyed (not when it burns out), Flaming Orb is ready to conjure again at once.',
    flavor: 'It has burned since before the forest. It would like a word with the forest.',
    hooks: {},   // the orb's onDeath reads it
  });
  DD.registerItem({
    id: ROBE, name: 'Flame-Retardant Robe (Allegedly)', slot: 'armor', rarity: 'rare', icon: '🧥', hero: HERO, stats: { hp: 4, armor: 1 },
    desc: '+4 max HP, +1 armor.',
    flavor: 'The label says flame-retardant. The label has been wrong before.',
  });
  DD.registerItem({
    id: MARSH, name: 'Marshmallow on a Stick', slot: 'trinket', rarity: 'rare', icon: '🍡', hero: HERO, stats: {},
    desc: 'Marshmallow Break heals 5 HP instead of 3.',
    flavor: 'A s\'more, if you are patient. He is. The marshmallow is not.',
    hooks: {},   // marshHeal reads it (tests/sim/sim.js WORN['lift:rael'])
  });

  // ---- the hero ---------------------------------------------------------------------------------------------------
  DD.registerHero({
    id: HERO, name: NAME, epithet: 'the Controlled', race: 'Elf', cls: 'Wildfire Druid',
    role: 'Ranged fire · steers an orb · wildfire', complexity: 2,
    blurb: 'An elven druid who has watched forests burn and grow back for centuries and calls fire a form of gardening. ' +
      'He lobs flames from a distance, steers a flaming orb around the battlefield and insists, every time, that it is a ' +
      'controlled burn. He is also Pebbles\'s master. The dog disputes the wording.',
    color: EMBER, unlock: null, pronoun: 'he',
    stats: { hp: 26, ap: 3, mov: 4, armor: 0, init: 0 }, growth: { hp: 4 }, flags: {}, resist: {},   // v3.7 lift: hp 24 -> 26
    sprite: RAE_SPRITE,
    basic: 'rae_basic', signature: 'rae_signature',
    passive: PASSIVE,
    startingSkills: ['rae_orb', 'rae_stick'],
    skillPool: ['rae_orb', 'rae_stick', 'rae_wildfire', 'rae_flashover', 'rae_fan', 'rae_backdraft', 'rae_cinder_step', 'rae_potato', 'rae_haze'],
    summons: [ORB],
    barks: {
      select: ['Rai\'el. Druid. Yes, I know. It\'s a controlled burn.', 'Where is the fire? Ah. Good. There it is.', 'Nature has asked me to help. Again.',
        'I brought matches. And a bucket. Mostly matches.', 'Fire is only a forest, finished early.'],
      start: ['Everyone stay calm. This is a controlled burn.', 'Stand back. Further. That\'s fine. Probably.', 'The forest renews itself. So can this room.',
        'I have a permit. It\'s in the fire. Sorry.', 'Stay on the stone. Everything else is fuel.'],
      swap: ['{ally}, mind the hem. It\'s smouldering.', 'After you, {ally}. Keep the sparks off me.', 'Shuffle, {ally}. I\'ll do the burning from here.'],
      move: ['Walking. No running. Running spreads it.', 'Mind the embers.', '*sandals, slightly on fire*', 'Carefully. The grass is nervous.', 'Onward. Away from anything dry.'],
      kill: ['Ashes to ashes. Compost to compost.', 'It will make excellent soil.', 'Nature\'s reset button, applied locally.', 'Burnt. Not unkindly.',
        'Fire does the talking. I only strike the match.'],
      hurt: ['Ow. Singed. I\'ve been worse.', 'My robe! It\'s the good robe!', 'That hurt. In a nature-is-cruel way.', 'Ow. That one wasn\'t on the schedule.',
        'Fire I understand. This, less so.'],
      lowhp: ['Perhaps I should stop being the interesting one.', 'A little less brave. A little more behind someone.', 'My ash is getting thin. Healer? Anyone?',
        'Centuries of fire. And this is what gets me.', 'If I fall, please don\'t water me.'],
      downed: ['Tell the forest I tried to leave it alone.', 'Ashes... to... ashes...', 'Plant something where I fell. Not near the fire.',
        'Not like this. This was not a controlled burn.', '*falls over, smoulders politely*'],
      revive: ['Rekindled. Thank you. Mind the sparks.', 'Back. Slightly crispy. Standard.', 'Ah. The fire remembers me.', 'Up again. The forest always grows back.',
        'Thank you. I owe you a campfire.'],
      ally_down: ['No, no. Up, please. The whole forest is still ahead.', 'Hold on. I\'ll keep you warm.', 'Get up. I can\'t do eulogies. I\'d light the chapel.',
        'Someone help them. I\'ll burn whoever did it. Politely.', 'Up, please. Up. I have the fire; you rest.'],
      levelup: ['Hotter. And, I promise, more controlled.', 'Another century, another spell.', 'I\'ve learned something new. It burns.',
        'A larger fire, for smaller, more responsible reasons.', 'Level up. The robe feels warmer.'],
      victory: ['A fine burn. Let it cool a while.', 'Everything old makes room for the new. Mostly ash.', 'There. The soil will be lovely.',
        'Nobody touch anything. It\'s still hot.', 'Not a single tree harmed. Today.'],
      idle: ['Fire is not destruction. It is a very forceful rewrite.', 'Tea? I can boil it from here. No kettle.', 'Elves do not rush. Fire does. I split the difference.',
        'Nobody has set the curtains on fire. Suspicious.', 'Ellaria does compost better. She gets the credit.', 'Has anyone seen my staff? Ah. The burning one.'],
      signature: ['NATURE\'S RESET BUTTON. Stand clear.', 'It\'s a controlled burn. Technically.', 'Everything old makes room for the new!',
        'Burn, little forest. Grow back better.', 'Please enjoy this responsibly.'],
      orb: ['Come out, little sun.', 'Wake up, ember. Work to do.', 'Orb. Be gentle. No. Be burny.', 'It\'s still warming up. Give it a turn.', 'Rolling it in. Mind your shins.'],
      orb_down: ['Oh, the orb! It was only a baby.', 'Out like a light. Literally.', 'It will be missed. Mostly by the foes it hadn\'t met.'],
      wildfire: ['Let it spread. Politely.', 'Nature does the rest.', 'Sparks are just seeds, really.'],
      spread: ['And so the fire finds a friend.', 'Burning is contagious. As intended.', 'See? It does the rest itself.'],
      marshmallow: ['A toasted marshmallow. Fire\'s finest harvest.', 'Sweet. Fire\'s one good idea.', 'Snack break. Briefly.'],
      quest_given: ['A job? I can burn something on a schedule.', 'A deadline. I do prefer a fuse.', 'Fine. Is it flammable?'],
      quest_done: ['Done. Mostly on fire.', 'Delivered. In a manner of speaking.', 'There. Now, about my seal.'],
    },
  });

  // ---- loading-screen tips ----------------------------------------------------------------------------------------
  DD.registerNarration('tips', [
    'Rai\'el\'s Flaming Orb acts on his turn: move it up to 3 tiles, then Scorch every foe beside it.',
    'Wildfire burns only foes. Allies, the orb and Rai\'el walk straight through it.',
    'The Flaming Orb is fire-proof, not foe-proof. Keep it moving, or conjure another.',
  ]);

  // ---- the sim's window (D18): per-fight counters, pure and JSON-safe ----------------------------------------------------
  /** Kit counters for the fight `cs` (DD.Combat.state read after it ended); null without him. */
  function stats(cs) {
    cs = cs || S();
    const r = cs && cs.units ? cs.units.filter(isRael)[0] : null;
    const d = peek(r);
    if (!d || !d.st) return null;
    const out = {};
    Object.keys(d.st).forEach(function (k) { out[k] = num(d.st[k]); });
    const now = (cs && cs.round) || 0;
    out.orbRoundsAlive = d.orbs.reduce(function (n, o) { return n + Math.max(0, (o.end === null ? now : o.end) - o.born); }, 0);
    return out;
  }

  // ---- test / debug API ------------------------------------------------------------------------------------------------
  DD.Rael = {
    HERO: HERO, ORB: ORB, WILD: WILD, KINDLED: KINDLED, ORB_LIFE: ORB_LIFE, WICK: WICK, orbTick: orbTick,
    JUMP_BURN: JUMP_BURN, MARSH_HEAL: MARSH_HEAL, MARSH_HEAL_ITEM: MARSH_HEAL_ITEM, WILD_CAP: WILD_CAP,
    PEB: PEB, PEB_CHANCE: PEB_CHANCE, setCosmetic: setCosmetic, stats: stats, PASSIVE: PASSIVE, RAE_SPRITE: RAE_SPRITE, ORB_SPRITE: ORB_SPRITE,
    orbOf: orbOf, kindle: kindle, wildfireTiles: wildfireTiles, lightTile: lightTile, passiveDesc: passiveDesc, marshmallow: marshmallow, burnJump: burnJump,
    moment: moment, exchange: exchange, pebblesOf: pebblesOf, peek: peek, ringFoes: ringFoes,
    painters: { raelOverlay: raelOverlay, drawOrb: drawOrb, drawWildfire: drawWildfire },
  };
})();
