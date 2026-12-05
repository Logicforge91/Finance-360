export type MemberRole = "Owner" | "Partner" | "Teen account" | "Child savings";
export type TransactionType = "income" | "expense" | "refund" | "transfer";
export type TransactionStatus = "posted" | "pending" | "needs_review";
export type UserRole = "Admin" | "Member" | "Viewer";
export type AccountType = "cash" | "bank" | "joint" | "wallet" | "credit_card";

export type FamilyMember = {
  name: string;
  role: string;
  initials: string;
  tone: string;
  state: string;
};

export type Transaction = {
  merchant: string;
  category: string;
  date: string;
  amount: string;
  type: TransactionType;
  icon: string;
  color: string;
  member?: string;
  account?: string;
  visibility?: "private" | "shared";
  id?: string;
  owner?: string;
  status?: TransactionStatus;
  destinationAccount?: string;
  description?: string;
  notes?: string;
  receiptName?: string;
  linkedTransactionId?: string;
};

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  openingDate: string;
  currency: string;
  owner: string;
  visibility: "private" | "shared";
  lastFour?: string;
  archived?: boolean;
  reconciledBalance?: number;
  lastReconciledAt?: string;
};

export type AccountDraft = Omit<Account, "id" | "archived" | "reconciledBalance" | "lastReconciledAt">;
export type AccountTransferDraft = {
  sourceAccount: string;
  destinationAccount: string;
  amount: number;
  date: string;
  description: string;
};

export type Budget = {
  id: string;
  name: string;
  period: string;
  scope: string;
  allocations: BudgetAllocation[];
  history?: BudgetHistory[];
};

export type BudgetAllocation = {
  id: string;
  category: string;
  limit: number;
  alertPercentage: number;
};

export type BudgetHistory = {
  period: string;
  allocated: number;
  spent: number;
};

export type BudgetDraft = Omit<Budget, "id" | "history">;

export type GoalContributionType = "earmark" | "deposit" | "withdrawal";
export type Goal = {
  id: string;
  name: string;
  target: number;
  deadline: string;
  icon: string;
  owner: string;
  visibility: "private" | "shared";
  contributions: GoalContribution[];
  archived?: boolean;
};

export type GoalContribution = {
  id: string;
  amount: number;
  type: GoalContributionType;
  date: string;
  linkedAccount?: string;
  notes?: string;
};

export type GoalDraft = Omit<Goal, "id" | "contributions" | "archived">;

export type LoanType = "Home loan" | "Auto loan" | "Education loan" | "Personal loan" | "Other";
export type LoanStatus = "active" | "closed";

export type LoanPayment = {
  id: string;
  date: string;
  amount: number;
  principal: number;
  interest: number;
  account: string;
  notes?: string;
  estimated?: boolean;
  corrected?: boolean;
};

export type Loan = {
  id: string;
  lender: string;
  loanType: LoanType;
  principal: number;
  interestRate: number;
  tenureMonths: number;
  startDate: string;
  emi: number;
  dueDate: string;
  owner: string;
  visibility: "private" | "shared";
  status: LoanStatus;
  payments: LoanPayment[];
};

export type LoanDraft = Omit<Loan, "id" | "payments">;
export type LoanPaymentDraft = Omit<LoanPayment, "id" | "estimated" | "corrected">;

export type AssetType = "Equity" | "Mutual fund" | "Fixed deposit" | "Real estate" | "Gold" | "Vehicle" | "Other";
export type AssetTransactionType = "purchase" | "sale" | "income" | "fee";

export type AssetValuation = {
  id: string;
  date: string;
  value: number;
  source: "manual";
  notes?: string;
};

export type AssetTransaction = {
  id: string;
  date: string;
  type: AssetTransactionType;
  amount: number;
  units?: number;
  realizedGain?: number;
  notes?: string;
};

export type Asset = {
  id: string;
  assetType: AssetType;
  name: string;
  owner: string;
  purchaseDate: string;
  cost: number;
  units?: number;
  valuationDate?: string;
  currentValue?: number;
  maturityDate?: string;
  visibility: "private" | "shared";
  valuations: AssetValuation[];
  transactions: AssetTransaction[];
};

export type AssetDraft = Omit<Asset, "id" | "valuations" | "transactions">;
export type AssetValuationDraft = Omit<AssetValuation, "id" | "source">;
export type AssetTransactionDraft = Omit<AssetTransaction, "id">;

export type FinanceRoute = {
  label: string;
  path: string;
  icon: string;
};
