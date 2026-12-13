/* Dungeons and Degenerates — js/data/heroes/priscilla.js
 * Priscilla the Fetching, Goblin, Wizard (Apprentice) (she/her; h21, the 21st hero; available from the start). Spec:
 * .tmp/h21/addendum-priscilla.md (the shared quest piece: .tmp/h21/addendum-quests.md). The user (Nov 19): a female
 * goblin wizard; every encounter her master hands her a "sidequest" to collect certain things (corpses of enemies, etc
 * etc), and she gets a buff on completing it. Her master is someone else (not Master Dorkhai): absent, never named.
 *   The sidequest: her passive's onCombatStart draws ONE errand a fight (one state.rng call; Floor Samples' kind places
 *   its three chalk Xs with three more) and starts it as a record of the ONE quest piece, DD.Quests (source 'sidequest',
 *   giverId null). Her 15 kinds (the 14 errands + pri_q_blank, the blank note) register at load with core's
 *   DD.registerQuestKind; the piece's rule hands them every death, hit, turn and skill use, and runs the fight-end pass
 *   (her victory lap and "See me." live in the kinds' onFightEnd). The one verb: wanted specimens (pri_specimen, her
 *   object) drop where qualifying foes die, objects break, the chalk Xs lie or chunks fall off the boss; she bags every
 *   one on or next to her (each tile she enters, her turn start, the moment one lands in reach), her own qualifying kill
 *   bags on the spot, and Mage Hand-Me-Down fetches at range.
 *   Done: the Gold Star (pri_gold_star, quest: 'reward'; +1 AP now or banked, +1 AP at each later turn start; dispellable,
 *   wiped by a down) and the biscuit, her ONE conditional heal (D9): DD.Act.heal(u, u, 6 + level (+3 with the Robe With
 *   a Biscuit Pocket), { via: 'lift:priscilla' }) behind an active() check, once, only on completion. Never a button, an
 *   HP threshold, a revive or a combat-start shield; never another unit; never on a death (Betty's leftovers stay his).
 *   The three text rules: "master" is always lower case (the one capital "Master" is her idle line naming Master
 *   Dorkhai), the master has no pronoun, and goblins are a people (a goblin foe leaves a lunchbox, never a body part).
 * Registers: hero priscilla, 11 skills (pri_*), statuses pri_gold_star and pri_labelled, object pri_specimen, 15 quest
 * kinds, 3 hero items, 3 loading tips. Test / debug API: DD.Priscilla.
 */
