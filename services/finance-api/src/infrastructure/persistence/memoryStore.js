import { createEmptyData } from "../../data/empty.js";

export class MemoryStore {
  constructor(seed = createEmptyData()) {
    this.loadSnapshot(seed);
  }

  loadSnapshot(seed = createEmptyData()) {
    const snapshot = { ...createEmptyData(), ...seed };
    this.users = new Map((snapshot.users || []).map((user) => [user.id, structuredClone(user)]));
    this.workspaces = new Map(
      (snapshot.workspaces || []).map((workspace) => [workspace.id, structuredClone(workspace)]),
    );
  }

  getWorkspace(id) {
    return this.workspaces.get(id);
  }

  getMember(workspace, memberId) {
    return workspace?.members.find((member) => member.id === memberId);
  }

  getUserByEmail(email) {
    const normalizedEmail = String(email || "").trim().toLowerCase();
    return [...this.users.values()].find((user) => user.email === normalizedEmail);
  }

  addUser(user) {
    this.users.set(user.id, user);
    return user;
  }

  addWorkspace(workspace) {
    this.workspaces.set(workspace.id, workspace);
    return workspace;
  }

  addTransaction(workspace, transaction) {
    workspace.transactions.unshift(transaction);
    return transaction;
  }

  addAccount(workspace, account) {
    workspace.accounts.push(account);
    return account;
  }

  updateAccount(workspace, accountId, update) {
    const index = workspace.accounts.findIndex((account) => account.id === accountId);
    if (index < 0) return null;
    workspace.accounts[index] = { ...workspace.accounts[index], ...update };
    return workspace.accounts[index];
  }

  updateTransaction(workspace, transactionId, update) {
    const index = workspace.transactions.findIndex((transaction) => transaction.id === transactionId);
    if (index < 0) return null;
    workspace.transactions[index] = { ...workspace.transactions[index], ...update };
    return workspace.transactions[index];
  }

  removeTransaction(workspace, transactionId) {
    const index = workspace.transactions.findIndex((transaction) => transaction.id === transactionId);
    if (index < 0) return false;
    workspace.transactions.splice(index, 1);
    return true;
  }
}
