import { describe, expect, it } from "vitest";
import { buildAccountTransferTransactions } from "../src/features/accounts/accountService.ts";
import { getBillOccurrences, recordBillPayment } from "../src/features/bills/billService.ts";
import { validateCategoryDraft } from "../src/features/categories/categoryService.ts";
import { selectDashboardTotals, selectDashboardTransactions, shiftDashboardMonth } from "../src/features/dashboard/dashboardSelectors.ts";
import { buildCashFlowForecast } from "../src/features/dashboard/forecastService.ts";
import { summarizeNetWorth } from "../src/features/dashboard/netWorthService.ts";
import { defaultAccessForRole, canRemoveMember, updateWorkspaceSettings } from "../src/features/family/familyService.ts";
import { loanMetrics, recordLoanPayment, simulateDebtPayoff } from "../src/features/loans/loanService.ts";
import { allocateShares, createExpenseSplit, getSplitSettlementStatus, recordSplitSettlement } from "../src/features/expense-split/splitService.ts";
import { finalizeReportTotals, selectReportTransactions, summarizeReportTransactions } from "../src/features/reports/reportService.ts";
import { buildTransactionRecords, deleteTransactionRecords } from "../src/features/transactions/transactionService.ts";
import type { Account, Asset, Bill, Category, FamilyWorkspace, Loan, Transaction, WorkspaceMember } from "../src/types/finance.ts";

const ids = (() => {
  let index = 0;
  return () => `test-${++index}`;
})();

const transaction = (overrides: Partial<Transaction>): Transaction => ({
  id: ids(), merchant: "Test record", category: "Other", date: "2026-12-05", amount: "-₹10.00", type: "expense", icon: "receipt", color: "mint", member: "Alex Morgan", owner: "Alex Morgan", account: "Main checking", visibility: "shared", ...overrides,
});

const activeMember: WorkspaceMember = { id: "alex", name: "Alex Morgan", email: "alex@example.com", initials: "AM", tone: "teal", role: "Admin", status: "active", invitationStatus: "accepted", isOwner: true, access: defaultAccessForRole("Admin") };

describe("transaction and dashboard rules", () => {
  it("creates two linked transfer records without income or expense totals", () => {
    const records = buildTransactionRecords({ amount: 1250.5, date: "2026-12-05", type: "transfer", account: "Main checking", destinationAccount: "Cash wallet", description: "Move to wallet" }, ids);
    expect(records).toHaveLength(2);
    expect(records[0].linkedTransactionId).toBe(records[1].id);
    expect(records[1].linkedTransactionId).toBe(records[0].id);
    expect(selectDashboardTotals([records[0], records[1]])).toEqual({ income: 0, expenses: 0, surplus: 0 });
  });

  it("deletes both sides of a linked transfer together", () => {
    const records = buildAccountTransferTransactions({ sourceAccount: "Main checking", destinationAccount: "Cash wallet", amount: 100, date: "2026-12-05", description: "Pocket money" });
    expect(deleteTransactionRecords([...records, transaction({ id: "unrelated" })], records[0])).toHaveLength(1);
  });

  it("rejects unsafe account transfers at the service boundary", () => {
    expect(() => buildAccountTransferTransactions({ sourceAccount: "Main checking", destinationAccount: "Main checking", amount: 100, date: "2026-12-05", description: "Invalid" })).toThrow("different");
    expect(() => buildAccountTransferTransactions({ sourceAccount: "Main checking", destinationAccount: "Cash wallet", amount: 0, date: "2026-12-05", description: "Invalid" })).toThrow("positive");
    expect(() => buildTransactionRecords({ amount: 0, date: "2026-12-05", type: "expense", account: "Main checking" })).toThrow("positive");
    expect(() => buildTransactionRecords({ amount: 100, date: "2026-12-05", type: "transfer", account: "Main checking", destinationAccount: "Main checking" })).toThrow("different");
  });

  it("nets refunds against expenses and never returns a negative expense total", () => {
    const totals = selectDashboardTotals([transaction({ type: "income", amount: "+₹100.00" }), transaction({ type: "expense", amount: "-₹45.00" }), transaction({ type: "refund", amount: "+₹60.00" })]);
    expect(totals).toEqual({ income: 100, expenses: 0, surplus: 100 });
  });

  it("applies dashboard date ranges and ownership visibility", () => {
    const rows = selectDashboardTransactions([
      transaction({ id: "shared-current", date: "2026-12-05", visibility: "shared" }),
      transaction({ id: "private-own", date: "2026-12-05", visibility: "private", owner: "Alex Morgan", member: "Alex Morgan" }),
      transaction({ id: "private-other", date: "2026-12-05", visibility: "private", owner: "Jamie Morgan", member: "Jamie Morgan" }),
      transaction({ id: "shared-old", date: "2026-11-30", visibility: "shared" }),
    ], { member: "Everyone", account: "All accounts", view: "Shared view" }, activeMember, "This month", "December 2026", new Date("2026-12-07T00:00:00"));

    expect(rows.map((row) => row.id)).toEqual(["shared-current"]);
    expect(selectDashboardTransactions([
      transaction({ id: "private-own", date: "2026-12-05", visibility: "private", owner: "Alex Morgan", member: "Alex Morgan" }),
      transaction({ id: "private-other", date: "2026-12-05", visibility: "private", owner: "Jamie Morgan", member: "Jamie Morgan" }),
    ], { member: "Everyone", account: "All accounts", view: "Personal view" }, activeMember, "This month", "December 2026", new Date("2026-12-07T00:00:00")).map((row) => row.id)).toEqual(["private-own"]);
    expect(shiftDashboardMonth("December 2026", -1)).toBe("November 2026");
  });
});

