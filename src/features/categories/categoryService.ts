import type { Category, CategoryDraft, CategoryType, Transaction, WorkspaceMember } from "../../types/finance.ts";

export function createCategoryId() {
  return `category-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function validateCategoryDraft(categories: Category[], draft: CategoryDraft, existingId?: string) {
  const normalizedName = draft.name.trim().toLocaleLowerCase();
  if (!normalizedName) return "Enter a category name.";
  if (categories.some((category) => category.id !== existingId && category.scope === draft.scope && category.name.trim().toLocaleLowerCase() === normalizedName)) return "A category with this name already exists in this workspace.";
  if (draft.parentId) {
    const parent = categories.find((category) => category.id === draft.parentId);
    if (!parent) return "Choose a valid parent category.";
    if (parent.type !== draft.type || parent.scope !== draft.scope) return "Parent categories must use the same type and scope.";
    if (existingId && (draft.parentId === existingId || getDescendantCategoryIds(categories, existingId).has(draft.parentId))) return "A category cannot be its own parent or a descendant of itself.";
  }
  return null;
}

export function upsertCategory(categories: Category[], draft: CategoryDraft, existingId?: string) {
  const error = validateCategoryDraft(categories, draft, existingId);
  if (error) throw new Error(error);
  const normalized: Category = { ...draft, id: existingId || createCategoryId(), name: draft.name.trim(), archived: existingId ? categories.find((category) => category.id === existingId)?.archived : false };
  return existingId ? categories.map((category) => category.id === existingId ? normalized : category) : [normalized, ...categories];
}

export function toggleCategoryArchived(categories: Category[], categoryId: string) {
  return categories.map((category) => category.id === categoryId ? { ...category, archived: !category.archived } : category);
}

export function getCategoryLinkedTransactionCount(category: Category, transactions: Transaction[]) {
  return transactions.filter((transaction) => transaction.category === category.name).length;
}

export function selectAuthorizedCategoryTransactions(transactions: Transaction[], member?: WorkspaceMember) {
  if (!member || member.status !== "active") return [];
  return transactions.filter((transaction) => {
    const isMine = (transaction.owner || transaction.member) === member.name;
    const isShared = transaction.visibility !== "private" && member.access.viewSharedRecords;
    return isMine || isShared;
  });
}

export function getDescendantCategoryIds(categories: Category[], categoryId: string) {
  const descendants = new Set<string>();
  const visit = (parentId: string) => {
    categories.filter((category) => category.parentId === parentId).forEach((category) => {
      if (descendants.has(category.id)) return;
      descendants.add(category.id);
      visit(category.id);
    });
  };
  visit(categoryId);
  return descendants;
}

export function getSelectableCategories(categories: Category[], type: CategoryType, existingName?: string) {
  return categories.filter((category) => category.type === type && (!category.archived || category.name === existingName));
}

export function renameCategoryLinks(transactions: Transaction[], previousName: string, nextName: string) {
  if (previousName === nextName) return transactions;
  return transactions.map((transaction) => transaction.category === previousName ? { ...transaction, category: nextName } : transaction);
}
