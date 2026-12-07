import React, { useMemo, useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import { cn } from "../../utils/classNames.ts";
import type { Transaction } from "../../types/finance.ts";

type TransactionWorkspaceProps = {
  transactions: Transaction[];
  onCreate: () => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (transaction: Transaction) => void;
  onImport: (rows: any[]) => void;
  announce: (message: string) => void;
  canMutate: boolean;
};

const typeLabels = { income: "Income", expense: "Expense", refund: "Refund", transfer: "Transfer" };

function recordAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}

function recordId(transaction: Transaction, index: number) {
  return transaction.id || transaction.merchant + "-" + transaction.date + "-" + index;
}

function TransactionWorkspace({ transactions, onCreate, onEdit, onDelete, onImport, announce, canMutate }: TransactionWorkspaceProps) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [accountFilter, setAccountFilter] = useState("All accounts");
  const [ownerFilter, setOwnerFilter] = useState("All owners");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [sort, setSort] = useState("date-desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Transaction | null>(null);
  const [showImport, setShowImport] = useState(false);
  const pageSize = 6;

  const categories = useMemo(() => ["All categories", ...Array.from(new Set(transactions.map((transaction) => transaction.category).filter(Boolean) as string[]))], [transactions]);
  const accounts = useMemo(() => ["All accounts", ...Array.from(new Set(transactions.flatMap((transaction) => [transaction.account, transaction.destinationAccount]).filter(Boolean) as string[]))], [transactions]);
  const owners = useMemo(() => ["All owners", ...Array.from(new Set(transactions.map((transaction) => transaction.owner || transaction.member).filter(Boolean) as string[]))], [transactions]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return transactions.filter((transaction) => {
      const matchesQuery = !normalizedQuery || [transaction.merchant, transaction.description, transaction.notes, transaction.category, transaction.account, transaction.owner, transaction.status].filter(Boolean).join(" ").toLowerCase().includes(normalizedQuery);
      const matchesType = typeFilter === "All types" || typeLabels[transaction.type] === typeFilter;
      const matchesCategory = categoryFilter === "All categories" || transaction.category === categoryFilter;
      const matchesAccount = accountFilter === "All accounts" || transaction.account === accountFilter || transaction.destinationAccount === accountFilter;
      const matchesOwner = ownerFilter === "All owners" || (transaction.owner || transaction.member) === ownerFilter;
      const matchesStatus = statusFilter === "All statuses" || (transaction.status || "posted") === statusFilter;
      return matchesQuery && matchesType && matchesCategory && matchesAccount && matchesOwner && matchesStatus;
    }).sort((left, right) => {
      if (sort === "amount-desc") return Math.abs(recordAmount(right.amount)) - Math.abs(recordAmount(left.amount));
      if (sort === "amount-asc") return Math.abs(recordAmount(left.amount)) - Math.abs(recordAmount(right.amount));
      if (sort === "merchant") return left.merchant.localeCompare(right.merchant);
      return right.date.localeCompare(left.date);
    });
  }, [transactions, query, typeFilter, categoryFilter, accountFilter, ownerFilter, statusFilter, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const resetPage = () => setPage(1);

  return <><PageIntro eyebrow="Every inflow and outflow" title="Transaction register" description="Review authorized activity, record new money movement, and keep imported rows accountable.">{canMutate && <><button className="outline-button" onClick={() => setShowImport(true)}><Icon name="upload" size={16} /> Import CSV</button><button className="primary-button" onClick={onCreate}><Icon name="plus" size={17} /> Add transaction</button></>}</PageIntro><section className="card transaction-workspace-card"><div className="transaction-toolbar"><label className="search-field transaction-search"><Icon name="search" size={17} /><span className="sr-only">Search transactions</span><input value={query} onChange={(event) => { setQuery(event.target.value); resetPage(); }} placeholder="Search merchant, note or category" /></label><label className="sort-control">Sort<select value={sort} onChange={(event) => { setSort(event.target.value); resetPage(); }}><option value="date-desc">Newest first</option><option value="amount-desc">Largest amount</option><option value="amount-asc">Smallest amount</option><option value="merchant">Merchant A–Z</option></select></label></div><div className="transaction-filter-row"><FilterSelect label="Type" value={typeFilter} onChange={(value) => { setTypeFilter(value); resetPage(); }} options={["All types", "Income", "Expense", "Refund", "Transfer"]} /><FilterSelect label="Category" value={categoryFilter} onChange={(value) => { setCategoryFilter(value); resetPage(); }} options={categories} /><FilterSelect label="Account" value={accountFilter} onChange={(value) => { setAccountFilter(value); resetPage(); }} options={accounts} /><FilterSelect label="Owner" value={ownerFilter} onChange={(value) => { setOwnerFilter(value); resetPage(); }} options={owners} /><FilterSelect label="Status" value={statusFilter} onChange={(value) => { setStatusFilter(value); resetPage(); }} options={["All statuses", "posted", "pending", "needs_review"]} /></div><div className="transaction-list-wrap"><div className="transaction-register-head"><span>Transaction</span><span>Category</span><span>Account</span><span>Owner</span><span>Date</span><span>Status</span><span className="align-right">Amount</span></div>{visible.length ? visible.map((transaction, index) => <TransactionListRow key={recordId(transaction, index)} transaction={transaction} onOpen={() => setSelected(transaction)} />) : <div className="empty-state"><Icon name="receipt" size={22} /><strong>No transactions match these filters</strong><span>Try clearing a filter or record a new transaction.</span></div>}</div><div className="transaction-list-footer"><span>{filtered.length} record{filtered.length === 1 ? "" : "s"} · transfers excluded from income and spending totals</span><div className="pagination"><button aria-label="Previous page" disabled={safePage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}><Icon name="chevronRight" size={15} /></button><span>Page {safePage} of {totalPages}</span><button aria-label="Next page" disabled={safePage === totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}><Icon name="chevronRight" size={15} /></button></div></div></section>{selected && <TransactionDetail transaction={selected} canMutate={canMutate} onClose={() => setSelected(null)} onEdit={() => { setSelected(null); onEdit(selected); }} onDelete={() => { setSelected(null); onDelete(selected); }} />}{showImport && canMutate && <ImportPreview transactions={transactions} onClose={() => setShowImport(false)} onImport={(rows) => { onImport(rows); setShowImport(false); }} />}</>;
}

function FilterSelect({ label, value, onChange, options }: any) {
  return <label className="filter-select">{label}<select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option: string) => <option key={option}>{option}</option>)}</select></label>;
}

