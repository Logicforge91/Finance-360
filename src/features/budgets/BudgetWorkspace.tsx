import React, { useMemo, useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import { cn } from "../../utils/classNames.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import type { Budget, BudgetAllocation, BudgetDraft, Transaction } from "../../types/finance.ts";

type BudgetWorkspaceProps = {
  budgets: Budget[];
  transactions: Transaction[];
  onSaveBudget: (draft: BudgetDraft, existingId?: string) => void;
  announce: (message: string) => void;
  canMutate: boolean;
  canViewPrivate: boolean;
};

const periodOptions = createPeriodOptions();
const scopeOptions = ["Family", "Alex Morgan", "Jamie Morgan", "Taylor Morgan"];

function transactionAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}

function inPeriod(date: string, period: string) {
  const parsed = parseBudgetDate(date);
  if (!parsed) return false;
  if (/^\d{4}$/.test(period)) return parsed.startsWith(period + "-");
  const anchor = new Date(`${period} 1`);
  if (Number.isNaN(anchor.getTime())) return false;
  const start = dateKey(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  const end = dateKey(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0));
  return parsed >= start && parsed <= end;
}

function createPeriodOptions() {
  const today = new Date();
  const periods = [String(today.getFullYear())];
  for (let offset = -2; offset <= 2; offset += 1) {
    const date = new Date(today.getFullYear(), today.getMonth() + offset, 1);
    periods.push(new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date));
  }
  return [...new Set([...periods, "November 2024", "October 2024", "September 2024", "December 2024"])];
}

function currentBudgetPeriod() {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date());
}

function parseBudgetDate(value: string) {
  if (/^today/i.test(value)) return dateKey(new Date());
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? null : dateKey(new Date(timestamp));
}

function dateKey(value: Date) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
}

function isAuthorized(transaction: Transaction, canViewPrivate: boolean, scope: string) {
  if (!canViewPrivate && transaction.visibility === "private") return false;
  return scope === "Family" || (transaction.owner || transaction.member) === scope;
}

function spentForAllocation(allocation: BudgetAllocation, budget: Budget, period: string, transactions: Transaction[], canViewPrivate: boolean) {
  return Math.max(0, transactions.filter((transaction) => transaction.category === allocation.category && inPeriod(transaction.date, period) && isAuthorized(transaction, canViewPrivate, budget.scope) && (transaction.type === "expense" || transaction.type === "refund")).reduce((total, transaction) => {
    const amount = Math.abs(transactionAmount(transaction.amount));
    return total + (transaction.type === "refund" ? -amount : amount);
  }, 0));
}

function summarizeBudget(budget: Budget, period: string, transactions: Transaction[], canViewPrivate: boolean) {
  const rows = budget.allocations.map((allocation) => ({ allocation, spent: spentForAllocation(allocation, budget, period, transactions, canViewPrivate) }));
  const allocated = rows.reduce((total, row) => total + row.allocation.limit, 0);
  const spent = rows.reduce((total, row) => total + row.spent, 0);
  const remaining = allocated - spent;
  const utilization = allocated > 0 ? (spent / allocated) * 100 : 0;
  const exceeded = rows.some((row) => row.allocation.limit === 0 ? row.spent > 0 : row.spent > row.allocation.limit);
  return { rows, allocated, spent, remaining, utilization, exceeded };
}

function allocationStatus(limit: number, spent: number, alertPercentage: number) {
  if (limit === 0) return spent > 0 ? { label: "Over budget · no limit", tone: "over" } : { label: "No limit set", tone: "neutral" };
  const percentage = (spent / limit) * 100;
  if (percentage > 100) return { label: "Over budget by " + formatCurrency(spent - limit), tone: "over" };
  if (percentage >= alertPercentage) return { label: "Alert threshold reached", tone: "warning" };
  return { label: "On track", tone: "good" };
}

