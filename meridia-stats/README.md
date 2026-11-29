# Meridia Statistics Office — national statistics site

The official statistics site of the **Republic of Meridia**, a fictional
country of 4.84 million people whose capital is Port Meridia. Built for the
make.fun bounty “Make the best national statistics site”.

## What it is

A working statistics site that runs offline from static files — no build
step, no libraries, no network requests. Every figure is fictional but
internally consistent (regional populations sum to the national total,
regional GDP per capita weights to the national figure) and each one names
its source and year.

## Pages (all reached from the navigation bar)

- **Home** — key-indicator dashboard with sparklines, GDP trend, age
  structure, latest releases and the largest regions.
- **Population** — population trend 2019–2025, age-structure donut,
  population by region and by year.
- **Economy** — GDP trend, output by sector, trade in goods and services.
- **Labour** — unemployment and wage trends, unemployment by region.
- **Prices** — CPI inflation trend, what drove prices in 2025, inflation
  by year.
- **Regions** — all eight regions; pick one to see its detail panel.
- **Data explorer** — every headline indicator in one table, 2019–2025.
- **About and methodology** — how the figures are made and how to use them.

## Controls that work

- **Year selector (2019–2025)** on the trend pages: changes the figures
  and highlights that year on the charts.
- **Region selector** on the Regions page: updates the detail panel, the
  chart highlight and the table row.
- **Searchable, sortable table** in the Data explorer: type to filter,
  click any column heading to sort.
- **CSV download** in the Data explorer: the whole table as a CSV file,
  built in the browser from the site's own data.

## Charts

Hand-rolled SVG in `app/charts.js` — line charts, horizontal bar charts,
donut charts and sparklines. No chart library is used.

## Files

```
main.ts                  entrypoint: copies app/ + screenshots/ to /output,
                         writes dossier.json with the vendored library
serve.ts                 tiny static server for local testing (node serve.ts)
vendor/makefun-frontend.ts  the kit's library, unchanged
app/
  index.html             shell: masthead, navigation, footer
  style.css              the whole look: navy, teal and amber on paper
  data.js                every figure, region and release
  charts.js              hand-rolled SVG charts
  views.js               one render function per page
  main.js                hash routing and all the controls
screenshots/             1-home.png, 2-economy.png, 3-regions.png,
                         4-home-phone.png
```

## Run it

```
node serve.ts            # serves app/ on http://localhost:8080
```

Or any static server with `app/` at its root. To build the hand-in:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Licence

MIT — see `LICENSE`.
