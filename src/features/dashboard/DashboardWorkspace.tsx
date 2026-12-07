import { useMemo, useState } from "react";
import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import FamilyWorkspace from "./FamilyWorkspace.tsx";
import MetricCard from "./MetricCard.tsx";
import TransactionRow from "../transactions/TransactionRow.tsx";
import type { Bill, Budget, Goal, Loan, Transaction, WorkspaceMember } from "../../types/finance.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import { cn } from "../../utils/classNames.ts";
import { selectDashboardTotals, selectDashboardTransactions, shiftDashboardMonth } from "./dashboardSelectors.ts";
import type { NetWorthBreakdown } from "./netWorthService.ts";
import { getBillOccurrences, todayKey } from "../bills/billService.ts";
import CashFlowForecast from "./CashFlowForecast.tsx";
import { buildCashFlowForecast } from "./forecastService.ts";

type DashboardWorkspaceProps = {
  period: string;
  setPeriod: (period: string) => void;
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
  setShowModal: (show: boolean) => void;
  transactions: Transaction[];
  onNavigate: (label: string) => void;
  announce: (message: string) => void;
  canMutate: boolean;
  netWorthSummary: NetWorthBreakdown;
  budgets: Budget[];
  bills: Bill[];
  loans: Loan[];
  goals: Goal[];
  members: WorkspaceMember[];
  currentMember?: WorkspaceMember;
  currentUserName: string;
};

