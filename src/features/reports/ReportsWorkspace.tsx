import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import AccessDeniedState from "../../components/common/AccessDeniedState.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import Icon from "../../components/ui/Icon.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import type { Budget, Goal, Transaction, UserRole, WorkspaceMember } from "../../types/finance.ts";
import {
  buildBudgetReportRows,
  buildCategoryReportRows,
  buildExportRows,
  buildMonthlyReportRows,
  buildSavingsReportRows,
  finalizeReportTotals,
  parseReportDate,
  parseTransactionAmount,
  selectReportBudgets,
  selectReportGoals,
  selectReportTransactions,
  summarizeReportTransactions,
  type BudgetReportRow,
  type CategoryReportRow,
  type MonthlyReportRow,
  type ReportFilters,
  type ReportScope,
  type ReportTotals,
  type ReportTransactionType,
  type SavingsReportRow,
} from "./reportService.ts";

type ReportKind = "income-expenses" | "categories" | "budgets" | "savings";

type ReportsWorkspaceProps = {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  members: WorkspaceMember[];
  currentRole: UserRole;
  currentMemberId: string;
  currency: string;
  announce: (message: string) => void;
};

const todayKey = () => {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
};

const initialFilters = (): ReportFilters => ({
  startDate: `${new Date().getFullYear()}-01-01`,
  endDate: todayKey(),
  account: "All accounts",
  category: "All categories",
  member: "Everyone",
  transactionType: "all",
  scope: "authorized",
});

export default function ReportsWorkspace({ transactions, budgets, goals, members, currentRole, currentMemberId, currency, announce }: ReportsWorkspaceProps) {
  const [filters, setFilters] = useState<ReportFilters>(initialFilters);
  const [selectedReport, setSelectedReport] = useState<ReportKind | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const currentMember = members.find((member) => member.id === currentMemberId);
  const canViewReports = currentMember?.status === "active" && currentMember.access.viewReports;

  if (!canViewReports) {
    return <><PageIntro eyebrow="Authorized financial history" title="Reports & analytics" description="Explore filtered family finance history with the access rules assigned to your workspace role.">{null}</PageIntro><AccessDeniedState label="Reports & analytics" /></>;
  }

  return <ReportsContent transactions={transactions} budgets={budgets} goals={goals} members={members} currentMember={currentMember} currentRole={currentRole} currency={currency} filters={filters} setFilters={setFilters} selectedReport={selectedReport} setSelectedReport={setSelectedReport} exportOpen={exportOpen} setExportOpen={setExportOpen} announce={announce} />;
}

