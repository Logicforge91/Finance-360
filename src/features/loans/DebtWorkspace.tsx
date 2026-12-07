import { useMemo, useState, type FormEvent } from "react";
import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import type { Account, Loan, LoanDraft, LoanPayment, LoanPaymentDraft, LoanType } from "../../types/finance.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import { cn } from "../../utils/classNames.ts";
import { todayDateKey } from "../../utils/date.ts";
import { loanDueState, loanMetrics } from "./loanService.ts";
import DebtPayoffSimulator from "./DebtPayoffSimulator.tsx";

type DebtWorkspaceProps = {
  loans: Loan[];
  accounts: Account[];
  onSaveLoan: (draft: LoanDraft, existingId?: string) => void;
  onPayment: (loanId: string, draft: LoanPaymentDraft) => void;
  onCorrectPayment: (loanId: string, paymentId: string, draft: LoanPaymentDraft) => void;
  announce: (message: string) => void;
  canMutate: boolean;
  canViewPrivate: boolean;
};

export default function DebtWorkspace({ loans, accounts, onSaveLoan, onPayment, onCorrectPayment, announce, canMutate, canViewPrivate }: DebtWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);
  const [showForm, setShowForm] = useState(false);
  const visibleLoans = loans.filter((loan) => {
    if (!canViewPrivate && loan.visibility === "private") return false;
    return !query.trim() || [loan.lender, loan.loanType, loan.owner].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });
  const activeLoans = visibleLoans.filter((loan) => loanDueState(loan).tone !== "closed");
  const overview = activeLoans.reduce((total, loan) => {
    const metrics = loanMetrics(loan);
    return { principal: total.principal + metrics.outstandingPrincipal, emi: total.emi + loan.emi, overdue: total.overdue + (loanDueState(loan).overdue ? 1 : 0) };
  }, { principal: 0, emi: 0, overdue: 0 });
  const selectedLoan = selectedId ? loans.find((loan) => loan.id === selectedId) || null : null;
  const accountOptions = useMemo(() => accounts.filter((account) => !account.archived && (canViewPrivate || account.visibility !== "private")), [accounts, canViewPrivate]);
  const openCreate = () => { setEditingLoan(null); setShowForm(true); };
  const openEdit = (loan: Loan) => { setSelectedId(null); setEditingLoan(loan); setShowForm(true); };

  return <><PageIntro eyebrow="Borrow with clarity" title="Loans & EMI" description="Track principal, interest, repayment history, and the next action for every family loan.">{canMutate && <button className="primary-button" onClick={openCreate}><Icon name="plus" size={17} /> Add loan</button>}</PageIntro><div className="stats-strip loan-stats"><div><span>Outstanding principal</span><strong>{formatCurrency(overview.principal)}</strong><small>{activeLoans.length} active loan{activeLoans.length === 1 ? "" : "s"}</small></div><div><span>Monthly EMI</span><strong>{formatCurrency(overview.emi)}</strong><small>Scheduled repayments</small></div><div><span>Next due date</span><strong>{formatNextDue(activeLoans)}</strong><small>Calculated from active loans</small></div><div><span>Payment attention</span><strong className={overview.overdue ? "negative-text" : "income-amount"}>{overview.overdue || "None"}</strong><small>{overview.overdue ? "Overdue payment" + (overview.overdue > 1 ? "s" : "") : "No overdue payments"}</small></div></div>{activeLoans.length > 0 && <DebtPayoffSimulator loans={activeLoans} />}<section className="loan-overview-section"><div className="loan-section-heading"><div><span className="eyebrow">Repayment plan</span><h2>Active and closed loans</h2><p>Schedule breakdowns are estimates until you record an actual repayment.</p></div><label className="search-field loan-search"><Icon name="search" size={17} /><span className="sr-only">Search loans</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search lender or loan type" /></label></div>{visibleLoans.length ? <div className="loan-card-grid">{visibleLoans.map((loan) => <LoanCard loan={loan} key={loan.id} onOpen={() => setSelectedId(loan.id)} />)}</div> : <section className="card empty-state"><Icon name="card" size={22} /><strong>No loans match this search</strong><span>Try another lender, owner, or loan type.</span></section>}</section>{selectedLoan && <LoanDetailModal loan={selectedLoan} accounts={accountOptions} canMutate={canMutate} onClose={() => setSelectedId(null)} onEdit={() => openEdit(selectedLoan)} onPayment={(draft) => { onPayment(selectedLoan.id, draft); announce("Actual loan repayment recorded"); }} onCorrectPayment={(paymentId, draft) => { onCorrectPayment(selectedLoan.id, paymentId, draft); announce("Loan repayment correction saved"); }} announce={announce} />}{showForm && <LoanFormModal initialLoan={editingLoan} onClose={() => { setShowForm(false); setEditingLoan(null); }} onSave={(draft) => { onSaveLoan(draft, editingLoan?.id); setShowForm(false); setEditingLoan(null); }} />}</>;
}

