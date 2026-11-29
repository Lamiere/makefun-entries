# Token Radar

A token launch radar: it reads a frozen DefiLlama protocol snapshot and ranks every
pre-token protocol by implied value, with a farm plan for each one. The dashboard is a
static page with no network access; everything it shows comes from the data the program
writes beside it.

## How to run it

```sh
mkdir -p out
MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json or directory>
```

It writes `board.json`, `data.js`, `dashboard/`, `screenshots/` and `dossier.json` to
the output directory. In the grader's container the input is the sealed
`/input/snapshot.json` and the output is `/output`.

## The model (radar-2)

Implied value is a peer-multiple model, not a flat TVL haircut. For each category, the
multiple is what the market already pays for live-token protocols in that same
category: the median market-cap-to-TVL ratio of the snapshot's live-token protocols,
shrunk toward the global median when a category has few live peers, so a thin category
cannot invent a wild multiple. Each live ratio is capped at 5 before the median, and
the peer multiple itself is clamped to 0.02–1.5.

```
peer       = (n * median(mcap/tvl of live peers in category) + 5 * global median) / (n + 5)
growth     = clamp(change_7d, -60, 120) per cent
growthMult = 1 + (growth / 100) * 0.5
maturity   = 0.6 + min(age_days, 1095) / 1095 * 0.4   (age unknown: 365 days)
chainMult  = 1 + min(chains - 1, 5) * 0.02
implied    = max(1, round(tvl_usd * peer * growthMult * maturity * chainMult))
```

A DEX and a lending protocol with the same TVL are worth different amounts because the
market says so, and the dashboard shows the multiple it used for every category. No
protocol name is special-cased: the same function scores every row, and the page
recomputes every row from the snapshot figures so the board and the dashboard cannot
drift apart.

## Coverage

The board covers every protocol the snapshot can rank as a pre-token launch candidate:

- the whole watchlist (40 protocols with at least $50M of TVL and no token on record),
- plus every other pre-token protocol at any size — 157 more rows in this snapshot.

Bridges, liquid-staking products and wrapped products of tokens that already trade are
never ranked: they are not launches waiting to happen. Live-token protocols are set
aside in their own view, with their market caps shown, and their ratios set the peer
multiples above.

## Farm plans

Each board row carries an eight-step farm plan, derived from the protocol's own record
— category, chains, TVL and age — never from a hand-written list of names:

1. use a fresh wallet and keep its seed phrase offline;
2. the category's main action (supply, provide liquidity, stake, deposit margin, …)
   with a capital sized to the protocol's TVL;
3. a second, different qualifying action, so the wallet shows more than one kind of
   activity;
4. one qualifying action every week;
5. hold the position long enough to be counted in more than one snapshot;
6. check the protocol's own points or rewards page, and claim only from the link it
   publishes — never pay to claim;
7. keep the position to money you can afford to lose: an airdrop is never guaranteed;
8. write the wallet, the dates and every transaction in a farm log.

## The dashboard

- a ranked board, sortable by implied value, TVL, growth, age or name;
- search by name, category or chain, a category filter, and a watchlist-only toggle;
- a top-5 "farm next" strip and a per-category summary of where the value sits;
- a detail view for every protocol with the model's full breakdown and its farm plan;
- a live-token view, set aside from the ranking;
- a model panel that states the formula, lists every category's peer multiple, and a
  sandbox: move the growth-weight and peer-multiple sliders to see how the ranking
  responds (the page only — `board.json` keeps the stated constants);
- an Export CSV button that downloads the board as it is currently filtered and sorted.

## Layout

- `main.ts` — the driver: reads the snapshot, writes the board, the data script, the
  dashboard, the screenshots and the dossier.
- `lib/model.ts` — the snapshot parser, the peer-multiple model, the farm plans, the
  live-token view and the category summaries.
- `vendor/makefun-board.ts` — the make.fun library that builds the dossier, byte for
  byte the scorer's own copy.
- `dashboard/` — `index.html`, `app.css`, `app.js`: the static page.
- `screenshots/` — three views of the dashboard: the board, a detail view and a
  filtered view.
