import React, { useMemo, useState } from "react";
import Icon from "./components/ui/Icon.tsx";
import CardHeading from "./components/ui/CardHeading.tsx";
import PageIntro from "./components/layout/PageIntro.tsx";
import FamilyWorkspace from "./features/dashboard/FamilyWorkspace.tsx";
import MetricCard from "./features/dashboard/MetricCard.tsx";
import TransactionRow from "./features/transactions/TransactionRow.tsx";
import AddTransactionModal from "./features/transactions/AddTransactionModal.tsx";
import TransactionWorkspace from "./features/transactions/TransactionWorkspace.tsx";
import AccountWorkspace from "./features/accounts/AccountWorkspace.tsx";
import BudgetWorkspace from "./features/budgets/BudgetWorkspace.tsx";
import { categories, initialAccounts, initialBudgets, initialTransactions } from "./data/financeData.ts";
import navItems from "./data/navigation.ts";
import { cn } from "./utils/classNames.ts";
import type { Account, AccountDraft, AccountTransferDraft, Budget, BudgetDraft, Transaction, UserRole } from "./types/finance.ts";
import { serverEnforcementNotice } from "./services/accessControl.ts";
import AuthFlow from "./features/auth/AuthFlow.tsx";
import { formatCurrency } from "./utils/formatCurrency.ts";

