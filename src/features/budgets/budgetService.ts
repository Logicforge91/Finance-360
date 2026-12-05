import type { Budget, BudgetDraft } from "../../types/finance.ts";

export function createBudgetId() {
  return `budget-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function upsertBudget(budgets: Budget[], draft: BudgetDraft, existingId?: string) {
  if (existingId) return budgets.map((budget) => budget.id === existingId ? { ...budget, ...draft } : budget);
  return [{ ...draft, id: createBudgetId(), history: [] }, ...budgets];
}
