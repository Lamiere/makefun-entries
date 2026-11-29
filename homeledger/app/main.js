// main.js — the router and the wiring. It renders the page the hash names
// and connects every control on it to the store.

import {
  loadState,
  addTransaction,
  removeTransaction,
  toggleBill,
  setEnvelopePlanned,
  addToGoal,
} from "./store.js";
import {
  renderDashboard,
  renderBudget,
  renderTransactions,
  renderBills,
  renderGoals,
  renderInsights,
} from "./views.js";

const NAV = [
  { hash: "#/", label: "Dashboard" },
  { hash: "#/budget", label: "Budget" },
  { hash: "#/transactions", label: "Transactions" },
  { hash: "#/bills", label: "Bills" },
  { hash: "#/goals", label: "Goals" },
  { hash: "#/insights", label: "Insights" },
];

let state = loadState();
let transactionFilter = "All";

function navHtml(activeHash) {
  return NAV.map(
    (item) =>
      `<a href="${item.hash}"${item.hash === activeHash ? ' class="active" aria-current="page"' : ""}>${item.label}</a>`
  ).join("");
}

function route() {
  const hash = window.location.hash || "#/";
  const app = document.getElementById("app");
  const nav = document.getElementById("nav");
  let html = "";
  if (hash === "#/budget") html = renderBudget(state);
  else if (hash === "#/transactions") html = renderTransactions(state, transactionFilter);
  else if (hash === "#/bills") html = renderBills(state);
  else if (hash === "#/goals") html = renderGoals(state);
  else if (hash === "#/insights") html = renderInsights(state);
  else html = renderDashboard(state);
  app.innerHTML = html;
  nav.innerHTML = navHtml(NAV.some((item) => item.hash === hash) ? hash : "#/");
  wireUp(app);
}

/** Connect the controls of the page that was just rendered. */
function wireUp(app) {
  const addForm = app.querySelector("#add-form");
  if (addForm) {
    addForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = new FormData(addForm);
      addTransaction(
        state,
        fields.get("note"),
        fields.get("category"),
        fields.get("amount"),
        fields.get("date")
      );
      route();
    });
  }

  const filter = app.querySelector("#category-filter");
  if (filter) {
    filter.addEventListener("change", () => {
      transactionFilter = filter.value;
      route();
    });
  }

  app.querySelectorAll("[data-action='remove-tx']").forEach((button) => {
    button.addEventListener("click", () => {
      removeTransaction(state, Number(button.dataset.id));
      route();
    });
  });

  app.querySelectorAll("[data-action='toggle-bill']").forEach((button) => {
    button.addEventListener("click", () => {
      toggleBill(state, Number(button.dataset.id));
      route();
    });
  });

  app.querySelectorAll(".plan-input").forEach((input) => {
    input.addEventListener("change", () => {
      setEnvelopePlanned(state, input.dataset.envelope, input.value);
      route();
    });
  });

  app.querySelectorAll(".goal-form").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = new FormData(form);
      addToGoal(state, Number(form.dataset.goalId), fields.get("amount"));
      route();
    });
  });
}

window.addEventListener("hashchange", route);
route();