export default function DashboardWorkspace({ period, setPeriod, selectedMonth, setSelectedMonth, setShowModal, transactions, onNavigate, announce, canMutate, netWorthSummary, budgets, bills, loans, goals, members, currentMember, currentUserName }: DashboardWorkspaceProps) {
  const [memberFilter, setMemberFilter] = useState("Everyone");
  const [accountFilter, setAccountFilter] = useState("All accounts");
  const [viewFilter, setViewFilter] = useState("Shared view");
  const [dateRange, setDateRange] = useState(period);
  const [balancesVisible, setBalancesVisible] = useState(true);
  const memberOptions = useMemo(() => ["Everyone", ...Array.from(new Set(transactions.map((transaction) => transaction.member).filter(Boolean) as string[]))], [transactions]);
  const accountOptions = useMemo(() => ["All accounts", ...Array.from(new Set(transactions.map((transaction) => transaction.account).filter(Boolean) as string[]))], [transactions]);
  const filteredTransactions = selectDashboardTransactions(transactions, { member: memberFilter, account: accountFilter, view: viewFilter }, currentMember, period, selectedMonth);
  const { income, expenses, surplus } = selectDashboardTotals(filteredTransactions);
  const balance = netWorthSummary.cash;
  const debt = netWorthSummary.totalLiabilities;
  const assets = netWorthSummary.totalAssets;
  const savingsRate = income > 0 ? Math.round((surplus / income) * 100) : 0;
  const money = (amount: number) => balancesVisible ? formatCurrency(amount) : "••••••";
  const signedMoney = (amount: number) => balancesVisible ? `${amount >= 0 ? "+" : "-"}${formatCurrency(Math.abs(amount))}` : "••••••";
  const openLedger = (label: string) => { announce("Opening filtered ledger for " + label); onNavigate("Transactions"); };
  const spendingCategories = useMemo(() => {
    const totals = new Map<string, number>();
    filteredTransactions.forEach((transaction) => {
      if (transaction.type !== "expense" && transaction.type !== "refund") return;
      const amount = Math.abs(Number(transaction.amount.replace(/[^\d.-]/g, "")) || 0) * (transaction.type === "refund" ? -1 : 1);
      totals.set(transaction.category, Math.max(0, (totals.get(transaction.category) || 0) + amount));
    });
    return [...totals.entries()].filter(([, amount]) => amount > 0).sort((left, right) => right[1] - left[1]).slice(0, 4).map(([label, amount]) => {
      const preset = categoryVisual(label);
      return { label, amount, percent: expenses > 0 ? Math.round((amount / expenses) * 100) : 0, color: preset.color, icon: preset.icon };
    });
  }, [filteredTransactions, expenses]);
  const budgetRows = useMemo(() => budgets.flatMap((budget) => budget.allocations.map((allocation) => {
    const spent = filteredTransactions.filter((transaction) => transaction.category === allocation.category && (transaction.type === "expense" || transaction.type === "refund")).reduce((total, transaction) => total + (transaction.type === "refund" ? -Math.abs(Number(transaction.amount.replace(/[^\d.-]/g, "")) || 0) : Math.abs(Number(transaction.amount.replace(/[^\d.-]/g, "")) || 0)), 0);
    return { label: allocation.category, spent: Math.max(0, spent), limit: allocation.limit };
  })).filter((row) => row.limit > 0).sort((left, right) => right.spent - left.spent).slice(0, 3), [budgets, filteredTransactions]);
  const billView = bills.filter((bill) => {
    const isPrivate = bill.visibility === "private";
    if (viewFilter === "Shared view" && isPrivate) return false;
    if (viewFilter === "Personal view" && !isPrivate) return false;
    return !currentMember || (isPrivate ? bill.owner === currentMember.name : currentMember.access.viewSharedRecords);
  });
  const loanView = loans.filter((loan) => {
    if (viewFilter === "Shared view" && loan.visibility === "private") return false;
    if (viewFilter === "Personal view" && loan.visibility !== "private") return false;
    return !currentMember || (loan.visibility === "private" ? loan.owner === currentMember.name : currentMember.access.viewSharedRecords);
  });
  const today = todayKey();
  const upcomingBills = useMemo(() => getBillOccurrences(billView, today, addDays(today, 7), today).filter((occurrence) => occurrence.status !== "paid" && occurrence.status !== "skipped").slice(0, 3), [billView, today]);
  const forecast = useMemo(() => buildCashFlowForecast({ balance, transactions, bills: billView, loans: loanView }), [balance, transactions, billView, loanView]);

  return <><PageIntro eyebrow={`${selectedMonth} snapshot · Private by default`} title={`Good morning, ${currentUserName.split(" ")[0] || "there"}`} description="Here’s your family’s financial picture at a glance."><button className="outline-button" onClick={() => announce("Share summary link copied")}><Icon name="arrowUpRight" size={16} /> Share summary</button>{canMutate && <button className="primary-button" onClick={() => setShowModal(true)}><Icon name="plus" size={17} /> Add transaction</button>}</PageIntro>
    <div className="dashboard-filter-bar card"><div className="dashboard-filter-summary"><span className="eyebrow">Authorized view</span><strong>{viewFilter} · {memberFilter}</strong><small>Last updated just now</small></div><div className="dashboard-filters"><label>Date range<select value={dateRange} onChange={(event) => { setDateRange(event.target.value); setPeriod(event.target.value); }}><option>This month</option><option>Last 30 days</option><option>This year</option></select></label><label>Member<select value={memberFilter} onChange={(event) => setMemberFilter(event.target.value)}>{memberOptions.map((member) => <option key={member}>{member}</option>)}</select></label><label>Account<select value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}>{accountOptions.map((account) => <option key={account}>{account}</option>)}</select></label><label>View<select value={viewFilter} onChange={(event) => setViewFilter(event.target.value)}><option>Shared view</option><option>Personal view</option></select></label><button className="outline-button compact mask-button" onClick={() => setBalancesVisible(!balancesVisible)}><Icon name={balancesVisible ? "eyeOff" : "eye"} size={14} /> {balancesVisible ? "Mask balances" : "Show balances"}</button></div></div>
    <section className="dashboard-pulse card" aria-label="Family money pulse"><div className="dashboard-pulse-copy"><span className="eyebrow"><Icon name="sparkles" size={13} /> Money pulse · {dateRange}</span><h2>{surplus >= 0 ? "Your family has room to move." : "A little attention can reset this month."}</h2><p>{surplus >= 0 ? `You kept ${formatCurrency(surplus)} available after authorized spending. Keep the momentum by checking upcoming bills and shared goals.` : `Spending is ahead of income by ${formatCurrency(Math.abs(surplus))}. Review the filtered ledger and upcoming obligations together.`}</p><button className="pulse-link" onClick={() => openLedger("money pulse")}>Explore the details <Icon name="arrowUpRight" size={15} /></button></div><div className="dashboard-pulse-stats"><div><span>Available this period</span><strong>{signedMoney(surplus)}</strong><small>{savingsRate >= 0 ? savingsRate + "% kept from income" : "Needs review"}</small></div><div><span>Shared activity</span><strong>{filteredTransactions.length}</strong><small>Authorized records in view</small></div></div></section>
    <div className="control-row"><div className="month-switcher"><button aria-label="Previous month" onClick={() => setSelectedMonth(shiftDashboardMonth(selectedMonth, -1))}><Icon name="chevronRight" size={16} /></button><span>{selectedMonth}</span><button aria-label="Next month" onClick={() => setSelectedMonth(shiftDashboardMonth(selectedMonth, 1))}><Icon name="chevronRight" size={16} /></button></div><div className="view-controls"><span>View by</span><div className="select-wrap"><select value={period} onChange={(event) => { setPeriod(event.target.value); setDateRange(event.target.value); }}><option>This month</option><option>Last 30 days</option><option>This year</option></select><Icon name="chevron" size={14} /></div></div></div>
    <div className="metric-grid"><MetricCard label="Balance" value={money(balance)} change="—" detail="authorized account balance" icon="wallet" tone="teal" onClick={() => openLedger("balance")} /><MetricCard label="Income" value={balancesVisible ? "+" + formatCurrency(income) : "••••••"} change="—" detail="filtered inflows" icon="arrowDown" tone="blue" positive onClick={() => openLedger("income")} /><MetricCard label="Expenses" value={money(expenses)} change="—" detail="filtered outflows" icon="arrowUp" tone="peach" onClick={() => openLedger("expenses")} /><MetricCard label="Surplus" value={balancesVisible ? (surplus >= 0 ? "+" : "-") + formatCurrency(Math.abs(surplus)) : "••••••"} change="—" detail="income minus expenses" icon="sparkles" tone="purple" positive onClick={() => openLedger("surplus")} /><MetricCard label="Assets" value={money(assets)} change="—" detail="authorized assets" icon="trend" tone="blue" positive onClick={() => onNavigate("Net worth")} /><MetricCard label="Debt" value={money(debt)} change="—" detail="authorized liabilities" icon="card" tone="peach" onClick={() => onNavigate("Debt management")} /></div>
    <FamilyWorkspace memberFilter={memberFilter} setMemberFilter={setMemberFilter} announce={announce} members={members} goals={goals} currentUserName={currentUserName} canMutate={canMutate} />
    <div className="dashboard-grid analytics-grid"><section className="card cashflow-card"><CardHeading title="Cash flow" subtitle={selectedMonth + " · transfers excluded"} action={<div className="legend"><span><i className="legend-income" />Income</span><span><i className="legend-expense" />Expenses</span></div>} /><div className="cashflow-summary"><strong>{money(surplus)}</strong><span className={savingsRate >= 0 ? "positive-text" : "negative-text"}><Icon name={savingsRate >= 0 ? "arrowUp" : "arrowDown"} size={13} /> {Math.abs(savingsRate)}%</span><small>net cash flow</small></div><CashflowChart /></section><section className="card analytics-bar-card"><CardHeading title="Income vs expenses" subtitle="Tap a bar to open filtered detail" /><IncomeExpenseBars income={income} expenses={expenses} onOpenDetail={openLedger} /></section></div>
    <CashFlowForecast forecast={forecast} />
    <section className="card dashboard-networth-trend"><CardHeading title="Net worth trend" subtitle="Authorized assets minus liabilities" action={<button className="text-button" onClick={() => onNavigate("Net worth")}>Open net worth <Icon name="arrowUpRight" size={15} /></button>} /><button className="chart-button" onClick={() => onNavigate("Net worth")} aria-label="Open filtered net worth trend"><NetWorthChart /></button></section>
    <div className="dashboard-grid top-grid"><section className="card spending-card"><CardHeading title="Spending by category" subtitle="Where your money went" action={<button className="text-button" onClick={() => openLedger("categories")}>View transactions <Icon name="arrowUpRight" size={15} /></button>} />{spendingCategories.length ? <div className="spending-content"><button className="donut donut-button" role="img" aria-label="Spending categories chart. Open filtered transactions." onClick={() => openLedger("category spending")}><div><strong>{money(expenses)}</strong><span>total spent</span></div></button><div className="category-list">{spendingCategories.map((category) => <div className="category-row" key={category.label}><span className="category-icon" style={{ ["--category-color" as string]: category.color }}><Icon name={category.icon} size={15} /></span><span className="category-name">{category.label}</span><strong>{balancesVisible ? formatCurrency(category.amount) : "••••"}</strong><span className="category-percent">{category.percent}%</span></div>)}</div></div> : <div className="empty-state"><Icon name="chart" size={20} /><strong>No category spend in this view</strong><span>Try Shared view or add an expense.</span></div>}</section><section className="card health-card"><CardHeading title="Financial health" action={<button className="more-button" aria-label="More financial health options"><Icon name="more" size={18} /></button>} /><div className="health-score"><div className="score-ring"><div><strong>{Math.max(0, Math.min(100, 50 + Math.round(savingsRate / 2)))}</strong><span>/ 100</span></div></div><div><strong className="health-label">{savingsRate >= 20 ? "Looking good" : savingsRate >= 0 ? "Needs attention" : "Review spending"}</strong><p>Based on this view's income and authorized spending.</p></div></div><div className="health-list"><HealthItem label="Saving consistently" status={savingsRate >= 20 ? "On track" : "Review"} tone={savingsRate >= 20 ? "good" : "neutral"} /><HealthItem label="Debt-to-income ratio" status={income > 0 && debt / income < 0.5 ? "Healthy" : "Review"} tone={income > 0 && debt / income < 0.5 ? "good" : "neutral"} /><HealthItem label="Known net worth" status={formatCurrency(netWorthSummary.netWorth)} tone={netWorthSummary.netWorth >= 0 ? "good" : "neutral"} /></div><button className="text-button" onClick={() => announce("Opening your financial health details")}>See full health check <Icon name="arrowUpRight" size={15} /></button></section></div>
    <div className="dashboard-grid bottom-grid"><section className="card budget-card"><CardHeading title="Budget progress" subtitle="Authorized household budgets" action={<button className="text-button" onClick={() => onNavigate("Budgets")}>Open budgets <Icon name="arrowUpRight" size={15} /></button>} />{budgetRows.length ? budgetRows.map((row, index) => <BudgetProgress key={row.label} label={row.label} spent={row.spent} limit={row.limit} color={["mint", "blue", "purple"][index % 3]} />) : <div className="empty-state"><strong>No active budgets</strong><span>Create a budget to see planning progress.</span></div>}</section><section className="card upcoming-card"><CardHeading title="Coming up" subtitle="Next 7 days" action={<button className="text-button" onClick={() => onNavigate("Bills")}>Open bills <Icon name="arrowUpRight" size={15} /></button>} />{upcomingBills.length ? <div className="upcoming-list">{upcomingBills.map((bill) => <UpcomingItem key={bill.id} day={bill.dueDate.slice(-2)} month={monthShort(bill.dueDate)} title={bill.name} meta={`${bill.status === "due" ? "Due today" : bill.category} · ${bill.owner}`} amount={`-${formatCurrency(bill.amount)}`} color="peach" />)}</div> : <div className="empty-state"><strong>No bills due in the next 7 days</strong><span>You're clear for now.</span></div>}<div className="upcoming-total"><span>Coming up total</span><strong>{formatCurrency(upcomingBills.reduce((total, bill) => total + bill.amount, 0))}</strong></div></section></div>
    <section className="card transactions-card"><CardHeading title="Recent transactions" subtitle={filteredTransactions.length + " authorized records · transfers excluded"} action={<button className="text-button" onClick={() => openLedger("recent activity")}>View all <Icon name="arrowUpRight" size={15} /></button>} /><div className="transactions-table"><div className="table-head"><span>Transaction</span><span>Category</span><span>Date</span><span className="align-right">Amount</span><span /></div>{filteredTransactions.slice(0, 4).map((transaction, index) => <TransactionRow transaction={transaction} key={transaction.merchant + "-" + index} />)}</div></section>
  </>;
}

