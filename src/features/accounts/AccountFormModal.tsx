import { useState, type FormEvent } from "react";
import Icon from "../../components/ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";
import { todayDateKey } from "../../utils/date.ts";
import type { Account, AccountDraft, AccountType } from "../../types/finance.ts";

type AccountFormModalProps = {
  initialAccount?: Account | null;
  onClose: () => void;
  onSave: (draft: AccountDraft) => void;
};

const accountTypes: { value: AccountType; label: string; description: string }[] = [
  { value: "bank", label: "Bank account", description: "Checking or savings" },
  { value: "joint", label: "Joint account", description: "Shared family account" },
  { value: "cash", label: "Cash", description: "Physical cash reserve" },
  { value: "wallet", label: "Wallet", description: "Cash or digital wallet" },
  { value: "credit_card", label: "Credit card", description: "Track outstanding balance" },
];

function AccountFormModal({ initialAccount, onClose, onSave }: AccountFormModalProps) {
  const [name, setName] = useState(initialAccount?.name || "");
  const [type, setType] = useState<AccountType>(initialAccount?.type || "bank");
  const [openingBalance, setOpeningBalance] = useState(initialAccount ? String(initialAccount.openingBalance) : "");
  const [openingDate, setOpeningDate] = useState(initialAccount?.openingDate || todayDateKey());
  const [currency, setCurrency] = useState(initialAccount?.currency || "INR");
  const [owner, setOwner] = useState(initialAccount?.owner || "Alex Morgan");
  const [visibility, setVisibility] = useState<"private" | "shared">(initialAccount?.visibility || "shared");
  const [lastFour, setLastFour] = useState(initialAccount?.lastFour || "");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    const numericOpeningBalance = Number(openingBalance);
    if (!name.trim()) return setError("Enter an account name.");
    if (!Number.isFinite(numericOpeningBalance) || numericOpeningBalance < 0) return setError("Opening balance cannot be negative.");
    if (!openingDate || !currency || !owner) return setError("Complete the required account fields.");
    if (lastFour && !/^\d{4}$/.test(lastFour)) return setError("Last four digits must be exactly four numbers.");
    setPending(true);
    window.setTimeout(() => onSave({ name: name.trim(), type, openingBalance: numericOpeningBalance, openingDate, currency, owner, visibility, lastFour }), 220);
  };

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal account-form-modal" role="dialog" aria-modal="true" aria-labelledby="account-form-title"><div className="modal-header"><div><span className="eyebrow">Manual account record</span><h2 id="account-form-title">{initialAccount ? "Edit account" : "Add account"}</h2></div><button className="close-button" onClick={onClose} aria-label="Close account form"><Icon name="close" size={19} /></button></div><p className="account-security-note"><Icon name="lock" size={14} /> Finance 360 never asks for bank credentials. Add only the details needed to track this account.</p><form className="account-form" onSubmit={submit}>{error && <div className="auth-message auth-error" role="alert"><Icon name="warning" size={15} />{error}</div>}<label className="transaction-form-field">Account name<input value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="e.g. Main checking" autoFocus required /></label><div className="account-type-grid">{accountTypes.map((option) => <button type="button" key={option.value} className={cn("account-type-option", type === option.value && "selected")} onClick={() => setType(option.value)}><Icon name={option.value === "credit_card" ? "card" : option.value === "joint" ? "users" : option.value === "cash" ? "wallet" : "wallet"} size={17} /><strong>{option.label}</strong><small>{option.description}</small></button>)}</div><div className="form-grid"><label className="transaction-form-field">Opening balance<div className="input-prefix"><span>₹</span><input type="number" min="0" step="0.01" value={openingBalance} onChange={(event) => { setOpeningBalance(event.target.value); setError(""); }} placeholder="0.00" required /></div></label><label className="transaction-form-field">Opening date<input type="date" value={openingDate} onChange={(event) => setOpeningDate(event.target.value)} required /></label></div><div className="form-grid"><label className="transaction-form-field">Currency<div className="select-wrap"><select value={currency} onChange={(event) => setCurrency(event.target.value)}><option value="INR">INR · Indian Rupee</option><option value="USD">USD · US Dollar</option><option value="EUR">EUR · Euro</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Owner<div className="select-wrap"><select value={owner} onChange={(event) => setOwner(event.target.value)}><option>Alex Morgan</option><option>Jamie Morgan</option><option>Taylor Morgan</option><option>Sam Morgan</option></select><Icon name="chevron" size={14} /></div></label></div><div className="form-grid"><label className="transaction-form-field">Visibility<div className="select-wrap"><select value={visibility} onChange={(event) => setVisibility(event.target.value as "private" | "shared")}><option value="shared">Shared with family</option><option value="private">Private to me</option></select><Icon name="chevron" size={14} /></div></label><label className="transaction-form-field">Last four digits<span className="field-optional">Optional</span><input value={lastFour} onChange={(event) => setLastFour(event.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" maxLength={4} placeholder="4821" /></label></div><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={pending}>{pending ? "Saving…" : initialAccount ? "Save account" : "Add account"}</button></div></form></section></div>;
}

export default AccountFormModal;
