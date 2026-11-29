// views.js — one render function per page. Each returns an HTML string
// for #page; main.js inserts it and wires the controls. Every figure
// comes from data.js and every chart from charts.js.

import { YEARS, LATEST_YEAR, AGE_GROUPS, SECTORS, REGIONS, RELEASES, indicator, seriesOf, changeSince, headline, explorerRows } from './data.js';
import { lineChart, barChart, donutChart, sparkline, legend } from './charts.js';

function sourceNote(source) {
  return '<p class="source">Source: ' + source + '</p>';
}

function yearSelect(year) {
  return '<label class="year-picker">Year <select id="year-select" aria-label="Choose a year">' +
    YEARS.map((y) => '<option value="' + y + '"' + (y === year ? ' selected' : '') + '>' + y + '</option>').join('') +
    '</select></label>';
}

function pageHead(title, intro) {
  return '<header class="page-head"><h1>' + title + '</h1><p class="lede">' + intro + '</p></header>';
}

function kpiCard(card, year) {
  const change = year > 2019
    ? '<span class="delta">' + (card.series.find((p) => p.year === year).value >= card.series.find((p) => p.year === year - 1).value ? '▲' : '▼') + ' vs ' + (year - 1) + '</span>'
    : '<span class="delta">series starts 2019</span>';
  return '<article class="kpi"><h3>' + card.label + '</h3>' +
    '<p class="kpi-value">' + card.value + '</p>' +
    '<p class="kpi-sub">' + card.sub + ' ' + change + '</p>' +
    sparkline(card.series) +
    '<p class="source">' + card.source + '</p></article>';
}

export function renderHome(state) {
  const cards = headline(state.year);
  const gdp = indicator('gdp');
  const pop = indicator('population');
  const regionRows = [...REGIONS].sort((a, b) => b.population - a.population).slice(0, 5);
  return pageHead('Meridia in figures', 'The official statistics of the Republic of Meridia — population, economy, work and prices, published by the Meridia Statistics Office. Figures shown for ' + state.year + '; change the year to explore the series.') +
    '<section class="toolbar">' + yearSelect(state.year) +
    '<p class="toolbar-note">Latest release: Autumn Statistical Bulletin 2025, 14 November 2025.</p></section>' +
    '<section class="kpi-grid">' + cards.map((card) => kpiCard(card, state.year)).join('') + '</section>' +
    '<section class="two-col">' +
    '<article class="panel"><h2>Gross domestic product, 2019–' + LATEST_YEAR + '</h2>' +
    lineChart(seriesOf('gdp'), { highlightYear: state.year, format: (v) => '$' + v.toFixed(1) + 'bn' }) +
    '<p>GDP rose from $71.2bn in 2019 to $86.4bn in 2025, a dip in 2020 when the pandemic closed the ports, then five years of growth.</p>' +
    sourceNote(gdp.source) + '<p><a href="#/economy">More on the economy →</a></p></article>' +
    '<article class="panel"><h2>Who lives in Meridia</h2>' +
    donutChart(AGE_GROUPS, { centre: '4.84m', centreSub: 'people, 2025' }) +
    legend(AGE_GROUPS, (share) => share.toFixed(1) + '%') +
    '<p>Two in three Meridians are of working age. The share aged 65 and over has risen from 13.9% in 2019 to 15.4% in 2025.</p>' +
    sourceNote(pop.source) + '<p><a href="#/population">More on population →</a></p></article>' +
    '</section>' +
    '<section class="two-col">' +
    '<article class="panel"><h2>Latest releases</h2><ul class="releases">' +
    RELEASES.map((r) => '<li><time>' + r.date + '</time><strong>' + r.title + '</strong><span>' + r.detail + '</span></li>').join('') +
    '</ul></article>' +
    '<article class="panel"><h2>Largest regions by population</h2>' +
    barChart(regionRows.map((r) => ({ label: r.name, value: r.population, colour: r.capital ? '#d97706' : '#0e7c7b' })), { format: (v) => (v / 1000).toFixed(2) + 'm' }) +
    '<p>Port Meridia, the capital, holds 1.18 million people — almost a quarter of the country. The smallest region, the Isles of Tarne, holds 276,000.</p>' +
    '<p><a href="#/regions">Explore all eight regions →</a></p></article>' +
    '</section>';
}

