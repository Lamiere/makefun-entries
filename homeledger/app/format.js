// format.js — small helpers that turn numbers into the words and figures
// the household actually reads. No dependencies, no network.

/** Format a dollar amount with two decimals, e.g. 1650 -> "$1,650.00". */
export function money(amount) {
  const value = Number(amount) || 0;
  return "$" + value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Format a dollar amount without cents, for big headline figures. */
export function moneyShort(amount) {
  const value = Number(amount) || 0;
  return "$" + Math.round(value).toLocaleString("en-US");
}

/** Format a share as a whole percent, e.g. 0.477 -> "48%". */
export function percent(share) {
  return Math.round((Number(share) || 0) * 100) + "%";
}

/** Turn a YYYY-MM-DD date into "1 Nov" for the transaction list. */
export function shortDate(iso) {
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const parts = String(iso).split("-");
  if (parts.length !== 3) return String(iso);
  return Number(parts[2]) + " " + months[Number(parts[1]) - 1];
}

/** Escape text before it is placed into the page, so a description typed
 *  into the add-transaction form can never break the layout. */
export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
