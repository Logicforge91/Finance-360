import { useMemo, useState, type FormEvent } from "react";
import CardHeading from "../../components/ui/CardHeading.tsx";
import Icon from "../../components/ui/Icon.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import type { Category, CategoryDraft, CategoryType, Transaction } from "../../types/finance.ts";
import { getCategoryLinkedTransactionCount, getDescendantCategoryIds, validateCategoryDraft } from "./categoryService.ts";
import { cn } from "../../utils/classNames.ts";
import { useConfirm } from "../../components/common/ConfirmationProvider.tsx";

type CategoriesWorkspaceProps = {
  categories: Category[];
  transactions: Transaction[];
  onSaveCategory: (draft: CategoryDraft, existingId?: string) => void;
  onArchiveCategory: (category: Category) => void;
  announce: (message: string) => void;
  canMutate: boolean;
};

type CategoryTypeFilter = CategoryType;

const iconOptions = ["home", "food", "transport", "receipt", "play", "briefcase", "shield", "book", "sparkles", "tag", "wallet", "card", "arrowUpRight"];
const colorOptions = ["#0F766E", "#6366F1", "#16A34A", "#DC2626", "#F59E0B", "#2563EB", "#8B5CF6", "#EC4899", "#64748B"];

export default function CategoriesWorkspace({ categories, transactions, onSaveCategory, onArchiveCategory, announce, canMutate }: CategoriesWorkspaceProps) {
  const confirmAction = useConfirm();
  const [type, setType] = useState<CategoryTypeFilter>("expense");
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showForm, setShowForm] = useState(false);

  const counts = useMemo(() => ({
    income: categories.filter((category) => category.type === "income" && !category.archived).length,
    expense: categories.filter((category) => category.type === "expense" && !category.archived).length,
    archived: categories.filter((category) => category.archived).length,
    linked: categories.reduce((total, category) => total + getCategoryLinkedTransactionCount(category, transactions), 0),
  }), [categories, transactions]);

  const visibleCategories = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return categories.filter((category) => {
      if (category.type !== type) return false;
      if (!showArchived && category.archived) return false;
      const parent = categories.find((candidate) => candidate.id === category.parentId);
      return !normalizedQuery || [category.name, parent?.name, category.scope].filter(Boolean).join(" ").toLocaleLowerCase().includes(normalizedQuery);
    }).sort((left, right) => Number(Boolean(left.archived)) - Number(Boolean(right.archived)) || left.name.localeCompare(right.name));
  }, [categories, query, showArchived, type]);

  const openCreate = () => { setEditingCategory(null); setShowForm(true); };
  const openEdit = (category: Category) => { setEditingCategory(category); setShowForm(true); };
  const closeForm = () => { setShowForm(false); setEditingCategory(null); };
  const archiveCategory = async (category: Category) => {
    const linkedCount = getCategoryLinkedTransactionCount(category, transactions);
    if (!category.archived) {
      const confirmed = await confirmAction({ title: `Archive ${category.name}?`, description: `${linkedCount} linked transaction${linkedCount === 1 ? "" : "s"} will remain in history, but this category will not be available for new records.`, confirmLabel: "Archive category", danger: true });
      if (!confirmed) return;
    }
    onArchiveCategory(category);
    announce(category.archived ? `${category.name} restored` : `${category.name} archived; linked history preserved`);
  };

  return <>
    <PageIntro eyebrow="Reusable classifications" title="Categories" description="Keep income and expense labels consistent across your family ledger, budgets and reports.">{canMutate && <button className="primary-button" onClick={openCreate}><Icon name="plus" size={17} /> Add category</button>}</PageIntro>
    <div className="stats-strip category-stats"><div><span>Active income</span><strong>{counts.income}</strong><small>Available for new income</small></div><div><span>Active expenses</span><strong>{counts.expense}</strong><small>Available for new spending</small></div><div><span>Archived</span><strong>{counts.archived}</strong><small>History remains linked</small></div><div><span>Linked records</span><strong>{counts.linked}</strong><small>Across all categories</small></div></div>
    <section className="card categories-workspace-card"><div className="categories-toolbar"><div><CardHeading title="Category library" subtitle="Archived categories stay visible in history and are excluded from new records." /></div><label className="search-field category-search"><Icon name="search" size={16} /><span className="sr-only">Search categories</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search categories" /></label></div><div className="category-toolbar-options"><div className="category-tabs" role="tablist" aria-label="Category types"><button role="tab" aria-selected={type === "expense"} className={cn(type === "expense" && "selected")} onClick={() => setType("expense")}>Expenses <span>{categories.filter((category) => category.type === "expense" && (!category.archived || showArchived)).length}</span></button><button role="tab" aria-selected={type === "income"} className={cn(type === "income" && "selected")} onClick={() => setType("income")}>Income <span>{categories.filter((category) => category.type === "income" && (!category.archived || showArchived)).length}</span></button></div><label className="category-archive-toggle"><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Show archived</label></div><div className="category-list-head"><span>Category</span><span>Parent</span><span>Linked records</span><span>Status</span><span className="sr-only">Actions</span></div>{visibleCategories.length ? <div className="category-list">{visibleCategories.map((category) => <CategoryRow key={category.id} category={category} parent={categories.find((candidate) => candidate.id === category.parentId)} linkedCount={getCategoryLinkedTransactionCount(category, transactions)} canMutate={canMutate} onEdit={() => openEdit(category)} onArchive={() => archiveCategory(category)} />)}</div> : <div className="empty-state categories-empty"><Icon name="tag" size={22} /><strong>No {type} categories found</strong><span>{query ? "Try a different search or clear the filter." : showArchived ? "Add a category to organize this workspace." : "Turn on Show archived to review retired classifications."}</span>{canMutate && !query && <button className="primary-button" onClick={openCreate}><Icon name="plus" size={15} /> Add category</button>}</div>}</section>
    {!canMutate && <div className="category-readonly-note"><Icon name="lock" size={14} /> Viewer access is read-only. You can review category links, but only authorized members can change classifications.</div>}
    {showForm && <CategoryFormModal categories={categories} initialCategory={editingCategory} onClose={closeForm} onSave={(draft) => { onSaveCategory(draft, editingCategory?.id); closeForm(); }} />}
  </>;
}

