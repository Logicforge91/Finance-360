import type { Goal, GoalContribution, GoalDraft } from "../../types/finance.ts";

export function createGoalId() {
  return `goal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createGoalContributionId() {
  return `goal-contribution-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function upsertGoal(goals: Goal[], draft: GoalDraft, existingId?: string) {
  if (existingId) return goals.map((goal) => goal.id === existingId ? { ...goal, ...draft } : goal);
  return [{ ...draft, id: createGoalId(), contributions: [], archived: false }, ...goals];
}

export function appendGoalContribution(goals: Goal[], goalId: string, contribution: Omit<GoalContribution, "id">) {
  return goals.map((goal) => goal.id === goalId
    ? { ...goal, contributions: [...goal.contributions, { ...contribution, id: createGoalContributionId() }] }
    : goal);
}

export function toggleGoalArchived(goals: Goal[], goalId: string) {
  return goals.map((goal) => goal.id === goalId ? { ...goal, archived: !goal.archived } : goal);
}