describe("split allocation and settlement rules", () => {
  it("allocates rounding remainder deterministically and preserves exact paise", () => {
    const shares = allocateShares(100, "equal", ["b", "a", "c"], []);
    expect(shares.map((share) => share.amountPaise)).toEqual([33, 34, 33]);
    expect(shares.reduce((total, share) => total + share.amountPaise, 0)).toBe(100);
  });

  it("validates exact shares and updates partial settlement status", () => {
    const split = createExpenseSplit({ expense: "Dinner", amountPaise: 10000, date: "2026-12-05", payerId: "alex", participantIds: ["alex", "jamie"], method: "exact", allocations: [{ participantId: "alex", amountPaise: 4000 }, { participantId: "jamie", amountPaise: 6000 }], visibility: "shared" });
    const next = recordSplitSettlement([split], split.id, { fromParticipantId: "jamie", amountPaise: 2000, date: "2026-12-06" })[0];
    expect(getSplitSettlementStatus(next)).toBe("partial");
    expect(() => recordSplitSettlement([split], split.id, { fromParticipantId: "jamie", amountPaise: 7000, date: "2026-12-06" })).toThrow("outstanding share");
  });
});

describe("permission and category rules", () => {
  it("uses role defaults and prevents removal of the last owner", () => {
    expect(defaultAccessForRole("Viewer")).toEqual({ viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: false });
    const workspace: FamilyWorkspace = { id: "w", settings: { familyName: "Family", currency: "INR", dateFormat: "DD/MM/YYYY", defaultVisibility: "private", ownerId: "alex" }, members: [activeMember], invitations: [] };
    expect(canRemoveMember(workspace, "alex")).toBe(false);
    expect(updateWorkspaceSettings(workspace, { ...workspace.settings, familyName: "  New family  ", ownerId: "alex" }).settings.familyName).toBe("New family");
  });

  it("rejects duplicate categories and category cycles", () => {
    const categories: Category[] = [{ id: "parent", name: "Housing", type: "expense", icon: "home", color: "#000", scope: "Family" }, { id: "child", name: "Rent", type: "expense", icon: "home", color: "#000", parentId: "parent", scope: "Family" }];
    const draft = { name: " housing ", type: "expense" as const, icon: "home", color: "#000", scope: "Family" };
    expect(validateCategoryDraft(categories, draft)).toContain("already exists");
    expect(validateCategoryDraft(categories, { ...draft, name: "Housing", parentId: "child" }, "parent")).toContain("parent");
  });
});

