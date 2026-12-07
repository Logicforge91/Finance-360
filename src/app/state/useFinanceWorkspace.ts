import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Account, AccountDraft, AccountTransferDraft, Asset, AssetDraft, AssetTransactionDraft, AssetValuationDraft, AuditEvent, Bill, BillDraft, BillOccurrence, BillPaymentDraft, Budget, BudgetDraft, Category, CategoryDraft, ExpenseSplit, ExpenseSplitDraft, FamilyAccess, FamilyInvitationDraft, FamilyWorkspace as FamilyWorkspaceModel, Goal, GoalContribution, GoalDraft, Loan, LoanDraft, LoanPaymentDraft, NotificationPreference, SplitSettlementDraft, Transaction, UserRole, WorkspaceMember } from "../../types/finance.ts";
import { upsertBudget } from "../../features/budgets/budgetService.ts";
import { appendGoalContribution, toggleGoalArchived, upsertGoal } from "../../features/goals/goalService.ts";
import { correctLoanPayment, recordLoanPayment, upsertLoan } from "../../features/loans/loanService.ts";
import { appendAssetTransaction, appendAssetValuation, upsertAsset } from "../../features/investments/assetService.ts";
import { recordBillPayment, rescheduleBillOccurrence, skipBillOccurrence, upsertBill } from "../../features/bills/billService.ts";
import { addExpenseSplit, recordSplitSettlement } from "../../features/expense-split/splitService.ts";
import { renameCategoryLinks, toggleCategoryArchived, upsertCategory } from "../../features/categories/categoryService.ts";
import { createDefaultNotificationPreferences, generateNotifications, selectAuthorizedNotifications } from "../../features/notifications/notificationService.ts";
import { summarizeNetWorth } from "../../features/dashboard/netWorthService.ts";
import { currentDashboardMonth } from "../../features/dashboard/dashboardSelectors.ts";
import { useThemePreference } from "../../hooks/useThemePreference.ts";
import { canViewRecord } from "../../services/accessControl.ts";
import { createAccount, createInvitation, createTransaction, deleteTransaction as deleteTransactionApi, loadWorkspace, removeMember, reconcileAccount as reconcileAccountApi, saveWorkspaceData, updateAccount, updateInvitation, updateMember, updateTransaction, updateWorkspaceSettings, type ApiWorkspaceData } from "../../services/api/financeApi.ts";
import { ApiError, setApiSession } from "../../services/api/client.ts";
import { useSingleUserSession } from "../session/useSingleUserSession.ts";
import { useConfirm } from "../../components/common/ConfirmationProvider.tsx";
import { ensureWorkspacePath, getWorkspaceLabel, getWorkspacePath } from "../routes/workspaceRoutes.ts";

const emptyFamilyWorkspace: FamilyWorkspaceModel = {
  id: "",
  settings: { familyName: "", currency: "INR", dateFormat: "DD/MM/YYYY", defaultVisibility: "private", ownerId: "" },
  members: [],
  invitations: [],
};

export type FinanceWorkspaceState = ReturnType<typeof useFinanceWorkspace>;