function BudgetWorkspace({ budgets, transactions, onSaveBudget, announce, canMutate, canViewPrivate }: BudgetWorkspaceProps) {
  const [period, setPeriod] = useState(budgets[0]?.period || currentBudgetPeriod());
  const [selectedBudgetId, setSelectedBudgetId] = useState<string | null>(null);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [showForm, setShowForm] = useState(false);
  const categoryOptions = useMemo(() => Array.from(new Set(["Groceries", "Housing", "Transport", "Entertainment", "Food & dining", "Utilities", "Gifts", ...transactions.map((transaction) => transaction.category)])), [transactions]);
  const periodBudgets = budgets.filter((budget) => budget.period === period || (period.length === 4 && budget.period.startsWith(period)));
  const summaries = periodBudgets.map((budget) => ({ budget, summary: summarizeBudget(budget, period, transactions, canViewPrivate) }));
  const overview = summaries.reduce((total, item) => ({ allocated: total.allocated + item.summary.allocated, spent: total.spent + item.summary.spent, remaining: total.remaining + item.summary.remaining, exceeded: total.exceeded || item.summary.exceeded }), { allocated: 0, spent: 0, remaining: 0, exceeded: false });
  const selectedBudget = selectedBudgetId ? budgets.find((budget) => budget.id === selectedBudgetId) || null : null;

  const saveBudget = (draft: BudgetDraft) => {
    onSaveBudget(draft, editingBudget?.id);
    setShowForm(false);
    setEditingBudget(null);
  };
  const openCreate = () => { setEditingBudget(null); setShowForm(true); };
  const openEdit = (budget: Budget) => { setSelectedBudgetId(null); setEditingBudget(budget); setShowForm(true); };

  return <><PageIntro eyebrow="Plan with intention" title="Budgets" description="Track category spending against limits and get warned before a plan slips. Spending updates from authorized ledger activity."><label className="budget-period-picker">Period<select value={period} onChange={(event) => setPeriod(event.target.value)}>{periodOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></label>{canMutate && <button className="primary-button" onClick={openCreate}><Icon name="plus" size={17} /> Create budget</button>}</PageIntro><div className="stats-strip budget-stats"><div><span>Allocated</span><strong>{formatCurrency(overview.allocated)}</strong><small>{period} planned limits</small></div><div><span>Spent</span><strong>{formatCurrency(overview.spent)}</strong><small>{overview.allocated > 0 ? Math.round((overview.spent / overview.allocated) * 100) : 0}% of allocation</small></div><div><span>Remaining</span><strong className={overview.remaining < 0 ? "negative-text" : "income-amount"}>{overview.remaining < 0 ? "-" : ""}{formatCurrency(Math.abs(overview.remaining))}</strong><small>{overview.remaining < 0 ? "Over combined budget" : "Available to spend"}</small></div><div><span>Status</span><strong className={overview.exceeded ? "negative-text" : "income-amount"}>{overview.exceeded ? "Over budget" : "On track"}</strong><small>{overview.exceeded ? "Review exceeded categories" : "No allocation exceeded"}</small></div></div><section className="budget-overview-section"><div className="budget-section-heading"><div><span className="eyebrow">{period} plan</span><h2>Category allocations</h2><p>Actuals include expenses and refunds, while transfers stay excluded.</p></div><span className="budget-authorized-note"><Icon name="lock" size={13} /> Authorized view</span></div>{summaries.length ? <div className="budget-card-grid">{summaries.map(({ budget, summary }) => <BudgetCard key={budget.id} budget={budget} summary={summary} period={period} onOpen={() => setSelectedBudgetId(budget.id)} />)}</div> : <section className="card empty-state"><Icon name="chart" size={22} /><strong>No budgets created yet</strong><span>Create a budget to start planning category spending.</span></section>}</section>{selectedBudget && <BudgetDetailModal budget={selectedBudget} period={period} transactions={transactions} canMutate={canMutate} canViewPrivate={canViewPrivate} onClose={() => setSelectedBudgetId(null)} onEdit={() => openEdit(selectedBudget)} announce={announce} />}{showForm && <BudgetFormModal initialBudget={editingBudget} budgets={budgets} categories={categoryOptions} defaultPeriod={period} onClose={() => { setShowForm(false); setEditingBudget(null); }} onSave={saveBudget} />}</>;
}

function BudgetCard({ budget, summary, period, onOpen }: { budget: Budget; summary: ReturnType<typeof summarizeBudget>; period: string; onOpen: () => void }) {
  const percentage = summary.allocated > 0 ? Math.min(100, Math.max(0, summary.utilization)) : 0;
  return <article className="card budget-plan-card" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }}><div className="budget-plan-top"><div><span className="eyebrow">{budget.scope} scope</span><h2>{budget.name}</h2></div><span className={cn("budget-status-label", summary.exceeded ? "over" : "good")}>{summary.exceeded ? "Over budget" : "On track"}</span></div><p className="budget-plan-meta">Plan period: {budget.period} · Viewing: {period}</p><div className="budget-plan-values"><div><span>Spent</span><strong>{formatCurrency(summary.spent)}</strong></div><div><span>Limit</span><strong>{formatCurrency(summary.allocated)}</strong></div><div><span>Remaining</span><strong className={summary.remaining < 0 ? "negative-text" : "income-amount"}>{summary.remaining < 0 ? "-" : ""}{formatCurrency(Math.abs(summary.remaining))}</strong></div></div><div className="budget-utilization-track" aria-label={summary.allocated === 0 ? "No budget limit set" : Math.round(summary.utilization) + "% utilized"}><i className={summary.exceeded ? "over" : ""} style={{ width: percentage + "%" }} /></div><div className="budget-utilization-copy"><span>{summary.allocated === 0 ? "No limit set" : Math.round(summary.utilization) + "% utilized"}</span><strong>{summary.exceeded ? "Review exceeded allocations" : "Within plan"}</strong></div><div className="budget-card-footer"><span>{budget.allocations.length} categor{budget.allocations.length === 1 ? "y" : "ies"}</span><button className="text-button" onClick={(event) => { event.stopPropagation(); onOpen(); }}>View details <Icon name="arrowUpRight" size={14} /></button></div></article>;
}