function ReportsContent({ transactions, budgets, goals, members, currentMember, currentRole, currency, filters, setFilters, selectedReport, setSelectedReport, exportOpen, setExportOpen, announce }: {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
  members: WorkspaceMember[];
  currentMember: WorkspaceMember;
  currentRole: UserRole;
  currency: string;
  filters: ReportFilters;
  setFilters: (next: ReportFilters | ((current: ReportFilters) => ReportFilters)) => void;
  selectedReport: ReportKind | null;
  setSelectedReport: (report: ReportKind | null) => void;
  exportOpen: boolean;
  setExportOpen: (open: boolean) => void;
  announce: (message: string) => void;
}) {
  const allDateFilters = useMemo(() => ({ ...filters, startDate: "1900-01-01", endDate: "2999-12-31", account: "All accounts", category: "All categories", member: "Everyone", transactionType: "all" as ReportTransactionType, scope: "authorized" as ReportScope }), [filters]);
  const optionTransactions = useMemo(() => selectReportTransactions(transactions, allDateFilters, currentMember), [transactions, allDateFilters, currentMember]);
  const filteredTransactions = useMemo(() => selectReportTransactions(transactions, filters, currentMember), [transactions, filters, currentMember]);
  const totals = useMemo(() => finalizeReportTotals(summarizeReportTransactions(filteredTransactions)), [filteredTransactions]);
  const monthlyRows = useMemo(() => buildMonthlyReportRows(filteredTransactions, filters.startDate, filters.endDate), [filteredTransactions, filters.startDate, filters.endDate]);
  const categoryRows = useMemo(() => buildCategoryReportRows(filteredTransactions), [filteredTransactions]);
  const reportBudgets = useMemo(() => selectReportBudgets(budgets, currentMember), [budgets, currentMember]);
  const budgetRows = useMemo(() => buildBudgetReportRows(reportBudgets, filteredTransactions), [reportBudgets, filteredTransactions]);
  const reportGoals = useMemo(() => selectReportGoals(goals, currentMember), [goals, currentMember]);
  const savingsRows = useMemo(() => buildSavingsReportRows(reportGoals, filters.startDate, filters.endDate), [reportGoals, filters.startDate, filters.endDate]);
  const savingsNet = savingsRows.reduce((sum, row) => sum + row.net, 0);
  const accounts = unique(optionTransactions.map((transaction) => transaction.account).filter(Boolean) as string[]);
  const categories = unique(optionTransactions.map((transaction) => transaction.category));
  const memberNames = unique(optionTransactions.map((transaction) => transaction.member || transaction.owner).filter(Boolean) as string[]);
  const filterSummary = `${formatDate(filters.startDate)} – ${formatDate(filters.endDate)} · ${currency} · ${scopeLabel(filters.scope)} · ${currentRole}`;

  return <>
    <PageIntro eyebrow="Authorized financial history" title="Reports & analytics" description="Turn your permitted ledger into clear income, spending, cash flow, budget and savings views.">
      <button className="outline-button" onClick={() => { setFilters(initialFilters()); announce("Report filters reset"); }}><Icon name="refresh" size={15} /> Reset filters</button>
      <button className="primary-button" onClick={() => setExportOpen(true)}><Icon name="download" size={15} /> Export report</button>
    </PageIntro>

    <ReportFilterPanel filters={filters} setFilters={setFilters} accounts={accounts} categories={categories} members={memberNames} onReset={() => setFilters(initialFilters())} />
    <div className="report-scope-summary" role="status"><Icon name="shield" size={15} /><span><strong>Scope applied:</strong> {filterSummary}. Transfers are visible in the register but excluded from income, expense and cash-flow totals.</span></div>

    <div className="report-stats" aria-label="Report summary">
      <ReportStat label="Income" value={formatMoney(totals.income, currency)} tone="income" detail="Posted income" />
      <ReportStat label="Net expenses" value={formatMoney(totals.expenses, currency)} tone="expense" detail={totals.refunds > 0 ? `${formatMoney(totals.refunds, currency)} refunds included` : "Refund-adjusted"} />
      <ReportStat label="Cash flow" value={formatSignedMoney(totals.cashFlow, currency)} tone={totals.cashFlow >= 0 ? "income" : "expense"} detail="Income less expenses" />
      <ReportStat label="Savings movement" value={formatSignedMoney(savingsNet, currency)} tone={savingsNet >= 0 ? "income" : "expense"} detail="Goal contributions less withdrawals" />
    </div>

    <section className="report-hub-section" aria-labelledby="report-hub-heading">
      <div className="report-section-heading"><div><span className="eyebrow">Report hub</span><h2 id="report-hub-heading">Explore your financial story</h2><p>Open a report to drill into the same filtered records used for the totals.</p></div><span className="report-record-count">{filteredTransactions.length} authorized record{filteredTransactions.length === 1 ? "" : "s"}</span></div>
      <div className="report-hub-grid">
        <ReportCard icon="chart" tone="teal" title="Income & expenses" description="Monthly movement and cash flow" value={formatSignedMoney(totals.cashFlow, currency)} detail={`${monthlyRows.length} month${monthlyRows.length === 1 ? "" : "s"}`} onOpen={() => setSelectedReport("income-expenses")}><MonthlyMiniChart rows={monthlyRows} /></ReportCard>
        <ReportCard icon="tag" tone="purple" title="Expense categories" description="Where net spending went" value={formatMoney(totals.expenses, currency)} detail={`${categoryRows.length} categor${categoryRows.length === 1 ? "y" : "ies"}`} onOpen={() => setSelectedReport("categories")}><CategoryMiniChart rows={categoryRows} /></ReportCard>
        <ReportCard icon="calendar" tone="amber" title="Budget performance" description="Planned limits versus actuals" value={formatMoney(budgetRows.reduce((sum, row) => sum + row.spent, 0), currency)} detail={`${budgetRows.length} budget${budgetRows.length === 1 ? "" : "s"}`} onOpen={() => setSelectedReport("budgets")}><BudgetMiniChart rows={budgetRows} /></ReportCard>
        <ReportCard icon="sparkles" tone="blue" title="Savings progress" description="Goal contributions in this period" value={formatSignedMoney(savingsNet, currency)} detail={`${savingsRows.length} goal${savingsRows.length === 1 ? "" : "s"}`} onOpen={() => setSelectedReport("savings")}><SavingsMiniChart rows={savingsRows} /></ReportCard>
      </div>
    </section>

    {selectedReport && <ReportDetailModal report={selectedReport} currency={currency} filters={filters} totals={totals} transactions={filteredTransactions} monthlyRows={monthlyRows} categoryRows={categoryRows} budgetRows={budgetRows} savingsRows={savingsRows} onClose={() => setSelectedReport(null)} onDrill={(next) => setSelectedReport(next)} />}
    {exportOpen && <ExportModal currency={currency} filters={filters} transactions={filteredTransactions} onClose={() => setExportOpen(false)} announce={announce} />}
  </>;
}