function LoanCard({ loan, onOpen }: { loan: Loan; onOpen: () => void }) {
  const metrics = loanMetrics(loan);
  const due = loanDueState(loan);
  return <article className="card loan-card" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }}><div className="loan-card-top"><span className="loan-icon"><Icon name={loan.loanType === "Home loan" ? "home" : loan.loanType === "Auto loan" ? "transport" : "card"} size={18} /></span><span className={cn("loan-status-label", due.tone)}>{due.label}</span></div><div className="loan-card-title"><div><h2>{loan.lender}</h2><p>{loan.loanType} · {loan.owner}</p></div><button className="text-button" onClick={(event) => { event.stopPropagation(); onOpen(); }}>Details <Icon name="arrowUpRight" size={14} /></button></div><div className="loan-card-values"><div><span>Outstanding</span><strong>{formatCurrency(metrics.outstandingPrincipal)}</strong></div><div><span>Monthly EMI</span><strong>{formatCurrency(loan.emi)}</strong></div><div><span>Rate</span><strong>{loan.interestRate.toFixed(2)}%</strong></div></div><div className="loan-progress-track"><i style={{ width: metrics.progress + "%" }} /></div><div className="loan-progress-copy"><strong>{Math.round(metrics.progress)}% principal repaid</strong><span>Due {formatDate(loan.dueDate)}</span></div>{due.overdue && <div className="loan-overdue-note"><Icon name="warning" size={13} /> Payment is overdue</div>}</article>;
}

function LoanDetailModal({ loan, accounts, canMutate, onClose, onEdit, onPayment, onCorrectPayment, announce }: { loan: Loan; accounts: Account[]; canMutate: boolean; onClose: () => void; onEdit: () => void; onPayment: (draft: LoanPaymentDraft) => void; onCorrectPayment: (paymentId: string, draft: LoanPaymentDraft) => void; announce: (message: string) => void }) {
  const metrics = loanMetrics(loan);
  const due = loanDueState(loan);
  const [paymentMode, setPaymentMode] = useState<"record" | "correct" | null>(null);
  const [correction, setCorrection] = useState<LoanPayment | null>(null);
  const estimate = { principal: metrics.estimatedPrincipal, interest: metrics.estimatedInterest };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal loan-detail-modal" role="dialog" aria-modal="true" aria-labelledby="loan-detail-title"><div className="modal-header"><div><span className="eyebrow">Loan detail</span><h2 id="loan-detail-title">{loan.lender}</h2></div><button className="close-button" onClick={onClose} aria-label="Close loan detail"><Icon name="close" size={19} /></button></div><div className="loan-detail-hero"><div className="loan-detail-icon"><Icon name={loan.loanType === "Home loan" ? "home" : loan.loanType === "Auto loan" ? "transport" : "card"} size={22} /></div><div><span className={cn("loan-status-label", due.tone)}>{due.label}</span><strong>{formatCurrency(metrics.outstandingPrincipal)}</strong><small>Outstanding principal · {loan.interestRate.toFixed(2)}% interest</small></div><div className="loan-detail-emi"><span>Monthly EMI</span><strong>{formatCurrency(loan.emi)}</strong><small>Due {formatDate(loan.dueDate)}</small></div></div><div className="loan-detail-grid"><DetailItem label="Original principal" value={formatCurrency(loan.principal)} /><DetailItem label="Principal repaid" value={formatCurrency(metrics.paidPrincipal)} /><DetailItem label="Interest paid" value={formatCurrency(metrics.paidInterest)} /><DetailItem label="Tenure" value={`${loan.tenureMonths} months`} /><DetailItem label="Start date" value={formatDate(loan.startDate)} /><DetailItem label="Owner / scope" value={loan.owner + " · " + (loan.visibility === "private" ? "Private" : "Shared")} /></div><section className="loan-estimate"><div><span className="eyebrow">Next repayment estimate</span><strong>{formatCurrency(loan.emi)}</strong><small>Calculated schedule · actual allocation can differ</small></div><div><span>Principal</span><strong>{formatCurrency(estimate.principal)}</strong></div><div><span>Interest</span><strong>{formatCurrency(estimate.interest)}</strong></div></section>{canMutate && <div className="loan-detail-actions"><button className="primary-button" onClick={() => { setCorrection(null); setPaymentMode("record"); }}><Icon name="plus" size={15} /> Record payment</button><button className="outline-button" onClick={onEdit}><Icon name="edit" size={15} /> Edit loan</button></div>}{paymentMode && <LoanPaymentForm loan={loan} accounts={accounts} initialPayment={correction} onCancel={() => { setPaymentMode(null); setCorrection(null); }} onSave={(draft) => { if (correction) onCorrectPayment(correction.id, draft); else onPayment(draft); setPaymentMode(null); setCorrection(null); }} />}{!canMutate && <div className="loan-readonly-note"><Icon name="lock" size={14} /> Read-only access. Loan payments are managed by authorized family members.</div>}<section className="loan-payment-history"><CardHeading title="Repayment history" subtitle={loan.payments.length + " actual record" + (loan.payments.length === 1 ? "" : "s")} />{loan.payments.length ? [...loan.payments].reverse().map((payment) => <PaymentRow key={payment.id} payment={payment} canMutate={canMutate} onCorrect={() => { setCorrection(payment); setPaymentMode("correct"); }} />) : <p className="linked-expenses-empty">No actual repayments recorded yet.</p>}</section><div className="loan-account-note"><Icon name="shield" size={15} /><span><strong>Ledger protection:</strong> recording a loan payment updates principal and interest here. It does not create a duplicate account transaction; record the bank movement separately if needed.</span></div><div className="modal-actions"><button className="outline-button" onClick={() => announce("Loan summary exported")}>Export summary</button></div></section></div>;
}