function BudgetDetailModal({ budget, period, transactions, canMutate, canViewPrivate, onClose, onEdit, announce }: { budget: Budget; period: string; transactions: Transaction[]; canMutate: boolean; canViewPrivate: boolean; onClose: () => void; onEdit: () => void; announce: (message: string) => void }) {
  const [detailPeriod, setDetailPeriod] = useState(period);
  const summary = summarizeBudget(budget, detailPeriod, transactions, canViewPrivate);
  const linkedExpenses = transactions.filter((transaction) => budget.allocations.some((allocation) => allocation.category === transaction.category) && inPeriod(transaction.date, detailPeriod) && isAuthorized(transaction, canViewPrivate, budget.scope) && (transaction.type === "expense" || transaction.type === "refund")).slice(0, 10);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal budget-detail-modal" role="dialog" aria-modal="true" aria-labelledby="budget-detail-title"><div className="modal-header"><div><span className="eyebrow">Budget detail</span><h2 id="budget-detail-title">{budget.name}</h2></div><button className="close-button" onClick={onClose} aria-label="Close budget detail"><Icon name="close" size={19} /></button></div><div className="budget-detail-toolbar"><span>{budget.scope} scope · Plan period {budget.period}</span><label>Actual period<select value={detailPeriod} onChange={(event) => setDetailPeriod(event.target.value)}>{periodOptions.map((option) => <option key={option}>{option}</option>)}</select></label></div><div className="budget-detail-summary"><div><span>Allocated</span><strong>{formatCurrency(summary.allocated)}</strong></div><div><span>Actual spent</span><strong>{formatCurrency(summary.spent)}</strong></div><div><span>{summary.remaining < 0 ? "Over by" : "Remaining"}</span><strong className={summary.remaining < 0 ? "negative-text" : "income-amount"}>{formatCurrency(Math.abs(summary.remaining))}</strong></div></div><section className="budget-allocation-table"><CardHeading title="Actual vs planned" subtitle="Status labels remain explicit for accessibility" />{summary.rows.map(({ allocation, spent }) => { const status = allocationStatus(allocation.limit, spent, allocation.alertPercentage); const percentage = allocation.limit > 0 ? (spent / allocation.limit) * 100 : 0; return <div className="budget-allocation-row" key={allocation.id}><div><strong>{allocation.category}</strong><small>Alert at {allocation.alertPercentage}%</small></div><div className="budget-allocation-bar"><span><i className={status.tone} style={{ width: Math.min(100, Math.max(0, percentage)) + "%" }} /></span><small>{allocation.limit === 0 ? "No limit" : Math.round(percentage) + "%"}</small></div><strong>{formatCurrency(spent)} <small>of {formatCurrency(allocation.limit)}</small></strong><span className={cn("allocation-status", status.tone)}>{status.label}</span></div>; })}</section><section className="linked-expenses"><CardHeading title="Linked expenses" subtitle={linkedExpenses.length + " authorized record" + (linkedExpenses.length === 1 ? "" : "s")} />{linkedExpenses.length ? linkedExpenses.map((transaction, index) => <div className="linked-expense-row" key={transaction.id || transaction.merchant + index}><span className={cn("transaction-icon", "icon-" + transaction.color)}><Icon name={transaction.icon} size={14} /></span><span><strong>{transaction.merchant}</strong><small>{transaction.category} · {transaction.date}</small></span><strong className={transaction.type === "refund" ? "income-amount" : "negative-text"}>{transaction.type === "refund" ? "+" : "-"}{formatCurrency(Math.abs(transactionAmount(transaction.amount)))}</strong></div>) : <p className="linked-expenses-empty">No authorized expenses are linked to this period.</p>}</section><section className="budget-history"><CardHeading title="History" subtitle="Previous actual vs planned periods" />{budget.history?.length ? budget.history.map((item) => <div className="budget-history-row" key={item.period}><span>{item.period}</span><strong>{formatCurrency(item.spent)}</strong><small>of {formatCurrency(item.allocated)}</small><span className={item.spent > item.allocated ? "negative-text" : "income-amount"}>{item.spent > item.allocated ? "Over budget" : "On track"}</span></div>) : <p className="linked-expenses-empty">No historical periods saved yet.</p>}</section><div className="modal-actions">{canMutate && <button className="primary-button" onClick={onEdit}><Icon name="edit" size={15} /> Edit budget</button>}{!canMutate && <span className="account-readonly-note"><Icon name="lock" size={14} /> Read-only access</span>}<button className="outline-button" onClick={() => { announce("Budget details exported"); }}>Export summary</button></div></section></div>;
}