(function () {
  'use strict';
  const DD = window.DD;
  const U = DD.util;

  const HERO = 'priscilla', STAR = 'pri_gold_star', LABELLED = 'pri_labelled', SPEC = 'pri_specimen', BLANK = 'pri_q_blank';
  const HEAL_BASE = 6, ROBE_HEAL = 3, REACH = 1, LAP = 2, AP_WORTH = 3, WAND_WORTH = 2, MAX_CHUNKS = 3;   // h21:balance it1 tried AP_WORTH 4: no uptime gain, back to 3 at it2
  const WAND = 'pri_extra_credit', CURVE = 'pri_curve', ROBE = 'pri_biscuit_robe';
  const INDIGO = '#4f5bd5', GOLD = '#ffd34d', PAPER = '#f7f1e1', INK = '#e0453a', BRISK = '#bfe8ff', GOO = '#7fbf4a';
  const NUM_WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five'];
  const GOBLIN_TAGS = ['goblin', 'goblinoid'];
  const ELITE_HP = 40;

  // the master's replies and the red ink (FX / toast / log text, picked with the cosmetic DD.rng; never barks)
  const REPLIES = ['Adequate. Gold star enclosed. So is a biscuit.', 'Acceptable. Gold star. Do not let it go to your head.',
    'Fine work. Gold star. Biscuit. Now stop writing back.'];
  const EARLY = 'Early. Suspicious. Gold star. Biscuit.';
  const FAILS = ['See me.', 'See me. Bring a pen.', 'I am not angry. I am taking notes.', 'An empty jar. I will just stare at it, then.'];
  const PS = { nibbled: 'P.S. Why is this one chewed?', pudding: 'P.S. Where is the pudding?', labelled: 'P.S. This is labelled RAT. It is not a rat.',
    lap: 'P.S. Handed in after the bell. Just this once.' };
  const BLANK_NOTE = 'The note is blank. There\'s a doodle of a frog.';
  // the goblin-foe recognition gag: barked from this file on their units (cosmetic, once a fight, never simulating)
  const GOBLIN_LINES = ['Oi! Is that Priscilla? Your mum says write more!', 'Priscilla?! You went to wizard school? Fancy hat!',
    'Look, it\'s the wizard kid! Still fetching things?', 'Priscilla! Did you get the internship too?'];
  const GRIMBLE_LINE = 'Priscilla. Your apprenticeship forms are incomplete. Denied.';
  // the classic bosses' souvenirs (keyed by def id; act-4 bosses get the generic note built from the unit at runtime)
  const BOSS_NOTES = {
    grimble: { name: 'A Souvenir From Grimble', label: 'a page of tax code',
      note: ['One page of Grimble\'s tax code. Any page. They are all the same page.', 'Two pages of Grimble\'s tax code. Any pages. They are all the same page.'] },
    rat_king: { name: 'A Souvenir From the Rat King', label: 'a royal whisker',
      note: ['One whisker off the Rat King. Not the lawyers\' whiskers. I can tell.', 'Two whiskers off the Rat King. Not the lawyers\' whiskers. I can tell.'] },
    lichtenstein: { name: 'A Souvenir From Lich-tenstein', label: 'an overdue library slip',
      note: ['One of Lich-tenstein\'s library slips. My books are overdue. Very.', 'Two of Lich-tenstein\'s library slips. My books are overdue. Very.'] },
    dr_iris: { name: 'A Souvenir From Dr. Iris', label: 'a giant eyelash',
      note: ['One eyelash off Dr. Iris. Whoever blinks first loses.', 'Two eyelashes off Dr. Iris. Whoever blinks first loses.'] },
    dungeon_master: { name: 'A Souvenir From the DM', label: 'a page of DM notes',
      note: ['One page of the DM\'s notes. Do not roll for it. Just take it.', 'Two pages of the DM\'s notes. Do not roll for it. Just take them.'] },
  };

  // ---- helpers ------------------------------------------------------------------------------------------------
  function A() { return DD.Act; }
  function G() { return DD.Grid; }
  function S() { return DD.Combat && DD.Combat.state; }
  function Q() { return DD.Quests; }
  function sim() { return !!(DD.Act && DD.Act.simulating); }
  function active(u) { return !!u && !u.dead && !u.downed; }
  function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function byPos(a, b) { return a.y - b.y || a.x - b.x; }
  function isPri(u) { return !!u && u.kind === 'hero' && u.defId === HERO; }
  function holds(u, st) { return !!u && Array.isArray(u.statuses) && u.statuses.indexOf(st) >= 0; }
  function num(v) { const n = +v; return isFinite(n) ? n : 0; }
  function word(n) { return NUM_WORDS[n] || String(n); }
  /** A real fight with this unit in it (descs and canUse of the codex / party select see no fight). */
  function inFight(u) { const s = S(); return !!s && !!u && Array.isArray(s.units) && s.units.indexOf(u) >= 0; }
  function foeOf(u, f) { return active(u) && active(f) && G().hostile(u, f); }
  /** Item check for combat units (items array), RunHeroes (slot object) or null. */
  function hasItem(user, id) {
    if (!user) return false;
    const items = user.items;
    if (Array.isArray(items)) return items.indexOf(id) >= 0;
    if (items && typeof items === 'object') { for (const k in items) if (items[k] === id) return true; }
    return !!(user.runHero && user.runHero !== user && hasItem(user.runHero, id));
  }
  /** A skill's target reach for this user: the base number plus her range items (DD.Targeting.reach). */
  function reach(user, id, L, base) {
    const d = DD.getSkill(id);
    if (!user || !d || !DD.Targeting || typeof DD.Targeting.reach !== 'function') return base;
    return DD.Targeting.reach(d, L || d.levels[0], user, base);
  }
  function levelOf(u) { return Math.max(1, Math.floor(num(u && u.level) || 1)); }
  function dataOf(u) { const d = u.data || (u.data = {}); return d.pri || (d.pri = { gob: false, start: -1, end: -1 }); }
  function peek(u) { return (u && u.data && u.data.pri) || null; }
  function tagsOf(u) { return (u && Array.isArray(u.tags)) ? u.tags : []; }
  function hasTag(u, list) { const t = tagsOf(u); return list.some(function (x) { return t.indexOf(x) >= 0; }); }
  function isGoblin(u) { return hasTag(u, GOBLIN_TAGS); }
  function plural(n, w, ws) { return n === 1 ? w : (ws || w + 's'); }
  /** Boss-objective units: boss tier, or named in the objective (a squad's bossIds, a bossId). */
  function isBossUnit(s, u) {
    if (!u) return false;
    if (u.tier === 'boss' || u.isBoss) return true;
    const ob = (s && s.objective) || {};
    const ids = (Array.isArray(ob.bossIds) ? ob.bossIds : []).concat(ob.bossId ? [ob.bossId] : []);
    return ob.type === 'boss' && ids.length > 0 && (ids.indexOf(u.defId) >= 0 || ids.indexOf(u.id) >= 0);
  }
  function bossDef(s, def, id) {
    if (!def) return false;
    if (def.tier === 'boss' || def.boss) return true;
    const ob = (s && s.objective) || {};
    return ob.type === 'boss' && Array.isArray(ob.bossIds) && ob.bossIds.indexOf(id) >= 0;
  }
  function unitIn(s, id) { return Q() && typeof Q().unit === 'function' ? Q().unit(s, id) : null; }
  function herOf(q, s) { return q ? unitIn(s, q.holder) : null; }
  /** Her open sidequest record (the piece's lookups), or null. */
  function questOf(u, s) {
    s = s || S();
    if (!u || !s || !Q() || Q().stub) return null;
    return Q().holding(s, u.id, 'sidequest')[0] || null;
  }
  /** Her sidequest record of this fight in any status (the sprite, the jar, Show and Tell), or null. */
  function recordOf(u, s) {
    s = s || S();
    if (!u || !s || !Q() || Q().stub) return null;
    return Q().list(s, { holder: u.id, source: 'sidequest' })[0] || null;
  }
  /** The specimens in her jar this fight (Show and Tell's jar): her sidequest's progress, 0 with none or a blank note. */
  function jar(u, s) { const q = recordOf(u, s); return q && q.need > 0 ? Math.max(0, Math.min(q.have, q.need)) : 0; }
  function healWorth(u, n) {
    if (DD.AutoPlay && typeof DD.AutoPlay.healWorth === 'function') return DD.AutoPlay.healWorth(u, n);
    n = Number(n);
    if (!active(u) || !(n > 0)) return 0;
    const miss = (u.maxHp || 0) - (u.hp || 0);
    return miss > 0 ? Math.min(n, miss) * (miss > u.maxHp / 2 ? 1.5 : 0.8) : 0;
  }
  function toast(text, opts) {
    if (sim() || DD.headless || !DD.UI || typeof DD.UI.toast !== 'function') return;
    DD.FX.call(function () { DD.safe('Priscilla toast', DD.UI.toast, DD.UI, [text, opts || {}]); });
  }
  function log(text) { A().log(text, 'hero'); }

  /** What the biscuit heals her: 6 + her level (4 before the v3.7 lift), +3 with the Robe With a Biscuit Pocket. */
  function healOf(u) { return HEAL_BASE + (u ? levelOf(u) : 1) + (hasItem(u, ROBE) ? ROBE_HEAL : 0); }
  /** Graded on a Curve: every need one fewer (at least 1). */
  function needOf(u, n) { return hasItem(u, CURVE) ? Math.max(1, n - 1) : n; }

  // ---- the board: solid floor and where a specimen lands (pure, deterministic, rotation-independent) ----------------
  const RING1 = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const RING2 = [[0, -2], [-2, 0], [2, 0], [0, 2]];
  /** In bounds, walkable, no pit / deep water, no hazard terrain (lava), and no object on it (one object a tile). */
  function solidFloor(x, y) {
    const t = G().tile(x, y);
    if (!t || t.obj) return false;
    if (!G().isWalkable(x, y, null) || G().isDrop(x, y)) return false;
    return !G().terrain(t).hazard;
  }
  /** The event's own tile if it is solid floor, else the four neighbours, the four diagonals, then the tiles at 2. */
  function spotFor(x, y) {
    if (solidFloor(x, y)) return { x: x, y: y };
    const rings = RING1.concat(DIAG, RING2);
    for (let i = 0; i < rings.length; i++) if (solidFloor(x + rings[i][0], y + rings[i][1])) return { x: x + rings[i][0], y: y + rings[i][1] };
    return null;
  }
  /** A chunk off a souvenir target: next to it (then at 2) on the solid tile nearest to her, ties in ring order. */
  function chunkSpot(t, her) {
    const groups = [RING1.concat(DIAG), RING2];
    for (let g = 0; g < groups.length; g++) {
      let best = null, bd = Infinity;
      groups[g].forEach(function (o) {
        const x = t.x + o[0], y = t.y + o[1];
        if (!solidFloor(x, y)) return;
        const d = active(her) ? dist(her, { x: x, y: y }) : 0;
        if (d < bd) { bd = d; best = { x: x, y: y }; }
      });
      if (best) return best;
    }
    return null;
  }
  /** The nearest solid floor to her (a re-placed specimen with nowhere near its old spot). */
  function nearestTo(her) {
    const s = S();
    if (!s || !her) return null;
    let best = null, bd = Infinity;
    s.grid.tiles.forEach(function (t) {
      if (!solidFloor(t.x, t.y)) return;
      const d = dist(her, t);
      if (d < bd || (d === bd && best && byPos(t, best) < 0)) { bd = d; best = { x: t.x, y: t.y }; }
    });
    return best;
  }

  // ---- the survey (pure; at the draw) -------------------------------------------------------------------------------
  function breakable(s, o) {
    if (!o || o.id === SPEC || !(o.maxHp > 0) || !(o.hp > 0)) return false;
    const od = DD.getObject(o.id);
    if (o.targetable === false || (od && od.targetable === false)) return false;
    const ob = s.objective || {};
    return !(ob.type === 'protect' && ob.objId && ob.objId === o.id);
  }
  function breakables(s) {
    const out = [];
    s.grid.tiles.forEach(function (t) { if (breakable(s, t.obj)) out.push({ x: t.x, y: t.y }); });
    return out;
  }
  function slotDefs(u) {
    const list = DD.Combat && DD.Combat.slotsOf ? DD.Combat.slotsOf(u) : [];
    return list.map(function (sl) { return sl && DD.getSkill(sl.id); }).filter(Boolean);
  }
  /** Any active hero-side unit whose basic, socketed skill or signature is frost. */
  function frostSource(s) {
    return s.units.some(function (u) {
      return u.side === 'hero' && active(u) && slotDefs(u).some(function (d) { return d.element === 'frost' || (d.tags || []).indexOf('frost') >= 0; });
    });
  }
  /** An active hero-side Phat Gus with Fine, Have One socketed. */
  function gusSharer(s) {
    return s.units.filter(function (u) {
      return u.kind === 'hero' && u.defId === 'gus' && u.side === 'hero' && active(u) &&
        (u.skills || []).some(function (sl) { return sl && sl.id === 'gus_have_one'; });
    })[0] || null;
  }
  function deployTiles(s) {
    const t = s.deploy && Array.isArray(s.deploy.tiles) && s.deploy.tiles.length ? s.deploy.tiles : null;
    if (t) return t;
    return s.units.filter(function (u) { return u.side === 'hero' && active(u); }).map(function (u) { return { x: u.x, y: u.y }; });
  }
  /** Chalk-X candidates: solid floor, no unit, not a deploy tile, at Manhattan lo-hi from the nearest deploy tile. */
  function xCandidates(s, lo, hi) {
    const dep = deployTiles(s);
    if (!dep.length) return [];
    const out = [];
    s.grid.tiles.forEach(function (t) {
      if (!solidFloor(t.x, t.y) || G().unitAt(t.x, t.y)) return;
      let d = Infinity;
      for (let i = 0; i < dep.length; i++) d = Math.min(d, dist(dep[i], t));
      if (d >= lo && d <= hi) out.push({ x: t.x, y: t.y });
    });
    return out.sort(byPos);
  }
  function apart(a, b) { return dist(a, b) >= 3; }
  /** The pools for X1, X2 (given X1), X3 (given both): only candidates that still allow a whole triple. */
  function pairOk(c, a, b) { for (let i = 0; i < c.length; i++) if (apart(c[i], a) && apart(c[i], b)) return true; return false; }
  function firstPool(c) {
    return c.filter(function (a) {
      for (let i = 0; i < c.length; i++) if (apart(c[i], a) && pairOk(c, a, c[i])) return true;
      return false;
    });
  }
  function xFeasible(s) {
    let c = xCandidates(s, 4, 8);
    if (!firstPool(c).length) c = xCandidates(s, 3, 10);
    return firstPool(c).length ? c : null;
  }
  /** Who a Souvenir comes off: boss fights the boss-objective unit(s); elite fights the biggest elite (40+ max HP). */
  function souvenirTargets(s) {
    if (s.kind === 'boss') return s.units.filter(function (u) { return u.side === 'enemy' && active(u) && isBossUnit(s, u); }).sort(byPos);
    if (s.kind === 'elite') {
      const el = s.units.filter(function (u) { return u.side === 'enemy' && active(u) && u.tier === 'elite' && (u.maxHp || 0) >= ELITE_HP })
        .sort(function (a, b) { return (b.maxHp || 0) - (a.maxHp || 0) || byPos(a, b); });
      return el.length ? [el[0]] : [];
    }
    return [];
  }
  /** Everything the draw looks at (pure). */
  function survey(s, u) {
    const foes = [];
    s.units.forEach(function (f) { if (f.side === 'enemy' && active(f) && !isBossUnit(s, f)) foes.push({ tags: tagsOf(f).slice() }); });
    (s.reinforcements || []).forEach(function (w) {
      if (!w || w.done) return;
      (w.enemies || []).forEach(function (e) {
        const d = e && DD.getEnemy(e.id);
        if (!d || bossDef(s, d, e.id)) return;
        const n = Array.isArray(e.n) ? num(e.n[0]) : e.n === undefined ? 1 : num(e.n);
        for (let i = 0; i < n; i++) foes.push({ tags: (d.tags || []).slice(), wave: true });
      });
    });
    return { kind: s.kind || 'normal', foes: foes, breakables: breakables(s).length, frost: frostSource(s), gus: !!gusSharer(s),
      xs: !!xFeasible(s), targets: souvenirTargets(s), destroy: !!(s.objective && s.objective.type === 'destroy'), holder: u };
  }

  // ---- the 14 errands ----------------------------------------------------------------------------------------------------
  /**
   * Death errands: test(f) says whether a foe of that kind qualifies by its tags (Labelled foes count for the kind
   * errands); frost: the death's element or a Frozen foe. note(n) is the master's note for need n.
   */
  const DEATH_DEFS = [
    { id: 'pri_q_corpses', icon: '⚰️', name: 'Corpses of Enemies', look: 'corpse', w: 4, any: true,
      need: function () { return 2; }, min: 3, label: function (f) { return 'a corpse (' + f.name + ')'; },   // h21:balance it3: need always 2 (was 3 from K ≥ 6; weak knob 4, T9)
      note: function (n) { return n === 1 ? 'Apprentice. One corpse. Any kind. Fresh. Do not let anything eat it.' : 'Apprentice. ' + word(n) + ' corpses. Any kind. Fresh. Do not let anything eat them.'; },
      rule: 'Any foe that dies drops one, anyone\'s kill. Not down a pit.' },
    { id: 'pri_q_tails', icon: '🐀', name: 'Tails (The Long Kind)', look: 'tail', w: 3, tags: ['beast'], label: 'a tail',
      note: function (n) { return n === 1 ? 'One tail. The long kind. You know the kind. Do not bring the rest of it.' : word(n) + ' tails. The long kind. You know the kind. Do not bring the rest of it.'; },
      rule: 'A beast that dies drops one (Labelled foes count).' },
    { id: 'pri_q_femurs', icon: '🦴', name: 'A Pair of Femurs', look: 'femur', w: 3, tags: ['undead'], label: 'a femur',
      note: function (n) { return n === 1 ? 'One femur from anything undead. I already have the other one.' : 'Two femurs from anything undead. Matching, if possible. They never are.'; },
      rule: 'Anything undead that dies drops one (Labelled foes count).' },
    { id: 'pri_q_ooze', icon: '🟢', name: 'Ooze, Scooped', look: 'ooze', w: 3, tags: ['ooze', 'slime'], label: 'a scoop of ooze',
      note: function (n) { return n === 1 ? 'One scoop of ooze. Label it. Do not taste it this time.' : word(n) + ' scoops of ooze. Label them. Do not taste them this time.'; },
      rule: 'An ooze or a slime that dies drops one (Labelled foes count).' },
    { id: 'pri_q_leafy', icon: '🍄', name: 'Something Leafy', look: 'leaf', w: 3, tags: ['plant', 'fungus'], label: 'something leafy',
      note: function (n) { return n === 1 ? 'One leafy or mushroomy thing. Not for a salad. Probably.' : word(n) + ' leafy or mushroomy things. Not for a salad. Probably.'; },
      rule: 'A plant or a fungus that dies drops one (Labelled foes count).' },
    { id: 'pri_q_eyeball', icon: '👁️', name: 'One (1) Spare Eyeball', look: 'eye', w: 3, tags: ['aberration'], label: 'a spare eyeball',
      need: function () { return 1; },
      note: function () { return 'One eyeball. They have plenty. Do not let it look at you on the way home.'; },
      rule: 'An aberration that dies drops one (Labelled foes count).' },
    { id: 'pri_q_brimstone', icon: '🪨', name: 'Brimstone, Fresh', look: 'brimstone', w: 3, tags: ['devil', 'demon'], label: 'a lump of brimstone',
      note: function (n) { return n === 1 ? 'One lump of brimstone, from a fiend. Do NOT sign anything.' : word(n) + ' lumps of brimstone, from a fiend. Do NOT sign anything.'; },
      rule: 'A devil or a demon that dies drops one (Labelled foes count).' },
    { id: 'pri_q_parts', icon: '⚙️', name: 'Spare Parts', look: 'cog', w: 3, tags: ['construct'], label: 'a spare part',
      note: function (n) { return n === 1 ? 'One spare part. A cog, a spring, a bolt that still has opinions.' : word(n) + ' spare parts. A cog, a spring, a bolt that still has opinions.'; },
      rule: 'A construct that dies drops one (Labelled foes count).' },
    { id: 'pri_q_lunchbox', icon: '🍱', name: 'Goblin Lunchboxes', look: 'lunchbox', w: 3, tags: GOBLIN_TAGS, label: 'a goblin lunchbox',
      note: function (n) { return n === 1 ? 'One goblin lunchbox. Goblins pack the best lunches. Bring the pudding.' : word(n) + ' goblin lunchboxes. Goblins pack the best lunches. Bring the pudding.'; },
      rule: 'A goblin that is defeated leaves its lunchbox (Labelled foes count).' },
    { id: 'pri_q_frozen', icon: '🧊', name: 'Flash-Frozen', look: 'frozen', w: 2, frost: true, any: true,
      // 2 only from K ≥ 6 (the addendum said K ≥ 4: 13-21% done in the h21 sanity sim, the kill must land with frost)
      need: function (K) { return K >= 6 ? 2 : 1; }, label: function (f) { return 'a frozen specimen (' + f.name + ')'; },
      note: function (n) { return n === 1 ? 'One specimen, frozen fresh. Use the cold spells. That is what they are for.' : word(n) + ' specimens, frozen fresh. Use the cold spells. That is what they are for.'; },
      rule: 'A foe killed by frost, or Frozen when it dies, drops one.' },
  ];
  const SPLINTERS = 'pri_q_splinters', FLOOR = 'pri_q_floor', SOUVENIR = 'pri_q_souvenir', ACORN = 'pri_q_acorn';
  const DEATH = {};
  DEATH_DEFS.forEach(function (d) { DEATH[d.id] = d; });
  const KIND_ERRANDS = DEATH_DEFS.filter(function (d) { return !!d.tags; }).map(function (d) { return d.id; });

  /** Does this foe count for a death errand right now (its tags, a label, or Frozen for Flash-Frozen)? */
  function countsNow(D, f) {
    if (!D || !f) return false;
    if (D.frost) return A().hasStatus(f, 'frozen');
    if (D.any) return true;
    return hasTag(f, D.tags) || A().hasStatus(f, LABELLED);
  }
  /** Does this death qualify (the death's own element for Flash-Frozen)? */
  function qualifies(D, f, d) {
    if (D.frost) return !!((d && d.element === 'frost') || A().hasStatus(f, 'frozen'));
    return countsNow(D, f);
  }
  function eligibleDeath(D, sv) {
    let K;
    if (D.frost) { if (!sv.frost) return null; K = sv.foes.length; } else if (D.any) K = sv.foes.length;
    else K = sv.foes.filter(function (f) { return f.tags.some(function (t) { return D.tags.indexOf(t) >= 0; }); }).length;
    if (K < (D.min || 2)) return null;
    let need = D.need ? D.need(K) : (K === 2 ? 1 : 2);
    need = Math.min(need, K - 1);   // the spare rule: the fight's last kill is never needed
    return need >= 1 ? { need: need, K: K } : null;
  }
  /** Eligibility per kind: { need } or null. */
  const ELIGIBLE = {
    pri_q_splinters: function (sv) { return sv.breakables >= 2 ? { need: Math.min(sv.breakables >= 3 ? 2 : 1, sv.breakables - 1) } : null; },
    pri_q_floor: function (sv) { return sv.xs ? { need: 2 } : null; },
    pri_q_souvenir: function (sv) {
      if (!sv.targets.length) return null;
      return { need: sv.targets.length >= 2 ? 3 : 2, squad: sv.targets.length >= 2 };
    },
    pri_q_acorn: function (sv) { return sv.gus ? { need: 1 } : null; },
  };
  DEATH_DEFS.forEach(function (D) { ELIGIBLE[D.id] = function (sv) { return eligibleDeath(D, sv); }; });
  const ORDER = DEATH_DEFS.map(function (d) { return d.id; }).concat([SPLINTERS, FLOOR, SOUVENIR, ACORN]);
  function weightOf(id, sv) {
    if (DEATH[id]) return DEATH[id].w;
    if (id === SPLINTERS) return sv.destroy ? 4 : 2;
    if (id === FLOOR) return 2;
    if (id === SOUVENIR) return sv.kind === 'boss' ? 6 : sv.kind === 'elite' ? 2 : 0;
    if (id === ACORN) return 1;
    return 0;
  }
  /** Every eligible errand in table order: [{ id, need, w, info }] (the Curve applied). */
  function eligibleFor(s, u) {
    const sv = survey(s, u);
    const out = [];
    ORDER.forEach(function (id) {
      const e = ELIGIBLE[id](sv);
      const w = weightOf(id, sv);
      if (e && w > 0) out.push({ id: id, need: needOf(u, e.need), w: w, info: e });
    });
    return { list: out, sv: sv };
  }
  function lastKind(u) { const rh = u && u.runHero; return rh && rh.priReport && rh.priReport.last || null; }
  /** A test pin (DD.Priscilla.force): read only in sandbox fights, never in a run, a sim page or a dry run. */
  let forcedKind = null;
  function defaultNeed(id, sv) {
    if (id === SOUVENIR) return sv.targets.length >= 2 ? 3 : 2;
    if (id === 'pri_q_eyeball' || id === ACORN || id === 'pri_q_frozen') return 1;
    return 2;
  }

  /** The souvenir errand's name, note and specimen label for this fight. */
  function souvenirText(targets, need) {
    const t = targets[0];
    const bn = targets.length === 1 && t ? BOSS_NOTES[t.defId] : null;
    if (bn) return { name: bn.name, note: bn.note[need === 1 ? 0 : 1], label: bn.label };
    if (targets.length >= 2) {
      return { name: 'A Souvenir From the Big One', label: null,
        note: need === 1 ? 'One souvenir off any of the big ones. Bits come off if you hit hard enough.' :
          word(need) + ' souvenirs off any of the big ones. Bits come off if you hit hard enough.' };
    }
    // rule 9: a goblin or goblinoid never sheds a part (the Bugbear Bouncer, an elite): its lunch falls out instead
    if (t && isGoblin(t)) {
      return { name: 'A Souvenir From the Big One', label: null,
        note: need === 1 ? 'One souvenir off the big one. Its lunch falls out if you hit it hard enough.' :
          word(need) + ' souvenirs off the big one. Its lunch falls out if you hit it hard enough.' };
    }
    return { name: 'A Souvenir From the Big One', label: null,
      note: need === 1 ? 'One souvenir off the big one. Bits come off if you hit it hard enough.' :
        word(need) + ' souvenirs off the big one. Bits come off if you hit it hard enough.' };
  }
  function noteFor(id, need, extra) {
    if (DEATH[id]) return DEATH[id].note(need);
    if (id === SPLINTERS) return need === 1 ? 'One splinter off anything breakable. How it breaks is your problem.' :
      word(need) + ' splinters off anything breakable. How it breaks is your problem.';
    if (id === FLOOR) return 'Scrapings of this floor. I marked three spots. ' + word(need) + ' will do. Scrape, do not lick.';
    if (id === SOUVENIR) return souvenirText(extra || [], need).note;
    if (id === ACORN) return 'One acorn, from Phat Gus. Ask nicely. Ask again. Expect a no.';
    return BLANK_NOTE;
  }

  /**
   * The draw (her passive's onCombatStart): ONE errand from the eligible pool, by weight, with exactly one state.rng
   * call (none for the blank note); never last fight's errand when 2+ are eligible. Floor Samples' Xs are its kind's
   * onStart (three more state.rng calls). Never in a dry run (combat start never runs in one).
   */
  function drawSidequest(u) {
    const s = S();
    if (!isPri(u) || !s || !active(u) || !Q() || Q().stub || questOf(u, s) || recordOf(u, s)) return null;
    const d = dataOf(u);
    d.gob = false;
    d.start = -1;
    d.end = -1;
    const forced = s.sandbox ? forcedKind : null;
    let pick;
    const el = eligibleFor(s, u);
    let list = el.list;
    if (forced) {
      // the suites' pin (sandbox fights only): the eligible need, else the table's default need; no state.rng draw
      pick = list.filter(function (o) { return o.id === forced; })[0] || null;
      if (!pick && forced !== BLANK) pick = { id: forced, need: needOf(u, defaultNeed(forced, el.sv)), w: 1, info: {} };
    } else {
      const last = lastKind(u);
      if (list.length > 1) list = list.filter(function (o) { return o.id !== last; });
      if (list.length) {
        const total = list.reduce(function (a, o) { return a + o.w; }, 0);
        let r = s.rng.next() * total;
        pick = list[list.length - 1];
        for (let i = 0; i < list.length; i++) { r -= list[i].w; if (r < 0) { pick = list[i]; break; } }
      }
    }
    if (!pick) return blankNote(u, s);
    const targets = pick.id === SOUVENIR ? el.sv.targets : [];
    const data = { note: noteFor(pick.id, pick.need, targets), spots: [], targets: {}, snap: [], xs: [], idx: 0, labelled: 0, nibbled: 0,
      lost: 0, replaced: 0, lap: 0, ps: [], curve: hasItem(u, CURVE), gobLog: false, nibLog: false, carded: false };
    const spec = { kind: pick.id, holder: u.id, giverId: null, need: pick.need, data: data };
    if (pick.id === SOUVENIR) {
      const st = souvenirText(targets, pick.need);
      spec.name = st.name;
      data.label = st.label;
      targets.forEach(function (t) {
        data.targets[t.id] = { step: Math.max(1, Math.ceil((t.maxHp || 1) / 4)), lost: 0, chunks: 0, def: t.defId, name: t.name, gob: isGoblin(t) };
      });
    }
    const q = Q().start(s, spec);
    if (q) noteArrives(u, q);
    return q;
  }
  function blankNote(u, s) {
    const q = Q().start(s, { kind: BLANK, holder: u.id, giverId: null, need: 0, data: { note: BLANK_NOTE, spots: [], ps: [] } });
    if (q && !sim()) {
      fxCustom(u, 1000, birdIn);
      DD.FX.text(u, '📜 …', { color: PAPER, size: 15 });
      toast('📜 ' + BLANK_NOTE, { icon: '📜', ms: 4200 });
      log(BLANK_NOTE);
    }
    return q;
  }
  function noteArrives(u, q) {
    if (sim()) return;
    fxCustom(u, 1000, birdIn);
    DD.FX.sound('swoop', { vol: 0.5 });
    DD.FX.text(u, '📜 ' + q.name, { color: PAPER, size: 15 });
    toast('📜 From her master: "' + q.data.note + '"', { icon: '📜', ms: 5200 });
    A().maybeBark(u, 'note', 0.6);
    log('A paper bird lands on ' + u.name + '\'s hat and unfolds. Sidequest: ' + q.name + ' (0/' + q.need + '). "' + q.data.note + '"');
  }

  // ---- specimens --------------------------------------------------------------------------------------------------
  function lookOf(q, f) {
    const D = DEATH[q.kind];
    if (f && isGoblin(f)) return 'lunchbox';
    return D ? D.look : q.kind === SPLINTERS ? 'splinter' : q.kind === FLOOR ? 'chalk' : 'souvenir';
  }
  /** Pin a cosmetic sprite value to FX playback (Basanos' / Gus's pattern): previews skip it. */
  const pins = new WeakMap();
  function pin(u, key, before, after) {
    if (sim() || !u || !u.vis) return;
    if (u.vis[key] === undefined || u.vis[key] === null || !DD.FX.busy()) u.vis[key] = before;
    const k = (pins.get(u) || 0) + 1;
    pins.set(u, k);
    DD.FX.call(function () { if (u.vis) u.vis[key] = pins.get(u) === k ? null : after; });
  }
  /** Place one wanted specimen (her object) on a tile; one that lands within 1 of her is bagged at once. */
  function place(q, s, at, info) {
    if (!at || q.status !== 'open') return null;
    const her = herOf(q, s);
    const idx = ++q.data.idx;
    const name = her ? her.name : 'Priscilla';
    const o = A().placeObject(at.x, at.y, SPEC, { label: 'Specimen: ' + info.label + ' (for ' + name + ')',
      data: { q: q.uid, idx: idx, look: info.look, label: info.label, from: info.from || null, nibbled: !!info.nibbled, labelled: !!info.labelled } });
    if (!o) return null;
    const spot = { x: at.x, y: at.y, idx: idx, label: info.label, look: info.look };
    q.data.spots.push(spot);
    if (!sim()) {
      DD.FX.tile(at.x, at.y, 'pulse', { color: GOLD, parallel: true });
      DD.FX.particles(at, { kind: 'glitter', count: 6, color: GOLD, parallel: true });
    }
    if (active(her) && dist(her, at) <= REACH) bag(her, q, s, spot, 'landed');
    return o;
  }
  function specimenAt(q, spot) {
    const t = G().tile(spot.x, spot.y), o = t && t.obj;
    return o && o.id === SPEC && o.data && o.data.q === q.uid && o.data.idx === spot.idx ? o : null;
  }
  /** She bags one specimen (into the jar): the object goes, the record counts one (and may complete). */
  function bag(u, q, s, spot, how) {
    if (!q || q.status !== 'open' || !active(u)) return false;
    const i = q.data.spots.indexOf(spot);
    if (i < 0) return false;
    if (specimenAt(q, spot)) A().removeObject(spot.x, spot.y);
    q.data.spots.splice(i, 1);
    const have = Math.min(q.need, q.have + 1);
    if (!sim()) {
      pin(u, 'priJar', Math.min(3, q.have), Math.min(3, have));
      fxCustom({ x: spot.x, y: spot.y }, 400, bagHop(spot.look));
      DD.FX.text(u, '🫙 ' + have + '/' + q.need, { color: GOLD, size: 14 });
      DD.FX.sound('coin', { vol: 0.4 });
      A().maybeBark(u, 'bag', 0.3);
      log(how === 'hand' ? 'Mage Hand-Me-Down fetches ' + spot.label + ' for ' + u.name + ' (' + have + '/' + q.need + ').' :
        u.name + ' bags ' + spot.label + ' (' + have + '/' + q.need + ').');
    }
    Q().progress(q, 1, how || 'bag', u.id);
    return true;
  }
  /** Bag every wanted specimen within r of `at`, nearest first (ties y, x), while the errand is open. */
  function collectAround(u, at, r, how) {
    const s = S();
    const q = questOf(u, s);
    if (!q || !active(u) || !at) return 0;
    let n = 0;
    q.data.spots.filter(function (p) { return dist(p, at) <= r; })
      .sort(function (a, b) { return dist(a, at) - dist(b, at) || byPos(a, b); })
      .forEach(function (p) { if (q.status === 'open' && bag(u, q, s, p, how)) n++; });
    return n;
  }
  /** Rule 2: everything on or next to her (each tile she enters, her turn start). */
  function bagAround(u, how) { return active(u) ? collectAround(u, u, REACH, how || 'walk') : 0; }
  /** Completion: the rest puff. */
  function clearSpecimens(q, s) {
    (q.data.spots || []).slice().forEach(function (p) {
      if (specimenAt(q, p)) A().removeObject(p.x, p.y);
      if (!sim()) { DD.FX.particles(p, { kind: 'smoke', count: 5, color: PAPER, parallel: true }); DD.FX.text(p, 'No longer needed.', { color: PAPER, size: 11, parallel: true }); }
    });
    q.data.spots = [];
  }
  function addPs(q, key) { if (q.data.ps.indexOf(key) < 0) q.data.ps.push(key); }
  function lostOne(q, s, f) {
    q.data.lost++;
    if (sim()) return;
    const her = herOf(q, s);
    log(f.name + ' takes the specimen with it. Her master will not accept "it fell in a pit".');
    if (active(her)) A().maybeBark(her, 'lost', 0.4);
  }
  /** Betty had a nibble: a foe that died next to an active hero-side Betty, or his kill. */
  function nibbledBy(s, f, d) {
    if (d && d.credit && d.credit.kind === 'hero' && d.credit.defId === 'betty') return true;
    return s.units.some(function (b) { return b.kind === 'hero' && b.defId === 'betty' && b.side === 'hero' && active(b) && dist(b, f) <= 1; });
  }
  /** A qualifying death (her kinds' onAnyDeath): her own kill bags on the spot, anyone else's drops a specimen. */
  function onDeath(q, s, f, d) {
    const D = DEATH[q.kind];
    if (!D || q.status !== 'open' || !f || f.side !== 'enemy' || isBossUnit(s, f) || f.fled) return;
    if (!qualifies(D, f, d)) return;
    const her = herOf(q, s);
    if (d && d.cause === 'fall') { lostOne(q, s, f); return; }
    const gob = isGoblin(f), lab = A().hasStatus(f, LABELLED), nib = nibbledBy(s, f, d);
    let label = gob ? (D.frost ? 'a chilled goblin lunchbox' : 'a goblin lunchbox') : typeof D.label === 'function' ? D.label(f) : D.label;
    if (lab) { label += ' (Labelled)'; q.data.labelled++; addPs(q, 'labelled'); }
    if (nib) { label += ' (Nibbled)'; q.data.nibbled++; addPs(q, gob ? 'pudding' : 'nibbled'); nibbleMoment(q, s, her); }
    if (gob && !q.data.gobLog && !sim()) { q.data.gobLog = true; log((her ? her.name : 'Priscilla') + ' never jars a goblin. She takes the lunchbox. It counts, apparently.'); }
    const mine = !!(d && d.credit && her && d.credit.id === her.id && active(her));
    if (mine) {
      const have = Math.min(q.need, q.have + 1);
      if (!sim()) {
        pin(her, 'priJar', Math.min(3, q.have), Math.min(3, have));
        DD.FX.text(her, '🫙 ' + have + '/' + q.need, { color: GOLD, size: 14 });
        DD.FX.sound('coin', { vol: 0.4 });
        // rule 9: a goblin is never bagged itself, only its lunchbox
        log(her.name + ' bags ' + f.name + (gob ? '\'s lunchbox' : '') + ' on the spot (' + have + '/' + q.need + ').' + (gob ? '' : ' Fresh!'));
      }
      Q().progress(q, 1, 'kill', her.id);
      return;
    }
    const at = spotFor(f.x, f.y);
    if (!at) { lostOne(q, s, f); return; }
    place(q, s, at, { label: label, look: gob ? 'lunchbox' : D.look, from: f.name, nibbled: nib, labelled: lab });
  }
  function nibbleMoment(q, s, her) {
    if (q.data.nibLog || sim()) return;
    q.data.nibLog = true;
    log('Betty has had a nibble of it. It still counts.');
    if (active(her)) A().maybeBark(her, 'nibbled', 0.4);
  }

  /** Splinters: the stamped breakables; one that is gone (or replaced) broke: its splinter lands on its tile. */
  function stampNew(q, s) {
    s.grid.tiles.forEach(function (t) {
      const o = t.obj;
      if (!breakable(s, o) || (o.data && o.data.priSnap === q.uid)) return;
      o.data = o.data || {};
      o.data.priSnap = q.uid;
      q.data.snap.push({ x: t.x, y: t.y, id: o.id, name: A().objName(o) });
    });
  }
  function scanBreakables(q, s) {
    if (q.kind !== SPLINTERS || q.status !== 'open' || !s || !s.grid) return;
    const broke = [];
    q.data.snap = q.data.snap.filter(function (e) {
      const t = G().tile(e.x, e.y), o = t && t.obj;
      if (o && o.data && o.data.priSnap === q.uid && o.hp > 0) return true;
      broke.push(e);
      return false;
    });
    broke.forEach(function (e) {
      if (q.status !== 'open') return;
      const at = spotFor(e.x, e.y);
      if (!at) { q.data.lost++; return; }
      place(q, s, at, { label: 'a splinter (' + e.name + ')', look: 'splinter', from: e.name });
    });
    if (q.status === 'open') stampNew(q, s);
  }
  /** Souvenir chunks: each further quarter of the target's starting max HP lost drops a chunk (3 at most a target). */
  function chunkCheck(q, s, d) {
    if (q.kind !== SOUVENIR || q.status !== 'open' || !d || !d.target || !(d.dealt > 0)) return;
    const t = d.target;
    let e = q.data.targets[t.id];
    if (!e && isBossUnit(s, t)) {
      // a boss phase spawned as a new unit of the same def keeps its old unit's count
      for (const id in q.data.targets) {
        const old = unitIn(s, id), x = q.data.targets[id];
        if (x.def === t.defId && (!old || old.dead)) { e = x; delete q.data.targets[id]; q.data.targets[t.id] = x; break; }
      }
    }
    if (!e) return;
    e.lost += d.dealt;
    const her = herOf(q, s);
    while (Math.floor(e.lost / e.step) > e.chunks && e.chunks < MAX_CHUNKS && q.status === 'open') {
      e.chunks++;
      const at = chunkSpot(t, her);
      if (!at) { q.data.lost++; continue; }
      // rule 9: off a goblin or goblinoid (Grimble, the Bugbear Bouncer) something falls OUT, never a bit of it
      const gob = !!e.gob || isGoblin(t);
      if (!sim()) DD.FX.text(t, gob ? 'Something falls out!' : 'A bit falls off!', { color: GOLD, size: 12, parallel: true });
      place(q, s, at, { label: q.data.label || (gob ? 'a goblin lunchbox (' : 'a souvenir (') + (e.name || t.name) + ')', look: gob && !q.data.label ? 'lunchbox' : 'souvenir',
        from: e.name || t.name });
    }
  }
  /** Overwritten or moved: at every turn start a missing specimen is found again or re-placed near its spot. */
  function replaceMissing(q, s) {
    if (q.status !== 'open' || !q.data.spots || !q.data.spots.length || !s || !s.grid) return;
    q.data.spots.slice().forEach(function (p) {
      if (q.status !== 'open' || specimenAt(q, p)) return;
      let moved = null;
      s.grid.tiles.some(function (t) {
        const o = t.obj;
        if (o && o.id === SPEC && o.data && o.data.q === q.uid && o.data.idx === p.idx) { moved = t; return true; }
        return false;
      });
      if (moved) { p.x = moved.x; p.y = moved.y; return; }
      const i = q.data.spots.indexOf(p);
      if (i >= 0) q.data.spots.splice(i, 1);
      const her = herOf(q, s);
      const at = spotFor(p.x, p.y) || nearestTo(her);
      if (!at) { q.data.lost++; return; }
      q.data.replaced++;
      if (!sim()) log('A specimen bounced.');
      place(q, s, at, { label: p.label, look: p.look });
    });
  }
  /** Floor Samples' kind onStart: three chalk Xs, three state.rng.int draws (X2 ≥ 3 from X1, X3 ≥ 3 from both). */
  function placeXs(q, s) {
    const c = xFeasible(s);
    if (!c) return;
    const p1 = firstPool(c);
    const a = p1[s.rng.int(0, p1.length - 1)];
    const p2 = c.filter(function (b) { return apart(a, b) && pairOk(c, a, b); });
    const b = p2[s.rng.int(0, p2.length - 1)];
    const p3 = c.filter(function (x) { return apart(x, a) && apart(x, b); });
    const x3 = p3[s.rng.int(0, p3.length - 1)];
    [a, b, x3].forEach(function (p) {
      q.data.xs.push({ x: p.x, y: p.y });
      place(q, s, p, { label: 'a floor sample', look: 'chalk' });
    });
  }

  // ---- the stuck check (pure) --------------------------------------------------------------------------------------
  function waveFoes(s, D) {
    let n = 0;
    (s.reinforcements || []).forEach(function (w) {
      if (!w || w.done) return;
      (w.enemies || []).forEach(function (e) {
        const d = e && DD.getEnemy(e.id);
        if (!d || bossDef(s, d, e.id)) return;
        const k = Array.isArray(e.n) ? num(e.n[0]) : e.n === undefined ? 1 : num(e.n);
        if (D.any || (D.tags && (d.tags || []).some(function (t) { return D.tags.indexOf(t) >= 0; }))) n += k;
      });
    });
    return n;
  }
  function stuck(q, s) {
    if (q.kind === BLANK) return true;
    if (!s || q.status !== 'open') return false;
    const have = q.have + (q.data.spots || []).length;
    if (DEATH[q.kind]) {
      const D = DEATH[q.kind];
      const alive = s.units.filter(function (f) { return f.side === 'enemy' && active(f) && !isBossUnit(s, f) && (D.frost || countsNow(D, f)); }).length;
      return have + alive + waveFoes(s, D) < q.need;
    }
    if (q.kind === SPLINTERS) {
      const left = (q.data.snap || []).filter(function (e) { const t = G().tile(e.x, e.y); return t && t.obj && t.obj.data && t.obj.data.priSnap === q.uid; }).length;
      return have + left < q.need;
    }
    if (q.kind === FLOOR) return have < q.need;
    if (q.kind === SOUVENIR) {
      let left = 0;
      for (const id in q.data.targets) { const u = unitIn(s, id); if (active(u)) left += Math.max(0, MAX_CHUNKS - q.data.targets[id].chunks); }
      return have + left < q.need;
    }
    if (q.kind === ACORN) {
      const g = s.units.filter(function (u) { return u.kind === 'hero' && u.defId === 'gus' && u.side === 'hero' && !u.dead; })[0];
      return !g || !(g.skills || []).some(function (sl) { return sl && sl.id === 'gus_have_one'; });
    }
    return false;
  }

  // ---- completion, failure, the report card ------------------------------------------------------------------------
  /** +1 AP "now": her live turn (or her turn start's bag sweep) adds it; otherwise it waits in her AP bank. */
  function bankAp(u, n) {
    u.apBank = (Math.round(+u.apBank || 0) || 0) + n;
    A().touch();
    DD.FX.text(u, '+' + n + ' AP next turn', { color: '#7fe3ff', size: 15 });
  }
  function apNow(u, s) {
    const d = peek(u);
    return !!(DD.Combat && DD.Combat.isTurnOf && DD.Combat.isTurnOf(u) && (s.turnLive || (d && d.start === s.turn && d.end !== s.turn)));
  }
  /** Every pri_q_* kind's onDone (DD.Quests.complete set status 'done' first): the Gold Star, the biscuit, the rest puff. */
  function complete(q, s, u, how) {
    if (!q || q.kind === BLANK) return;
    const her = isPri(u) ? u : herOf(q, s);
    let healed = 0;
    if (active(her)) {
      const st = A().addStatus(her, STAR, { silent: true }, her);
      if (st) { st.data = st.data || {}; st.data.since = s.turn; }
      if (!s.result) {
        if (apNow(her, s)) A().gainAp(her, 1); else bankAp(her, 1);
        if (hasItem(her, WAND)) A().resetCooldowns(her);
      }
      healed = A().heal(her, her, healOf(her), { via: 'lift:priscilla', silent: true });   // THE one conditional heal
    }
    clearSpecimens(q, s);
    doneMoment(her, q, s, how, healed);
  }
  function reply(q, how) {
    let r = how !== 'lap' && q.doneRound !== null && q.doneRound <= 2 ? EARLY : U.line(REPLIES, DD.rng);
    const ps = q.data.ps.slice();
    if (how === 'lap' && ps.indexOf('lap') < 0) ps.push('lap');
    ps.forEach(function (k) { if (PS[k]) r += ' ' + PS[k]; });
    return r;
  }
  function doneMoment(u, q, s, how, healed) {
    if (sim() || !u) return;
    pin(u, 'priBird', true, false);
    pin(u, 'priStar', false, true);
    fxCustom(u, 900, birdBack);
    DD.FX.particles(u, { kind: 'glitter', count: 14, color: GOLD, parallel: true });
    DD.FX.text(u, '⭐ GOLD STAR!', { color: GOLD, size: 18 });
    DD.FX.sound('coin');
    DD.FX.sound('magic', { vol: 0.6 });
    toast('📜 ' + reply(q, how), { icon: '⭐', ms: 4200 });
    if (active(u)) A().bark(u, 'goldstar');
    log('The paper bird is back: a GOLD STAR, and a biscuit. ' + u.name + (healed > 0 ? ' heals ' + healed + ' HP and is unbearable about it.' : ' is unbearable about it.'));
  }
  function failMoment(u, q) {
    if (sim()) return;
    const note = U.line(FAILS, DD.rng);
    if (u) fxCustom(u, 700, redInk);
    if (u) DD.FX.text(u, 'See me.', { color: INK, size: 16 });
    toast('📜 "' + note + '"', { icon: '📜', ms: 4200, cls: 'bad' });
    if (active(u)) A().bark(u, 'fail');
    log('The paper bird brings a reply in red ink: "' + note + '" Sidequest unfinished: ' + q.name + ' (' + q.have + '/' + q.need + ').');
  }
  function grade(stars, quests) {
    if (!(quests > 0)) return '—';
    const r = stars / quests;
    return r >= 0.9 ? 'A+' : r >= 0.75 ? 'A' : r >= 0.6 ? 'B' : r >= 0.45 ? 'C' : 'See me';
  }
  /** The report card on her RunHero (real won fights of a run only; never in a sandbox, never in a dry run). */
  function reportCard(u, q, s) {
    if (sim() || !u || !s || s.sandbox || !s.run || !u.runHero || q.kind === BLANK || q.data.carded) return null;
    q.data.carded = true;
    const rh = u.runHero;
    const r = rh.priReport && typeof rh.priReport === 'object' ? rh.priReport : { quests: 0, stars: 0, last: null };
    r.quests = num(r.quests) + 1;
    if (q.status === 'done') r.stars = num(r.stars) + 1;
    r.last = q.kind;
    rh.priReport = { quests: r.quests, stars: num(r.stars), last: r.last };
    log('Report card: ' + rh.priReport.stars + ' gold ' + plural(rh.priReport.stars, 'star') + ' from ' + rh.priReport.quests + ' ' +
      plural(rh.priReport.quests, 'sidequest') + ' (' + grade(rh.priReport.stars, rh.priReport.quests) + ').');
    return rh.priReport;
  }
  /**
   * Every kind's onFightEnd (the piece's ONE fight-end pass, open records only): on a victory a last scan for splinters,
   * the victory lap (within 2, nearest first, while she stands), then "See me." if still short, then the report card.
   * A defeat: nothing (the pass closes the record 'over').
   */
  function fightEnd(q, s, result) {
    if (q.kind === BLANK || result !== 'victory') return;
    const u = herOf(q, s);
    scanBreakables(q, s);
    if (q.status === 'open' && active(u)) {
      const before = q.have;
      if (q.data.spots.some(function (p) { return dist(p, u) <= LAP; }) && !sim()) log(u.name + ' grabs the last specimens on the way out.');
      collectAround(u, u, LAP, 'lap');
      q.data.lap += Math.max(0, q.have - before);
    }
    if (q.status === 'open') { Q().close(q, 'failed', 'fight end'); failMoment(u, q); }
    reportCard(u, q, s);
  }
  /** Her passive's onCombatEnd only READS her record: an errand done mid-fight (no onFightEnd for it) gets its card. */
  function cardDone(u, result) {
    const s = S();
    if (!isPri(u) || !s || result !== 'victory') return;
    const q = recordOf(u, s);
    if (q && q.status === 'done') reportCard(u, q, s);
  }

  // ---- the passive's hooks ---------------------------------------------------------------------------------------
  function myTurnStart(u) {
    const s = S();
    if (!isPri(u) || !s) return;
    const d = dataOf(u);
    d.start = s.turn;
    if (active(u)) bagAround(u, 'turn');
    if (!d.gob) { d.gob = true; goblinGag(u, s); }
  }
  function entered(u, tile) {
    if (!isPri(u) || !active(u) || !tile) return;
    collectAround(u, tile, REACH, 'walk');
  }
  /** Phat Gus's Fine, Have One on her: the Acorn errand (Haste with Gus as the source; never any other Haste). */
  function acornIn(u, inst, src) {
    if (!isPri(u) || !inst || inst.id !== 'haste' || !src || src.kind !== 'hero' || src.defId !== 'gus') return;
    const s = S(), q = questOf(u, s);
    if (!q || q.kind !== ACORN || q.status !== 'open') return;
    if (!sim()) { DD.FX.text(u, '🌰 1/1', { color: GOLD, size: 14 }); A().bark(u, 'acorn'); log(src.name + ' shares an acorn. ' + u.name + ' puts it straight in the jar.'); }
    Q().progress(q, 1, 'acorn', u.id);
  }
  /** The goblin-foe recognition gag at her first turn start (cosmetic DD.rng, once a fight, never simulating). */
  function goblinGag(u, s) {
    // never in act 4 (the doors and the finale): the villains there are not from her home town
    const enc = s.encounter || {};
    if (sim() || !active(u) || (s.data && s.data.gauntlet) || enc.gauntlet || enc.finale || enc.act >= 4 || (s.run && s.run.act >= 4)) return null;
    const gobs = s.units.filter(function (f) { return f.side === 'enemy' && active(f) && isGoblin(f) && !isBossUnit(s, f) && tagsOf(f).indexOf('cameo') < 0; });
    if (!gobs.length) return null;
    if (DD.rng.next() >= 0.5) return null;
    const grim = s.units.filter(function (f) { return f.side === 'enemy' && active(f) && f.defId === 'grimble'; })[0];
    let who, line;
    if (grim) { who = grim; line = GRIMBLE_LINE; } else {
      who = gobs.sort(function (a, b) { return dist(a, u) - dist(b, u) || byPos(a, b); })[0];
      line = U.line(GOBLIN_LINES, DD.rng);
    }
    A().bark(who, line);
    const rec = recordOf(u, s);
    A().bark(u, rec && rec.kind === 'pri_q_lunchbox' ? 'goblin_lunch' : 'goblin_hello');
    return { who: who, line: line };
  }
  function confiscated(u, inst, reason) {
    if (reason !== 'cleansed' || sim() || !active(u)) return;
    DD.FX.text(u, 'Gold star confiscated!', { color: '#ffb0a0', size: 14 });
    A().bark(u, 'confiscated');
  }

  // ---- AutoPlay ------------------------------------------------------------------------------------------------------
  /** What finishing her errand now is worth (the star only; the engine prices the biscuit in the same dry run). */
  function starWorth(u, s) {
    s = s || S();
    if (!s || !active(u) || !Q() || Q().stub) return 0;
    return AP_WORTH * Q().roundsLeft(s) + (hasItem(u, WAND) ? WAND_WORTH : 0);
  }
  /** n more specimens (pure; 0 unless open and not stuck), with the biscuit's heal when they would complete. */
  function bagWorth(u, q, n, withHeal, s) {
    if (!q || q.status !== 'open' || q.stuck || !(n > 0) || !(q.need > 0)) return 0;
    const left = q.need - q.have, per = starWorth(u, s) / q.need;
    return Math.min(n, left) * per + (withHeal && n >= left ? healWorth(u, healOf(u)) : 0);
  }
  /** The specimen's AutoPlay hint: hers, for her open errand (walking onto it bags it); anyone else 0. */
  function specimenHint(unit, obj, tl, s) {
    if (!isPri(unit) || !obj || !obj.data) return 0;
    s = s || S();
    const q = questOf(unit, s);
    if (!q || q.uid !== obj.data.q) return 0;
    return bagWorth(unit, q, 1, true, s);
  }
  /** Ending her turn on (x, y): the specimens within 1 of it, not on it (the step hint covers that tile). */
  function restValue(u, x, y) {
    const s = S();
    const q = questOf(u, s);
    if (!q || q.stuck || !q.data.spots || !q.data.spots.length) return 0;
    let n = 0;
    q.data.spots.forEach(function (p) { const d = Math.abs(p.x - x) + Math.abs(p.y - y); if (d === 1) n++; });
    return bagWorth(u, q, n, true, s);
  }
  /** Magic Missile (Plural)'s targets: nearest awake foes within r (no sight), ties lower HP + Block, then y, x. */
  function missileTargets(u, r) {
    const s = S();
    if (!s || !active(u)) return [];
    return s.units.filter(function (f) {
      return foeOf(u, f) && dist(u, f) <= r && !A().hasStatus(f, 'sleep') && !A().hasStatus(f, 'stealth');
    }).sort(function (a, b) { return dist(a, u) - dist(b, u) || ((a.hp || 0) + (a.block || 0)) - ((b.hp || 0) + (b.block || 0)) || byPos(a, b); });
  }
  function handQuick(ctx) {
    const u = ctx && ctx.user, p = ctx && ctx.target;
    if (!ctx || ctx.autoplay || !active(u) || !p) return 0;
    const s = S(), q = questOf(u, s);
    if (!q) return 0;
    const n = q.data.spots.filter(function (sp) { return dist(sp, p) <= 1; }).length;
    return bagWorth(u, q, n, true, s);
  }
  function showQuick(ctx) {
    if (!ctx || ctx.autoplay || !ctx.user) return 0;
    return 0.9 * ((ctx.L && ctx.L.per) || 0) * jar(ctx.user);
  }
  function labelQuick(ctx) {
    const u = ctx && ctx.user, f = ctx && ctx.targetUnit;
    if (!ctx || ctx.autoplay || !u || !f) return 0;
    const s = S(), q = questOf(u, s);
    if (!q || q.stuck || KIND_ERRANDS.indexOf(q.kind) < 0 || countsNow(DEATH[q.kind], f) || isBossUnit(s, f)) return 0;
    return 0.5 * starWorth(u, s) / Math.max(1, q.need);
  }
  function frostQuick(ctx) {
    const f = ctx && ctx.targetUnit;
    return !ctx || ctx.autoplay || !f || !A().hasStatus(f, 'wet') ? 0 : 4;
  }
  function missilesQuick(ctx) {
    const u = ctx && ctx.user, L = ctx && ctx.L;
    if (!ctx || ctx.autoplay || !active(u) || !L) return 0;
    const tg = missileTargets(u, L.r);
    if (!tg.length) return 0;
    const hit = {};
    for (let i = 0; i < L.n; i++) { const f = tg[i % tg.length]; hit[f.id] = (hit[f.id] || 0) + L.per; }
    let v = 0;
    tg.forEach(function (f) { const h = hit[f.id] || 0; v += Math.min(h, (f.hp || 0) + (f.block || 0)); if (h >= (f.hp || 0) + (f.block || 0)) v += 15; });
    return v;
  }
  function greaseQuick(ctx) { return !ctx || ctx.autoplay ? 0 : 1.5 * (ctx.foes || []).length; }

  // ---- FX painters (cosmetic, skipped while simulating; yaw-safe: billboards and circles, ground on view.local) -------
  function zoomOf(view) { return (view && view.zoom) || 1; }
  function clamp01(p) { return Math.max(0, Math.min(1, +p || 0)); }
  function ease(p) { p = clamp01(p); return 1 - (1 - p) * (1 - p); }
  function tileAt(p) { return { x: p.x, y: p.y, h: DD.FX.tileH ? DD.FX.tileH(p.x, p.y) : 0 }; }
  function fxCustom(p, ms, draw) {
    if (sim() || !p) return;
    DD.FX.custom('custom', { at: tileAt(p), ms: ms, layer: 'world', draw: draw });
  }
  /** A folded paper bird (two triangles and a crease), flapping by `flap` (0..1). */
  function paperBird(c, x, y, s, flap) {
    const w = 7 * s, f = (flap - 0.5) * 2;
    c.fillStyle = PAPER; c.strokeStyle = '#6a6458'; c.lineWidth = Math.max(0.6, 0.7 * s);
    c.beginPath(); c.moveTo(x - w, y); c.lineTo(x, y - 2 * s); c.lineTo(x + w, y); c.lineTo(x, y + 2.2 * s); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x, y - 1 * s); c.lineTo(x - w * 0.7, y - 5 * s * f); c.lineTo(x - w * 0.15, y); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x, y - 1 * s); c.lineTo(x + w * 0.7, y - 5 * s * f); c.lineTo(x + w * 0.15, y); c.closePath(); c.fill(); c.stroke();
  }
  function starPath(c, x, y, r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath();
  }
  /** Paper bird in: glides from 4 tiles up and to the side down to her hat; a dotted trail. */
  function birdIn(c, x, y, p) {
    const z = 1, k = ease(p), hx = x, hy = y - 46;
    const bx = hx - 60 * (1 - k), by = hy - 70 * (1 - k);
    c.save();
    c.globalAlpha *= p > 0.92 ? Math.max(0, (1 - p) / 0.08) : 1;
    c.fillStyle = 'rgba(247,241,225,0.6)';
    for (let i = 1; i < 5; i++) { const kk = Math.max(0, k - i * 0.06); c.beginPath(); c.arc(hx - 60 * (1 - kk), hy - 70 * (1 - kk), 1, 0, Math.PI * 2); c.fill(); }
    paperBird(c, bx, by, z, 0.5 + 0.5 * Math.sin(p * 40));
    c.restore();
  }
  /** Paper bird back: returns with a tiny gold star; at p 0.7 the star slaps onto the hat, then the bird flies off. */
  function birdBack(c, x, y, p) {
    const hx = x, hy = y - 46;
    c.save();
    const k = p < 0.7 ? ease(p / 0.7) : 1, off = p > 0.7 ? ease((p - 0.7) / 0.3) : 0;
    const bx = hx + 50 * (1 - k) + 40 * off, by = hy - 60 * (1 - k) - 50 * off;
    paperBird(c, bx, by, 1, 0.5 + 0.5 * Math.sin(p * 40));
    const sx = p < 0.7 ? bx : hx - 3, sy = p < 0.7 ? by + 4 : hy + 6, sr = p < 0.7 ? 2.4 : 2.4 + 3 * Math.max(0, 1 - (p - 0.7) / 0.15);
    starPath(c, sx, sy, sr); c.fillStyle = GOLD; c.fill(); c.strokeStyle = '#8a6a10'; c.lineWidth = 0.8; c.stroke();
    c.restore();
  }
  /** Red ink: the bird drops a note that unfolds, "See me." drawn as two red scribbles (no text on the canvas). */
  function redInk(c, x, y, p) {
    const k = ease(p), w = 16 * k, h = 11 * k, ny = y - 40 + 10 * k;
    c.save();
    c.globalAlpha *= p > 0.85 ? Math.max(0, (1 - p) / 0.15) : 1;
    c.fillStyle = PAPER; c.strokeStyle = '#6a6458'; c.lineWidth = 0.8;
    c.beginPath(); c.rect(x - w / 2, ny - h / 2, w, h); c.fill(); c.stroke();
    if (k > 0.5) {
      c.strokeStyle = INK; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x - w * 0.35, ny - h * 0.1);
      for (let i = 0; i <= 6; i++) c.lineTo(x - w * 0.35 + i * w * 0.11, ny - h * 0.1 + (i % 2 ? -2 : 1));
      c.stroke();
      c.beginPath(); c.moveTo(x - w * 0.2, ny + h * 0.25); c.lineTo(x + w * 0.3, ny + h * 0.25); c.stroke();
    }
    c.restore();
  }
  /** Mage Hand-Me-Down: a translucent indigo hand glides out to the tile, closes, comes back with a glint. */
  function drawHand(fromX, fromY) {
    return function (c, x, y, p) {
      const out = p < 0.5 ? ease(p / 0.5) : 1 - ease((p - 0.5) / 0.5);
      const hx = x, hy = y - 10 - 8 * Math.sin(out * Math.PI);
      c.save();
      c.globalAlpha *= 0.75;
      c.fillStyle = 'rgba(169,180,255,0.55)'; c.strokeStyle = '#3b44a8'; c.lineWidth = 1;
      const shut = p > 0.45 && p < 0.6 ? 0.4 : 1;
      c.beginPath(); c.ellipse(hx, hy, 5, 4, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(hx - 4.5 + i * 3, hy - 5 * shut, 1.1, 3 * shut, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
      c.fillStyle = '#6a3fa0'; c.beginPath(); c.rect(hx - 4, hy + 3, 8, 3); c.fill();
      if (p > 0.5) { c.fillStyle = GOLD; c.beginPath(); c.arc(hx + 2, hy - 1, 1.3, 0, Math.PI * 2); c.fill(); }
      c.restore();
    };
  }
  /** The bag: the specimen hops up and shrinks away. */
  function bagHop(look) {
    return function (c, x, y, p) {
      const h = Math.sin(clamp01(p) * Math.PI) * 14, r = 4 * (1 - 0.7 * clamp01(p));
      c.save();
      c.globalAlpha *= 1 - 0.6 * clamp01(p);
      c.fillStyle = LOOK_COLOR[look] || GOLD; c.strokeStyle = '#2a2418'; c.lineWidth = 0.8;
      c.beginPath(); c.arc(x, y - 4 - h, r, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    };
  }
  /** Show and Tell: a big jar silhouette rises over her, wobbles and sinks; something bobs inside. */
  function showJar(c, x, y, p) {
    const rise = p < 0.3 ? ease(p / 0.3) : p > 0.75 ? 1 - ease((p - 0.75) / 0.25) : 1, wob = Math.sin(p * 30) * 0.06;
    const H = 34 * rise, W = 13 * rise, by = y - 10;
    if (H < 1) return;
    c.save();
    c.translate(x, by); c.rotate(wob);
    c.fillStyle = 'rgba(190,225,255,0.35)'; c.strokeStyle = '#2a3550'; c.lineWidth = 1.2;
    c.beginPath(); c.rect(-W, -H, 2 * W, H); c.fill(); c.stroke();
    c.fillStyle = 'rgba(127,191,74,0.7)'; c.beginPath(); c.rect(-W + 1, -H * 0.45, 2 * W - 2, H * 0.45 - 1); c.fill();
    c.fillStyle = '#a0784a'; c.beginPath(); c.rect(-W * 0.6, -H - 4 * rise, W * 1.2, 4 * rise); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, -H * 0.3 + Math.sin(p * 9) * 2, 3 * rise, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1d1a2e'; c.beginPath(); c.arc(0, -H * 0.3 + Math.sin(p * 9) * 2, 1.3 * rise, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  /** Into the Jar!: a shadow grows, a mason jar drops, the lid screws on (a rotating ellipse: radially symmetric). */
  function giantJar(c, x, y, p, view) {
    const z = zoomOf(view);
    c.save();
    const sh = p < 0.4 ? ease(p / 0.4) : 1;
    c.fillStyle = 'rgba(30,30,60,' + (0.4 * sh * (p > 0.9 ? Math.max(0, (1 - p) / 0.1) : 1)).toFixed(3) + ')';
    c.beginPath(); c.ellipse(x, y, 52 * z * sh + 0.1, 26 * z * sh + 0.1, 0, 0, Math.PI * 2); c.fill();
    if (p >= 0.4) {
      const fall = p < 0.55 ? 1 - (p - 0.4) / 0.15 : 0, cy = y - 220 * z * fall, H = 50 * z, W = 26 * z;
      c.globalAlpha *= p > 0.9 ? Math.max(0, (1 - p) / 0.1) : 1;
      c.fillStyle = 'rgba(190,225,255,0.4)'; c.strokeStyle = '#2a3550'; c.lineWidth = 1.6 * z;
      c.beginPath(); c.moveTo(x - W, cy); c.lineTo(x - W, cy - H * 0.8); c.quadraticCurveTo(x - W, cy - H, x - W * 0.6, cy - H);
      c.lineTo(x + W * 0.6, cy - H); c.quadraticCurveTo(x + W, cy - H, x + W, cy - H * 0.8); c.lineTo(x + W, cy); c.closePath(); c.fill(); c.stroke();
      const turn = p > 0.6 ? Math.min(1, (p - 0.6) / 0.25) : 0;
      c.fillStyle = '#c9a030'; c.beginPath(); c.ellipse(x, cy - H - 3 * z, W * 0.7 * (0.85 + 0.15 * Math.cos(turn * Math.PI * 4)), 4 * z, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      if (p > 0.88) { c.fillStyle = PAPER; c.beginPath(); c.rect(x - W * 0.5, cy - H * 0.55, W, H * 0.25); c.fill(); c.stroke(); }
    }
    c.restore();
  }

  // ---- the sprite: stock humanoid + an overlay (hat three sizes too big, the paper bird, the star, the jar) ----------
  const P = { skin: '#8fd0a0', cloth: '#3f4bb8', cloth2: '#262c78', hat: INDIGO, hair: '#4a2e1f', metal: GOLD, eye: '#1d1a2e',
    accent: GOLD, outline: '#15112b', inner: '#f3ead2', leather: '#7a5230', boots: '#3a2a20', glass: 'rgba(190,225,255,0.35)',
    goo: GOO, paper: PAPER, star: GOLD, hand: 'rgba(169,180,255,0.55)' };
  const LOOK_COLOR = { corpse: '#b8b0a0', lunchbox: '#c0503a', tail: '#a07a68', femur: '#efe6d2', ooze: GOO, leaf: '#5aa04a', eye: '#f4f0e0',
    brimstone: '#e0602a', cog: '#c9a040', frozen: '#bfe8ff', splinter: '#a07a48', chalk: '#f4f4f0', souvenir: '#d05a8a' };
  /** The jar fill the painter shows (0-3): the FX-pinned value while FX play back, else her errand's progress; 1 in a gallery. */
  function jarShown(o) {
    const u = o && o.unit;
    if (!u || !Array.isArray(u.statuses)) return 1;
    const v = u.vis && u.vis.priJar;
    if (DD.FX && DD.FX.busy() && typeof v === 'number') return v;
    return Math.min(3, jar(u));
  }
  function birdShown(o) {
    const u = o && o.unit;
    if (!u || !Array.isArray(u.statuses)) return false;
    const v = u.vis && u.vis.priBird;
    if (DD.FX && DD.FX.busy() && typeof v === 'boolean') return v;
    return !!questOf(u);
  }
  function starShown(o) {
    const u = o && o.unit;
    if (!u || !Array.isArray(u.statuses)) return false;
    const v = u.vis && u.vis.priStar;
    if (DD.FX && DD.FX.busy() && typeof v === 'boolean') return v;
    return A().hasStatus(u, STAR);
  }
  function hashOf(id) { let h = 7; id = String(id || ''); for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 10007; return h; }
  function priOverlay(g, t, o) {
    if (!g || !g.head) return;
    o = o || {};
    const H = g.head, r = H.r, c = g.ctx, lying = (o.lying || 0) >= 0.5, still = !!o.still || lying;
    const walking = typeof o.walk === 'number' && !still;
    const hurt = g.pose === 'hurt', cast = g.pose === 'cast';
    const lw = Math.max(0.6, g.lw * 0.7);
    const ph = hashOf(o.unit && o.unit.id) / 1000;
    // 1. the hat three sizes too big: a wider brim low over one lens, a cone tip flopping forward, a sewn-on patch
    const tilt = hurt ? 0.25 : 0, sway = still ? 0 : Math.sin(t * 1.3) * 0.08 * (walking ? 2 : 1);
    if (!lying) {
      c.save();
      c.translate(H.x, H.y - r * 0.55); c.rotate(tilt); c.translate(-H.x, -(H.y - r * 0.55));
      g.ellipse(H.x - r * 0.05, H.y - r * 0.58, r * 1.95, r * 0.44, g.shade(P.hat, -0.18), g.outline);
      g.path(function (p) { p.moveTo(H.x - r * 1.7, H.y - r * 0.5); p.quadraticCurveTo(H.x, H.y - r * 0.22, H.x + r * 1.7, H.y - r * 0.5); }, null, g.rgba('#ffffff', 0.25), lw);
      const tx = H.x - r * 0.65, ty = H.y - r * 2.6;
      c.save();
      c.translate(tx, ty); c.rotate(0.9 + sway); c.translate(-tx, -ty);
      g.poly([[tx - r * 0.22, ty + r * 0.05], [tx + r * 0.22, ty - r * 0.05], [tx + r * 0.95, ty + r * 0.35]], P.hat, g.outline);
      g.line(tx - r * 0.05, ty, tx + r * 0.1, ty + r * 0.12, g.shade(P.hat, -0.3), lw);
      c.restore();
      g.rect(H.x + r * 0.05, H.y - r * 1.35, r * 0.42, r * 0.34, P.cloth2, g.outline, 0.4);
      g.line(H.x + r * 0.08, H.y - r * 1.3, H.x + r * 0.44, H.y - r * 1.06, g.rgba('#ffffff', 0.4), 0.4);
      // 3. the gold star sticker on the cone (symmetric), with a slow sparkle
      if (starShown(o)) {
        g.star(H.x - r * 0.3, H.y - r * 1.75, r * 0.34, P.star, g.outline, 5, 0.45);
        if (!still && ((t + ph) % 0.6) < 0.2) g.star(H.x - r * 0.12, H.y - r * 1.95, r * 0.14, '#ffffff', null, 4, 0.3);
      }
      // 2. the paper bird perched on the back of the brim while the errand is open
      if (birdShown(o)) {
        const bob = still ? 0 : Math.sin(t * 2.2 + ph) * 0.6, flap = !still && ((t + ph * 3) % 4) < 0.25;
        const bx = H.x - r * 1.45, by = H.y - r * 0.95 + bob, k = 1.7;   // a paper-white bird, big enough to read at zoom 1
        g.poly([[bx - r * 0.5 * k, by], [bx - r * 0.62 * k, by - r * 0.16 * k], [bx, by - r * 0.2 * k], [bx + r * 0.45 * k, by], [bx, by + r * 0.18 * k]], '#ffffff', g.outline, 0.5);
        g.poly([[bx, by - r * 0.1 * k], [bx - r * 0.3 * k, by - r * (flap ? 0.65 : 0.35) * k], [bx - r * 0.06 * k, by]], '#ffffff', g.outline, 0.5);
        g.line(bx - r * 0.5 * k, by, bx + r * 0.45 * k, by, g.rgba('#6a6458', 0.6), 0.4);
      }
      c.restore();
    }
    // 4. the specimen jar over the stock offhand flask: glass, cork, a label, murky fill 0-3, an eyeball bobbing
    const hb = g.hands && g.hands.back;
    let jx = hb && isFinite(hb.x) ? hb.x : -6, jy = hb && isFinite(hb.y) ? hb.y - 1 : -12;
    if (lying) { jx = 2; jy = -14; }
    const fill = Math.max(0, Math.min(3, jarShown(o)));
    g.rect(jx - 3, jy - 7, 6, 8, P.glass, g.outline, 1);
    for (let i = 0; i < fill; i++) g.rect(jx - 2.5, jy - 0.5 - (i + 1) * 2.1, 5, 2.1, g.rgba(P.goo, 0.7), null);
    if (fill >= 1) {
      const ey = jy - 2 - Math.min(fill, 3) + (still ? 0 : Math.sin(t * 1.7 + ph) * 0.5);
      g.circle(jx, ey, 1.1, '#ffffff', null);
      g.circle(jx + 0.4, ey, 0.5, P.eye, null);
    }
    g.line(jx - 2.6, jy - 6.6, jx - 2.6, jy - 1, g.rgba('#ffffff', 0.6), 0.4);
    g.rect(jx - 2, jy - 9, 4, 2.2, '#a0784a', g.outline, 0.4);
    g.rect(jx - 1.8, jy - 4.6, 3.6, 2, P.paper, null);
    g.line(jx - 1.3, jy - 3.6, jx + 1.3, jy - 3.9, '#6a6458', 0.3);
    const q = o.unit && Array.isArray(o.unit.statuses) ? recordOf(o.unit) : null;
    if (q && q.status === 'done') g.glow(jx, jy - 3, 6, GOLD, still ? 0.25 : 0.2 + 0.1 * Math.sin(t * 3));
    // 5. a gold star on the wand's tip; 6. cast: the wand sparkles and a faint indigo hand glows over her palm
    const hf = g.hands && g.hands.front;
    if (hf && isFinite(hf.x) && !lying) {
      const a = isFinite(hf.angle) ? hf.angle : 1.2, wx = hf.x + Math.sin(a) * 8, wy = hf.y - Math.cos(a) * 8;
      g.star(wx, wy, 1.6, P.star, null, 5, 0.45);
      if (cast) {
        g.glow(wx, wy, 5, GOLD, 0.5);
        g.ellipse(hf.x, hf.y - 2, 2.6, 2, P.hand, null);
      }
    }
    // lying: the hat tipped over her face, the bird (if any) standing on her belly
    if (lying) {
      g.ellipse(H.x, H.y, r * 1.2, r * 0.6, P.hat, g.outline);
      if (birdShown(o)) g.poly([[-2, -10], [1, -12], [4, -10], [1, -9]], P.paper, g.outline);
    }
  }
  const PRI_SPRITE = { base: 'humanoid', scale: 0.85, build: 'tiny', outfit: 'robe', palette: P,
    head: { size: 1.2, ears: 'goblin', hat: 'wizard', hair: 'braids', eyes: 'big', mouth: 'smile', face: 'glasses' },
    mainhand: 'wand', offhand: 'flask', extras: ['satchel'], overlay: priOverlay };

  // ---- the specimen painter (an object: billboard, symmetric glyphs, a slow gold sparkle) ---------------------------
  function drawSpecimen(g, obj, t) {
    const d = (obj && obj.data) || {}, look = d.look || 'corpse', col = LOOK_COLOR[look] || GOLD;
    t = t || 0;
    const sp = 0.5 + 0.5 * Math.sin(t * 2);
    g.ellipse(0, 0, 9, 3.5, 'rgba(0,0,0,0.28)');
    g.ellipse(0, 0, 10, 4, null, 'rgba(255,211,77,' + (0.25 + 0.35 * sp).toFixed(2) + ')');
    switch (look) {
      case 'chalk':
        // a big chalk X with a dark border so it reads on grey stone (and never like a bone prop)
        g.line(-12, -5, 12, 5, 'rgba(30,24,40,0.85)', 6.5); g.line(-12, 5, 12, -5, 'rgba(30,24,40,0.85)', 6.5);
        g.line(-12, -5, 12, 5, '#fbfbf6', 4); g.line(-12, 5, 12, -5, '#fbfbf6', 4);
        g.ellipse(0, 0, 15, 7, null, 'rgba(255,255,255,' + (0.3 + 0.3 * sp).toFixed(2) + ')');
        g.rect(10, -6, 3.4, 3.4, '#c9ced6', true, 1.2);
        break;
      case 'lunchbox':
        g.rect(-5.5, -7, 11, 7, col, true, 1.2); g.arc(0, -7, 2.6, Math.PI, Math.PI * 2, '#2a2418', 1);
        g.line(-5.5, -4, 5.5, -4, 'rgba(0,0,0,0.3)', 0.6);
        break;
      case 'tail': g.arc(0, -4, 4, 0.2, Math.PI * 1.7, col, 2.2); break;
      case 'femur':
        g.line(-5, -3, 5, -3, col, 2.4);
        [-5, 5].forEach(function (x) { g.circle(x, -4, 1.6, col, true); g.circle(x, -2, 1.6, col, true); });
        break;
      case 'ooze':
        g.rect(-3.5, -9, 7, 9, 'rgba(190,225,255,0.4)', true, 1.2); g.rect(-3, -5, 6, 4.6, col, null, 1); g.rect(-2.5, -10.6, 5, 2, '#a0784a', true, 0.4);
        break;
      case 'leaf':
        g.ellipse(-2.5, -3.5, 4, 2, col, true, -0.5); g.ellipse(3, -3, 3, 2, '#c84a3a', true);
        g.line(3, -1, 3, 0, '#efe6d2', 1.4);
        break;
      case 'eye': {
        const blink = (t % 3.3) < 0.15 ? 0.25 : 1;
        g.ellipse(0, -4, 4.5, 3.2 * blink, col, true); if (blink > 0.5) { g.circle(0.6, -4, 1.6, '#3a7ab0', null); g.circle(0.6, -4, 0.7, '#111111', null); }
        break;
      }
      case 'brimstone': g.circle(0, -3.5, 3.6, '#5a2a1a', true); g.circle(0, -3.5, 2.2, 'rgba(255,140,40,' + (0.5 + 0.4 * sp).toFixed(2) + ')', null); break;
      case 'cog':
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.circle(Math.cos(a) * 4, -4 + Math.sin(a) * 4, 1.2, col, null); }
        g.circle(0, -4, 3.6, col, true); g.circle(0, -4, 1.3, '#5a4a20', null);
        break;
      case 'frozen': g.rect(-5, -7, 10, 7, col, true, 2); g.line(-3, -6, 1, -2, '#ffffff', 0.7); break;
      case 'splinter': g.line(-5, -2, 5, -4, col, 2.2); g.line(-1, -3, -3, -5.5, col, 1.2); break;
      case 'souvenir':
        g.rect(-5, -8, 10, 8, col, true, 1.2); g.line(0, -8, 0, 0, GOLD, 1.6); g.line(-5, -4, 5, -4, GOLD, 1.6);
        g.ellipse(-2, -9, 2, 1.2, GOLD, true); g.ellipse(2, -9, 2, 1.2, GOLD, true);
        break;
      default:   // corpse: a small covered bundle with a toe tag (cartoon, never gore)
        g.ellipse(0, -3, 7, 3.6, col, true);
        g.line(-4, -4.5, 4, -4.5, 'rgba(0,0,0,0.25)', 0.6);
        g.line(6, -2, 8.5, -0.5, '#6a6458', 0.6); g.rect(7.5, -1.5, 3, 2, PAPER, true, 0.3);
    }
    if (d.nibbled) {   // a scalloped bite out of the top right corner, and a crumb
      g.circle(5.5, -7, 3, 'rgba(20,14,8,0.9)', null); g.circle(2.8, -7.6, 1.7, 'rgba(20,14,8,0.9)', null); g.circle(6, -3.8, 1.7, 'rgba(20,14,8,0.9)', null);
      g.circle(8, -1, 0.8, col, null);
    }
    if (d.labelled) { g.rect(-8, -9, 4.5, 3, '#ffe9a0', true, 0.4); g.line(-7.4, -7.5, -4.2, -7.5, INK, 0.6); }
    // the paper tag on a string, and a slow gold sparkle that says "pick me up"
    g.line(0, -7, -2, -11, '#6a6458', 0.5);
    g.rect(-4.4, -13.4, 4, 2.8, PAPER, true, 0.4);
    if (sp > 0.8) g.circle(3, -11 - sp * 2, 0.9 * sp, GOLD, null);
  }

  // ---- the marks the piece paints over units (shapes only: never text, never an emoji) -----------------------------
  function paintMark(g, t, mark, o) {
    const x = o.x, y = o.y + (o.bob || 0), m = mark && mark.mark;
    if (m === 'gift') {
      g.rect(x - 4, y - 8, 8, 7, GOLD, true, 1);
      g.line(x, y - 8, x, y - 1, INDIGO, 1.4); g.line(x - 4, y - 4.5, x + 4, y - 4.5, INDIGO, 1.4);
      g.ellipse(x - 2, y - 9, 2, 1.2, INDIGO, true); g.ellipse(x + 2, y - 9, 2, 1.2, INDIGO, true);
    } else if (m === 'acorn') {
      g.ellipse(x, y - 4, 3.4, 4, '#8a5a2b', true);
      g.ellipse(x, y - 7.4, 4, 1.8, '#5a3a1a', true);
      g.line(x, y - 9, x + 1, y - 11, '#5a3a1a', 1);
      g.circle(x - 1.2, y - 4.5, 0.8, GOLD, null);
    } else {   // jar
      g.rect(x - 3.4, y - 9, 6.8, 8, 'rgba(79,91,213,0.85)', true, 1.4);
      g.rect(x - 2.4, y - 11, 4.8, 2.2, '#a0784a', true, 0.4);
      g.line(x - 2, y - 8, x - 2, y - 3, GOLD, 0.8);
      g.circle(x + 1.2, y - 4, 1, GOLD, null);
    }
  }

  // ---- statuses ------------------------------------------------------------------------------------------------------
  DD.registerStatus({
    id: STAR, name: 'Gold Star', icon: '⭐', color: GOLD, type: 'buff', stacking: 'none', maxStacks: 1, decay: 'never',
    defaultTurns: -1, quest: 'reward',
    desc: function () { return '+1 AP at the start of each of her turns, for the rest of the fight (not while stunned). A gold star from her master, for a finished sidequest.'; },
    onRemove: confiscated,
    hooks: {
      onTurnStart: function (u, st) {
        const s = S();
        if (!holds(u, st) || !active(u) || A().isStunned(u) || !s) return;
        if (st.data && st.data.since === s.turn) return;   // landed at this very turn start: the "+1 AP now" paid it
        A().gainAp(u, 1);
      },
    },
  });
  DD.registerStatus({
    id: LABELLED, name: 'Labelled', icon: '🏷️', color: '#f2e3a0', type: 'debuff', stacking: 'none', maxStacks: 1, decay: 'never',
    defaultTurns: -1,
    desc: function () { return 'Labelled FRAGILE by Priscilla: it counts as any kind of foe for her sidequest. (The small print says RAT.)'; },
  });

  // ---- the specimen object ---------------------------------------------------------------------------------------------
  DD.registerObject({
    id: SPEC, name: 'Specimen', blocksMove: false, blocksLos: false, hp: 0, height: 0.3, targetable: false, color: GOLD,
    desc: 'Something Priscilla\'s sidequest wants. She bags it when she is on or next to it, or fetches it with Mage ' +
      'Hand-Me-Down. Nobody else wants it. Betty, a little.',
    autoplay: specimenHint, draw: drawSpecimen,
  });

  // ---- the quest kinds (core's registry, at load; the shared piece dispatches to them) ------------------------------
  function W(q, s) { return starWorth(herOf(q, s), s); }
  function ruleLine(q) {
    const D = DEATH[q.kind];
    if (D) return D.rule;
    if (q.kind === SPLINTERS) return 'Anything breakable that breaks drops one.';
    if (q.kind === FLOOR) return word(q.need) + ' of the three chalk Xs.';
    if (q.kind === SOUVENIR) {
      const tg = Object.keys(q.data.targets || {}).map(function (id) { return q.data.targets[id]; });
      const names = tg.map(function (e) { return e.name; }).join(' or ') || 'the big one';
      // rule 9: goblins (Grimble, the Bugbear Bouncer) shed no chunks: something falls out of them
      if (tg.length && tg.every(function (e) { return e.gob; })) return 'Something falls out of ' + names + ' each time it loses a quarter of its health.';
      return 'A chunk falls off ' + names + ' each time it loses a quarter of its health.';
    }
    if (q.kind === ACORN) return 'Phat Gus must give her an acorn (Fine, Have One).';
    return 'No sidequest this fight.';
  }
  const KIND_BASE = {
    owner: HERO, source: 'sidequest', public: false, keep: true,
    group: function (q, s) {
      const u = herOf(q, s);
      return { key: 'pri:' + q.holder, title: (u ? u.name : 'Priscilla') + '\'s sidequest', sub: 'from her master', icon: '📜' };
    },
    row: function (q) {
      if (q.kind === BLANK) return { icon: '📜', text: 'No sidequest this fight', progress: '—', tone: 'grey' };
      if (q.status === 'done') return { icon: '⭐', progress: '✓ Gold Star', tone: 'done' };
      if (q.status === 'failed') return { icon: '📜', progress: 'See me.', tone: 'bad' };
      return null;
    },
    tip: function (q, s) {
      const u = herOf(q, s);
      if (q.kind === BLANK) return ['Sidequest: none', BLANK_NOTE, '— her master (an illegible flourish)'];
      const out = ['Sidequest: ' + q.name + ' (' + Math.min(q.have, q.need) + '/' + q.need + ')', '"' + q.data.note + '"',
        '— her master (an illegible flourish)', ruleLine(q),
        'She bags them on or next to her, or by defeating the foe herself; Mage Hand-Me-Down fetches them.',
        (q.status === 'done' ? 'Earned: ⭐ Gold Star (+1 AP now and on each of her later turns) and she healed ' + healOf(u) + ' HP.'
          : q.status === 'failed' ? 'Missed reward: ⭐ Gold Star (+1 AP now and on each of her later turns) and she heals ' + healOf(u) + ' HP.'
          : 'Reward: ⭐ Gold Star (+1 AP now and on each of her later turns) and she heals ' + healOf(u) + ' HP.')];
      if (q.status === 'failed') out.unshift('Unfinished: no Gold Star.');
      if (q.data.curve) out.push('(graded on a curve)');
      return out;
    },
    onDone: function (q, s, claimant, how) { complete(q, s, claimant, how); },
    onFightEnd: function (q, s, result) { fightEnd(q, s, result); },
    stuck: function (q, s) { return stuck(q, s); },
    potential: function (q) { return q.data && q.data.spots ? q.data.spots.length : 0; },
    worth: function (q, s) { return q.kind === BLANK ? 0 : W(q, s); },
    endValue: function (q, s, unit, x, y) { return unit && unit.id === q.holder ? restValue(unit, x, y) : 0; },
    marks: function (q, s) {
      if (q.status !== 'open' || q.stuck) return [];
      if (DEATH[q.kind]) {
        const D = DEATH[q.kind];
        return s.units.filter(function (f) { return f.side === 'enemy' && active(f) && !isBossUnit(s, f) && countsNow(D, f); })
          .map(function (f) { return { unitId: f.id, mark: 'jar', color: INDIGO }; });
      }
      if (q.kind === SOUVENIR) {
        return Object.keys(q.data.targets).filter(function (id) { const u = unitIn(s, id); return active(u) && q.data.targets[id].chunks < MAX_CHUNKS; })
          .map(function (id) { return { unitId: id, mark: 'gift', color: GOLD }; });
      }
      if (q.kind === ACORN) {
        const g = s.units.filter(function (u) { return u.kind === 'hero' && u.defId === 'gus' && active(u); })[0];
        return g ? [{ unitId: g.id, mark: 'acorn', color: '#8a5a2b' }] : [];
      }
      return [];
    },
    paintMark: paintMark,
    report: function (q) { const d = q.data || {}; return { lost: num(d.lost), nibbled: num(d.nibbled), replaced: num(d.replaced), lap: q.status === 'done' && q.how === 'lap' ? 1 : 0 }; },
  };
  /** Her turn's end (AP already zeroed): a completion from here on banks its "+1 AP now" (apNow). */
  function turnEnded(q, s, unit) { if (unit && unit.id === q.holder && s) { const d = peek(unit); if (d) d.end = s.turn; } }
  function kind(id, extra) {
    const own = extra.hooks || {};
    const hooks = Object.assign({}, own, {
      onTurnStart: function (q, s) { replaceMissing(q, s); },
      onTurnEnd: function (q, s, unit) { turnEnded(q, s, unit); if (own.onTurnEnd) own.onTurnEnd.call(this, q, s, unit); },
    });
    const def = Object.assign({}, KIND_BASE, extra, { id: id, hooks: hooks });
    return DD.registerQuestKind(def);
  }
  DEATH_DEFS.forEach(function (D) {
    kind(D.id, { name: D.name, icon: D.icon, weight: D.w, label: D.label, note: D.note,
      hooks: { onAnyDeath: function (q, s, dead, d) { onDeath(q, s, dead, d); } } });
  });
  kind(SPLINTERS, { name: 'Splinters of Something', icon: '🪵', weight: 2, label: 'a splinter',
    onStart: function (q, s) { stampNew(q, s); if (!sim()) q.data.snap.forEach(function (e) { DD.FX.tile(e.x, e.y, 'pulse', { color: GOLD, parallel: true }); }); },
    hooks: { onSkillUsed: function (q, s) { scanBreakables(q, s); }, onTurnEnd: function (q, s) { scanBreakables(q, s); },
      onRoundStart: function (q, s) { scanBreakables(q, s); }, onObjectDestroyed: function (q, s) { scanBreakables(q, s); } } });
  kind(FLOOR, { name: 'Floor Samples', icon: '🧹', weight: 2, label: 'a floor sample', onStart: function (q, s) { placeXs(q, s); } });
  kind(SOUVENIR, { name: 'A Souvenir From the Big One', icon: '🎁', weight: 6, label: 'a souvenir',
    hooks: { onTakeDamage: function (q, s, d) { chunkCheck(q, s, d); } } });
  kind(ACORN, { name: 'One Acorn (Squirrel-Sourced)', icon: '🌰', weight: 1, label: null });
  kind(BLANK, { name: 'No sidequest this fight', icon: '📜', weight: 0, label: null,
    worth: function () { return 0; }, potential: function () { return 0; }, endValue: function () { return 0; }, marks: function () { return []; },
    onDone: function () {}, onFightEnd: function () {} });

  // ---- basic attack ------------------------------------------------------------------------------------------------
  DD.registerSkill({
    id: 'pri_missile', name: 'Magic Missile (Singular)', owner: HERO, icon: '✨', kind: 'spell', tags: ['ranged', 'arcane', 'missile'],
    ap: 1, cooldown: 0,
    levels: [{ dmg: 5 }],
    target: { type: 'unit', range: [1, 4], los: true, filter: 'enemy' },
    desc: function (L, user) { return 'Deal ' + L.dmg + ' damage to a foe within ' + reach(user, 'pri_missile', L, 4) + '.'; },
    flavor: 'It\'s supposed to be three missiles. It\'s one. It\'s a very determined one.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOf(u, f)) return;
      DD.FX.projectile(u, f, { kind: 'orb', color: '#a9b4ff', size: 0.6 });
      DD.FX.sound('magic', { vol: 0.5 });
      A().damage(u, f, ctx.L.dmg, { tags: ['arcane', 'missile'] });
      DD.FX.text(f, 'pew?', { color: '#a9b4ff', size: 12, parallel: true });
    },
  });

  // ---- starters ------------------------------------------------------------------------------------------------------
  DD.registerSkill({
    id: 'pri_hand', name: 'Mage Hand-Me-Down', owner: HERO, icon: '🖐️', kind: 'spell', tags: ['fetch', 'utility', 'arcane', 'quest'],
    ap: 1, cooldown: 0,
    levels: [{ range: 5, dmg: 3 }, { range: 5, dmg: 4 }, { range: 6, dmg: 4 }],   // h21:balance it2: I range 4 -> 5 (weak knob 1, T9); II flicks for 4 so the upgrade still shows
    target: {
      type: 'tile', range: function (L) { return [1, L.range]; }, los: false, filter: 'any',
      canTarget: function (ctx) {
        const u = ctx && ctx.user, p = ctx && ctx.target;
        if (!u || !p || !inFight(u)) return true;
        const f = G().unitAt(p.x, p.y);
        if (f && foeOf(u, f)) return true;
        const q = questOf(u);
        return q && q.data.spots.some(function (sp) { return dist(sp, p) <= 1; }) ? true : 'Nothing to fetch or flick there.';
      },
    },
    area: { shape: 'circle', size: 1 },
    desc: function (L, user) {
      return 'A spectral hand reaches a tile within ' + reach(user, 'pri_hand', L, L.range) + ' (no sight needed): it fetches every wanted specimen on or ' +
        'next to it, and flicks a foe standing there for ' + L.dmg + ' damage.';
    },
    flavor: 'Her master\'s old Mage Hand. It still has the ring tan. It\'s great at fetching. So is Priscilla.',
    forgetWarning: 'Your sidequest\'s best friend. Without it Priscilla walks to every specimen.',
    aiScore: handQuick,
    execute: function (ctx) {
      const u = ctx.user, p = ctx.target;
      if (!active(u) || !p) return;
      fxCustom(p, 650, drawHand(u.x, u.y));
      const n = collectAround(u, p, 1, 'hand');
      const f = G().unitAt(p.x, p.y);
      if (foeOf(u, f)) {
        A().damage(u, f, ctx.L.dmg, { tags: ['hand'] });
        DD.FX.text(f, 'flick!', { color: '#a9b4ff', size: 13, parallel: true });
      }
      if (n) A().maybeBark(u, 'bag', 0.3);
    },
  });

  DD.registerSkill({
    id: 'pri_frost', name: 'Ray of Frost (Mild Chill)', owner: HERO, icon: '❄️', kind: 'spell', element: 'frost', tags: ['ranged', 'frost', 'slow'],
    ap: 2, cooldown: 1,
    levels: [{ dmg: 7, turns: 1 }, { dmg: 9, turns: 1 }, { dmg: 10, turns: 2 }],
    target: { type: 'unit', range: [1, 5], los: true, filter: 'enemy' },
    desc: function (L, user) {
      return 'Deal ' + L.dmg + ' frost damage to a foe within ' + reach(user, 'pri_frost', L, 5) + ' and Slow it for ' + L.turns + ' ' + plural(L.turns, 'turn') +
        ' (−2 move). A Wet foe freezes solid.';
    },
    flavor: 'Not quite a Ray of Frost. More a ray of brisk. It still stings.',
    aiScore: frostQuick,
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOf(u, f)) return;
      DD.FX.beam(u, f, { color: BRISK });
      DD.FX.particles(f, { kind: 'ice', count: 10, parallel: true });
      DD.FX.sound('frost');
      A().damage(u, f, ctx.L.dmg, { element: 'frost', tags: ['frost', 'ray'] });
      if (active(f)) A().addStatus(f, 'slow', { turns: ctx.L.turns }, u);
      DD.FX.text(f, 'Brr!', { color: BRISK, size: 13, parallel: true });
      log('A mildly chilly ray hits ' + f.name + '.');
    },
  });

  // ---- the pool ---------------------------------------------------------------------------------------------------------
  DD.registerSkill({
    id: 'pri_missiles', name: 'Magic Missile (Plural)', owner: HERO, icon: '🎇', kind: 'spell', tags: ['arcane', 'missile', 'ranged', 'multi'],
    ap: 2, cooldown: 2,
    // keys n / per / r, never dmg: the quick estimate would read dmg as one hit on one target
    levels: [{ n: 3, per: 3, r: 5 }, { n: 3, per: 4, r: 5 }, { n: 4, per: 4, r: 5 }],
    target: { type: 'self' },
    canUse: function (ctx) {
      const u = ctx && ctx.user;
      if (!u || !inFight(u)) return true;
      return missileTargets(u, (ctx.L && ctx.L.r) || 5).length ? true : 'No awake foe within ' + ((ctx.L && ctx.L.r) || 5) + '.';
    },
    desc: function (L) {
      return word(L.n) + ' missiles she can\'t aim yet hit the ' + L.n + ' nearest awake foes within ' + L.r + ' (no sight needed), one each, for ' +
        L.per + ' damage; spare missiles go round again.';
    },
    flavor: 'She found the other missiles. She can\'t steer any of them.',
    aiScore: missilesQuick,
    execute: function (ctx) {
      const u = ctx.user, L = ctx.L;
      if (!active(u)) return;
      const tg = missileTargets(u, L.r);
      if (!tg.length) return;
      DD.FX.sound('magic');
      let k = 0;
      for (let i = 0; i < L.n; i++) {
        let f = null;
        for (let j = 0; j < tg.length && !f; j++) { const c = tg[(k + j) % tg.length]; if (foeOf(u, c)) { f = c; k = (k + j + 1) % tg.length; } }
        if (!f) break;
        DD.FX.projectile(u, f, { kind: 'orb', color: '#a9b4ff', size: 0.55, arc: (i % 2 ? 0.3 : -0.3), parallel: i > 0 });
        A().damage(u, f, L.per, { tags: ['missile', 'arcane'] });
      }
      log(u.name + '\'s magic missiles go wherever they like. Mostly at the enemy.');
    },
  });

  DD.registerSkill({
    id: 'pri_polymorph', name: 'Polymorph (Newt-ish)', owner: HERO, icon: '🐑', kind: 'spell', tags: ['ranged', 'control', 'sheep'],
    ap: 2, cooldown: function (L) { return L.cd; },
    levels: [{ range: 4, cd: 3 }, { range: 5, cd: 3 }, { range: 5, cd: 2 }],
    target: {
      type: 'unit', range: function (L) { return [1, L.range]; }, los: true, filter: 'enemy',
      canTarget: function (ctx) {
        const f = ctx && ctx.targetUnit;
        if (!f) return true;
        if (A().isBoss(f) || isBossUnit(S(), f)) return 'Too big to polymorph. She checked.';
        if (f.flags && f.flags.stunImmune) return 'It won\'t take the wool.';
        if (A().hasStatus(f, 'sheep')) return 'Already a sheep.';
        return A().immuneTo(f, 'sheep') ? 'It won\'t take the wool.' : true;
      },
    },
    desc: function (L, user) {
      return 'Turn a non-boss foe within ' + reach(user, 'pri_polymorph', L, L.range) + ' into a Sheep for its next turn: it can only move (2 tiles), ' +
        'uses no skills and loses any wind-up.';
    },
    flavor: 'She was going for a newt. It\'s a sheep. It\'s always a sheep.',
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOf(u, f)) return;
      DD.FX.particles(f, { kind: 'smoke', count: 12 });
      DD.FX.sound('magic', { vol: 0.6 });
      A().addStatus(f, 'sheep', { turns: 1 }, u);
      DD.FX.text(f, 'Baa?', { color: '#f2efe6', size: 14, parallel: true });
      A().maybeBark(u, 'sheep', 0.4);
      log(u.name + ' was going for a newt. ' + f.name + ' is a sheep.');
    },
  });

  DD.registerSkill({
    id: 'pri_grease', name: 'Grease (Kitchen Grade)', owner: HERO, icon: '🧈', kind: 'spell', tags: ['surface', 'oil', 'slow', 'aoe', 'arcane'],
    ap: 1, cooldown: 2,
    levels: [{ range: 4, turns: 1 }, { range: 5, turns: 1 }, { range: 5, turns: 2 }],
    target: { type: 'tile', range: function (L) { return [1, L.range]; }, los: true, filter: 'any' },
    area: { shape: 'circle', size: 1 },
    desc: function (L, user) {
      return 'Grease a tile within ' + reach(user, 'pri_grease', L, L.range) + ' and the tiles next to it: an Oil Slick for 5 turns (fire sets it ablaze). ' +
        'Foes standing in it are Slowed for ' + L.turns + ' ' + plural(L.turns, 'turn') + '.';
    },
    flavor: 'Kitchen grade. Do not ask whose kitchen.',
    aiScore: greaseQuick,
    execute: function (ctx) {
      const u = ctx.user;
      if (!active(u)) return;
      (ctx.tiles || []).slice().sort(byPos).forEach(function (p) {
        const t = G().tile(p.x, p.y);
        if (!t || !G().isWalkable(p.x, p.y, null) || G().terrain(t).liquid || (t.obj && G().objBlocksMove(t.obj))) return;
        A().setSurface(p.x, p.y, 'oil', 5);
      });
      if (!sim()) { DD.FX.particles(ctx.target, { kind: 'bubbles', count: 10, color: '#3a2a18' }); DD.FX.text(ctx.target, '*squelch*', { color: '#c9a070', size: 12 }); }
      DD.FX.sound('splash', { vol: 0.4 });
      ctx.foes.slice().sort(byPos).forEach(function (f) { if (foeOf(u, f)) A().addStatus(f, 'slow', { turns: ctx.L.turns }, u); });
      log(u.name + ' greases the floor. Her master\'s frying pan has never been so clean.');
    },
  });

  DD.registerSkill({
    id: 'pri_snowball', name: 'Snowball Swarm (Practice Size)', owner: HERO, icon: '☃️', kind: 'spell', element: 'frost', tags: ['frost', 'aoe', 'ranged'],
    ap: 2, cooldown: 2,
    levels: [{ dmg: 4 }, { dmg: 5 }, { dmg: 6 }],
    target: { type: 'tile', range: [1, 5], los: true, filter: 'any' },
    area: { shape: 'circle', size: 1 },
    desc: function (L, user) {
      return 'Practice-size snowballs hit every foe on or next to a tile within ' + reach(user, 'pri_snowball', L, 5) + ': ' + L.dmg +
        ' frost damage each. A Wet foe freezes solid.';
    },
    flavor: 'She was told not to put rocks in them. She didn\'t. Probably.',
    execute: function (ctx) {
      const u = ctx.user;
      if (!active(u) || !ctx.target) return;
      if (!sim()) (ctx.tiles || []).slice(0, 5).forEach(function (p, i) { DD.FX.projectile(u, p, { kind: 'rock', color: '#ffffff', arc: true, parallel: i > 0 }); });
      DD.FX.sound('frost');
      ctx.foes.slice().sort(byPos).forEach(function (f) {
        if (!foeOf(u, f)) return;
        A().damage(u, f, ctx.L.dmg, { element: 'frost', tags: ['frost', 'snowball', 'aoe'] });
        if (!sim()) DD.FX.particles(f, { kind: 'ice', count: 4, parallel: true });
      });
      log('A volley of practice-size snowballs. Somebody put a rock in one. Not her.');
    },
  });

  DD.registerSkill({
    id: 'pri_misty', name: 'Misty Step (Damp)', owner: HERO, icon: '🌫️', kind: 'move', tags: ['teleport', 'water', 'escape'],
    ap: 1, cooldown: 2,
    levels: [{ range: 3, wide: false }, { range: 4, wide: false }, { range: 4, wide: true }],
    target: {
      type: 'tile', range: function (L) { return [1, L.range]; }, los: false, filter: 'empty',
      canTarget: function (ctx) {
        const p = ctx && ctx.target, u = ctx && ctx.user;
        if (!p) return true;
        return !G().isDrop(p.x, p.y) && !G().hazardAt(p.x, p.y, u) ? true : 'The mist won\'t put you there.';
      },
    },
    canUse: function (ctx) {
      const u = ctx && ctx.user;
      if (!u || !inFight(u) || !A().cantMove(u)) return true;
      return 'Rooted. Even the mist won\'t take you.';
    },
    desc: function (L, user) {
      const r = reach(user, 'pri_misty', L, L.range);
      return L.wide ? 'Teleport to an empty tile within ' + r + ' (no sight needed). The tile you left and the tiles next to it become Puddles; foes standing there get Wet.' :
        'Teleport to an empty tile within ' + r + ' (no sight needed). The tile you left becomes a Puddle: anyone who enters it gets Wet.';
    },
    flavor: 'Misty Step, but she hasn\'t mastered the misty part. It\'s mostly damp.',
    execute: function (ctx) {
      const u = ctx.user, to = ctx.target;
      if (!active(u) || !to) return;
      const from = { x: u.x, y: u.y };
      if (!sim()) DD.FX.particles(from, { kind: 'smoke', count: 10, color: '#c9d6e8' });
      if (!A().teleport(u, to.x, to.y, { fx: false })) return;
      if (!sim()) { DD.FX.jump(u, from, to, { ms: 260 }); DD.FX.particles(to, { kind: 'smoke', count: 10, color: '#c9d6e8', parallel: true }); }
      DD.FX.sound('splash');
      const tiles = ctx.L.wide ? [from].concat(RING1.map(function (o) { return { x: from.x + o[0], y: from.y + o[1] }; })) : [from];
      tiles.forEach(function (p) {
        const t = G().tile(p.x, p.y);
        if (!t || !G().isWalkable(p.x, p.y, null) || G().terrain(t).liquid || (t.obj && G().objBlocksMove(t.obj))) return;
        A().setSurface(p.x, p.y, 'water', 3);
        if (!ctx.L.wide) return;
        const f = G().unitAt(p.x, p.y);
        if (foeOf(u, f)) A().addStatus(f, 'wet', { turns: 1 }, u);
      });
      A().maybeBark(u, 'misty', 0.4);
    },
  });

  DD.registerSkill({
    id: 'pri_show_tell', name: 'Show and Tell', owner: HERO, icon: '🫙', kind: 'attack', element: 'psychic', tags: ['ranged', 'psychic', 'jar'],
    ap: 2, cooldown: 2,
    levels: [{ dmg: 5, per: 2 }, { dmg: 6, per: 3 }, { dmg: 8, per: 3 }],
    target: { type: 'unit', range: [1, 4], los: true, filter: 'enemy' },
    desc: function (L, user) {
      let s = 'Show a foe within ' + reach(user, 'pri_show_tell', L, 4) + ' your specimen jar: ' + L.dmg + ' psychic damage, +' + L.per +
        ' for each specimen you bagged this fight.';
      if (user && inFight(user)) s += ' (now: ' + (L.dmg + L.per * jar(user)) + ')';
      return s;
    },
    flavor: '"And THIS is a tail, and THIS one is—" The foe would like to leave.',
    aiScore: showQuick,
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOf(u, f)) return;
      fxCustom(u, 700, showJar);
      DD.FX.text(f, 'Ew!', { color: GOO, size: 14, parallel: true });
      A().damage(u, f, ctx.L.dmg + ctx.L.per * jar(u), { element: 'psychic', tags: ['psychic', 'jar'] });
      log(u.name + ' shows ' + f.name + ' her specimen jar. ' + f.name + ' would like to go home now.');
    },
  });

  DD.registerSkill({
    id: 'pri_label', name: 'Label Maker', owner: HERO, icon: '🏷️', kind: 'utility', tags: ['debuff', 'vulnerable', 'label', 'quest'],
    ap: 1, cooldown: function (L) { return L.cd; },
    levels: [{ turns: 1, cd: 2 }, { turns: 2, cd: 2 }, { turns: 2, cd: 1 }],
    target: { type: 'unit', range: [1, 5], los: true, filter: 'enemy' },
    desc: function (L, user) {
      return 'Label a foe within ' + reach(user, 'pri_label', L, 5) + ' FRAGILE: it is Vulnerable for ' + L.turns + ' ' + plural(L.turns, 'turn') +
        ' (+25% damage taken), and for the rest of the fight it counts as any kind of foe for your sidequest.';
    },
    flavor: 'Everything\'s a specimen if you label it confidently enough.',
    aiScore: labelQuick,
    execute: function (ctx) {
      const u = ctx.user, f = ctx.targetUnit;
      if (!foeOf(u, f)) return;
      if (!sim()) DD.FX.projectile(u, f, { kind: 'note', color: '#ffe9a0' });
      A().addStatus(f, 'vulnerable', { turns: ctx.L.turns }, u);
      A().addStatus(f, LABELLED, {}, u);
      DD.FX.text(f, 'FRAGILE', { color: '#ffe9a0', size: 13, parallel: true });
      A().maybeBark(u, 'label', 0.3);
      log(u.name + ' labels ' + f.name + ' FRAGILE. The small print says RAT. Nobody will check.');
    },
  });

  // ---- signature -------------------------------------------------------------------------------------------------------
  DD.registerSkill({
    id: 'pri_jar', name: 'Into the Jar!', owner: HERO, icon: '🫙', kind: 'attack', tags: ['aoe', 'jar', 'signature', 'execute'],
    ap: 2, cooldown: 0, hype: 100,
    levels: [{ dmg: 15, jar: 10 }],
    target: { type: 'tile', range: [0, 5], los: false, filter: 'any' }, area: { shape: 'circle', size: 1 },
    desc: function (L, user) {
      return 'A giant specimen jar slams down on a tile within ' + reach(user, 'pri_jar', L, 5) + ' (no sight needed): every foe on or next to it takes ' +
        L.dmg + ' damage, then each non-boss foe there with ' + L.jar + ' HP or less is defeated: jarred (a goblin is sent home instead).';
    },
    flavor: 'She asked for a bigger jar for her birthday. Be careful what you wish for.',
    execute: function (ctx) {
      const u = ctx.user, p = ctx.target;
      if (!active(u) || !p) return;
      const s = S();
      DD.FX.banner('INTO THE JAR!', { sub: 'Labelled. Dated. Sealed.', color: GOLD });
      DD.FX.sound('swoop');
      fxCustom(p, 1300, giantJar);
      DD.FX.shake(7, 360);
      DD.FX.sound('explosion');
      const foes = ctx.foes.slice().sort(byPos);
      foes.forEach(function (f) { if (foeOf(u, f)) A().damage(u, f, ctx.L.dmg, { tags: ['jar', 'signature'] }); });
      foes.forEach(function (f) {
        if (!foeOf(u, f) || isBossUnit(s, f) || A().isBoss(f) || f.hp > ctx.L.jar) return;
        if (isGoblin(f)) {
          if (!sim()) DD.FX.particles(f, { kind: 'smoke', count: 8, parallel: true });
          A().kill(f, u, { cause: 'skill', tags: ['jar', 'home'], text: 'SENT HOME!' });
        } else A().kill(f, u, { cause: 'skill', tags: ['jar'], text: 'JARRED!' });
      });
      A().bark(u, 'signature');
      log('Into the jar! ' + u.name + '\'s master will be thrilled. Probably.');
    },
  });

  // ---- passive: Sidequest! ----------------------------------------------------------------------------------------------
  /** The passive's text with her live numbers (null: 5 HP); liveDesc adds this fight's errand and the report card. */
  function passiveDesc(user) {
    return 'Each fight her master sends a sidequest: collect things. She bags them on or next to her (within 2 tiles of her when the fight is won), ' +
      'or by defeating the foe herself. Done: a Gold Star (+1 AP now and each later turn) and she heals ' + healOf(user) + ' HP.';
  }
  function liveDesc(who) {
    let s = passiveDesc(who || null);
    if (who && inFight(who)) {
      const q = recordOf(who);
      if (q) s += q.kind === BLANK ? ' This fight: the note is blank.' : ' This fight: ' + q.name + ' (' + Math.min(q.have, q.need) + '/' + q.need + ').';
    }
    const rh = who && (who.runHero || (who.priReport ? who : null));
    const r = rh && rh.priReport;
    if (r && r.quests > 0) s += ' Report card: ' + r.stars + ' gold ' + plural(r.stars, 'star') + ' from ' + r.quests + ' ' + plural(r.quests, 'sidequest') + '.';
    return s;
  }
  const PASSIVE = {
    name: 'Sidequest!', icon: '📜',
    desc: passiveDesc(null),
    liveDesc: liveDesc,
    hooks: {
      onCombatStart: drawSidequest,
      onTurnStart: myTurnStart,
      onEnterTile: entered,
      onStatusApplied: acornIn,
      onCombatEnd: cardDone,   // READS her record only (an errand done mid-fight gets its report card); kinds decide fates
    },
  };

  // ---- hero ---------------------------------------------------------------------------------------------------------------
  DD.registerHero({
    id: HERO, name: 'Priscilla', epithet: 'the Fetching', race: 'Goblin', cls: 'Wizard (Apprentice)',
    role: 'Frost & errands · a sidequest every fight', complexity: 2,
    blurb: 'A goblin apprentice wizard in a hat three sizes too big, whose master is always somewhere else. Every fight a ' +
      'paper bird brings her a sidequest: corpses, tails, floor samples, a chunk of the biggest monster in the room. She ' +
      'is still learning her spells, but she is excellent at fetching, and a gold star makes her unstoppable.',
    color: INDIGO, unlock: null, pronoun: 'she',
    stats: { hp: 24, ap: 3, mov: 4, armor: 0, init: 2 }, growth: { hp: 4 }, flags: {}, resist: {},
    sprite: PRI_SPRITE,
    basic: 'pri_missile', signature: 'pri_jar',
    passive: PASSIVE,
    startingSkills: ['pri_hand', 'pri_frost'],
    skillPool: ['pri_hand', 'pri_frost', 'pri_missiles', 'pri_polymorph', 'pri_grease', 'pri_snowball', 'pri_misty', 'pri_show_tell', 'pri_label'],
    summons: [],
    barks: {
      select: ['Priscilla, apprentice wizard! I fetch. I also cast. Mostly fetch.', 'Got my jar, got my list, got my hat. Let\'s go!',
        'Ooh, a field trip! I\'ll take notes. And samples.', 'My master says I\'m "adequate". That\'s practically a medal!',
        'Apprentice reporting! What are we collecting today?'],
      start: ['Hang on, the bird\'s here. Ooh. Okay. That\'s disgusting. On it!', 'New sidequest! My master\'s handwriting is getting worse.',
        'Fight first. Errand second. Gold star third.', 'Everybody please try not to damage the specimens.', 'Fresh jar, fresh list, fresh fight!'],
      move: ['Running an errand! Excuse me! Coming through!', 'On my way! Mind the jar!', 'Hat\'s slipping. Hat\'s slipping. Got it.',
        'Errand-running is basically cardio.', 'Left, right, don\'t trip on the robe.'],
      kill: ['Sorry! Nothing personal! Specimen business!', 'Got one! Wait, do I need that one?', 'That counts as practical experience, right?',
        'Ooh, textbook. Literally. It\'s in chapter two.', 'Into the jar you go! If you qualify.'],
      hurt: ['Ow! Careful, I\'m carrying GLASS!', 'Hey! Not the hat!', 'That\'s going in my incident report!',
        'Ow! Nobody mentioned THIS part of the apprenticeship!'],
      lowhp: ['Okay, this errand is getting dangerous.', 'I\'d like to request an extension.', 'Not good. Very not good. Where\'s my biscuit?',
        'If I fall, finish my list. Please.'],
      downed: ['Tell my master... I tried...', 'Don\'t let anyone... eat my specimens...', 'Is this... going on my report card...?', 'Mark me... absent...'],
      revive: ['I\'m up! Nobody touched my jar, right?', 'Back! I didn\'t drop anything! ...I dropped everything.',
        'Thanks! You\'re going in my thank-you letter.', 'Okay! Where was I? Right. The list.'],
      ally_down: ['{downed}! Get up! I can\'t carry you AND the jar!', 'Get up, {downed}! You\'re not a specimen yet!',
        'Someone\'s down! That\'s not on my list!', 'Medic! Do we have a medic? I only do fetching!'],
      levelup: ['I learned a new spell! Well, I read about it.', 'Level up! That\'s going in my next letter home.',
        'I\'m basically a journeyman now. Basically.', 'A new level! I\'ll practise on a sheep.'],
      victory: ['We won! And I got everything on my list! Mostly!', 'Great teamwork! Can I keep the leftovers? For science?',
        'Victory! I\'ll write this up in triplicate.', 'Done! Time to post my samples home.'],
      idle: ['Sparrow, you\'re a goblin caster too! Blood magic? So advanced!', 'Phat Gus, could I have ONE acorn? For science? ...No? Okay.',
        'Betty, please stop eating my specimens. That one was LABELLED.', 'Josiah, you collect samples too? Professional respect.',
        'Master Dorkhai, do guildmasters give gold stars? Asking for me.', 'My master says idle hands make bad specimens. So I\'m busy.'],
      signature: ['Into the jar! All of you! Labelled and everything!', 'This is the BIG jar. I\'ve been saving it.',
        'Hold still! HOLD STILL! Lid\'s going on!', 'Okay, I am NOT allowed to use this jar. Using it anyway!', 'Extra credit! EXTRA CREDIT!'],
      swap: ['Scoot, {ally}! I saw something gross over there.', 'Swap you, {ally}! I need to be where the specimens are.',
        'Mind the jar, {ally}! It\'s full of... don\'t ask.'],
      note: ['Ooh, a new note! ...Ew. Okay!', 'My master wants WHAT? Fine. Fine!', 'A shopping list! I love a shopping list!',
        'Is that a G or a drawing of a corpse? Oh. It\'s both.'],
      bag: ['Into the jar!', 'Got it! Label later!', 'Specimen secured!', 'That\'s one! Don\'t wiggle. You can\'t. Good.'],
      goldstar: ['A GOLD STAR! I\'m framing this!', 'Gold star! My master LIKES me!', 'Gold star! Everyone saw that, right? RIGHT?'],
      fail: ['My master is going to write "See me." Again.', 'Incomplete. That\'s fine. That\'s FINE.', 'I\'ll say the dog ate my specimens.'],
      nibbled: ['Betty! That was a SPECIMEN!', 'Betty, stop. That\'s EVIDENCE. Of science.', 'Betty, it\'s for my master, not for you!'],
      sheep: ['Newt! Newt! ...Sheep. Close enough.', 'Baa? I was going for "ribbit".', 'It\'ll get better. Probably.'],
      acorn: ['Phat Gus SHARED! Write it down! Nobody will believe this!', 'An acorn! Phat Gus, you\'re my favourite squirrel!'],
      quest_given: ['Not my master, but I\'ll take the work!', 'Another list? I LOVE a list!', 'Does this one come with a gold star too?'],
      lost: ['Nooo, it fell in! My master will hear of this!', 'Down the pit. Of course. Of COURSE.'],
      confiscated: ['My GOLD STAR! You can\'t confiscate a... oh. You can.', 'That was EARNED! I have it in writing!',
        'Hey! Give that back! It\'s from my master!'],
      goblin_hello: ['Hi! Tell everyone back home I\'m doing great!', 'It\'s an APPRENTICESHIP. It\'s completely different.'],
      goblin_lunch: ['Nothing personal! I just need your lunchbox.', 'Hi! Lovely lunchbox! Is it spare?'],
      label: ['There. It says FRAGILE now.', 'Labelled! Very official.', 'Handle with care. Or don\'t. Mostly don\'t.'],
      misty: ['Misty Step! It\'s more of a puddle step.', 'Poof! Well. Drip.', 'Back in a splash!'],
    },
  });

  // ---- hero items (legendary weapon, rare trinket, rare armor) --------------------------------------------------------------
  DD.registerItem({
    id: WAND, name: 'Wand of Extra Credit', slot: 'weapon', rarity: 'legendary', icon: '🪄', hero: HERO,
    stats: { dmg: 0.1 },
    desc: '+10% damage. When Priscilla completes her sidequest, her cooldowns reset.',
    flavor: 'Covered in stickers. Every sticker is a gold star. Some are drawn on in crayon.',
    hooks: {},   // complete() reads it (only while the fight is on: never at the victory lap)
  });
  DD.registerItem({
    id: CURVE, name: 'Graded on a Curve', slot: 'trinket', rarity: 'rare', icon: '📈', hero: HERO,
    stats: {},
    desc: 'Priscilla\'s sidequests need one fewer thing (at least 1).',
    flavor: 'Her master grades on a curve. Priscilla is the whole curve. Priscilla is the only student.',
    hooks: {},   // needOf reads it at the draw
  });
  DD.registerItem({
    id: ROBE, name: 'Robe With a Biscuit Pocket', slot: 'armor', rarity: 'rare', icon: '👘', hero: HERO,
    stats: { hp: 5 },
    desc: '+5 max HP. Her Gold Star\'s biscuit heals 3 more HP.',
    flavor: 'Three sizes too big, like the hat. The pocket is exactly one biscuit wide.',
    hooks: {},   // healOf reads it: the same heal made bigger (tests/sim/sim.js WORN['lift:priscilla'])
  });

  // ---- loading-screen tips ----------------------------------------------------------------------------------------------------
  DD.registerNarration('tips', [
    'Priscilla\'s master sends a sidequest every fight. Finish it early: her Gold Star is +1 AP every turn.',
    'Priscilla bags specimens on or next to her. Foes she defeats herself go straight into her jar.',
    'A Wet foe hit by frost freezes solid. Priscilla\'s Misty Step leaves a puddle where she was.',
  ]);

  // ---- test / debug API ---------------------------------------------------------------------------------------------------------
  DD.Priscilla = {
    HERO: HERO, STAR: STAR, LABELLED: LABELLED, SPEC: SPEC, BLANK: BLANK, QUESTS: ORDER.slice(), DEATH: DEATH, BOSS_NOTES: BOSS_NOTES,
    REPLIES: REPLIES, EARLY: EARLY, FAILS: FAILS, PS: PS, BLANK_NOTE: BLANK_NOTE, GOBLIN_LINES: GOBLIN_LINES, GRIMBLE_LINE: GRIMBLE_LINE,
    PRI_SPRITE: PRI_SPRITE, PASSIVE: PASSIVE, HEAL_BASE: HEAL_BASE, ROBE_HEAL: ROBE_HEAL, REACH: REACH, LAP: LAP, AP_WORTH: AP_WORTH,
    survey: survey, eligibleFor: eligibleFor, needOf: needOf, questOf: questOf, recordOf: recordOf, noteFor: noteFor, weightOf: weightOf,
    /** Pin an errand for the suites: set before a sandbox fight's combat start through the unit's data (see force()). */
    force: function (kindId) { forcedKind = kindId || null; },
    draw: drawSidequest, spotFor: spotFor, solidFloor: solidFloor, chunkSpot: chunkSpot, xCandidates: xCandidates, xFeasible: xFeasible,
    onDeath: onDeath, place: place, bag: bag, bagAround: bagAround, collectAround: collectAround, scanBreakables: scanBreakables,
    replaceMissing: replaceMissing, complete: complete, healOf: healOf, jar: jar, stuck: stuck, starWorth: starWorth, bagWorth: bagWorth,
    specimenHint: specimenHint, restValue: restValue, missileTargets: missileTargets, report: reportCard, grade: grade,
    goblinGag: goblinGag, isGoblin: isGoblin, isBossUnit: isBossUnit, passiveDesc: passiveDesc, liveDesc: liveDesc,
    jarShown: jarShown, birdShown: birdShown, starShown: starShown,
    painters: { priOverlay: priOverlay, drawSpecimen: drawSpecimen, paintMark: paintMark, birdIn: birdIn, birdBack: birdBack, redInk: redInk,
      drawHand: drawHand(0, 0), bagHop: bagHop('corpse'), showJar: showJar, giantJar: giantJar },
    LOOKS: Object.keys(LOOK_COLOR),
  };
})();
