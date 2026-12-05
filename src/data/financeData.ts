import type { Transaction } from "../types/finance.ts";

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

export const familyMembers = [
  { name: "Alex Morgan", role: "You · Owner", initials: "AM", tone: "orange", state: "All set" },
  { name: "Jamie Morgan", role: "Partner", initials: "JM", tone: "purple", state: "2 tasks" },
  { name: "Taylor Morgan", role: "Teen account", initials: "TM", tone: "blue", state: "On track" },
  { name: "Sam Morgan", role: "Child savings", initials: "SM", tone: "mint", state: "Growing" },
];
