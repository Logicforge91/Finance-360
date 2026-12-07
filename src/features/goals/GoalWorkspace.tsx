import { useMemo, useState, type FormEvent } from "react";
import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import { cn } from "../../utils/classNames.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import { todayDateKey } from "../../utils/date.ts";
import type { Account, Goal, GoalContribution, GoalDraft, GoalContributionType } from "../../types/finance.ts";

type GoalWorkspaceProps = {
  goals: Goal[];
  accounts: Account[];
  onSaveGoal: (draft: GoalDraft, existingId?: string) => void;
  onContribution: (goalId: string, contribution: Omit<GoalContribution, "id">) => void;
  onArchive: (goal: Goal) => void | Promise<boolean>;
  canMutate: boolean;
  canViewPrivate: boolean;
  announce: (message: string) => void;
};

const goalIconOptions = ["shield", "sparkles", "book", "home", "wallet", "trend"];
const goalPeriods = ["2026-12-31", "2027-03-15", "2027-06-30", "2027-12-31"];

function goalMetrics(goal: Goal) {
  const net = goal.contributions.reduce((total, contribution) => total + (contribution.type === "withdrawal" ? -contribution.amount : contribution.amount), 0);
  const saved = Math.max(0, net);
  const progress = goal.target > 0 ? Math.min(100, Math.max(0, (net / goal.target) * 100)) : 0;
  return { net, saved, remaining: Math.max(0, goal.target - net), progress, completed: net >= goal.target };
}

function goalStatus(goal: Goal, completed: boolean) {
  if (goal.archived) return { label: "Archived", tone: "archived" };
  if (completed) return { label: "Completed", tone: "complete" };
  if (new Date(goal.deadline).getTime() < Date.now()) return { label: "Past due", tone: "over" };
  return { label: "On track", tone: "good" };
}