function PaymentRow({ payment, canMutate, onCorrect }: { payment: LoanPayment; canMutate: boolean; onCorrect: () => void }) {
  return <div className="loan-payment-row"><span className="loan-payment-icon"><Icon name={payment.corrected ? "edit" : "check"} size={14} /></span><div><strong>{formatDate(payment.date)}</strong><small>{payment.account} · Principal {formatCurrency(payment.principal)} · Interest {formatCurrency(payment.interest)}{payment.corrected ? " · Corrected" : ""}</small></div><strong>{formatCurrency(payment.amount)}</strong>{canMutate && <button className="text-button" onClick={onCorrect}>Correct</button>}</div>;
}

function LoanFormModal({ initialLoan, onClose, onSave }: { initialLoan: Loan | null; onClose: () => void; onSave: (draft: LoanDraft) => void }) {
  const [lender, setLender] = useState(initialLoan?.lender || "");
  const [loanType, setLoanType] = useState<LoanType>(initialLoan?.loanType || "Personal loan");
  const [principal, setPrincipal] = useState(initialLoan ? String(initialLoan.principal) : "");
  const [interestRate, setInterestRate] = useState(initialLoan ? String(initialLoan.interestRate) : "");
  const [tenureMonths, setTenureMonths] = useState(initialLoan ? String(initialLoan.tenureMonths) : "");
  const [startDate, setStartDate] = useState(initialLoan?.startDate || todayDateKey());
  const [emi, setEmi] = useState(initialLoan ? String(initialLoan.emi) : "");
  const [dueDate, setDueDate] = useState(initialLoan?.dueDate || todayDateKey());
  const [owner, setOwner] = useState(initialLoan?.owner || "Family");
  const [visibility, setVisibility] = useState<"private" | "shared">(initialLoan?.visibility || "shared");
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const values = { principal: Number(principal), interestRate: Number(interestRate), tenureMonths: Number(tenureMonths), emi: Number(emi) };
    if (!lender.trim() || Object.values(values).some((value) => !Number.isFinite(value) || value <= 0) || !startDate || !dueDate) { setError("Enter lender, valid loan amounts, rate, tenure, and dates."); return; }
    onSave({ lender: lender.trim(), loanType, ...values, startDate, dueDate, owner, visibility, status: initialLoan?.status || "active" });
  };
  return <div className="modal-backdrop"><section className="modal loan-form-modal" role="dialog" aria-modal="true" aria-labelledby="loan-form-title"><div className="modal-header"><div><span className="eyebrow">{initialLoan ? "Update loan" : "New liability"}</span><h2 id="loan-form-title">{initialLoan ? "Edit loan details" : "Add loan"}</h2></div><button className="close-button" onClick={onClose} aria-label="Close loan form"><Icon name="close" size={19} /></button></div><form className="loan-form" onSubmit={submit}><div className="form-grid"><Field label="Lender" value={lender} onChange={setLender} placeholder="e.g. Horizon Bank" /><SelectField label="Loan type" value={loanType} onChange={(value) => setLoanType(value as LoanType)} options={["Home loan", "Auto loan", "Education loan", "Personal loan", "Other"]} /><Field label="Principal" value={principal} onChange={setPrincipal} type="number" prefix="₹" /><Field label="Interest rate" value={interestRate} onChange={setInterestRate} type="number" suffix="%" /><Field label="Tenure" value={tenureMonths} onChange={setTenureMonths} type="number" suffix="months" /><Field label="Monthly EMI" value={emi} onChange={setEmi} type="number" prefix="₹" /><Field label="Start date" value={startDate} onChange={setStartDate} type="date" /><Field label="Next due date" value={dueDate} onChange={setDueDate} type="date" /><Field label="Owner" value={owner} onChange={setOwner} /><SelectField label="Visibility" value={visibility} onChange={(value) => setVisibility(value as "private" | "shared")} options={["shared", "private"]} /></div>{error && <div className="form-error" role="alert"><Icon name="warning" size={14} /> {error}</div>}<div className="loan-form-note"><Icon name="clock" size={14} /> Repayment schedules are estimates. Actual payment allocations can be corrected later.</div><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">{initialLoan ? "Save changes" : "Add loan"}</button></div></form></section></div>;
}

