export type MemberRole = "Owner" | "Partner" | "Teen account" | "Child savings";
export type TransactionType = "income" | "expense" | "refund" | "transfer";
export type TransactionStatus = "posted" | "pending" | "needs_review";
export type UserRole = "Admin" | "Member" | "Viewer";
export type ThemePreference = "light" | "dark" | "system";
export type AccountType = "cash" | "bank" | "joint" | "wallet" | "credit_card";
export type CategoryType = "income" | "expense";

export type Category = {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  parentId?: string;
  scope: string;
  archived?: boolean;
};

export type CategoryDraft = Omit<Category, "id" | "archived">;

export type NotificationType = "bill_due" | "budget_threshold" | "loan_due" | "goal_milestone" | "family_access" | "system";
export type NotificationChannel = "in_app" | "email" | "push";

export type NotificationPreference = {
  type: NotificationType;
  inApp: boolean;
  email: boolean;
  push: boolean;
  threshold: number;
  reminderDays: number;
};

export type FinanceNotification = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  channel: NotificationChannel;
  relatedRoute?: string;
  relatedRecordId?: string;
  relatedLabel?: string;
  visibility: "private" | "shared";
  audienceMemberIds: string[];
  dedupeKey: string;
};

export type FamilyMember = {
  name: string;
  role: string;
  initials: string;
  tone: string;
  state: string;
};

export type FamilyMemberStatus = "active" | "revoked";
export type InvitationStatus = "accepted" | "pending" | "expired" | "revoked";

export type FamilyAccess = {
  viewSharedRecords: boolean;
  manageSharedRecords: boolean;
  viewReports: boolean;
  manageOwnRecords: boolean;
};

export type WorkspaceMember = {
  id: string;
  name: string;
  email: string;
  initials: string;
  tone: string;
  role: UserRole;
  status: FamilyMemberStatus;
  invitationStatus: InvitationStatus;
  isOwner?: boolean;
  access: FamilyAccess;
  joinedAt?: string;
  lastActiveAt?: string;
};

export type WorkspaceInvitation = {
  id: string;
  email: string;
  role: UserRole;
  access: FamilyAccess;
  invitedAt: string;
  expiresAt: string;
  status: Exclude<InvitationStatus, "accepted">;
};

export type FamilyWorkspaceSettings = {
  familyName: string;
  currency: string;
  dateFormat: string;
  defaultVisibility: "private" | "shared";
  ownerId: string;
};

export type FamilyWorkspace = {
  id: string;
  settings: FamilyWorkspaceSettings;
  members: WorkspaceMember[];
  invitations: WorkspaceInvitation[];
};

export type AuditEvent = {
  id: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  actorId: string;
  actorName: string;
  summary: string;
  timestamp: string;
};

export type FamilyInvitationDraft = {
  email: string;
  role: UserRole;
  access: FamilyAccess;
};

export type SplitMethod = "equal" | "percentage" | "exact";
export type SplitSettlementStatus = "unsettled" | "partial" | "settled";

export type SplitAllocationInput = {
  participantId: string;
  percentageBasisPoints?: number;
  amountPaise?: number;
};

export type SplitShare = {
  participantId: string;
  amountPaise: number;
  percentageBasisPoints?: number;
};

export type SplitSettlement = {
  id: string;
  fromParticipantId: string;
  toParticipantId: string;
  amountPaise: number;
  date: string;
  notes?: string;
};

export type ExpenseSplit = {
  id: string;
  expense: string;
  amountPaise: number;
  date: string;
  payerId: string;
  participantIds: string[];
  method: SplitMethod;
  shares: SplitShare[];
  visibility: "private" | "shared";
  notes?: string;
  settlements: SplitSettlement[];
};

export type ExpenseSplitDraft = {
  expense: string;
  amountPaise: number;
  date: string;
  payerId: string;
  participantIds: string[];
  method: SplitMethod;
  allocations: SplitAllocationInput[];
  visibility: "private" | "shared";
  notes?: string;
};

export type SplitSettlementDraft = Omit<SplitSettlement, "id" | "toParticipantId">;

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
  billId?: string;
  billOccurrenceId?: string;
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
  owner?: string;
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

export type BillFrequency = "one-time" | "weekly" | "biweekly" | "monthly" | "quarterly" | "yearly";
export type BillStatus = "upcoming" | "due" | "overdue" | "paid" | "skipped";
export type BillOccurrenceRecordStatus = "rescheduled" | "skipped" | "paid";

export type BillOccurrenceRecord = {
  id: string;
  originalDueDate: string;
  dueDate: string;
  status: BillOccurrenceRecordStatus;
  amount?: number;
  paidDate?: string;
  account?: string;
  transactionId?: string;
  notes?: string;
};

export type Bill = {
  id: string;
  name: string;
  amount: number;
  category: string;
  dueDate: string;
  frequency: BillFrequency;
  startDate: string;
  endDate?: string;
  reminderDays?: number;
  account?: string;
  owner: string;
  visibility: "private" | "shared";
  occurrences: BillOccurrenceRecord[];
};

export type BillDraft = Omit<Bill, "id" | "occurrences">;

export type BillOccurrence = {
  id: string;
  billId: string;
  name: string;
  amount: number;
  category: string;
  originalDueDate: string;
  dueDate: string;
  frequency: BillFrequency;
  status: BillStatus;
  account?: string;
  owner: string;
  visibility: "private" | "shared";
  reminderDays?: number;
  paidDate?: string;
  transactionId?: string;
  exception?: "rescheduled" | "skipped";
  notes?: string;
};

export type BillPaymentDraft = {
  paidDate: string;
  amount: number;
  account: string;
  notes?: string;
};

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
