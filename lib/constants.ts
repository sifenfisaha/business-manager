// Units suited to physical goods / crafts. `unit` is free text in the DB, so
// this list just powers the pickers — you can always add more.
export const UNITS = [
  "pcs",
  "pair",
  "set",
  "kg",
  "g",
  "L",
  "ml",
  "m",
  "cm",
  "roll",
  "sheet",
  "box",
  "pack",
] as const;

export const EXPENSE_CATEGORIES = [
  "Rent",
  "Utilities",
  "Salary",
  "Transport",
  "Marketing",
  "Equipment",
  "Fees",
  "Other",
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
