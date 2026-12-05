import { useMemo, useState, type FormEvent } from "react";
import CardHeading from "../../components/ui/CardHeading.tsx";
import Icon from "../../components/ui/Icon.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import type { ExpenseSplit, ExpenseSplitDraft, SplitMethod, SplitSettlementDraft, WorkspaceMember, UserRole } from "../../types/finance.ts";
import { allocateShares, getParticipantOutstanding, getSplitBalance, getSplitSettlementStatus, getVisibleExpenseSplits } from "./splitService.ts";
import { cn } from "../../utils/classNames.ts";

type ExpenseSplitWorkspaceProps = {
  splits: ExpenseSplit[];
  members: WorkspaceMember[];
  currentRole: UserRole;
  currentMemberId: string;
  onCreate: (draft: ExpenseSplitDraft) => void;
  onSettle: (splitId: string, draft: SplitSettlementDraft) => void;
  announce: (message: string) => void;
};

type SplitFilter = "all" | "open" | "settled";

export default function ExpenseSplitWorkspace({ splits, members, currentRole, currentMemberId, onCreate, onSettle, announce }: ExpenseSplitWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<SplitFilter>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedSplitId, setSelectedSplitId] = useState<string | null>(null);
  const visibleSplits = useMemo(() => getVisibleExpenseSplits(splits, currentMemberId).filter((split) => {
    const matchesQuery = !query.trim() || [split.expense, getMemberName(members, split.payerId), split.date].join(" ").toLowerCase().includes(query.trim().toLowerCase());
    const status = getSplitSettlementStatus(split);
    return matchesQuery && (filter === "all" || (filter === "open" ? status !== "settled" : status === "settled"));
  }), [splits, currentMemberId, query, filter, members]);
  const authorizedSplits = useMemo(() => getVisibleExpenseSplits(splits, currentMemberId), [splits, currentMemberId]);
  const selectedSplit = splits.find((split) => split.id === selectedSplitId && split.participantIds.includes(currentMemberId));
  const summary = authorizedSplits.reduce((totals, split) => {
    const balance = getSplitBalance(split, currentMemberId);
    return { receivable: totals.receivable + Math.max(balance, 0), payable: totals.payable + Math.max(-balance, 0), open: totals.open + (getSplitSettlementStatus(split) === "settled" ? 0 : 1), settled: totals.settled + (getSplitSettlementStatus(split) === "settled" ? 1 : 0) };
  }, { receivable: 0, payable: 0, open: 0, settled: 0 });
  const canMutate = currentRole !== "Viewer";

  return <><PageIntro eyebrow="Phase 2 · Shared expenses" title="Expense splits" description="Track shared costs, exact participant shares, and reimbursements without adding settlements as duplicate expenses.">{canMutate && <button className="primary-button" onClick={() => setShowCreate(true)}><Icon name="plus" size={17} /> Create split</button>}</PageIntro>{currentRole === "Viewer" && <div className="split-readonly-note"><Icon name="lock" size={14} /><span>Read-only access. You can see shared expenses only when you are an authorized participant.</span></div>}<div className="stats-strip split-stats"><div><span>You receive</span><strong className="income-amount">{formatPaise(summary.receivable)}</strong><small>Outstanding across authorized splits</small></div><div><span>You owe</span><strong className="negative-text">{formatPaise(summary.payable)}</strong><small>Reimbursements still due</small></div><div><span>Open splits</span><strong>{summary.open}</strong><small>{summary.settled} settled record{summary.settled === 1 ? "" : "s"}</small></div><div><span>Access scope</span><strong>Participant only</strong><small>{authorizedSplits.length} authorized expense record{authorizedSplits.length === 1 ? "" : "s"}</small></div></div><div className="split-layout"><section className="card split-list-panel"><div className="split-section-heading"><div><span className="eyebrow">Shared expense register</span><h2>Recent splits</h2><p>Balances are calculated in exact paise and rounded deterministically.</p></div><label className="search-field split-search"><Icon name="search" size={17} /><span className="sr-only">Search shared expenses</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search expenses" /></label></div><div className="split-toolbar"><div className="split-tabs" role="tablist" aria-label="Expense split filters"><button className={filter === "all" ? "selected" : ""} onClick={() => setFilter("all")}>All <span>{authorizedSplits.length}</span></button><button className={filter === "open" ? "selected" : ""} onClick={() => setFilter("open")}>Needs settlement <span>{summary.open}</span></button><button className={filter === "settled" ? "selected" : ""} onClick={() => setFilter("settled")}>Settled <span>{summary.settled}</span></button></div></div>{visibleSplits.length ? <div className="split-card-list">{visibleSplits.map((split) => <SplitCard key={split.id} split={split} members={members} currentMemberId={currentMemberId} onOpen={() => setSelectedSplitId(split.id)} />)}</div> : <div className="empty-state split-empty"><Icon name="split" size={22} /><strong>{authorizedSplits.length ? "No splits match" : "No authorized shared expenses"}</strong><span>{authorizedSplits.length ? "Try another search or filter." : "You will only see shared expenses where you are an explicit participant."}</span></div>}</section><aside className="split-side-column"><section className="card split-balance-card"><CardHeading title="Your balance" subtitle="Across authorized participants" /><div className="split-balance-line"><span>Receivable</span><strong className="income-amount">{formatPaise(summary.receivable)}</strong></div><div className="split-balance-line"><span>Payable</span><strong className="negative-text">{formatPaise(summary.payable)}</strong></div><div className="split-balance-help"><Icon name="shield" size={14} /><span>Only participants can view shares, settlement history, and outstanding amounts.</span></div></section><section className="card split-rules-card"><CardHeading title="How splitting works" subtitle="Transparent and ledger-safe" /><div className="split-rule"><span className="split-rule-icon"><Icon name="receipt" size={15} /></span><div><strong>One expense, linked shares</strong><small>The payer records the total once; participant shares reconcile to that total.</small></div></div><div className="split-rule"><span className="split-rule-icon purple"><Icon name="check" size={15} /></span><div><strong>Settlements are not expenses</strong><small>Reimbursements reduce outstanding balances without inflating spending.</small></div></div><div className="split-rule"><span className="split-rule-icon amber"><Icon name="lock" size={15} /></span><div><strong>Access follows participation</strong><small>Unauthorized family members see neither split details nor aggregates.</small></div></div></section></aside></div>{selectedSplit && <SplitDetailModal split={selectedSplit} members={members} currentMemberId={currentMemberId} currentRole={currentRole} onClose={() => setSelectedSplitId(null)} onSettle={(draft) => { onSettle(selectedSplit.id, draft); announce("Reimbursement recorded; no second expense was added"); }} />}{showCreate && <CreateSplitModal members={members} currentMemberId={currentMemberId} onClose={() => setShowCreate(false)} onCreate={(draft) => { onCreate(draft); setShowCreate(false); announce("Shared expense split created"); }} />}</>;
}