export function renderPopulation(state) {
  const pop = indicator('population');
  return pageHead('Population', 'How many people live in Meridia, how old they are, and where they live. The population grew every year from 2019 to 2025.') +
    '<section class="toolbar">' + yearSelect(state.year) + '</section>' +
    '<section class="two-col">' +
    '<article class="panel"><h2>Resident population, 2019–2025</h2>' +
    lineChart(seriesOf('population'), { highlightYear: state.year, format: (v) => v.toFixed(2) + 'm', yDecimals: 2 }) +
    '<p>Growth averaged about 0.8% a year: 4.61 million in 2019 to 4.84 million in 2025. Natural increase added roughly 9,000 people a year; net migration added the rest.</p>' +
    sourceNote(pop.source) + '</article>' +
    '<article class="panel"><h2>Age structure, 2025</h2>' +
    donutChart(AGE_GROUPS, { centre: '66.4%', centreSub: 'aged 15–64' }) +
    legend(AGE_GROUPS, (share) => share.toFixed(1) + '%') +
    '<p>Children (0–14) are 18.2% of the population, working-age people 66.4%, and people aged 65 and over 15.4%. The old-age dependency ratio is 23 per 100 working-age people.</p>' +
    sourceNote('Meridia Statistics Office, Population Estimates 2025') + '</article>' +
    '</section>' +
    '<article class="panel"><h2>Population by region, 2025</h2>' +
    barChart([...REGIONS].sort((a, b) => b.population - a.population).map((r) => ({ label: r.name, value: r.population, colour: r.capital ? '#d97706' : '#12324a' })), { format: (v) => v.toLocaleString('en-US') + 'k' }) +
    sourceNote('Meridia Statistics Office, Regional Population 2025') + '</article>' +
    '<article class="panel"><h2>Population by year</h2><table class="data-table"><thead><tr><th>Year</th><th>Population (million)</th><th>Change on previous year</th></tr></thead><tbody>' +
    YEARS.map((y) => '<tr><td>' + y + '</td><td>' + pop.values[y].toFixed(2) + '</td><td>' + (y === 2019 ? '—' : '+' + ((pop.values[y] / pop.values[y - 1] - 1) * 100).toFixed(1) + '%') + '</td></tr>').join('') +
    '</tbody></table>' + sourceNote(pop.source) + '</article>';
}

export function renderEconomy(state) {
  const gdp = indicator('gdp');
  const tradeBalance = (indicator('exports').values[LATEST_YEAR] - indicator('imports').values[LATEST_YEAR]).toFixed(1);
  return pageHead('Economy', 'Output, trade and the shape of the economy. GDP was $86.4 billion in 2025, $17,850 per person.') +
    '<section class="toolbar">' + yearSelect(state.year) + '</section>' +
    '<section class="stat-strip">' +
    '<div><strong>$86.4bn</strong><span>GDP, 2025</span></div>' +
    '<div><strong>$17,850</strong><span>GDP per capita, 2025</span></div>' +
    '<div><strong>+$' + tradeBalance + 'bn</strong><span>Trade surplus, 2025</span></div>' +
    '<div><strong>68%</strong><span>Services share of output</span></div>' +
    '</section>' +
    '<section class="two-col">' +
    '<article class="panel"><h2>GDP, 2019–2025 ($ billion)</h2>' +
    lineChart(seriesOf('gdp'), { highlightYear: state.year, format: (v) => '$' + v.toFixed(1) + 'bn' }) +
    '<p>The economy shrank 3.2% in 2020, then grew every year after: +8.1% in 2021, +7.1% in 2022, +4.1% in 2023, +2.3% in 2024 and +1.6% in 2025.</p>' +
    sourceNote(gdp.source) + '</article>' +
    '<article class="panel"><h2>What Meridia produces, 2025</h2>' +
    donutChart(SECTORS, { centre: '68%', centreSub: 'services' }) +
    legend(SECTORS, (share) => share + '%') +
    '<p>Services dominate: finance and shipping in Port Meridia, tourism along the Kestrel Coast and Southshore. Industry is a quarter of output; agriculture, 8%.</p>' +
    sourceNote('Meridia Statistics Office, National Accounts 2025') + '</article>' +
    '</section>' +
    '<article class="panel"><h2>Trade in goods and services</h2>' +
    '<p>Exports were $31.2bn in 2025 against imports of $29.8bn — a surplus of $1.4bn. The largest exports are ships and marine equipment ($7.9bn), processed food ($5.4bn) and financial services ($4.8bn).</p>' +
    '<table class="data-table"><thead><tr><th>Year</th><th>Exports ($bn)</th><th>Imports ($bn)</th><th>Balance ($bn)</th></tr></thead><tbody>' +
    YEARS.map((y) => {
      const ex = indicator('exports').values[y];
      const im = indicator('imports').values[y];
      return '<tr><td>' + y + '</td><td>' + ex.toFixed(1) + '</td><td>' + im.toFixed(1) + '</td><td>' + (ex - im).toFixed(1) + '</td></tr>';
    }).join('') + '</tbody></table>' +
    sourceNote('Meridia Statistics Office, Trade in Goods and Services 2025') + '</article>';
}

