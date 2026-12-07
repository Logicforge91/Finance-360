import type { AuditEvent } from "../../types/finance.ts";
import type { ApiSession } from "./client.ts";
import { apiRequest } from "./client.ts";

export type ApiMember = {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Member" | "Viewer";
  status: "active" | "revoked";
  isOwner?: boolean;
  joinedAt?: string;
  lastActiveAt?: string;
  access: { viewSharedRecords: boolean; manageSharedRecords: boolean; viewReports: boolean; manageOwnRecords: boolean };
};

export type ApiWorkspace = { id: string; name: string; currency: string; memberCount: number; ownerId?: string; dateFormat?: string; defaultVisibility?: "private" | "shared" };
export type ApiMeResponse = { data: ApiMember; workspace: ApiWorkspace };
export type ApiAccount = {
  id: string;
  name: string;
  type: "cash" | "bank" | "joint" | "wallet" | "credit_card";
  openingBalance: string;
  openingBalancePaise: number;
  openingDate: string;
  currency: string;
  ownerId: string;
  visibility: "private" | "shared";
  lastFour?: string;
  maskedIdentifier?: string | null;
  archived?: boolean;
  reconciledBalance?: string;
  reconciledBalancePaise?: number;
  lastReconciledAt?: string;
};

export type ApiTransaction = {
  id: string;
  workspaceId: string;
  type: "income" | "expense" | "refund" | "transfer";
  amount: string;
  amountPaise: number;
  date: string;
  accountId: string;
  destinationAccountId?: string;
  transferId?: string;
  direction?: "in" | "out";
  category: string;
  description: string;
  notes?: string;
  ownerId: string;
  visibility: "private" | "shared";
  status: "posted" | "pending" | "needs_review";
};

export type WorkspaceBundle = {
  me: ApiMeResponse;
  members: ApiMember[];
  invitations: Array<{ id: string; email: string; role: "Admin" | "Member" | "Viewer"; access: ApiMember["access"]; invitedAt: string; expiresAt: string; status: "pending" | "expired" | "revoked" }>;
  accounts: ApiAccount[];
  transactions: ApiTransaction[];
  data: ApiWorkspaceData;
  auditLog: AuditEvent[];
};

export type ApiWorkspaceData = {
  categories: unknown[];
  budgets: unknown[];
  goals: unknown[];
  loans: unknown[];
  assets: unknown[];
  bills: unknown[];
  expenseSplits: unknown[];
  notificationPreferences: unknown[];
  readNotificationIds: string[];
};

export async function registerUser(input: { name: string; email: string; password: string; familyName: string; currency: string }) {
  const response = await apiRequest<{ data: ApiSession }>("/auth/register", { method: "POST", body: JSON.stringify(input) });
  return response.data;
}

export async function loginUser(input: { email: string; password: string }) {
  const response = await apiRequest<{ data: ApiSession }>("/auth/login", { method: "POST", body: JSON.stringify(input) });
  return response.data;
}

export async function loadWorkspace(session: ApiSession): Promise<WorkspaceBundle> {
  const [me, members, accounts, transactions, data, auditLog] = await Promise.all([
    apiRequest<ApiMeResponse>(`/me?workspaceId=${encodeURIComponent(session.workspaceId)}`),
    apiRequest<{ data: ApiMember[]; invitations?: WorkspaceBundle["invitations"] }>(`/workspaces/${session.workspaceId}/members`),
    apiRequest<{ data: ApiAccount[] }>(`/workspaces/${session.workspaceId}/accounts`),
    apiRequest<{ data: ApiTransaction[] }>("/workspaces/" + session.workspaceId + "/transactions?pageSize=100"),
    apiRequest<{ data: ApiWorkspaceData }>("/workspaces/" + session.workspaceId + "/data"),
    apiRequest<{ data: AuditEvent[] }>("/workspaces/" + session.workspaceId + "/audit-log"),
  ]);
  return { me, members: members.data, invitations: members.invitations || [], accounts: accounts.data, transactions: transactions.data, data: data.data, auditLog: auditLog.data };
}

export async function saveWorkspaceData(session: ApiSession, data: ApiWorkspaceData) {
  const response = await apiRequest<{ data: ApiWorkspaceData }>(`/workspaces/${session.workspaceId}/data`, { method: "PATCH", body: JSON.stringify({ data }) });
  return response.data;
}

export async function createInvitation(session: ApiSession, body: Record<string, unknown>) {
  const response = await apiRequest<{ data: WorkspaceBundle["invitations"][number] }>(`/workspaces/${session.workspaceId}/invitations`, { method: "POST", body: JSON.stringify(body) });
  return response.data;
}

export async function updateInvitation(session: ApiSession, invitationId: string, action: "resend" | "revoke") {
  const response = await apiRequest<{ data: WorkspaceBundle["invitations"][number] }>(`/workspaces/${session.workspaceId}/invitations/${invitationId}`, { method: "PATCH", body: JSON.stringify({ action }) });
  return response.data;
}

export async function updateMember(session: ApiSession, memberId: string, body: Record<string, unknown>) {
  const response = await apiRequest<{ data: ApiMember }>(`/workspaces/${session.workspaceId}/members/${memberId}`, { method: "PATCH", body: JSON.stringify(body) });
  return response.data;
}

export async function removeMember(session: ApiSession, memberId: string) {
  const response = await apiRequest<{ data: ApiMember }>(`/workspaces/${session.workspaceId}/members/${memberId}`, { method: "DELETE" });
  return response.data;
}

export async function createTransaction(session: ApiSession, body: Record<string, unknown>) {
  const response = await apiRequest<{ data: ApiTransaction | ApiTransaction[] }>(`/workspaces/${session.workspaceId}/transactions`, { method: "POST", body: JSON.stringify(body) });
  return response.data;
}

export async function updateTransaction(session: ApiSession, id: string, body: Record<string, unknown>) {
  const response = await apiRequest<{ data: ApiTransaction }>(`/workspaces/${session.workspaceId}/transactions/${id}`, { method: "PATCH", body: JSON.stringify(body) });
  return response.data;
}

export async function deleteTransaction(session: ApiSession, id: string) {
  return apiRequest<{ data: { deletedIds: string[] } }>(`/workspaces/${session.workspaceId}/transactions/${id}`, { method: "DELETE" });
}

export async function createAccount(session: ApiSession, body: Record<string, unknown>) {
  const response = await apiRequest<{ data: ApiAccount }>(`/workspaces/${session.workspaceId}/accounts`, { method: "POST", body: JSON.stringify(body) });
  return response.data;
}

export async function updateAccount(session: ApiSession, id: string, body: Record<string, unknown>) {
  const response = await apiRequest<{ data: ApiAccount }>(`/workspaces/${session.workspaceId}/accounts/${id}`, { method: "PATCH", body: JSON.stringify(body) });
  return response.data;
}

export async function reconcileAccount(session: ApiSession, id: string, statementBalance: number) {
  const response = await apiRequest<{ data: ApiAccount }>(`/workspaces/${session.workspaceId}/accounts/${id}/reconcile`, { method: "POST", body: JSON.stringify({ statementBalance }) });
  return response.data;
}

export async function updateWorkspaceSettings(session: ApiSession, body: Record<string, unknown>) {
  const response = await apiRequest<{ data: ApiWorkspace }>(`/workspaces/${session.workspaceId}/settings`, { method: "PATCH", body: JSON.stringify(body) });
  return response.data;
}
