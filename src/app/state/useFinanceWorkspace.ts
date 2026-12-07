import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { initialAccounts, initialAssets, initialBills, initialBudgets, initialCategories, initialExpenseSplits, initialFamilyWorkspace, initialGoals, initialLoans, initialNotificationPreferences, initialTransactions } from "../../data/financeData.ts";
import type { Account, AccountDraft, AccountTransferDraft, Asset, AssetDraft, AssetTransactionDraft, AssetValuationDraft, Bill, BillDraft, BillOccurrence, BillPaymentDraft, Budget, BudgetDraft, Category, CategoryDraft, ExpenseSplitDraft, FamilyAccess, FamilyInvitationDraft, FamilyWorkspace as FamilyWorkspaceModel, Goal, GoalContribution, GoalDraft, Loan, LoanDraft, LoanPaymentDraft, NotificationPreference, SplitSettlementDraft, Transaction, UserRole } from "../../types/finance.ts";
import { buildAccountTransferTransactions, reconcileAccount as reconcileAccountRecords, toggleAccountArchived, upsertAccount } from "../../features/accounts/accountService.ts";
import { upsertBudget } from "../../features/budgets/budgetService.ts";
import { appendGoalContribution, toggleGoalArchived, upsertGoal } from "../../features/goals/goalService.ts";
import { buildImportedTransactionRecords, buildTransactionRecords, deleteTransactionRecords, updateTransactionRecords } from "../../features/transactions/transactionService.ts";
import { correctLoanPayment, recordLoanPayment, upsertLoan } from "../../features/loans/loanService.ts";
import { appendAssetTransaction, appendAssetValuation, upsertAsset } from "../../features/investments/assetService.ts";
import { recordBillPayment, rescheduleBillOccurrence, skipBillOccurrence, upsertBill } from "../../features/bills/billService.ts";
import { inviteMember, resendInvitation, revokeInvitation, revokeMember, updateMemberAccess, updateWorkspaceSettings } from "../../features/family/familyService.ts";
import { addExpenseSplit, recordSplitSettlement } from "../../features/expense-split/splitService.ts";
import { renameCategoryLinks, toggleCategoryArchived, upsertCategory } from "../../features/categories/categoryService.ts";
import { generateNotifications, selectAuthorizedNotifications } from "../../features/notifications/notificationService.ts";
import { summarizeNetWorth } from "../../features/dashboard/netWorthService.ts";
import { currentDashboardMonth } from "../../features/dashboard/dashboardSelectors.ts";
import { useThemePreference } from "../../hooks/useThemePreference.ts";
import { canViewRecord } from "../../services/accessControl.ts";
import { singleUserSession, useSingleUserSession } from "../session/useSingleUserSession.ts";

export type FinanceWorkspaceState = ReturnType<typeof useFinanceWorkspace>;