function CategoryRow({ category, parent, linkedCount, canMutate, onEdit, onArchive }: { category: Category; parent?: Category; linkedCount: number; canMutate: boolean; onEdit: () => void; onArchive: () => void }) {
  return <article className={cn("category-library-row", category.archived && "category-library-row-archived")}><span className="category-row-icon" style={{ color: category.color, background: `${category.color}18` }}><Icon name={category.icon} size={17} /></span><div className="category-row-copy"><strong>{category.name}</strong><span>{category.type === "income" ? "Income" : "Expense"} · {category.scope}</span></div><span className="category-parent">{parent?.name || "Top level"}</span><span className="category-linked-count"><strong>{linkedCount}</strong><small>transaction{linkedCount === 1 ? "" : "s"}</small></span><span className={cn("category-status", category.archived ? "archived" : "active")}>{category.archived ? "Archived" : "Active"}</span><div className="category-row-actions">{canMutate && <button className="icon-button" onClick={onEdit} aria-label={`Edit ${category.name}`}><Icon name="edit" size={15} /></button>}{canMutate && <button className={cn("icon-button", !category.archived && "danger-button")} onClick={onArchive} aria-label={category.archived ? `Restore ${category.name}` : `Archive ${category.name}`}><Icon name={category.archived ? "refresh" : "trash"} size={15} /></button>}</div></article>;
}

function CategoryFormModal({ categories, initialCategory, onClose, onSave }: { categories: Category[]; initialCategory: Category | null; onClose: () => void; onSave: (draft: CategoryDraft) => void }) {
  const [name, setName] = useState(initialCategory?.name || "");
  const [type, setType] = useState<CategoryType>(initialCategory?.type || "expense");
  const [icon, setIcon] = useState(initialCategory?.icon || "tag");
  const [color, setColor] = useState(initialCategory?.color || colorOptions[0]);
  const [parentId, setParentId] = useState(initialCategory?.parentId || "");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const descendants = initialCategory ? getDescendantCategoryIds(categories, initialCategory.id) : new Set<string>();
  const parentOptions = categories.filter((category) => category.type === type && category.id !== initialCategory?.id && !descendants.has(category.id) && (!category.archived || category.id === parentId));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const draft: CategoryDraft = { name, type, icon, color, parentId: parentId || undefined, scope: initialCategory?.scope || "Family" };
    const validationError = validateCategoryDraft(categories, draft, initialCategory?.id);
    if (validationError) { setError(validationError); return; }
    setPending(true);
    window.setTimeout(() => onSave(draft), 180);
  };

  const changeType = (nextType: CategoryType) => { setType(nextType); setParentId(""); setError(""); };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal category-form-modal" role="dialog" aria-modal="true" aria-labelledby="category-form-title"><div className="modal-header"><div><span className="eyebrow">Reusable classification</span><h2 id="category-form-title">{initialCategory ? "Edit category" : "Add category"}</h2></div><button className="close-button" onClick={onClose} aria-label="Close category form"><Icon name="close" size={19} /></button></div><form className="category-form" onSubmit={submit}>{error && <div className="form-error" role="alert"><Icon name="warning" size={14} />{error}</div>}<label className="transaction-form-field">Category name<input value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="e.g. Pet care" autoFocus required /></label><div className="form-grid"><label className="transaction-form-field">Type<div className="select-wrap"><select value={type} onChange={(event) => changeType(event.target.value as CategoryType)}><option value="expense">Expense</option><option value="income">Income</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Parent category<div className="select-wrap"><select value={parentId} onChange={(event) => { setParentId(event.target.value); setError(""); }}><option value="">No parent · top level</option>{parentOptions.map((category) => <option key={category.id} value={category.id}>{category.name}{category.archived ? " · Archived" : ""}</option>)}</select><Icon name="chevron" size={14} /></div></label></div><fieldset className="category-picker-field"><legend>Icon</legend><div className="category-icon-picker">{iconOptions.map((option) => <button type="button" key={option} className={cn(icon === option && "selected")} style={{ color }} onClick={() => setIcon(option)} aria-label={`Use ${option} icon`} aria-pressed={icon === option}><Icon name={option} size={17} /></button>)}</div></fieldset><fieldset className="category-picker-field"><legend>Color</legend><div className="category-color-picker">{colorOptions.map((option) => <button type="button" key={option} className={cn(color === option && "selected")} style={{ background: option }} onClick={() => setColor(option)} aria-label={`Use ${option} color`} aria-pressed={color === option}><span>{color === option ? "✓" : ""}</span></button>)}</div></fieldset><div className="category-form-note"><Icon name="shield" size={14} /><span>Names are unique within the family workspace. Archived categories remain attached to old transactions but cannot be selected for new records.</span></div><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={pending}>{pending ? "Saving…" : initialCategory ? "Save changes" : "Create category"}</button></div></form></section></div>;
}
