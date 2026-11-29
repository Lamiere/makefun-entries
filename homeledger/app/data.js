// data.js — the Rivera household's November 2026 figures.
//
// Every figure is invented for this site, and the numbers agree with each
// other: the envelopes' planned figures add to $4,550, their spending adds
// to $4,309.25, and income minus spending leaves $1,090.75. The 23 expense
// rows add to $3,459.65; the other $849.60 of spending is the money moved
// to savings, which the Goals page shows.

export const HOUSEHOLD = {
  name: "The Rivera family",
  month: "November 2026",
  people: "4 people under one roof",
  daysInMonth: 30,
  daysGone: 25,
};

export const INCOME_SOURCES = [
  { label: "Maya's salary", amount: 2400 },
  { label: "Daniel's salary", amount: 2400 },
  { label: "Daniel's freelance design", amount: 600 },
];

export const CATEGORIES = [
  "Housing",
  "Groceries",
  "Utilities",
  "Transport",
  "Dining out",
  "Health",
  "Kids & school",
  "Entertainment",
  "Clothing",
  "Savings",
];

// One envelope per category: what the household planned to spend in
// November, and what it actually spent. Savings is money moved aside.
export const ENVELOPES = [
  { category: "Housing", planned: 1650, spent: 1650 },
  { category: "Groceries", planned: 620, spent: 559 },
  { category: "Utilities", planned: 240, spent: 367.7 },
  { category: "Transport", planned: 310, spent: 295 },
  { category: "Dining out", planned: 180, spent: 166 },
  { category: "Health", planned: 150, spent: 84.5 },
  { category: "Kids & school", planned: 220, spent: 198.4 },
  { category: "Entertainment", planned: 120, spent: 96.75 },
  { category: "Clothing", planned: 90, spent: 42.3 },
  { category: "Savings", planned: 970, spent: 849.6 },
];

// The month's expense rows. Amounts are grouped by category so each
// envelope's spent figure is the sum of its rows here.
export const TRANSACTIONS = [
  { id: 1, date: "2026-11-01", note: "Rent", category: "Housing", amount: 1650 },
  { id: 2, date: "2026-11-02", note: "Market run — GreenMart", category: "Groceries", amount: 148.2 },
  { id: 3, date: "2026-11-03", note: "Bus passes", category: "Transport", amount: 110.5 },
  { id: 4, date: "2026-11-04", note: "Takeaway pizza", category: "Dining out", amount: 54.25 },
  { id: 5, date: "2026-11-05", note: "Pharmacy", category: "Health", amount: 38.5 },
  { id: 6, date: "2026-11-06", note: "School lunch top-up", category: "Kids & school", amount: 72.4 },
  { id: 7, date: "2026-11-07", note: "Weekly shop — GreenMart", category: "Groceries", amount: 132.45 },
  { id: 8, date: "2026-11-08", note: "Electric bill", category: "Utilities", amount: 142.3 },
  { id: 9, date: "2026-11-09", note: "Petrol", category: "Transport", amount: 96 },
  { id: 10, date: "2026-11-10", note: "Internet", category: "Utilities", amount: 157 },
  { id: 11, date: "2026-11-11", note: "Family dinner out", category: "Dining out", amount: 61.75 },
  { id: 12, date: "2026-11-12", note: "Water bill", category: "Utilities", amount: 68.4 },
  { id: 13, date: "2026-11-13", note: "School books", category: "Kids & school", amount: 86 },
  { id: 14, date: "2026-11-14", note: "Streaming", category: "Entertainment", amount: 24.75 },
  { id: 15, date: "2026-11-15", note: "Weekly shop — FreshBox", category: "Groceries", amount: 159.8 },
  { id: 16, date: "2026-11-16", note: "Petrol", category: "Transport", amount: 88.5 },
  { id: 17, date: "2026-11-17", note: "Dentist copay", category: "Health", amount: 46 },
  { id: 18, date: "2026-11-18", note: "Movie tickets", category: "Entertainment", amount: 48 },
  { id: 19, date: "2026-11-19", note: "Activity fee — football", category: "Kids & school", amount: 40 },
  { id: 20, date: "2026-11-20", note: "Weekly shop — GreenMart", category: "Groceries", amount: 118.55 },
  { id: 21, date: "2026-11-21", note: "Lunch out", category: "Dining out", amount: 50 },
  { id: 22, date: "2026-11-22", note: "Movie snacks", category: "Entertainment", amount: 24 },
  { id: 23, date: "2026-11-23", note: "Winter jacket — Leo", category: "Clothing", amount: 42.3 },
];

// Bills: six already paid, three still to come before the month ends.
export const BILLS = [
  { id: 1, name: "Rent", amount: 1650, due: "2026-11-01", paid: true },
  { id: 2, name: "Bus passes", amount: 110.5, due: "2026-11-03", paid: true },
  { id: 3, name: "Electric", amount: 142.3, due: "2026-11-08", paid: true },
  { id: 4, name: "Internet", amount: 157, due: "2026-11-10", paid: true },
  { id: 5, name: "Water", amount: 68.4, due: "2026-11-12", paid: true },
  { id: 6, name: "Streaming", amount: 24.75, due: "2026-11-15", paid: true },
  { id: 7, name: "Phone", amount: 85, due: "2026-11-28", paid: false },
  { id: 8, name: "Gym", amount: 45, due: "2026-11-29", paid: false },
  { id: 9, name: "Home insurance", amount: 132, due: "2026-11-30", paid: false },
];

// Savings goals: what each is for, what it needs, and what is in it now.
export const GOALS = [
  { id: 1, name: "Emergency fund", target: 5000, saved: 3850 },
  { id: 2, name: "New car", target: 8000, saved: 2400 },
  { id: 3, name: "Summer trip", target: 1200, saved: 640 },
  { id: 4, name: "Kids' college", target: 10000, saved: 1150 },
];

// Spending by week, taken from the transaction dates above. Week 1 looks
// large because the rent lands on the 1st; week 4 only covers Nov 22–25.
export const WEEKLY_SPENDING = [
  { label: "Week 1 · Nov 1–7", amount: 2206.3 },
  { label: "Week 2 · Nov 8–14", amount: 636.2 },
  { label: "Week 3 · Nov 15–21", amount: 550.85 },
  { label: "Week 4 · Nov 22–25", amount: 66.3 },
];

// November against October, expense rows only (no savings transfers).
export const MONTH_COMPARISON = [
  { category: "Housing", october: 1650, november: 1650 },
  { category: "Groceries", october: 604.1, november: 559 },
  { category: "Utilities", october: 298.4, november: 367.7 },
  { category: "Transport", october: 312.75, november: 295 },
  { category: "Dining out", october: 204.6, november: 166 },
  { category: "Health", october: 96.2, november: 84.5 },
  { category: "Kids & school", october: 231.55, november: 198.4 },
  { category: "Entertainment", october: 141.3, november: 96.75 },
  { category: "Clothing", october: 73.9, november: 42.3 },
];
