READY: h23 simkit

# h23 simkit: the sim's window onto Deckard's and Rai'el's kits (plan D18, 1.4)

Owner: `h23:simkit`. Code: `tests/sim/sim.js` (the `KIT_STATS` table, `recordKit`, `readKits`, `kitDerived` / `kitLines`, `kitRaw`,
one call line each in `fight()`, `reportLines`, `rawLines`, three names on `window.DD_SIM`). Suites: `tests/docs_tests.js`, at the end
("sim: hero kit counters - ..." x2, with a FAKE `DD.Deckard` / `DD.Rael` installed for the test only and restored after).

## What each hero must provide

`DD.Deckard.stats(cs)` and `DD.Rael.stats(cs)`: pure, JSON-safe, `cs` = `DD.Combat.state` read AFTER the fight has ended (the
sim calls it once per real fight the hero STARTED, whatever happened to him). Return an object of numbers; the sim ignores
non-numbers, a `null`, and the names `fights, with, k, by2, has2`. Rules for the counters (D18):
- REAL fights only: never count while `DD.Act.simulating` (HUD previews, `DD.AI.estimate`, AutoPlay dry runs run on copies).
- Counters live in `u.data` (the hero's unit, or `cs.data`), no RNG, no gameplay read, and they are per fight (a fresh fight starts at 0).
- Fields are summed per fight and shown as means per fight. Add fields freely (they print under the named ones, alphabetically,
  and raw as `R kit.<id>.<field>`); never rename the D18 ones.
- `allyHarm` = HP lost or Burn gained by any non-foe from anything of the hero's own (Wildfire oil the player lit on purpose
  is `oilBurn`, apart). The section prints `fights with allyHarm > 0: n (MUST BE 0)` when n > 0.

Deckard (D18 order): `turns` (his own turns started), `formEntries`, `formTurns` (his turns started inside the Dread form),
`fearApplied` (Frightened applications by his skill hits), `flinches` (foe back-offs), `halvedHits` / `halvedSaved` (hits on him
that fear halved, HP saved), `formDmg` (extra damage the form added), `takenSaved`, `charms`, `trades`, `examples`,
`exampleBonusHits`, `divFires` / `divHp` (Dread Dividend fires, HP), `allyHarm`.
Rai'el (D18 order): `turns`, `conjures` (orbs summoned), `orbTurns`, `orbDeaths`, `orbRoundsAlive` (summed over orbs: rounds from
conjure to death or fight end), `scorchUses` / `scorchHits` / `scorchDmg` (the orb's Scorch: casts, targets hit, damage),
`raelDmg` (his own damage, not the orb's), `burnJumps` / `jumpBurn`, `marshFires` / `marshHp`, `wildfireTiles`, `wildfireBurns`,
`allyHarm`, `pebExchanges`.
One optional extra: `firstConjureRound` (Rai'el; the round of his first orb, 0 or absent when none). It is NOT summed; the sim counts
the fights where it is 1..2 as "conjured by round 2" (reported only for fights that returned the field; else the section shows
orbs conjured a fight).

## The section

`== hero kit counters (per hero, per fight that hero started ...)`, printed right after `== conditional heals` (before `== quests`,
inside the heal-pass block: like every section there, it prints only once some hero has a tally, which every real run has). With
no hero registered or no fight started by one it reads `...: none`. Per hero:

    deckard    fights  412 · per fight: turns 9.1 · form entries 0.8 · ... (every field in table order, then unknown fields)
               rates: form entry rate 61% of fights · form uptime 30% of his turns · fear applied per form 2.1 · flinches a fight 3.2 · fights with allyHarm > 0: 0
               regular (n 300)    <the same rates>      (rows for regular / elite / mini / boss with n >= 20, like "== quests")

Derived: Deckard: form entry rate = fights with formEntries >= 1 / fights; form uptime = formTurns / turns; fear per form =
fearApplied / formEntries; flinches a fight; fights with allyHarm > 0. Rai'el: fights with an orb (conjures >= 1); conjured by round 2
(or conjures a fight); orb survival rounds = orbRoundsAlive / conjures; Scorch hits per use = scorchHits / scorchUses; orb share =
scorchDmg / (scorchDmg + raelDmg); burn jumps and Marshmallow fires a fight; fights with allyHarm > 0. A zero denominator prints `-`.

## Raw lines (raw=1; all sums, merge over pages with any adder)

`R kit.<id>.fights`, `R kit.<id>.<field>` (sum over fights), `R kit.<id>.with.<field>` for field in formEntries, conjures,
allyHarm (fights with the field > 0), `R kit.<id>.by2` / `.has2` (the round-2 count and its denominator), and the same under
`R kit.<id>.k.<kind>.*` (kind: normal, elite, miniboss, boss). Zero values emit no line. `DD_SIM`: `KIT_STATS`, `recordKit(id, stats, kind)`,
`readKits(cs, heroUnits, kind)`.

## Pooling scripts

`.tmp/heal/baseline/merge.awk` and `.tmp/h19/bal/lifts.awk` sum every `R <key> <n>` line (`S[$2] += $3`), so they pool `kit.*`
unchanged (the "full" tables just do not print it); `split.awk` reads the run lines and `fp.awk` only named keys: nothing to patch.
New reader (not a patched copy): `.tmp/h23/bal/scripts/kit.awk` (`awk -f kit.awk page*.txt`: per-fight means and the derived rates pooled).

## Deviations / Requests

- None to the contract. The suites sit in `tests/docs_tests.js` (where every other DD_SIM suite lives; the sim's own file is not a suite file).

## Review (h23)

Forced page (from=161700 seeds=100 party=deckard,rael,pebbles,josiah) and the default page both print the "== hero kit counters"
section with both heroes; default page 0 errors, 0 DD.warn. The forced page showed Rai'el allyHarm 0.08 a fight (13 fights, MUST BE 0)
and 14 "REVDBG" DD.warn lines: debug probe code (__rdbg / REVDBG) is still inside js/data/heroes/rael.js (lines ~153-157, ~701), which
another reviewer was editing at the time. Not my file: it must be removed and the unit-blocked Backdraft push (allytrue blkunit) fixed.