function BudgetFormModal({ initialBudget, budgets, categories, defaultPeriod, onClose, onSave }: { initialBudget: Budget | null; budgets: Budget[]; categories: string[]; defaultPeriod: string; onClose: () => void; onSave: (draft: BudgetDraft) => void }) {
  const [name, setName] = useState(initialBudget?.name || "");
  const [period, setPeriod] = useState(initialBudget?.period || defaultPeriod);
  const [scope, setScope] = useState(initialBudget?.scope || "Family");
  const [allocations, setAllocations] = useState<BudgetAllocation[]>(initialBudget?.allocations || [{ id: "draft-1", category: categories[0] || "Groceries", limit: 0, alertPercentage: 80 }]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const duplicates = allocations.filter((allocation, index) => allocations.findIndex((candidate) => candidate.category === allocation.category) !== index);
  const existingOverlap = allocations.some((allocation) => budgets.some((budget) => budget.id !== initialBudget?.id && budget.period === period && budget.scope === scope && budget.allocations.some((candidate) => candidate.category === allocation.category)));
  const updateAllocation = (id: string, field: "category" | "limit" | "alertPercentage", value: string) => setAllocations((current) => current.map((allocation) => allocation.id === id ? { ...allocation, [field]: field === "category" ? value : Number(value) } : allocation));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    if (!name.trim()) return setError("Enter a budget name.");
    if (!allocations.length) return setError("Add at least one category allocation.");
    if (allocations.some((allocation) => !allocation.category || !Number.isFinite(allocation.limit) || allocation.limit < 0 || allocation.alertPercentage < 1 || allocation.alertPercentage > 100)) return setError("Use a zero or positive limit and an alert percentage from 1 to 100.");
    if (duplicates.length) return setError("Each category can only appear once in this budget.");
    setPending(true);
    window.setTimeout(() => onSave({ name: name.trim(), period, scope, allocations }), 220);
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal budget-form-modal" role="dialog" aria-modal="true" aria-labelledby="budget-form-title"><div className="modal-header"><div><span className="eyebrow">Category planning</span><h2 id="budget-form-title">{initialBudget ? "Edit budget" : "Create budget"}</h2></div><button className="close-button" onClick={onClose} aria-label="Close budget form"><Icon name="close" size={19} /></button></div><form className="budget-form" onSubmit={submit}>{error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}<label className="transaction-form-field">Budget name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Household essentials" required /></label><div className="form-grid"><label className="transaction-form-field">Period<div className="select-wrap"><select value={period} onChange={(event) => setPeriod(event.target.value)}>{periodOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Owner or family scope<div className="select-wrap"><select value={scope} onChange={(event) => setScope(event.target.value)}>{scopeOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label></div>{(duplicates.length > 0 || existingOverlap) && <div className="budget-overlap-warning" role="status"><Icon name="warning" size={15} /><span>{duplicates.length ? "This budget repeats a category." : "Another budget already allocates the same category for this period and scope."} Review the overlap before saving.</span></div>}<div className="budget-allocation-editor"><div className="budget-editor-heading"><div><strong>Category allocations</strong><small>Set a limit and when to alert the owner.</small></div><button type="button" className="outline-button compact" onClick={() => setAllocations((current) => [...current, { id: "draft-" + Date.now(), category: categories.find((category) => !current.some((allocation) => allocation.category === category)) || categories[0] || "Other", limit: 0, alertPercentage: 80 }])}><Icon name="plus" size={14} /> Add category</button></div>{allocations.map((allocation) => <div className="budget-editor-row" key={allocation.id}><label className="transaction-form-field">Category<select value={allocation.category} onChange={(event) => updateAllocation(allocation.id, "category", event.target.value)}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label><label className="transaction-form-field">Limit<div className="input-prefix"><span>₹</span><input type="number" min="0" step="0.01" value={allocation.limit} onChange={(event) => updateAllocation(allocation.id, "limit", event.target.value)} /></div></label><label className="transaction-form-field">Alert %<input type="number" min="1" max="100" step="1" value={allocation.alertPercentage} onChange={(event) => updateAllocation(allocation.id, "alertPercentage", event.target.value)} /></label><button type="button" className="icon-button budget-remove" onClick={() => setAllocations((current) => current.filter((candidate) => candidate.id !== allocation.id))} aria-label={"Remove " + allocation.category}><Icon name="trash" size={15} /></button></div>)}</div><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={pending}>{pending ? "Saving…" : initialBudget ? "Save budget" : "Create budget"}</button></div></form></section></div>;
}

export default BudgetWorkspace;
