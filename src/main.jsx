import { StrictMode, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const navItems = [
  { label: "Overview", icon: "grid" },
  { label: "Transactions", icon: "receipt" },
  { label: "Financial calendar", icon: "calendar" },
  { label: "Debt management", icon: "card" },
  { label: "Annual reports", icon: "chart" },
  { label: "Net worth", icon: "wallet" },
];

const categories = [
  { label: "Home & utilities", amount: "$1,940", percent: 36, color: "#f6a37e", icon: "home" },
  { label: "Food & dining", amount: "$1,236", percent: 24, color: "#70c6b5", icon: "food" },
  { label: "Transport", amount: "$820", percent: 16, color: "#9489e3", icon: "transport" },
  { label: "Lifestyle", amount: "$690", percent: 13, color: "#f4cf70", icon: "sparkles" },
];

const initialTransactions = [
  { merchant: "Whole Foods Market", category: "Groceries", date: "Today, 9:42 AM", amount: "-$86.42", type: "expense", icon: "food", color: "mint" },
  { merchant: "Acme Studio", category: "Salary", date: "Nov 28, 2024", amount: "+$4,280.00", type: "income", icon: "briefcase", color: "blue" },
  { merchant: "Netflix", category: "Entertainment", date: "Nov 27, 2024", amount: "-$17.99", type: "expense", icon: "play", color: "red" },
  { merchant: "Shell Gas Station", category: "Transport", date: "Nov 26, 2024", amount: "-$64.10", type: "expense", icon: "transport", color: "purple" },
];

const familyMembers = [
  { name: "Alex Morgan", role: "You · Owner", initials: "AM", tone: "orange", state: "All set" },
  { name: "Jamie Morgan", role: "Partner", initials: "JM", tone: "purple", state: "2 tasks" },
  { name: "Taylor Morgan", role: "Teen account", initials: "TM", tone: "blue", state: "On track" },
  { name: "Sam Morgan", role: "Child savings", initials: "SM", tone: "mint", state: "Growing" },
];

const cn = function () { return Array.from(arguments).filter(Boolean).join(" "); };

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: strokeWidth, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    receipt: <><path d="M5 3.5h14v17l-3-1.8-4 1.8-4-1.8-3 1.8z" /><path d="M8.5 8h7M8.5 12h7M8.5 16h3" /></>,
    calendar: <><rect x="3" y="4.5" width="18" height="16" rx="2" /><path d="M16 2.5v4M8 2.5v4M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01" /></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18M7 15h3" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 3-4 3 2 5-7" /><path d="M17 6h2v2" /></>,
    wallet: <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H19a2 2 0 0 1 2 2v13H6.5A2.5 2.5 0 0 1 4 16.5z" /><path d="M4 7h15M16 13h5M17.5 13h.01" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 1.7-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.04 1.55V20h-2.4v-.2a1.7 1.7 0 0 0-1.04-1.55 1.7 1.7 0 0 0-1.88.34l-.06.06-1.7-1.7.06-.06A1.7 1.7 0 0 0 8.4 15a1.7 1.7 0 0 0-1.55-1.04h-.2v-2.4h.2A1.7 1.7 0 0 0 8.4 10a1.7 1.7 0 0 0-.34-1.88L8 8.06l1.7-1.7.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 12.68 5.2V5h2.4v.2a1.7 1.7 0 0 0 1.04 1.55A1.7 1.7 0 0 0 18 6.4l.06-.06 1.7 1.7-.06.06A1.7 1.7 0 0 0 19.4 10a1.7 1.7 0 0 0 1.55 1.04h.2v2.4h-.2A1.7 1.7 0 0 0 19.4 15Z" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.7 9a2.35 2.35 0 1 1 3.78 1.87c-.85.63-1.48 1.06-1.48 2.13M12 16.5h.01" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.6" /><path d="m16 16 4.5 4.5" /></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    chevron: <path d="m7 9 5 5 5-5" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
    arrowUp: <><path d="M12 19V5M6 11l6-6 6 6" /></>,
    arrowDown: <><path d="M12 5v14M18 13l-6 6-6-6" /></>,
    arrowUpRight: <><path d="M7 17 17 7M8 7h9v9" /></>,
    more: <><circle cx="5" cy="12" r=".8" fill="currentColor" /><circle cx="12" cy="12" r=".8" fill="currentColor" /><circle cx="19" cy="12" r=".8" fill="currentColor" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    sparkles: <><path d="m12 3 1.3 4.7L18 9l-4.7 1.3L12 15l-1.3-4.7L6 9l4.7-1.3zM19 15l.6 2.4L22 18l-2.4.6L19 21l-.6-2.4L16 18l2.4-.6z" /></>,
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" /><path d="M9 21v-7h6v7" /></>,
    food: <><path d="M6 3v8M3.5 3v5.5a2.5 2.5 0 0 0 5 0V3M6 11v10M17 3v18M17 3c2 2 3 4.5 3 7h-3" /></>,
    transport: <><path d="M5 17h14l-1-8H6zM7 9l1-4h8l1 4M7 20h2M15 20h2M8 13h.01M16 13h.01" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    play: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m10 8 5 4-5 4z" /></>,
    filter: <><path d="M4 6h16M7 12h10M10 18h4" /></>,
    download: <><path d="M12 3v12M7 11l5 5 5-5M5 21h14" /></>,
    refresh: <><path d="M20 11a8.1 8.1 0 0 0-14.7-4L3 10M3 4v6h6M4 13a8.1 8.1 0 0 0 14.7 4L21 14M21 20v-6h-6" /></>,
  };
  return <svg {...common}>{paths[name] || paths.grid}</svg>;
}