function TransactionListRow({ transaction, onOpen }: { transaction: Transaction; onOpen: () => void }) {
  const status = transaction.status || "posted";
  return <div className="transaction-register-row" role="button" tabIndex={0} onClick={onOpen} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(); } }}><span className="transaction-register-name"><span className={cn("transaction-icon", "icon-" + transaction.color)}><Icon name={transaction.type === "transfer" ? "split" : transaction.icon} size={16} /></span><span><strong>{transaction.merchant}</strong><small>{transaction.description || typeLabels[transaction.type]}{transaction.linkedTransactionId ? " · Linked transfer" : ""}</small></span></span><span>{transaction.category || "—"}</span><span>{transaction.account || "—"}{transaction.destinationAccount ? " → " + transaction.destinationAccount : ""}</span><span>{transaction.owner || transaction.member || "—"}</span><span>{transaction.date}</span><span className={cn("status-label", "status-" + status)}>{status.replace("_", " ")}</span><strong className={cn("table-amount", transaction.type === "income" || transaction.type === "refund" ? "income-amount" : "", transaction.type === "transfer" && "transfer-amount")}>{transaction.amount}</strong></div>;
}

function TransactionDetail({ transaction, canMutate, onClose, onEdit, onDelete }: any) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal transaction-detail-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title"><div className="modal-header"><div><span className="eyebrow">Transaction detail</span><h2 id="transaction-detail-title">{transaction.merchant}</h2></div><button className="close-button" onClick={onClose} aria-label="Close transaction detail"><Icon name="close" size={19} /></button></div><div className="detail-amount"><strong>{transaction.amount}</strong><span className={cn("status-label", "status-" + (transaction.status || "posted"))}>{(transaction.status || "posted").replace("_", " ")}</span></div><div className="detail-grid"><div><span>Type</span><strong>{typeLabels[transaction.type]}</strong></div><div><span>Date</span><strong>{transaction.date}</strong></div><div><span>Account</span><strong>{transaction.account || "—"}</strong></div><div><span>Owner</span><strong>{transaction.owner || transaction.member || "—"}</strong></div><div><span>Category</span><strong>{transaction.category || "—"}</strong></div><div><span>Visibility</span><strong>{transaction.visibility || "shared"}</strong></div></div><div className="detail-note"><span>Description</span><p>{transaction.description || "No description added."}</p>{transaction.notes && <><span>Notes</span><p>{transaction.notes}</p></>}{transaction.receiptName && <span className="receipt-attached"><Icon name="paperclip" size={14} /> {transaction.receiptName}</span>}</div><div className="record-history"><CardHeading title="Record history" subtitle="Changes are retained for review" /><div><span><i /> Created</span><strong>Just now</strong></div><div><span><i /> {transaction.status === "pending" ? "Awaiting review" : "Posted to ledger"}</span><strong>{transaction.date}</strong></div></div>{canMutate && <div className="modal-actions"><button className="outline-button danger-button" onClick={onDelete}><Icon name="trash" size={15} /> Delete</button><button className="primary-button" onClick={onEdit}><Icon name="edit" size={15} /> Edit transaction</button></div>}</section></div>;
}

