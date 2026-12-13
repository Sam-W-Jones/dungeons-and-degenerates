# Handover: start here

Read this first when you pick the project up on another computer or in a new Claude Code session. It covers setup, where
the work stands, what comes next, and the standing decisions the user has made. The dated history is in
[DEVLOG.md](DEVLOG.md).

*Last updated 2026-12-13 by the lead Claude Code session on the main PC.*

## 1. What this is

- **Dungeons and Degenerates:** an isometric, turn-based tactical roguelike about a fake D&D party, in vanilla JS and
  canvas. There is no build step and there are no dependencies.
- **The heroes are the user's friends' real campaign characters.** Canon and pronouns matter (§6.1).
- **Repo:** https://github.com/Sam-W-Jones/dungeons-and-degenerates
- **Live:** https://sam-w-jones.github.io/dungeons-and-degenerates/. GitHub Pages serves `main`, so **a push to `main`
  is a release.** Only push game changes to `main` once the full test suite passes.
- **Project rules:** [CLAUDE.md](../CLAUDE.md). **Contract:** [ARCHITECTURE.md](ARCHITECTURE.md). **Design:**
  [DESIGN.md](DESIGN.md). **Per-area notes:** `docs/notes/`.

## 2. Set up on another computer

1. Clone the repo:
   ```
   git clone https://github.com/Sam-W-Jones/dungeons-and-degenerates.git
   ```
2. **To play:** open `index.html` in Chrome or Edge, straight from disk.
3. **To continue the unreleased v3.7 work:** `git checkout wip/v3.7` (see §3; that branch is a snapshot).
4. **Tests and tools** (`tools/test.sh`, `shot.sh`, `sim.sh`):
   - They need **Windows with Git for Windows** (Git Bash): they call `cygpath`.
   - They look for Chrome, then Edge, at the default Windows paths. Set `CHROME=/path/to/chrome.exe` to override.
   - On macOS or Linux they need small edits: replace the `cygpath -m` calls and set `CHROME`.
   - The tools cap concurrent headless Chromes at 3. The main PC uses 2: run `mkdir -p .tmp/locks && echo 2 > .tmp/locks/max`
     (or set `DD_CHROME_SLOTS`).
   - Run `bash tools/test.sh` for every suite, or `bash tools/test.sh "suite=<name>&verbose=1"` for one.
5. **`.tmp/` is git-ignored scratch.** Sim logs, screenshots and workflow logs stay on the main PC. The plans that matter
   are copied into [plans/](plans/).
6. **Claude Code:**
   - `CLAUDE.md` loads by itself. It points here.
   - The main PC's Claude memory does not travel with the repo, so §6 carries everything in it. Keep §6 in step with any
     new decision the user makes.

## 3. Where things stand (2026-12-13)

| | |
|---|---|
| **Live** | v3.6 (commit `052ad11`): 25 heroes, four acts. |
| **`main`** | v3.6, its notes, and these handover docs. None of v3.7 is on `main`. |
| **In progress** | v3.7 "Fair Fights", built on the main PC by a long Claude Code workflow. |
| **`wip/v3.7`** | A snapshot of the main PC's working tree, refreshed at each milestone. It can hold half-finished edits from a step that is mid-run, so tests may fail there. |

**v3.7 done so far.** Each piece was built and then checked by a second agent; both lanes have been merged.
- **Sim tooling:**
  - a fairness report (`fair=1`);
  - a knob for how often autoplay ignores wind-up warnings (`tgmiss=`);
  - `tools/fair_pool.sh` to pool pages.
- **Enemies, acts 1-3:**
  - the move-or-shoot guard: a ranged foe that walked can't use a stand-still skill;
  - ranges cut to 4-5, and most ranged attacks need line of sight;
  - the big volleys wind up a turn ahead;
  - 4 new kinds: a brute and a charger in each of acts 2 and 3.
- **All 11 bosses** moved onto telegraphs. No boss deals more than 30% of party max HP as unwarned at-once damage in a
  fight.
