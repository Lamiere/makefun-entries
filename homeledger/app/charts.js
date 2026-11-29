// charts.js — hand-rolled SVG charts. No library, no images, nothing
// fetched: the browser draws these from the numbers alone.

const PALETTE = [
  "#1d4d3a", "#c9a227", "#3d7a5c", "#7a9e8a", "#b5542c",
  "#5b7fa6", "#8a6d9b", "#a67c52", "#4a6b6f",
];

/** A donut of spending by category. `slices` is [{label, value}] with
 *  values that add to the month's expense total. */
export function donutChart(slices, size) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0) || 1;
  const radius = size / 2 - 8;
  const hole = radius * 0.62;
  const cx = size / 2;
  const cy = size / 2;
  let angle = -Math.PI / 2;
  const paths = slices.map((slice, index) => {
    const sweep = (slice.value / total) * Math.PI * 2;
    const start = angle;
    angle += sweep;
    const end = angle;
    const large = sweep > Math.PI ? 1 : 0;
    const x1 = cx + radius * Math.cos(start);
    const y1 = cy + radius * Math.sin(start);
    const x2 = cx + radius * Math.cos(end);
    const y2 = cy + radius * Math.sin(end);
    const color = PALETTE[index % PALETTE.length];
    return `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${color}"><title>${slice.label}: ${slice.value}</title></path>`;
  });
  const center = `<circle cx="${cx}" cy="${cy}" r="${hole}" fill="#fffdf8"/>`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending by category">${paths.join("")}${center}</svg>`;
}

/** A column chart. `bars` is [{label, value}]; the tallest column fills
 *  the chart's height and the rest scale against it. */
export function barChart(bars, width, height) {
  const top = 8;
  const bottom = 26;
  const max = Math.max(...bars.map((bar) => bar.value), 1);
  const gap = 10;
  const slot = (width - gap * (bars.length - 1)) / bars.length;
  const columns = bars.map((bar, index) => {
    const h = Math.max(2, ((height - top - bottom) * bar.value) / max);
    const x = index * (slot + gap);
    const y = height - bottom - h;
    const color = index === 0 ? "#c9a227" : "#1d4d3a";
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${slot.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${color}"><title>${bar.label}: ${bar.value}</title></rect>` +
      `<text x="${(x + slot / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" font-size="11" fill="#5c5648">${bar.label}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" role="img" aria-label="Weekly spending">${columns.join("")}</svg>`;
}

/** A thin sparkline from a short series of numbers. */
export function sparkline(values, width, height) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  const points = values
    .map((value, index) => {
      const x = index * step;
      const y = height - 3 - ((value - min) / span) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><polyline points="${points}" fill="none" stroke="#1d4d3a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
