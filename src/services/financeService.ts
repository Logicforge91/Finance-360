import type { Transaction } from "../types/finance";

export const financeService = {
  async getRecentTransactions(): Promise<Transaction[]> {
    return [];
  },
  async saveTransaction(transaction: Transaction): Promise<Transaction> {
    return transaction;
  },
};
