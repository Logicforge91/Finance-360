import { useState, type FormEvent } from "react";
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

export default function AddTransactionModal({ onClose, onAdd, initialTransaction, accounts = [], categories = [] }: AddTransactionModalProps) {
  const initialType = initialTransaction?.type || "expense";
  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState(initialTransaction ? initialTransaction.amount.replace(/[^\d.]/g, "") : "");
  const [date, setDate] = useState(editableDate(initialTransaction?.date));
  const [account, setAccount] = useState(initialTransaction?.account || accounts[0]?.name || "");
  const [destination, setDestination] = useState(initialTransaction?.destinationAccount || accounts[1]?.name || "");
  const [category, setCategory] = useState(initialTransaction?.category || categories.find((item) => item.type === (initialType === "income" ? "income" : "expense"))?.name || "");
  const [description, setDescription] = useState(initialTransaction?.description || initialTransaction?.merchant || "");
  const [notes, setNotes] = useState(initialTransaction?.notes || "");
  const [visibility, setVisibility] = useState<"private" | "shared">(initialTransaction?.visibility || "shared");
  const [receiptName, setReceiptName] = useState(initialTransaction?.receiptName || "");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const accountOptions = accounts.filter((item) => !item.archived).map((item) => item.name);
  const categoryOptions = categories.filter((item) => item.type === (type === "income" ? "income" : "expense") && !item.archived).map((item) => item.name);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) return setError("Enter a positive amount greater than zero.");
    if (!account) return setError("Add an account before recording a transaction.");
    if (type === "transfer" && (!destination || account === destination)) return setError("Transfer source and destination accounts must be different.");
    if (type !== "transfer" && !category.trim()) return setError("Enter a category for this transaction.");
    setPending(true);
    onAdd({ type, amount: numericAmount, date, account, destinationAccount: type === "transfer" ? destination : undefined, category: type === "transfer" ? "Transfer" : category.trim(), description: description.trim() || "Untitled transaction", notes: notes.trim(), visibility, receiptName });
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal transaction-form-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <div><span className="eyebrow">{initialTransaction ? "Edit record" : "Workspace record"}</span><h2 id="modal-title">{initialTransaction ? "Edit transaction" : "Add transaction"}</h2></div>
          <button className="close-button" onClick={onClose} aria-label="Close modal"><Icon name="close" size={19} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="type-toggle transaction-type-tabs">{typeOptions.map((option) => <button key={option.value} type="button" className={cn(type === option.value && "selected", option.value === "income" && type === option.value && "income-selected")} onClick={() => { setType(option.value); setError(""); }}>{option.label}</button>)}</div>
          {error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}
          <label className="transaction-form-field">Amount<div className="input-prefix"><span>₹</span><input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => { setAmount(event.target.value); setError(""); }} placeholder="0.00" required /></div></label>
          <div className="form-grid">
            <label className="transaction-form-field">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} required /></label>
            <label className="transaction-form-field">Account<div className="select-wrap"><select value={account} onChange={(event) => setAccount(event.target.value)} required><option value="">Select an account</option>{accountOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label>
          </div>
          {type === "transfer" ? <label className="transaction-form-field">Destination account<div className="select-wrap"><select value={destination} onChange={(event) => setDestination(event.target.value)} required><option value="">Select destination</option>{accountOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div></label> : <label className="transaction-form-field">Category{categoryOptions.length ? <div className="select-wrap"><select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">Select or enter a category</option>{categoryOptions.map((option) => <option key={option}>{option}</option>)}</select><Icon name="chevron" size={14} /></div> : <input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Enter a category" required />}</label>}
          <label className="transaction-form-field">Description<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="e.g. Monthly groceries" /></label>
          <label className="transaction-form-field">Notes<span className="field-optional">Optional</span><textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add context for your family…" rows={3} /></label>
          <div className="form-grid">
            <label className="transaction-form-field">Visibility<div className="select-wrap"><select value={visibility} onChange={(event) => setVisibility(event.target.value as "private" | "shared")}><option value="shared">Shared with family</option><option value="private">Private to me</option></select><Icon name="chevron" size={14} /></div></label>
            <label className="transaction-form-field">Receipt<span className="receipt-input"><Icon name="paperclip" size={15} />{receiptName || "Attach receipt"}<input type="file" accept="image/*,.pdf" onChange={(event) => setReceiptName(event.target.files?.[0]?.name || "")} /></span></label>
          </div>
          <div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={pending}>{pending ? "Saving…" : initialTransaction ? "Save changes" : "Save transaction"}</button></div>
        </form>
      </section>
    </div>
  );
}