function formatDate(value: string) {
  const date = new Date(value + (value.length === 10 ? "T00:00:00" : ""));
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function GoalWorkspace({ goals, accounts, onSaveGoal, onContribution, onArchive, canMutate, canViewPrivate, announce }: GoalWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [showForm, setShowForm] = useState(false);
  const visibleGoals = goals.filter((goal) => {
    if (!canViewPrivate && goal.visibility === "private") return false;
    if (!showArchived && goal.archived) return false;
    return !query.trim() || [goal.name, goal.owner].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const activeGoals = goals.filter((goal) => !goal.archived && (canViewPrivate || goal.visibility !== "private"));
  const overview = activeGoals.reduce((total, goal) => { const metrics = goalMetrics(goal); return { target: total.target + goal.target, saved: total.saved + metrics.saved, completed: total.completed + (metrics.completed ? 1 : 0) }; }, { target: 0, saved: 0, completed: 0 });
  const selectedGoal = selectedId ? goals.find((goal) => goal.id === selectedId) || null : null;
  const contributionAccounts = useMemo(() => accounts.filter((account) => !account.archived && (canViewPrivate || account.visibility !== "private")), [accounts, canViewPrivate]);

  const saveGoal = (draft: GoalDraft) => {
    onSaveGoal(draft, editingGoal?.id);
    setShowForm(false);
    setEditingGoal(null);
  };
  const openCreate = () => { setEditingGoal(null); setShowForm(true); };
  const openEdit = (goal: Goal) => { setSelectedId(null); setEditingGoal(goal); setShowForm(true); };

  return <><PageIntro eyebrow="Make room for what matters" title="Savings goals" description="Track family goals with a clear distinction between earmarked funds and new deposits. Goal contributions never silently change account balances.">{canMutate && <button className="primary-button" onClick={openCreate}><Icon name="plus" size={17} /> Create goal</button>}</PageIntro><div className="stats-strip goal-stats"><div><span>Total targets</span><strong>{formatCurrency(overview.target)}</strong><small>{activeGoals.length} active goal{activeGoals.length === 1 ? "" : "s"}</small></div><div><span>Saved toward goals</span><strong className="income-amount">{formatCurrency(overview.saved)}</strong><small>{overview.target > 0 ? Math.round((overview.saved / overview.target) * 100) : 0}% of active targets</small></div><div><span>Remaining</span><strong>{formatCurrency(Math.max(0, overview.target - overview.saved))}</strong><small>Net of contributions and withdrawals</small></div><div><span>Completed</span><strong>{overview.completed}</strong><small>Ready to archive</small></div></div><section className="goal-overview-section"><div className="goal-section-heading"><div><span className="eyebrow">Family progress</span><h2>Your goals</h2><p>Progress equals net contributions divided by the target amount.</p></div><div className="goal-list-tools"><label className="search-field goal-search"><Icon name="search" size={17} /><span className="sr-only">Search goals</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search goals" /></label><label className="archive-toggle"><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Show archived</label></div></div>{visibleGoals.length ? <div className="goal-card-grid">{visibleGoals.map((goal) => <GoalCard key={goal.id} goal={goal} onOpen={() => setSelectedId(goal.id)} />)}</div> : <section className="card empty-state"><Icon name="sparkles" size={22} /><strong>No goals match these filters</strong><span>Create a goal or clear the search and archive filters.</span></section>}</section>{selectedGoal && <GoalDetailModal goal={selectedGoal} accounts={contributionAccounts} canMutate={canMutate} onClose={() => setSelectedId(null)} onEdit={() => openEdit(selectedGoal)} onContribution={(contribution) => onContribution(selectedGoal.id, contribution)} onArchive={async () => { const changed = await onArchive(selectedGoal); if (changed !== false) setSelectedId(null); }} announce={announce} />}{showForm && <GoalFormModal initialGoal={editingGoal} onClose={() => { setShowForm(false); setEditingGoal(null); }} onSave={saveGoal} />}</>;
}

function GoalCard({ goal, onOpen }: { goal: Goal; onOpen: () => void }) {
  const metrics = goalMetrics(goal);
  const status = goalStatus(goal, metrics.completed);
  return <article className={cn("card", "goal-card", goal.archived && "goal-card-archived")} role="button" tabIndex={0} onClick={onOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }}><div className="goal-card-top"><span className="goal-icon"><Icon name={goal.icon} size={18} /></span><span className={cn("goal-status-label", status.tone)}>{status.label}</span></div><h2>{goal.name}</h2><p>{goal.owner} · {goal.visibility === "private" ? "Private" : "Shared with family"}</p><div className="goal-card-amounts"><div><span>Saved</span><strong>{formatCurrency(metrics.saved)}</strong></div><div><span>Target</span><strong>{formatCurrency(goal.target)}</strong></div></div><div className="goal-progress-track" aria-label={Math.round(metrics.progress) + "% complete"}><i style={{ width: metrics.progress + "%" }} /></div><div className="goal-progress-copy"><strong>{Math.round(metrics.progress)}% complete</strong><span>{metrics.remaining > 0 ? formatCurrency(metrics.remaining) + " left" : "Target reached"}</span></div><div className="goal-card-footer"><span>Due {formatDate(goal.deadline)}</span><button className="text-button" onClick={(event) => { event.stopPropagation(); onOpen(); }}>Open goal <Icon name="arrowUpRight" size={14} /></button></div></article>;
}

function GoalDetailModal({ goal, accounts, canMutate, onClose, onEdit, onContribution, onArchive, announce }: { goal: Goal; accounts: Account[]; canMutate: boolean; onClose: () => void; onEdit: () => void; onContribution: (contribution: Omit<GoalContribution, "id">) => void; onArchive: () => void; announce: (message: string) => void }) {
  const metrics = goalMetrics(goal);
  const status = goalStatus(goal, metrics.completed);
  const [contributionMode, setContributionMode] = useState<GoalContributionType | null>(null);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal goal-detail-modal" role="dialog" aria-modal="true" aria-labelledby="goal-detail-title"><div className="modal-header"><div><span className="eyebrow">Savings goal detail</span><h2 id="goal-detail-title">{goal.name}</h2></div><button className="close-button" onClick={onClose} aria-label="Close goal detail"><Icon name="close" size={19} /></button></div><div className="goal-detail-hero"><div className="goal-detail-icon"><Icon name={goal.icon} size={23} /></div><div><span className={cn("goal-status-label", status.tone)}>{status.label}</span><strong>{formatCurrency(metrics.saved)}</strong><small>of {formatCurrency(goal.target)} · due {formatDate(goal.deadline)}</small></div><div className="goal-detail-percent"><strong>{Math.round(metrics.progress)}%</strong><span>complete</span></div></div><div className="goal-detail-progress"><i style={{ width: metrics.progress + "%" }} /></div><div className="goal-detail-summary"><div><span>Remaining</span><strong>{formatCurrency(metrics.remaining)}</strong></div><div><span>Net contributions</span><strong>{formatCurrency(metrics.net)}</strong></div><div><span>Visibility</span><strong>{goal.visibility === "private" ? "Private" : "Shared"}</strong></div></div>{canMutate && <div className="goal-contribution-actions"><button className="primary-button" onClick={() => setContributionMode("earmark")}><Icon name="plus" size={15} /> Add contribution</button><button className="outline-button" onClick={() => setContributionMode("withdrawal")}><Icon name="arrowUp" size={15} /> Withdraw</button></div>}{contributionMode && <ContributionForm mode={contributionMode} accounts={accounts} saved={metrics.saved} onCancel={() => setContributionMode(null)} onSave={(contribution) => { onContribution(contribution); setContributionMode(null); announce(contribution.type === "withdrawal" ? "Goal withdrawal recorded" : "Goal contribution recorded without changing account balance"); }} />}{!canMutate && <div className="goal-readonly-note"><Icon name="lock" size={14} /> Read-only access. Contributions are managed by authorized family members.</div>}<section className="goal-history"><CardHeading title="Contribution history" subtitle={goal.contributions.length + " record" + (goal.contributions.length === 1 ? "" : "s") + " · linked accounts are references only"} />{goal.contributions.length ? [...goal.contributions].reverse().map((contribution) => <ContributionRow contribution={contribution} key={contribution.id} />) : <p className="linked-expenses-empty">No contributions yet. Add an earmark or new deposit to begin.</p>}</section><div className="goal-double-count-note"><Icon name="shield" size={15} /><span><strong>Balance protection:</strong> earmarks and deposits are tracked in this goal subledger. They do not create or modify account transactions, preventing double-counting. Record any real bank movement separately.</span></div><div className="modal-actions goal-detail-actions">{canMutate && <button className="outline-button" onClick={onEdit}><Icon name="edit" size={15} /> Edit goal</button>}{canMutate && (metrics.completed || goal.archived) && <button className="outline-button danger-button" onClick={onArchive}><Icon name={goal.archived ? "refresh" : "trash"} size={15} /> {goal.archived ? "Restore goal" : "Archive completed"}</button>}<button className="outline-button" onClick={() => announce("Goal summary exported")}>Export summary</button></div></section></div>;
}

function ContributionForm({ mode, accounts, saved, onCancel, onSave }: { mode: GoalContributionType; accounts: Account[]; saved: number; onCancel: () => void; onSave: (contribution: Omit<GoalContribution, "id">) => void }) {
  const [type, setType] = useState<"earmark" | "deposit">(mode === "withdrawal" ? "deposit" : mode);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayDateKey());
  const [linkedAccount, setLinkedAccount] = useState(accounts[0]?.name || "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const numericAmount = Number(amount);
  const activeType = mode === "withdrawal" ? "withdrawal" : type;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return setError("Enter a positive contribution amount.");
    if (activeType === "withdrawal" && numericAmount > saved) return setError("Withdrawal cannot be greater than the saved amount.");
    onSave({ amount: numericAmount, type: activeType, date, linkedAccount: linkedAccount || undefined, notes: notes.trim() || undefined });
  };
  const helper = activeType === "earmark" ? "Earmark money already held in the linked account. Account balance stays unchanged." : activeType === "deposit" ? "Record a new deposit for this goal. Add any real bank transaction separately." : "Withdraw from this goal subledger. This does not delete the original account transaction.";
  return <form className="goal-contribution-form" onSubmit={submit}><div className="goal-contribution-heading"><div><strong>{mode === "withdrawal" ? "Withdraw contribution" : "Add contribution"}</strong><small>{helper}</small></div><button type="button" className="icon-button" onClick={onCancel} aria-label="Close contribution form"><Icon name="close" size={16} /></button></div>{mode !== "withdrawal" && <div className="goal-contribution-tabs"><button type="button" className={type === "earmark" ? "selected" : ""} onClick={() => setType("earmark")}>Earmark existing funds</button><button type="button" className={type === "deposit" ? "selected" : ""} onClick={() => setType("deposit")}>New deposit</button></div>}{error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}<div className="form-grid"><label className="transaction-form-field">Amount<div className="input-prefix"><span>₹</span><input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0.00" required /></div></label><label className="transaction-form-field">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label></div><div className="form-grid"><label className="transaction-form-field">Linked account<span className="field-optional">Optional</span><div className="select-wrap"><select value={linkedAccount} onChange={(event) => setLinkedAccount(event.target.value)}><option value="">No linked account</option>{accounts.map((account) => <option key={account.id}>{account.name}</option>)}</select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Notes<span className="field-optional">Optional</span><input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add context" /></label></div><div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">Save {mode === "withdrawal" ? "withdrawal" : "contribution"}</button></div></form>;
}

function ContributionRow({ contribution }: { contribution: GoalContribution }) {
  const isWithdrawal = contribution.type === "withdrawal";
  const label = contribution.type === "earmark" ? "Earmarked existing funds" : contribution.type === "deposit" ? "New deposit" : "Withdrawal";
  return <div className="goal-history-row"><span className={cn("goal-history-icon", isWithdrawal ? "withdrawal" : "contribution")}><Icon name={isWithdrawal ? "arrowUp" : "arrowDown"} size={14} /></span><span><strong>{label}</strong><small>{formatDate(contribution.date)}{contribution.linkedAccount ? " · " + contribution.linkedAccount : ""}{contribution.notes ? " · " + contribution.notes : ""}</small></span><strong className={isWithdrawal ? "negative-text" : "income-amount"}>{isWithdrawal ? "-" : "+"}{formatCurrency(contribution.amount)}</strong></div>;
}

function GoalFormModal({ initialGoal, onClose, onSave }: { initialGoal: Goal | null; onClose: () => void; onSave: (draft: GoalDraft) => void }) {
  const [name, setName] = useState(initialGoal?.name || "");
  const [target, setTarget] = useState(initialGoal ? String(initialGoal.target) : "");
  const [deadline, setDeadline] = useState(initialGoal?.deadline || goalPeriods[2]);
  const [icon, setIcon] = useState(initialGoal?.icon || "shield");
  const [owner, setOwner] = useState(initialGoal?.owner || "Family");
  const [visibility, setVisibility] = useState<"private" | "shared">(initialGoal?.visibility || "shared");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const numericTarget = Number(target);
    if (!name.trim()) return setError("Enter a goal name.");
    if (!Number.isFinite(numericTarget) || numericTarget <= 0) return setError("Target amount must be greater than zero.");
    if (!deadline) return setError("Choose a deadline.");
    setPending(true);
    window.setTimeout(() => onSave({ name: name.trim(), target: numericTarget, deadline, icon, owner, visibility }), 220);
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal goal-form-modal" role="dialog" aria-modal="true" aria-labelledby="goal-form-title"><div className="modal-header"><div><span className="eyebrow">Family planning</span><h2 id="goal-form-title">{initialGoal ? "Edit goal" : "Create savings goal"}</h2></div><button className="close-button" onClick={onClose} aria-label="Close goal form"><Icon name="close" size={19} /></button></div><form className="goal-form" onSubmit={submit}>{error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}<label className="transaction-form-field">Goal name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Emergency fund" autoFocus required /></label><div className="form-grid"><label className="transaction-form-field">Target amount<div className="input-prefix"><span>₹</span><input type="number" min="0.01" step="0.01" value={target} onChange={(event) => setTarget(event.target.value)} placeholder="0.00" required /></div></label><label className="transaction-form-field">Deadline<input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} required /></label></div><label className="transaction-form-field">Owner<div className="select-wrap"><select value={owner} onChange={(event) => setOwner(event.target.value)}><option>Family</option><option>Alex Morgan</option><option>Jamie Morgan</option><option>Taylor Morgan</option></select><Icon name="chevron" size={14} /></div></label><div className="form-grid"><label className="transaction-form-field">Visibility<div className="select-wrap"><select value={visibility} onChange={(event) => setVisibility(event.target.value as "private" | "shared")}><option value="shared">Shared with family</option><option value="private">Private to me</option></select><Icon name="chevron" size={14} /></div></label><div className="transaction-form-field">Icon<div className="goal-icon-picker">{goalIconOptions.map((option) => <button type="button" key={option} className={cn(icon === option && "selected")} onClick={() => setIcon(option)} aria-label={"Use " + option + " icon"}><Icon name={option} size={17} /></button>)}</div></div></div><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={pending}>{pending ? "Saving…" : initialGoal ? "Save goal" : "Create goal"}</button></div></form></section></div>;
}

export default GoalWorkspace;
