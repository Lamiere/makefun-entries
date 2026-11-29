// data.js — every figure the site shows for the Republic of Meridia.
//
// The country is fictional and so are the figures, but they are internally
// consistent: regional populations sum to the national total, regional
// GDP per capita weights to the national figure, and every series runs
// 2019–2025. Each indicator names its source and year, as a statistics
// office would.

export const YEARS = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
export const LATEST_YEAR = 2025;

export const COUNTRY = {
  name: 'Republic of Meridia',
  capital: 'Port Meridia',
  office: 'Meridia Statistics Office',
  release: 'Autumn Statistical Bulletin 2025',
  released: '14 November 2025',
};

// One entry per indicator. `values` is keyed by year; `unit` is shown beside
// the figure; `source` is the publication the figure comes from.
export const INDICATORS = [
  {
    id: 'population',
    name: 'Resident population',
    unit: 'million',
    decimals: 2,
    values: { 2019: 4.61, 2020: 4.66, 2021: 4.70, 2022: 4.74, 2023: 4.78, 2024: 4.81, 2025: 4.84 },
    source: 'Meridia Statistics Office, Population Estimates 2025',
  },
  {
    id: 'gdp',
    name: 'Gross domestic product',
    unit: '$ billion',
    decimals: 1,
    values: { 2019: 71.2, 2020: 68.9, 2021: 74.5, 2022: 79.8, 2023: 83.1, 2024: 85.0, 2025: 86.4 },
    source: 'Meridia Statistics Office, National Accounts 2025',
  },
  {
    id: 'gdp-capita',
    name: 'GDP per capita',
    unit: '$',
    decimals: 0,
    values: { 2019: 15445, 2020: 14785, 2021: 15851, 2022: 16835, 2023: 17385, 2024: 17672, 2025: 17850 },
    source: 'Meridia Statistics Office, National Accounts 2025',
  },
  {
    id: 'unemployment',
    name: 'Unemployment rate',
    unit: '%',
    decimals: 1,
    values: { 2019: 5.8, 2020: 7.1, 2021: 6.2, 2022: 5.0, 2023: 4.6, 2024: 4.3, 2025: 4.1 },
    source: 'Meridia Statistics Office, Labour Force Survey 2025',
  },
  {
    id: 'inflation',
    name: 'Consumer price inflation',
    unit: '%',
    decimals: 1,
    values: { 2019: 1.9, 2020: 0.8, 2021: 2.4, 2022: 5.1, 2023: 3.6, 2024: 3.0, 2025: 2.8 },
    source: 'Meridia Statistics Office, Consumer Prices 2025',
  },
  {
    id: 'wage',
    name: 'Median monthly wage',
    unit: '$',
    decimals: 0,
    values: { 2019: 1780, 2020: 1810, 2021: 1890, 2022: 1990, 2023: 2060, 2024: 2100, 2025: 2140 },
    source: 'Meridia Statistics Office, Earnings Survey 2025',
  },
  {
    id: 'exports',
    name: 'Exports of goods and services',
    unit: '$ billion',
    decimals: 1,
    values: { 2019: 24.6, 2020: 22.1, 2021: 25.8, 2022: 28.4, 2023: 29.6, 2024: 30.5, 2025: 31.2 },
    source: 'Meridia Statistics Office, Trade in Goods and Services 2025',
  },
  {
    id: 'imports',
    name: 'Imports of goods and services',
    unit: '$ billion',
    decimals: 1,
    values: { 2019: 23.9, 2020: 21.8, 2021: 24.9, 2022: 27.1, 2023: 28.3, 2024: 29.0, 2025: 29.8 },
    source: 'Meridia Statistics Office, Trade in Goods and Services 2025',
  },
  {
    id: 'life-expectancy',
    name: 'Life expectancy at birth',
    unit: 'years',
    decimals: 1,
    values: { 2019: 78.6, 2020: 78.2, 2021: 78.5, 2022: 78.9, 2023: 79.1, 2024: 79.2, 2025: 79.4 },
    source: 'Meridia Statistics Office, Vital Statistics 2025',
  },
];

export function indicator(id) {
  return INDICATORS.find((entry) => entry.id === id);
}

export function seriesOf(id) {
  const entry = indicator(id);
  return YEARS.map((year) => ({ year, value: entry.values[year] }));
}

export function changeSince(id, fromYear, toYear) {
  const entry = indicator(id);
  const from = entry.values[fromYear];
  const to = entry.values[toYear];
  return ((to - from) / from) * 100;
}

// Age structure of the population, 2025.
export const AGE_GROUPS = [
  { label: 'Aged 0–14', share: 18.2, colour: '#0e7c7b' },
  { label: 'Aged 15–64', share: 66.4, colour: '#12324a' },
  { label: 'Aged 65 and over', share: 15.4, colour: '#d97706' },
];

// Output by industry, share of gross value added, 2025.
export const SECTORS = [
  { label: 'Services', share: 68, colour: '#12324a' },
  { label: 'Industry', share: 24, colour: '#0e7c7b' },
  { label: 'Agriculture, forestry and fishing', share: 8, colour: '#d97706' },
];

