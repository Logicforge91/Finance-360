import type { Account, Asset, Bill, Budget, Category, ExpenseSplit, FamilyWorkspace, Goal, Loan, NotificationPreference, Transaction } from "../types/finance.ts";

export const categories = [
  { label: "Home & utilities", amount: "₹1,940.00", percent: 36, color: "#f6a37e", icon: "home" },
  { label: "Food & dining", amount: "₹1,236.00", percent: 24, color: "#70c6b5", icon: "food" },
  { label: "Transport", amount: "₹820.00", percent: 16, color: "#9489e3", icon: "transport" },
  { label: "Lifestyle", amount: "₹690.00", percent: 13, color: "#f4cf70", icon: "sparkles" },
];

export const initialCategories: Category[] = [
  { id: "cat-home-utilities", name: "Home & utilities", type: "expense", icon: "home", color: "#F59E0B", scope: "Family" },
  { id: "cat-housing", name: "Housing", type: "expense", icon: "home", color: "#F97316", parentId: "cat-home-utilities", scope: "Family" },
  { id: "cat-utilities", name: "Utilities", type: "expense", icon: "receipt", color: "#0F766E", parentId: "cat-home-utilities", scope: "Family" },
  { id: "cat-food-dining", name: "Food & dining", type: "expense", icon: "food", color: "#14B8A6", scope: "Family" },
  { id: "cat-groceries", name: "Groceries", type: "expense", icon: "food", color: "#0F766E", parentId: "cat-food-dining", scope: "Family" },
  { id: "cat-transport", name: "Transport", type: "expense", icon: "transport", color: "#8B5CF6", scope: "Family" },
  { id: "cat-entertainment", name: "Entertainment", type: "expense", icon: "play", color: "#EC4899", scope: "Family" },
  { id: "cat-insurance", name: "Insurance", type: "expense", icon: "shield", color: "#2563EB", scope: "Family" },
  { id: "cat-education", name: "Education", type: "expense", icon: "book", color: "#0369A1", scope: "Family" },
  { id: "cat-subscriptions", name: "Subscriptions", type: "expense", icon: "play", color: "#BE185D", scope: "Family" },
  { id: "cat-healthcare", name: "Healthcare", type: "expense", icon: "shield", color: "#DC2626", scope: "Family" },
  { id: "cat-gifts", name: "Gifts", type: "expense", icon: "sparkles", color: "#D97706", scope: "Family" },
  { id: "cat-other-expense", name: "Other", type: "expense", icon: "tag", color: "#64748B", scope: "Family" },
  { id: "cat-salary", name: "Salary", type: "income", icon: "briefcase", color: "#16A34A", scope: "Family" },
  { id: "cat-other-income", name: "Other income", type: "income", icon: "arrowUpRight", color: "#22C55E", scope: "Family" },
];

export const initialNotificationPreferences: NotificationPreference[] = [
  { type: "bill_due", inApp: true, email: true, push: false, threshold: 0, reminderDays: 3 },
  { type: "budget_threshold", inApp: true, email: false, push: false, threshold: 80, reminderDays: 0 },
  { type: "loan_due", inApp: true, email: true, push: false, threshold: 0, reminderDays: 7 },
  { type: "goal_milestone", inApp: true, email: false, push: false, threshold: 90, reminderDays: 0 },
  { type: "family_access", inApp: true, email: true, push: false, threshold: 0, reminderDays: 0 },
  { type: "system", inApp: true, email: false, push: false, threshold: 0, reminderDays: 0 },
];

export const initialTransactions: Transaction[] = [
  { id: "txn-whole-foods", merchant: "Whole Foods Market", category: "Groceries", date: "Today, 9:42 AM", amount: "-₹86.42", type: "expense", icon: "food", color: "mint", member: "Alex Morgan", owner: "Alex Morgan", account: "Main checking", visibility: "shared", status: "posted", description: "Weekly groceries" },
  { id: "txn-acme-studio", merchant: "Acme Studio", category: "Salary", date: "Nov 28, 2024", amount: "+₹4,280.00", type: "income", icon: "briefcase", color: "blue", member: "Alex Morgan", owner: "Alex Morgan", account: "Main checking", visibility: "shared", status: "posted", description: "November salary" },
  { id: "txn-netflix", merchant: "Netflix", category: "Entertainment", date: "Nov 27, 2024", amount: "-₹17.99", type: "expense", icon: "play", color: "red", member: "Alex Morgan", owner: "Alex Morgan", account: "Personal card", visibility: "private", status: "posted", description: "Monthly subscription" },
  { id: "txn-shell", merchant: "Shell Gas Station", category: "Transport", date: "Nov 26, 2024", amount: "-₹64.10", type: "expense", icon: "transport", color: "purple", member: "Jamie Morgan", owner: "Jamie Morgan", account: "Family card", visibility: "shared", status: "pending", description: "Fuel" },
  { id: "txn-bill-insurance-dec", merchant: "Home insurance", category: "Insurance", date: "2026-12-02", amount: "-₹9,500.00", type: "expense", icon: "receipt", color: "purple", member: "Alex Morgan", owner: "Family", account: "Main checking", visibility: "shared", status: "posted", description: "Home insurance", billId: "bill-home-insurance", billOccurrenceId: "bill-home-insurance-2026-12-15" },
];

