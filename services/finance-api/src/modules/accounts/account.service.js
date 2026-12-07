import { randomUUID } from "node:crypto";
import { canViewRecord } from "../../domain/access.js";
import { amountFromPaise, parseAmountToPaise } from "../../domain/money.js";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";

export function listAccounts({ workspace, member }) {
  return { data: workspace.accounts.filter((account) => canViewRecord(member, account)).map(presentAccount) };
}

export async function createAccount({ request, workspace, member, store, maxBodyBytes }) {
  const value = await readJsonBody(request, maxBodyBytes);
  if (!member.access.manageOwnRecords && !member.access.manageSharedRecords) throw HttpError.forbidden("You cannot create accounts");
  const rawOpeningBalance = value.openingBalancePaise ?? value.openingBalance ?? "0";
  const openingBalancePaise = rawOpeningBalance === 0 || rawOpeningBalance === "0" ? 0 : parseAmountToPaise(rawOpeningBalance);
  if (!String(value.name || "").trim() || openingBalancePaise === null || openingBalancePaise < 0) throw HttpError.unprocessable("Account name and a non-negative opening balance are required");
  const account = { id: randomUUID(), name: String(value.name).trim(), type: value.type || "bank", openingBalancePaise, openingDate: value.openingDate || new Date().toISOString().slice(0, 10), currency: value.currency || workspace.currency, ownerId: member.id, visibility: value.visibility === "private" ? "private" : "shared" };
  store.addAccount(workspace, account);
  return { status: 201, body: { data: presentAccount(account) } };
}

function presentAccount(account) {
  return { ...account, openingBalance: amountFromPaise(account.openingBalancePaise) };
}