// The eight regions. Populations are thousands and sum to 4,842,000, the
// national total; GDP per capita weights to the national $17,850.
export const REGIONS = [
  { name: 'Port Meridia', capital: true, population: 1180, gdpCapita: 25400, unemployment: 3.4, wage: 2680, lifeExpectancy: 80.6, note: 'Capital region; port, finance and government.' },
  { name: 'Northgate', capital: false, population: 742, gdpCapita: 16800, unemployment: 4.0, wage: 1980, lifeExpectancy: 79.1, note: 'Manufacturing belt along the northern rail line.' },
  { name: 'Aldervale', capital: false, population: 655, gdpCapita: 15200, unemployment: 4.6, wage: 1840, lifeExpectancy: 78.8, note: 'Timber, paper and food processing in the Alder valley.' },
  { name: 'Kestrel Coast', capital: false, population: 588, gdpCapita: 17600, unemployment: 3.9, wage: 2120, lifeExpectancy: 79.8, note: 'Fishing, shipbuilding and coastal tourism.' },
  { name: 'Dunmore', capital: false, population: 512, gdpCapita: 14100, unemployment: 5.2, wage: 1720, lifeExpectancy: 78.2, note: 'Former mining towns; renewables and logistics now.' },
  { name: 'Highfield', capital: false, population: 468, gdpCapita: 13600, unemployment: 4.8, wage: 1690, lifeExpectancy: 78.5, note: 'Upland farming and the Highfield university.' },
  { name: 'Southshore', capital: false, population: 421, gdpCapita: 15900, unemployment: 4.4, wage: 1930, lifeExpectancy: 79.3, note: 'Resorts, vineyards and the southern ferry port.' },
  { name: 'Isles of Tarne', capital: false, population: 276, gdpCapita: 12400, unemployment: 5.6, wage: 1540, lifeExpectancy: 77.9, note: 'Island communities; fishing, crafts and ferries.' },
];

// Headline figures shown on the home dashboard, for the selected year.
export function headline(year) {
  const pop = indicator('population').values[year];
  const gdp = indicator('gdp').values[year];
  const gdpCapita = indicator('gdp-capita').values[year];
  const unemp = indicator('unemployment').values[year];
  const infl = indicator('inflation').values[year];
  const wage = indicator('wage').values[year];
  return [
    { id: 'population', label: 'Resident population', value: pop.toFixed(2) + 'm', sub: Math.round(pop * 1000000).toLocaleString('en-US') + ' people in ' + year, series: seriesOf('population'), source: indicator('population').source },
    { id: 'gdp', label: 'Gross domestic product', value: '$' + gdp.toFixed(1) + 'bn', sub: year === 2019 ? 'first year of the series' : 'up ' + changeSince('gdp', year - 1, year).toFixed(1) + '% on ' + (year - 1), series: seriesOf('gdp'), source: indicator('gdp').source },
    { id: 'gdp-capita', label: 'GDP per capita', value: '$' + gdpCapita.toLocaleString('en-US'), sub: 'national average, ' + year, series: seriesOf('gdp-capita'), source: indicator('gdp-capita').source },
    { id: 'unemployment', label: 'Unemployment rate', value: unemp.toFixed(1) + '%', sub: year === 2025 ? 'lowest since 2019' : 'annual average, ' + year, series: seriesOf('unemployment'), source: indicator('unemployment').source },
    { id: 'inflation', label: 'Consumer price inflation', value: infl.toFixed(1) + '%', sub: 'annual rate, ' + year, series: seriesOf('inflation'), source: indicator('inflation').source },
    { id: 'wage', label: 'Median monthly wage', value: '$' + wage.toLocaleString('en-US'), sub: 'before tax, full-time workers', series: seriesOf('wage'), source: indicator('wage').source },
  ];
}

// Rows for the data explorer's table: one row per indicator, one column
// per year, plus unit and source.
export function explorerRows() {
  return INDICATORS.map((entry) => ({
    id: entry.id,
    name: entry.name,
    unit: entry.unit,
    source: entry.source,
    values: YEARS.map((year) => entry.values[year]),
  }));
}

// Build the CSV the explorer downloads. Plain text, generated in the
// browser; nothing is fetched to make it.
export function explorerCsv() {
  const header = ['Indicator', 'Unit', ...YEARS.map(String), 'Source'].join(',');
  const lines = INDICATORS.map((entry) => {
    const cells = [
      '"' + entry.name + '"',
      '"' + entry.unit + '"',
      ...YEARS.map((year) => String(entry.values[year])),
      '"' + entry.source + '"',
    ];
    return cells.join(',');
  });
  return header + '\n' + lines.join('\n') + '\n';
}

// Latest releases: what a returning visitor checks first.
export const RELEASES = [
  { date: '14 Nov 2025', title: 'Autumn Statistical Bulletin 2025', detail: 'Population 4.84m, GDP $86.4bn, unemployment 4.1%.' },
  { date: '31 Oct 2025', title: 'Consumer Prices, October 2025', detail: 'Annual inflation 2.8%; food prices up 3.4% on the year.' },
  { date: '17 Oct 2025', title: 'Labour Force Survey, Q3 2025', detail: 'Employment 2.31m; median monthly wage $2,140.' },
  { date: '3 Oct 2025', title: 'Regional Accounts 2024', detail: 'Port Meridia at $25,400 per head; Isles of Tarne at $12,400.' },
  { date: '19 Sep 2025', title: 'Trade in Goods and Services, August 2025', detail: 'Exports $31.2bn, imports $29.8bn over twelve months.' },
];