function IncomeExpenseBars({ income, expenses, onOpenDetail }: { income: number; expenses: number; onOpenDetail: (label: string) => void }) {
  const maxValue = Math.max(income, expenses, 1);
  return <div className="analytics-bars" role="img" aria-label={`Income ${formatCurrency(income)}, expenses ${formatCurrency(expenses)}`}><button className="bar-column" onClick={() => onOpenDetail("income")}><span className="bar-track"><i className="bar-income" style={{ height: (income / maxValue) * 100 + "%" }} /></span><strong>Income</strong><small>+{formatCurrency(income)}</small></button><button className="bar-column" onClick={() => onOpenDetail("expenses")}><span className="bar-track"><i className="bar-expense" style={{ height: (expenses / maxValue) * 100 + "%" }} /></span><strong>Expenses</strong><small>{formatCurrency(expenses)}</small></button></div>;
}

function BudgetProgress({ label, spent, limit, color }: { label: string; spent: number; limit: number; color: string }) {
  const percentage = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
  return <div className="budget-progress-row"><div className="budget-progress-copy"><span>{label}</span><strong>{formatCurrency(spent)} <small>of {formatCurrency(limit)}</small></strong></div><div className="budget-track"><i className={"budget-fill budget-" + color} style={{ width: percentage + "%" }} /></div><small>{percentage}%</small></div>;
}

