// views.js — one renderer per page. Each returns the page's HTML as a
// string; main.js puts it on the page and wires up its controls.

import { money, moneyShort, percent, shortDate, escapeHtml } from "./format.js";
import {
  totalIncome,
  totalPlanned,
  totalSpent,
  totalExpenses,
  moneyLeft,
} from "./store.js";
import { donutChart, barChart } from "./charts.js";
import { HOUSEHOLD, CATEGORIES, WEEKLY_SPENDING, MONTH_COMPARISON } from "./data.js";

function statCard(label, value, note) {
  return `<div class="stat"><p class="stat-label">${label}</p>` +
    `<p class="stat-value">${value}</p><p class="stat-note">${note}</p></div>`;
}

function envelopeBar(envelope) {
  const share = Math.min(1, envelope.spent / Math.max(1, envelope.planned));
  const over = envelope.spent > envelope.planned;
  const left = envelope.planned - envelope.spent;
  const note = over
    ? `Over budget by ${money(-left)}`
    : `${money(left)} left`;
  return `<div class="budget-row${over ? " over" : ""}">
    <span class="budget-name">${envelope.category}</span>
    <span class="budget-amount">${money(envelope.spent)} of ${money(envelope.planned)}</span>
    <span class="budget-bar"><span style="width:${Math.round(share * 100)}%"></span></span>
    <span class="budget-note">${note}</span></div>`;
}

/** The front page: the month at a glance. */
export function renderDashboard(state) {
  const spent = totalSpent(state);
  const left = moneyLeft(state);
  const planned = totalPlanned(state);
  const biggest = [...state.envelopes]
    .filter((row) => row.category !== "Savings")
    .sort((a, b) => b.spent - a.spent)[0];
  const daysShare = Math.round((HOUSEHOLD.daysGone / HOUSEHOLD.daysInMonth) * 100);
  const perDay = Math.max(0, left / (HOUSEHOLD.daysInMonth - HOUSEHOLD.daysGone));
  const slices = state.envelopes
    .filter((row) => row.category !== "Savings" && row.spent > 0)
    .map((row) => ({ label: row.category, value: row.spent }));
  const latest = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 5);
  const upcoming = state.bills.filter((bill) => !bill.paid);
  const legend = slices
    .map((slice) => `<li><span class="dot"></span>${slice.label} — ${money(slice.value)} (${percent(slice.value / totalExpenses(state))})</li>`)
    .join("");
  const latestRows = latest
    .map((row) => `<li><span>${shortDate(row.date)}</span> ${escapeHtml(row.note)} <strong>${money(row.amount)}</strong></li>`)
    .join("");
  const upcomingRows = upcoming
    .map((bill) => `<li>${escapeHtml(bill.name)} — ${money(bill.amount)} <span>due ${shortDate(bill.due)}</span></li>`)
    .join("");
  return `<p class="kicker">${HOUSEHOLD.month.toUpperCase()} · ${HOUSEHOLD.people.toUpperCase()}</p>
  <h1>How is ${HOUSEHOLD.name} doing this month?</h1>
  <p class="lede">Income, spending and savings for the whole household, in one place — no spreadsheets, no guessing, and nothing left to the end of the month.</p>
  <section class="stats">
    ${statCard("Money in", moneyShort(totalIncome()), "3 paydays this month")}
    ${statCard("Spent so far", moneyShort(spent), `of ${moneyShort(planned)} planned`)}
    ${statCard("Left to spend", moneyShort(left), "On track for November")}
    ${statCard("Biggest cost", biggest.category, `${money(biggest.spent)} this month`)}
  </section>
  <section class="card">
    <div class="card-head"><h2>November is ${daysShare}% through</h2><span>${HOUSEHOLD.daysGone} of ${HOUSEHOLD.daysInMonth} days gone</span></div>
    <div class="progress"><span style="width:${daysShare}%"></span></div>
    <p>With ${money(left)} left and ${HOUSEHOLD.daysInMonth - HOUSEHOLD.daysGone} days to go, the household can spend about ${money(perDay)} a day and still end the month even.</p>
  </section>
  <div class="two-col">
    <section class="card">
      <h2>Where the money went</h2>
      <div class="donut-wrap">${donutChart(slices, 220)}
      <p class="donut-centre">spent so far<br><strong>${money(totalExpenses(state))}</strong></p></div>
      <ul class="legend">${legend}</ul>
      <p class="fine">${money(state.envelopes.find((row) => row.category === "Savings").spent)} of it went to savings.</p>
    </section>
    <section class="card">
      <h2>Budget check</h2>
      ${state.envelopes.slice(0, 4).map(envelopeBar).join("")}
      <p><a href="#/budget">See all ten envelopes →</a></p>
      <h2>Latest spending</h2>
      <ul class="plain-list">${latestRows}</ul>
      <h2>Coming up</h2>
      <ul class="plain-list">${upcomingRows}</ul>
    </section>
  </div>`;
}

/** The ten envelopes, each with its plan, its spending and a bar. The
 *  planned figures are editable: change one and the totals move at once. */
