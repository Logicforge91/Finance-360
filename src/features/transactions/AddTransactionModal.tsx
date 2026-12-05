import React, { useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";

function AddTransactionModal({ onClose, onAdd }) {
  const [type, setType] = useState("expense");
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Groceries");
  const submit = function (event) { event.preventDefault(); if (!merchant || !amount) return; const signedAmount = formatCurrency(Number(amount)); onAdd({ merchant, category, date: "Just now", amount: (type === "income" ? "+" : "-") + signedAmount, type, icon: type === "income" ? "briefcase" : "receipt", color: type === "income" ? "blue" : "mint" }); };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><span className="eyebrow">Family workspace</span><h2 id="modal-title">Add transaction</h2></div><button className="close-button" onClick={onClose} aria-label="Close modal"><Icon name="close" size={19} /></button></div><form onSubmit={submit}><div className="type-toggle"><button type="button" className={type === "expense" ? "selected" : ""} onClick={() => setType("expense")}>Expense</button><button type="button" className={cn(type === "income" && "selected", type === "income" && "income-selected")} onClick={() => setType("income")}>Income</button></div><label>Merchant or source<input autoFocus value={merchant} onChange={(event) => setMerchant(event.target.value)} placeholder="e.g. Whole Foods Market" /></label><div className="form-grid"><label>Amount<div className="input-prefix"><span>₹</span><input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></div></label><label>Category<div className="select-wrap"><select value={category} onChange={(event) => setCategory(event.target.value)}><option>Groceries</option><option>Housing</option><option>Transport</option><option>Entertainment</option><option>Salary</option><option>Other</option></select><Icon name="chevron" size={14} /></div></label></div><label>Date<input type="date" defaultValue="2024-11-30" /></label><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={!merchant || !amount}>{type === "income" ? "Add income" : "Add expense"}</button></div></form></section></div>;
}

export default AddTransactionModal;