function SplitCard({ split, members, currentMemberId, onOpen }: { split: ExpenseSplit; members: WorkspaceMember[]; currentMemberId: string; onOpen: () => void }) {
  const status = getSplitSettlementStatus(split);
  const balance = getSplitBalance(split, currentMemberId);
  const participantNames = split.participantIds.map((participantId) => getMemberName(members, participantId));
  return <button className="split-card" onClick={onOpen} aria-label={`Open ${split.expense} shared expense`}><div className="split-card-icon"><Icon name="receipt" size={17} /></div><div className="split-card-copy"><strong>{split.expense}</strong><span>{formatDate(split.date)} · Paid by {getMemberName(members, split.payerId)}</span><small>{participantNames.slice(0, 3).join(", ")}{participantNames.length > 3 ? ` +${participantNames.length - 3}` : ""}</small></div><div className="split-card-total"><strong>{formatPaise(split.amountPaise)}</strong><span>{methodLabel(split.method)}</span></div><div className={cn("split-status", status)}>{statusLabel(status)}</div><div className={cn("split-card-balance", balance > 0 ? "receive" : balance < 0 ? "owe" : "settled")}>{balance > 0 ? "You receive " : balance < 0 ? "You owe " : "Settled · "}{formatPaise(Math.abs(balance))}</div><Icon name="chevronRight" size={16} /></button>;
}

