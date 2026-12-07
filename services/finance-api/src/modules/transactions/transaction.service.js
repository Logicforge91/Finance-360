import { randomUUID } from "node:crypto";
import { canMutateRecord, canViewRecord } from "../../domain/access.js";
import { amountFromPaise, isIsoDate, parseAmountToPaise } from "../../domain/money.js";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";

const transactionTypes = new Set(["income", "expense", "refund", "transfer"]);
const transactionStatuses = new Set(["posted", "pending", "needs_review"]);

export function listTransactions({ workspace, member }, searchParams) {
  const query = (searchParams.get("search") || "").trim().toLowerCase();
  const type = searchParams.get("type");
  const accountId = searchParams.get("accountId");
  const ownerId = searchParams.get("ownerId");
  const status = searchParams.get("status");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const sort = searchParams.get("sort") || "date-desc";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(searchParams.get("pageSize") || "25", 10) || 25));
  const filtered = workspace.transactions.filter((transaction) => {
    if (!canViewRecord(member, transaction)) return false;
    if (type && type !== "all" && transaction.type !== type) return false;
    if (accountId && transaction.accountId !== accountId && transaction.destinationAccountId !== accountId) return false;
    if (ownerId && transaction.ownerId !== ownerId) return false;
    if (status && status !== "all" && transaction.status !== status) return false;
    if (from && transaction.date < from) return false;
    if (to && transaction.date > to) return false;
    if (query && ![transaction.description, transaction.category, transaction.type].filter(Boolean).join(" ").toLowerCase().includes(query)) return false;
    return true;
  }).sort((left, right) => sortTransactions(left, right, sort));
  const start = (page - 1) * pageSize;
  return {
    data: filtered.slice(start, start + pageSize).map(presentTransaction),
    pagination: { page, pageSize, total: filtered.length, totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)) },
  };
}

export function findTransaction({ workspace, member }, transactionId) {
  const transaction = workspace.transactions.find((item) => item.id === transactionId);
  if (!transaction) throw HttpError.notFound("Transaction not found");
  if (!canViewRecord(member, transaction)) throw HttpError.forbidden("You cannot view this transaction");
  return { data: presentTransaction(transaction) };
}

export async function createTransaction({ request, workspace, member, store, maxBodyBytes }) {
  const value = await readJsonBody(request, maxBodyBytes);
  const visibility = normalizeVisibility(value.visibility);
  assertCanCreate(member, visibility);
  const type = value.type;
  if (!transactionTypes.has(type)) throw HttpError.unprocessable("Transaction type is invalid");
  const amountPaise = parseAmountToPaise(value.amountPaise ?? value.amount);
  if (!amountPaise) throw HttpError.unprocessable("Amount must be a positive value with at most two decimals");
  if (!isIsoDate(value.date)) throw HttpError.unprocessable("Date must use YYYY-MM-DD format");
  const sourceAccount = requireWritableAccount(workspace, member, value.accountId);
  const base = {
    workspaceId: workspace.id,
    type,
    amountPaise,
    date: value.date,
    accountId: sourceAccount.id,
    category: String(value.category || (type === "transfer" ? "Transfer" : "Uncategorized")).trim(),
    description: String(value.description || "").trim(),
    notes: String(value.notes || "").trim() || undefined,
    ownerId: member.id,
    visibility,
    status: normalizeStatus(value.status),
  };
  if (type === "transfer") {
    const destination = requireWritableAccount(workspace, member, value.destinationAccountId);
    if (destination.id === sourceAccount.id) throw HttpError.unprocessable("Transfer source and destination must be different");
    const transferId = randomUUID();
    const records = [
      { ...base, id: randomUUID(), transferId, direction: "out", destinationAccountId: destination.id },
      { ...base, id: randomUUID(), accountId: destination.id, transferId, direction: "in", destinationAccountId: sourceAccount.id },
    ];
    records.forEach((record) => store.addTransaction(workspace, record));
    return { status: 201, body: { data: records.map(presentTransaction) } };
  }
  const record = { ...base, id: randomUUID() };
  store.addTransaction(workspace, record);
  return { status: 201, body: { data: presentTransaction(record) } };
}