function ReportFilterPanel({ filters, setFilters, accounts, categories, members, onReset }: { filters: ReportFilters; setFilters: (next: ReportFilters | ((current: ReportFilters) => ReportFilters)) => void; accounts: string[]; categories: string[]; members: string[]; onReset: () => void }) {
  const update = (key: keyof ReportFilters, value: string) => setFilters((current) => ({ ...current, [key]: value }));
  return <section className="card report-filter-panel" aria-labelledby="report-filter-heading"><div className="report-filter-heading"><div><CardHeading title="Filter report" subtitle="Every card, chart, table and export uses these filters." /></div><button className="text-button" onClick={onReset}><Icon name="refresh" size={14} /> Reset</button></div><div className="report-filter-grid">
    <label className="transaction-form-field"><span>From date</span><input type="date" value={filters.startDate} max={filters.endDate} onChange={(event) => update("startDate", event.target.value)} /></label>
    <label className="transaction-form-field"><span>To date</span><input type="date" value={filters.endDate} min={filters.startDate} onChange={(event) => update("endDate", event.target.value)} /></label>
    <ReportSelect label="Account" value={filters.account} options={["All accounts", ...accounts]} onChange={(value) => update("account", value)} />
    <ReportSelect label="Category" value={filters.category} options={["All categories", ...categories]} onChange={(value) => update("category", value)} />
    <ReportSelect label="Member" value={filters.member} options={["Everyone", ...members]} onChange={(value) => update("member", value)} />
    <ReportSelect label="Transaction type" value={filters.transactionType} options={["all", "income", "expense", "refund", "transfer"]} labels={{ all: "All types", income: "Income", expense: "Expense", refund: "Refund", transfer: "Transfer" }} onChange={(value) => update("transactionType", value)} />
  </div><div className="report-scope-field"><span>Permission scope</span><div className="report-scope-options" role="radiogroup" aria-label="Permission scope"><ScopeOption value="authorized" label="Authorized records" checked={filters.scope === "authorized"} onChange={() => update("scope", "authorized")} /><ScopeOption value="mine" label="My records" checked={filters.scope === "mine"} onChange={() => update("scope", "mine")} /><ScopeOption value="shared" label="Shared records" checked={filters.scope === "shared"} onChange={() => update("scope", "shared")} /></div></div></section>;
}

function ReportSelect({ label, value, options, labels, onChange }: { label: string; value: string; options: string[]; labels?: Record<string, string>; onChange: (value: string) => void }) {
  return <label className="transaction-form-field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option} value={option}>{labels?.[option] || option}</option>)}</select></label>;
}

function ScopeOption({ value, label, checked, onChange }: { value: string; label: string; checked: boolean; onChange: () => void }) {
  return <label className={checked ? "report-scope-option selected" : "report-scope-option"}><input type="radio" name="report-scope" value={value} checked={checked} onChange={onChange} /><span>{label}</span></label>;
}