function SplitDetailModal({ split, members, currentMemberId, currentRole, onClose, onSettle }: { split: ExpenseSplit; members: WorkspaceMember[]; currentMemberId: string; currentRole: UserRole; onClose: () => void; onSettle: (draft: SplitSettlementDraft) => void }) {
  const [showSettlement, setShowSettlement] = useState(false);
  const status = getSplitSettlementStatus(split);
  const canMutate = currentRole !== "Viewer";
  const canRecordForAnyParticipant = currentRole === "Admin" || currentMemberId === split.payerId;
  const eligibleSettlementIds = split.participantIds.filter((participantId) => participantId !== split.payerId && getParticipantOutstanding(split, participantId) > 0 && (canRecordForAnyParticipant || participantId === currentMemberId));
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal split-detail-modal" role="dialog" aria-modal="true" aria-labelledby="split-detail-title"><div className="modal-header"><div><span className="eyebrow">Shared expense detail</span><h2 id="split-detail-title">{split.expense}</h2></div><button className="close-button" onClick={onClose} aria-label="Close split detail"><Icon name="close" size={19} /></button></div><div className="split-detail-hero"><span className="split-detail-icon"><Icon name="split" size={22} /></span><div><strong>{formatPaise(split.amountPaise)}</strong><small>{formatDate(split.date)} · {methodLabel(split.method)} allocation</small></div><span className={cn("split-status", status)}>{statusLabel(status)}</span></div><div className="split-detail-grid"><div><span>Payer</span><strong>{getMemberName(members, split.payerId)}</strong></div><div><span>Participants</span><strong>{split.participantIds.length}</strong></div><div><span>Settled</span><strong>{formatPaise(split.amountPaise - getSplitOutstanding(split))}</strong></div></div><section className="split-shares-section"><CardHeading title="Participant shares" subtitle="Exact amounts in paise after deterministic allocation" /><div className="split-share-table"><div className="split-share-head"><span>Participant</span><span>Share</span><span>Settled</span><span>Outstanding</span></div>{split.shares.map((share) => <ShareRow key={share.participantId} share={share} split={split} members={members} />)}</div></section>{split.notes && <div className="split-detail-note"><Icon name="book" size={14} /><span>{split.notes}</span></div>}{showSettlement && <SettlementForm split={split} members={members} currentMemberId={currentMemberId} currentRole={currentRole} onCancel={() => setShowSettlement(false)} onSave={(draft) => { onSettle(draft); setShowSettlement(false); }} />}{canMutate && <div className="modal-actions split-detail-actions">{eligibleSettlementIds.length ? <button className="primary-button" onClick={() => setShowSettlement((value) => !value)}><Icon name="arrowRight" size={15} /> {showSettlement ? "Hide reimbursement" : "Record reimbursement"}</button> : <span className="split-no-settlement"><Icon name="check" size={14} /> No outstanding reimbursement from your access scope</span>}<button className="outline-button" onClick={() => window.print()}>Print summary</button></div>}{!canMutate && <div className="split-readonly-note"><Icon name="lock" size={14} /><span>Viewer access is read-only. Reimbursements must be recorded by an authorized member.</span></div>}<div className="split-settlement-history"><CardHeading title="Settlement history" subtitle={`${split.settlements.length} recorded reimbursement${split.settlements.length === 1 ? "" : "s"}`} />{split.settlements.length ? split.settlements.map((settlement) => <div className="split-settlement-row" key={settlement.id}><span className="settlement-icon"><Icon name="arrowRight" size={14} /></span><div><strong>{getMemberName(members, settlement.fromParticipantId)} → {getMemberName(members, settlement.toParticipantId)}</strong><small>{formatDate(settlement.date)}{settlement.notes ? ` · ${settlement.notes}` : ""}</small></div><strong>{formatPaise(settlement.amountPaise)}</strong></div>) : <p className="split-empty-history">No reimbursements recorded yet.</p>}</div></section></div>;
}

function ShareRow({ share, split, members }: { share: ExpenseSplit["shares"][number]; split: ExpenseSplit; members: WorkspaceMember[] }) {
  const settled = split.settlements.reduce((total, settlement) => settlement.fromParticipantId === share.participantId ? total + settlement.amountPaise : total, 0);
  const outstanding = Math.max(0, share.amountPaise - settled);
  return <div className="split-share-row"><span><strong>{getMemberName(members, share.participantId)}{share.participantId === split.payerId && <em>Payer</em>}</strong><small>{share.percentageBasisPoints !== undefined ? `${(share.percentageBasisPoints / 100).toFixed(2)}% allocation` : "Exact paise share"}</small></span><strong>{formatPaise(share.amountPaise)}</strong><span>{share.participantId === split.payerId ? "—" : formatPaise(settled)}</span><strong className={outstanding ? "negative-text" : "income-amount"}>{share.participantId === split.payerId ? "—" : formatPaise(outstanding)}</strong></div>;
}