export function renderBudget(state) {
  const planned = totalPlanned(state);
  const spent = totalSpent(state);
  const rows = state.envelopes
    .map((envelope) => `<div class="budget-row${envelope.spent > envelope.planned ? " over" : ""}">
      <span class="budget-name">${envelope.category}</span>
      <label class="plan-edit">Plan <input type="number" min="0" step="5" value="${envelope.planned}" data-envelope="${envelope.category}" aria-label="Planned ${envelope.category}"></label>
      <span class="budget-amount">${money(envelope.spent)} spent</span>
      <span class="budget-bar"><span style="width:${Math.round(Math.min(1, envelope.spent / Math.max(1, envelope.planned)) * 100)}%"></span></span>
      <span class="budget-note">${envelope.spent > envelope.planned ? `Over budget by ${money(envelope.spent - envelope.planned)}` : `${money(envelope.planned - envelope.spent)} left`}</span>
    </div>`)
    .join("");
  return `<p class="kicker">BUDGET · ${HOUSEHOLD.month.toUpperCase()}</p>
  <h1>Ten envelopes for November</h1>
  <p class="lede">Every dollar of the month's income has a job before the month begins. Edit a plan and the totals below move with it; an envelope that has spent more than its plan turns red.</p>
  <section class="stats">
    ${statCard("Planned", money(planned), "across ten envelopes")}
    ${statCard("Spent", money(spent), "including savings moved aside")}
    ${statCard("Left in envelopes", money(planned - spent), "of the month's plans")}
  </section>
  <section class="card">${rows}</section>
  <p class="fine">Utilities is over budget this month: the electric bill came in higher after a cold snap, and the household is watching the heater. Groceries, by contrast, are $61 under plan with five days to go.</p>`;
}

/** The full list of expenses, with a form to add one and a filter. */
export function renderTransactions(state, filter) {
  const active = filter || "All";
  const rows = [...state.transactions]
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .filter((row) => active === "All" || row.category === active);
  const options = ["All", ...CATEGORIES.filter((name) => name !== "Savings")]
    .map((name) => `<option value="${name}"${name === active ? " selected" : ""}>${name}</option>`)
    .join("");
  const tableRows = rows
    .map((row) => `<tr><td>${shortDate(row.date)}</td><td>${escapeHtml(row.note)}</td><td>${row.category}</td><td class="amount">${money(row.amount)}</td><td><button type="button" data-action="remove-tx" data-id="${row.id}">Remove</button></td></tr>`)
    .join("");
  return `<p class="kicker">TRANSACTIONS · ${HOUSEHOLD.month.toUpperCase()}</p>
  <h1>Every dollar out</h1>
  <p class="lede">${state.transactions.length} expense rows, ${money(totalExpenses(state))} in all. The savings moved aside this month (${money(state.envelopes.find((row) => row.category === "Savings").spent)}) is not an expense, so it is listed on the Goals page instead.</p>
  <section class="card">
    <h2>Add an expense</h2>
    <form id="add-form" class="form-grid">
      <label>Date <input type="date" name="date" value="2026-11-25" required></label>
      <label>What was it? <input type="text" name="note" placeholder="e.g. Weekly shop" required></label>
      <label>Category <select name="category">${CATEGORIES.filter((name) => name !== "Savings").map((name) => `<option>${name}</option>`).join("")}</select></label>
      <label>Amount <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <button type="submit" class="primary">Add expense</button>
    </form>
  </section>
  <section class="card">
    <div class="card-head"><h2>Expenses</h2><label>Show <select id="category-filter">${options}</select></label></div>
    <table>
      <thead><tr><th>Date</th><th>What</th><th>Category</th><th class="amount">Amount</th><th></th></tr></thead>
      <tbody>${tableRows}</tbody>
    </table>
    <p class="fine">Showing ${rows.length} of ${state.transactions.length} rows · total ${money(rows.reduce((sum, row) => sum + row.amount, 0))}</p>
  </section>`;
}

/** Bills, split into what is still to pay and what is already paid. */
export function renderBills(state) {
  const upcoming = state.bills.filter((bill) => !bill.paid);
  const paid = state.bills.filter((bill) => bill.paid);
  const upcomingTotal = upcoming.reduce((sum, bill) => sum + bill.amount, 0);
  const paidTotal = paid.reduce((sum, bill) => sum + bill.amount, 0);
  const billRow = (bill) => `<tr><td>${escapeHtml(bill.name)}</td><td>${shortDate(bill.due)}</td><td class="amount">${money(bill.amount)}</td><td><button type="button" data-action="toggle-bill" data-id="${bill.id}">${bill.paid ? "Mark unpaid" : "Mark paid"}</button></td></tr>`;
  return `<p class="kicker">BILLS · ${HOUSEHOLD.month.toUpperCase()}</p>
  <h1>Nothing due gets missed</h1>
  <p class="lede">Nine bills this month. Six are paid; three are still to come, and the household pays them from the envelopes the money already sits in.</p>
  <section class="stats">
    ${statCard("Still to pay", money(upcomingTotal), `${upcoming.length} bills left`)}
    ${statCard("Already paid", money(paidTotal), `${paid.length} bills settled`)}
  </section>
  <section class="card">
    <h2>Still to pay</h2>
    <table><thead><tr><th>Bill</th><th>Due</th><th class="amount">Amount</th><th></th></tr></thead>
    <tbody>${upcoming.map(billRow).join("")}</tbody></table>
  </section>
  <section class="card">
    <h2>Paid</h2>
    <table><thead><tr><th>Bill</th><th>Due</th><th class="amount">Amount</th><th></th></tr></thead>
    <tbody>${paid.map(billRow).join("")}</tbody></table>
  </section>`;
}

