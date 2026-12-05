export type MemberRole = "Owner" | "Partner" | "Teen account" | "Child savings";
export type TransactionType = "income" | "expense";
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
};

export type FinanceRoute = {
  label: string;
  path: string;
  icon: string;
};
