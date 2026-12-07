export function createSeedData() {
  return {
    workspaces: [
      {
        id: "family-morgan",
        name: "Morgan Family",
        currency: "INR",
        members: [
          {
            id: "member-alex",
            name: "Alex Morgan",
            email: "alex@example.com",
            role: "Admin",
            status: "active",
            isOwner: true,
            access: { viewSharedRecords: true, manageSharedRecords: true, viewReports: true, manageOwnRecords: true },
          },
          {
            id: "member-jamie",
            name: "Jamie Morgan",
            email: "jamie@example.com",
            role: "Member",
            status: "active",
            access: { viewSharedRecords: true, manageSharedRecords: true, viewReports: true, manageOwnRecords: true },
          },
          {
            id: "member-taylor",
            name: "Taylor Morgan",
            email: "taylor@example.com",
            role: "Viewer",
            status: "active",
            access: { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: false },
          },
        ],
        accounts: [
          { id: "account-main", name: "Main checking", type: "bank", openingBalancePaise: 5200000, ownerId: "member-alex", visibility: "shared" },
          { id: "account-family-card", name: "Family card", type: "credit_card", openingBalancePaise: 0, ownerId: "member-alex", visibility: "shared" },
          { id: "account-jamie-wallet", name: "Jamie wallet", type: "wallet", openingBalancePaise: 125000, ownerId: "member-jamie", visibility: "private" },
        ],
        transactions: [
          { id: "transaction-salary", type: "income", amountPaise: 14500000, date: "2026-12-01", accountId: "account-main", category: "Salary", description: "December salary", ownerId: "member-alex", visibility: "shared", status: "posted" },
          { id: "transaction-groceries", type: "expense", amountPaise: 84500, date: "2026-12-03", accountId: "account-main", category: "Groceries", description: "Weekly groceries", ownerId: "member-alex", visibility: "shared", status: "posted" },
          { id: "transaction-private-streaming", type: "expense", amountPaise: 79900, date: "2026-12-04", accountId: "account-main", category: "Subscriptions", description: "Private streaming subscription", ownerId: "member-alex", visibility: "private", status: "posted" },
        ],
      },
    ],
  };
}
