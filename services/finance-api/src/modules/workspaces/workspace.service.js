import { canViewRecord, isActiveMember } from "../../domain/access.js";
import { amountFromPaise } from "../../domain/money.js";
import { HttpError } from "../../shared/errors/httpError.js";

export function requireWorkspaceContext(store, workspaceId, userId) {
  const workspace = store.getWorkspace(workspaceId);
  if (!workspace) throw new HttpError(404, "Workspace not found", "workspace_not_found");
  if (typeof userId !== "string" || !userId) throw HttpError.unauthorized();
  const member = store.getMember(workspace, userId);
  if (!isActiveMember(member)) throw HttpError.forbidden("Workspace access denied");
  return { workspace, member };
}

export function getWorkspaceIdentity({ workspace, member }) {
  return { data: presentMember(member), workspace: presentWorkspace(workspace) };
}

export function listWorkspaceMembers({ workspace, member }) {
  if (!member.access.viewSharedRecords) throw HttpError.forbidden("You cannot view workspace members");
  return { data: workspace.members.map(presentMember), invitations: (workspace.invitations || []).map((invitation) => presentInvitation({ ...invitation, status: invitation.status === "pending" && invitation.expiresAt < todayKey() ? "expired" : invitation.status })) };
}

export function updateWorkspaceSettings({ workspace, member, store }, value) {
  if (!member.isOwner) throw HttpError.forbidden("Only the workspace owner can change settings");
  const name = value.name === undefined ? workspace.name : String(value.name || "").trim();
  const currency = value.currency === undefined ? workspace.currency : String(value.currency || "").trim().toUpperCase();
  if (!name) throw HttpError.unprocessable("Workspace name cannot be empty");
  if (!/^[A-Z]{3}$/.test(currency)) throw HttpError.unprocessable("Currency must be a three-letter code");
  const dateFormat = value.dateFormat === undefined ? workspace.dateFormat || "DD/MM/YYYY" : String(value.dateFormat);
  if (!["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].includes(dateFormat)) throw HttpError.unprocessable("Date format is invalid");
  const defaultVisibility = value.defaultVisibility === undefined ? workspace.defaultVisibility || "private" : String(value.defaultVisibility);
  if (!["private", "shared"].includes(defaultVisibility)) throw HttpError.unprocessable("Default visibility is invalid");
  const ownerId = value.ownerId === undefined ? workspace.ownerId || member.id : String(value.ownerId);
  const nextOwner = workspace.members.find((candidate) => candidate.id === ownerId && candidate.status === "active");
  if (!nextOwner) throw HttpError.unprocessable("Workspace owner must be an active member");
  workspace.name = name;
  workspace.currency = currency;
  workspace.dateFormat = dateFormat;
  workspace.defaultVisibility = defaultVisibility;
  workspace.ownerId = nextOwner.id;
  workspace.members = workspace.members.map((candidate) => candidate.id === nextOwner.id
    ? { ...candidate, isOwner: true, role: "Admin", access: { viewSharedRecords: true, manageSharedRecords: true, viewReports: true, manageOwnRecords: true } }
    : candidate.isOwner
      ? { ...candidate, isOwner: false }
      : candidate);
  if (store) store.touch?.(workspace);
  return { data: presentWorkspace(workspace) };
}

export function buildSummary({ workspace, member }) {
  const accounts = workspace.accounts.filter((account) => canViewRecord(member, account));
  const transactions = workspace.transactions.filter((transaction) => canViewRecord(member, transaction));
  const totals = transactions.reduce((summary, transaction) => {
    if (transaction.type === "income") summary.incomePaise += transaction.amountPaise;
    if (transaction.type === "refund") summary.refundsPaise += transaction.amountPaise;
    if (transaction.type === "expense") summary.expensesPaise += transaction.amountPaise;
    return summary;
  }, { incomePaise: 0, refundsPaise: 0, expensesPaise: 0 });
  const balances = accounts.map((account) => ({ accountId: account.id, balancePaise: accountBalance(account, transactions) }));
  const totalBalancePaise = balances.reduce((total, item) => total + item.balancePaise, 0);
  const surplusPaise = totals.incomePaise + totals.refundsPaise - totals.expensesPaise;
  return {
    data: {
      currency: workspace.currency,
      totals: {
        balancePaise: totalBalancePaise,
        balance: amountFromPaise(totalBalancePaise),
        incomePaise: totals.incomePaise,
        income: amountFromPaise(totals.incomePaise),
        refundsPaise: totals.refundsPaise,
        refunds: amountFromPaise(totals.refundsPaise),
        expensesPaise: totals.expensesPaise,
        expenses: amountFromPaise(totals.expensesPaise),
        surplusPaise,
        surplus: amountFromPaise(surplusPaise),
      },
      authorizedRecordCounts: { accounts: accounts.length, transactions: transactions.length },
      balances,
    },
  };
}

function accountBalance(account, transactions) {
  return account.openingBalancePaise + transactions
    .filter((transaction) => transaction.accountId === account.id)
    .reduce((balance, transaction) => {
      if (transaction.type === "income" || transaction.type === "refund") return balance + transaction.amountPaise;
      if (transaction.type === "expense") return balance - transaction.amountPaise;
      if (transaction.type === "transfer") return balance + (transaction.direction === "in" ? transaction.amountPaise : -transaction.amountPaise);
      return balance;
    }, 0);
}

export function presentMember(member) {
  return { id: member.id, name: member.name, email: member.email, role: member.role, status: member.status, isOwner: Boolean(member.isOwner), access: member.access };
}

function presentWorkspace(workspace) {
  return { id: workspace.id, name: workspace.name, currency: workspace.currency, memberCount: workspace.members.length, ownerId: workspace.ownerId, dateFormat: workspace.dateFormat || "DD/MM/YYYY", defaultVisibility: workspace.defaultVisibility || "private" };
}

function presentInvitation(invitation) {
  return { ...invitation, access: { ...invitation.access } };
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}
