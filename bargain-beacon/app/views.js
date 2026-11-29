// Bargain Beacon — HTML builders. Every value that comes from data is
// escaped before it goes into the page.

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function money(n) {
  return "$" + Number(n).toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function discountPct(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

function badgeClass(verdict) {
  if (verdict === "NEW LOW") return "new-low";
  if (verdict === "STRONG") return "strong";
  return "routine";
}

export function cardHtml(deal, checkLabel) {
  return `<a class="card" href="#/deal/${escapeHtml(deal.id)}">
    <div class="meta"><span>${escapeHtml(deal.store)}</span><span>${escapeHtml(deal.category)}</span></div>
    <h2>${escapeHtml(deal.title)}</h2>
    <div class="price-row">
      <span class="sale">${escapeHtml(money(deal.price))}</span>
      <span class="was">${escapeHtml(money(deal.was))}</span>
      <span class="off">${discountPct(deal)}% off</span>
    </div>
    <span class="badge ${badgeClass(deal.verdict)}">${escapeHtml(deal.verdict)}</span>
    <span class="checked">Checked ${escapeHtml(checkLabel)}</span>
  </a>`;
}

// The best NEW LOW deal on the board: highest discount %, ties go to the
// lowest sale price. Returns null when no deal in the list is a new low.
function bestNewLow(list) {
  let best = null;
  for (const d of list) {
    if (d.verdict !== "NEW LOW") continue;
    if (!best) { best = d; continue; }
    const off = discountPct(d);
    const bestOff = discountPct(best);
    if (off > bestOff || (off === bestOff && d.price < best.price)) best = d;
  }
  return best;
}

export function featuredHtml(deal, checkLabel) {
  return `<a class="featured" href="#/deal/${escapeHtml(deal.id)}">
    <span class="featured-label">Best deal on the board</span>
    <h2>${escapeHtml(deal.title)}</h2>
    <span class="featured-meta">${escapeHtml(deal.store)} &middot; ${escapeHtml(deal.category)}</span>
    <div class="price-row">
      <span class="sale">${escapeHtml(money(deal.price))}</span>
      <span class="was">${escapeHtml(money(deal.was))}</span>
      <span class="off">${discountPct(deal)}% off</span>
    </div>
    <span class="featured-save">You save ${escapeHtml(money(deal.was - deal.price))} vs the usual price</span>
    <span class="badge ${badgeClass(deal.verdict)}">${escapeHtml(deal.verdict)}</span>
    <span class="checked">Checked ${escapeHtml(checkLabel)}</span>
  </a>`;
}

export function listHtml(list, checkLabel) {
  if (list.length === 0) {
    return `<div class="empty"><h2>No deals match</h2><p>Try a different search or clear a filter.</p></div>`;
  }
  const best = bestNewLow(list);
  const banner = best ? featuredHtml(best, checkLabel) : "";
  return `${banner}<div class="grid">${list.map((d) => cardHtml(d, checkLabel)).join("")}</div>`;
}

export function detailHtml(deal, checkLabel) {
  return `<article class="detail">
    <a class="back" href="#/">&larr; All deals</a>
    <h1>${escapeHtml(deal.title)}</h1>
    <p class="meta-line">${escapeHtml(deal.store)} &middot; ${escapeHtml(deal.category)}</p>
    <div class="price-row">
      <span class="sale">${escapeHtml(money(deal.price))}</span>
      <span class="was">${escapeHtml(money(deal.was))}</span>
      <span class="off">${discountPct(deal)}% off</span>
    </div>
    <span class="badge ${badgeClass(deal.verdict)}">${escapeHtml(deal.verdict)}</span>
    <dl>
      <dt>Verdict</dt><dd>${escapeHtml(deal.verdictNote)}</dd>
      <dt>Sale price</dt><dd>${escapeHtml(money(deal.price))}</dd>
      <dt>Usual price</dt><dd>${escapeHtml(money(deal.was))}</dd>
      <dt>Checked</dt><dd>${escapeHtml(checkLabel)}</dd>
      <dt>Read in</dt><dd>${escapeHtml(deal.source)}</dd>
    </dl>
    <a class="store-link" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener">Find it at ${escapeHtml(deal.store)} &rarr;</a>
  </article>`;
}

export function missingHtml() {
  return `<div class="empty"><h2>Deal not found</h2><p>That address does not match any deal on the board.</p><p><a href="#/">Back to all deals</a></p></div>`;
}