function CashflowChart() {
  return <div className="chart-wrap"><svg className="cashflow-chart" viewBox="0 0 760 230" preserveAspectRatio="none" role="img" aria-label="Income and expenses cash flow trend"><path className="chart-line income-line" d="M0 158 C38 148 50 135 84 141 S135 113 168 120 S213 105 250 117 S295 91 332 104 S370 70 414 86 S463 64 500 77 S543 48 580 58 S625 32 660 49 S715 26 760 34" /><path className="chart-line expense-line" d="M0 192 C42 184 55 174 88 181 S133 157 170 172 S215 143 250 159 S294 151 330 162 S370 130 414 148 S463 124 500 138 S542 107 580 128 S622 96 660 116 S710 96 760 104" /></svg></div>;
}

function HealthItem({ label, status, tone }: { label: string; status: string; tone: string }) { return <div className="health-item"><span className={cn("health-dot", tone)}><Icon name="check" size={11} /></span><span>{label}</span><strong>{status}</strong></div>; }
function UpcomingItem({ day, month, title, meta, amount, color }: { day: string; month: string; title: string; meta: string; amount: string; color: string }) { return <div className="upcoming-item"><div className={cn("date-block", "date-" + color)}><strong>{day}</strong><span>{month}</span></div><div className="upcoming-info"><strong>{title}</strong><span>{meta}</span></div><strong className="upcoming-amount">{amount}</strong></div>; }
function addDays(value: string, days: number) { const date = new Date(`${value}T00:00:00`); date.setDate(date.getDate() + days); return date.toISOString().slice(0, 10); }
function monthShort(value: string) { return new Intl.DateTimeFormat("en-IN", { month: "short" }).format(new Date(`${value}T00:00:00`)).toUpperCase(); }
function NetWorthChart() { return <svg className="networth-chart" viewBox="0 0 740 160" preserveAspectRatio="none" role="img" aria-label="Net worth trend chart"><path d="M0 138 C45 136 67 132 102 124 S151 116 183 118 S224 105 260 100 S302 103 340 86 S380 92 423 76 S470 73 505 61 S556 64 598 46 S645 42 678 27 S713 32 740 12" fill="none" stroke="#4ba997" strokeWidth="3" /></svg>; }

function categoryVisual(label: string) {
  const index = Array.from(label).reduce((total, character) => total + character.charCodeAt(0), 0);
  return { color: ["#0F766E", "#6366F1", "#F59E0B", "#16A34A"][index % 4], icon: "tag" };
}
