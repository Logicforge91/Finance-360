import { createSeedData } from "../../data/seed.js";

export class MemoryStore {
  constructor(seed = createSeedData()) {
    this.workspaces = new Map(seed.workspaces.map((workspace) => [workspace.id, structuredClone(workspace)]));
  }

  getWorkspace(id) {
    return this.workspaces.get(id);
  }

  getMember(workspace, memberId) {
    return workspace?.members.find((member) => member.id === memberId);
  }

  addTransaction(workspace, transaction) {
    workspace.transactions.unshift(transaction);
    return transaction;
  }

  addAccount(workspace, account) {
    workspace.accounts.push(account);
    return account;
  }
}