export function renderLabour(state) {
  const unemp = indicator('unemployment');
  const wage = indicator('wage');
  return pageHead('Labour', 'Who works, what they earn, and how many are looking for work. Unemployment was 4.1% in 2025, the lowest in the series.') +
    '<section class="toolbar">' + yearSelect(state.year) + '</section>' +
    '<section class="stat-strip">' +
    '<div><strong>4.1%</strong><span>Unemployment, 2025</span></div>' +
    '<div><strong>2.31m</strong><span>People in work, 2025</span></div>' +
    '<div><strong>$2,140</strong><span>Median monthly wage</span></div>' +
    '<div><strong>79.4</strong><span>Years life expectancy</span></div>' +
    '</section>' +
    '<section class="two-col">' +
    '<article class="panel"><h2>Unemployment rate, 2019–2025 (%)</h2>' +
    lineChart(seriesOf('unemployment'), { colour: '#12324a', highlightYear: state.year, format: (v) => v.toFixed(1) + '%' }) +
    '<p>Unemployment jumped to 7.1% in 2020 as the ports closed, then fell every year after as shipping, tourism and construction recovered.</p>' +
    sourceNote(unemp.source) + '</article>' +
    '<article class="panel"><h2>Median monthly wage, 2019–2025 ($)</h2>' +
    lineChart(seriesOf('wage'), { highlightYear: state.year, format: (v) => '$' + v.toLocaleString('en-US'), yDecimals: 0 }) +
    '<p>Wages rose from $1,780 in 2019 to $2,140 in 2025 — up 20% over six years, and 7.4% in real terms once prices are taken into account.</p>' +
    sourceNote(wage.source) + '</article>' +
    '</section>' +
    '<article class="panel"><h2>Unemployment by region, 2025</h2>' +
    barChart([...REGIONS].sort((a, b) => a.unemployment - b.unemployment).map((r) => ({ label: r.name, value: r.unemployment, colour: r.capital ? '#d97706' : '#0e7c7b' })), { format: (v) => v.toFixed(1) + '%' }) +
    '<p>Port Meridia has the lowest unemployment at 3.4%; the Isles of Tarne the highest at 5.6%, where seasonal fishing work leaves winter gaps.</p>' +
    sourceNote('Meridia Statistics Office, Labour Force Survey 2025') + '</article>';
}

export function renderPrices(state) {
  const infl = indicator('inflation');
  return pageHead('Prices', 'What things cost and how fast prices rise. Consumer price inflation was 2.8% in 2025, inside the Statistics Office’s 2–3% target band.') +
    '<section class="toolbar">' + yearSelect(state.year) + '</section>' +
    '<section class="two-col">' +
    '<article class="panel"><h2>Consumer price inflation, 2019–2025 (%)</h2>' +
    lineChart(seriesOf('inflation'), { colour: '#d97706', highlightYear: state.year, format: (v) => v.toFixed(1) + '%' }) +
    '<p>Inflation peaked at 5.1% in 2022 when energy and shipping costs spiked, then eased to 2.8% by 2025 as fuel prices fell back.</p>' +
    sourceNote(infl.source) + '</article>' +
    '<article class="panel"><h2>What drove prices in 2025</h2>' +
    barChart([
      { label: 'Food and drink', value: 3.4, colour: '#0e7c7b' },
      { label: 'Housing and utilities', value: 3.1, colour: '#12324a' },
      { label: 'Transport', value: 1.9, colour: '#0e7c7b' },
      { label: 'Clothing', value: 1.2, colour: '#12324a' },
      { label: 'Recreation', value: 2.6, colour: '#0e7c7b' },
      { label: 'All items', value: 2.8, colour: '#d97706' },
    ], { format: (v) => v.toFixed(1) + '%' }) +
    '<p>Food prices rose fastest at 3.4%; transport rose slowest at 1.9% as ferry fares were held flat. The basket is re-weighted every January from household spending surveys.</p>' +
    sourceNote(infl.source) + '</article>' +
    '</section>' +
    '<article class="panel"><h2>Inflation by year</h2><table class="data-table"><thead><tr><th>Year</th><th>Annual inflation</th><th>Change on previous year</th></tr></thead><tbody>' +
    YEARS.map((y) => '<tr><td>' + y + '</td><td>' + infl.values[y].toFixed(1) + '%</td><td>' + (y === 2019 ? '—' : (infl.values[y] - infl.values[y - 1] >= 0 ? '+' : '') + (infl.values[y] - infl.values[y - 1]).toFixed(1) + ' pts') + '</td></tr>').join('') +
    '</tbody></table>' + sourceNote(infl.source) + '</article>';
}

