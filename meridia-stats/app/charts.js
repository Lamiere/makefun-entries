// charts.js — hand-rolled SVG charts. No library, no network: every chart
// is drawn from the numbers in data.js into an SVG string the page inserts.

function niceTicks(min, max, count) {
  const span = max - min || 1;
  const step = span / (count - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(step)));
  const norm = step / magnitude;
  const nice = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  const size = nice * magnitude;
  const start = Math.floor(min / size) * size;
  const ticks = [];
  for (let value = start; value <= max + size * 0.001; value += size) ticks.push(value);
  return ticks;
}

function formatTick(value, decimals) {
  if (Math.abs(value) >= 1000) return (value / 1000).toFixed(value % 1000 === 0 ? 0 : 1) + 'k';
  return value.toFixed(decimals);
}

// A line chart with labelled axes, gridlines, a dot on every year and the
// selected year highlighted. `series` is [{year, value}].
export function lineChart(series, options) {
  const { width = 640, height = 300, colour = '#0e7c7b', highlightYear = null, format = (v) => String(v), yDecimals = 1 } = options || {};
  const pad = { left: 56, right: 16, top: 14, bottom: 30 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const values = series.map((point) => point.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  const padY = (max - min) * 0.15 || 1;
  min -= padY;
  max += padY;
  const x = (i) => pad.left + (i / (series.length - 1)) * innerW;
  const y = (v) => pad.top + innerH - ((v - min) / (max - min)) * innerH;
  const ticks = niceTicks(min, max, 5);
  let svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Line chart">';
  ticks.forEach((tick) => {
    svg += '<line x1="' + pad.left + '" y1="' + y(tick).toFixed(1) + '" x2="' + (width - pad.right) + '" y2="' + y(tick).toFixed(1) + '" stroke="#e3e0d6" stroke-width="1"/>';
    // Skip a tick label that would collide with the year labels underneath.
    if (y(tick) < height - pad.bottom - 6) {
      svg += '<text x="' + (pad.left - 8) + '" y="' + (y(tick) + 4).toFixed(1) + '" text-anchor="end" font-size="11" fill="#6b7280">' + formatTick(tick, yDecimals) + '</text>';
    }
  });
  const points = series.map((point, i) => x(i).toFixed(1) + ',' + y(point.value).toFixed(1)).join(' ');
  svg += '<polyline points="' + points + '" fill="none" stroke="' + colour + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
  series.forEach((point, i) => {
    const hot = highlightYear === point.year;
    svg += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(point.value).toFixed(1) + '" r="' + (hot ? 6 : 3.5) + '" fill="' + (hot ? '#d97706' : colour) + '" stroke="#fff" stroke-width="1.5"/>';
    if (hot) {
      svg += '<text x="' + x(i).toFixed(1) + '" y="' + (y(point.value) - 12).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#12324a">' + format(point.value) + '</text>';
    }
  });
  series.forEach((point, i) => {
    svg += '<text x="' + x(i).toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle" font-size="11" fill="#6b7280">' + point.year + '</text>';
  });
  return svg + '</svg>';
}

// A horizontal bar chart. `rows` is [{label, value, colour}]; the longest
// bar is the largest value. `highlight` marks one row's label.
export function barChart(rows, options) {
  const { width = 640, barHeight = 26, gap = 10, format = (v) => String(v), highlight = null } = options || {};
  const labelW = 150;
  const valueW = 70;
  const height = rows.length * (barHeight + gap) + 8;
  const max = Math.max(...rows.map((row) => row.value));
  let svg = '<svg viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Bar chart">';
  rows.forEach((row, i) => {
    const top = 4 + i * (barHeight + gap);
    const barW = ((width - labelW - valueW) * row.value) / max;
    const hot = highlight === row.label;
    svg += '<text x="0" y="' + (top + barHeight / 2 + 4) + '" font-size="12.5" font-weight="' + (hot ? 700 : 400) + '" fill="' + (hot ? '#12324a' : '#374151') + '">' + row.label + '</text>';
    svg += '<rect x="' + labelW + '" y="' + top + '" width="' + barW.toFixed(1) + '" height="' + barHeight + '" rx="3" fill="' + row.colour + '" opacity="' + (hot ? 1 : 0.85) + '"/>';
    svg += '<text x="' + (labelW + barW + 8).toFixed(1) + '" y="' + (top + barHeight / 2 + 4) + '" font-size="12.5" font-weight="600" fill="#12324a">' + format(row.value) + '</text>';
  });
  return svg + '</svg>';
}

// A donut chart with a centre label. `parts` is [{label, share, colour}].
export function donutChart(parts, options) {
  const { size = 220, centre = '', centreSub = '' } = options || {};
  const radius = 80;
  const inner = 52;
  const cx = size / 2;
  const cy = size / 2;
  const total = parts.reduce((sum, part) => sum + part.share, 0);
  let angle = -Math.PI / 2;
  let svg = '<svg viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="Donut chart">';
  parts.forEach((part) => {
    const sweep = (part.share / total) * Math.PI * 2;
    const large = sweep > Math.PI ? 1 : 0;
    const x1 = cx + radius * Math.cos(angle);
    const y1 = cy + radius * Math.sin(angle);
    const x2 = cx + radius * Math.cos(angle + sweep);
    const y2 = cy + radius * Math.sin(angle + sweep);
    const ix1 = cx + inner * Math.cos(angle);
    const iy1 = cy + inner * Math.sin(angle);
    const ix2 = cx + inner * Math.cos(angle + sweep);
    const iy2 = cy + inner * Math.sin(angle + sweep);
    svg += '<path d="M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' A ' + radius + ' ' + radius + ' 0 ' + large + ' 1 ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' L ' + ix2.toFixed(1) + ' ' + iy2.toFixed(1) + ' A ' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + ix1.toFixed(1) + ' ' + iy1.toFixed(1) + ' Z" fill="' + part.colour + '"/>';
    angle += sweep;
  });
  if (centre) {
    svg += '<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" font-size="21" font-weight="700" fill="#12324a">' + centre + '</text>';
  }
  if (centreSub) {
    svg += '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" font-size="11.5" fill="#6b7280">' + centreSub + '</text>';
  }
  return svg + '</svg>';
}

// A tiny sparkline for a KPI card. `series` is [{year, value}].
export function sparkline(series, options) {
  const { width = 220, height = 44, colour = '#0e7c7b' } = options || {};
  const values = series.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i) => (i / (series.length - 1)) * width;
  const y = (v) => 4 + (height - 8) * (1 - (v - min) / span);
  const points = series.map((point, i) => x(i).toFixed(1) + ',' + y(point.value).toFixed(1)).join(' ');
  const last = series[series.length - 1];
  return '<svg viewBox="0 0 ' + width + ' ' + height + '" aria-hidden="true"><polyline points="' + points + '" fill="none" stroke="' + colour + '" stroke-width="2" stroke-linejoin="round"/><circle cx="' + x(series.length - 1).toFixed(1) + '" cy="' + y(last.value).toFixed(1) + '" r="3" fill="' + colour + '"/></svg>';
}

// A small legend for a donut or a set of bars: colour swatch, label, share.
export function legend(parts, formatShare) {
  return '<ul class="legend">' + parts.map((part) =>
    '<li><span class="swatch" style="background:' + part.colour + '"></span>' + part.label + '<strong>' + formatShare(part.share) + '</strong></li>'
  ).join('') + '</ul>';
}