function ReportStat({ label, value, detail, tone }: { label: string; value: string; detail: string; tone: "income" | "expense" }) {
  return <div className="report-stat"><span>{label}</span><strong className={tone === "income" ? "income-text" : "expense-text"}>{value}</strong><small>{detail}</small></div>;
}

function ReportCard({ icon, tone, title, description, value, detail, onOpen, children }: { icon: string; tone: string; title: string; description: string; value: string; detail: string; onOpen: () => void; children: ReactNode }) {
  return <article className="report-hub-card"><div className={`report-card-icon ${tone}`}><Icon name={icon} size={18} /></div><div className="report-hub-card-heading"><div><h3>{title}</h3><p>{description}</p></div><button className="report-open-button" onClick={onOpen} aria-label={`Open ${title} report`}><Icon name="arrowUpRight" size={15} /></button></div><div className="report-card-value"><strong>{value}</strong><span>{detail}</span></div>{children}</article>;
}

function MonthlyMiniChart({ rows }: { rows: MonthlyReportRow[] }) {
  if (!rows.length) return <ReportZeroState text="No income or expense records in this period." />;
  const visible = rows.slice(-6);
  const max = Math.max(1, ...visible.flatMap((row) => [row.income, row.expenses]));
  return <div className="report-mini-chart" role="img" aria-label={`${rows.length} monthly income and expense points`}><div className="report-mini-bars">{visible.map((row) => <div className="report-mini-month" key={row.key} title={`${row.label}: income ${row.income}, expenses ${row.expenses}`}><span className="report-mini-income" style={{ height: `${Math.max(3, row.income / max * 100)}%` }} /><span className="report-mini-expense" style={{ height: `${Math.max(3, row.expenses / max * 100)}%` }} /><small>{row.label.split(" ")[0]}</small></div>)}</div><div className="report-chart-legend"><span><i className="income-dot" /> Income</span><span><i className="expense-dot" /> Expenses</span></div></div>;
}

function CategoryMiniChart({ rows }: { rows: CategoryReportRow[] }) {
  if (!rows.length) return <ReportZeroState text="No categorized expenses in this period." />;
  return <div className="report-mini-category" role="img" aria-label="Top spending categories">{rows.slice(0, 4).map((row) => <div key={row.category}><span>{row.category}</span><div><i style={{ width: `${Math.max(3, row.share)}%` }} /></div><strong>{Math.round(row.share)}%</strong></div>)}</div>;
}

function BudgetMiniChart({ rows }: { rows: BudgetReportRow[] }) {
  if (!rows.length) return <ReportZeroState text="No budgets are available for this scope." />;
  return <div className="report-mini-budget" role="img" aria-label="Budget utilization">{rows.slice(0, 3).map((row) => <div key={row.id}><span>{row.name}</span><div><i style={{ width: `${Math.min(100, Math.max(0, row.utilization))}%` }} /></div><strong>{Math.round(row.utilization)}%</strong></div>)}</div>;
}

function SavingsMiniChart({ rows }: { rows: SavingsReportRow[] }) {
  if (!rows.length) return <ReportZeroState text="No savings goals are available for this scope." />;
  return <div className="report-mini-savings" role="img" aria-label="Savings goal progress">{rows.slice(0, 3).map((row) => <div key={row.id}><span>{row.name}</span><div><i style={{ width: `${Math.min(100, Math.max(0, row.progress))}%` }} /></div><strong>{Math.round(row.progress)}%</strong></div>)}</div>;
}

function ReportZeroState({ text }: { text: string }) {
  return <div className="report-zero-state"><Icon name="chart" size={15} /><span>{text}</span></div>;
}