function SettlementForm({ split, members, currentMemberId, currentRole, onCancel, onSave }: { split: ExpenseSplit; members: WorkspaceMember[]; currentMemberId: string; currentRole: UserRole; onCancel: () => void; onSave: (draft: SplitSettlementDraft) => void }) {
  const canRecordForAnyParticipant = currentRole === "Admin" || currentMemberId === split.payerId;
  const eligibleIds = split.participantIds.filter((participantId) => participantId !== split.payerId && getParticipantOutstanding(split, participantId) > 0 && (canRecordForAnyParticipant || participantId === currentMemberId));
  const [fromParticipantId, setFromParticipantId] = useState(eligibleIds[0] || currentMemberId);
  const [amount, setAmount] = useState(eligibleIds[0] ? (getParticipantOutstanding(split, eligibleIds[0]) / 100).toFixed(2) : "");
  const [date, setDate] = useState(todayKey());
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const outstanding = getParticipantOutstanding(split, fromParticipantId);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const amountPaise = parsePaise(amount);
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) return setError("Enter a positive reimbursement amount.");
    if (amountPaise > outstanding) return setError(`Amount cannot exceed ${formatPaise(outstanding)} outstanding.`);
    onSave({ fromParticipantId, amountPaise, date, notes: notes.trim() || undefined });
  };
  return <div className="split-settlement-form"><div className="split-inline-heading"><div><strong>Record reimbursement</strong><small>This reduces the selected participant's outstanding share and creates no expense transaction.</small></div><button type="button" className="close-button" onClick={onCancel} aria-label="Close reimbursement form"><Icon name="close" size={15} /></button></div>{eligibleIds.length ? <form onSubmit={submit}><div className="form-grid"><label className="transaction-form-field">From<div className="select-wrap"><select value={fromParticipantId} onChange={(event) => { setFromParticipantId(event.target.value); setAmount(""); setError(""); }}>{eligibleIds.map((id) => <option key={id} value={id}>{getMemberName(members, id)} · owes {formatPaise(getParticipantOutstanding(split, id))}</option>)}</select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Amount<input inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0.00" /></label><label className="transaction-form-field">Payment date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label className="transaction-form-field">Note<input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional reference" /></label></div>{error && <div className="form-error" role="alert"><Icon name="warning" size={14} />{error}</div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">Save reimbursement</button></div></form> : <div className="split-empty-history">No participant with an outstanding reimbursement is in your access scope.</div>}</div>;
}