export const initialAccounts: Account[] = [
  { id: "acct-main-checking", name: "Main checking", type: "bank", openingBalance: 185000, openingDate: "2024-01-01", currency: "INR", owner: "Alex Morgan", visibility: "shared", lastFour: "4821", reconciledBalance: 189193.58, lastReconciledAt: "Nov 30, 2024" },
  { id: "acct-family-card", name: "Family card", type: "joint", openingBalance: 32000, openingDate: "2024-01-01", currency: "INR", owner: "Jamie Morgan", visibility: "shared", lastFour: "7310", lastReconciledAt: "Nov 28, 2024" },
  { id: "acct-personal-card", name: "Personal card", type: "credit_card", openingBalance: 12000, openingDate: "2024-01-01", currency: "INR", owner: "Alex Morgan", visibility: "private", lastFour: "1098", reconciledBalance: 12017.99, lastReconciledAt: "Nov 27, 2024" },
  { id: "acct-cash-wallet", name: "Cash wallet", type: "wallet", openingBalance: 8600, openingDate: "2024-01-01", currency: "INR", owner: "Alex Morgan", visibility: "shared", lastFour: "", lastReconciledAt: "Nov 25, 2024" },
  { id: "acct-emergency-cash", name: "Emergency cash", type: "cash", openingBalance: 25000, openingDate: "2024-04-15", currency: "INR", owner: "Alex Morgan", visibility: "shared", lastFour: "", lastReconciledAt: "Nov 20, 2024" },
  { id: "acct-old-savings", name: "Old savings", type: "bank", openingBalance: 42000, openingDate: "2022-01-01", currency: "INR", owner: "Alex Morgan", visibility: "shared", lastFour: "2204", archived: true, lastReconciledAt: "Jun 30, 2024" },
];

export const initialBudgets: Budget[] = [
  { id: "budget-household-essentials", name: "Household essentials", period: "November 2024", scope: "Family", allocations: [{ id: "alloc-groceries", category: "Groceries", limit: 6000, alertPercentage: 80 }, { id: "alloc-transport", category: "Transport", limit: 3000, alertPercentage: 85 }, { id: "alloc-housing", category: "Housing", limit: 15000, alertPercentage: 80 }], history: [{ period: "October 2024", allocated: 23500, spent: 18420 }, { period: "September 2024", allocated: 23500, spent: 20110 }] },
  { id: "budget-personal-guardrails", name: "Personal guardrails", period: "November 2024", scope: "Alex Morgan", allocations: [{ id: "alloc-entertainment", category: "Entertainment", limit: 2500, alertPercentage: 75 }, { id: "alloc-dining", category: "Food & dining", limit: 8000, alertPercentage: 80 }], history: [{ period: "October 2024", allocated: 9500, spent: 8220 }, { period: "September 2024", allocated: 9500, spent: 9010 }] },
  { id: "budget-zero-example", name: "New category plan", period: "December 2024", scope: "Family", allocations: [{ id: "alloc-gifts", category: "Gifts", limit: 0, alertPercentage: 80 }], history: [] },
];

export const initialGoals: Goal[] = [
  { id: "goal-emergency-fund", name: "Emergency fund", target: 120000, deadline: "2027-06-30", icon: "shield", owner: "Family", visibility: "shared", contributions: [{ id: "goal-contribution-1", amount: 48000, type: "earmark", date: "2026-08-05", linkedAccount: "Main checking", notes: "Initial safety buffer" }, { id: "goal-contribution-2", amount: 36000, type: "deposit", date: "2026-10-01", linkedAccount: "Main checking", notes: "Monthly deposit" }] },
  { id: "goal-family-trip", name: "Family trip", target: 80000, deadline: "2027-03-15", icon: "sparkles", owner: "Family", visibility: "shared", contributions: [{ id: "goal-contribution-3", amount: 32000, type: "earmark", date: "2026-07-12", linkedAccount: "Cash wallet", notes: "Travel fund earmark" }, { id: "goal-contribution-4", amount: 12000, type: "deposit", date: "2026-09-15", linkedAccount: "Main checking", notes: "September contribution" }] },
  { id: "goal-school-fund", name: "School fund", target: 30000, deadline: "2026-12-31", icon: "book", owner: "Alex Morgan", visibility: "shared", contributions: [{ id: "goal-contribution-5", amount: 30000, type: "deposit", date: "2026-11-01", linkedAccount: "Family card", notes: "Fully funded" }] },
];