function ImportPreview({ transactions, onClose, onImport }: any) {
  const [rows, setRows] = useState<any[]>([]);
  const parseFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "").split(/\r?\n/).filter(Boolean);
      const headers = parseCsvLine(lines.shift() || "").map((header) => header.trim().toLowerCase());
      const seen = new Set<string>();
      const parsed = lines.map((line, index) => {
        const values = parseCsvLine(line).map((value) => value.trim());
        const get = (key: string) => values[headers.indexOf(key)] || "";
        const rawType = (get("type") || "expense").toLowerCase();
        const validTypes: Transaction["type"][] = ["income", "expense", "refund", "transfer"];
        const type = (validTypes.includes(rawType as Transaction["type"]) ? rawType : "expense") as Transaction["type"];
        const amount = Number(get("amount").replace(/[^\d.-]/g, ""));
        const date = get("date");
        const draft = { merchant: get("merchant") || get("description") || "Imported transaction", category: get("category") || (type === "transfer" ? "Transfer" : "Other"), date, amount, type, account: get("account"), destinationAccount: get("destination") || undefined, description: get("description"), visibility: get("visibility") === "private" ? "private" : "shared", owner: get("owner") || undefined, status: "needs_review" };
        const errors: string[] = [];
        if (!date) errors.push("Date is required");
        if (!validTypes.includes(rawType as Transaction["type"])) errors.push("Type must be income, expense, refund, or transfer");
        if (!draft.account) errors.push("Account is required");
        if (!Number.isFinite(amount) || amount <= 0) errors.push("Amount must be positive");
        if (type === "transfer" && (!draft.destinationAccount || draft.account === draft.destinationAccount)) errors.push("Transfer source and destination must differ");
        const duplicateKey = `${draft.merchant.toLowerCase()}|${date}|${amount}`;
        const duplicate = transactions.some((transaction: Transaction) => transaction.merchant.toLowerCase() === draft.merchant.toLowerCase() && transaction.date === draft.date && Math.abs(recordAmount(transaction.amount)) === amount) || seen.has(duplicateKey);
        seen.add(duplicateKey);
        return { row: index + 2, draft, errors, duplicate };
      });
      setRows(parsed);
    };
    reader.readAsText(file);
  };
  const readyRows = rows.filter((row) => !row.errors.length && !row.duplicate).map((row) => row.draft);
  return <div className="modal-backdrop"><section className="modal import-modal" role="dialog" aria-modal="true" aria-labelledby="import-title"><div className="modal-header"><div><span className="eyebrow">Transaction import</span><h2 id="import-title">Preview CSV rows</h2></div><button className="close-button" onClick={onClose} aria-label="Close import"><Icon name="close" size={19} /></button></div><label className="csv-dropzone"><Icon name="upload" size={20} /><strong>Choose a CSV file</strong><span>Required columns: type, amount, date, account</span><input type="file" accept=".csv,text/csv" onChange={parseFile} /></label>{rows.length > 0 && <div className="import-summary"><strong>{readyRows.length} ready</strong><span>{rows.filter((row) => row.duplicate).length} duplicates for review</span><span>{rows.filter((row) => row.errors.length).length} rows with errors</span></div>}<div className="import-preview-list">{rows.map((row) => <div className="import-preview-row" key={row.row}><span>Row {row.row}</span><strong>{row.draft.merchant}</strong><span>{row.draft.type} · {row.draft.amount || "—"}</span>{row.errors.map((error: string) => <small className="import-error" key={error}>{error}</small>)}{row.duplicate && <small className="import-duplicate">Possible duplicate — review before importing</small>}{!row.errors.length && !row.duplicate && <small className="import-ready">Ready to import</small>}</div>)}</div><div className="modal-actions"><button className="outline-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={!readyRows.length} onClick={() => onImport(readyRows)}>Import {readyRows.length || "valid"} rows</button></div></section></div>;
}

function parseCsvLine(line: string) {
  const values: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"' && quoted) { value += '"'; index += 1; continue; }
    if (character === '"') { quoted = !quoted; continue; }
    if (character === "," && !quoted) { values.push(value); value = ""; continue; }
    value += character;
  }
  values.push(value);
  return values;
}

export default TransactionWorkspace;