function ReportDetailModal({ report, currency, filters, totals, transactions, monthlyRows, categoryRows, budgetRows, savingsRows, onClose, onDrill }: { report: ReportKind; currency: string; filters: ReportFilters; totals: ReportTotals; transactions: Transaction[]; monthlyRows: MonthlyReportRow[]; categoryRows: CategoryReportRow[]; budgetRows: BudgetReportRow[]; savingsRows: SavingsReportRow[]; onClose: () => void; onDrill: (report: ReportKind) => void }) {
  const title = reportTitle(report);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal report-detail-modal" role="dialog" aria-modal="true" aria-labelledby="report-detail-title"><div className="modal-header"><div><span className="eyebrow">Report detail</span><h2 id="report-detail-title">{title}</h2><p>{formatDate(filters.startDate)} – {formatDate(filters.endDate)} · {currency} · {scopeLabel(filters.scope)}</p></div><button className="icon-button" aria-label="Close report detail" onClick={onClose}><Icon name="close" size={18} /></button></div><div className="report-detail-summary"><div><span>Records</span><strong>{transactions.length}</strong></div><div><span>Income</span><strong className="income-text">{formatMoney(totals.income, currency)}</strong></div><div><span>Expenses</span><strong className="expense-text">{formatMoney(totals.expenses, currency)}</strong></div><div><span>Cash flow</span><strong>{formatSignedMoney(totals.cashFlow, currency)}</strong></div></div><div className="report-detail-content">{report === "income-expenses" && <><MonthlyDetailChart rows={monthlyRows} currency={currency} /><ReportDataTable title="Monthly cash flow" headers={["Month", "Income", "Expenses", "Cash flow"]} rows={monthlyRows.map((row) => [row.label, formatMoney(row.income, currency), formatMoney(row.expenses, currency), formatSignedMoney(row.cashFlow, currency)])} empty="No income or expense records in this period." /></>}{report === "categories" && <><CategoryDetailChart rows={categoryRows} currency={currency} /><ReportDataTable title="Category detail" headers={["Category", "Net expenses", "Share"]} rows={categoryRows.map((row) => [row.category, formatMoney(row.expenses, currency), `${row.share.toFixed(1)}%`])} empty="No categorized expenses in this period." /></>}{report === "budgets" && <ReportDataTable title="Budget performance" headers={["Budget", "Period", "Allocated", "Spent", "Remaining", "Utilization"]} rows={budgetRows.map((row) => [row.name, row.period, formatMoney(row.allocated, currency), formatMoney(row.spent, currency), formatSignedMoney(row.remaining, currency), `${row.utilization.toFixed(1)}%`])} empty="No budgets are available for this scope." />}{report === "savings" && <ReportDataTable title="Savings goal detail" headers={["Goal", "Target", "Period movement", "Progress", "Remaining"]} rows={savingsRows.map((row) => [row.name, formatMoney(row.target, currency), formatSignedMoney(row.net, currency), `${row.progress.toFixed(1)}%`, formatMoney(Math.max(0, row.target - (row.target * row.progress / 100)), currency)])} empty="No savings goals are available for this scope." />}<TransactionReportTable transactions={transactions} currency={currency} /></div><div className="modal-actions"><button className="outline-button" onClick={() => onDrill(report === "categories" ? "income-expenses" : "categories")}><Icon name="arrowRight" size={15} /> {report === "categories" ? "View cash flow" : "View categories"}</button><button className="primary-button" onClick={onClose}>Done</button></div></section></div>;
}

function MonthlyDetailChart({ rows, currency }: { rows: MonthlyReportRow[]; currency: string }) {
  if (!rows.length) return <ReportZeroState text="No income or expense records in this period." />;
  const max = Math.max(1, ...rows.flatMap((row) => [row.income, row.expenses]));
  return <div className="report-detail-chart" role="img" aria-label="Monthly income and expenses chart"><div className="report-detail-bars">{rows.map((row) => <div className="report-detail-bar-column" key={row.key} title={`${row.label}: ${formatMoney(row.income, currency)} income, ${formatMoney(row.expenses, currency)} expenses`}><div className="report-detail-bar-pair"><span className="income-bar" style={{ height: `${Math.max(4, row.income / max * 100)}%` }} /><span className="expense-bar" style={{ height: `${Math.max(4, row.expenses / max * 100)}%` }} /></div><small>{row.label}</small></div>)}</div><div className="report-chart-legend"><span><i className="income-dot" /> Income</span><span><i className="expense-dot" /> Expenses</span></div></div>;
}