export const initialLoans: Loan[] = [
  { id: "loan-home-mortgage", lender: "Horizon Bank", loanType: "Home loan", principal: 3450000, interestRate: 3.75, tenureMonths: 240, startDate: "2021-06-15", emi: 18500, dueDate: "2026-12-10", owner: "Family", visibility: "shared", status: "active", payments: [{ id: "loan-payment-home-1", date: "2026-11-10", amount: 18500, principal: 7200, interest: 11300, account: "Main checking", notes: "November EMI" }] },
  { id: "loan-auto", lender: "Toyota Financial", loanType: "Auto loan", principal: 1056000, interestRate: 5.2, tenureMonths: 60, startDate: "2024-04-07", emi: 42000, dueDate: "2026-12-01", owner: "Alex Morgan", visibility: "shared", status: "active", payments: [{ id: "loan-payment-auto-1", date: "2026-11-01", amount: 42000, principal: 29800, interest: 12200, account: "Main checking", notes: "November EMI" }] },
  { id: "loan-student", lender: "National Education Fund", loanType: "Education loan", principal: 320000, interestRate: 4.1, tenureMonths: 84, startDate: "2023-01-20", emi: 44280, dueDate: "2026-12-20", owner: "Alex Morgan", visibility: "private", status: "active", payments: [{ id: "loan-payment-student-1", date: "2026-11-20", amount: 44280, principal: 33180, interest: 11100, account: "Personal card", notes: "November repayment" }] },
];

export const initialBills: Bill[] = [
  { id: "bill-rent", name: "Family home rent", amount: 28000, category: "Housing", dueDate: "2026-01-01", frequency: "monthly", startDate: "2026-01-01", reminderDays: 5, account: "Main checking", owner: "Family", visibility: "shared", occurrences: [] },
  { id: "bill-electricity", name: "Electricity bill", amount: 3200, category: "Utilities", dueDate: "2026-01-05", frequency: "monthly", startDate: "2026-01-05", reminderDays: 3, account: "Main checking", owner: "Family", visibility: "shared", occurrences: [] },
  { id: "bill-internet", name: "Home internet", amount: 1899, category: "Utilities", dueDate: "2026-01-08", frequency: "monthly", startDate: "2026-01-08", reminderDays: 4, account: "Main checking", owner: "Family", visibility: "shared", occurrences: [] },
  { id: "bill-school", name: "School tuition", amount: 18000, category: "Education", dueDate: "2026-01-12", frequency: "monthly", startDate: "2026-01-12", endDate: "2027-03-12", reminderDays: 7, account: "Main checking", owner: "Alex Morgan", visibility: "shared", occurrences: [] },
  { id: "bill-home-insurance", name: "Home insurance", amount: 9500, category: "Insurance", dueDate: "2026-03-15", frequency: "quarterly", startDate: "2026-03-15", reminderDays: 10, account: "Main checking", owner: "Family", visibility: "shared", occurrences: [{ id: "bill-home-insurance-2026-12-15", originalDueDate: "2026-12-15", dueDate: "2026-12-15", status: "paid", amount: 9500, paidDate: "2026-12-02", account: "Main checking", transactionId: "txn-bill-insurance-dec", notes: "Paid early from annual reserve" }] },
  { id: "bill-streaming", name: "Streaming subscription", amount: 799, category: "Subscriptions", dueDate: "2026-01-22", frequency: "monthly", startDate: "2026-01-22", reminderDays: 2, account: "Personal card", owner: "Alex Morgan", visibility: "private", occurrences: [] },
];

export const initialAssets: Asset[] = [
  { id: "asset-horizon-fund", assetType: "Mutual fund", name: "Horizon Balanced Fund", owner: "Alex Morgan", purchaseDate: "2024-02-15", cost: 300000, units: 250, valuationDate: "2026-12-01", currentValue: 345000, visibility: "shared", valuations: [{ id: "valuation-horizon-1", date: "2026-12-01", value: 345000, source: "manual", notes: "Quarterly statement" }, { id: "valuation-horizon-2", date: "2026-09-01", value: 326000, source: "manual", notes: "Statement review" }], transactions: [{ id: "asset-txn-horizon-1", date: "2024-02-15", type: "purchase", amount: 300000, units: 250, notes: "Initial investment" }] },
  { id: "asset-family-fd", assetType: "Fixed deposit", name: "Family reserve FD", owner: "Family", purchaseDate: "2025-08-20", cost: 200000, valuationDate: "2026-11-20", currentValue: 215500, maturityDate: "2027-08-20", visibility: "shared", valuations: [{ id: "valuation-fd-1", date: "2026-11-20", value: 215500, source: "manual", notes: "Bank certificate" }], transactions: [{ id: "asset-txn-fd-1", date: "2025-08-20", type: "purchase", amount: 200000, notes: "12-month fixed deposit" }, { id: "asset-txn-fd-2", date: "2026-08-20", type: "income", amount: 15500, notes: "Accrued interest" }] },
  { id: "asset-gold-coins", assetType: "Gold", name: "Family gold coins", owner: "Jamie Morgan", purchaseDate: "2023-10-05", cost: 120000, units: 40, valuationDate: "2026-12-03", currentValue: 141000, visibility: "shared", valuations: [{ id: "valuation-gold-1", date: "2026-12-03", value: 141000, source: "manual", notes: "Manual family estimate" }], transactions: [{ id: "asset-txn-gold-1", date: "2023-10-05", type: "purchase", amount: 120000, units: 40, notes: "Coins" }] },
  { id: "asset-family-home", assetType: "Real estate", name: "Family home", owner: "Family", purchaseDate: "2021-05-12", cost: 6500000, visibility: "shared", valuations: [], transactions: [{ id: "asset-txn-home-1", date: "2021-05-12", type: "purchase", amount: 6500000, notes: "Purchase price" }] },
];

