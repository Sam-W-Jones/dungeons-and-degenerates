# Queued: earned outfits per character (user, Nov 29 2026)

Verbatim: "Additionally, i'd like to put an "earned" mechanic into the game, that should persist across runs, namely the unlocking
of new outfits for each character. These outfits *should* confer bonuses, but not straight up buffs. For example, allowing the
character to start with different skills."

Lead's reading (defaults; confirm the questions with the user before building):
- META PROGRESSION that persists across runs (the Hall / save): each hero has outfits (alternate looks) that are EARNED, not
  bought; a new look on the sprite and portrait (rotation-safe, house style) AND a sidegrade: NOT a flat stat buff. Kinds of
  bonus: a different starting skill (the user's example), a different basic attack, a different starting item or passive tweak,
  a trade-off (gain X, lose Y). Every outfit's desc == execute; the default outfit stays the baseline.
- Balance: outfits are sidegrades, so the win-rate targets hold with any outfit worn; measure each hero in each outfit against
  the median (0.80-1.25x); no outfit may be strictly better than the default. This multiplies the sim matrix: budget for it.
- Open questions for the user (each with the default): how are outfits earned (default: per-hero achievements - win a run with
  the hero, win with them at a higher difficulty, a hero-specific feat like Priscilla finishing N errands - one outfit each);
  how many per hero (default 2 extra, 24 heroes = 48 outfits: a big art + content job, so ship in waves, a few heroes first);
  are they chosen at party select (default yes, a per-hero outfit picker on the card); do they interact with the 3-item stash or
  the fairness pass (default no); casual / brutal earn them too (default: any difficulty; a harder-difficulty outfit per hero);
  do the real friends want a say on their own character's outfits (the heroes are their real campaign characters: invented
  outfit names and looks stay light and affectionate, and the player behind each hero should get to rename / veto).
- Owners (ARCHITECTURE section 1): meta / persistence (js/core / js/run save: a migration so old saves load), hero defs (an
  `outfits` list per hero), render (sprite painters per outfit; the largest cost), UI (party select picker, Hall gallery of
  earned / locked outfits, an "unlocked!" toast at run end), tests (per-hero outfit suites, a no-strictly-better check),
  docs, the sim (a way to force an outfit per hero for measurement).
- Suggested order: design workflow (one scout, a systems design, a judge, a critic) -> build the framework with ONE pilot hero
  fully done -> the rest of the roster in waves; it fits after the fairness pass and the stash (same save / Hall surfaces).

## User's answers (Nov 29 2026)
- Earning: agreed - one achievement per outfit (win with the hero; a harder-difficulty win; a hero-specific feat).
- Count: 2 extra outfits per hero is fine to start with.
- The friends: "They're happy with randomness. The funnier/weirder the better" - so outfit names, looks and sidegrades may be
  silly, random and weird (no veto step needed; keep them affectionate and never mocking a person; pronoun rules unchanged;
  Phat Gus is an actual squirrel and villains never mock his body; the Dorkhai-Hjalmar history stays vague).
