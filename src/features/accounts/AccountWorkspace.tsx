import React, { useMemo, useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import AccountFormModal from "./AccountFormModal.tsx";
import AccountTransferModal from "./AccountTransferModal.tsx";
import { cn } from "../../utils/classNames.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import type { Account, AccountDraft, AccountTransferDraft, Transaction } from "../../types/finance.ts";

type AccountWorkspaceProps = {
  accounts: Account[];
  transactions: Transaction[];
  onSaveAccount: (draft: AccountDraft, existingId?: string) => void;
  onArchive: (account: Account) => void;
  onReconcile: (account: Account, statementBalance: number) => void;
  onTransfer: (draft: AccountTransferDraft) => void;
  announce: (message: string) => void;
  canMutate: boolean;
  canViewPrivate: boolean;
};

const accountTypeLabels = { cash: "Cash", bank: "Bank account", joint: "Joint account", wallet: "Wallet", credit_card: "Credit card" };

function transactionAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}

function accountIcon(type: Account["type"]) {
  if (type === "credit_card") return "card";
  if (type === "joint") return "users";
  return "wallet";
}

function calculateAccountBalance(account: Account, transactions: Transaction[], canViewPrivate: boolean) {
  return transactions.reduce((balance, transaction) => {
    if (!canViewPrivate && transaction.visibility === "private") return balance;
    if (transaction.account !== account.name) return balance;
    const amount = transactionAmount(transaction.amount);
    if (account.type !== "credit_card") return balance + amount;
    if (transaction.type === "expense") return balance + Math.abs(amount);
    if (transaction.type === "refund") return balance - Math.abs(amount);
    if (transaction.type === "transfer") return balance + (amount > 0 ? -Math.abs(amount) : Math.abs(amount));
    return balance - amount;
  }, account.openingBalance);
}

function reconciliationState(account: Account, balance: number) {
  if (account.reconciledBalance === undefined) return { label: "Needs reconciliation", tone: "review" };
  return Math.abs(account.reconciledBalance - balance) < 0.01 ? { label: "Reconciled", tone: "good" } : { label: "Difference found", tone: "review" };
}