export const initialFamilyWorkspace: FamilyWorkspace = {
  id: "workspace-morgan-family",
  settings: { familyName: "Morgan family", currency: "INR", dateFormat: "DD/MM/YYYY", defaultVisibility: "private", ownerId: "member-alex" },
  members: [
    { id: "member-alex", name: "Alex Morgan", email: "alex@morgan.family", initials: "AM", tone: "orange", role: "Admin", status: "active", invitationStatus: "accepted", isOwner: true, access: { viewSharedRecords: true, manageSharedRecords: true, viewReports: true, manageOwnRecords: true }, joinedAt: "2024-01-01", lastActiveAt: "Today" },
    { id: "member-jamie", name: "Jamie Morgan", email: "jamie@morgan.family", initials: "JM", tone: "purple", role: "Member", status: "active", invitationStatus: "accepted", access: { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: true }, joinedAt: "2024-01-04", lastActiveAt: "Yesterday" },
    { id: "member-taylor", name: "Taylor Morgan", email: "taylor@morgan.family", initials: "TM", tone: "blue", role: "Viewer", status: "active", invitationStatus: "accepted", access: { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: false }, joinedAt: "2025-09-12", lastActiveAt: "3 days ago" },
  ],
  invitations: [
    { id: "invite-sam", email: "sam@morgan.family", role: "Member", access: { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: true }, invitedAt: "2026-12-02", expiresAt: "2026-12-09", status: "pending" },
    { id: "invite-expired", email: "helper@example.com", role: "Viewer", access: { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: false }, invitedAt: "2026-11-10", expiresAt: "2026-11-17", status: "expired" },
  ],
};

export const initialExpenseSplits: ExpenseSplit[] = [
  { id: "split-family-dinner", expense: "Family dinner", amountPaise: 450000, date: "2026-12-03", payerId: "member-alex", participantIds: ["member-alex", "member-jamie", "member-taylor"], method: "equal", shares: [{ participantId: "member-alex", amountPaise: 150000 }, { participantId: "member-jamie", amountPaise: 150000 }, { participantId: "member-taylor", amountPaise: 150000 }], visibility: "shared", notes: "Dinner after the school event", settlements: [] },
  { id: "split-groceries", expense: "Weekend groceries", amountPaise: 325000, date: "2026-11-29", payerId: "member-jamie", participantIds: ["member-alex", "member-jamie"], method: "exact", shares: [{ participantId: "member-alex", amountPaise: 200000 }, { participantId: "member-jamie", amountPaise: 125000 }], visibility: "shared", settlements: [{ id: "split-settlement-groceries-1", fromParticipantId: "member-alex", toParticipantId: "member-jamie", amountPaise: 100000, date: "2026-12-01", notes: "Partial reimbursement" }] },
  { id: "split-school", expense: "School supplies", amountPaise: 120000, date: "2026-11-24", payerId: "member-alex", participantIds: ["member-alex", "member-taylor"], method: "percentage", shares: [{ participantId: "member-alex", amountPaise: 60000, percentageBasisPoints: 5000 }, { participantId: "member-taylor", amountPaise: 60000, percentageBasisPoints: 5000 }], visibility: "private", notes: "Shared only with the participants", settlements: [] },
];

export const familyMembers = [
  { name: "Alex Morgan", role: "You · Owner", initials: "AM", tone: "orange", state: "All set" },
  { name: "Jamie Morgan", role: "Partner", initials: "JM", tone: "purple", state: "2 tasks" },
  { name: "Taylor Morgan", role: "Teen account", initials: "TM", tone: "blue", state: "On track" },
  { name: "Sam Morgan", role: "Child savings", initials: "SM", tone: "mint", state: "Growing" },
];
