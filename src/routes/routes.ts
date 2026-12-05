export const routes = [
  { path: "/", label: "Overview", feature: "dashboard" },
  { path: "/transactions", label: "Transactions", feature: "transactions" },
  { path: "/calendar", label: "Financial calendar", feature: "bills" },
  { path: "/debts", label: "Debt management", feature: "loans" },
  { path: "/reports", label: "Annual reports", feature: "reports" },
  { path: "/net-worth", label: "Net worth", feature: "investments" },
] as const;