/** Savings goals with progress bars and a form to add money to each. */
export function renderGoals(state) {
  const cards = state.goals
    .map((goal) => {
      const share = Math.min(1, goal.saved / goal.target);
      const remaining = goal.target - goal.saved;
      return `<section class="card goal-card">
      <div class="card-head"><h2>${escapeHtml(goal.name)}</h2><span>${money(goal.saved)} of ${money(goal.target)}</span></div>
      <div class="progress"><span style="width:${Math.round(share * 100)}%"></span></div>
      <p>${percent(share)} there — ${remaining > 0 ? `${money(remaining)} to go` : "reached!"}</p>
      <form class="goal-form" data-goal-id="${goal.id}">
        <label>Add money <input type="number" name="amount" min="1" step="1" placeholder="0" required></label>
        <button type="submit" class="primary">Add to goal</button>
      </form>
    </section>`;
    })
    .join("");
  const savedTotal = state.goals.reduce((sum, goal) => sum + goal.saved, 0);
  return `<p class="kicker">GOALS · ${HOUSEHOLD.month.toUpperCase()}</p>
  <h1>Saving for what comes next</h1>
  <p class="lede">Four goals, ${money(savedTotal)} put aside between them. Money added here is capped at the goal's target — a goal never takes more than it needs.</p>
  <div class="two-col">${cards}</div>`;
}

/** What the month's numbers say: weekly shape, last month, and tips. */
export function renderInsights(state) {
  const weeks = WEEKLY_SPENDING.map((week) => ({ label: week.label.split("·")[0].trim(), value: week.amount }));
  const rows = MONTH_COMPARISON.map((row) => {
    const change = row.november - row.october;
    const arrow = change > 0 ? "▲" : change < 0 ? "▼" : "—";
    return `<tr><td>${row.category}</td><td class="amount">${money(row.october)}</td><td class="amount">${money(row.november)}</td><td class="amount">${arrow} ${money(Math.abs(change))}</td></tr>`;
  }).join("");
  const octoberTotal = MONTH_COMPARISON.reduce((sum, row) => sum + row.october, 0);
  const novemberTotal = MONTH_COMPARISON.reduce((sum, row) => sum + row.november, 0);
  return `<p class="kicker">INSIGHTS · ${HOUSEHOLD.month.toUpperCase()}</p>
  <h1>What November is teaching us</h1>
  <p class="lede">The numbers, read plainly: where the money actually went, how this month stands against last month, and three things worth doing about it.</p>
  <section class="card">
    <h2>Spending by week</h2>
    ${barChart(weeks, 640, 220)}
    <p class="fine">Week 1 looks large because the rent lands on the 1st. Spending fell every week after that, and week 4 only covers Nov 22–25.</p>
  </section>
  <section class="card">
    <h2>November against October</h2>
    <table><thead><tr><th>Category</th><th class="amount">October</th><th class="amount">November</th><th class="amount">Change</th></tr></thead>
    <tbody>${rows}</tbody>
    <tfoot><tr><td>Total expenses</td><td class="amount">${money(octoberTotal)}</td><td class="amount">${money(novemberTotal)}</td><td class="amount">▼ ${money(octoberTotal - novemberTotal)}</td></tr></tfoot></table>
    <p>November's expenses are ${money(octoberTotal - novemberTotal)} lower than October's — about 4% — mostly because dining out and entertainment fell.</p>
  </section>
  <div class="two-col">
    <section class="card">
      <h2>Three things to do</h2>
      <ol class="tips">
        <li><strong>Watch the heater.</strong> Utilities are $127.70 over plan after a cold snap. Turn the thermostat down a degree at night and the envelope recovers next month.</li>
        <li><strong>Keep the grocery habit.</strong> Groceries are $61 under plan. The weekly shop with a list is working — keep it.</li>
        <li><strong>Move the slack to the emergency fund.</strong> Dining out and entertainment came in $83 under plan. That money can go to the emergency fund instead of drifting.</li>
      </ol>
    </section>
    <section class="card">
      <h2>Where the money came from</h2>
      <ul class="plain-list">
        <li>Maya's salary — ${money(2400)}</li>
        <li>Daniel's salary — ${money(2400)}</li>
        <li>Daniel's freelance design — ${money(600)}</li>
      </ul>
      <p class="fine">Two salaries carry the month; the freelance work is the slack that goes straight to savings.</p>
    </section>
  </div>`;
}