function App() {
  const [activeNav, setActiveNav] = useState("Overview");
  const [selectedMonth, setSelectedMonth] = useState("November 2024");
  const [period, setPeriod] = useState("This month");
  const [showModal, setShowModal] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [toast, setToast] = useState("");
  const monthLabel = useMemo(() => selectedMonth.split(" ")[0], [selectedMonth]);
  const announce = function (message) { setToast(message); window.setTimeout(() => setToast(""), 2800); };
  const handleNav = function (label) { setActiveNav(label); setMobileNavOpen(false); };
  const addTransaction = function (transaction) { setTransactions((current) => [transaction, ...current]); setShowModal(false); announce("Transaction added to your register"); };

  return <div className="app-shell">
    <aside className={cn("sidebar", mobileNavOpen && "sidebar-open")}>
      <div className="brand-lockup"><div className="brand-mark"><span /><span /><span /></div><div><strong>finance<span>360</span></strong><small>Family finance hub</small></div></div>
      <div className="sidebar-section-label">Workspace</div>
      <nav className="main-nav" aria-label="Primary navigation">{navItems.map((item) => <button key={item.label} className={cn("nav-item", activeNav === item.label && "active")} onClick={() => handleNav(item.label)}><Icon name={item.icon} size={18} /><span>{item.label}</span>{item.label === "Transactions" && <em>12</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-section-label">Your space</div><button className="nav-item" onClick={() => announce("Settings are coming soon")}><Icon name="settings" size={18} /><span>Settings</span></button><button className="nav-item" onClick={() => announce("Help center opened")}><Icon name="help" size={18} /><span>Help center</span></button><div className="upgrade-card"><div className="upgrade-icon"><Icon name="sparkles" size={16} /></div><strong>Make money feel simple.</strong><p>Invite your family and stay in sync.</p><button onClick={() => announce("Invite link copied")}>Invite family <Icon name="arrowUpRight" size={14} /></button></div><div className="user-row"><div className="avatar avatar-small">AM</div><div><strong>Alex Morgan</strong><small>Owner account</small></div><Icon name="more" size={17} /></div></div>
    </aside>
    {mobileNavOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    <main className="main-content">
      <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => setMobileNavOpen(true)}><Icon name="menu" size={21} /></button><div className="breadcrumb"><span>Family workspace</span><Icon name="chevronRight" size={14} /><strong>{activeNav}</strong></div><div className="topbar-actions"><button className="icon-button search-button" aria-label="Search" onClick={() => announce("Search is ready for your transactions")}><Icon name="search" size={19} /></button><button className="icon-button notification-button" aria-label="Notifications" onClick={() => announce("You have 3 new notifications")}><Icon name="bell" size={19} /><i /></button><div className="topbar-divider" /><button className="topbar-profile" onClick={() => announce("Profile menu opened")}><div className="avatar">AM</div><span>Alex Morgan</span><Icon name="chevron" size={14} /></button></div></header>
      <div className="content-wrap">
        {activeNav === "Overview" ? <Dashboard monthLabel={monthLabel} period={period} setPeriod={setPeriod} selectedMonth={selectedMonth} setSelectedMonth={setSelectedMonth} setShowModal={setShowModal} transactions={transactions} onNavigate={handleNav} announce={announce} /> : activeNav === "Transactions" ? <TransactionsView transactions={transactions} setShowModal={setShowModal} announce={announce} /> : activeNav === "Financial calendar" ? <CalendarView monthLabel={monthLabel} announce={announce} /> : activeNav === "Debt management" ? <DebtView announce={announce} /> : activeNav === "Annual reports" ? <ReportsView announce={announce} /> : <NetWorthView announce={announce} />}
      </div>
    </main>
    {showModal && <AddTransactionModal onClose={() => setShowModal(false)} onAdd={addTransaction} />}
    {toast && <div className="toast"><span className="toast-check"><Icon name="check" size={14} /></span>{toast}</div>}
  </div>;
}

function PageIntro({ eyebrow, title, description, children }) {
  return <div className="page-intro"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div><div className="intro-actions">{children}</div></div>;
}

function Dashboard({ monthLabel, period, setPeriod, selectedMonth, setSelectedMonth, setShowModal, transactions, onNavigate, announce }) {
  const [memberFilter, setMemberFilter] = useState("Everyone");
  return <><PageIntro eyebrow="Saturday, November 30, 2024" title="Good morning, Alex" description="Here’s your family’s financial picture at a glance."><button className="outline-button" onClick={() => announce("Share summary link copied")}><Icon name="arrowUpRight" size={16} /> Share summary</button><button className="primary-button" onClick={() => setShowModal(true)}><Icon name="plus" size={17} /> Add transaction</button></PageIntro>
    <div className="control-row"><div className="month-switcher"><button aria-label="Previous month" onClick={() => setSelectedMonth(selectedMonth === "November 2024" ? "October 2024" : "November 2024")}><Icon name="chevronRight" size={16} /></button><span>{selectedMonth}</span><button aria-label="Next month" onClick={() => setSelectedMonth(selectedMonth === "October 2024" ? "November 2024" : "December 2024")}><Icon name="chevronRight" size={16} /></button></div><div className="view-controls"><span>View by</span><div className="select-wrap"><select value={period} onChange={(event) => setPeriod(event.target.value)}><option>This month</option><option>Last 30 days</option><option>This year</option></select><Icon name="chevron" size={14} /></div></div></div>
    <div className="metric-grid"><MetricCard label="Total balance" value="$182,450.62" change="8.4%" detail="vs. last month" icon="wallet" tone="teal" /><MetricCard label="Monthly income" value="$12,640.00" change="12.8%" detail="vs. last month" icon="arrowDown" tone="blue" positive /><MetricCard label="Monthly expenses" value="$7,982.40" change="4.2%" detail="vs. last month" icon="arrowUp" tone="peach" /><MetricCard label="Savings rate" value="36.9%" change="3.1%" detail="vs. last month" icon="sparkles" tone="purple" positive /></div>
    <FamilyWorkspace memberFilter={memberFilter} setMemberFilter={setMemberFilter} announce={announce} />
    <div className="dashboard-grid top-grid"><section className="card cashflow-card"><CardHeading title="Cash flow" subtitle={monthLabel + " 2024"} action={<div className="legend"><span><i className="legend-income" />Income</span><span><i className="legend-expense" />Expenses</span></div>} /><div className="cashflow-summary"><strong>$4,657.60</strong><span className="positive-text"><Icon name="arrowUp" size={13} /> 8.2%</span><small>net cash flow</small></div><CashflowChart /></section><section className="card health-card"><CardHeading title="Financial health" action={<button className="more-button" aria-label="More financial health options"><Icon name="more" size={18} /></button>} /><div className="health-score"><div className="score-ring"><div><strong>82</strong><span>/ 100</span></div></div><div><strong className="health-label">Looking good</strong><p>Your finances are in a healthy place this month.</p></div></div><div className="health-list"><HealthItem label="Saving consistently" status="On track" tone="good" /><HealthItem label="Debt-to-income ratio" status="Healthy" tone="good" /><HealthItem label="Emergency fund" status="4.2 months" tone="neutral" /></div><button className="text-button" onClick={() => announce("Opening your financial health details")}>See full health check <Icon name="arrowUpRight" size={15} /></button></section></div>
    <div className="dashboard-grid bottom-grid"><section className="card spending-card"><CardHeading title="Spending by category" subtitle="Where your money went" action={<button className="text-button" onClick={() => onNavigate("Transactions")}>View transactions <Icon name="arrowUpRight" size={15} /></button>} /><div className="spending-content"><div className="donut" aria-label="Spending categories chart"><div><strong>$5,392</strong><span>total spent</span></div></div><div className="category-list">{categories.map((category) => <div className="category-row" key={category.label}><span className="category-icon" style={{ "--category-color": category.color }}><Icon name={category.icon} size={15} /></span><span className="category-name">{category.label}</span><strong>{category.amount}</strong><span className="category-percent">{category.percent}%</span></div>)}</div></div></section><section className="card upcoming-card"><CardHeading title="Coming up" subtitle="Next 7 days" action={<button className="text-button" onClick={() => onNavigate("Financial calendar")}>Open calendar <Icon name="arrowUpRight" size={15} /></button>} /><div className="upcoming-list"><UpcomingItem day="02" month="DEC" title="Mortgage payment" meta="Tomorrow · Housing" amount="-$1,850.00" icon="home" color="peach" /><UpcomingItem day="05" month="DEC" title="Electricity bill" meta="Thu · Utilities" amount="-$142.80" icon="sparkles" color="yellow" /><UpcomingItem day="07" month="DEC" title="Car loan" meta="Sat · Debt payment" amount="-$420.00" icon="transport" color="purple" /></div><div className="upcoming-total"><span>Coming up total</span><strong>$2,412.80</strong></div></section></div>
    <section className="card transactions-card"><CardHeading title="Recent transactions" subtitle="Latest activity across your accounts" action={<button className="text-button" onClick={() => onNavigate("Transactions")}>View all <Icon name="arrowUpRight" size={15} /></button>} /><div className="transactions-table"><div className="table-head"><span>Transaction</span><span>Category</span><span>Date</span><span className="align-right">Amount</span><span /></div>{transactions.slice(0, 4).map((transaction, index) => <TransactionRow transaction={transaction} key={transaction.merchant + "-" + index} />)}</div></section>
  </>;
}

function FamilyWorkspace({ memberFilter, setMemberFilter, announce }) {
  return <div className="family-workspace">
    <section className="card family-members-card">
      <CardHeading title="Your family" subtitle="Everyone's money, moving together" action={<button className="text-button" onClick={() => announce("Invite family member flow opened")}><Icon name="plus" size={14} /> Add member</button>} />
      <div className="family-member-list">
        <button className={cn("family-member", memberFilter === "Everyone" && "selected")} onClick={() => setMemberFilter("Everyone")}><span className="member-avatar all-members"><Icon name="grid" size={15} /></span><span className="member-copy"><strong>Everyone</strong><small>Shared view</small></span><span className="member-state">4 members</span></button>
        {familyMembers.map((member) => <button className={cn("family-member", memberFilter === member.name && "selected")} key={member.name} onClick={() => { setMemberFilter(member.name); announce("Showing " + member.name + "'s shared activity"); }}><span className={cn("member-avatar", "member-" + member.tone)}>{member.initials}</span><span className="member-copy"><strong>{member.name}</strong><small>{member.role}</small></span><span className={cn("member-state", member.state === "2 tasks" && "needs-attention")}>{member.state}</span></button>)}
      </div>
    </section>
    <section className="card family-goal-card">
      <div className="family-goal-top"><span className="goal-badge"><Icon name="sparkles" size={14} /></span><span className="goal-label">Shared family goal</span><button className="more-button" aria-label="More family goal options"><Icon name="more" size={17} /></button></div>
      <h2>Summer home fund</h2><p>Saving together for a week by the sea.</p>
      <div className="goal-amounts"><strong>$8,450</strong><span>of $12,000</span><b>70%</b></div>
      <div className="goal-progress"><span /></div>
      <div className="goal-footer"><span><i /> On track to reach goal</span><button className="text-button" onClick={() => announce("Family goal details opened")}>View goal <Icon name="arrowUpRight" size={14} /></button></div>
    </section>
  </div>;
}

function MetricCard({ label, value, change, detail, icon, tone, positive }) {
  return <div className={cn("metric-card", "metric-" + tone)}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon name={icon} size={16} /></span></div><strong>{value}</strong><div className="metric-bottom"><span className={positive || tone === "teal" ? "positive-text" : "neutral-text"}><Icon name={positive || tone === "teal" ? "arrowUp" : "arrowDown"} size={12} /> {change}</span><small>{detail}</small></div></div>;
}

function CardHeading({ title, subtitle, action }) {
  return <div className="card-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function CashflowChart() {
  return <div className="chart-wrap"><svg className="cashflow-chart" viewBox="0 0 760 230" preserveAspectRatio="none" role="img" aria-label="Income and expenses cash flow chart"><defs><linearGradient id="incomeFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#75cdbd" stopOpacity=".22" /><stop offset="100%" stopColor="#75cdbd" stopOpacity="0" /></linearGradient><linearGradient id="expenseFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f7ad8d" stopOpacity=".17" /><stop offset="100%" stopColor="#f7ad8d" stopOpacity="0" /></linearGradient></defs><g className="chart-grid"><path d="M0 24H760M0 78H760M0 132H760M0 186H760" /></g><path className="chart-area income-area" d="M0 158 C38 148 50 135 84 141 S135 113 168 120 S213 105 250 117 S295 91 332 104 S370 70 414 86 S463 64 500 77 S543 48 580 58 S625 32 660 49 S715 26 760 34 V230H0Z" fill="url(#incomeFill)" /><path className="chart-line income-line" d="M0 158 C38 148 50 135 84 141 S135 113 168 120 S213 105 250 117 S295 91 332 104 S370 70 414 86 S463 64 500 77 S543 48 580 58 S625 32 660 49 S715 26 760 34" /><path className="chart-area expense-area" d="M0 192 C42 184 55 174 88 181 S133 157 170 172 S215 143 250 159 S294 151 330 162 S370 130 414 148 S463 124 500 138 S542 107 580 128 S622 96 660 116 S710 96 760 104 V230H0Z" fill="url(#expenseFill)" /><path className="chart-line expense-line" d="M0 192 C42 184 55 174 88 181 S133 157 170 172 S215 143 250 159 S294 151 330 162 S370 130 414 148 S463 124 500 138 S542 107 580 128 S622 96 660 116 S710 96 760 104" /><g className="chart-labels"><text x="0" y="222">Nov 1</text><text x="120" y="222">Nov 6</text><text x="240" y="222">Nov 11</text><text x="360" y="222">Nov 16</text><text x="480" y="222">Nov 21</text><text x="600" y="222">Nov 26</text><text x="714" y="222">Nov 30</text></g></svg></div>;
}

function HealthItem({ label, status, tone }) {
  return <div className="health-item"><span className={cn("health-dot", tone)}><Icon name="check" size={11} /></span><span>{label}</span><strong>{status}</strong></div>;
}

function UpcomingItem({ day, month, title, meta, amount, icon, color }) {
  return <div className="upcoming-item"><div className={cn("date-block", "date-" + color)}><strong>{day}</strong><span>{month}</span></div><div className="upcoming-info"><strong>{title}</strong><span>{meta}</span></div><strong className="upcoming-amount">{amount}</strong></div>;
}

function TransactionRow({ transaction }) {
  return <div className="transaction-row"><div className="transaction-name"><span className={cn("transaction-icon", "icon-" + transaction.color)}><Icon name={transaction.icon} size={16} /></span><div><strong>{transaction.merchant}</strong><small>{transaction.category}</small></div></div><span className="table-category">{transaction.category}</span><span className="table-date">{transaction.date}</span><strong className={cn("table-amount", transaction.type === "income" && "income-amount")}>{transaction.amount}</strong><button className="more-button" aria-label={"More options for " + transaction.merchant}><Icon name="more" size={17} /></button></div>;
}

function TransactionsView({ transactions, setShowModal, announce }) {
  return <><PageIntro eyebrow="Your money, in one place" title="Transaction register" description="Keep track of every inflow and outflow across your family accounts."><button className="outline-button" onClick={() => announce("Export prepared for download")}><Icon name="download" size={16} /> Export</button><button className="primary-button" onClick={() => setShowModal(true)}><Icon name="plus" size={17} /> Add transaction</button></PageIntro><div className="stats-strip"><div><span>Total this month</span><strong>$7,982.40</strong><small className="negative-text">4.2% more than October</small></div><div><span>Income</span><strong className="income-amount">+$12,640.00</strong><small className="positive-text">12.8% vs. last month</small></div><div><span>Transactions</span><strong>48</strong><small>Across 5 accounts</small></div><div><span>Needs review</span><strong>3</strong><small className="negative-text">Requires attention</small></div></div><section className="card full-table-card"><div className="table-toolbar"><div className="search-field"><Icon name="search" size={17} /><input placeholder="Search transactions" /></div><div className="toolbar-actions"><button className="outline-button compact"><Icon name="filter" size={16} /> Filters</button><button className="outline-button compact">November 2024 <Icon name="chevron" size={14} /></button></div></div><div className="transactions-table large-table"><div className="table-head"><span>Transaction</span><span>Category</span><span>Date</span><span className="align-right">Amount</span><span /></div>{transactions.concat(initialTransactions).map((transaction, index) => <TransactionRow transaction={transaction} key={transaction.merchant + "-" + index} />)}</div></section></>;
}

function CalendarView({ monthLabel, announce }) {
  const days = Array.from({ length: 35 }, (_, index) => index - 4);
  return <><PageIntro eyebrow="Plan ahead" title="Financial calendar" description="See bills, paydays, subscriptions, and family milestones before they happen."><button className="outline-button" onClick={() => announce("Calendar synced successfully")}><Icon name="refresh" size={16} /> Sync calendar</button><button className="primary-button" onClick={() => announce("New reminder flow opened")}><Icon name="plus" size={17} /> Add reminder</button></PageIntro><div className="calendar-layout"><section className="card calendar-card"><div className="calendar-title"><div><h2>November 2024</h2><p>All family events and payments</p></div><div className="calendar-nav"><button><Icon name="chevronRight" size={16} /></button><button className="next"><Icon name="chevronRight" size={16} /></button></div></div><div className="calendar-week"><span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span></div><div className="calendar-grid">{days.map((day, index) => <div className={cn("calendar-day", (day < 1 || day > 30) && "muted-day", day === 30 && "today-day")} key={day + "-" + index}>{day > 0 && day <= 30 && <><strong>{day}</strong>{[2, 5, 7, 15, 22, 28].includes(day) && <span className={"calendar-event event-" + (day % 3)} />}{[2, 7, 15].includes(day) && <small>{day === 2 ? "Mortgage" : day === 7 ? "Car loan" : "Payday"}</small>}</>}</div>)}</div></section><aside className="card calendar-agenda"><CardHeading title={monthLabel + " agenda"} subtitle="Upcoming commitments" /><div className="agenda-list"><AgendaItem date="02" month="DEC" title="Mortgage payment" detail="Housing · Scheduled" amount="$1,850.00" color="peach" /><AgendaItem date="05" month="DEC" title="Electricity bill" detail="Utilities · Estimated" amount="$142.80" color="yellow" /><AgendaItem date="07" month="DEC" title="Car loan payment" detail="Debt · Scheduled" amount="$420.00" color="purple" /><AgendaItem date="15" month="DEC" title="Alex's payday" detail="Income · Acme Studio" amount="+$4,280.00" color="mint" income /></div><button className="text-button full-width" onClick={() => announce("Reminder settings opened")}>Manage reminders <Icon name="arrowUpRight" size={15} /></button></aside></div></>;
}

function AgendaItem({ date, month, title, detail, amount, color, income }) { return <div className="agenda-item"><div className={cn("agenda-date", "agenda-" + color)}><strong>{date}</strong><span>{month}</span></div><div className="agenda-copy"><strong>{title}</strong><span>{detail}</span></div><strong className={income ? "income-amount" : ""}>{amount}</strong></div>; }

function DebtView({ announce }) {
  return <><PageIntro eyebrow="A clear path forward" title="Debt management" description="Track balances, interest, and payoff progress for every family debt."><button className="outline-button" onClick={() => announce("Debt report exported")}><Icon name="download" size={16} /> Export report</button><button className="primary-button" onClick={() => announce("Add debt flow opened")}><Icon name="plus" size={17} /> Add debt</button></PageIntro><div className="debt-overview"><div className="card debt-hero"><div className="debt-hero-copy"><span className="eyebrow">Total outstanding</span><strong>$48,260.00</strong><p>You're <span className="positive-text">$2,140 ahead</span> of your payoff plan.</p></div><div className="debt-progress"><div className="progress-ring"><div><strong>31%</strong><span>paid off</span></div></div></div></div><div className="card mini-stat"><span>Monthly payments</span><strong>$2,712.80</strong><small>Across 3 debts</small><Icon name="card" size={21} /></div><div className="card mini-stat"><span>Interest saved</span><strong>$3,840</strong><small>With your current plan</small><Icon name="sparkles" size={21} /></div></div><section className="card debt-list-card"><CardHeading title="Your debts" subtitle="Updated a few seconds ago" action={<button className="text-button" onClick={() => announce("Payoff calculator opened")}>Open payoff calculator <Icon name="arrowUpRight" size={15} /></button>} /><div className="debt-table"><div className="debt-head"><span>Debt</span><span>Balance</span><span>Interest rate</span><span>Progress</span><span>Next payment</span><span /></div><DebtRow name="Home mortgage" type="Home loan" balance="$34,500.00" rate="3.75%" progress="42%" payment="$1,850.00" icon="home" color="peach" /><DebtRow name="Toyota RAV4 loan" type="Auto loan" balance="$10,560.00" rate="5.20%" progress="38%" payment="$420.00" icon="transport" color="purple" /><DebtRow name="Student loan" type="Education" balance="$3,200.00" rate="4.10%" progress="64%" payment="$442.80" icon="briefcase" color="mint" /></div></section></>;
}

function DebtRow({ name, type, balance, rate, progress, payment, icon, color }) { return <div className="debt-row"><div className="debt-name"><span className={cn("debt-icon", "debt-icon-" + color)}><Icon name={icon} size={16} /></span><div><strong>{name}</strong><small>{type}</small></div></div><strong>{balance}</strong><span>{rate}</span><div className="debt-progress-bar"><div style={{ width: progress }} /><small>{progress}</small></div><strong>{payment}</strong><button className="more-button"><Icon name="more" size={17} /></button></div>; }

function ReportsView({ announce }) {
  const reports = [{ title: "2024 Annual financial report", date: "Jan 01 – Dec 31, 2024", type: "Annual summary", color: "mint" }, { title: "November 2024 monthly report", date: "Nov 01 – Nov 30, 2024", type: "Monthly summary", color: "purple" }, { title: "Q3 spending review", date: "Jul 01 – Sep 30, 2024", type: "Quarterly review", color: "peach" }];
  return <><PageIntro eyebrow="Your financial story" title="Annual reports" description="Turn your family’s financial activity into clear, shareable snapshots."><button className="outline-button" onClick={() => announce("Report preferences opened")}><Icon name="settings" size={16} /> Report settings</button><button className="primary-button" onClick={() => announce("New report is being prepared")}><Icon name="plus" size={17} /> Create report</button></PageIntro><div className="report-highlight card"><div className="report-highlight-copy"><span className="eyebrow">2024 in review</span><h2>Your family saved <strong>$36,421</strong> this year</h2><p>That's a 14.8% improvement over 2023. Keep building the momentum.</p><button className="light-button" onClick={() => announce("2024 annual report opened")}>Open annual report <Icon name="arrowUpRight" size={15} /></button></div><div className="report-bars"><span style={{ height: "42%" }} /><span style={{ height: "60%" }} /><span style={{ height: "52%" }} /><span style={{ height: "70%" }} /><span style={{ height: "64%" }} /><span style={{ height: "82%" }} /><span style={{ height: "76%" }} /><span style={{ height: "94%" }} /><span style={{ height: "88%" }} /><span style={{ height: "100%" }} /><span style={{ height: "96%" }} /><span style={{ height: "100%" }} /></div></div><section className="card reports-list"><CardHeading title="Saved reports" subtitle="Ready whenever you need them" /><div className="report-list">{reports.map((report) => <div className="report-row" key={report.title}><div className={cn("report-icon", "report-" + report.color)}><Icon name="chart" size={18} /></div><div className="report-copy"><strong>{report.title}</strong><span>{report.date} · {report.type}</span></div><span className="report-status"><i /> Ready</span><button className="outline-button compact" onClick={() => announce(report.title + " downloaded")}><Icon name="download" size={15} /> Download</button><button className="more-button"><Icon name="more" size={17} /></button></div>)}</div></section></>;
}

function NetWorthView({ announce }) {
  return <><PageIntro eyebrow="The big picture" title="Net worth" description="Watch the value of everything your family owns, minus what you owe."><button className="outline-button" onClick={() => announce("Net worth snapshot shared")}><Icon name="arrowUpRight" size={16} /> Share snapshot</button><button className="primary-button" onClick={() => announce("Asset flow opened")}><Icon name="plus" size={17} /> Add asset</button></PageIntro><div className="networth-grid"><div className="card networth-total"><div className="metric-top"><span>Current net worth</span><span className="metric-icon"><Icon name="wallet" size={16} /></span></div><strong>$284,190.62</strong><div className="networth-change"><span className="positive-text"><Icon name="arrowUp" size={12} /> 11.6%</span><small>since January 2024</small></div><NetWorthChart /></div><div className="card breakdown-card"><CardHeading title="Balance sheet" subtitle="What makes up your net worth" /><div className="breakdown-list"><Breakdown label="Cash & investments" value="$182,450" percent="64%" color="mint" /><Breakdown label="Property" value="$150,000" percent="53%" color="blue" /><Breakdown label="Vehicles" value="$24,500" percent="9%" color="purple" /><Breakdown label="Total debt" value="-$72,760" percent="-26%" color="peach" /></div><button className="text-button" onClick={() => announce("Asset and liability manager opened")}>Manage balance sheet <Icon name="arrowUpRight" size={15} /></button></div></div><section className="card milestones-card"><CardHeading title="Your progress" subtitle="Net worth milestones" /><div className="milestones"><div className="milestone done"><span><Icon name="check" size={15} /></span><div><strong>First $100k</strong><small>Achieved Mar 2022</small></div></div><div className="milestone done"><span><Icon name="check" size={15} /></span><div><strong>Debt below $50k</strong><small>Achieved Nov 2024</small></div></div><div className="milestone current"><span>$300k</span><div><strong>Next milestone</strong><small>$15,809 to go</small></div></div><div className="milestone future"><span>$500k</span><div><strong>Long-term goal</strong><small>Keep investing steadily</small></div></div></div></section></>;
}

function NetWorthChart() {
  return <svg className="networth-chart" viewBox="0 0 740 160" preserveAspectRatio="none" aria-label="Net worth trend chart"><defs><linearGradient id="netWorthFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#71c4b4" stopOpacity=".3" /><stop offset="100%" stopColor="#71c4b4" stopOpacity="0" /></linearGradient></defs><path d="M0 138 C45 136 67 132 102 124 S151 116 183 118 S224 105 260 100 S302 103 340 86 S380 92 423 76 S470 73 505 61 S556 64 598 46 S645 42 678 27 S713 32 740 12 V160H0Z" fill="url(#netWorthFill)" /><path d="M0 138 C45 136 67 132 102 124 S151 116 183 118 S224 105 260 100 S302 103 340 86 S380 92 423 76 S470 73 505 61 S556 64 598 46 S645 42 678 27 S713 32 740 12" fill="none" stroke="#4ba997" strokeWidth="3" /><g className="chart-labels"><text x="0" y="155">Jan</text><text x="138" y="155">Mar</text><text x="285" y="155">May</text><text x="430" y="155">Jul</text><text x="575" y="155">Sep</text><text x="710" y="155">Nov</text></g></svg>;
}

function Breakdown({ label, value, percent, color }) { return <div className="breakdown-row"><span className={"breakdown-dot dot-" + color} /><span>{label}</span><strong>{value}</strong><small>{percent}</small></div>; }

function AddTransactionModal({ onClose, onAdd }) {
  const [type, setType] = useState("expense");
  const [merchant, setMerchant] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Groceries");
  const submit = function (event) { event.preventDefault(); if (!merchant || !amount) return; onAdd({ merchant, category, date: "Just now", amount: (type === "income" ? "+" : "-") + "$" + Number(amount).toFixed(2), type, icon: type === "income" ? "briefcase" : "receipt", color: type === "income" ? "blue" : "mint" }); };
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-header"><div><span className="eyebrow">Family workspace</span><h2 id="modal-title">Add transaction</h2></div><button className="close-button" onClick={onClose} aria-label="Close modal"><Icon name="close" size={19} /></button></div><form onSubmit={submit}><div className="type-toggle"><button type="button" className={type === "expense" ? "selected" : ""} onClick={() => setType("expense")}>Expense</button><button type="button" className={cn(type === "income" && "selected", type === "income" && "income-selected")} onClick={() => setType("income")}>Income</button></div><label>Merchant or source<input autoFocus value={merchant} onChange={(event) => setMerchant(event.target.value)} placeholder="e.g. Whole Foods Market" /></label><div className="form-grid"><label>Amount<div className="input-prefix"><span>$</span><input type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></div></label><label>Category<div className="select-wrap"><select value={category} onChange={(event) => setCategory(event.target.value)}><option>Groceries</option><option>Housing</option><option>Transport</option><option>Entertainment</option><option>Salary</option><option>Other</option></select><Icon name="chevron" size={14} /></div></label></div><label>Date<input type="date" defaultValue="2024-11-30" /></label><div className="modal-actions"><button type="button" className="outline-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button" disabled={!merchant || !amount}>{type === "income" ? "Add income" : "Add expense"}</button></div></form></section></div>;
}

createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