function AccountWorkspace({ accounts, transactions, onSaveAccount, onArchive, onReconcile, onTransfer, announce, canMutate, canViewPrivate }: AccountWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All account types");
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);

  const balances = useMemo(() => Object.fromEntries(accounts.map((account) => [account.name, calculateAccountBalance(account, transactions, canViewPrivate)])), [accounts, transactions, canViewPrivate]);
  const accountOptions = useMemo(() => accounts.filter((account) => !account.archived && (canViewPrivate || account.visibility !== "private")), [accounts, canViewPrivate]);
  const visibleAccounts = accounts.filter((account) => {
    if (!canViewPrivate && account.visibility === "private") return false;
    if (!showArchived && account.archived) return false;
    if (typeFilter !== "All account types" && accountTypeLabels[account.type] !== typeFilter) return false;
    const normalizedQuery = query.trim().toLowerCase();
    return !normalizedQuery || [account.name, account.owner, accountTypeLabels[account.type], account.lastFour].filter(Boolean).join(" ").toLowerCase().includes(normalizedQuery);
  });
  const activeAccounts = accounts.filter((account) => !account.archived && (canViewPrivate || account.visibility !== "private"));
  const totalAssets = activeAccounts.filter((account) => account.type !== "credit_card").reduce((total, account) => total + Math.max(0, balances[account.name] || 0), 0);
  const totalDebt = activeAccounts.filter((account) => account.type === "credit_card").reduce((total, account) => total + Math.max(0, balances[account.name] || 0), 0);
  const needingReview = activeAccounts.filter((account) => reconciliationState(account, balances[account.name] || 0).tone === "review").length;
  const selectedAccount = selectedId ? accounts.find((account) => account.id === selectedId) || null : null;

  const saveAccount = (draft: AccountDraft) => {
    onSaveAccount(draft, editingAccount?.id);
    setShowForm(false);
    setEditingAccount(null);
  };
  const openCreate = () => { setEditingAccount(null); setShowForm(true); };
  const openEdit = (account: Account) => { setSelectedId(null); setEditingAccount(account); setShowForm(true); };

  return <><PageIntro eyebrow="Your money, accounted for" title="Accounts & wallets" description="Keep manual account records aligned with the authorized transaction ledger. No bank credentials required.">{canMutate && <button className="outline-button" onClick={() => setShowTransfer(true)} disabled={accountOptions.length < 2}><Icon name="split" size={16} /> Transfer</button>}{canMutate && <button className="primary-button" onClick={openCreate}><Icon name="plus" size={17} /> Add account</button>}</PageIntro><div className="stats-strip account-stats"><div><span>Total assets</span><strong>{formatCurrency(totalAssets)}</strong><small>Cash, bank, joint and wallet balances</small></div><div><span>Credit card debt</span><strong className="negative-text">{formatCurrency(totalDebt)}</strong><small>Outstanding liability balance</small></div><div><span>Active accounts</span><strong>{activeAccounts.length}</strong><small>{accounts.filter((account) => account.archived).length} archived record{accounts.filter((account) => account.archived).length === 1 ? "" : "s"}</small></div><div><span>Reconciliation</span><strong className={needingReview ? "negative-text" : "income-amount"}>{needingReview ? needingReview + " to review" : "All clear"}</strong><small>Ledger checks for visible accounts</small></div></div><section className="card accounts-panel"><div className="accounts-toolbar"><label className="search-field account-search"><Icon name="search" size={17} /><span className="sr-only">Search accounts</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search accounts or owners" /></label><div className="accounts-filters"><label className="filter-select">Type<select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option>All account types</option>{Object.values(accountTypeLabels).map((label) => <option key={label}>{label}</option>)}</select></label><label className="archive-toggle"><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> Show archived</label></div></div>{visibleAccounts.length ? <div className="account-card-grid">{visibleAccounts.map((account) => <AccountCard key={account.id} account={account} balance={balances[account.name] || 0} onOpen={() => setSelectedId(account.id)} />)}</div> : <div className="empty-state account-empty"><Icon name="wallet" size={22} /><strong>No accounts match these filters</strong><span>Clear the filters or add a manual account record.</span></div>}</section>{selectedAccount && <AccountDetailModal account={selectedAccount} balance={balances[selectedAccount.name] || 0} transactions={transactions.filter((transaction) => transaction.account === selectedAccount.name && (canViewPrivate || transaction.visibility !== "private"))} canMutate={canMutate} onClose={() => setSelectedId(null)} onEdit={() => openEdit(selectedAccount)} onArchive={() => { onArchive(selectedAccount); setSelectedId(null); }} onReconcile={(statementBalance) => onReconcile(selectedAccount, statementBalance)} announce={announce} />}{showForm && <AccountFormModal initialAccount={editingAccount} onClose={() => { setShowForm(false); setEditingAccount(null); }} onSave={saveAccount} />}{showTransfer && <AccountTransferModal accounts={accountOptions} balances={balances} onClose={() => setShowTransfer(false)} onTransfer={(draft) => { onTransfer(draft); setShowTransfer(false); }} />}</>;
}

function AccountCard({ account, balance, onOpen }: { account: Account; balance: number; onOpen: () => void }) {
  const reconciliation = reconciliationState(account, balance);
  return <article className={cn("account-card", account.archived && "account-card-archived")} role="button" tabIndex={0} onClick={onOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }}><div className="account-card-top"><span className={cn("account-icon", "account-icon-" + account.type)}><Icon name={accountIcon(account.type)} size={18} /></span><span className="account-kind">{accountTypeLabels[account.type]}</span>{account.archived && <span className="archived-label">Archived</span>}</div><h2>{account.name}</h2><p>{account.owner} · {account.visibility === "private" ? "Private" : "Shared"}</p><strong className="account-balance">{formatCurrency(balance)}</strong><span className="account-balance-label">{account.type === "credit_card" ? "Outstanding balance" : "Current balance"}</span><div className="account-card-footer"><span className={cn("reconcile-pill", reconciliation.tone)}><i />{reconciliation.label}</span><span className="masked-id">{account.lastFour ? "•••• " + account.lastFour : account.currency}</span></div></article>;
}