- **Slate:**
  - a held foe that is not a boss can't move or attack;
  - a held elite can still hit Slate;
  - held bosses act as in v3.6;
  - throws are free-aim within range.
- **Pebbles:** Hot Zoomies also burns the tile he ends on.
- **Rasma:** a lunge on With All Due Respect, and 1 armor.
- **Act-4 doors:**
  - the Coven's threads can be dodged;
  - the Goats' Bar None can be escaped;
  - the League's Theme Song always leaves a safe tile within one move.
- **Hero lifts** for the 23 non-healer heroes: built and reviewed. Every lift is upward: more max HP, armor, a hero's own
  conditional heal made bigger or more frequent, or damage reduction. The per-hero plan is
  [plans/v37-lifts-plan.md](plans/v37-lifts-plan.md).

**v3.7 still to do:**
1. **Tuning** (running now, with two read-only QA passes beside it): enemy rows hardened back toward a 40% win rate on
   normal.
2. **Then:** QA fixes, an independent audit, and the release gate.
3. **Release:** a version note in the README, then commit and push to `main`.

**Numbers so far (normal, 100-run sim pages):**

| | v3.6 | v3.7 at integration (before tuning) |
|---|---|---|
| Four-act win rate | 24% | 65% |
| No-healer ÷ healer party win rate | 0.30× | 0.92× |

The healer gap reopens as fights get harder. With enemy HP ×1.55 (43% overall) it read 0.74×. The lifts aim at about
0.82× before tuning.

> **One machine at a time.** While the main PC's workflow runs, it owns the working tree. Before you change game files on
> another computer, stop that workflow (or wait for it to finish), then work from `wip/v3.7` or from `main`.

## 4. Roadmap, in order

Check in with the user before building each one.

1. **v3.7 "Fair Fights"** (above). Its targets:
   - normal ≈ 40% four-act; casual may be easy; brutal about 5-13%;
   - no-healer parties win at least 0.75× as often as Ellaria or Josiah parties;
   - every boss ≤ 30% unwarned at-once damage;
   - no hero lowered.
   - The healer floor (Ellaria and Josiah parties held at their v3.6 rates) was **dropped on 2026-12-13**, because v3.8
     reworks those two kits.
2. **v3.8 "Level Up":**
   - **4 ranks** for every skill. Each rank-up changes what the skill does, not just +1 damage. This is a contract and
     save/UI change, about 650 rank steps.
   - Small-percentage items become flat or rule-changing effects, and about **6 new game-breaking items** are added.
   - **Ellaria and Josiah are reworked:**
     - **Josiah:** his current heal goes and his kit leans into poison, with rank-ups adding splash healing. **Enemy
       poison immunities are removed.**
     - **Ellaria:** Healing Spring as it stands goes, and splash healing comes back through her rank-ups or talents.
   - Then a re-tune.
   - See [plans/balance-plan.md](plans/balance-plan.md), sections 5 and 10.
3. **Between-runs stash:** one shared pool of up to 3 items, carried into the next run only. See
   [plans/stash-brief.md](plans/stash-brief.md).
4. **Earned outfits:** per-character sidegrades, one achievement each, with 2 extra per hero to start. See
   [plans/outfits-brief.md](plans/outfits-brief.md).

## 5. Plans and logs

- [plans/balance-plan.md](plans/balance-plan.md): the approved balance plan. **Sections 5-10, the user's answers and
  later decisions, win over sections 2-4.** On the main PC the build agents read the same file at
  `.tmp/bal-fairness/plan.md`, so update both.
- [plans/fairness-brief.md](plans/fairness-brief.md): the user's original complaints and quotes.
- [plans/v37-lifts-plan.md](plans/v37-lifts-plan.md): the per-hero lifts.
- `docs/notes/v37-contract.md`: the v3.7 build contract, gate checklist and sim seed blocks. It exists on `wip/v3.7`
  only.
