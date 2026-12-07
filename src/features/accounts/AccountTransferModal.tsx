import { useState, type FormEvent } from "react";
import Icon from "../../components/ui/Icon.tsx";
import type { Account, AccountTransferDraft } from "../../types/finance.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import { todayDateKey } from "../../utils/date.ts";

type AccountTransferModalProps = {
  accounts: Account[];
  balances: Record<string, number>;
  onClose: () => void;
  onTransfer: (draft: AccountTransferDraft) => void;
};

function AccountTransferModal({ accounts, balances, onClose, onTransfer }: AccountTransferModalProps) {
  const [sourceAccount, setSourceAccount] = useState(accounts[0]?.name || "");
  const [destinationAccount, setDestinationAccount] = useState(accounts[1]?.name || accounts[0]?.name || "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayDateKey());
  const [description, setDescription] = useState("Account transfer");
  const [step, setStep] = useState<1 | 2>(1);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const numericAmount = Number(amount);
  const projectedBalance = (accountName: string, direction: "out" | "in") => {
    const account = accounts.find((record) => record.name === accountName);
    const current = balances[accountName] || 0;
    if (account?.type === "credit_card") return current + (direction === "out" ? numericAmount : -numericAmount);
    return current + (direction === "out" ? -numericAmount : numericAmount);
  };
  const validate = () => {
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return "Enter a positive transfer amount.";
    if (!sourceAccount || !destinationAccount || sourceAccount === destinationAccount) return "Source and destination accounts must be different.";
    if (!date) return "Choose a transfer date.";
    return "";
  };
  const continueToSummary = (event: FormEvent) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) return setError(validationError);
    setError("");
    setStep(2);
  };
  const confirmTransfer = () => {
    if (pending) return;
    setPending(true);
    window.setTimeout(() => onTransfer({ sourceAccount, destinationAccount, amount: numericAmount, date, description: description.trim() || "Account transfer" }), 220);
  };

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal account-transfer-modal" role="dialog" aria-modal="true" aria-labelledby="transfer-title"><div className="modal-header"><div><span className="eyebrow">Move money safely</span><h2 id="transfer-title">{step === 1 ? "Transfer between accounts" : "Confirm transfer"}</h2></div><button className="close-button" onClick={onClose} aria-label="Close transfer"><Icon name="close" size={19} /></button></div>{step === 1 ? <form className="account-form" onSubmit={continueToSummary}><p className="account-security-note"><Icon name="split" size={14} /> This creates linked entries only. It does not count as income or spending.</p>{error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}<label className="transaction-form-field">From account<div className="select-wrap"><select value={sourceAccount} onChange={(event) => setSourceAccount(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.name}>{account.name} · {formatCurrency(balances[account.name] || 0)}</option>)}</select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">To account<div className="select-wrap"><select value={destinationAccount} onChange={(event) => setDestinationAccount(event.target.value)}>{accounts.map((account) => <option key={account.id} value={account.name}>{account.name}</option>)}</select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Amount<div className="input-prefix"><span>₹</span><input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0.00" required /></div></label><div className="form-grid"><label className="transaction-form-field">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label><label className="transaction-form-field">Description<span className="field-optional">Optional</span><input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="e.g. Credit card repayment" /></label></div><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button">Review transfer</button></div></form> : <div className="account-form"><p className="account-security-note"><Icon name="check" size={14} /> Review both sides before posting this ledger movement.</p><div className="transfer-summary"><div><span>From</span><strong>{sourceAccount}</strong><small>{formatCurrency(balances[sourceAccount] || 0)} → {formatCurrency(projectedBalance(sourceAccount, "out"))}</small></div><Icon name="arrowRight" size={18} /><div><span>To</span><strong>{destinationAccount}</strong><small>{formatCurrency(balances[destinationAccount] || 0)} → {formatCurrency(projectedBalance(destinationAccount, "in"))}</small></div><div className="transfer-summary-total"><span>Transfer amount</span><strong>{formatCurrency(numericAmount)}</strong><small>{date} · {description.trim() || "Account transfer"}</small></div></div><div className="modal-actions"><button type="button" className="outline-button" onClick={() => setStep(1)} disabled={pending}>Back</button><button type="button" className="primary-button" onClick={confirmTransfer} disabled={pending}>{pending ? "Posting…" : "Confirm transfer"}</button></div></div>}</section></div>;
}

export default AccountTransferModal;
