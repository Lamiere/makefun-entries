# HomeLedger — the Rivera family budget

A household budget site for an invented household, the Rivera family, for
November 2026. It runs from static files with no network request, on a
desktop and on a phone.

## What it does

Six pages, every one reached from the navigation:

- **Dashboard** — the month at a glance: money in ($5,400), spent so far
  ($4,309.25 of $4,550 planned), left to spend ($1,090.75), the biggest
  cost (Housing, $1,650), a month-progress bar, a donut of where the money
  went, a budget check, the latest spending and the bills still to come.
- **Budget** — ten envelopes with a plan and a spend each. The planned
  figures are editable and the totals move at once. Utilities is over
  budget this month ($367.70 spent against a $240 plan) and shows red.
- **Transactions** — all 23 expense rows ($3,459.65), with a form to add
  one, a category filter, and a remove button on each row. The savings
  moved aside ($849.60) is not an expense, so it lives on Goals instead.
- **Bills** — nine bills: six paid, three still to come (phone, gym, home
  insurance). Each can be marked paid or unpaid.
- **Goals** — four savings goals with progress bars and a form to add
  money to each, capped at the goal's target so a goal never takes more
  than it needs.
- **Insights** — spending by week, November against October, three things
  worth doing, and where the money came from.

Changes are kept in localStorage (with an in-memory fallback), so the
site remembers what the household did and still works offline.

## How it is built

Plain files under `app/`, no build step, no library, no framework:

- `index.html` — the shell: header, navigation, and the page mount.
- `style.css` — warm paper, deep green and gold; a phone layout under
  720px.
- `data.js` — the November figures, invented and internally consistent.
- `store.js` — the working state, its persistence, and its changes.
- `format.js` — money, percents and dates, and escaping for typed text.
- `charts.js` — hand-rolled SVG donut, columns and sparklines.
- `views.js` — one renderer per page.
- `main.js` — the hash router and the controls' wiring.

`main.ts` (Node 22, standard library only) hands the entry in: it copies
`app/` and `screenshots/` to `/output` and writes `dossier.json` with
the vendored make.fun library. `serve.ts` serves `app/` locally for
trying it out. `shots.json` lists the screenshots and the views they
were taken of.

## Trying it out

```sh
node serve.ts
# open http://localhost:8080
```

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