describe("bills, loans, reports, and access boundaries", () => {
  it("generates independent bill occurrences and links payment to one occurrence", () => {
    const bill: Bill = { id: "bill", name: "Internet", amount: 1000, category: "Utilities", dueDate: "2026-12-01", frequency: "monthly", startDate: "2026-12-01", owner: "Family", visibility: "shared", occurrences: [] };
    const occurrences = getBillOccurrences([bill], "2026-12-01", "2027-02-28", "2026-12-05");
    expect(occurrences.map((item) => item.status)).toEqual(["overdue", "upcoming", "upcoming"]);
    const paidBills = recordBillPayment([bill], occurrences[0], { amount: 1000, paidDate: "2026-12-05", account: "Main checking" }, "txn-bill");
    expect(getBillOccurrences(paidBills, "2026-12-01", "2026-12-31", "2026-12-05")[0].status).toBe("paid");
  });

  it("reduces loan principal only by the principal portion", () => {
    const loan: Loan = { id: "loan", lender: "Bank", loanType: "Personal loan", principal: 10000, interestRate: 12, tenureMonths: 12, startDate: "2026-01-01", emi: 1000, dueDate: "2026-12-10", owner: "Alex Morgan", visibility: "shared", status: "active", payments: [] };
    const updated = recordLoanPayment([loan], loan.id, { date: "2026-12-05", amount: 1000, principal: 850, interest: 150, account: "Main checking" })[0];
    expect(loanMetrics(updated).outstandingPrincipal).toBe(9150);
  });

  it("simulates debt payoff strategies without mutating loan records", () => {
    const loan: Loan = { id: "loan", lender: "Bank", loanType: "Personal loan", principal: 10000, interestRate: 12, tenureMonths: 12, startDate: "2026-01-01", emi: 1000, dueDate: "2026-12-10", owner: "Alex Morgan", visibility: "shared", status: "active", payments: [] };
    const baseline = simulateDebtPayoff([loan]);
    const accelerated = simulateDebtPayoff([loan], 500, "avalanche");
    expect(accelerated.months).toBeLessThan(baseline.months);
    expect(accelerated.totalInterest).toBeLessThan(baseline.totalInterest);
    expect(loan.payments).toHaveLength(0);
  });

  it("forecasts scheduled bills and EMI separately from historical spending", () => {
    const bill: Bill = { id: "bill", name: "Internet", amount: 1000, category: "Utilities", dueDate: "2026-12-10", frequency: "monthly", startDate: "2026-12-10", owner: "Family", visibility: "shared", occurrences: [] };
    const loan: Loan = { id: "loan", lender: "Bank", loanType: "Personal loan", principal: 10000, interestRate: 12, tenureMonths: 12, startDate: "2026-01-01", emi: 500, dueDate: "2026-12-10", owner: "Alex Morgan", visibility: "shared", status: "active", payments: [] };
    const forecast = buildCashFlowForecast({ balance: 5000, transactions: [transaction({ type: "income", amount: "+₹3000.00", date: "2026-12-01" }), transaction({ type: "expense", amount: "-₹900.00", date: "2026-12-05" })], bills: [bill], loans: [loan], today: "2026-12-07" });
    expect(forecast.scheduledBills).toBe(1000);
    expect(forecast.scheduledDebt).toBe(500);
    expect(forecast.expectedIncome).toBe(1000);
    expect(forecast.projectedBalance).toBeLessThan(5000);
  });

  it("excludes private records from another member and excludes transfers from report cash flow", () => {
    const filters = { startDate: "2026-01-01", endDate: "2026-12-31", account: "All accounts", category: "All categories", member: "Everyone", transactionType: "all" as const, scope: "authorized" as const };
    const rows = selectReportTransactions([transaction({ type: "income", amount: "+₹100.00" }), transaction({ type: "expense", amount: "-₹30.00", visibility: "private", owner: "Jamie Morgan", member: "Jamie Morgan" }), transaction({ type: "transfer", amount: "-₹50.00" })], filters, activeMember);
    expect(rows).toHaveLength(2);
    expect(finalizeReportTotals(summarizeReportTransactions(rows)).cashFlow).toBe(100);
  });
});

describe("net worth aggregation", () => {
  it("reconciles account balances, valued assets, and loan principal", () => {
    const accounts: Account[] = [{ id: "account", name: "Main checking", type: "bank", openingBalance: 1000, openingDate: "2026-01-01", currency: "INR", owner: "Alex Morgan", visibility: "shared" }];
    const assets: Asset[] = [{ id: "asset", assetType: "Gold", name: "Gold", owner: "Alex Morgan", purchaseDate: "2026-01-01", cost: 400, currentValue: 500, valuationDate: "2026-12-01", visibility: "shared", valuations: [], transactions: [] }, { id: "unvalued", assetType: "Real estate", name: "Land", owner: "Alex Morgan", purchaseDate: "2026-01-01", cost: 1000, visibility: "shared", valuations: [], transactions: [] }];
    const loans: Loan[] = [{ id: "loan", lender: "Bank", loanType: "Personal loan", principal: 1000, interestRate: 12, tenureMonths: 12, startDate: "2026-01-01", emi: 100, dueDate: "2026-12-10", owner: "Alex Morgan", visibility: "shared", status: "active", payments: [{ id: "payment", date: "2026-12-01", amount: 200, principal: 200, interest: 0, account: "Main checking" }] }];
    const summary = summarizeNetWorth(accounts, [transaction({ account: "Main checking", amount: "-₹100.00" }), transaction({ account: "Main checking", type: "income", amount: "+₹200.00" })], assets, loans);
    expect(summary.cash).toBe(1100);
    expect(summary.valuedAssets).toBe(500);
    expect(summary.unavailableAssets).toBe(1);
    expect(summary.totalLiabilities).toBe(800);
    expect(summary.netWorth).toBe(800);
  });
});
