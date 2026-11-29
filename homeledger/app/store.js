// store.js — the household's working copy of the figures.
//
// The site ships with the November figures from data.js. Every change the
// household makes — a new expense, a bill marked paid, a budget figure
// edited, money added to a goal — is kept in localStorage, so it survives
// a reload and the site still works with no network at all. When storage
// is unavailable (a private window, say) the state lives in memory for
// the session instead.

import { ENVELOPES, TRANSACTIONS, BILLS, GOALS, INCOME_SOURCES } from "./data.js";

const STORAGE_KEY = "homeledger-november-2026";
let memoryFallback = null;

/** A deep copy of the shipped figures, the starting point for the state. */
export function defaultState() {
  return {
    envelopes: ENVELOPES.map((row) => ({ ...row })),
    transactions: TRANSACTIONS.map((row) => ({ ...row })),
    bills: BILLS.map((row) => ({ ...row })),
    goals: GOALS.map((row) => ({ ...row })),
    nextTransactionId: TRANSACTIONS.length + 1,
  };
}

/** Load the saved state, or the shipped figures when nothing is saved. */
export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.envelopes)) return parsed;
    }
  } catch (error) {
    // Storage is blocked or the saved copy is broken; fall through.
  }
  if (memoryFallback) return memoryFallback;
  return defaultState();
}

/** Save the state; quietly keep it in memory when storage refuses. */
export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    memoryFallback = state;
  }
}

/** Reset everything to the shipped November figures. */
export function resetState() {
  const fresh = defaultState();
  saveState(fresh);
  return fresh;
}

/** The month's income: the household's paydays added together. */
export function totalIncome() {
  return INCOME_SOURCES.reduce((sum, source) => sum + source.amount, 0);
}

/** Total planned across the envelopes. */
export function totalPlanned(state) {
  return round2(state.envelopes.reduce((sum, row) => sum + row.planned, 0));
}

/** Total spent across the envelopes, savings transfers included. */
export function totalSpent(state) {
  return round2(state.envelopes.reduce((sum, row) => sum + row.spent, 0));
}

/** Expense rows only (the savings transfer is not a transaction). */
export function totalExpenses(state) {
  return round2(state.transactions.reduce((sum, row) => sum + row.amount, 0));
}

/** Money left: income minus everything spent, savings included. */
export function moneyLeft(state) {
  return round2(totalIncome() - totalSpent(state));
}

/** Add an expense row and count it against its envelope. */
export function addTransaction(state, note, category, amount, date) {
  const value = Math.max(0, Number(amount) || 0);
  const row = {
    id: state.nextTransactionId,
    date: date || "2026-11-25",
    note: String(note).trim() || "Expense",
    category,
    amount: value,
  };
  state.nextTransactionId += 1;
  state.transactions.push(row);
  const envelope = state.envelopes.find((item) => item.category === category);
  if (envelope) envelope.spent = round2(envelope.spent + value);
  saveState(state);
  return row;
}

/** Remove an expense row and take it back off its envelope. */
export function removeTransaction(state, id) {
  const index = state.transactions.findIndex((row) => row.id === id);
  if (index === -1) return false;
  const [row] = state.transactions.splice(index, 1);
  const envelope = state.envelopes.find((item) => item.category === row.category);
  if (envelope) envelope.spent = round2(Math.max(0, envelope.spent - row.amount));
  saveState(state);
  return true;
}

/** Flip a bill between paid and unpaid. */
export function toggleBill(state, id) {
  const bill = state.bills.find((row) => row.id === id);
  if (!bill) return false;
  bill.paid = !bill.paid;
  saveState(state);
  return true;
}

/** Change what an envelope is planned to hold this month. */
export function setEnvelopePlanned(state, category, planned) {
  const envelope = state.envelopes.find((row) => row.category === category);
  if (!envelope) return false;
  envelope.planned = Math.max(0, Number(planned) || 0);
  saveState(state);
  return true;
}

/** Put money into a goal, never past its target. Returns what was added. */
export function addToGoal(state, id, amount) {
  const goal = state.goals.find((row) => row.id === id);
  if (!goal) return 0;
  const room = goal.target - goal.saved;
  const added = Math.min(Math.max(0, Number(amount) || 0), Math.max(0, room));
  goal.saved = round2(goal.saved + added);
  saveState(state);
  return added;
}

function round2(value) {
  return Math.round(value * 100) / 100;
}