function CategoryDetailChart({ rows, currency }: { rows: CategoryReportRow[]; currency: string }) {
  if (!rows.length) return <ReportZeroState text="No categorized expenses in this period." />;
  return <div className="report-category-detail-chart" role="img" aria-label="Category spending chart">{rows.map((row) => <div key={row.category}><div><span>{row.category}</span><strong>{formatMoney(row.expenses, currency)}</strong></div><div className="report-detail-bar-track"><i style={{ width: `${Math.max(2, row.share)}%` }} /></div></div>)}</div>;
}

function ReportDataTable({ title, headers, rows, empty }: { title: string; headers: string[]; rows: string[][]; empty: string }) {
  return <section className="report-table-wrap"><div className="report-table-title"><h3>{title}</h3><span>{rows.length} row{rows.length === 1 ? "" : "s"}</span></div>{rows.length ? <div className="report-table-scroll"><table className="report-data-table"><caption className="sr-only">{title}</caption><thead><tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={`${row[0]}-${index}`}>{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`}>{cell}</td>)}</tr>)}</tbody></table></div> : <ReportZeroState text={empty} />}</section>;
}

function TransactionReportTable({ transactions, currency }: { transactions: Transaction[]; currency: string }) {
  const rows = buildExportRows(transactions).slice(0, 10);
  return <section className="report-underlying-data"><div className="report-table-title"><div><h3>Underlying authorized records</h3><p>Drill-down rows use the same permission and filter scope as this report.</p></div><span>{transactions.length} total</span></div>{rows.length ? <div className="report-table-scroll"><table className="report-data-table"><caption className="sr-only">Underlying authorized transaction records</caption><thead><tr><th scope="col">Date</th><th scope="col">Description</th><th scope="col">Type</th><th scope="col">Amount</th><th scope="col">Category</th><th scope="col">Account</th></tr></thead><tbody>{rows.map((row, index) => <tr key={`${row.date}-${row.description}-${index}`}><td>{formatDate(row.date)}</td><td>{row.description}</td><td>{row.type}</td><td className={row.type === "income" ? "income-text" : row.type === "expense" || row.type === "refund" ? "expense-text" : ""}>{formatSignedTransaction(row.amount, row.type, currency)}</td><td>{row.category}</td><td>{row.account}</td></tr>)}</tbody></table></div> : <ReportZeroState text="No authorized records match these filters." />}</section>;
}

function ExportModal({ currency, filters, transactions, onClose, announce }: { currency: string; filters: ReportFilters; transactions: Transaction[]; onClose: () => void; announce: (message: string) => void }) {
  const [format, setFormat] = useState<"csv" | "excel" | "pdf">("csv");
  const [confirmed, setConfirmed] = useState(false);
  const rows = useMemo(() => buildExportRows(transactions), [transactions]);
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!confirmed) return;
    if (!rows.length) return;
    if (format === "csv") downloadFile("finance-360-report.csv", buildCsv(rows, currency, filters), "text/csv;charset=utf-8");
    if (format === "excel") downloadFile("finance-360-report.xls", buildExcel(rows, currency, filters), "application/vnd.ms-excel");
    if (format === "pdf") { announce("Print dialog opened — choose Save as PDF"); window.print(); }
    if (format !== "pdf") announce(`${format.toUpperCase()} report downloaded with ${rows.length} authorized row${rows.length === 1 ? "" : "s"}`);
    onClose();
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal report-export-modal" role="dialog" aria-modal="true" aria-labelledby="report-export-title"><div className="modal-header"><div><span className="eyebrow">Export report</span><h2 id="report-export-title">Download filtered results</h2><p>{formatDate(filters.startDate)} – {formatDate(filters.endDate)} · {currency} · {scopeLabel(filters.scope)}</p></div><button className="icon-button" aria-label="Close export dialog" onClick={onClose}><Icon name="close" size={18} /></button></div><div className="report-export-scope"><Icon name="shield" size={17} /><div><strong>Permission scope confirmed</strong><p>Only the {scopeLabel(filters.scope).toLowerCase()} visible to this member will be included. {rows.length} row{rows.length === 1 ? "" : "s"} match the active filters.</p></div></div>{rows.length ? <form className="report-export-form" onSubmit={handleSubmit}><fieldset><legend>File format</legend><label className={format === "csv" ? "export-format-option selected" : "export-format-option"}><input type="radio" name="format" checked={format === "csv"} onChange={() => setFormat("csv")} /><span><strong>CSV</strong><small>Portable comma-separated rows</small></span></label><label className={format === "excel" ? "export-format-option selected" : "export-format-option"}><input type="radio" name="format" checked={format === "excel"} onChange={() => setFormat("excel")} /><span><strong>Excel</strong><small>Spreadsheet-compatible workbook</small></span></label><label className={format === "pdf" ? "export-format-option selected" : "export-format-option"}><input type="radio" name="format" checked={format === "pdf"} onChange={() => setFormat("pdf")} /><span><strong>PDF</strong><small>Print-ready report view</small></span></label></fieldset><label className="export-confirm"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /><span>I confirm this export should use the visible date, currency and permission scope above.</span></label><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={!confirmed}><Icon name="download" size={15} /> Export {format.toUpperCase()}</button></div></form> : <div className="report-export-empty"><Icon name="chart" size={18} /><h3>No matching records</h3><p>Adjust the filters before exporting. Empty exports are disabled so the file always reflects a meaningful result.</p><button className="primary-button" onClick={onClose}>Back to filters</button></div>}</section></div>;
}

function reportTitle(report: ReportKind) {
  return report === "income-expenses" ? "Income & expenses" : report === "categories" ? "Expense categories" : report === "budgets" ? "Budget performance" : "Savings progress";
}

function scopeLabel(scope: ReportScope) {
  return scope === "mine" ? "My records" : scope === "shared" ? "Shared records" : "Authorized records";
}

function unique(values: string[]) {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right));
}

function formatMoney(value: number, currency: string) {
  try { return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(value); } catch { return `${currency} ${value.toFixed(2)}`; }
}

function formatSignedMoney(value: number, currency: string) {
  return `${value >= 0 ? "+" : "−"}${formatMoney(Math.abs(value), currency)}`;
}

function formatSignedTransaction(amount: string, type: string, currency: string) {
  const value = Math.abs(parseTransactionAmount(amount));
  if (type === "income") return `+${formatMoney(value, currency)}`;
  if (type === "expense") return `−${formatMoney(value, currency)}`;
  if (type === "refund") return `+${formatMoney(value, currency)} refund`;
  return `↔ ${formatMoney(value, currency)}`;
}

function formatDate(value: string) {
  const parsed = parseReportDate(value);
  if (!parsed) return value;
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${parsed}T00:00:00`));
}

