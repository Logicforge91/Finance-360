import { createTransaction, deleteTransaction, findTransaction, listTransactions, updateTransaction } from "./transaction.service.js";

export function getTransactions(context, searchParams) {
  return listTransactions(context, searchParams);
}

export function postTransaction(context, options) {
  return createTransaction({ ...context, ...options });
}

export function getTransaction(context, transactionId) {
  return findTransaction(context, transactionId);
}

export function patchTransaction(context, transactionId, options) {
  return updateTransaction({ ...context, ...options }, transactionId);
}

export function removeTransaction(context, transactionId) {
  return deleteTransaction({ ...context }, transactionId);
}
