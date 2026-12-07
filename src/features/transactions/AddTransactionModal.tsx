import React, { useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";
import { todayDateKey } from "../../utils/date.ts";
import type { Account, Category, Transaction, TransactionType } from "../../types/finance.ts";

type AddTransactionModalProps = {
  onClose: () => void;
  onAdd: (draft: any) => void;
  initialTransaction?: Transaction | null;
  accounts?: Account[];
  categories?: Category[];
};

const typeOptions: { value: TransactionType; label: string }[] = [
  { value: "expense", label: "Expense" },
  { value: "income", label: "Income" },
  { value: "refund", label: "Refund" },
  { value: "transfer", label: "Transfer" },
];

function editableDate(date?: string) {
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayDateKey();
}

function AddTransactionModal({ onClose, onAdd, initialTransaction, accounts = [], categories = [] }: AddTransactionModalProps) {
  const initialType = initialTransaction?.type || "expense";
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState(initialTransaction ? initialTransaction.amount.replace(/[^\d.]/g, "") : "");
  const [date, setDate] = useState(editableDate(initialTransaction?.date));
  const [account, setAccount] = useState(initialTransaction?.account || "Main checking");
  const [destination, setDestination] = useState(initialTransaction?.destinationAccount || "Family card");
  const [category, setCategory] = useState(initialTransaction?.category || categories.find((item) => item.type === (initialType === "income" ? "income" : "expense"))?.name || "Groceries");
  const [description, setDescription] = useState(initialTransaction?.description || initialTransaction?.merchant || "");
  const [notes, setNotes] = useState(initialTransaction?.notes || "");
  const [visibility, setVisibility] = useState(initialTransaction?.visibility || "shared");
  const [receiptName, setReceiptName] = useState(initialTransaction?.receiptName || "");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const accountOptions = Array.from(new Set([...accounts.filter((account) => !account.archived).map((account) => account.name), "Main checking", "Family card", "Personal card", "Cash wallet"]));
  const categoryOptions = Array.from(new Set([...categories.filter((item) => item.type === (type === "income" ? "income" : "expense")).map((item) => item.name), initialTransaction?.category || ""].filter(Boolean)));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a positive amount greater than zero.");
      return;
    }
    if (!account) {
      setError("Choose a source account.");
      return;
    }
    if (type === "transfer" && (!destination || account === destination)) {
      setError("Transfer source and destination accounts must be different.");
      return;
    }
    if (type !== "transfer" && !category) {
      setError("Choose a category for this transaction.");
      return;
    }
    setPending(true);
    window.setTimeout(() => onAdd({ type, amount: numericAmount, date, account, destinationAccount: type === "transfer" ? destination : undefined, category: type === "transfer" ? "Transfer" : category, description: description.trim() || "Untitled transaction", notes: notes.trim(), visibility, receiptName }), 250);
  };

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal transaction-form-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><span className="eyebrow">{initialTransaction ? "Edit record" : "Family workspace"}</span><h2 id="modal-title">{initialTransaction ? "Edit transaction" : "Add transaction"}</h2></div><button className="close-button" onClick={onClose} aria-label="Close modal"><Icon name="close" size={19} /></button></div><form onSubmit={submit}><div className="type-toggle transaction-type-tabs">{typeOptions.map((option) => <button key={option.value} type="button" className={cn(type === option.value && "selected", option.value === "income" && type === option.value && "income-selected")} onClick={() => { setType(option.value); setError(""); if (option.value === "income") setCategory(categories.find((item) => item.type === "income" && !item.archived)?.name || category); else if (option.value !== "transfer") setCategory(categories.find((item) => item.type === "expense" && !item.archived)?.name || category); }}>{option.label}</button>)}</div>{error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}<label className="transaction-form-field">Amount<div className="input-prefix"><span>₹</span><input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0.00" required /></div></label><div className="form-grid"><label className="transaction-form-field">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label><label className="transaction-form-field">Account<div className="select-wrap"><select value={account} onChange={(event) => setAccount(event.target.value)}>{accountOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label></div>{type === "transfer" ? <label className="transaction-form-field">Destination account<div className="select-wrap"><select value={destination} onChange={(event) => setDestination(event.target.value)}>{accountOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label> : <label className="transaction-form-field">Category<div className="select-wrap"><select value={category} onChange={(event) => setCategory(event.target.value)}>{categoryOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label>}<label className="transaction-form-field">Description<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="e.g. Weekly groceries" /></label><label className="transaction-form-field">Notes<span className="field-optional">Optional</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add context for your family…" rows={3} /></label><div className="form-grid"><label className="transaction-form-field">Visibility<div className="select-wrap"><select value={visibility} onChange={(event) => setVisibility(event.target.value as "private" | "shared")}><option value="shared">Shared with family</option><option value="private">Private to me</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Receipt<span className="receipt-input"><Icon name="paperclip" size={15} />{receiptName || "Attach receipt"}<input type="file" accept="image/*,.pdf" onChange={(event) => setReceiptName(event.target.files?.[0]?.name || "")} /></span></label></div><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={pending}>{pending ? "Saving…" : initialTransaction ? "Save changes" : "Save transaction"}</button></div></form></section></div>;
}

export default AddTransactionModal;
