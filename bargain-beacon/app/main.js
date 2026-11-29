// Bargain Beacon — hash routing, search, filters and sort.
import { deals, CATEGORIES, STORES, CHECK_LABEL } from "./data.js";
import { listHtml, detailHtml, missingHtml, discountPct } from "./views.js";

const app = document.getElementById("app");
const searchBox = document.getElementById("search");
const categorySel = document.getElementById("category");
const storeSel = document.getElementById("store");
const minSel = document.getElementById("min-discount");
const sortSel = document.getElementById("sort");
const countEl = document.getElementById("count");
const controls = document.querySelector(".controls");

for (const c of CATEGORIES) {
  const opt = document.createElement("option");
  opt.value = c;
  opt.textContent = c;
  categorySel.appendChild(opt);
}
for (const s of STORES) {
  const opt = document.createElement("option");
  opt.value = s;
  opt.textContent = s;
  storeSel.appendChild(opt);
}

const VERDICT_RANK = { "NEW LOW": 0, STRONG: 1, ROUTINE: 2 };

function filtered() {
  const q = searchBox.value.trim().toLowerCase();
  const cat = categorySel.value;
  const store = storeSel.value;
  const min = Number(minSel.value);
  let list = deals.filter((d) => {
    if (cat && d.category !== cat) return false;
    if (store && d.store !== store) return false;
    if (discountPct(d) < min) return false;
    if (q) {
      const hay = (d.title + " " + d.store + " " + d.category).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const sort = sortSel.value;
  if (sort === "discount") list.sort((a, b) => discountPct(b) - discountPct(a));
  else if (sort === "price-low") list.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") list.sort((a, b) => b.price - a.price);
  else if (sort === "verdict") {
    list.sort((a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || discountPct(b) - discountPct(a));
  }
  return list;
}

function renderList() {
  controls.style.display = "";
  const list = filtered();
  countEl.textContent = list.length === deals.length
    ? `${deals.length} deals`
    : `${list.length} of ${deals.length} deals match`;
  app.innerHTML = listHtml(list, CHECK_LABEL);
  window.__shotReady = true;
}

function renderDetail(id) {
  controls.style.display = "none";
  const deal = deals.find((d) => d.id === id);
  app.innerHTML = deal ? detailHtml(deal, CHECK_LABEL) : missingHtml();
  window.__shotReady = true;
}

function route() {
  window.__shotReady = false;
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/([a-z0-9-]+)$/);
  if (m) renderDetail(m[1]);
  else renderList();
}

for (const el of [searchBox, categorySel, storeSel, minSel, sortSel]) {
  el.addEventListener("input", () => {
    if ((location.hash || "#/") !== "#/") location.hash = "#/";
    else renderList();
  });
}
window.addEventListener("hashchange", route);
route();
