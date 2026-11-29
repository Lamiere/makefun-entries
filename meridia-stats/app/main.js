// main.js — the site's wiring: hash routing, the year and region pickers,
// the explorer's search, sorting and CSV download. No network anywhere:
// the CSV is built from data.js and handed to the browser as a Blob.

import { LATEST_YEAR, REGIONS, explorerCsv } from './data.js';
import { ROUTES, explorerTableRows } from './views.js';

const page = document.getElementById('page');

// State the controls share: the year shown on the charts, the region shown
// on the regions page, and the explorer's search and sort.
const state = {
  year: LATEST_YEAR,
  region: REGIONS[0].name,
  query: '',
  sortCol: 0,
  sortDir: 'asc',
};

function route() {
  const hash = window.location.hash.replace(/^#\/?/, '');
  const name = hash.split('/')[0];
  return ROUTES[name] ? name : '';
}

function render() {
  const name = route();
  page.innerHTML = ROUTES[name](state);
  document.querySelectorAll('.nav a').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('href') === '#/' + name);
  });
  const yearSelect = document.getElementById('year-select');
  if (yearSelect) yearSelect.value = String(state.year);
  const search = document.getElementById('table-search');
  if (search) search.focus();
  window.scrollTo(0, 0);
}

// Refresh only the explorer's table body after a search or a sort, so the
// search box keeps its text and focus.
function refreshExplorerBody() {
  const body = document.getElementById('explorer-body');
  if (body) body.innerHTML = explorerTableRows(state.query, state.sortCol, state.sortDir);
}

// Download the explorer table as a CSV file, made in the browser.
function downloadCsv() {
  const blob = new Blob([explorerCsv()], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'meridia-indicators-2019-2025.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// One delegated listener for every control the pages render.
page.addEventListener('change', (event) => {
  if (event.target.id === 'year-select') {
    state.year = Number(event.target.value);
    render();
  }
  if (event.target.id === 'region-select') {
    state.region = event.target.value;
    render();
  }
});

page.addEventListener('input', (event) => {
  if (event.target.id === 'table-search') {
    state.query = event.target.value;
    refreshExplorerBody();
  }
});

page.addEventListener('click', (event) => {
  const heading = event.target.closest('th[data-sort]');
  if (heading) {
    const col = Number(heading.getAttribute('data-sort'));
    if (state.sortCol === col) {
      state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      state.sortCol = col;
      state.sortDir = 'asc';
    }
    render();
    return;
  }
  if (event.target.id === 'csv-download') downloadCsv();
});

// Keyboard sorting: a focused heading sorts on Enter or Space.
page.addEventListener('keydown', (event) => {
  const heading = event.target.closest('th[data-sort]');
  if (heading && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    heading.click();
  }
});

window.addEventListener('hashchange', render);
render();