function buildCsv(rows: ReturnType<typeof buildExportRows>, currency: string, filters: ReportFilters) {
  const metadata: string[][] = [["Finance 360 report"], ["Date range", `${filters.startDate} to ${filters.endDate}`], ["Currency", currency], ["Scope", scopeLabel(filters.scope)], [], ["Date", "Description", "Type", "Amount", "Category", "Account", "Member", "Visibility"]];
  const data = rows.map((row) => [row.date, row.description, row.type, row.amount, row.category, row.account, row.member, row.visibility]);
  return "\ufeff" + [...metadata, ...data].map((row) => row.map(csvCell).join(",")).join("\n");
}

function buildExcel(rows: ReturnType<typeof buildExportRows>, currency: string, filters: ReportFilters) {
  const cells = (row: string[]) => row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("");
  const data = rows.map((row) => [row.date, row.description, row.type, row.amount, row.category, row.account, row.member, row.visibility]);
  return `<html><head><meta charset="utf-8"><title>Finance 360 report</title></head><body><h1>Finance 360 report</h1><p>Date range: ${escapeHtml(filters.startDate)} to ${escapeHtml(filters.endDate)} · Currency: ${escapeHtml(currency)} · Scope: ${escapeHtml(scopeLabel(filters.scope))}</p><table border="1"><thead><tr>${cells(["Date", "Description", "Type", "Amount", "Category", "Account", "Member", "Visibility"])}</tr></thead><tbody>${data.map(cells).join("")}</tbody></table></body></html>`;
}

function csvCell(value: string) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function escapeHtml(value: string) {
  const escaped: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
  return String(value).replace(/[&<>"']/g, (character) => escaped[character]);
}

function downloadFile(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