function CreateSplitModal({ members, currentMemberId, onClose, onCreate }: { members: WorkspaceMember[]; currentMemberId: string; onClose: () => void; onCreate: (draft: ExpenseSplitDraft) => void }) {
  const activeMembers = members.filter((member) => member.status === "active");
  const [expense, setExpense] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayKey());
  const [payerId, setPayerId] = useState(currentMemberId);
  const [participantIds, setParticipantIds] = useState<string[]>([currentMemberId, activeMembers.find((member) => member.id !== currentMemberId)?.id || ""].filter(Boolean));
  const [method, setMethod] = useState<SplitMethod>("equal");
  const [allocationValues, setAllocationValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const amountPaise = parsePaise(amount);
  const allocationInputs = participantIds.map((participantId) => method === "percentage" ? { participantId, percentageBasisPoints: parseBasisPoints(allocationValues[participantId] || "") } : method === "exact" ? { participantId, amountPaise: parsePaise(allocationValues[participantId] || "") } : { participantId });
  const preview = useMemo(() => {
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || participantIds.length < 2) return { shares: [], error: "" };
    try { return { shares: allocateShares(amountPaise, method, participantIds, allocationInputs), error: "" }; } catch (previewError) { return { shares: [], error: previewError instanceof Error ? previewError.message : "Complete the allocation." }; }
  }, [amountPaise, method, participantIds, allocationValues]);
  const toggleParticipant = (participantId: string) => {
    if (participantId === payerId) return;
    setParticipantIds((current) => current.includes(participantId) ? current.filter((id) => id !== participantId) : [...current, participantId]);
    setAllocationValues((current) => ({ ...current, [participantId]: current[participantId] || (method === "percentage" ? "0.00" : "0.00") }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      onCreate({ expense, amountPaise, date, payerId, participantIds, method, allocations: allocationInputs, visibility: "shared", notes });
    } catch (createError) { setError(createError instanceof Error ? createError.message : "Review the split details."); }
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal split-form-modal" role="dialog" aria-modal="true" aria-labelledby="create-split-title"><div className="modal-header"><div><span className="eyebrow">Shared expense</span><h2 id="create-split-title">Create split</h2></div><button className="close-button" onClick={onClose} aria-label="Close split form"><Icon name="close" size={19} /></button></div><form className="split-form" onSubmit={submit}><label className="transaction-form-field">Expense<input value={expense} onChange={(event) => { setExpense(event.target.value); setError(""); }} placeholder="e.g. Weekend groceries" required /></label><div className="form-grid"><label className="transaction-form-field">Total amount<input inputMode="decimal" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0.00" required /></label><label className="transaction-form-field">Expense date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label></div><label className="transaction-form-field">Payer<div className="select-wrap"><select value={payerId} onChange={(event) => setPayerId(event.target.value)}>{participantIds.map((id) => <option key={id} value={id}>{getMemberName(members, id)}</option>)}</select><Icon name="chevron" size={14} /></div></label><div className="split-participants"><CardHeading title="Participants" subtitle="The payer must remain selected. Only these members can view details." />{activeMembers.map((member) => <label className={cn("split-participant-option", participantIds.includes(member.id) && "selected")} key={member.id}><input type="checkbox" checked={participantIds.includes(member.id)} disabled={member.id === payerId} onChange={() => toggleParticipant(member.id)} /><span className={cn("split-member-avatar", "split-avatar-" + member.tone)}>{member.initials}</span><span><strong>{member.name}</strong><small>{member.id === payerId ? "Payer · always included" : member.email}</small></span></label>)}</div><div className="split-method-picker"><CardHeading title="Allocation method" subtitle="Rounding remainder goes to the earliest participant ID for repeatable totals." /><div className="split-method-tabs">{(["equal", "percentage", "exact"] as SplitMethod[]).map((option) => <button type="button" key={option} className={method === option ? "selected" : ""} onClick={() => setMethod(option)}>{methodLabel(option)}</button>)}</div>{method !== "equal" && <div className="split-allocation-editor">{participantIds.map((participantId) => <label className="transaction-form-field" key={participantId}>{getMemberName(members, participantId)}<div className="split-input-suffix"><input inputMode="decimal" value={allocationValues[participantId] || ""} onChange={(event) => setAllocationValues((current) => ({ ...current, [participantId]: event.target.value }))} placeholder={method === "percentage" ? "0.00" : "0.00"} /><em>{method === "percentage" ? "%" : "₹"}</em></div></label>)}</div>}<div className="split-preview">{preview.shares.length ? <>{preview.shares.map((share) => <div key={share.participantId}><span>{getMemberName(members, share.participantId)}</span><strong>{formatPaise(share.amountPaise)}</strong></div>)}<b>Total · {formatPaise(preview.shares.reduce((total, share) => total + share.amountPaise, 0))}</b></> : <span>{preview.error || "Enter an amount and choose participants to preview shares."}</span>}</div></div><label className="transaction-form-field">Note<input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Optional context" /></label><div className="split-form-note"><Icon name="shield" size={14} /><span>Shared expense details are restricted to the selected participant IDs. Reimbursements will remain split history, not ledger expenses.</span></div>{error && <div className="form-error" role="alert"><Icon name="warning" size={14} />{error}</div>}<div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><Icon name="check" size={15} /> Save split</button></div></form></section></div>;
}

function getSplitOutstanding(split: ExpenseSplit) {
  return split.participantIds.reduce((total, participantId) => total + getParticipantOutstanding(split, participantId), 0);
}

function getMemberName(members: WorkspaceMember[], memberId: string) {
  return members.find((member) => member.id === memberId)?.name || "Authorized participant";
}

function methodLabel(method: SplitMethod) {
  return method === "percentage" ? "Percentage" : method === "exact" ? "Exact amounts" : "Equal shares";
}

function statusLabel(status: ReturnType<typeof getSplitSettlementStatus>) {
  return status === "settled" ? "Settled" : status === "partial" ? "Partially settled" : "Needs settlement";
}

function parsePaise(value: string) {
  const normalized = value.trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN;
  const [whole, fraction = ""] = normalized.split(".");
  const paise = Number(`${whole}${fraction.padEnd(2, "0")}`);
  return Number.isSafeInteger(paise) ? paise : NaN;
}

function parseBasisPoints(value: string) {
  const normalized = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return NaN;
  const [whole, fraction = ""] = normalized.split(".");
  const basisPoints = Number(`${whole}${fraction.padEnd(2, "0")}`);
  return Number.isSafeInteger(basisPoints) ? basisPoints : NaN;
}

function formatPaise(paise: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100);
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function todayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