function regionDetail(region) {
  return '<article class="panel region-detail"><h2>' + region.name + (region.capital ? ' — the capital region' : '') + '</h2>' +
    '<p>' + region.note + '</p>' +
    '<dl class="facts">' +
    '<div><dt>Population</dt><dd>' + region.population.toLocaleString('en-US') + ',000</dd></div>' +
    '<div><dt>Share of Meridia</dt><dd>' + (region.population / 48.42).toFixed(1) + '%</dd></div>' +
    '<div><dt>GDP per capita</dt><dd>$' + region.gdpCapita.toLocaleString('en-US') + '</dd></div>' +
    '<div><dt>Unemployment</dt><dd>' + region.unemployment.toFixed(1) + '%</dd></div>' +
    '<div><dt>Median monthly wage</dt><dd>$' + region.wage.toLocaleString('en-US') + '</dd></div>' +
    '<div><dt>Life expectancy</dt><dd>' + region.lifeExpectancy.toFixed(1) + ' years</dd></div>' +
    '</dl>' +
    sourceNote('Meridia Statistics Office, Regional Accounts 2024 and Regional Population 2025') +
    '</article>';
}

export function renderRegions(state) {
  const region = REGIONS.find((r) => r.name === state.region) || REGIONS[0];
  return pageHead('Regions', 'Eight regions make up the Republic of Meridia. Pick one to see its people, output and wages — or compare them all below.') +
    '<section class="toolbar"><label class="region-picker">Region <select id="region-select" aria-label="Choose a region">' +
    REGIONS.map((r) => '<option value="' + r.name + '"' + (r.name === region.name ? ' selected' : '') + '>' + r.name + '</option>').join('') +
    '</select></label></section>' +
    '<section class="two-col">' + regionDetail(region) +
    '<article class="panel"><h2>GDP per capita by region, 2024 ($)</h2>' +
    barChart([...REGIONS].sort((a, b) => b.gdpCapita - a.gdpCapita).map((r) => ({ label: r.name, value: r.gdpCapita, colour: r.capital ? '#d97706' : '#0e7c7b' })), { highlight: region.name, format: (v) => '$' + v.toLocaleString('en-US') }) +
    '<p>The capital earns about twice the Isles of Tarne per person. The gap narrowed slightly in 2024 as ferry and broadband investment reached the islands.</p>' +
    sourceNote('Meridia Statistics Office, Regional Accounts 2024') + '</article></section>' +
    '<article class="panel"><h2>All regions at a glance</h2><table class="data-table"><thead><tr><th>Region</th><th>Population (000s)</th><th>GDP per capita ($)</th><th>Unemployment (%)</th><th>Median wage ($/month)</th></tr></thead><tbody>' +
    REGIONS.map((r) => '<tr' + (r.name === region.name ? ' class="row-hot"' : '') + '><td>' + r.name + '</td><td>' + r.population.toLocaleString('en-US') + '</td><td>' + r.gdpCapita.toLocaleString('en-US') + '</td><td>' + r.unemployment.toFixed(1) + '</td><td>' + r.wage.toLocaleString('en-US') + '</td></tr>').join('') +
    '</tbody></table>' + sourceNote('Meridia Statistics Office, Regional Accounts 2024') + '</article>';
}

