/* Dungeons and Degenerates — tests/docs_tests.js (docs + tools owner)
 * The docs quote the game: DESIGN / ARCHITECTURE / v2-digest lines that the playtests caught drifting are checked
 * against the registered defs and DD.Balance, and the campaign sim's stall accounting (tests/sim/sim.js) is tested.
 * Docs are read with a synchronous file:// request (tools/test.sh runs Chrome with --allow-file-access-from-files);
 * a page that can't read them skips those suites. The checks only test what the docs CLAIM, so a content owner who
 * adds a skill or a key never fails here; one who changes a number the docs quote does (update the doc line).
 * Also the v2-digest §2 kit generator: tools/test.sh "suite=docs: v2-digest&kits=1&verbose=1" prints every kit line.
 */
(function () {
  'use strict';
  const DD = window.DD;
  const T = window.DD_TEST;
  if (!T || !T.suite) return;

  // ---- reading the docs -------------------------------------------------------------------------------------------
  const cache = {};
  /** A project file's text, or null when this page can't read files. */
  function readFile(path) {
    if (Object.prototype.hasOwnProperty.call(cache, path)) return cache[path];
    let text = null;
    try {
      const x = new XMLHttpRequest();
      x.open('GET', (window.DD_BASE || '../') + path, false);
      if (x.overrideMimeType) x.overrideMimeType('text/plain; charset=utf-8');
      x.send();
      if ((x.status === 0 || x.status === 200) && x.responseText) text = x.responseText;
    } catch (e) { text = null; }
    cache[path] = text;
    return text;
  }
  /** The section that starts with the heading line `head` ('## 5.' / '### 4.2'), up to the next heading of its level. */
  function section(text, head) {
    const lines = String(text || '').split(/\r?\n/);
    const i = lines.findIndex(function (l) { return l.indexOf(head) === 0; });
    if (i < 0) return '';
    const level = /^#+/.exec(head)[0].length;
    let j = i + 1;
    for (; j < lines.length; j++) { const m = /^(#+) /.exec(lines[j]); if (m && m[1].length <= level) break; }
    return lines.slice(i, j).join('\n');
  }
  /** Whitespace folded to single spaces (doc lines wrap at 120 columns). */
  function flat(s) { return String(s || '').replace(/\s+/g, ' '); }
  /** The docs, or null (and the suite skips) when they can't be read here. */
  function docs(t, paths) {
    const out = {};
    for (let i = 0; i < paths.length; i++) {
      const s = readFile(paths[i]);
      if (!s) { t.skip('this page can\'t read ' + paths[i] + ' (run it through tools/test.sh)'); return null; }
      out[paths[i]] = s;
    }
    return out;
  }
  /** "1.15" / "0.9" / "1": a multiplier the way the docs print it after "×". */
  function mult(n) { return String(Math.round(n * 1000) / 1000); }
  /** A hero-side skill def by its display name (heroes, generic, summons; never an enemy's). */
  function heroSkillNamed(name) {
    const defs = DD.defs.skills || {};
    const ids = Object.keys(defs);
    for (let i = 0; i < ids.length; i++) {
      const d = defs[ids[i]];
      if (d && d.name === name && d.owner !== 'enemy' && !/^test_/.test(d.id)) return d;
    }
    return null;
  }

  // ---- the v2-digest §2 kit generator (it was .tmp/docs/kits.js; heroes-10: the cost reads the skill's own AP) -------
  const ORDER = ['zarathor', 'syllamin', 'marbles', 'marwyn', 'ellaria', 'josiah', 'sparrow', 'corelos', 'slate', 'buga',
    'kiri', 'betty', 'basanos', 'valdris', 'hjalmar', 'pebbles'];
  const SHE = { ellaria: 1, sparrow: 1, kiri: 1 };
  /** The three level descs merged: numbers that differ become a/b/c when the wording is the same. */
  function mergedDesc(def) {
    const n = Math.max(1, (def.levels || []).length);
    const d = [1, Math.min(2, n), Math.min(3, n)].map(function (lv) { return DD.skillDesc(def, lv, null); });
    if (d[0] === d[1] && d[1] === d[2]) return d[0];
    const skel = d.map(function (s) { return s.replace(/\d+(\.\d+)?/g, '#'); });
    if (skel[0] === skel[1] && skel[1] === skel[2]) {
      const nums = d.map(function (s) { return s.match(/\d+(\.\d+)?/g) || []; });
      let i = 0;
      return d[0].replace(/\d+(\.\d+)?/g, function () {
        const a = nums[0][i], b = nums[1][i], c = nums[2][i];
        i++;
        return a === b && b === c ? a : a + '/' + b + '/' + c;
      });
    }
    return d[0] + ' **III:** ' + d[2];
  }
  /**
   * The cost the engine charges, level I→III: the def's own `ap` / `hpCost` / `cooldown` / `charges` (numbers or
   * (L, user) => n, read the way DD.Combat.costOf / cooldownOf do). Never `levels[i].ap`: a level's `ap` is a number
   * the skill uses (Campaign Promise's AP granted), not what it costs.
   */
  function kitCost(def) {
    const n = Math.max(1, (def.levels || []).length);
    const L1 = DD.skillLevel(def, 1), L3 = DD.skillLevel(def, Math.min(3, n));
    function v(key, fb) {
      const a = DD.resolve(def[key], L1, null, fb), c = DD.resolve(def[key], L3, null, fb);
      if (a === undefined || a === null) return null;
      return a === c ? String(a) : a + '→' + c;
    }
    const parts = [];
    const ap = v('ap', def.owner === 'enemy' ? 0 : 1); if (ap !== null) parts.push(ap + ' AP');
    const hp = v('hpCost', 0); if (hp !== null && hp !== '0') parts.push(hp + ' HP');
    if (def.hype) parts.push(def.hype + ' Hype');
    const cd = v('cooldown', 0); if (cd !== null && cd !== '0') parts.push('cd ' + cd);
    const ch = v('charges', 0); if (ch !== null && ch !== '0') parts.push(ch + (ch === '1' ? ' charge' : ' charges'));
    return parts.join(', ');
  }
  function kitLine(def, tag) {
    if (!def) return '- (missing)';
    return '- **' + def.name + '** `' + def.id + '`' + (tag ? ' ' + tag : '') + ' (' + kitCost(def) + '): ' + mergedDesc(def).replace(/\s+/g, ' ');
  }
  /** Every hero's kit in the digest §2 format (the generator; print it with kits=1). */
  function kits() {
    const out = [];
    ORDER.forEach(function (id) {
      const h = DD.getHero(id);
      if (!h) { out.push('### ' + id + ' MISSING'); return; }
      const st = h.stats;
      out.push('### ' + h.name + (h.epithet ? ' ' + h.epithet : '') + ' (`' + id + '`, ' + (SHE[id] ? 'she/her' : 'he/him') + ')');
      out.push('*' + (h.role || '') + '* · ' + st.hp + ' HP (+' + ((h.growth && h.growth.hp) || 0) + '/lvl) · move ' + st.mov + ' · armor ' + (st.armor || 0) +
        ' · init ' + (st.init >= 0 ? '+' : '') + st.init +
        (h.flags && Object.keys(h.flags).length ? ' · flags ' + Object.keys(h.flags).filter(function (k) { return h.flags[k]; }).join(', ') : ''));
      if (h.passive) out.push('- *Passive* **' + h.passive.name + '**: ' + String(typeof h.passive.desc === 'function' ? DD.safe('kits passive desc', h.passive.desc, h.passive, [{}]) : h.passive.desc).replace(/\s+/g, ' '));
      out.push(kitLine(DD.getSkill(h.basic), '*(basic)*'));
      out.push(kitLine(DD.getSkill(h.signature), '*(signature)*'));
      h.skillPool.forEach(function (sid) { out.push(kitLine(DD.getSkill(sid), h.startingSkills.indexOf(sid) >= 0 ? '*(starter)*' : '')); });
      const items = Object.keys(DD.defs.items).map(function (k) { return DD.defs.items[k]; }).filter(function (it) { return it.hero === id; });
      out.push('- *Items*: ' + items.map(function (it) {
        return '**' + it.name + '** (' + it.rarity + ' ' + it.slot + '): ' + String(typeof it.desc === 'function' ? DD.safe('kits item desc', it.desc, it, [null]) : it.desc).replace(/\s+/g, ' ');
      }).join(' · '));
      out.push('');
    });
    return out;
  }
  /** The cost in parentheses on a skill's digest §2 line ("(0 AP, cd 3→2)" → "0 AP, cd 3→2"), or null. */
  function digestCost(digest, id) {
    const m = new RegExp('`' + id + '`(?: \\*\\([a-z]+\\)\\*)? \\(([^)]*)\\):').exec(digest);
    return m ? m[1] : null;
  }
  /** A skill's whole digest §2 line, or ''. */
  function digestLine(digest, id) {
    const lines = String(digest).split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) if (lines[i].indexOf('`' + id + '`') >= 0 && /^- \*\*/.test(lines[i])) return lines[i];
    return '';
  }

  // ---- DESIGN §4: the lead decisions D1-D4, wind-ups, flyers and loot ----------------------------------------------
  T.suite('docs: DESIGN §4 states lead decisions D1-D4 in the game\'s words (objects, swaps, Stealth, riders)', function (t) {
    const d = docs(t, ['docs/DESIGN.md', 'js/ui/combat_hud.js', 'js/engine/combat.js']);
    if (!d) return;
    const design = d['docs/DESIGN.md'], s42 = flat(section(design, '### 4.2')), s44 = flat(section(design, '### 4.4'));
    const hud = d['js/ui/combat_hud.js'], combat = d['js/engine/combat.js'];
    // D1: the game's rule words ("any single-target damage skill can break it": the HUD's 🔨 line)
    t.ok(hud.indexOf('any single-target damage skill can break it') >= 0, 'the HUD still says "any single-target damage skill can break it" (the words the docs quote)');
    t.ok(s42.toLowerCase().indexOf('any single-target damage skill can break it') >= 0, 'D1: DESIGN §4.2 says "any single-target damage skill can break it"');
    t.ok(/attack or spell/.test(s42), 'D1: DESIGN §4.2 says spells break things too, not only attacks');
    t.ok(!/same single-target attacks can be aimed/.test(s42), 'D1: the old attacks-only wording is gone');
    // D1 opt-outs: every skill DESIGN names as an opt-out really opts out (target.objects: false)
    const m = /their tooltips have no 🔨 line\): ([^.]+)\./.exec(s42);
    t.ok(!!m, 'D1: DESIGN §4.2 lists the opt-outs ("…their tooltips have no 🔨 line): A, B and C.")');
    if (m) {
      const names = m[1].replace(/\band Slate's\b/g, ',').replace(/\bSlate's\b/g, '').replace(/\band\b/g, ',').split(',')
        .map(function (s) { return s.trim(); }).filter(Boolean);
      t.ok(names.length >= 5, 'D1: ' + names.length + ' opt-outs named (' + names.join(' · ') + ')');
      names.forEach(function (n) {
        const def = heroSkillNamed(n);
        t.ok(!!def && def.target && def.target.objects === false, 'D1: "' + n + '" is a hero-side skill with target.objects: false');
      });
      const listed = {};
      names.forEach(function (n) { listed[n] = 1; });
      const unlisted = Object.keys(DD.defs.skills).map(function (k) { return DD.defs.skills[k]; }).filter(function (sd) {
        return sd.owner !== 'enemy' && !/^test_/.test(sd.id) && !/^test_/.test(sd.owner || '') && sd.target && sd.target.objects === false && !listed[sd.name];
      }).map(function (sd) { return sd.name; });
      // release gate (Nov 14): DESIGN names every opt-out the game has (Head Over Heels was missing)
      t.ok(!unlisted.length, 'D1: DESIGN §4.2 names every hero-side opt-out' + (unlisted.length ? ' (missing: ' + unlisted.join(', ') + ')' : ''));
    }
    // D2: immovable units start swaps, can't be swapped (the engine's refusal words)
    t.ok(combat.indexOf('can start a swap, you can\\\'t move') >= 0, 'the engine\'s refusal still reads "<name> is immovable: he can start a swap, you can\'t move him."');
    t.ok(s42.indexOf('Immovable units can start a swap but can\'t be swapped') >= 0, 'D2: DESIGN §4.2 says "Immovable units can start a swap but can\'t be swapped"');
    t.ok(s42.indexOf('Slate is immovable: he can start a swap, you can\'t move him.') >= 0, 'D2: DESIGN quotes the refusal');
    t.ok(s42.indexOf('swaps with nobody') < 0 && !/when the mover is [^.]*immovable/.test(s42), 'D2: no "Slate swaps with nobody" / "an immovable mover can\'t swap" left');
    // D3: attacking an object ends Stealth
    t.ok(s42.indexOf('Attacking an object ends Stealth exactly as attacking a unit does') >= 0, 'D3: DESIGN §4.2 says "Attacking an object ends Stealth exactly as attacking a unit does"');
    t.ok(/\| stealth \|[^|]*object/.test(s44), 'D3: the §4.4 stealth row says attacking an object breaks it too');
    // D4: no riders on objects; the use itself still counts
    t.ok(s42.indexOf('No riders on objects') >= 0 && /item, status or passive riders/.test(s42), 'D4: DESIGN §4.2 says item, status and passive riders don\'t fire on an object hit');
    t.ok(s42.indexOf('AP, cooldowns, charges and Hype for using a skill still count') >= 0, 'D4: …and that AP, cooldowns, charges and Hype for using a skill still count');
  });

  T.suite('docs: DESIGN wind-ups, Hoard Piles and Wet match the game (only bosses and a few other enemies wind up; flyers pocket loot)', function (t) {
    const d = docs(t, ['docs/DESIGN.md', 'js/ui/combat_hud.js']);
    if (!d) return;
    const design = d['docs/DESIGN.md'], all = flat(design);
    // text-tone-17: five elites wind up too, and (v3.7) a few act 2-3 normal enemies (the HUD's Round tooltip words)
    const elites = Object.keys(DD.defs.enemies || {}).map(function (k) { return DD.defs.enemies[k]; }).filter(function (e) { return e.tier === 'elite'; });
    t.ok(elites.length > 0, 'elites are registered');
    t.ok(d['js/ui/combat_hud.js'].indexOf('Only bosses and a few other enemies wind up their biggest attacks') >= 0, 'the HUD says "Only bosses and a few other enemies wind up their biggest attacks"');
    t.ok(!/only bosses wind up/i.test(all) && !/only bosses' wind-ups/i.test(all), 'DESIGN never says "only bosses wind up" (the Mimic, Mama Owlbear, the dragon, the Death Knight and the Pit Fiend do too)');
    t.ok(all.indexOf('only bosses and a few other enemies wind up their biggest attacks') >= 0, 'DESIGN §1 uses the game\'s words');
    // review-open-14: the wind-up skew rule as built (AI.lastsToLanding)
    t.ok(typeof DD.AI.lastsToLanding === 'function' && typeof DD.AI.rollSkew === 'function', 'the engine rolls a wind-up\'s skew once and checks it lasts to the landing');
    t.ok(flat(section(design, '### 4.1')).indexOf('only if the Dazzle or Confuse lasts until the wind-up lands') >= 0, 'DESIGN §4.1 states the skew rule: the marked tiles move only if the Dazzle or Confuse lasts until the wind-up lands');
    // text-tone-1 / robustness-2: the Hoard Pile is loot now
    const hoard = DD.getObject('a3_hoard_pile');
    t.ok(!!hoard && hoard.loot === true, 'the Hoard Pile is flagged loot (flyers pocket it)');
    const s43 = flat(section(design, '### 4.3'));
    t.ok(s43.indexOf('still lacks') < 0 && s43.indexOf('Hoard Pile') >= 0, 'DESIGN §4.3 no longer calls the Hoard Pile an open request');
    // heroes-5: DESIGN never promises a kit-side lightning payoff for Keg Stand / Healing Spring and names the payoffs that
    // exist (items and consumables); h19: Rasma's frost and lightning blades now cash in Wet, named beside them in §6
    t.ok(all.indexOf('soaks foes for lightning') < 0 && all.indexOf('Wet for lightning') < 0, 'DESIGN no longer promises a kit-side lightning payoff for Keg Stand / Healing Spring');
    [['con_thunder_jar', DD.getConsumable], ['con_frost_flask', DD.getConsumable], ['syl_electric_lute', DD.getItem]].forEach(function (p) {
      const def = p[1](p[0]);
      t.ok(!!def && all.indexOf(def.name.replace(/^The /, '')) >= 0, 'DESIGN names the Wet payoff ' + (def ? def.name : p[0]) + ' (it exists in the game)');
    });
    t.ok(!/Wet → lightning, oil/.test(all), 'the §6 combo list names the Wet payoffs instead of a bare "Wet → lightning"');
  });

  T.suite('docs: DESIGN quotes the shipped numbers (§5 balance rows, Rat King, gold; §6 Juice Box, Transform, Forge Armor)', function (t) {
    const d = docs(t, ['docs/DESIGN.md']);
    if (!d) return;
    const design = d['docs/DESIGN.md'], s5 = flat(section(design, '## 5.')), all = flat(design);
    const B = DD.Balance;
    t.ok(!!B, 'DD.Balance loaded');
    if (!B) return;
    // desc-sweep-8: the gold line
    const g = B.gold.fight;
    t.ok(s5.indexOf('Normal fight ' + g.normal[0] + '–' + g.normal[1]) >= 0 && s5.indexOf('elite ' + g.elite[0] + '–' + g.elite[1]) >= 0 &&
      s5.indexOf('boss ' + g.boss[0] + '–' + g.boss[1]) >= 0, '§5 gold: normal ' + g.normal.join('–') + ', elite ' + g.elite.join('–') + ', boss ' + g.boss.join('–'));
    if (!B.gold.fightPerAct.normal) t.ok(s5.indexOf('/act)') < 0 && s5.indexOf('no per-act growth') >= 0, '§5 gold: no per-act growth (fightPerAct 0)');
    t.ok(s5.indexOf('Gold: start ' + B.gold.start + '.') >= 0, '§5 gold: start ' + B.gold.start);
    // audit-6: act rows, encounter rows, difficulty rows
    const a1 = B.act[1];
    t.ok(s5.indexOf('regular fights ×' + mult(a1.normal.hp) + ' HP / ×' + mult(a1.normal.dmg) + ' damage') >= 0 &&
      s5.indexOf('elites ×' + mult(a1.elite.hp) + ' HP / ×' + mult(a1.elite.dmg) + ' damage') >= 0 &&
      s5.indexOf('bosses ×' + mult(a1.boss.hp) + ' HP / ×' + mult(a1.boss.dmg) + ' damage') >= 0, '§5 states act 1\'s rows as DD.Balance.act[1] has them');
    const enc = B.encounters;
    [['boss_lichtenstein', 'Lich-tenstein'], ['boss_dr_iris', 'Dr. Iris'], ['boss_dm', 'the Dungeon Master']].forEach(function (p) {
      const e = enc[p[0]];
      t.ok(!!e && s5.indexOf(p[1] + ' ×' + mult(e.hp) + ' HP / ×' + mult(e.dmg) + ' damage') >= 0, '§5: ' + p[1] + ' ×' + (e && mult(e.hp)) + ' HP / ×' + (e && mult(e.dmg)) + ' damage');
    });
    const rk = enc.boss_rat_king, king = DD.getEnemy('rat_king');
    t.ok(!!rk && !rk.dmg && s5.indexOf('the Rat King ×' + mult(rk.hp) + ' HP, damage unchanged') >= 0, '§5: the Rat King ×' + (rk && mult(rk.hp)) + ' HP, damage unchanged');
    if (king && rk) {
      const sc = B.scale('normal', 1, 'boss', { encounter: 'boss_rat_king' });
      const hp = Math.max(1, Math.round(king.hp * sc.hp * B.tierHpOf('boss')));
      t.ok(s5.indexOf('he has ' + hp + ' HP in a campaign') >= 0, '§5: the Rat King has ' + hp + ' HP in a campaign (' + king.hp + ' × ' + sc.hp + ')');
      t.ok(flat(section(design, '## 9.')).indexOf(hp + ' in a campaign') >= 0, '§9: the Rat King\'s brief gives the campaign HP too');
    }
    const cas = B.difficulty.casual, bru = B.difficulty.brutal;
    t.ok(s5.indexOf('Casual ×' + mult(cas.hp) + ' HP / ×' + mult(cas.dmg) + ' damage') >= 0, '§5: Casual ×' + mult(cas.hp) + ' / ×' + mult(cas.dmg));
    t.ok(s5.indexOf('Brutal ×' + mult(bru.hp) + ' HP / ×' + mult(bru.dmg) + ' damage') >= 0, '§5: Brutal ×' + mult(bru.hp) + ' / ×' + mult(bru.dmg));
    if (B.extraEnemies.brutal.normal === 1) t.ok(s5.indexOf('plus one extra enemy in every regular fight') >= 0, '§5: brutal adds one extra enemy to every regular fight');
    t.ok(!/HP ×1\.25/.test(all) && !/80–100/.test(all), 'no stale brutal ×1.25 row or 80–100 boss gold left in DESIGN');
    // desc-sweep-8: §6 briefs
    const jb = DD.getSkill('spa_juicebox');
    if (jb) t.ok(all.indexOf('Box* (drain a foe within ' + jb.target.range[1] + ':') >= 0, '§6 Sparrow: Juice Box drains a foe within ' + jb.target.range[1]);
    const tf = DD.getSkill('bas_transform');
    if (tf) {
      const mend = tf.levels.map(function (L) { return L.mend; });
      t.ok(all.indexOf('heals him ' + mend[0] + '–' + mend[mend.length - 1] + ' HP') >= 0, '§6 Basanos: Transform heals him ' + mend[0] + '–' + mend[mend.length - 1] + ' HP');
    }
    // text-tone-25: the skill is spelled the way the game spells it
    const fa = DD.getSkill('val_forge_armour');
    if (fa) t.ok(all.indexOf('*' + fa.name + '*') >= 0 && all.indexOf('Forge Armour') < 0, '§6 Valdris: *' + fa.name + '* (no "Forge Armour")');
    // release gate (Nov 14): the finish run's Slate move and Short Fuse wording, and the DM's mercy rule
    const slate = DD.getHero && DD.getHero('slate');
    if (slate) {
      const sl = flat(section(design, '### Slate the Unamused'));
      t.ok(sl.indexOf('move ' + slate.stats.mov) >= 0, '§6 Slate: move ' + slate.stats.mov + ' as registered');
      t.ok(sl.indexOf('gives him a buff status (Block doesn\'t count)') >= 0 && /gives him a buff status \(Block doesn't count\)/.test(slate.passive.desc),
        '§6 Slate: Short Fuse says Block doesn\'t count, as his passive does');
    }
    const dmFile = readFile('js/data/bosses/dm.js');
    if (dmFile && dmFile.indexOf('Fudged in Your Favour') >= 0) {
      t.ok(flat(section(design, '## 9.')).indexOf('*Fudged in Your Favour*') >= 0 && flat(section(design, '## 9.')).indexOf('75%+ of their HP straight to 0') >= 0,
        '§9 the DM: his mercy rule "Fudged in Your Favour" (75%+ HP never goes straight to 0)');
    }
  });

  // V3.1 polish (Nov 18): DESIGN §5 / §9 quote the act-4 rows as landed (js/data/balance.js), the svammiel notes the
  // Master Die's HP and AutoPlay hint as svammiel.js has them, and the README's version box names Benedick only (act 4
  // stays a secret in the game until it is reached)
  T.suite('docs: V3.1 — DESIGN §5 / §9 quote the act-4 rows as landed; the svammiel notes the Master Die; README\'s v3 line spoils nothing', function (t) {
    const d = docs(t, ['docs/DESIGN.md', 'docs/notes/boss-svammiel.md', 'README.md']);
    if (!d) return;
    const design = d['docs/DESIGN.md'], s5 = flat(section(design, '## 5.')), s9 = flat(section(design, '## 9.'));
    const B = DD.Balance;
    if (!t.ok(!!B && !!B.act[4] && !!B.encounters, 'DD.Balance with act[4] and encounter rows')) return;
    const a4 = B.act[4];
    t.ok(s5.indexOf('`act[4]` ×' + mult(a4.dmg) + ' damage, HP ×' + mult(num1(a4.hp)) + ',') >= 0, '§5: act[4] ×' + mult(a4.dmg) + ' damage, HP ×' + mult(num1(a4.hp)));
    // each door's row, in the words §5 uses ("×H HP / ×D damage", "×D damage", "×H HP with no damage row")
    const rowText = function (e) {
      const hp = e.hp !== undefined && e.hp !== 1, dmg = e.dmg !== undefined && e.dmg !== 1;
      return hp && dmg ? '×' + mult(e.hp) + ' HP / ×' + mult(e.dmg) + ' damage' : hp ? '×' + mult(e.hp) + ' HP with no damage row' : '×' + mult(e.dmg) + ' damage';
    };
    [['boss_gardener', 'the Gardener'], ['boss_league', 'the League'], ['boss_galbraith', 'Galbraith'], ['boss_coven', 'the Coven'],
      ['boss_goats', 'the Rapping Goats'], ['boss_svammiel', 'Svammiel']].forEach(function (p) {
      const e = B.encounters[p[0]];
      if (!e) { t.log(p[0] + ': no row'); return; }
      t.ok(s5.indexOf(p[1] + ' ' + rowText(e)) >= 0, '§5: ' + p[1] + ' ' + rowText(e));
    });
    // the campaign numbers both sections quote, from the content and B.scale
    const goats = B.encounters.boss_goats, sv = B.encounters.boss_svammiel;
    const scaled = function (enemyId, encId) {
      const def = DD.getEnemy(enemyId);
      if (!def) return null;
      const sc = B.scale('normal', 4, 'boss', { encounter: encId });
      return { hp: def.hp, campaign: Math.max(1, Math.round(def.hp * sc.hp * B.tierHpOf(def.tier))) };
    };
    const svam = DD.getEnemy('svam_svammiel') ? scaled('svam_svammiel', 'boss_svammiel') : null;
    if (svam && sv) {
      const dmgAll = mult(num1(a4.dmg) * num1(sv.dmg));
      t.ok(s5.indexOf('×' + dmgAll + ' damage in all with `act[4]`; his ' + svam.hp + ' HP read ' + svam.campaign + ' in a campaign') >= 0,
        '§5: Svammiel ×' + dmgAll + ' damage in all, ' + svam.hp + ' HP → ' + svam.campaign);
      t.ok(s9.indexOf(svam.hp + ' HP in three phases') >= 0 && s9.indexOf('campaign row ×' + mult(sv.hp) + ' HP / ×' + mult(sv.dmg) + ' damage, ×' + dmgAll + ' damage with `act[4]`: ' + svam.campaign + ' HP in a campaign') >= 0,
        '§9 #11: ' + svam.hp + ' HP, the row ×' + mult(sv.hp) + ' / ×' + mult(sv.dmg) + ' (×' + dmgAll + '), ' + svam.campaign + ' in a campaign');
    } else t.log('svammiel.js not loaded: his numbers are not checked');
    const crew =['rap_billy', 'rap_kid', 'rap_turnip'].map(function (id) { return scaled(id, 'boss_goats'); });
    const bear = scaled('rap_ursa', 'boss_goats');
    if (goats && crew.every(Boolean) && bear) {
      const hp = crew.reduce(function (a, c) { return a + c.hp; }, 0), camp = crew.reduce(function (a, c) { return a + c.campaign; }, 0);
      t.ok(!goats.dmg && s5.indexOf('their ' + hp + ' HP read ' + camp + ' in a campaign, the bear\'s ' + bear.hp + ' read ' + bear.campaign) >= 0,
        '§5: the goats ' + hp + ' → ' + camp + ', the bear ' + bear.hp + ' → ' + bear.campaign + ' (no damage row)');
      t.ok(s9.indexOf(hp + ' HP between them (campaign row ×' + mult(goats.hp) + ' HP, no damage row: ' + camp) >= 0 && s9.indexOf('(' + bear.hp + ' HP; ' + bear.campaign + ' in a campaign)') >= 0,
        '§9 #10: ' + hp + ' HP (' + camp + '), the bear ' + bear.hp + ' (' + bear.campaign + ')');
    } else t.log('goats.js not loaded: their numbers are not checked');
    // the Radio Edit's pick rule says it skips heals (svammiel.js healsWith)
    if (DD.BossSvammiel && typeof DD.BossSvammiel.healsWith === 'function') {
      t.ok(s9.indexOf('never a basic, a signature, a transform, a revive or a skill that heals') >= 0, '§9: the Radio Edit never bleeps a skill that heals');
    }
    // the svammiel notes: the Master Die's HP and AutoPlay hints as in N
    const N = DD.BossSvammiel && DD.BossSvammiel.N;
    if (N) {
      const notes = flat(d['docs/notes/boss-svammiel.md']);
      t.ok(notes.indexOf('**Master Die** (' + N.masterHp + ' HP, aimable)') >= 0, 'svammiel notes: Master Die ' + N.masterHp + ' HP');
      t.ok(notes.indexOf('a Master Die ' + N.masterHint + ' to break (`masterHint`), a Rigged Die ' + N.riggedHint + ' (`riggedHint`)') >= 0,
        'svammiel notes: hints ' + N.masterHint + ' / ' + N.riggedHint);
      t.ok(s9.indexOf('**Master Dice** (' + N.masterHp + ' HP each)') >= 0, '§9 #11: Master Dice ' + N.masterHp + ' HP each');
    } else t.log('DD.BossSvammiel.N not exposed: the notes\' numbers are not checked');
    // README: the version box's v3 line names Benedick, the 17th hero, and nothing of act 4
    const readme = d['README.md'];
    const box = readme.split(/\r?\n/).filter(function (l) { return /^>/.test(l); }).map(function (l) { return l.replace(/^>\s?/, ''); }).join(' ');
    const v3 = (/\*\*Version 3:\*\*.*/.exec(box) || [''])[0];
    t.ok(/Benedick/.test(v3) && /17th hero/.test(v3), 'README: the version box has a v3 line naming Benedick, the 17th hero: ' + v3);
    t.ok(!/Svammiel|\bAct IV\b|\bact 4\b|fourth act|four acts|Under the Table|Floor Boss|gauntlet|the twist|You thought this was over/i.test(readme),
      'README: no act-4, Svammiel or twist spoiler anywhere');
  });
  function num1(x) { return x === undefined || x === null || !isFinite(+x) ? 1 : +x; }

  // ---- v2-digest §2: the kit lines the playtests caught ------------------------------------------------------------
  T.suite('docs: v2-digest §2 kit lines quote the registered costs and numbers (the generator reads a skill\'s own AP)', function (t) {
    const d = docs(t, ['docs/notes/v2-digest.md']);
    if (!d) return;
    const digest = section(d['docs/notes/v2-digest.md'], '## 2.');
    t.ok(digest.length > 1000, 'the digest has its §2');
    // heroes-10: the generator read levels[].ap (AP granted) as the cost
    const promise = DD.getSkill('buga_promise');
    if (promise) {
      t.ok(promise.levels.some(function (L) { return L.ap > 0; }), 'Campaign Promise\'s levels carry the AP it grants');
      t.eq(kitCost(promise), '0 AP, cd 3→2', 'the generator prices Campaign Promise at its own AP (0), not the AP it grants');
    }
    // every skill whose levels carry an `ap` (the bug's class): the digest's cost is the generator's
    Object.keys(DD.defs.skills).map(function (k) { return DD.defs.skills[k]; }).filter(function (sd) {
      return sd.owner !== 'enemy' && !/^test_/.test(sd.id) && (sd.levels || []).some(function (L) { return L && L.ap !== undefined; });
    }).forEach(function (sd) {
      const c = digestCost(digest, sd.id);
      if (c === null) { t.log(sd.id + ' has no digest §2 line'); return; }
      t.eq(c, kitCost(sd), 'digest §2 ' + sd.name + ' costs what the engine charges');
    });
    // desc-sweep-8: Juice Box's reach, Transform's mend
    const jb = DD.getSkill('spa_juicebox');
    if (jb) t.ok(digestLine(digest, 'spa_juicebox').indexOf('Drain a foe within ' + jb.target.range[1] + ':') >= 0, 'digest §2 Juice Box: within ' + jb.target.range[1]);
    const tf = DD.getSkill('bas_transform');
    if (tf) {
      const mend = tf.levels.map(function (L) { return L.mend; }).join('/');
      t.ok(digestLine(digest, 'bas_transform').indexOf('heals you ' + mend + ' HP') >= 0, 'digest §2 Transform heals you ' + mend + ' HP');
    }
    const fa = DD.getSkill('val_forge_armour');
    if (fa) t.ok(digestLine(digest, 'val_forge_armour').indexOf('**' + fa.name + '**') >= 0 && digest.indexOf('Forge Armour') < 0, 'digest §2 spells ' + fa.name);
    // the generator itself (kits=1 prints it: tools/test.sh "suite=docs: v2-digest&kits=1&verbose=1")
    const lines = t.tryRun('kit generator', kits) || [];
    t.ok(lines.filter(function (l) { return /^### /.test(l); }).length === ORDER.length, 'the generator writes all ' + ORDER.length + ' kits');
    // one log entry per hero (the harness prints at most 60 entries)
    if (t.param('kits') === '1') lines.join('\n').split(/\n(?=### )/).forEach(function (block) { t.log(block); });
  });

  // ---- ARCHITECTURE §1-4: what changed in the finish run ------------------------------------------------------------
  T.suite('docs: ARCHITECTURE §1-4 match the code (ownership, D1 aiming, objects, narration keys, wind-up skew)', function (t) {
    const d = docs(t, ['docs/ARCHITECTURE.md', 'js/data/narrator.js']);
    if (!d) return;
    const arch = d['docs/ARCHITECTURE.md'];
    const s1 = flat(section(arch, '## 1.')), s32 = flat(section(arch, '### 3.2')), s37 = flat(section(arch, '### 3.7'));
    const s310 = flat(section(arch, '### 3.10')), s45 = flat(section(arch, '### 4.5'));
    t.ok(s1.indexOf('tests/docs_tests.js') >= 0, '§1 lists tests/docs_tests.js and its owner');
    t.ok(s1.indexOf('reserved in the manifest') < 0, '§1 no longer calls tests/balance_tests.js reserved (it ships)');
    // D1 as built (DD.Targeting.aimsAtObjects)
    t.ok(s32.indexOf('any single-target damage skill') >= 0 && s32.indexOf('objectDmg') >= 0 && s32.indexOf('ctx.objectDmg') >= 0, '§3.2 describes D1: any single-target damage skill, objectDmg, ctx.objectDmg');
    t.ok(s32.indexOf('forgetWarning') >= 0, '§3.2 documents forgetWarning (the level-up forget picker reads it)');
    t.ok(s37.indexOf('targetable: false') >= 0, '§3.7 documents an object\'s targetable: false');
    // narration keys the engine fires (actions.js) and their tokens (DD.Narrator.TOKENS)
    ['hero_downed_self', 'hero_downed_friendly', 'swap', 'opportunity', 'objective_failed'].forEach(function (k) {
      t.ok(s310.indexOf('`' + k + '`') >= 0 || s310.indexOf(k + ',') >= 0, '§3.10 lists the ' + k + ' key');
    });
    t.ok(/\{ally\}/.test(s310), '§3.10 lists the {ally} token (the swap key)');
    const tokens = (DD.Narrator && DD.Narrator.TOKENS) || {};
    if (tokens.swap) t.ok(tokens.swap.indexOf('ally') >= 0, 'the swap key fills {ally}');
    // the wind-up skew (AI.rollSkew)
    t.ok(s45.indexOf('skew') >= 0, '§4.5 documents intent.skew');
  });

  // ---- ARCHITECTURE §8.1 / §10.1: the game page's URL params and the h25 layout API (h25 QA SCR-5) ----------------
  /**
   * The URL params the game page reads, { name: [files] }: `DD.params.<name>` / `DD.params['<name>']` in any game file
   * outside js/data/, js/main.js's `P.<name>` (its `const P = DD.params`) and js/loader.js's `[?&]<name>=` patterns.
   * null when a file can't be read here.
   */
  function pageParams() {
    const missing = window.DD_MISSING || [];
    const files = (window.DD_MANIFEST || []).filter(function (p) {
      return /^js\//.test(p) && !/^js\/data\//.test(p) && missing.indexOf(p) < 0;
    }).concat(['js/loader.js']);
    const found = {};
    const add = function (name, file) {
      const list = found[name] = found[name] || [];
      if (list.indexOf(file) < 0) list.push(file);
    };
    for (let i = 0; i < files.length; i++) {
      const f = files[i], src = readFile(f);
      if (!src) return null;
      let m;
      const rd = /\bDD\.params(?:\.([A-Za-z_]\w*)|\[\s*'([A-Za-z_]\w*)'\s*\])/g;
      while ((m = rd.exec(src))) add(m[1] || m[2], f);
      if (f === 'js/main.js') { const rp = /(^|[^\w.$])P\.([A-Za-z_]\w*)/g; while ((m = rp.exec(src))) add(m[2], f); }
      if (f === 'js/loader.js') { const rl = /\[\?&\]([A-Za-z_]\w*)=/g; while ((m = rl.exec(src))) add(m[1], f); }
    }
    return found;
  }
  T.suite('docs: ARCHITECTURE §10.1 lists every URL param the game page reads; §8.1 lists UI.scrollHint and UI.debugPadHeroes (h25 SCR-5)', function (t) {
    const d = docs(t, ['docs/ARCHITECTURE.md', 'js/main.js']);
    if (!d) return;
    const arch = d['docs/ARCHITECTURE.md'];
    const s101 = flat(section(arch, '### 10.1')), s81 = flat(section(arch, '### 8.1'));
    const found = pageParams();
    if (!found) { t.skip('this page can\'t read every game file (run it through tools/test.sh)'); return; }
    const names = Object.keys(found).sort();
    t.ok(names.length >= 30, 'the scan finds the game page\'s params (' + names.length + ': ' + names.join(', ') + ')');
    // the h25 layout params are read by the screens (the scan sees them), so the doc describes live params
    ['padHeroes', 'psScroll', 'hallScroll', 'tab', 'gate', 'start'].forEach(function (n) {
      t.ok(!!found[n], 'the game reads `' + n + '=` (' + (found[n] || ['nowhere']).join(', ') + ')');
    });
    names.forEach(function (n) {
      t.ok(new RegExp('[`&?]' + n + '=').test(s101), '§10.1 lists `' + n + '=` (read in ' + found[n].join(', ') + ')');
    });
    t.ok(/padHeroes=<n>/.test(s101) && /at most 16 clones/.test(s101), '§10.1: padHeroes=<n> pads the registry up to n heroes, at most 16 clones');
    t.ok(/psScroll=1/.test(s101) && /hallScroll=1/.test(s101), '§10.1: psScroll=1 and hallScroll=1 (scrolled to the bottom)');
    t.ok(/tab=records\|heroes\|codex\|blessings\|history/.test(s101), '§10.1: the Hall\'s tab= lists its five tabs');
    t.ok(s81.indexOf('scrollHint(box, text') >= 0, '§8.1 lists scrollHint(box, text?)');
    t.ok(s81.indexOf('debugPadHeroes()') >= 0 && /debug pages only/.test(s81), '§8.1 lists debugPadHeroes() (debug pages only)');
    if (DD.UI) {
      t.ok(typeof DD.UI.scrollHint === 'function', 'DD.UI.scrollHint is a function');
      t.ok(typeof DD.UI.debugPadHeroes === 'function', 'DD.UI.debugPadHeroes is a function (party_select.js, afterLoad)');
    }
    // the Hall's tab list in §10.1 is the screen's own list
    const hall = readFile('js/ui/screens/hall.js');
    const tabs = hall && /const TABS = \[(.*)\];/.exec(hall);
    if (tabs) {
      const ids = (tabs[1].match(/\['([a-z]+)'/g) || []).map(function (s) { return s.slice(2, -1); });
      t.ok(ids.length >= 5 && s101.indexOf('tab=' + ids.join('|')) >= 0, '§10.1\'s tab= list is hall.js\'s TABS (' + ids.join('|') + ')');
    }
  });

  // [h25 gate] plan D8: Davimoto and Stepdave are "it". A README / DESIGN sentence that names either one carries no
  // he / him / his / she / her (the README's long party sentence once named them beside Josiah's "his raven").
  T.suite('docs: h25 gate — no README or DESIGN sentence that names Davimoto or Stepdave carries he / him / his / she / her (plan D8)', function (t) {
    const d = docs(t, ['README.md', 'docs/DESIGN.md']);
    if (!d) return;
    Object.keys(d).forEach(function (path) {
      // quote marks off; blocks end at a blank line, a bullet, a heading, a table row or a bold label; sentences at . ! ?
      const text = d[path].split(/\r?\n/).map(function (l) { return l.replace(/^>\s?/, ''); }).join('\n');
      const blocks = text.split(/\n\s*\n|\n(?=\s*(?:[-#|]|\*\*))/);
      const named = [];
      blocks.forEach(function (b) {
        flat(b.replace(/[*_`>]/g, ' ')).split(/(?<=[.!?])\s+/).forEach(function (s) { if (/\b(?:Davimoto|Stepdave)\b/.test(s)) named.push(s.trim()); });
      });
      t.ok(named.length >= (path === 'README.md' ? 2 : 5), path + ': ' + named.length + ' sentences name Davimoto or Stepdave');
      named.forEach(function (s) {
        t.ok(!/\b(?:he|him|his|himself|she|her|hers|herself)\b/i.test(s), path + ': no gendered pronoun in "' + s.slice(0, 140) + '"');
      });
    });
  });

  // ---- tools: the campaign sim (audit-4) -------------------------------------------------------------------------
  T.suite('tools: the campaign sim counts a round-cap fight as a stall, not a win (audit-4)', function (t) {
    const S = window.DD_SIM;
    t.ok(!!S && typeof S.recordFight === 'function', 'tests/sim/sim.js exposes its tallies (DD_SIM)');
    if (!S) return;
    t.eq(S.fightOutcome('victory', true), 'stall', 'a capped fight called a victory is a stall');
    t.eq(S.fightOutcome('defeat', true), 'stall', 'a capped fight called a defeat is a stall');
    t.eq(S.fightOutcome('victory', false), 'win', 'a real win is a win');
    t.eq(S.runOutcome(true, 1, false), 'stall', 'a run won after a stall hangs on the stall\'s call');
    t.eq(S.runOutcome(false, 1, false), 'loss', 'a run lost to a real fight after a stall is still a loss');
    t.eq(S.runOutcome(false, 1, true), 'stall', 'a run that ended on a stall (timeout=defeat) is a stall');
    const G = S.reset();
    const base = { act: 1, lost: 0.2, taken: 0.3, start: 1, lvl: 2, downs: 0, sigs: 0, hypeMax: 30, hype: {}, round: 5, healer: false };
    function fight(o) { return S.recordFight(Object.assign({}, base, o)); }
    // run 1: a regular win, then a boss fight that hits the cap and is called a victory, then the run "wins"
    S.startRun(['zarathor', 'slate', 'kiri', 'betty']);
    fight({ seed: 1, kind: 'normal', encId: 'enc_a', result: 'victory', timeout: false });
    t.eq(fight({ seed: 1, kind: 'boss', encId: 'boss_x', result: 'victory', timeout: true, round: 30, left: 'Syllamin 3/20, The Rat King 80/122' }), 'stall', 'recordFight returns stall');
    t.eq(S.finishRun({ seed: 1, party: ['zarathor', 'slate', 'kiri', 'betty'], won: true, stalls: 1, endedOnStall: false, act: 1, cleared: 1, lastEnc: 'boss_x' }), 'stall', 'run 1 is a stalled run');
    // run 2: a real loss to the same boss
    S.startRun(['zarathor', 'josiah', 'kiri', 'betty']);
    fight({ seed: 2, kind: 'normal', encId: 'enc_a', result: 'victory', timeout: false });
    fight({ seed: 2, kind: 'boss', encId: 'boss_x', result: 'defeat', timeout: false, healer: true });
    S.finishRun({ seed: 2, party: ['zarathor', 'josiah', 'kiri', 'betty'], won: false, stalls: 0, act: 1, lastEnc: 'boss_x' });
    // run 3: a clean win
    S.startRun(['zarathor', 'josiah', 'pebbles', 'betty']);
    fight({ seed: 3, kind: 'boss', encId: 'boss_x', result: 'victory', timeout: false, healer: true });
    S.finishRun({ seed: 3, party: ['zarathor', 'josiah', 'pebbles', 'betty'], won: true, stalls: 0, act: 1, cleared: 1, lastEnc: 'boss_x' });
    t.eq(G.enc.boss_x.wins, 1, 'the stalled boss fight is no win (1 real win of 3 fights)');
    t.eq(G.enc.boss_x.timeouts, 1, '…it is counted as a stall');
    t.eq(G.bossFights.boss_x.wins, 1, 'boss tally: 1 win');
    t.eq(G.kinds.boss.wins, 1, 'fight-kind tally: 1 win');
    t.eq(G.wins, 1, 'the campaign counts 1 win (run 3), not 2');
    t.eq(G.stalledRuns, 1, '1 stalled run');
    t.eq(G.lossTo.boss_x, 1, 'run 2 is a loss to boss_x');
    t.eq(G.heroes.slate.runs, 0, 'a stalled run counts in no hero\'s run-win share');
    t.eq(G.heroes.zarathor.runs, 2, '…the decided runs do');
    const txt = S.reportText([]);
    t.ok(/ · wins 1 \(50%,/.test(txt), 'header: 1 win of 2 decided runs (50%) — got: ' + txt.split('\n')[0]);
    t.ok(/stalled runs 1 \(in no win rate\)/.test(txt), 'header: stalled runs 1');
    t.ok(/boss fights: boss_x 1\/2 \(\+1 stalled\)/.test(txt), 'boss fights: boss_x 1/2 (+1 stalled)');
    t.ok(/without 0\/0 \(\+1 stalled\) \(-\)/.test(txt), 'healer split: the stalled fight is on neither side');
    t.ok(/a1 boss {3}boss_x {23}n {3}3 · win {2}50%/.test(txt), 'encounter line: n 3, win 50% (1 of 2 decided)');
    t.ok(/\n {2}boss {7}n {4}3 · win {2}50%/.test(txt), 'fight-kind line: n 3, win 50%');
    t.ok(/== stalls \(1 fights hit the round cap \d+/.test(txt) && txt.indexOf('seed 1 · a1 boss boss_x · round 30 · called a victory · standing: Syllamin 3/20, The Rat King 80/122') >= 0,
      'the stalls section lists the capped fight (seed, encounter, round, who was standing)');
    S.reset();
  });

  // V3.1 polish (the gate's leftover): with cameo=0 there is no door cheat to skip, so the sim never buys the Bribe
  T.suite('tools: the campaign sim buys the Bribe with 200+ gold, never with cameo=0', function (t) {
    const S = window.DD_SIM;
    if (!S || typeof S.wantsBribe !== 'function') { t.ok(false, 'DD_SIM.wantsBribe exposed'); return; }
    const snap = DD.Balance.snapshot();
    try {
      const bribe = { id: 'bribe', price: 85 };
      DD.Balance.set('cameo.off', 0);
      t.ok(S.wantsBribe(bribe, 200) && S.wantsBribe(bribe, 450), 'cameos on: the Bribe at 200+ gold');
      t.ok(!S.wantsBribe(bribe, 199) && !S.wantsBribe({ id: 'bribe', price: 250 }, 220), 'not under 200, never over the purse');
      t.ok(!S.wantsBribe({ id: 'heal', price: 30 }, 450), 'only the Bribe');
      DD.Balance.set('cameo.off', 1);
      t.ok(!S.wantsBribe(bribe, 450) && !S.wantsBribe(bribe, 9999), 'cameo=0 (cameo.off): never the Bribe, however rich');
    } finally { DD.Balance.restore(snap); }
  });

  // heal pass (Nov 18): the sim's healing ledger (received by source, done to others, overheal) and healer groups
  T.suite('tools: the campaign sim sorts heals by source and runs by healer group', function (t) {
    const S = window.DD_SIM;
    if (!S || typeof S.ledgerHeal !== 'function') { t.ok(false, 'DD_SIM.ledgerHeal exposed'); return; }
    const G = S.reset();
    try {
      const slate = { kind: 'hero', side: 'hero', defId: 'slate' }, ell = { kind: 'hero', side: 'hero', defId: 'ellaria' };
      const heroItem = Object.keys(DD.defs.items).filter(function (id) { return DD.defs.items[id].hero; })[0];
      const gear = Object.keys(DD.defs.items).filter(function (id) { return !DD.defs.items[id].hero; })[0];
      S.ledgerHeal(slate, slate, 5, 8, false, { k: 'skill', id: 'x' });          // his own kit: 5 HP, 3 overheal
      S.ledgerHeal(ell, slate, 6, 6, false, { k: 'status', id: 'regen' });       // an ally's Regen
      S.ledgerHeal(slate, slate, 4, 4, false, { k: 'consumable', id: 'p' });     // a potion
      S.ledgerHeal(slate, slate, 2, 2, false, { k: 'item', id: heroItem });      // a hero item
      S.ledgerHeal(slate, slate, 3, 3, false, { k: 'item', id: gear });          // gear
      S.ledgerHeal(null, slate, 1, 1, false, { k: 'rule', id: 'r' });            // nobody's
      S.ledgerHeal(slate, ell, 7, 9, false, { k: 'skill', id: 'x' });           // he heals her: done to others
      const h = G.heroes.slate;
      t.eq([h.rcv.self, h.rcv.ally, h.rcv.cons, h.rcv.heroItem, h.rcv.gear, h.rcv.other].join(','), '5,6,4,2,3,1', 'received: self, ally, consumable, hero item, gear, other');
      t.eq(h.from.ellaria, 6, 'the ally column names its giver');
      t.eq(h.rcvOver, 3, 'overheal on him: asked minus gained');
      t.eq(h.done.others, 7, 'done: 7 HP on another hero');
      t.eq(h.doneBy.skill, 7, '…through a skill');
      t.eq(h.doneOver, 5, 'his overheal: 3 on himself + 2 on her');
      t.eq(G.heroes.ellaria.done.others, 6, 'her Regen counts as done to others');
      t.eq(S.groupsOf(['slate', 'kiri']).join(), 'none', 'no healer: the none group');
      t.eq(S.groupsOf(['ellaria', 'josiah', 'kiri']).join(), 'ellaria,josiah', 'two healers: both groups');
      S.startRun(['ellaria', 'slate', 'kiri', 'betty']);
      S.finishRun({ seed: 1, party: ['ellaria', 'slate', 'kiri', 'betty'], won: false, stalls: 0, act: 2, cleared: 1, lastEnc: 'boss_x' });
      t.eq(G.groups.ellaria.runs + ',' + G.groups.ellaria.clear[1] + ',' + G.groups.ellaria.lossTo.boss_x, '1,1,1', 'the Ellaria group: a run, act 1 cleared, lost to boss_x');
      t.eq(G.heroes.slate.lossTo.boss_x, 1, 'per hero: where his runs end');
      t.ok(/== healer groups/.test(S.reportText([])) && /== healing per hero/.test(S.reportText([])), 'the report prints the heal-pass sections');
      // conditional-healing lift (Nov 18, E3): a heal with opts.via also counts under its label, per fight its hero started
      t.ok(typeof S.started === 'function' && !!S.WORN, 'DD_SIM.started and the WORN table are exposed');
      if (typeof S.started !== 'function') return;
      t.eq(S.WORN['lift:zarathor'] + ',' + S.WORN['lift:syllamin'] + ',' + S.WORN['lift:hjalmar'] + ',' + S.WORN['lift:benedick'] + ',' + S.WORN['lift:pebbles'],
        'zar_loyalty_card,syl_tear_jar,hja_canned_laughter,ben_mucin_serum,peb_dog_bed', 'the item-gated labels and their items (plan §5 E3)');
      const zar = { kind: 'hero', side: 'hero', defId: 'zarathor', items: ['zar_loyalty_card'] }, zar2 = { kind: 'hero', side: 'hero', defId: 'zarathor', items: [] };
      const pass = { k: 'passive', id: 'slate' }, sk = { k: 'skill', id: 'zar_bling_throw' };
      S.started([slate, zar, { kind: 'summon', defId: 'x' }], 'normal');
      S.started([slate, zar2], 'boss');
      S.ledgerHeal(slate, slate, 3, 4, false, pass, 'lift:slate', 'normal');   // 3 HP, 1 over
      S.ledgerHeal(slate, slate, 0, 3, false, pass, 'lift:slate', 'normal');   // at full HP: still a fire (0 HP, 3 over)
      S.ledgerHeal(zar, zar, 3, 3, false, sk, 'lift:zarathor', 'normal');       // wearing the card
      S.ledgerHeal(zar2, ell, 2, 2, false, sk, 'lift:zarathor', 'boss');        // not wearing it, on another hero
      const ls = G.lifts['lift:slate'], lz = G.lifts['lift:zarathor'];
      t.ok(!!ls && !!lz, 'one tally per label');
      if (!ls || !lz) return;
      t.eq([ls.hero, ls.calls, ls.hp, ls.self, ls.others, ls.over].join(','), 'slate,2,3,3,0,4', 'lift:slate: his, 2 fires (the 0-HP one too), 3 HP on himself, 4 overheal');
      t.eq([ls.k.normal.calls, ls.k.normal.hp, ls.k.boss ? 1 : 0].join(','), '2,3,0', '… both in regular fights');
      t.eq([lz.hero, lz.calls, lz.hp, lz.self, lz.others, lz.k.normal.calls, lz.k.boss.others].join(','), 'zarathor,2,5,3,2,1,2', 'lift:zarathor: 3 on himself (regular), 2 on her (boss)');
      t.eq(lz.worn.calls + ',' + lz.worn.hp, '1,3', 'worn: the fire made wearing the Loyalty Card');
      const hz = G.heroes.zarathor;
      t.eq([hz.fights, hz.fk.normal, hz.fk.boss, hz.worn.zar_loyalty_card, G.heroes.slate.fights].join(','), '2,1,1,1,2', 'fights started: all, by kind, wearing the card (summons not counted)');
      const rep = S.reportText([]);
      const i0 = rep.indexOf('== healing per hero'), i1 = rep.indexOf('== conditional heals'), i2 = rep.indexOf('== hero shares');
      t.ok(i0 >= 0 && i1 > i0 && i2 > i1, 'the report prints "== conditional heals" right after "== healing per hero"');
      const sec = rep.slice(i1, i2);
      t.ok(/lift:slate\s+slate\s+fights\s+2 · calls 2 · per fight: 1 fires · HP 1\.5 \(self 1\.5, others 0, summons 0\) · overheal 2 \(57%\)/.test(sec), 'lift:slate line: fights, fires and HP per fight, overheal (' + (sec.split('\n').filter(function (l) { return /lift:slate/.test(l); })[0] || 'missing') + ')');
      t.ok(/regular \(n 1\) 1 fires, 3 HP · boss \(n 1\) 1 fires, 2 HP \(others 2, summons 0\)/.test(sec), 'lift:zarathor by kind: regular / boss per fight of that kind');
      t.ok(/worn zar_loyalty_card: 1 fights \(50% of zarathor's\) · per worn fight 1 fires, 3 HP · not worn 1 fires, 2 HP/.test(sec), 'lift:zarathor worn: fights, share, fires and HP per worn fight');
      const raw = S.rawText();
      t.ok(/R\theal\.lift:slate\.calls\t2\n/.test(raw) && /R\theal\.lift:zarathor\.worn\.hp\t3\n/.test(raw) && /R\theal\.lift:zarathor\.k\.boss\.others\t2\n/.test(raw),
        'raw=1: additive R lines per label (calls, by kind, worn)');
      t.ok(/R\thero\.zarathor\.fk\.boss\t1\n/.test(raw) && /R\thero\.zarathor\.worn\.zar_loyalty_card\t1\n/.test(raw), 'raw=1: the denominators (fights by kind, worn fights)');
    } finally { S.reset(); }
  });

  // h23 (D18): the hero kit counters ("== hero kit counters", R kit.* lines); a fake DD.Deckard / DD.Rael installed for the test only
  function withFakeKits(fn) {
    const had = { Deckard: Object.prototype.hasOwnProperty.call(DD, 'Deckard'), Rael: Object.prototype.hasOwnProperty.call(DD, 'Rael') };
    const old = { Deckard: DD.Deckard, Rael: DD.Rael };
    try { fn(); } finally {
      ['Deckard', 'Rael'].forEach(function (k) { if (had[k]) DD[k] = old[k]; else delete DD[k]; });
    }
  }
  const sectionOf = function (rep) { const i = rep.indexOf('== hero kit counters'); return i < 0 ? '' : rep.slice(i, rep.indexOf('\n== ', i + 5) < 0 ? undefined : rep.indexOf('\n== ', i + 5)); };
  T.suite('sim: hero kit counters - the section, the derived rates and the raw lines on a hand-made fixture', function (t) {
    const S = window.DD_SIM;
    if (!S || typeof S.recordKit !== 'function') { t.ok(false, 'DD_SIM.recordKit exposed'); return; }
    S.reset();
    try {
      S.startRun(['slate']);   // the report prints the heal-pass block (and so the kit section) once a hero has a tally
      t.ok(!!S.KIT_STATS.deckard && !!S.KIT_STATS.rael && S.KIT_STATS.deckard.mod === 'Deckard' && S.KIT_STATS.rael.mod === 'Rael', 'KIT_STATS names both hero modules');
      t.eq(S.KIT_STATS.deckard.cols.map(function (c) { return c[0]; }).join(), 'turns,formEntries,formTurns,fearApplied,flinches,halvedHits,halvedSaved,formDmg,takenSaved,charms,trades,examples,exampleBonusHits,divFires,divHp,allyHarm', 'Deckard fields = plan D18');
      t.eq(S.KIT_STATS.rael.cols.map(function (c) { return c[0]; }).join(), 'turns,conjures,orbTurns,orbDeaths,orbRoundsAlive,scorchUses,scorchHits,scorchDmg,raelDmg,burnJumps,jumpBurn,marshFires,marshHp,wildfireTiles,wildfireBurns,allyHarm,pebExchanges', 'Rai\'el fields = plan D18');
      const none = sectionOf(S.reportText([]));
      t.ok(/== hero kit counters[^\n]*: none/.test(none) && none.trim().split('\n').length === 1, 'no hero started a fight: the section prints "none" and nothing else (' + JSON.stringify(none) + ')');
      // Deckard: 4 fights (2 normal, 2 boss): 10 + 6 form turns of 40 turns, 1 + 0 + 2 + 1 forms
      const D = [
        { turns: 10, formEntries: 1, formTurns: 4, fearApplied: 3, flinches: 2, allyHarm: 0, extraThing: 5 },
        { turns: 10, formEntries: 0, formTurns: 0, fearApplied: 0, flinches: 0, allyHarm: 0 },
        { turns: 10, formEntries: 2, formTurns: 6, fearApplied: 5, flinches: 4, allyHarm: 0 },
        { turns: 10, formEntries: 1, formTurns: 2, fearApplied: 0, flinches: 0, allyHarm: 1 }];
      ['normal', 'normal', 'boss', 'boss'].forEach(function (k, i) { S.recordKit('deckard', D[i], k); });
      // Rai'el: 2 fights: orb in the first only (firstConjureRound 2), 2 conjures, 6 rounds alive, 4 uses / 6 hits, orb 30 vs his 10
      S.recordKit('rael', { turns: 8, conjures: 2, orbRoundsAlive: 6, scorchUses: 4, scorchHits: 6, scorchDmg: 30, raelDmg: 10, burnJumps: 3, marshFires: 1, allyHarm: 0, firstConjureRound: 2 }, 'normal');
      S.recordKit('rael', { turns: 8, conjures: 0, scorchDmg: 0, raelDmg: 12, allyHarm: 0, firstConjureRound: 0 }, 'normal');
      const sec = sectionOf(S.reportText([]));
      const i0 = S.reportText([]).indexOf('== conditional heals'), i1 = S.reportText([]).indexOf('== hero kit counters'), i2 = S.reportText([]).indexOf('== quests');
      t.ok(i0 >= 0 && i1 > i0 && i2 > i1, 'the section follows "== conditional heals" (and precedes "== quests")');
      t.ok(/deckard\s+fights\s+4 · per fight: turns 10 · form entries 1 · form turns 3 · fear applied 2 · flinches 1.5 /.test(sec), 'Deckard per-fight means (' + sec.split('\n')[1] + ')');
      t.ok(/extraThing 1.25/.test(sec), 'an unknown extra field is read generically');
      t.ok(/form entry rate 75% of fights · form uptime 30% of his turns · fear applied per form 2 · flinches a fight 1.5 · fights with allyHarm > 0: 1 \(MUST BE 0\)/.test(sec), 'Deckard derived rates exact (' + sec.split('\n')[2] + ')');
      t.ok(/fights with an orb 50% · orb conjured by round 2 50% of fights · orb survival rounds 3 · Scorch hits per use 1.5 · orb share of his damage 58% · burn jumps a fight 1.5 · Marshmallow fires a fight 0.5 · fights with allyHarm > 0: 0$/m.test(sec), 'Rai\'el derived rates exact (' + sec.split('\n').filter(function (l) { return /rates: fights with an orb/.test(l); })[0] + ')');
      t.ok(!/boss \(n 2\)/.test(sec), 'a kind row needs n >= 20');
      for (let i = 0; i < 20; i++) S.recordKit('deckard', { turns: 2, formEntries: 1, formTurns: 1 }, 'elite');
      t.ok(/elite \(n 20\)\s+form entry rate 100%/.test(sectionOf(S.reportText([]))), 'n >= 20 for a kind: its row, with the same derived rates');
      S.reset(); S.startRun(['slate']);
      ['normal', 'normal', 'boss', 'boss'].forEach(function (k, i) { S.recordKit('deckard', D[i], k); });
      S.recordKit('rael', { turns: 8, conjures: 2, orbRoundsAlive: 6, firstConjureRound: 2 }, 'normal');
      const raw = S.rawText();
      t.ok(/R\tkit\.deckard\.fights\t4\n/.test(raw) && /R\tkit\.deckard\.turns\t40\n/.test(raw) && /R\tkit\.deckard\.formEntries\t4\n/.test(raw) && /R\tkit\.deckard\.fearApplied\t8\n/.test(raw), 'raw=1: kit.<id>.fights and the sums');
      t.ok(/R\tkit\.deckard\.with\.formEntries\t3\n/.test(raw) && /R\tkit\.deckard\.with\.allyHarm\t1\n/.test(raw), 'raw=1: fights with the field > 0');
      t.ok(/R\tkit\.deckard\.k\.boss\.fights\t2\n/.test(raw) && /R\tkit\.deckard\.k\.boss\.formTurns\t8\n/.test(raw), 'raw=1: by kind');
      t.ok(/R\tkit\.rael\.conjures\t2\n/.test(raw) && /R\tkit\.rael\.by2\t1\n/.test(raw) && /R\tkit\.rael\.has2\t1\n/.test(raw) && !/kit\.rael\.firstConjureRound/.test(raw), 'raw=1: Rai\'el\'s sums and the round-2 count (firstConjureRound is not summed)');
      t.ok(!/R\tkit\.deckard\.halvedHits\t/.test(raw), 'raw=1: a zero field emits no line');
    } finally { S.reset(); }
  });
  T.suite('sim: hero kit counters - readKits reads only the heroes that started the fight; a throw is recorded, not fatal', function (t) {
    const S = window.DD_SIM;
    if (!S || typeof S.readKits !== 'function') { t.ok(false, 'DD_SIM.readKits exposed'); return; }
    const G = S.reset();
    withFakeKits(function () {
      const seen = [];
      DD.Deckard = { stats: function (cs) { seen.push('d'); return { turns: 3, formEntries: 1, allyHarm: 0 }; } };
      DD.Rael = { stats: function () { throw new Error('boom'); } };
      const cs = { units: [] };
      S.readKits(cs, [{ kind: 'hero', defId: 'deckard' }, { kind: 'hero', defId: 'rael' }, { kind: 'hero', defId: 'slate' }, { kind: 'hero', defId: 'deckard' }], 'normal');
      t.eq(seen.length, 1, 'stats read once per started hero (an unknown hero is skipped)');
      t.eq([G.kit.deckard.fights, G.kit.deckard.f.turns, G.kit.deckard.k.normal.fights].join(), '1,3,1', 'Deckard recorded, under its kind');
      t.ok(!G.kit.rael, 'a throw records nothing');
      t.ok(G.errors.some(function (e) { return /stats of kit rael threw: Error: boom/.test(e); }), 'the throw is pushed to the sim errors, not rethrown');
      DD.Deckard = { stats: function () { return null; } };
      DD.Rael = {};
      S.readKits(cs, [{ kind: 'hero', defId: 'deckard' }, { kind: 'hero', defId: 'rael' }], 'boss');
      t.eq(G.kit.deckard.fights, 1, 'a null result and a module without stats record nothing');
      delete DD.Deckard; delete DD.Rael;
      S.readKits(cs, [{ kind: 'hero', defId: 'deckard' }, { kind: 'hero', defId: 'rael' }], 'boss');
      t.eq(G.kit.deckard.fights, 1, 'no module at all: nothing recorded and no error');
      t.eq(G.errors.length, 1, 'only the one throw is an error');
    });
    S.reset();
  });
  // h25 (plan D18): Dave Prime's row (a fake DD.DavePrime for the test only; the real module, once his file lands, is put back)
  T.suite('sim: hero kit counters - Dave Prime (h25): the fields, the derived rates and the MUST-BE-0 gates on a fake DD.DavePrime', function (t) {
    const S = window.DD_SIM;
    if (!S || typeof S.recordKit !== 'function' || typeof S.readKits !== 'function') { t.ok(false, 'DD_SIM.recordKit / readKits exposed'); return; }
    const had = Object.prototype.hasOwnProperty.call(DD, 'DavePrime'), old = DD.DavePrime;
    S.reset();
    try {
      const spec = S.KIT_STATS.daveprime;
      if (!t.ok(!!spec && spec.mod === 'DavePrime', 'KIT_STATS.daveprime names the module DD.DavePrime')) return;
      t.eq(spec.cols.map(function (c) { return c[0]; }).join(), 'turns,draws,trips,drawReady,tripReady,drawUsedReady,tripUsedReady,readyIdle,refusedRoom,cut,tripped,ownDmg,doubles,heals,healHp,beamBonus,huddles,huddled,halved,sig,chats,lingered,allyHarm,boopBump', 'Dave Prime fields = plan D18, in order');
      // no module: nothing is read, nothing recorded, the section says "none"
      delete DD.DavePrime;
      const G0 = S.reset();
      S.startRun(['slate']);
      S.readKits({ units: [] }, [{ kind: 'hero', defId: 'daveprime' }], 'normal');
      t.ok(!G0.kit.daveprime && G0.errors.length === 0, 'no DD.DavePrime: nothing recorded, no error');
      t.ok(/== hero kit counters[^\n]*: none/.test(sectionOf(S.reportText([]))), 'no DD.DavePrime: the section prints "none"');
      S.reset(); S.startRun(['slate']);
      // the fake module: two fights read through readKits (the real path), stats(cs) called once per fight
      const F = [
        { turns: 6, draws: 2, trips: 2, drawReady: 2, tripReady: 3, drawUsedReady: 2, tripUsedReady: 3, readyIdle: 1, refusedRoom: 0, cut: 30, tripped: 6, ownDmg: 30,
          doubles: 2, heals: 1, healHp: 4, beamBonus: 4, huddles: 1, huddled: 3, halved: 3, sig: 0, chats: 0, lingered: 0, allyHarm: 0, boopBump: 0 },
        { turns: 4, draws: 1, trips: 1, drawReady: 2, tripReady: 2, drawUsedReady: 1, tripUsedReady: 1, readyIdle: 1, refusedRoom: 1, cut: 10, tripped: 4, ownDmg: 30,
          doubles: 1, heals: 1, healHp: 2, beamBonus: 2, huddles: 0, huddled: 0, halved: 0, sig: 1, chats: 1, lingered: 0, allyHarm: 0, boopBump: 2, extraDave: 3 }];
      let calls = 0;
      DD.DavePrime = { stats: function () { return F[calls++]; } };
      S.readKits({ units: [] }, [{ kind: 'hero', defId: 'daveprime' }, { kind: 'hero', defId: 'daveprime' }], 'normal');
      S.readKits({ units: [] }, [{ kind: 'hero', defId: 'daveprime' }], 'normal');
      t.eq(calls, 2, 'stats(cs) read once per fight he started');
      const sec = sectionOf(S.reportText([]));
      const lines = sec.split('\n');
      const means = lines.filter(function (l) { return /^\s+daveprime\s+fights/.test(l); })[0] || '';
      t.ok(/daveprime\s+fights\s+2 · per fight: turns 5 · Davimoto calls 1.5 · Stepdave calls 1.5 · Davimoto ready 2 · Stepdave ready 2.5 · Davimoto used when ready 1.5 · Stepdave used when ready 2 /.test(means),
        'per-fight means in the field order (' + means + ')');
      t.ok(/LINGERED 0 · ALLY HARM 0 · Boop bump on an ally 1 · extraDave 1.5$/.test(means), 'the gate fields print, an unknown extra field is read generically');
      const rates = (lines.filter(function (l) { return /rates: Davimoto use-when-ready/.test(l); })[0] || '').replace(/^\s+rates: /, '');
      t.eq(rates, 'Davimoto use-when-ready 75% · Stepdave use-when-ready 80% · Davimoto calls a fight 1.5 · Stepdave calls a fight 1.5 · doubles a fight 1.5 · ' +
        'Dave share of his damage 45% · Bring It In fires a fight 1 · Bring It In HP a fight 3 · ready calls idle a fight 1 · refused for room a fight 0.5 · ' +
        'HP saved by Huddled a fight 1.5 · fights with lingered > 0: 0 · fights with allyHarm > 0: 0', 'Dave Prime derived rates exact');
      const raw = S.rawText();
      t.ok(/R\tkit\.daveprime\.fights\t2\n/.test(raw) && /R\tkit\.daveprime\.cut\t40\n/.test(raw) && /R\tkit\.daveprime\.with\.draws\t2\n/.test(raw) &&
        /R\tkit\.daveprime\.with\.doubles\t2\n/.test(raw) && !/R\tkit\.daveprime\.with\.lingered\t/.test(raw), 'raw=1: sums and the KIT_WITH counts (draws, doubles; no lingered fight)');
      // a fight where a Dave lingered and an ally was hurt: both gates shout
      S.recordKit('daveprime', { turns: 3, draws: 1, lingered: 1, allyHarm: 2 }, 'boss');
      const bad = (sectionOf(S.reportText([])).split('\n').filter(function (l) { return /rates: Davimoto use-when-ready/.test(l); })[0] || '');
      t.ok(/fights with lingered > 0: 1 \(MUST BE 0\) · fights with allyHarm > 0: 1 \(MUST BE 0\)$/.test(bad), 'lingered / allyHarm > 0: "(MUST BE 0)" on both (' + bad + ')');
      t.ok(/R\tkit\.daveprime\.with\.lingered\t1\n/.test(S.rawText()), 'raw=1: kit.daveprime.with.lingered counts the fight');
    } finally {
      if (had) DD.DavePrime = old; else delete DD.DavePrime;
      S.reset();
    }
  });
})();