function LoanPaymentForm({ loan, accounts, initialPayment, onCancel, onSave }: { loan: Loan; accounts: Account[]; initialPayment: LoanPayment | null; onCancel: () => void; onSave: (draft: LoanPaymentDraft) => void }) {
  const [date, setDate] = useState(initialPayment?.date || todayDateKey());
  const [amount, setAmount] = useState(initialPayment ? String(initialPayment.amount) : String(loan.emi));
  const [principal, setPrincipal] = useState(initialPayment ? String(initialPayment.principal) : String(loanMetrics(loan).estimatedPrincipal));
  const [interest, setInterest] = useState(initialPayment ? String(initialPayment.interest) : String(loanMetrics(loan).estimatedInterest));
  const [account, setAccount] = useState(initialPayment?.account || accounts[0]?.name || "");
  const [notes, setNotes] = useState(initialPayment?.notes || "");
  const [error, setError] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const values = { amount: Number(amount), principal: Number(principal), interest: Number(interest) };
    if (!date || !account || values.amount <= 0 || values.principal < 0 || values.interest < 0 || Math.abs(values.principal + values.interest - values.amount) > 0.01) { setError("Payment amount must equal principal plus interest. Use positive amounts."); return; }
    const currentPrincipal = loanMetrics(loan).outstandingPrincipal + (initialPayment?.principal || 0);
    if (values.principal > currentPrincipal + 0.01) { setError("Principal allocation cannot exceed the remaining principal."); return; }
    onSave({ date, amount: values.amount, principal: values.principal, interest: values.interest, account, notes: notes.trim() || undefined });
  };
  return <div className="loan-payment-form"><div className="loan-payment-form-heading"><div><strong>{initialPayment ? "Correct actual repayment" : "Record actual repayment"}</strong><small>{initialPayment ? "Update the principal and interest allocation." : "Calculated schedule values are only estimates."}</small></div><button className="close-button" type="button" onClick={onCancel} aria-label="Close payment form"><Icon name="close" size={16} /></button></div><form onSubmit={submit}><div className="form-grid"><Field label="Payment date" value={date} onChange={setDate} type="date" /><SelectField label="Account" value={account} onChange={setAccount} options={accounts.length ? accounts.map((item) => item.name) : ["No authorized accounts"]} /><Field label="Repayment amount" value={amount} onChange={setAmount} type="number" prefix="₹" /><Field label="Principal allocation" value={principal} onChange={setPrincipal} type="number" prefix="₹" /><Field label="Interest allocation" value={interest} onChange={setInterest} type="number" prefix="₹" /></div><Field label="Notes" value={notes} onChange={setNotes} placeholder="Optional correction note" />{error && <div className="form-error" role="alert"><Icon name="warning" size={14} /> {error}</div>}<div className="loan-payment-split"><span>Principal reduces outstanding debt</span><strong>{formatCurrency(Number(principal) || 0)}</strong><span>Interest is recorded separately</span><strong>{formatCurrency(Number(interest) || 0)}</strong></div><div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">{initialPayment ? "Save correction" : "Record repayment"}</button></div></form></div>;
}

function Field({ label, value, onChange, type = "text", prefix, suffix, placeholder }: { label: string; value: string; onChange: (value: string) => void; type?: string; prefix?: string; suffix?: string; placeholder?: string }) { return <label className="transaction-form-field">{label}<div className={cn(prefix && "input-prefix", suffix && "input-suffix")}>{prefix && <span>{prefix}</span>}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} min={type === "number" ? "0" : undefined} step={type === "number" ? "0.01" : undefined} />{suffix && <em>{suffix}</em>}</div></label>; }
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) { return <label className="transaction-form-field">{label}<div className="select-wrap"><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label>; }
function DetailItem({ label, value }: { label: string; value: string }) { return <div><span>{label}</span><strong>{value}</strong></div>; }
function formatDate(value: string) { const date = new Date(`${value}T00:00:00`); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date); }
function formatNextDue(loans: Loan[]) { const dates = loans.map((loan) => loan.dueDate).filter(Boolean).sort(); return dates[0] ? formatDate(dates[0]) : "—"; }