export function explorerTableRows(query, sortCol, sortDir) {
  let rows = explorerRows();
  if (query) {
    const q = query.toLowerCase();
    rows = rows.filter((row) => (row.id + ' ' + row.name + ' ' + row.unit + ' ' + row.source).toLowerCase().includes(q));
  }
  const key = sortCol === 0 ? (row) => row.name : sortCol === 1 ? (row) => row.unit : (row) => row.values[sortCol - 2];
  rows = [...rows].sort((a, b) => {
    const va = key(a);
    const vb = key(b);
    const cmp = typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb));
    return sortDir === 'asc' ? cmp : -cmp;
  });
  if (rows.length === 0) return '<tr><td colspan="10" class="empty">No indicators match “' + query + '”. Try “GDP”, “price” or “wage”.</td></tr>';
  return rows.map((row) => '<tr><td>' + row.name + '</td><td>' + row.unit + '</td>' +
    row.values.map((v) => '<td>' + v.toLocaleString('en-US') + '</td>').join('') +
    '<td class="src-cell">' + row.source + '</td></tr>').join('');
}

export function renderExplorer(state) {
  const arrow = state.sortDir === 'asc' ? ' ▲' : ' ▼';
  const head = (label, col) => '<th data-sort="' + col + '" tabindex="0">' + label + (state.sortCol === col ? arrow : '') + '</th>';
  return pageHead('Data explorer', 'Every headline indicator in one table, 2019–2025. Search it, sort any column by clicking its heading, and download the whole table as a CSV file.') +
    '<section class="toolbar">' +
    '<label class="search-box">Search <input id="table-search" type="search" placeholder="e.g. GDP, price, wage…" value="' + state.query + '" aria-label="Search indicators"></label>' +
    '<button id="csv-download" type="button">Download CSV</button>' +
    '<p class="toolbar-note">9 indicators · 2019–2025 · all figures fictional, from the Meridia Statistics Office.</p></section>' +
    '<article class="panel"><div class="table-scroll"><table class="data-table explorer"><thead><tr>' +
    head('Indicator', 0) + head('Unit', 1) +
    YEARS.map((y, i) => head(String(y), i + 2)).join('') +
    '<th>Source</th></tr></thead><tbody id="explorer-body">' +
    explorerTableRows(state.query, state.sortCol, state.sortDir) +
    '</tbody></table></div>' +
    '<p>Click a column heading to sort. The CSV download holds the same table, ready for a spreadsheet.</p>' +
    sourceNote('Meridia Statistics Office, Autumn Statistical Bulletin 2025') + '</article>';
}

export function renderAbout() {
  return pageHead('About and methodology', 'How these statistics are made, what they cover, and how to use them.') +
    '<article class="panel prose">' +
    '<h2>About this site</h2>' +
    '<p>This is the statistics site of the Republic of Meridia, a fictional country of 4.84 million people whose capital is Port Meridia. It is published by the Meridia Statistics Office and brings together the headline figures — population, the economy, work, prices and the regions — in one place, with every figure carrying its source and year.</p>' +
    '<h2>How the figures are made</h2>' +
    '<ul>' +
    '<li><strong>Population</strong> comes from the civil register, updated with births, deaths and migration, and published each November.</li>' +
    '<li><strong>GDP</strong> follows the System of National Accounts: output is valued at market prices and chained to 2020 prices for growth rates.</li>' +
    '<li><strong>Unemployment</strong> comes from the quarterly Labour Force Survey of 12,000 households; a person counts as unemployed if they did no paid work in the reference week, were available to start within two weeks, and had looked for work in the previous four.</li>' +
    '<li><strong>Inflation</strong> is the annual change in the consumer price index, a basket of about 700 goods and services re-weighted every January.</li>' +
    '<li><strong>Regional figures</strong> are modelled from the national accounts and the survey, so regional rates may not weight exactly to the national figure.</li>' +
    '</ul>' +
    '<h2>Using the figures</h2>' +
    '<p>Figures may be quoted with their source and year. The data explorer downloads the headline table as a CSV file. Figures are rounded: totals may differ from the sum of their parts by rounding. This is a demonstration site — the country and its figures are invented, and no figure here describes a real place.</p>' +
    '<h2>Contact</h2>' +
    '<p>Meridia Statistics Office, 1 Harbour Square, Port Meridia. Write to the office for the full tables behind any figure on this site.</p>' +
    '<p class="source">Last updated 14 November 2025 · Autumn Statistical Bulletin 2025</p>' +
    '</article>';
}

export const ROUTES = {
  '': renderHome,
  population: renderPopulation,
  economy: renderEconomy,
  labour: renderLabour,
  prices: renderPrices,
  regions: renderRegions,
  explorer: renderExplorer,
  about: renderAbout,
};