- [DEVLOG.md](DEVLOG.md): a dated log, newest first.
- `docs/notes/<area>.md`: per-area notes, with requests and deviations.

## 6. Standing decisions (the user's)

### 6.1 Characters

**Pronouns:**
- **she/her:** Ellaria, Sparrow, Kiri, Priscilla.
- **he/him:** every other hero: Zarathor, Syllamin, Professor Marbles, Marwyn, Josiah, Corelos, Slate, Mayor Buga, Betty,
  Basanos, Valdris, Hjalmar, Pebbles, Benedick, Rasma, Biz, Phat Gus, Master Dorkhai, Deckard, Rai'el, Dave Prime.
- **it:** the summons Hjalmarino and Spooder (Biz's), Davimoto and Stepdave (Dave Prime's).
- **Villains:** Svammiel he; Grand Magister Galbraith he; the Coven's hags she; the Gardener it; the Rapping Goats and
  the bear Ursa Verse he.
- **The League of Villainy:** Kelek, Warduke, Zarak and Zargash he, Skylla she. Zarak is an orc everyone mistakes for a
  dwarf.
- Check pronouns in every report.

**Canon:** confirmed facts are fixed. Invented lore is only a proposal until the user confirms it.
- **Phat Gus** is an actual squirrel (an animal, like Pebbles the dog and Benedick the snail). He wears an acorn-cap
  beanie, doesn't climb, and villains never mock his body.
- **Priscilla** is a goblin apprentice wizard. Her master is unnamed and is not Dorkhai.
- **Master Dorkhai** is a grizzled human guildmaster of Solhaven. How he knows Hjalmar stays vague.
- **Deckard** is a sinister fey warlock who might betray the party. His Dread form buffs him, and the foes he Frightens
  flee.
- **Rai'el** (id `rael`, straight apostrophe) is an elven wildfire druid and Pebbles's master. The two have no gameplay
  bonus together. His flaming orb lasts 3 turns.

### 6.2 Balance and design

- **Never lower a hero.** Raise heroes, or tune enemies.
- **Normal ≈ 40% four-act** (since Nov 29). Casual being easy is fine.
- **Healing:**
  - sustain is character-linked and conditional, and spread across skills, items and passives;
  - no generic heal for every party (the user rejected the First-Aid Fanny Pack);
  - at most one conditional self-heal per hero.
- **The healer gap closes from below** (the user, Dec 7): "i'd rather bring other characters up rather than nerf winrate
  across the board".
- **Ellaria and Josiah:** reworked in v3.8 (§4). Until then their kits stay as they are.
- **Rank-ups and items:**
  - each rank-up must change what a skill does;
  - game-breaking combos are fine ("the fun of roguelikes");
  - the Table of Questionable Blessings stays as it is.
- **Bosses:**
  - every big hit is warned a turn ahead and has a counter;
  - at most 30% of party max HP as unwarned at-once damage;
  - bosses are exempt from Slate's lock.
- **Content:** comedic names and flavor, but mechanics text exact: a skill's `desc` must match what it does.

### 6.3 Working rules

- **Commits:**
  - run the full `tools/test.sh` before any commit to `main`;
  - commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`;
  - never commit `*.stackdump` files.
- **Machine load** (the user's apps crashed under heavy runs):
  - at most 2 agents and 2 headless Chromes at once;
  - run sims and tests one after another, never in parallel with `&`.
- **Silence:** any game URL opened in a visible browser has `debug=1`. Never `sound=1`.
- **Shutdowns:** the user powers the main PC off between sessions, which stops long workflows. "continue" means resume
  where it stopped.

## 7. Keeping this current

The lead session updates this file and [DEVLOG.md](DEVLOG.md) at each milestone (a resume, a finished phase, a release)
and pushes them to `main`. It refreshes `wip/v3.7` at the same time. A session on another computer should do the same:
add a DEVLOG entry, update §3, and push.