function parseTransactionAmount(amount: string) {
  return Number(amount.replace(/[^\d.-]/g, "")) || 0;
}
function App() {
  const [authenticated, setAuthenticated] = useState(() => {
    try { return sessionStorage.getItem("finance360-authenticated") === "true"; } catch { return false; }
  });
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [selectedMonth, setSelectedMonth] = useState("November 2024");
  const [period, setPeriod] = useState("This month");
  const [showModal, setShowModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
  const [budgets, setBudgets] = useState<Budget[]>(initialBudgets);
  const [toast, setToast] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [role, setRole] = useState<UserRole>("Admin");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const monthLabel = useMemo(() => selectedMonth.split(" ")[0], [selectedMonth]);
  const announce = function (message) { setToast(message); window.setTimeout(() => setToast(""), 2800); };
  const handleNav = function (label) { setActiveNav(label); setMobileNavOpen(false); };
  const makeTransactionId = function () { return "txn-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8); };
  const makeAccountId = function () { return "acct-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8); };
  const makeBudgetId = function () { return "budget-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8); };
  const addTransaction = function (draft) {
    const formattedAmount = formatCurrency(draft.amount);
    const base = { ...draft, member: "Alex Morgan", owner: "Alex Morgan", status: "posted", icon: draft.type === "transfer" ? "split" : draft.type === "income" || draft.type === "refund" ? "briefcase" : "receipt", color: draft.type === "income" || draft.type === "refund" ? "blue" : draft.type === "transfer" ? "purple" : "mint" };
    const merchant = draft.description || draft.merchant || "Account transfer";
    if (draft.type === "transfer") {
      const outgoingId = makeTransactionId();
      const incomingId = makeTransactionId();
      const outgoing = { ...base, id: outgoingId, merchant, amount: "-" + formattedAmount, account: draft.account, destinationAccount: draft.destinationAccount, linkedTransactionId: incomingId };
      const incoming = { ...base, id: incomingId, merchant, amount: "+" + formattedAmount, account: draft.destinationAccount, destinationAccount: draft.account, linkedTransactionId: outgoingId };
      setTransactions((current) => [outgoing, incoming, ...current]);
    } else {
      const sign = draft.type === "income" || draft.type === "refund" ? "+" : "-";
      setTransactions((current) => [{ ...base, id: makeTransactionId(), merchant, amount: sign + formattedAmount }, ...current]);
    }
    setShowModal(false);
    setEditingTransaction(null);
    announce(draft.type === "transfer" ? "Linked transfer saved" : "Transaction added to your register");
  };
  const saveTransaction = function (draft) {
    if (!editingTransaction) return addTransaction(draft);
    const sign = draft.type === "transfer" ? (editingTransaction.amount.trim().startsWith("+") ? "+" : "-") : draft.type === "income" || draft.type === "refund" ? "+" : "-";
    const updated = { ...editingTransaction, ...draft, merchant: draft.description || editingTransaction.merchant, amount: sign + formatCurrency(draft.amount), status: "posted", linkedTransactionId: draft.type === "transfer" ? editingTransaction.linkedTransactionId : undefined };
    setTransactions((current) => current.filter((transaction) => !(transaction.id === editingTransaction.linkedTransactionId && draft.type !== "transfer")).map((transaction) => {
      if (transaction.id === editingTransaction.id) return updated;
      if (draft.type === "transfer" && transaction.id === editingTransaction.linkedTransactionId) {
        return { ...updated, id: transaction.id, account: draft.destinationAccount, destinationAccount: draft.account, amount: (sign === "+" ? "-" : "+") + formatCurrency(draft.amount), linkedTransactionId: editingTransaction.id };
      }
      return transaction;
    }));
    setShowModal(false);
    setEditingTransaction(null);
    announce("Transaction updated");
  };
  const deleteTransaction = function (transaction) {
    if (!window.confirm("Delete this transaction? This cannot be undone.")) return;
    const linkedIds = [transaction.id, transaction.linkedTransactionId].filter(Boolean);
    setTransactions((current) => current.filter((record) => !linkedIds.includes(record.id)));
    announce(transaction.linkedTransactionId ? "Linked transfer deleted" : "Transaction deleted");
  };
  const importTransactions = function (rows) {
    const imported = rows.flatMap((row) => {
      const formattedAmount = formatCurrency(row.amount);
      const merchant = row.merchant || row.description || "Imported transaction";
      const base = { ...row, merchant, member: "Alex Morgan", owner: row.owner || "Alex Morgan", status: "posted", icon: row.type === "transfer" ? "split" : row.type === "income" || row.type === "refund" ? "briefcase" : "receipt", color: row.type === "income" || row.type === "refund" ? "blue" : row.type === "transfer" ? "purple" : "mint" };
      if (row.type === "transfer") {
        const outgoingId = makeTransactionId();
        const incomingId = makeTransactionId();
        return [{ ...base, id: outgoingId, amount: "-" + formattedAmount, account: row.account, destinationAccount: row.destinationAccount, linkedTransactionId: incomingId }, { ...base, id: incomingId, amount: "+" + formattedAmount, account: row.destinationAccount, destinationAccount: row.account, linkedTransactionId: outgoingId }];
      }
      const sign = row.type === "income" || row.type === "refund" ? "+" : "-";
      return [{ ...base, id: makeTransactionId(), amount: sign + formattedAmount }];
    });
    setTransactions((current) => [...imported, ...current]);
    announce(imported.length + " transactions imported");
  };
  const saveAccount = function (draft: AccountDraft, existingId?: string) {
    if (existingId) {
      setAccounts((current) => current.map((account) => account.id === existingId ? { ...account, ...draft } : account));
      announce("Account details updated");
    } else {
      setAccounts((current) => [{ ...draft, id: makeAccountId(), archived: false }, ...current]);
      announce("Account added to your workspace");
    }
  };
  const archiveAccount = function (account: Account) {
    if (!account.archived && !window.confirm("Archive this account? Its linked transaction history will stay available.")) return;
    setAccounts((current) => current.map((record) => record.id === account.id ? { ...record, archived: !record.archived } : record));
    announce(account.archived ? "Account restored" : "Account archived; history preserved");
  };
  const reconcileAccount = function (account: Account, statementBalance: number) {
    setAccounts((current) => current.map((record) => record.id === account.id ? { ...record, reconciledBalance: statementBalance, lastReconciledAt: "Just now" } : record));
  };
  const transferBetweenAccounts = function (draft: AccountTransferDraft) {
    const formattedAmount = formatCurrency(draft.amount);
    const outgoingId = makeTransactionId();
    const incomingId = makeTransactionId();
    const base = { merchant: draft.description || "Account transfer", category: "Transfer", date: draft.date, type: "transfer" as const, icon: "split", color: "purple", member: "Alex Morgan", owner: "Alex Morgan", visibility: "shared" as const, status: "posted" as const, description: draft.description || "Account transfer" };
    const outgoing: Transaction = { ...base, id: outgoingId, amount: "-" + formattedAmount, account: draft.sourceAccount, destinationAccount: draft.destinationAccount, linkedTransactionId: incomingId };
    const incoming: Transaction = { ...base, id: incomingId, amount: "+" + formattedAmount, account: draft.destinationAccount, destinationAccount: draft.sourceAccount, linkedTransactionId: outgoingId };
    setTransactions((current) => [outgoing, incoming, ...current]);
    announce("Transfer posted as two linked ledger entries");
  };
  const saveBudget = function (draft: BudgetDraft, existingId?: string) {
    if (existingId) {
      setBudgets((current) => current.map((budget) => budget.id === existingId ? { ...budget, ...draft } : budget));
      announce("Budget updated");
    } else {
      setBudgets((current) => [{ ...draft, id: makeBudgetId(), history: [] }, ...current]);
      announce("Budget created");
    }
  };

  if (!authenticated) return <AuthFlow onAuthenticated={() => setAuthenticated(true)} />;

  return <div className={cn("app-shell", theme === "dark" && "theme-dark", role === "Viewer" && "viewer-mode")}>
    <aside className={cn("sidebar", mobileNavOpen && "sidebar-open", sidebarCollapsed && "collapsed")}>
      <div className="brand-lockup"><div className="brand-mark"><span /><span /><span /></div><div><strong>finance<span>360</span></strong><small>Family finance hub</small></div></div>
      <button className="sidebar-collapse" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setSidebarCollapsed(!sidebarCollapsed)}><Icon name="chevronRight" size={15} /></button>
      <div className="sidebar-section-label">Workspace</div>
      <nav className="main-nav" aria-label="Primary navigation">{navItems.map((item) => <button key={item.label} className={cn("nav-item", activeNav === item.route && "active")} onClick={() => handleNav(item.route)}><Icon name={item.icon} size={18} /><span>{item.label}</span>{item.label === "Transactions" && <em>12</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-section-label">Your space</div><button className="nav-item" onClick={() => announce("Help center opened")}><Icon name="help" size={18} /><span>Help center</span></button><div className="upgrade-card"><div className="upgrade-icon"><Icon name="sparkles" size={16} /></div><strong>Make money feel simple.</strong><p>Invite your family and stay in sync.</p><button onClick={() => announce("Invite link copied")}>Invite family <Icon name="arrowUpRight" size={14} /></button></div><div className="user-row"><div className="avatar avatar-small">AM</div><div><strong>Alex Morgan</strong><small>{role} workspace role</small></div><Icon name="more" size={17} /></div></div>
    </aside>
    {mobileNavOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    <main className="main-content">
      <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Icon name="menu" size={21} /></button><button className="workspace-switcher" onClick={() => announce("Workspace switcher opened")}><span className="workspace-avatar">FM</span><span><strong>Morgan family</strong><small>Personal workspace</small></span><Icon name="chevron" size={14} /></button><div className="breadcrumb"><span>Family workspace</span><Icon name="chevronRight" size={14} /><strong>{activeNav}</strong></div><div className="topbar-actions"><label className="global-search"><Icon name="search" size={17} /><span className="sr-only">Search your family finances</span><input aria-label="Search your family finances" placeholder="Search family finances" onKeyDown={(event) => { if (event.key === "Enter") announce("Search is ready for your transactions"); }} /></label><button className="quick-add-header" onClick={() => setShowModal(true)}><Icon name="plus" size={16} /> <span>Quick add</span></button><button className="icon-button theme-button" aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} onClick={() => setTheme(theme === "light" ? "dark" : "light")}><Icon name={theme === "light" ? "moon" : "sun"} size={18} /></button><button className="icon-button notification-button" aria-label="Notifications" onClick={() => announce("You have 3 new notifications")}><Icon name="bell" size={19} /><i /></button><div className="topbar-divider" /><label className="role-switcher"><span className="sr-only">Preview role</span><select value={role} onChange={(event) => setRole(event.target.value as UserRole)} aria-label="Preview workspace role"><option>Admin</option><option>Member</option><option>Viewer</option></select></label><button className="topbar-profile" onClick={() => announce("Profile menu opened")}><div className="avatar">AM</div><span className="profile-label"><strong>Alex Morgan</strong><small>{role}</small></span><Icon name="chevron" size={14} /></button></div></header>
      <div className="content-wrap">
        {activeNav === "Dashboard" ? <Dashboard monthLabel={monthLabel} period={period} setPeriod={setPeriod} selectedMonth={selectedMonth} setSelectedMonth={setSelectedMonth} setShowModal={setShowModal} transactions={transactions} onNavigate={handleNav} announce={announce} /> : activeNav === "Transactions" ? <TransactionWorkspace transactions={transactions} onCreate={() => { setEditingTransaction(null); setShowModal(true); }} onEdit={(transaction) => { setEditingTransaction(transaction); setShowModal(true); }} onDelete={deleteTransaction} onImport={importTransactions} announce={announce} /> : activeNav === "Accounts" ? <AccountWorkspace accounts={accounts} transactions={transactions} onSaveAccount={saveAccount} onArchive={archiveAccount} onReconcile={reconcileAccount} onTransfer={transferBetweenAccounts} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} /> : activeNav === "Budgets" ? <BudgetWorkspace budgets={budgets} transactions={transactions} onSaveBudget={saveBudget} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} /> : activeNav === "Financial calendar" ? <CalendarView monthLabel={monthLabel} announce={announce} /> : activeNav === "Debt management" ? <DebtView announce={announce} /> : activeNav === "Annual reports" ? <ReportsView announce={announce} /> : activeNav === "Net worth" ? <NetWorthView announce={announce} /> : <FeatureView label={activeNav} role={role} announce={announce} />}
      </div>
    </main>
    {showModal && <AddTransactionModal accounts={accounts} initialTransaction={editingTransaction} onClose={() => { setShowModal(false); setEditingTransaction(null); }} onAdd={saveTransaction} />}
    {toast && <div className="toast"><span className="toast-check"><Icon name="check" size={14} /></span>{toast}</div>}
  </div>;
}

function FeatureView({ label, role, announce }) {
  const viewerRestricted = role === "Viewer";
  return <><PageIntro eyebrow="Family finance workspace" title={label} description={viewerRestricted ? "This workspace area is not available for your current role." : "Bring this part of your family's financial plan into one shared view."}><button className={viewerRestricted ? "outline-button" : "primary-button"} onClick={() => announce(viewerRestricted ? "Access request sent to an administrator" : label + " setup opened")}><Icon name={viewerRestricted ? "lock" : "plus"} size={16} /> {viewerRestricted ? "Request access" : "Set up " + label.toLowerCase()}</button></PageIntro>{viewerRestricted ? <AccessDeniedState label={label} /> : <section className="card feature-placeholder"><div className="feature-placeholder-icon"><Icon name="sparkles" size={20} /></div><div><h2>{label} is ready for your family</h2><p>Connect records, define sharing rules, and keep everyone aligned in the Morgan family workspace.</p><small>{serverEnforcementNotice}</small></div></section>}</>;
}

function AccessDeniedState({ label }) {
  return <section className="card access-denied" role="alert"><div className="access-denied-icon"><Icon name="lock" size={22} /></div><div><span className="eyebrow">Access denied</span><h2>{label} is restricted for Viewer role</h2><p>You can view authorized shared records, but you cannot manage this area. Ask an Admin to grant access or change your workspace role.</p><small>{serverEnforcementNotice}</small></div></section>;
}

function Dashboard({ monthLabel, period, setPeriod, selectedMonth, setSelectedMonth, setShowModal, transactions, onNavigate, announce }) {
  const [memberFilter, setMemberFilter] = useState("Everyone");
  const [accountFilter, setAccountFilter] = useState("All accounts");
  const [viewFilter, setViewFilter] = useState("Shared view");
  const [dateRange, setDateRange] = useState(period);
  const [balancesVisible, setBalancesVisible] = useState(true);
  const memberOptions: string[] = ["Everyone", ...Array.from(new Set(transactions.map((transaction) => transaction.member).filter(Boolean) as string[]))];
  const accountOptions: string[] = ["All accounts", ...Array.from(new Set(transactions.map((transaction) => transaction.account).filter(Boolean) as string[]))];
  const filteredTransactions = transactions.filter((transaction) => {
    const memberMatches = memberFilter === "Everyone" || transaction.member === memberFilter;
    const accountMatches = accountFilter === "All accounts" || transaction.account === accountFilter;
    const viewMatches = viewFilter === "Shared view" ? transaction.visibility !== "private" : transaction.visibility === "private";
    return memberMatches && accountMatches && viewMatches;
  });
  const income = filteredTransactions.filter((transaction) => transaction.type === "income").reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const expenseTotal = filteredTransactions.filter((transaction) => transaction.type === "expense").reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const refundTotal = filteredTransactions.filter((transaction) => transaction.type === "refund").reduce((total, transaction) => total + Math.abs(parseTransactionAmount(transaction.amount)), 0);
  const expenses = Math.max(0, expenseTotal - refundTotal);
  const surplus = income - expenses;
  const balance = 177190.83 + surplus;
  const debt = 72760;
  const assets = balance + debt;
  const money = (amount: number) => balancesVisible ? formatCurrency(amount) : "••••••";
  const openLedger = (label: string) => { announce("Opening filtered ledger for " + label); onNavigate("Transactions"); };
  return <><PageIntro eyebrow="Saturday, November 30, 2024" title="Good morning, Alex" description="Here’s your family’s financial picture at a glance."><button className="outline-button" onClick={() => announce("Share summary link copied")}><Icon name="arrowUpRight" size={16} /> Share summary</button><button className="primary-button" onClick={() => setShowModal(true)}><Icon name="plus" size={17} /> Add transaction</button></PageIntro>
    <div className="dashboard-filter-bar card"><div className="dashboard-filter-summary"><span className="eyebrow">Authorized view</span><strong>{viewFilter} · {memberFilter}</strong><small>Last updated just now</small></div><div className="dashboard-filters"><label>Date range<select value={dateRange} onChange={(event) => { setDateRange(event.target.value); setPeriod(event.target.value); }}><option>This month</option><option>Last 30 days</option><option>This year</option></select></label><label>Member<select value={memberFilter} onChange={(event) => setMemberFilter(event.target.value)}>{memberOptions.map((member) => <option key={member}>{member}</option>)}</select></label><label>Account<select value={accountFilter} onChange={(event) => setAccountFilter(event.target.value)}>{accountOptions.map((account) => <option key={account}>{account}</option>)}</select></label><label>View<select value={viewFilter} onChange={(event) => setViewFilter(event.target.value)}><option>Shared view</option><option>Personal view</option></select></label><button className="outline-button compact mask-button" onClick={() => setBalancesVisible(!balancesVisible)}><Icon name={balancesVisible ? "eyeOff" : "eye"} size={14} /> {balancesVisible ? "Mask balances" : "Show balances"}</button></div></div>
    <div className="control-row"><div className="month-switcher"><button aria-label="Previous month" onClick={() => setSelectedMonth(selectedMonth === "November 2024" ? "October 2024" : "November 2024")}><Icon name="chevronRight" size={16} /></button><span>{selectedMonth}</span><button aria-label="Next month" onClick={() => setSelectedMonth(selectedMonth === "October 2024" ? "November 2024" : "December 2024")}><Icon name="chevronRight" size={16} /></button></div><div className="view-controls"><span>View by</span><div className="select-wrap"><select value={period} onChange={(event) => { setPeriod(event.target.value); setDateRange(event.target.value); }}><option>This month</option><option>Last 30 days</option><option>This year</option></select><Icon name="chevron" size={14} /></div></div></div>
    <div className="metric-grid"><MetricCard label="Balance" value={money(balance)} change="8.4%" detail="filtered balance" icon="wallet" tone="teal" onClick={() => openLedger("balance")} /><MetricCard label="Income" value={balancesVisible ? "+" + formatCurrency(income) : "••••••"} change="12.8%" detail="filtered inflows" icon="arrowDown" tone="blue" positive onClick={() => openLedger("income")} /><MetricCard label="Expenses" value={money(expenses)} change="4.2%" detail="filtered outflows" icon="arrowUp" tone="peach" onClick={() => openLedger("expenses")} /><MetricCard label="Surplus" value={balancesVisible ? (surplus >= 0 ? "+" : "-") + formatCurrency(Math.abs(surplus)) : "••••••"} change="3.1%" detail="income minus expenses" icon="sparkles" tone="purple" positive onClick={() => openLedger("surplus")} /><MetricCard label="Assets" value={money(assets)} change="11.6%" detail="authorized assets" icon="trend" tone="blue" positive onClick={() => onNavigate("Net worth")} /><MetricCard label="Debt" value={money(debt)} change="2.4%" detail="authorized liabilities" icon="card" tone="peach" onClick={() => onNavigate("Debt management")} /></div>
    <FamilyWorkspace memberFilter={memberFilter} setMemberFilter={setMemberFilter} announce={announce} />
    <div className="dashboard-grid analytics-grid"><section className="card cashflow-card"><CardHeading title="Cash flow" subtitle={monthLabel + " 2024 · transfers excluded"} action={<div className="legend"><span><i className="legend-income" />Income</span><span><i className="legend-expense" />Expenses</span></div>} /><div className="cashflow-summary"><strong>{money(surplus)}</strong><span className="positive-text"><Icon name="arrowUp" size={13} /> 8.2%</span><small>net cash flow</small></div><CashflowChart onOpenDetail={() => openLedger("cash flow")} /></section><section className="card analytics-bar-card"><CardHeading title="Income vs expenses" subtitle="Tap a bar to open filtered detail" /><IncomeExpenseBars income={income} expenses={expenses} onOpenDetail={openLedger} /></section></div>
    <section className="card dashboard-networth-trend"><CardHeading title="Net worth trend" subtitle="Authorized assets minus liabilities" action={<button className="text-button" onClick={() => onNavigate("Net worth")}>Open net worth <Icon name="arrowUpRight" size={15} /></button>} /><button className="chart-button" onClick={() => onNavigate("Net worth")} aria-label="Open filtered net worth trend"><NetWorthChart /></button></section>
    <div className="dashboard-grid top-grid"><section className="card spending-card"><CardHeading title="Spending by category" subtitle="Where your money went" action={<button className="text-button" onClick={() => openLedger("categories")}>View transactions <Icon name="arrowUpRight" size={15} /></button>} /><div className="spending-content"><button className="donut donut-button" role="img" aria-label="Spending categories chart. Open filtered transactions." onClick={() => openLedger("category spending")}><div><strong>{money(expenses)}</strong><span>total spent</span></div></button><div className="category-list">{categories.map((category) => <div className="category-row" key={category.label}><span className="category-icon" style={{ ["--category-color" as string]: category.color }}><Icon name={category.icon} size={15} /></span><span className="category-name">{category.label}</span><strong>{balancesVisible ? category.amount : "••••"}</strong><span className="category-percent">{category.percent}%</span></div>)}</div></div></section><section className="card health-card"><CardHeading title="Financial health" action={<button className="more-button" aria-label="More financial health options"><Icon name="more" size={18} /></button>} /><div className="health-score"><div className="score-ring"><div><strong>82</strong><span>/ 100</span></div></div><div><strong className="health-label">Looking good</strong><p>Your finances are in a healthy place this month.</p></div></div><div className="health-list"><HealthItem label="Saving consistently" status="On track" tone="good" /><HealthItem label="Debt-to-income ratio" status="Healthy" tone="good" /><HealthItem label="Emergency fund" status="4.2 months" tone="neutral" /></div><button className="text-button" onClick={() => announce("Opening your financial health details")}>See full health check <Icon name="arrowUpRight" size={15} /></button></section></div>
    <div className="dashboard-grid bottom-grid"><section className="card budget-card"><CardHeading title="Budget progress" subtitle="Authorized household budgets" action={<button className="text-button" onClick={() => onNavigate("Budgets")}>Open budgets <Icon name="arrowUpRight" size={15} /></button>} /><BudgetProgress label="Home & utilities" spent={1940} limit={2400} color="mint" /><BudgetProgress label="Food & dining" spent={1236} limit={1800} color="blue" /><BudgetProgress label="Transport" spent={820} limit={1200} color="purple" /></section><section className="card upcoming-card"><CardHeading title="Coming up" subtitle="Next 7 days" action={<button className="text-button" onClick={() => onNavigate("Financial calendar")}>Open calendar <Icon name="arrowUpRight" size={15} /></button>} /><div className="upcoming-list"><UpcomingItem day="02" month="DEC" title="Mortgage payment" meta="Tomorrow · Housing" amount="-₹1,850.00" icon="home" color="peach" /><UpcomingItem day="05" month="DEC" title="Electricity bill" meta="Thu · Utilities" amount="-₹142.80" icon="sparkles" color="yellow" /><UpcomingItem day="07" month="DEC" title="Car loan" meta="Sat · Debt payment" amount="-₹420.00" icon="transport" color="purple" /></div><div className="upcoming-total"><span>Coming up total</span><strong>₹2,412.80</strong></div></section></div>
    <section className="card transactions-card"><CardHeading title="Recent transactions" subtitle={filteredTransactions.length + " authorized records · transfers excluded"} action={<button className="text-button" onClick={() => openLedger("recent activity")}>View all <Icon name="arrowUpRight" size={15} /></button>} /><div className="transactions-table"><div className="table-head"><span>Transaction</span><span>Category</span><span>Date</span><span className="align-right">Amount</span><span /></div>{filteredTransactions.slice(0, 4).map((transaction, index) => <TransactionRow transaction={transaction} key={transaction.merchant + "-" + index} />)}</div></section>
  </>;
}

function IncomeExpenseBars({ income, expenses, onOpenDetail }) {
  const maxValue = Math.max(income, expenses, 1);
  return <div className="analytics-bars" role="img" aria-label={"Income " + formatCurrency(income) + ", expenses " + formatCurrency(expenses)}><button className="bar-column" onClick={() => onOpenDetail("income")}><span className="bar-track"><i className="bar-income" style={{ height: (income / maxValue) * 100 + "%" }} /></span><strong>Income</strong><small>+{formatCurrency(income)}</small></button><button className="bar-column" onClick={() => onOpenDetail("expenses")}><span className="bar-track"><i className="bar-expense" style={{ height: (expenses / maxValue) * 100 + "%" }} /></span><strong>Expenses</strong><small>{formatCurrency(expenses)}</small></button></div>;
}

function BudgetProgress({ label, spent, limit, color }) {
  const percentage = Math.min(100, Math.round((spent / limit) * 100));
  return <button className="budget-progress-row" onClick={() => undefined}><div className="budget-progress-copy"><span>{label}</span><strong>{formatCurrency(spent)} <small>of {formatCurrency(limit)}</small></strong></div><div className="budget-track"><i className={"budget-fill budget-" + color} style={{ width: percentage + "%" }} /></div><small>{percentage}%</small></button>;
}

function CashflowChart({ onOpenDetail }) {
  return <div className="chart-wrap"><svg className="cashflow-chart" viewBox="0 0 760 230" preserveAspectRatio="none" role="img" aria-label="Income and expenses cash flow chart"><defs><linearGradient id="incomeFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#75cdbd" stopOpacity=".22" /><stop offset="100%" stopColor="#75cdbd" stopOpacity="0" /></linearGradient><linearGradient id="expenseFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f7ad8d" stopOpacity=".17" /><stop offset="100%" stopColor="#f7ad8d" stopOpacity="0" /></linearGradient></defs><g className="chart-grid"><path d="M0 24H760M0 78H760M0 132H760M0 186H760" /></g><path className="chart-area income-area" d="M0 158 C38 148 50 135 84 141 S135 113 168 120 S213 105 250 117 S295 91 332 104 S370 70 414 86 S463 64 500 77 S543 48 580 58 S625 32 660 49 S715 26 760 34 V230H0Z" fill="url(#incomeFill)" /><path className="chart-line income-line" d="M0 158 C38 148 50 135 84 141 S135 113 168 120 S213 105 250 117 S295 91 332 104 S370 70 414 86 S463 64 500 77 S543 48 580 58 S625 32 660 49 S715 26 760 34" /><path className="chart-area expense-area" d="M0 192 C42 184 55 174 88 181 S133 157 170 172 S215 143 250 159 S294 151 330 162 S370 130 414 148 S463 124 500 138 S542 107 580 128 S622 96 660 116 S710 96 760 104 V230H0Z" fill="url(#expenseFill)" /><path className="chart-line expense-line" d="M0 192 C42 184 55 174 88 181 S133 157 170 172 S215 143 250 159 S294 151 330 162 S370 130 414 148 S463 124 500 138 S542 107 580 128 S622 96 660 116 S710 96 760 104" /><g className="chart-labels"><text x="0" y="222">Nov 1</text><text x="120" y="222">Nov 6</text><text x="240" y="222">Nov 11</text><text x="360" y="222">Nov 16</text><text x="480" y="222">Nov 21</text><text x="600" y="222">Nov 26</text><text x="714" y="222">Nov 30</text></g></svg></div>;
}

function HealthItem({ label, status, tone }) {
  return <div className="health-item"><span className={cn("health-dot", tone)}><Icon name="check" size={11} /></span><span>{label}</span><strong>{status}</strong></div>;
}

function UpcomingItem({ day, month, title, meta, amount, icon, color }) {
  return <div className="upcoming-item"><div className={cn("date-block", "date-" + color)}><strong>{day}</strong><span>{month}</span></div><div className="upcoming-info"><strong>{title}</strong><span>{meta}</span></div><strong className="upcoming-amount">{amount}</strong></div>;
}

function TransactionsView({ transactions, setShowModal, announce }) {
  return <><PageIntro eyebrow="Your money, in one place" title="Transaction register" description="Keep track of every inflow and outflow across your family accounts."><button className="outline-button" onClick={() => announce("Export prepared for download")}><Icon name="download" size={16} /> Export</button><button className="primary-button" onClick={() => setShowModal(true)}><Icon name="plus" size={17} /> Add transaction</button></PageIntro><div className="stats-strip"><div><span>Total this month</span><strong>₹7,982.40</strong><small className="negative-text">4.2% more than October</small></div><div><span>Income</span><strong className="income-amount">+₹12,640.00</strong><small className="positive-text">12.8% vs. last month</small></div><div><span>Transactions</span><strong>48</strong><small>Across 5 accounts</small></div><div><span>Needs review</span><strong>3</strong><small className="negative-text">Requires attention</small></div></div><section className="card full-table-card"><div className="table-toolbar"><div className="search-field"><Icon name="search" size={17} /><input placeholder="Search transactions" /></div><div className="toolbar-actions"><button className="outline-button compact"><Icon name="filter" size={16} /> Filters</button><button className="outline-button compact">November 2024 <Icon name="chevron" size={14} /></button></div></div><div className="transactions-table large-table"><div className="table-head"><span>Transaction</span><span>Category</span><span>Date</span><span className="align-right">Amount</span><span /></div>{transactions.concat(initialTransactions).map((transaction, index) => <TransactionRow transaction={transaction} key={transaction.merchant + "-" + index} />)}</div></section></>;
}

function CalendarView({ monthLabel, announce }) {
  const days = Array.from({ length: 35 }, (_, index) => index - 4);
  return <><PageIntro eyebrow="Plan ahead" title="Financial calendar" description="See bills, paydays, subscriptions, and family milestones before they happen."><button className="outline-button" onClick={() => announce("Calendar synced successfully")}><Icon name="refresh" size={16} /> Sync calendar</button><button className="primary-button" onClick={() => announce("New reminder flow opened")}><Icon name="plus" size={17} /> Add reminder</button></PageIntro><div className="calendar-layout"><section className="card calendar-card"><div className="calendar-title"><div><h2>November 2024</h2><p>All family events and payments</p></div><div className="calendar-nav"><button><Icon name="chevronRight" size={16} /></button><button className="next"><Icon name="chevronRight" size={16} /></button></div></div><div className="calendar-week"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div><div className="calendar-grid">{days.map((day, index) => <div className={cn("calendar-day", (day < 1 || day > 30) && "muted-day", day === 30 && "today-day")} key={day + "-" + index}>{day > 0 && day <= 30 && <><strong>{day}</strong>{[2, 5, 7, 15, 22, 28].includes(day) && <span className={"calendar-event event-" + (day % 3)} />}{[2, 7, 15].includes(day) && <small>{day === 2 ? "Mortgage" : day === 7 ? "Car loan" : "Payday"}</small>}</>}</div>)}</div></section><aside className="card calendar-agenda"><CardHeading title={monthLabel + " agenda"} subtitle="Upcoming commitments" /><div className="agenda-list"><AgendaItem date="02" month="DEC" title="Mortgage payment" detail="Housing · Scheduled" amount="₹1,850.00" color="peach" /><AgendaItem date="05" month="DEC" title="Electricity bill" detail="Utilities · Estimated" amount="₹142.80" color="yellow" /><AgendaItem date="07" month="DEC" title="Car loan payment" detail="Debt · Scheduled" amount="₹420.00" color="purple" /><AgendaItem date="15" month="DEC" title="Alex's payday" detail="Income · Acme Studio" amount="+₹4,280.00" color="mint" income /></div><button className="text-button full-width" onClick={() => announce("Reminder settings opened")}>Manage reminders <Icon name="arrowUpRight" size={15} /></button></aside></div></>;
}

function AgendaItem({ date, month, title, detail, amount, color, income = false }) { return <div className="agenda-item"><div className={cn("agenda-date", "agenda-" + color)}><strong>{date}</strong><span>{month}</span></div><div className="agenda-copy"><strong>{title}</strong><span>{detail}</span></div><strong className={income ? "income-amount" : ""}>{amount}</strong></div>; }

function DebtView({ announce }) {
  return <><PageIntro eyebrow="A clear path forward" title="Debt management" description="Track balances, interest, and payoff progress for every family debt."><button className="outline-button" onClick={() => announce("Debt report exported")}><Icon name="download" size={16} /> Export report</button><button className="primary-button" onClick={() => announce("Add debt flow opened")}><Icon name="plus" size={17} /> Add debt</button></PageIntro><div className="debt-overview"><div className="card debt-hero"><div className="debt-hero-copy"><span className="eyebrow">Total outstanding</span><strong>₹48,260.00</strong><p>You're <span className="positive-text">₹2,140.00 ahead</span> of your payoff plan.</p></div><div className="debt-progress"><div className="progress-ring"><div><strong>31%</strong><span>paid off</span></div></div></div></div><div className="card mini-stat"><span>Monthly payments</span><strong>₹2,712.80</strong><small>Across 3 debts</small><Icon name="card" size={21} /></div><div className="card mini-stat"><span>Interest saved</span><strong>₹3,840.00</strong><small>With your current plan</small><Icon name="sparkles" size={21} /></div></div><section className="card debt-list-card"><CardHeading title="Your debts" subtitle="Updated a few seconds ago" action={<button className="text-button" onClick={() => announce("Payoff calculator opened")}>Open payoff calculator <Icon name="arrowUpRight" size={15} /></button>} /><div className="debt-table"><div className="debt-head"><span>Debt</span><span>Balance</span><span>Interest rate</span><span>Progress</span><span>Next payment</span><span /></div><DebtRow name="Home mortgage" type="Home loan" balance="₹34,500.00" rate="3.75%" progress="42%" payment="₹1,850.00" icon="home" color="peach" /><DebtRow name="Toyota RAV4 loan" type="Auto loan" balance="₹10,560.00" rate="5.20%" progress="38%" payment="₹420.00" icon="transport" color="purple" /><DebtRow name="Student loan" type="Education" balance="₹3,200.00" rate="4.10%" progress="64%" payment="₹442.80" icon="briefcase" color="mint" /></div></section></>;
}

function DebtRow({ name, type, balance, rate, progress, payment, icon, color }) { return <div className="debt-row"><div className="debt-name"><span className={cn("debt-icon", "debt-icon-" + color)}><Icon name={icon} size={16} /></span><div><strong>{name}</strong><small>{type}</small></div></div><strong>{balance}</strong><span>{rate}</span><div className="debt-progress-bar"><div style={{ width: progress }} /><small>{progress}</small></div><strong>{payment}</strong><button className="more-button"><Icon name="more" size={17} /></button></div>; }

function ReportsView({ announce }) {
  const reports = [{ title: "2024 Annual financial report", date: "Jan 01 – Dec 31, 2024", type: "Annual summary", color: "mint" }, { title: "November 2024 monthly report", date: "Nov 01 – Nov 30, 2024", type: "Monthly summary", color: "purple" }, { title: "Q3 spending review", date: "Jul 01 – Sep 30, 2024", type: "Quarterly review", color: "peach" }];
  return <><PageIntro eyebrow="Your financial story" title="Annual reports" description="Turn your family’s financial activity into clear, shareable snapshots."><button className="outline-button" onClick={() => announce("Report preferences opened")}><Icon name="settings" size={16} /> Report settings</button><button className="primary-button" onClick={() => announce("New report is being prepared")}><Icon name="plus" size={17} /> Create report</button></PageIntro><div className="report-highlight card"><div className="report-highlight-copy"><span className="eyebrow">2024 in review</span><h2>Your family saved <strong>₹36,421.00</strong> this year</h2><p>That's a 14.8% improvement over 2023. Keep building the momentum.</p><button className="light-button" onClick={() => announce("2024 annual report opened")}>Open annual report <Icon name="arrowUpRight" size={15} /></button></div><div className="report-bars"><span style={{ height: "42%" }} /><span style={{ height: "60%" }} /><span style={{ height: "52%" }} /><span style={{ height: "70%" }} /><span style={{ height: "64%" }} /><span style={{ height: "82%" }} /><span style={{ height: "76%" }} /><span style={{ height: "94%" }} /><span style={{ height: "88%" }} /><span style={{ height: "100%" }} /><span style={{ height: "96%" }} /><span style={{ height: "100%" }} /></div></div><section className="card reports-list"><CardHeading title="Saved reports" subtitle="Ready whenever you need them" /><div className="report-list">{reports.map((report) => <div className="report-row" key={report.title}><div className={cn("report-icon", "report-" + report.color)}><Icon name="chart" size={18} /></div><div className="report-copy"><strong>{report.title}</strong><span>{report.date} · {report.type}</span></div><span className="report-status"><i /> Ready</span><button className="outline-button compact" onClick={() => announce(report.title + " downloaded")}><Icon name="download" size={15} /> Download</button><button className="more-button"><Icon name="more" size={17} /></button></div>)}</div></section></>;
}

function NetWorthView({ announce }) {
  return <><PageIntro eyebrow="The big picture" title="Net worth" description="Watch the value of everything your family owns, minus what you owe."><button className="outline-button" onClick={() => announce("Net worth snapshot shared")}><Icon name="arrowUpRight" size={16} /> Share snapshot</button><button className="primary-button" onClick={() => announce("Asset flow opened")}><Icon name="plus" size={17} /> Add asset</button></PageIntro><div className="networth-grid"><div className="card networth-total"><div className="metric-top"><span>Current net worth</span><span className="metric-icon"><Icon name="wallet" size={16} /></span></div><strong>₹2,84,190.62</strong><div className="networth-change"><span className="positive-text"><Icon name="arrowUp" size={12} /> 11.6%</span><small>since January 2024</small></div><NetWorthChart /></div><div className="card breakdown-card"><CardHeading title="Balance sheet" subtitle="What makes up your net worth" /><div className="breakdown-list"><Breakdown label="Cash & investments" value="₹1,82,450.00" percent="64%" color="mint" /><Breakdown label="Property" value="₹1,50,000.00" percent="53%" color="blue" /><Breakdown label="Vehicles" value="₹24,500.00" percent="9%" color="purple" /><Breakdown label="Total debt" value="-₹72,760.00" percent="-26%" color="peach" /></div><button className="text-button" onClick={() => announce("Asset and liability manager opened")}>Manage balance sheet <Icon name="arrowUpRight" size={15} /></button></div></div><section className="card milestones-card"><CardHeading title="Your progress" subtitle="Net worth milestones" /><div className="milestones"><div className="milestone done"><span><Icon name="check" size={15} /></span><div><strong>First ₹1 lakh</strong><small>Achieved Mar 2022</small></div></div><div className="milestone done"><span><Icon name="check" size={15} /></span><div><strong>Debt below ₹50k</strong><small>Achieved Nov 2024</small></div></div><div className="milestone current"><span>₹3L</span><div><strong>Next milestone</strong><small>₹15,809 to go</small></div></div><div className="milestone future"><span>₹5L</span><div><strong>Long-term goal</strong><small>Keep investing steadily</small></div></div></div></section></>;
}

function NetWorthChart() {
  return <svg className="networth-chart" viewBox="0 0 740 160" preserveAspectRatio="none" role="img" aria-label="Net worth trend chart from January to November 2024"><defs><linearGradient id="netWorthFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#71c4b4" stopOpacity=".3" /><stop offset="100%" stopColor="#71c4b4" stopOpacity="0" /></linearGradient></defs><path d="M0 138 C45 136 67 132 102 124 S151 116 183 118 S224 105 260 100 S302 103 340 86 S380 92 423 76 S470 73 505 61 S556 64 598 46 S645 42 678 27 S713 32 740 12 V160H0Z" fill="url(#netWorthFill)" /><path d="M0 138 C45 136 67 132 102 124 S151 116 183 118 S224 105 260 100 S302 103 340 86 S380 92 423 76 S470 73 505 61 S556 64 598 46 S645 42 678 27 S713 32 740 12" fill="none" stroke="#4ba997" strokeWidth="3" /><g className="chart-labels"><text x="0" y="155">Jan</text><text x="138" y="155">Mar</text><text x="285" y="155">May</text><text x="430" y="155">Jul</text><text x="575" y="155">Sep</text><text x="710" y="155">Nov</text></g></svg>;
}

function Breakdown({ label, value, percent, color }) { return <div className="breakdown-row"><span className={"breakdown-dot dot-" + color} /><span>{label}</span><strong>{value}</strong><small>{percent}</small></div>; }

export default App;
