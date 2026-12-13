# Dev log

A dated log of the work, newest first. Releases are in the git history; this log also covers work in progress and
the user's decisions. Start with [HANDOVER.md](HANDOVER.md).

## 2026-12-13

- **The v3.7 build resumed.** The main PC was shut down on Dec 9 23:19 and Dec 10 16:41, and the build was resumed
  each time.
- **Finished since Dec 9:**
  - the act-4 doors fixes, checked again;
  - integration of the two lanes;
  - the per-hero lift plan.
- **Integration numbers** (normal, 100 runs, before tuning):
  - four-act wins 65%, against 24% in v3.6;
  - no-healer parties win 0.92× as often as healer parties (0.30× in v3.6);
  - every boss is under the 30% unwarned-damage cap;
  - the fairness checks moved a long way, e.g. party HP lost before the first hero hit lands went from 4.4% to about 0.5%.
- **The lift plan's probe** (enemy HP ×1.55): 43% overall, 0.74×. The gap reopens in longer fights. Dr. Iris is the
  top killer of healer-less parties, because her gaze ignores armor.
- **The user's direction on the healers:** rework Ellaria and Josiah instead of keeping their heals as they stand.
  Quotes are in [plans/balance-plan.md](plans/balance-plan.md), section 10.
  - **Josiah:** leans into poison, with splash healing from rank-ups; **enemy poison immunities are removed**.
  - **Ellaria:** Healing Spring as it stands goes, and splash healing comes back through rank-ups or talents.
  - Both happen in v3.8.
  - For v3.7, the healer floor (their parties held at v3.6 rates) is dropped.
- **Handover docs:** this log and [HANDOVER.md](HANDOVER.md) were added, the plans copied into [plans/](plans/), and
  the v3.7 work in progress snapshotted to the branch `wip/v3.7`.
- **The hero lifts were built and reviewed.** The reviews found two edge cases where a hero healed less than in v3.6:
  - Benedick: a foe stopped twice in one round healed him once, where v3.6 healed him twice.
  - Dave Prime: one rare turn's hugs healed 3, where v3.6 healed 4.
  
  Lead ruling: no hero heals less than in v3.6, even in edge cases; the QA fixer restores both. The lifts' measured
  effect is checked first thing in tuning.
- **Tuning started** with the healer floor dropped. The build was briefly stopped and resumed so the tuner got the
  new rule.

## 2026-12-09

- **The build resumed** after the Dec 9 00:39 shutdown.
- **Lead decisions on the act-4 doors:**
  - the Coven's Hex Thread snaps only along lines the party could see at the end of its turn;
  - Bar None can be escaped;
  - no wind-up takes a full-HP hero to 0 on its own;
  - the Theme Song always leaves a safe tile within one move.

## 2026-12-08

- **Bosses are exempt from Slate's new lock.** The hero review found 17 boss-tier kinds can be grabbed, and a 1-AP grab
  must not switch off a boss's mechanics. A held boss acts as in v3.6; non-boss foes are locked, and elites can hit Slate
  only.
- **The build resumed** after the Dec 7 shutdowns. Finished results are now saved in the workflow script, so a resume
  can't re-run them.

## 2026-12-07

- **The read-only measurement of v3.6 ran:**
  - normal 24%, brutal 5%, casual 82%;
  - no-healer parties won 13.5%, against Ellaria's 52.3% and Josiah's 41.4%;
  - bosses dealt 56-95% of their damage as unwarned hits;
  - only 9% of rank-ups changed anything;
  - Slate's held foe still hit 78% of the time.
- **The plan was written:** [plans/balance-plan.md](plans/balance-plan.md).
- **The user's answers:**
  - **4** skill ranks;
  - two releases, v3.7 "Fair Fights" then v3.8 "Level Up";
  - Slate's held foe can't move or attack;
  - Ellaria is left for later;
  - the 30% boss cap;
  - 4 new enemy kinds and about 6 new items.
- **The healers, the same day:** "bring other characters up rather than nerf winrate across the board". v3.7 now lifts
  the 23 non-healer heroes.
- **The v3.7 build started.**

## 2026-12-06

- **v3.6 released:** Dave Prime, the 25th hero, and Rai'el's name fixed.
- **Machine load:** the user asked for less CPU after heavy runs crashed apps. Since then: at most 2 agents and 2
  headless Chromes.
- **Queued:** the fairness pass, then the between-runs stash, then earned outfits.

## Earlier releases

| Date | Version | What |
|---|---|---|
| 2026-12-04 | v3.5.1 | Deckard's Frightened foes flee; Rai'el's orb burns out after 3 turns |
| 2026-12-02 | v3.5 | Deckard the Trustworthy and Rai'el the Controlled |
| 2026-11-28 | v3.4 | Priscilla and Master Dorkhai, and the shared quest system; Dorkhai buffed |
| 2026-11-21 | v3.3 | Rasma, Biz and Phat Gus |
| 2026-11-18 | v3.2 | Conditional healing for the 16 heroes other than Ellaria |
| 2026-11-18 | v3 / v3.1 | Act 4 "Under the Table" and Benedick |
| 2026-11-14 | v2 | Character-linked healing, balance refits |
| 2026-11-01 | v1 | The full game |