function AccountDetailModal({ account, balance, transactions, canMutate, onClose, onEdit, onArchive, onReconcile, announce }: { account: Account; balance: number; transactions: Transaction[]; canMutate: boolean; onClose: () => void; onEdit: () => void; onArchive: () => void; onReconcile: (balance: number) => void; announce: (message: string) => void }) {
  const [showReconcile, setShowReconcile] = useState(false);
  const [statementBalance, setStatementBalance] = useState(String(account.reconciledBalance ?? balance));
  const [error, setError] = useState("");
  const reconciliation = reconciliationState(account, balance);
  const difference = account.reconciledBalance === undefined ? null : balance - account.reconciledBalance;
  const submitReconciliation = (event: React.FormEvent) => {
    event.preventDefault();
    const numericBalance = Number(statementBalance);
    if (!Number.isFinite(numericBalance) || numericBalance < 0) return setError("Enter a valid statement balance.");
    onReconcile(numericBalance);
    setShowReconcile(false);
    setError("");
    announce(Math.abs(numericBalance - balance) < 0.01 ? "Account reconciled" : "Difference saved for review");
  };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal account-detail-modal" role="dialog" aria-modal="true" aria-labelledby="account-detail-title"><div className="modal-header"><div><span className="eyebrow">{account.archived ? "Archived account" : "Account detail"}</span><h2 id="account-detail-title">{account.name}</h2></div><button className="close-button" onClick={onClose} aria-label="Close account detail"><Icon name="close" size={19} /></button></div><div className="account-detail-balance"><div><span>{account.type === "credit_card" ? "Outstanding balance" : "Current balance"}</span><strong>{formatCurrency(balance)}</strong><small>Calculated from opening balance and linked ledger records</small></div><span className={cn("reconcile-pill", reconciliation.tone)}><i />{reconciliation.label}</span></div><div className="detail-grid account-detail-grid"><div><span>Account type</span><strong>{accountTypeLabels[account.type]}</strong></div><div><span>Owner</span><strong>{account.owner}</strong></div><div><span>Opening balance</span><strong>{formatCurrency(account.openingBalance)}</strong></div><div><span>Opening date</span><strong>{account.openingDate}</strong></div><div><span>Currency</span><strong>{account.currency}</strong></div><div><span>Identifier</span><strong>{account.lastFour ? "•••• " + account.lastFour : "Not provided"}</strong></div></div><section className="reconciliation-panel"><CardHeading title="Reconciliation" subtitle="Compare your statement to the ledger" action={canMutate ? <button className="text-button" onClick={() => setShowReconcile(!showReconcile)}>{showReconcile ? "Close" : "Reconcile balance"}</button> : undefined} />{account.reconciledBalance !== undefined && <div className="reconciliation-values"><div><span>Statement balance</span><strong>{formatCurrency(account.reconciledBalance)}</strong></div><div><span>Difference</span><strong className={Math.abs(difference || 0) < 0.01 ? "income-amount" : "negative-text"}>{formatCurrency(difference || 0)}</strong></div><small>Last checked {account.lastReconciledAt || "just now"}</small></div>}{showReconcile && <form className="reconcile-form" onSubmit={submitReconciliation}>{error && <div className="auth-message auth-error" role="alert">{error}</div>}<label className="transaction-form-field">Statement balance<div className="input-prefix"><span>₹</span><input type="number" min="0" step="0.01" value={statementBalance} onChange={(event) => setStatementBalance(event.target.value)} /></div></label><button className="primary-button" type="submit">Save reconciliation</button></form>}</section><section className="account-history"><CardHeading title="Transaction history" subtitle={transactions.length + " linked ledger record" + (transactions.length === 1 ? "" : "s")} />{transactions.length ? transactions.slice(0, 8).map((transaction, index) => <div className="account-history-row" key={transaction.id || transaction.merchant + index}><span className={cn("transaction-icon", "icon-" + transaction.color)}><Icon name={transaction.type === "transfer" ? "split" : transaction.icon} size={14} /></span><span><strong>{transaction.merchant}</strong><small>{transaction.date} · {transaction.type === "transfer" ? "Transfer" : transaction.category}</small></span><strong className={cn(transaction.amount.startsWith("+") && "income-amount", transaction.type === "transfer" && "transfer-amount")}>{transaction.amount}</strong></div>) : <p className="account-history-empty">No ledger records are linked to this account yet.</p>}</section><div className="modal-actions account-detail-actions">{canMutate && <><button className="outline-button" onClick={onEdit}><Icon name="edit" size={15} /> Edit account</button><button className="outline-button danger-button" onClick={onArchive}><Icon name={account.archived ? "refresh" : "trash"} size={15} /> {account.archived ? "Restore account" : "Archive account"}</button></>}{!canMutate && <span className="account-readonly-note"><Icon name="lock" size={14} /> Read-only access</span>}</div></section></div>;
}

export default AccountWorkspace;
