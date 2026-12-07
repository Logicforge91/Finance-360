import { createTransaction, listTransactions } from "./transaction.service.js";

export function getTransactions(context, searchParams) {
  return listTransactions(context, searchParams);
}

export function postTransaction(context, options) {
  return createTransaction({ ...context, ...options });
}
