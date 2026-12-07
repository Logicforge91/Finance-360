import { createAccount, findAccount, listAccounts, reconcileAccount, updateAccount } from "./account.service.js";

export function getAccounts(context, searchParams) {
  return listAccounts(context, searchParams);
}

export function postAccount(context, options) {
  return createAccount({ ...context, ...options });
}

export function getAccount(context, accountId) {
  return findAccount(context, accountId);
}

export function patchAccount(context, accountId, options) {
  return updateAccount({ ...context, ...options }, accountId);
}

export function postAccountReconciliation(context, accountId, options) {
  return reconcileAccount({ ...context, ...options }, accountId);
}