export function useFinanceWorkspace() {
  const { authenticated, signIn, signOut, session, role } = useSingleUserSession();
  const confirmAction = useConfirm();
  const [activeNav, setActiveNav] = useState(() => typeof window === "undefined" ? "Dashboard" : getWorkspaceLabel(window.location.pathname) || "Dashboard");
  const [selectedMonth, setSelectedMonth] = useState(currentDashboardMonth);
  const [period, setPeriod] = useState("This month");
  const [showModal, setShowModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [workspaceStatus, setWorkspaceStatus] = useState<"idle" | "loading" | "ready" | "error">(authenticated ? "loading" : "idle");
  const [workspaceError, setWorkspaceError] = useState("");
  const [workspaceErrorCode, setWorkspaceErrorCode] = useState("");
  const [workspaceErrorKind, setWorkspaceErrorKind] = useState<"error" | "network" | "unauthorized" | "expired">("error");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categoryRecords, setCategoryRecords] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [expenseSplits, setExpenseSplits] = useState<ExpenseSplit[]>([]);
  const [familyWorkspace, setFamilyWorkspace] = useState<FamilyWorkspaceModel>(emptyFamilyWorkspace);
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreference[]>([]);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEvent[]>([]);
  const [toast, setToast] = useState("");
  const { preference: themePreference, resolvedTheme, setPreference: setThemePreference } = useThemePreference();
  const announceTimeout = useRef<number | undefined>(undefined);
  const persistTimeout = useRef<number | undefined>(undefined);
  const moduleDataHydrated = useRef(false);
  const currentMemberId = session?.memberId || "";
  const currentMember = useMemo(() => familyWorkspace.members.find((member) => member.id === currentMemberId), [familyWorkspace.members, currentMemberId]);
  const singleUserRole = currentMember?.role || role;
  const currentOwner = currentMember?.name || "Family member";
  const canMutate = Boolean(currentMember?.status === "active" && (currentMember.access.manageOwnRecords || currentMember.access.manageSharedRecords));
  const canManageSharedRecords = Boolean(currentMember?.status === "active" && currentMember.access.manageSharedRecords);
  const monthLabel = useMemo(() => selectedMonth.split(" ")[0], [selectedMonth]);

  const announce = useCallback((message: string) => {
    setToast(message);
    if (announceTimeout.current) window.clearTimeout(announceTimeout.current);
    announceTimeout.current = window.setTimeout(() => setToast(""), 2800);
  }, []);

  const handleNav = useCallback((label: string) => {
    const path = getWorkspacePath(label);
    if (window.location.pathname !== path || window.location.hash) window.history.pushState({ financeRoute: label }, "", path);
    setActiveNav(label);
    setMobileNavOpen(false);
  }, []);

  useEffect(() => {
    if (!authenticated) return undefined;

    const currentPath = ensureWorkspacePath(window.location.pathname);
    if (window.location.pathname !== currentPath || window.location.hash) window.history.replaceState({ financeRoute: getWorkspaceLabel(currentPath) || "Dashboard" }, "", currentPath);

    const handlePopState = () => {
      const label = getWorkspaceLabel(window.location.pathname);
      if (label) {
        setActiveNav(label);
        setMobileNavOpen(false);
      } else {
        window.history.replaceState({ financeRoute: "Dashboard" }, "", "/dashboard");
        setActiveNav("Dashboard");
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [authenticated]);

  const hydrateWorkspace = useCallback(async (quiet = false) => {
    if (!session) return;
    if (!quiet) setWorkspaceStatus("loading");
    try {
      setApiSession(session);
      const bundle = await loadWorkspace(session);
      const members = bundle.members.map(toWorkspaceMember);
      const memberById = new Map(members.map((member) => [member.id, member]));
      const mappedAccounts = bundle.accounts.map((account) => toAccount(account, memberById));
      const accountById = new Map(mappedAccounts.map((account) => [account.id, account]));
      setFamilyWorkspace({
        id: bundle.me.workspace.id,
        settings: { familyName: bundle.me.workspace.name, currency: bundle.me.workspace.currency, dateFormat: bundle.me.workspace.dateFormat || "DD/MM/YYYY", defaultVisibility: bundle.me.workspace.defaultVisibility || "private", ownerId: bundle.me.workspace.ownerId || members.find((member) => member.isOwner)?.id || bundle.me.data.id },
        members,
        invitations: bundle.invitations.map(toWorkspaceInvitation),
      });
      setAccounts(mappedAccounts);
      setTransactions(bundle.transactions.map((transaction) => toTransaction(transaction, memberById, accountById, bundle.transactions)));
      setCategoryRecords(bundle.data.categories as Category[]);
      setBudgets(bundle.data.budgets as Budget[]);
      setGoals(bundle.data.goals as Goal[]);
      setLoans(bundle.data.loans as Loan[]);
      setAssets(bundle.data.assets as Asset[]);
      setBills(bundle.data.bills as Bill[]);
      setExpenseSplits(bundle.data.expenseSplits as ExpenseSplit[]);
      setNotificationPreferences(createDefaultNotificationPreferences(bundle.data.notificationPreferences as NotificationPreference[]));
      setReadNotificationIds(bundle.data.readNotificationIds || []);
      setAuditLog(bundle.auditLog || []);
      moduleDataHydrated.current = true;
      setWorkspaceError("");
      setWorkspaceErrorCode("");
      setWorkspaceErrorKind("error");
      setWorkspaceStatus("ready");
    } catch (error) {
      const apiError = error instanceof ApiError ? error : undefined;
      const errorCode = apiError?.code || "";
      const errorKind = apiError?.code === "network_error" || apiError?.code === "timeout" || apiError?.status === 0
        ? "network"
        : apiError?.status === 401 || apiError?.code === "workspace_not_found"
          ? "expired"
          : apiError?.status === 403
            ? "unauthorized"
            : "error";
      setWorkspaceError(error instanceof Error ? error.message : "The workspace could not be loaded.");
      setWorkspaceErrorCode(errorCode);
      setWorkspaceErrorKind(errorKind);
      setWorkspaceStatus("error");
    }
  }, [session]);

  useEffect(() => {
    moduleDataHydrated.current = false;
    setTransactions([]);
    setCategoryRecords([]);
    setAccounts([]);
    setBudgets([]);
    setGoals([]);
    setLoans([]);
    setAssets([]);
    setBills([]);
    setExpenseSplits([]);
    setNotificationPreferences([]);
    setReadNotificationIds([]);
    setAuditLog([]);
    setFamilyWorkspace(emptyFamilyWorkspace);
    if (!authenticated || !session) {
      setWorkspaceStatus("idle");
      return;
    }
    void hydrateWorkspace();
  }, [authenticated, session?.memberId, session?.workspaceId, hydrateWorkspace]);

  useEffect(() => () => {
    if (announceTimeout.current) window.clearTimeout(announceTimeout.current);
  }, []);

  const authorizedTransactions = useMemo(() => transactions.filter((transaction) => canViewRecord(currentMember, transaction.visibility || "shared", transaction.owner)), [transactions, currentMember]);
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
  const workspaceData = useMemo<ApiWorkspaceData>(() => ({
    categories: categoryRecords,
    budgets,
    goals,
    loans,
    assets,
    bills,
    expenseSplits,
    notificationPreferences,
    readNotificationIds,
  }), [categoryRecords, budgets, goals, loans, assets, bills, expenseSplits, notificationPreferences, readNotificationIds]);

  useEffect(() => {
    if (!session || workspaceStatus !== "ready" || !moduleDataHydrated.current) return;
    if (persistTimeout.current) window.clearTimeout(persistTimeout.current);
    persistTimeout.current = window.setTimeout(() => {
      void saveWorkspaceData(session, workspaceData).catch((error) => handleApiError(error, "Workspace changes could not be saved."));
    }, 350);
    return () => {
      if (persistTimeout.current) window.clearTimeout(persistTimeout.current);
    };
  }, [session, workspaceStatus, workspaceData]);

  const handleApiError = useCallback((error: unknown, fallback: string) => announce(error instanceof Error ? error.message : fallback), [announce]);

  const addTransaction = async (draft: any) => {
    const source = accounts.find((account) => account.name === draft.account && !account.archived);
    const destination = draft.destinationAccount ? accounts.find((account) => account.name === draft.destinationAccount && !account.archived) : undefined;
    if (!source || (draft.type === "transfer" && !destination)) return announce("Choose an authorized account before saving.");
    try {
      await createTransaction(session!, { type: draft.type, amount: String(draft.amount), date: draft.date, accountId: source.id, destinationAccountId: destination?.id, category: draft.category, description: draft.description, notes: draft.notes, visibility: draft.visibility });
      await hydrateWorkspace(true);
      setShowModal(false);
      setEditingTransaction(null);
      announce(draft.type === "transfer" ? "Linked transfer saved" : "Transaction added to your register");
    } catch (error) { handleApiError(error, "Transaction could not be saved."); }
  };

  const saveTransaction = async (draft: any) => {
    if (!editingTransaction?.id) return addTransaction(draft);
    const source = draft.account ? accounts.find((account) => account.name === draft.account && !account.archived) : undefined;
    try {
      await updateTransaction(session!, editingTransaction.id, { amount: String(draft.amount), date: draft.date, accountId: source?.id, category: draft.category, description: draft.description, notes: draft.notes, visibility: draft.visibility });
      await hydrateWorkspace(true);
      setShowModal(false);
      setEditingTransaction(null);
      announce("Transaction updated");
    } catch (error) { handleApiError(error, "Transaction could not be updated."); }
  };

  const deleteTransaction = async (transaction: Transaction) => {
    if (!transaction.id) return;
    const confirmed = await confirmAction({ title: "Delete transaction?", description: "This transaction and its linked transfer entry will be removed from the register. This cannot be undone.", confirmLabel: "Delete transaction", danger: true });
    if (!confirmed) return;
    try {
      await deleteTransactionApi(session!, transaction.id);
      await hydrateWorkspace(true);
      announce(transaction.linkedTransactionId ? "Linked transfer deleted" : "Transaction deleted");
    } catch (error) { handleApiError(error, "Transaction could not be deleted."); }
  };

  const importTransactions = async (rows: any[]) => {
    for (const row of rows) await addTransaction({ ...row, owner: currentOwner, member: currentOwner });
    announce(rows.length + " transactions imported");
  };

  const saveAccount = async (draft: AccountDraft, existingId?: string) => {
    const body = { name: draft.name, type: draft.type, openingBalance: String(draft.openingBalance), openingDate: draft.openingDate, currency: draft.currency, lastFour: draft.lastFour, visibility: draft.visibility };
    try {
      if (existingId) await updateAccount(session!, existingId, body);
      else await createAccount(session!, body);
      await hydrateWorkspace(true);
      announce(existingId ? "Account details updated" : "Account added to your workspace");
    } catch (error) { handleApiError(error, "Account could not be saved."); }
  };

  const archiveAccount = async (account: Account) => {
    if (!account.archived) {
      const confirmed = await confirmAction({ title: "Archive account?", description: "The account will leave active views, but its linked transaction history and reconciliation records will stay available.", confirmLabel: "Archive account", danger: true });
      if (!confirmed) return false;
    }
    try {
      await updateAccount(session!, account.id, { archived: !account.archived });
      await hydrateWorkspace(true);
      announce(account.archived ? "Account restored" : "Account archived; history preserved");
      return true;
    } catch (error) { handleApiError(error, "Account could not be updated."); return false; }
  };

  const reconcileAccount = async (account: Account, statementBalance: number) => {
    try {
      await reconcileAccountApi(session!, account.id, statementBalance);
      await hydrateWorkspace(true);
      announce("Account reconciliation saved");
    } catch (error) { handleApiError(error, "Reconciliation could not be saved."); }
  };

  const transferBetweenAccounts = async (draft: AccountTransferDraft) => addTransaction({ type: "transfer", amount: draft.amount, date: draft.date, account: draft.sourceAccount, destinationAccount: draft.destinationAccount, description: draft.description, visibility: "shared" });

  const saveBudget = (draft: BudgetDraft, existingId?: string) => { setBudgets((current) => upsertBudget(current, draft, existingId)); announce(existingId ? "Budget updated" : "Budget created"); };
  const saveGoal = (draft: GoalDraft, existingId?: string) => { setGoals((current) => upsertGoal(current, draft, existingId)); announce(existingId ? "Savings goal updated" : "Savings goal created"); };
  const addGoalContribution = (goalId: string, contribution: Omit<GoalContribution, "id">) => setGoals((current) => appendGoalContribution(current, goalId, contribution));
  const archiveGoal = async (goal: Goal) => {
    if (!goal.archived) {
      const confirmed = await confirmAction({ title: "Archive savings goal?", description: "The completed goal will be hidden from active planning views, while its contribution history remains available.", confirmLabel: "Archive goal", danger: true });
      if (!confirmed) return false;
    }
    setGoals((current) => toggleGoalArchived(current, goal.id));
    announce(goal.archived ? "Goal restored" : "Completed goal archived");
    return true;
  };
  const saveLoan = (draft: LoanDraft, existingId?: string) => { setLoans((current) => upsertLoan(current, draft, existingId)); announce(existingId ? "Loan details updated" : "Loan added"); };
  const saveLoanPayment = (loanId: string, draft: LoanPaymentDraft) => { setLoans((current) => recordLoanPayment(current, loanId, draft)); announce("Loan repayment recorded"); };
  const correctPayment = (loanId: string, paymentId: string, draft: LoanPaymentDraft) => { setLoans((current) => correctLoanPayment(current, loanId, paymentId, draft)); announce("Loan repayment correction saved"); };
  const saveAsset = (draft: AssetDraft, existingId?: string) => { setAssets((current) => upsertAsset(current, draft, existingId)); announce(existingId ? "Asset details updated" : "Asset added"); };
  const saveAssetValuation = (assetId: string, draft: AssetValuationDraft) => { setAssets((current) => appendAssetValuation(current, assetId, draft)); announce("Manual valuation saved"); };
  const saveAssetTransaction = (assetId: string, draft: AssetTransactionDraft) => { setAssets((current) => appendAssetTransaction(current, assetId, draft)); announce("Asset event saved"); };
  const saveBill = (draft: BillDraft, existingId?: string) => { setBills((current) => upsertBill(current, draft, existingId)); announce(existingId ? "Bill details updated" : "Recurring bill created"); };
  const saveBillPayment = (occurrence: BillOccurrence, draft: BillPaymentDraft) => { setBills((current) => recordBillPayment(current, occurrence, draft, "")); return true; };
  const rescheduleBill = (occurrence: BillOccurrence, date: string, notes?: string) => setBills((current) => rescheduleBillOccurrence(current, occurrence, date, notes));
  const skipBill = (occurrence: BillOccurrence, notes?: string) => setBills((current) => skipBillOccurrence(current, occurrence, notes));
  const inviteFamilyMember = async (draft: FamilyInvitationDraft) => {
    try {
      await createInvitation(session!, draft);
      await hydrateWorkspace(true);
    } catch (error) { handleApiError(error, "Invitation could not be sent."); }
  };
  const resendFamilyInvitation = async (invitationId: string) => {
    try {
      await updateInvitation(session!, invitationId, "resend");
      await hydrateWorkspace(true);
    } catch (error) { handleApiError(error, "Invitation could not be resent."); }
  };
  const revokeFamilyInvitation = async (invitationId: string) => {
    try {
      await updateInvitation(session!, invitationId, "revoke");
      await hydrateWorkspace(true);
    } catch (error) { handleApiError(error, "Invitation could not be revoked."); }
  };
  const updateFamilyMember = async (memberId: string, memberRole: UserRole, access: FamilyAccess) => {
    try {
      await updateMember(session!, memberId, { role: memberRole, access });
      await hydrateWorkspace(true);
    } catch (error) { handleApiError(error, "Member permissions could not be updated."); }
  };
  const removeFamilyMember = async (memberId: string) => {
    try {
      await removeMember(session!, memberId);
      await hydrateWorkspace(true);
    } catch (error) { handleApiError(error, "Member access could not be revoked."); }
  };
  const saveFamilySettings = async (settings: FamilyWorkspaceModel["settings"]) => {
    try {
      await updateWorkspaceSettings(session!, { name: settings.familyName, currency: settings.currency, dateFormat: settings.dateFormat, defaultVisibility: settings.defaultVisibility, ownerId: settings.ownerId });
      await hydrateWorkspace(true);
      announce("Workspace settings saved");
    } catch (error) { handleApiError(error, "Workspace settings could not be saved."); }
  };
  const saveExpenseSplit = (draft: ExpenseSplitDraft) => {
    try {
      setExpenseSplits((current) => addExpenseSplit(current, draft));
      announce("Shared expense added");
    } catch (error) {
      announce(error instanceof Error ? error.message : "Shared expense could not be saved.");
    }
  };
  const saveSplitSettlement = (splitId: string, draft: SplitSettlementDraft) => {
    try {
      setExpenseSplits((current) => recordSplitSettlement(current, splitId, draft));
      announce("Settlement recorded");
    } catch (error) {
      announce(error instanceof Error ? error.message : "Settlement could not be saved.");
    }
  };
  const saveCategory = (draft: CategoryDraft, existingId?: string) => { const existing = existingId ? categoryRecords.find((category) => category.id === existingId) : undefined; try { setCategoryRecords((current) => upsertCategory(current, draft, existingId)); if (existing && existing.name !== draft.name.trim()) setTransactions((current) => renameCategoryLinks(current, existing.name, draft.name.trim())); announce(existingId ? "Category updated" : "Category added"); } catch (error) { announce(error instanceof Error ? error.message : "Category could not be saved"); } };
  const archiveCategory = (category: Category) => setCategoryRecords((current) => toggleCategoryArchived(current, category.id));
  const markNotificationRead = (id: string) => { if (!visibleNotifications.some((notification) => notification.id === id)) return; setReadNotificationIds((current) => current.includes(id) ? current : [...current, id]); };
  const markAllNotificationsRead = () => setReadNotificationIds((current) => [...new Set([...current, ...visibleNotifications.map((notification) => notification.id)])]);
  const updateNotificationPreference = (preference: NotificationPreference) => setNotificationPreferences((current) => current.some((item) => item.type === preference.type) ? current.map((item) => item.type === preference.type ? preference : item) : [...current, preference]);

  return { authenticated, signIn, signOut, activeNav, handleNav, selectedMonth, setSelectedMonth, monthLabel, period, setPeriod, showModal, setShowModal, editingTransaction, setEditingTransaction, mobileNavOpen, setMobileNavOpen, sidebarCollapsed, setSidebarCollapsed, workspaceStatus, workspaceError, workspaceErrorCode, workspaceErrorKind, reloadWorkspace: () => hydrateWorkspace(), currentMemberId, currentMember, singleUserRole, currentOwner, canMutate, canManageSharedRecords, transactions: authorizedTransactions, accounts: authorizedAccounts, budgets: authorizedBudgets, goals: authorizedGoals, loans: authorizedLoans, assets: authorizedAssets, bills: authorizedBills, expenseSplits: authorizedSplits, categoryRecords, familyWorkspace, auditLog, notificationPreferences, visibleNotifications, netWorthSummary, activeCategoryOptions, themePreference, resolvedTheme, setThemePreference, toast, dismissToast: () => setToast(""), announce, addTransaction, saveTransaction, deleteTransaction, importTransactions, saveAccount, archiveAccount, reconcileAccount, transferBetweenAccounts, saveBudget, saveGoal, addGoalContribution, archiveGoal, saveLoan, saveLoanPayment, correctPayment, saveAsset, saveAssetValuation, saveAssetTransaction, saveBill, saveBillPayment, rescheduleBill, skipBill, inviteFamilyMember, resendFamilyInvitation, revokeFamilyInvitation, updateFamilyMember, removeFamilyMember, saveFamilySettings, saveExpenseSplit, saveSplitSettlement, saveCategory, archiveCategory, markNotificationRead, markAllNotificationsRead, updateNotificationPreference };
}

function toWorkspaceMember(member: { id: string; name: string; email: string; role: "Admin" | "Member" | "Viewer"; status: "active" | "revoked"; isOwner?: boolean; access: WorkspaceMember["access"] }): WorkspaceMember {
  return { ...member, initials: member.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(), tone: member.id.slice(-1), invitationStatus: member.status === "active" ? "accepted" : "revoked" };
}

function toWorkspaceInvitation(invitation: { id: string; email: string; role: UserRole; access: FamilyAccess; invitedAt: string; expiresAt: string; status: "pending" | "expired" | "revoked" }): FamilyWorkspaceModel["invitations"][number] {
  return { ...invitation };
}

function toAccount(account: any, memberById: Map<string, WorkspaceMember>): Account {
  return { id: account.id, name: account.name, type: account.type, openingBalance: Number(account.openingBalance), openingDate: account.openingDate, currency: account.currency, owner: memberById.get(account.ownerId)?.name || "Workspace member", visibility: account.visibility, lastFour: account.lastFour, archived: account.archived, reconciledBalance: account.reconciledBalance === undefined ? undefined : Number(account.reconciledBalance), lastReconciledAt: account.lastReconciledAt };
}

function toTransaction(transaction: any, memberById: Map<string, WorkspaceMember>, accountById: Map<string, Account>, allTransactions: any[]): Transaction {
  const amount = Number(transaction.amount);
  const sign = transaction.type === "income" || transaction.type === "refund" || (transaction.type === "transfer" && transaction.direction === "in") ? "+" : "-";
  const linked = transaction.transferId ? allTransactions.find((item) => item.transferId === transaction.transferId && item.id !== transaction.id) : undefined;
  return { id: transaction.id, merchant: transaction.description || transaction.category || transaction.type, category: transaction.category, date: transaction.date, amount: sign + formatApiAmount(amount), type: transaction.type, icon: transaction.type === "transfer" ? "split" : transaction.type === "income" || transaction.type === "refund" ? "briefcase" : "receipt", color: transaction.type === "income" || transaction.type === "refund" ? "blue" : transaction.type === "transfer" ? "purple" : "mint", member: memberById.get(transaction.ownerId)?.name, owner: memberById.get(transaction.ownerId)?.name, account: accountById.get(transaction.accountId)?.name, destinationAccount: linked ? accountById.get(linked.accountId)?.name : undefined, visibility: transaction.visibility, status: transaction.status, description: transaction.description, notes: transaction.notes, linkedTransactionId: linked?.id };
}

function formatApiAmount(value: number) {
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}
