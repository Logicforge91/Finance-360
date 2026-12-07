import { randomUUID } from "node:crypto";
import { canMutateRecord, canViewRecord } from "../../domain/access.js";
import { amountFromPaise, parseAmountToPaise } from "../../domain/money.js";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";

const transactionTypes = new Set(["income", "expense", "refund", "transfer"]);

export function listTransactions({ workspace, member }, searchParams) {
  const query = (searchParams.get("search") || "").trim().toLowerCase();
  const type = searchParams.get("type");
  const accountId = searchParams.get("accountId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(searchParams.get("pageSize") || "25", 10) || 25));
  const filtered = workspace.transactions.filter((transaction) => {
    if (!canViewRecord(member, transaction)) return false;
    if (type && transaction.type !== type) return false;
    if (accountId && transaction.accountId !== accountId) return false;
    if (from && transaction.date < from) return false;
    if (to && transaction.date > to) return false;
    if (query && ![transaction.description, transaction.category, transaction.type].filter(Boolean).join(" ").toLowerCase().includes(query)) return false;
    return true;
  });
  const start = (page - 1) * pageSize;
  return { data: filtered.slice(start, start + pageSize).map(presentTransaction), pagination: { page, pageSize, total: filtered.length, totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)) } };
}

export async function createTransaction({ request, workspace, member, store, maxBodyBytes }) {
  const value = await readJsonBody(request, maxBodyBytes);
  if (!member.access.manageOwnRecords && !member.access.manageSharedRecords) throw HttpError.forbidden("You cannot create transactions");
  if (!transactionTypes.has(value.type)) throw HttpError.unprocessable("Transaction type is invalid");
  const amountPaise = parseAmountToPaise(value.amountPaise ?? value.amount);
  if (!amountPaise) throw HttpError.unprocessable("Amount must be a positive value with at most two decimals");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.date || "")) throw HttpError.unprocessable("Date must use YYYY-MM-DD format");
  const sourceAccount = workspace.accounts.find((account) => account.id === value.accountId);
  if (!sourceAccount || !canMutateRecord(member, sourceAccount)) throw HttpError.forbidden("You cannot use this account");
  const base = {
    workspaceId: workspace.id,
    type: value.type,
    amountPaise,
    date: value.date,
    accountId: sourceAccount.id,
    category: String(value.category || "Uncategorized").trim(),
    description: String(value.description || "").trim(),
    ownerId: member.id,
    visibility: value.visibility === "private" ? "private" : "shared",
    status: value.status || "posted",
  };
  if (value.type === "transfer") {
    const destination = workspace.accounts.find((account) => account.id === value.destinationAccountId);
    if (!destination || destination.id === sourceAccount.id || !canMutateRecord(member, destination)) throw HttpError.unprocessable("Transfer accounts must be different and authorized");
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

function presentTransaction(transaction) {
  return { ...transaction, amount: amountFromPaise(transaction.amountPaise) };
}
