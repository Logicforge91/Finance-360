import { randomUUID } from "node:crypto";
import { canMutateRecord, canViewRecord } from "../../domain/access.js";
import { amountFromPaise, isIsoDate, parseNonNegativeAmountToPaise } from "../../domain/money.js";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";

const accountTypes = new Set(["cash", "bank", "joint", "wallet", "credit_card"]);

export function listAccounts({ workspace, member }, searchParams = new URLSearchParams()) {
  const includeArchived = searchParams.get("includeArchived") === "true";
  return { data: workspace.accounts.filter((account) => canViewRecord(member, account) && (includeArchived || !account.archived)).map(presentAccount) };
}

export function findAccount({ workspace, member }, accountId) {
  const account = workspace.accounts.find((item) => item.id === accountId);
  if (!account) throw HttpError.notFound("Account not found");
  if (!canViewRecord(member, account)) throw HttpError.forbidden("You cannot view this account");
  return { data: presentAccount(account) };
}

export async function createAccount({ request, workspace, member, store, maxBodyBytes }) {
  const value = await readJsonBody(request, maxBodyBytes);
  const visibility = value.visibility === "private" ? "private" : "shared";
  assertCanCreate(member, visibility);
  const openingBalancePaise = parseNonNegativeAmountToPaise(value.openingBalancePaise ?? value.openingBalance ?? "0");
  if (!String(value.name || "").trim() || openingBalancePaise === null) {
    throw HttpError.unprocessable("Account name and a non-negative opening balance are required");
  }
  if (value.type && !accountTypes.has(value.type)) throw HttpError.unprocessable("Account type is invalid");
  if (value.openingDate && !isIsoDate(value.openingDate)) throw HttpError.unprocessable("Opening date must use YYYY-MM-DD format");
  const account = {
    id: randomUUID(),
    name: String(value.name).trim(),
    type: value.type || "bank",
    openingBalancePaise,
    openingDate: value.openingDate || new Date().toISOString().slice(0, 10),
    currency: String(value.currency || workspace.currency).toUpperCase(),
    ownerId: member.id,
    visibility,
    lastFour: normalizeLastFour(value.lastFour),
    archived: false,
  };
  store.addAccount(workspace, account);
  return { status: 201, body: { data: presentAccount(account) } };
}

export async function updateAccount({ request, workspace, member, store, maxBodyBytes }, accountId) {
  const account = getMutableAccount({ workspace, member }, accountId);
  const value = await readJsonBody(request, maxBodyBytes);
  const update = {};
  if (value.name !== undefined) {
    if (!String(value.name).trim()) throw HttpError.unprocessable("Account name cannot be empty");
    update.name = String(value.name).trim();
  }
  if (value.type !== undefined) {
    if (!accountTypes.has(value.type)) throw HttpError.unprocessable("Account type is invalid");
    update.type = value.type;
  }
  if (value.openingBalance !== undefined || value.openingBalancePaise !== undefined) {
    if (workspace.transactions.some((transaction) => transaction.accountId === account.id)) {
      throw HttpError.conflict("Opening balance cannot change after transactions exist");
    }
    const openingBalancePaise = parseNonNegativeAmountToPaise(value.openingBalancePaise ?? value.openingBalance);
    if (openingBalancePaise === null) throw HttpError.unprocessable("Opening balance must be non-negative and use at most two decimals");
    update.openingBalancePaise = openingBalancePaise;
  }
  if (value.openingDate !== undefined) {
    if (!isIsoDate(value.openingDate)) throw HttpError.unprocessable("Opening date must use YYYY-MM-DD format");
    update.openingDate = value.openingDate;
  }
  if (value.currency !== undefined) update.currency = String(value.currency).toUpperCase();
  if (value.lastFour !== undefined) update.lastFour = normalizeLastFour(value.lastFour);
  if (value.visibility !== undefined) {
    const visibility = value.visibility === "private" ? "private" : value.visibility === "shared" ? "shared" : null;
    if (!visibility) throw HttpError.unprocessable("Visibility is invalid");
    assertCanCreate(member, visibility);
    update.visibility = visibility;
  }
  if (value.archived !== undefined) update.archived = Boolean(value.archived);
  const updated = store.updateAccount(workspace, account.id, update);
  return { status: 200, body: { data: presentAccount(updated) } };
}

export async function reconcileAccount({ request, workspace, member, store, maxBodyBytes }, accountId) {
  const account = getMutableAccount({ workspace, member }, accountId);
  const value = await readJsonBody(request, maxBodyBytes);
  const reconciledBalancePaise = parseNonNegativeAmountToPaise(value.statementBalancePaise ?? value.statementBalance);
  if (reconciledBalancePaise === null) throw HttpError.unprocessable("Statement balance must be non-negative and use at most two decimals");
  const updated = store.updateAccount(workspace, account.id, { reconciledBalancePaise, lastReconciledAt: new Date().toISOString() });
  return { status: 200, body: { data: presentAccount(updated) } };
}

function getMutableAccount(context, accountId) {
  const account = context.workspace.accounts.find((item) => item.id === accountId);
  if (!account) throw HttpError.notFound("Account not found");
  if (!canMutateRecord(context.member, account)) throw HttpError.forbidden("You cannot change this account");
  return account;
}

function assertCanCreate(member, visibility) {
  if (visibility === "shared" && !member.access.manageSharedRecords) throw HttpError.forbidden("You cannot manage shared accounts");
  if (visibility === "private" && !member.access.manageOwnRecords) throw HttpError.forbidden("You cannot manage private accounts");
}

function normalizeLastFour(value) {
  if (value === undefined || value === null || value === "") return undefined;
  if (!/^\d{4}$/.test(String(value))) throw HttpError.unprocessable("Last four digits must contain exactly four numbers");
  return String(value);
}

function presentAccount(account) {
  return {
    ...account,
    openingBalance: amountFromPaise(account.openingBalancePaise),
    openingBalancePaise: account.openingBalancePaise,
    reconciledBalance: account.reconciledBalancePaise === undefined ? undefined : amountFromPaise(account.reconciledBalancePaise),
    reconciledBalancePaise: account.reconciledBalancePaise,
    maskedIdentifier: account.lastFour ? `•••• ${account.lastFour}` : null,
  };
}