export async function updateTransaction({ request, workspace, member, store, maxBodyBytes }, transactionId) {
  const transaction = getMutableTransaction({ workspace, member }, transactionId);
  if (transaction.type === "transfer") throw HttpError.conflict("Transfer entries must be edited together");
  const value = await readJsonBody(request, maxBodyBytes);
  const update = {};
  if (value.amount !== undefined || value.amountPaise !== undefined) {
    const amountPaise = parseAmountToPaise(value.amountPaise ?? value.amount);
    if (!amountPaise) throw HttpError.unprocessable("Amount must be a positive value with at most two decimals");
    update.amountPaise = amountPaise;
  }
  if (value.date !== undefined) {
    if (!isIsoDate(value.date)) throw HttpError.unprocessable("Date must use YYYY-MM-DD format");
    update.date = value.date;
  }
  if (value.accountId !== undefined) update.accountId = requireWritableAccount(workspace, member, value.accountId).id;
  if (value.category !== undefined) update.category = String(value.category || "Uncategorized").trim();
  if (value.description !== undefined) update.description = String(value.description || "").trim();
  if (value.notes !== undefined) update.notes = String(value.notes || "").trim() || undefined;
  if (value.status !== undefined) update.status = normalizeStatus(value.status);
  if (value.visibility !== undefined) {
    const visibility = normalizeVisibility(value.visibility);
    assertCanCreate(member, visibility);
    update.visibility = visibility;
  }
  const updated = store.updateTransaction(workspace, transaction.id, update);
  return { status: 200, body: { data: presentTransaction(updated) } };
}

export function deleteTransaction({ workspace, member, store }, transactionId) {
  const transaction = getMutableTransaction({ workspace, member }, transactionId);
  const ids = transaction.transferId
    ? workspace.transactions.filter((item) => item.transferId === transaction.transferId).map((item) => item.id)
    : [transaction.id];
  ids.forEach((id) => store.removeTransaction(workspace, id));
  return { status: 200, body: { data: { deletedIds: ids } } };
}

function getMutableTransaction(context, transactionId) {
  const transaction = context.workspace.transactions.find((item) => item.id === transactionId);
  if (!transaction) throw HttpError.notFound("Transaction not found");
  if (!canMutateRecord(context.member, transaction)) throw HttpError.forbidden("You cannot change this transaction");
  return transaction;
}

function requireWritableAccount(workspace, member, accountId) {
  const account = workspace.accounts.find((item) => item.id === accountId);
  if (!account) throw HttpError.unprocessable("A valid account is required");
  if (!canMutateRecord(member, account)) throw HttpError.forbidden("You cannot use this account");
  if (account.archived) throw HttpError.unprocessable("Archived accounts cannot receive new transactions");
  return account;
}

function assertCanCreate(member, visibility) {
  if (visibility === "shared" && !member.access.manageSharedRecords) throw HttpError.forbidden("You cannot manage shared transactions");
  if (visibility === "private" && !member.access.manageOwnRecords) throw HttpError.forbidden("You cannot manage private transactions");
}

function normalizeVisibility(value) {
  if (value === undefined || value === "shared") return "shared";
  if (value === "private") return "private";
  throw HttpError.unprocessable("Visibility is invalid");
}

function normalizeStatus(value) {
  const status = value || "posted";
  if (!transactionStatuses.has(status)) throw HttpError.unprocessable("Transaction status is invalid");
  return status;
}

function sortTransactions(left, right, sort) {
  if (sort === "amount-asc") return left.amountPaise - right.amountPaise;
  if (sort === "amount-desc") return right.amountPaise - left.amountPaise;
  if (sort === "oldest") return left.date.localeCompare(right.date);
  return right.date.localeCompare(left.date);
}

function presentTransaction(transaction) {
  return { ...transaction, amount: amountFromPaise(transaction.amountPaise), amountPaise: transaction.amountPaise };
}
