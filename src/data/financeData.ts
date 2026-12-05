import type { Account, Budget, Goal, Loan, Transaction } from "../types/finance.ts";

export const categories = [
  { label: "Home & utilities", amount: "₹1,940.00", percent: 36, color: "#f6a37e", icon: "home" },
  { label: "Food & dining", amount: "₹1,236.00", percent: 24, color: "#70c6b5", icon: "food" },
  { label: "Transport", amount: "₹820.00", percent: 16, color: "#9489e3", icon: "transport" },
  { label: "Lifestyle", amount: "₹690.00", percent: 13, color: "#f4cf70", icon: "sparkles" },
];

export const initialTransactions: Transaction[] = [
  { id: "txn-whole-foods", merchant: "Whole Foods Market", category: "Groceries", date: "Today, 9:42 AM", amount: "-₹86.42", type: "expense", icon: "food", color: "mint", member: "Alex Morgan", owner: "Alex Morgan", account: "Main checking", visibility: "shared", status: "posted", description: "Weekly groceries" },
  { id: "txn-acme-studio", merchant: "Acme Studio", category: "Salary", date: "Nov 28, 2024", amount: "+₹4,280.00", type: "income", icon: "briefcase", color: "blue", member: "Alex Morgan", owner: "Alex Morgan", account: "Main checking", visibility: "shared", status: "posted", description: "November salary" },
  { id: "txn-netflix", merchant: "Netflix", category: "Entertainment", date: "Nov 27, 2024", amount: "-₹17.99", type: "expense", icon: "play", color: "red", member: "Alex Morgan", owner: "Alex Morgan", account: "Personal card", visibility: "private", status: "posted", description: "Monthly subscription" },
  { id: "txn-shell", merchant: "Shell Gas Station", category: "Transport", date: "Nov 26, 2024", amount: "-₹64.10", type: "expense", icon: "transport", color: "purple", member: "Jamie Morgan", owner: "Jamie Morgan", account: "Family card", visibility: "shared", status: "pending", description: "Fuel" },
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

export const familyMembers = [
  { name: "Alex Morgan", role: "You · Owner", initials: "AM", tone: "orange", state: "All set" },
  { name: "Jamie Morgan", role: "Partner", initials: "JM", tone: "purple", state: "2 tasks" },
  { name: "Taylor Morgan", role: "Teen account", initials: "TM", tone: "blue", state: "On track" },
  { name: "Sam Morgan", role: "Child savings", initials: "SM", tone: "mint", state: "Growing" },
];
