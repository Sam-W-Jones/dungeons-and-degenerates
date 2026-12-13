# Queued: a between-runs stash (user, Nov 29 2026)

Verbatim: "I also think we should have some sort of inventory that allows "passing over" of items between runs, maybe saving 3
items even on a fail (but they are lost the next run, give them a durability mechanic that is between runs...)"

Lead's reading (defaults, to confirm with the user before building):
- A STASH of up to 3 items that carry from one run to the next. It is filled at the end of a run - win OR loss ("even on a fail").
- The player chooses which up-to-3 items (from the run's inventory / worn gear) to stash when the run ends.
- DURABILITY BETWEEN RUNS: each stashed item has durability that wears across runs; "they are lost the next run" read as: an item
  that has been carried over cannot be carried over again forever - it is used up / lost after its durability runs out (default:
  an item has 2-3 "carries"; each time it is stashed and then taken into a run it loses one; at 0 it breaks and is gone; a LOSS
  stashes items with one extra wear). The user's phrase is ambiguous between "lost after one run" and "decays over several": ASK.
- Open questions for the user (each with the default): which items can be stashed (all? no unique / hero-bound ones?); is it
  per hero or one shared stash; does the stash start a new run equipped or in the pack; how durability shows (a chip / bar);
  does the Hall / tavern / party-select screen show it; does casual differ; does a stashed item keep its upgrades / sockets.
- Owners (ARCHITECTURE section 1): meta / run persistence (js/run, js/core save), item defs (durability field), UI (a stash
  screen at run end and at the start of a run, the Hall), tests, docs; save-data migration (an old save without a stash must load).
- Balance: the stash adds power across runs, so it must be priced into the 40% target (measure with and without a stocked stash).

## User's answers (Nov 29 2026) - these replace the defaults above
- DURABILITY: a stashed item lasts ONE run. It is lost after the run it was carried into ("1 run, it should encourage storing
  different items between runs"). No multi-carry wear, no extra wear on a loss. A carried item can be stashed AGAIN only as a
  fresh choice at the end of that run? NO: it is gone after the run it was carried into - the player must stash different items
  each time (an item already carried this run cannot be re-stashed at its end). [If this reading is wrong the user will say.]
- WHICH ITEMS: ANY item can be stashed.
- ONE SHARED POOL (not per hero): up to 3 items, chosen by the player at the end of a run (win or loss).
- Simplified design: no durability numbers needed; the "durability" is one run of use. Show a "carried over - lost after this
  run" chip on the item. The stash is filled at run end, taken into the next run's starting pack, and emptied when that run ends.
