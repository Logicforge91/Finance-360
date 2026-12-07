import { createAccount, listAccounts } from "./account.service.js";

export function getAccounts(context) {
  return listAccounts(context);
}

export function postAccount(context, options) {
  return createAccount({ ...context, ...options });
}
