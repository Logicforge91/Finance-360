export type MemberRole = "Owner" | "Partner" | "Teen account" | "Child savings";
export type TransactionType = "income" | "expense" | "refund" | "transfer";
export type TransactionStatus = "posted" | "pending" | "needs_review";
export type UserRole = "Admin" | "Member" | "Viewer";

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

export type FinanceRoute = {
  label: string;
  path: string;
  icon: string;
};