export function useFinanceWorkspace() {
  const { authenticated, signIn, signOut } = useSingleUserSession();
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [selectedMonth, setSelectedMonth] = useState(currentDashboardMonth);
  const [period, setPeriod] = useState("This month");
  const [showModal, setShowModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [categoryRecords, setCategoryRecords] = useState<Category[]>(initialCategories);
  const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
  const [budgets, setBudgets] = useState<Budget[]>(initialBudgets);
  const [goals, setGoals] = useState<Goal[]>(initialGoals);
  const [loans, setLoans] = useState<Loan[]>(initialLoans);
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [bills, setBills] = useState<Bill[]>(initialBills);
  const [expenseSplits, setExpenseSplits] = useState(initialExpenseSplits);
  const [familyWorkspace, setFamilyWorkspace] = useState<FamilyWorkspaceModel>(initialFamilyWorkspace);
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreference[]>(initialNotificationPreferences);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const { preference: themePreference, resolvedTheme, setPreference: setThemePreference } = useThemePreference();
  const announceTimeout = useRef<number | undefined>(undefined);
  const currentMemberId = singleUserSession.memberId;
  const singleUserRole = singleUserSession.role;
  const monthLabel = useMemo(() => selectedMonth.split(" ")[0], [selectedMonth]);
  const currentMember = useMemo(() => familyWorkspace.members.find((member) => member.id === currentMemberId), [familyWorkspace.members, currentMemberId]);
  const currentOwner = currentMember?.name || "Family member";
  const authorizedTransactions = useMemo(() => transactions.filter((transaction) => canViewRecord(currentMember, transaction.visibility || "shared", transaction.owner || transaction.member)), [transactions, currentMember]);
  const authorizedAccounts = useMemo(() => accounts.filter((account) => canViewRecord(currentMember, account.visibility, account.owner)), [accounts, currentMember]);
  const authorizedBudgets = useMemo(() => budgets.filter((budget) => budget.scope === "Family" ? Boolean(currentMember?.access.viewSharedRecords) : Boolean(currentMember?.access.manageOwnRecords && budget.scope === currentMember?.name)), [budgets, currentMember]);
  const authorizedGoals = useMemo(() => goals.filter((goal) => canViewRecord(currentMember, goal.visibility, goal.owner)), [goals, currentMember]);
  const authorizedLoans = useMemo(() => loans.filter((loan) => canViewRecord(currentMember, loan.visibility, loan.owner)), [loans, currentMember]);
  const authorizedAssets = useMemo(() => assets.filter((asset) => canViewRecord(currentMember, asset.visibility, asset.owner)), [assets, currentMember]);
  const authorizedBills = useMemo(() => bills.filter((bill) => canViewRecord(currentMember, bill.visibility, bill.owner)), [bills, currentMember]);
  const authorizedSplits = useMemo(() => expenseSplits.filter((split) => Boolean(currentMember && split.participantIds.includes(currentMember.id) && (split.visibility === "shared" ? currentMember.access.viewSharedRecords : true))), [expenseSplits, currentMember]);
  const netWorthSummary = useMemo(() => summarizeNetWorth(authorizedAccounts, authorizedTransactions, authorizedAssets, authorizedLoans, true), [authorizedAccounts, authorizedTransactions, authorizedAssets, authorizedLoans]);
  const visibleNotifications = useMemo(() => selectAuthorizedNotifications(generateNotifications({ bills, budgets, loans, goals, transactions, members: familyWorkspace.members, invitations: familyWorkspace.invitations, preferences: notificationPreferences }), currentMember).map((notification) => ({ ...notification, read: readNotificationIds.includes(notification.id) })), [bills, budgets, loans, goals, transactions, familyWorkspace.members, familyWorkspace.invitations, notificationPreferences, currentMember, readNotificationIds]);
  const activeCategoryOptions = useMemo(() => categoryRecords.filter((category) => !category.archived), [categoryRecords]);

  const announce = useCallback((message: string) => {
    setToast(message);
    if (announceTimeout.current) window.clearTimeout(announceTimeout.current);
    announceTimeout.current = window.setTimeout(() => setToast(""), 2800);
  }, []);
  const handleNav = useCallback((label: string) => { setActiveNav(label); setMobileNavOpen(false); }, []);

  useEffect(() => () => {
    if (announceTimeout.current) window.clearTimeout(announceTimeout.current);
  }, []);

  const addTransaction = (draft: any) => {
    setTransactions((current) => [...buildTransactionRecords({ ...draft, owner: draft.owner || currentOwner, member: draft.member || currentOwner }), ...current]);
    setShowModal(false);
    setEditingTransaction(null);
    announce(draft.type === "transfer" ? "Linked transfer saved" : "Transaction added to your register");
  };
  const saveTransaction = (draft: any) => {
    if (!editingTransaction) return addTransaction(draft);
    setTransactions((current) => updateTransactionRecords(current, editingTransaction, draft));
    setShowModal(false);
    setEditingTransaction(null);
    announce("Transaction updated");
  };
  const deleteTransaction = (transaction: Transaction) => {
    if (!window.confirm("Delete this transaction? This cannot be undone.")) return;
    setTransactions((current) => deleteTransactionRecords(current, transaction));
    announce(transaction.linkedTransactionId ? "Linked transfer deleted" : "Transaction deleted");
  };
  const importTransactions = (rows: any[]) => {
    const imported = buildImportedTransactionRecords(rows.map((row) => ({ ...row, owner: row.owner || currentOwner, member: row.member || currentOwner })));
    setTransactions((current) => [...imported, ...current]);
    announce(imported.length + " transactions imported");
  };
  const saveAccount = (draft: AccountDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setAccounts((current) => upsertAccount(current, nextDraft, existingId)); announce(existingId ? "Account details updated" : "Account added to your workspace"); };
  const archiveAccount = (account: Account) => { if (!account.archived && !window.confirm("Archive this account? Its linked transaction history will stay available.")) return; setAccounts((current) => toggleAccountArchived(current, account.id)); announce(account.archived ? "Account restored" : "Account archived; history preserved"); };
  const reconcileAccount = (account: Account, statementBalance: number) => { setAccounts((current) => reconcileAccountRecords(current, account.id, statementBalance)); announce("Account reconciliation saved"); };
  const transferBetweenAccounts = (draft: AccountTransferDraft) => { setTransactions((current) => [...buildAccountTransferTransactions({ ...draft, owner: draft.owner || currentOwner }), ...current]); announce("Transfer posted as two linked ledger entries"); };
  const saveBudget = (draft: BudgetDraft, existingId?: string) => { const nextDraft = draft.scope !== "Family" ? { ...draft, scope: currentOwner } : draft; setBudgets((current) => upsertBudget(current, nextDraft, existingId)); announce(existingId ? "Budget updated" : "Budget created"); };
  const saveGoal = (draft: GoalDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setGoals((current) => upsertGoal(current, nextDraft, existingId)); announce(existingId ? "Savings goal updated" : "Savings goal created"); };
  const addGoalContribution = (goalId: string, contribution: Omit<GoalContribution, "id">) => setGoals((current) => appendGoalContribution(current, goalId, contribution));
  const archiveGoal = (goal: Goal) => { if (!goal.archived && !window.confirm("Archive this completed goal? Its contribution history will stay available.")) return; setGoals((current) => toggleGoalArchived(current, goal.id)); announce(goal.archived ? "Goal restored" : "Completed goal archived"); };
  const saveLoan = (draft: LoanDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setLoans((current) => upsertLoan(current, nextDraft, existingId)); announce(existingId ? "Loan details updated" : "Loan added to your liabilities"); };
  const saveLoanPayment = (loanId: string, draft: LoanPaymentDraft) => setLoans((current) => recordLoanPayment(current, loanId, draft));
  const correctPayment = (loanId: string, paymentId: string, draft: LoanPaymentDraft) => setLoans((current) => correctLoanPayment(current, loanId, paymentId, draft));
  const saveAsset = (draft: AssetDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setAssets((current) => upsertAsset(current, nextDraft, existingId)); announce(existingId ? "Asset details updated" : "Asset added to your inventory"); };
  const saveAssetValuation = (assetId: string, draft: AssetValuationDraft) => setAssets((current) => appendAssetValuation(current, assetId, draft));
  const saveAssetTransaction = (assetId: string, draft: AssetTransactionDraft) => setAssets((current) => appendAssetTransaction(current, assetId, draft));
  const saveBill = (draft: BillDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setBills((current) => upsertBill(current, nextDraft, existingId)); announce(existingId ? "Bill details updated" : "Recurring bill created"); };
  const saveBillPayment = (occurrence: BillOccurrence, draft: BillPaymentDraft) => {
    if (occurrence.transactionId || transactions.some((transaction) => transaction.billOccurrenceId === occurrence.id)) { announce("This bill occurrence already has a linked payment"); return false; }
    const ledgerRecord = buildTransactionRecords({ amount: draft.amount, date: draft.paidDate, type: "expense", account: draft.account, category: occurrence.category, description: occurrence.name, owner: occurrence.owner, visibility: occurrence.visibility } as any)[0];
    const linkedRecord = { ...ledgerRecord, billId: occurrence.billId, billOccurrenceId: occurrence.id };
    setTransactions((current) => current.some((transaction) => transaction.billOccurrenceId === occurrence.id) ? current : [linkedRecord, ...current]);
    setBills((current) => recordBillPayment(current, occurrence, draft, linkedRecord.id || ""));
    return true;
  };
  const rescheduleBill = (occurrence: BillOccurrence, date: string, notes?: string) => setBills((current) => rescheduleBillOccurrence(current, occurrence, date, notes));
  const skipBill = (occurrence: BillOccurrence, notes?: string) => setBills((current) => skipBillOccurrence(current, occurrence, notes));
  const inviteFamilyMember = (draft: FamilyInvitationDraft) => setFamilyWorkspace((current) => inviteMember(current, draft));
  const resendFamilyInvitation = (invitationId: string) => setFamilyWorkspace((current) => resendInvitation(current, invitationId));
  const revokeFamilyInvitation = (invitationId: string) => setFamilyWorkspace((current) => revokeInvitation(current, invitationId));
  const updateFamilyMember = (memberId: string, memberRole: UserRole, access: FamilyAccess) => setFamilyWorkspace((current) => updateMemberAccess(current, memberId, memberRole, access));
  const removeFamilyMember = (memberId: string) => setFamilyWorkspace((current) => revokeMember(current, memberId));
  const saveFamilySettings = (settings: FamilyWorkspaceModel["settings"]) => setFamilyWorkspace((current) => updateWorkspaceSettings(current, settings));
  const saveExpenseSplit = (draft: ExpenseSplitDraft) => setExpenseSplits((current) => addExpenseSplit(current, draft));
  const saveSplitSettlement = (splitId: string, draft: SplitSettlementDraft) => setExpenseSplits((current) => recordSplitSettlement(current, splitId, draft));
  const saveCategory = (draft: CategoryDraft, existingId?: string) => {
    const existing = existingId ? categoryRecords.find((category) => category.id === existingId) : undefined;
    try {
      setCategoryRecords((current) => upsertCategory(current, draft, existingId));
      if (existing && existing.name !== draft.name.trim()) setTransactions((current) => renameCategoryLinks(current, existing.name, draft.name.trim()));
      announce(existingId ? "Category updated and linked history preserved" : "Category added to the library");
    } catch (error) {
      announce(error instanceof Error ? error.message : "Category could not be saved");
    }
  };
  const archiveCategory = (category: Category) => setCategoryRecords((current) => toggleCategoryArchived(current, category.id));
  const markNotificationRead = (id: string) => { if (!visibleNotifications.some((notification) => notification.id === id)) return; setReadNotificationIds((current) => current.includes(id) ? current : [...current, id]); };
  const markAllNotificationsRead = () => setReadNotificationIds((current) => [...new Set([...current, ...visibleNotifications.map((notification) => notification.id)])]);
  const updateNotificationPreference = (preference: NotificationPreference) => setNotificationPreferences((current) => current.map((item) => item.type === preference.type ? preference : item));

  return {
    authenticated,
    signIn,
    signOut,
    activeNav,
    handleNav,
    selectedMonth,
    setSelectedMonth,
    monthLabel,
    period,
    setPeriod,
    showModal,
    setShowModal,
    editingTransaction,
    setEditingTransaction,
    mobileNavOpen,
    setMobileNavOpen,
    sidebarCollapsed,
    setSidebarCollapsed,
    currentMemberId,
    currentMember,
    singleUserRole,
    currentOwner,
    transactions: authorizedTransactions,
    accounts: authorizedAccounts,
    budgets: authorizedBudgets,
    goals: authorizedGoals,
    loans: authorizedLoans,
    assets: authorizedAssets,
    bills: authorizedBills,
    expenseSplits: authorizedSplits,
    categoryRecords,
    familyWorkspace,
    notificationPreferences,
    visibleNotifications,
    netWorthSummary,
    activeCategoryOptions,
    themePreference,
    resolvedTheme,
    setThemePreference,
    toast,
    dismissToast: () => setToast(""),
    announce,
    addTransaction,
    saveTransaction,
    deleteTransaction,
    importTransactions,
    saveAccount,
    archiveAccount,
    reconcileAccount,
    transferBetweenAccounts,
    saveBudget,
    saveGoal,
    addGoalContribution,
    archiveGoal,
    saveLoan,
    saveLoanPayment,
    correctPayment,
    saveAsset,
    saveAssetValuation,
    saveAssetTransaction,
    saveBill,
    saveBillPayment,
    rescheduleBill,
    skipBill,
    inviteFamilyMember,
    resendFamilyInvitation,
    revokeFamilyInvitation,
    updateFamilyMember,
    removeFamilyMember,
    saveFamilySettings,
    saveExpenseSplit,
    saveSplitSettlement,
    saveCategory,
    archiveCategory,
    markNotificationRead,
    markAllNotificationsRead,
    updateNotificationPreference,
  };
}
