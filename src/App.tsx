import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import AppLayout from "./layouts/AppLayout.tsx";
import AuthFlow from "./features/auth/AuthFlow.tsx";
import DashboardWorkspace from "./features/dashboard/DashboardWorkspace.tsx";
import FeaturePlaceholder from "./components/common/FeaturePlaceholder.tsx";
import StatePanel from "./components/common/StatePanel.tsx";
import ToastNotification from "./components/common/ToastNotification.tsx";
import { initialAccounts, initialAssets, initialBills, initialBudgets, initialCategories, initialExpenseSplits, initialFamilyWorkspace, initialGoals, initialLoans, initialNotificationPreferences, initialTransactions } from "./data/financeData.ts";
import navItems from "./data/navigation.ts";
import type { Account, AccountDraft, AccountTransferDraft, Asset, AssetDraft, AssetTransactionDraft, AssetValuationDraft, Bill, BillDraft, BillOccurrence, BillPaymentDraft, Budget, BudgetDraft, Category, CategoryDraft, ExpenseSplitDraft, FamilyAccess, FamilyInvitationDraft, FamilyWorkspace as FamilyWorkspaceModel, Goal, GoalContribution, GoalDraft, Loan, LoanDraft, LoanPaymentDraft, NotificationPreference, SplitSettlementDraft, Transaction, UserRole } from "./types/finance.ts";
import { buildAccountTransferTransactions, reconcileAccount as reconcileAccountRecords, toggleAccountArchived, upsertAccount } from "./features/accounts/accountService.ts";
import { upsertBudget } from "./features/budgets/budgetService.ts";
import { appendGoalContribution, toggleGoalArchived, upsertGoal } from "./features/goals/goalService.ts";
import { buildImportedTransactionRecords, buildTransactionRecords, deleteTransactionRecords, updateTransactionRecords } from "./features/transactions/transactionService.ts";
import { correctLoanPayment, recordLoanPayment, upsertLoan } from "./features/loans/loanService.ts";
import { appendAssetTransaction, appendAssetValuation, upsertAsset } from "./features/investments/assetService.ts";
import { recordBillPayment, rescheduleBillOccurrence, skipBillOccurrence, upsertBill } from "./features/bills/billService.ts";
import { inviteMember, resendInvitation, revokeInvitation, revokeMember, updateMemberAccess, updateWorkspaceSettings } from "./features/family/familyService.ts";
import { addExpenseSplit, recordSplitSettlement } from "./features/expense-split/splitService.ts";
import { renameCategoryLinks, toggleCategoryArchived, upsertCategory } from "./features/categories/categoryService.ts";
import { generateNotifications, selectAuthorizedNotifications } from "./features/notifications/notificationService.ts";
import { summarizeNetWorth } from "./features/dashboard/netWorthService.ts";
import { currentDashboardMonth } from "./features/dashboard/dashboardSelectors.ts";
import { useThemePreference } from "./hooks/useThemePreference.ts";
import { canViewRecord } from "./services/accessControl.ts";

const NetWorthWorkspace = lazy(() => import("./features/dashboard/NetWorthWorkspace.tsx"));
const TransactionWorkspace = lazy(() => import("./features/transactions/TransactionWorkspace.tsx"));
const AddTransactionModal = lazy(() => import("./features/transactions/AddTransactionModal.tsx"));
const AccountWorkspace = lazy(() => import("./features/accounts/AccountWorkspace.tsx"));
const BudgetWorkspace = lazy(() => import("./features/budgets/BudgetWorkspace.tsx"));
const GoalWorkspace = lazy(() => import("./features/goals/GoalWorkspace.tsx"));
const BillsWorkspace = lazy(() => import("./features/bills/BillsWorkspace.tsx"));
const FamilyWorkspace = lazy(() => import("./features/family/FamilyWorkspace.tsx"));
const ExpenseSplitWorkspace = lazy(() => import("./features/expense-split/ExpenseSplitWorkspace.tsx"));
const DebtWorkspace = lazy(() => import("./features/loans/DebtWorkspace.tsx"));
const InvestmentWorkspace = lazy(() => import("./features/investments/InvestmentWorkspace.tsx"));
const ReportsWorkspace = lazy(() => import("./features/reports/ReportsWorkspace.tsx"));
const CategoriesWorkspace = lazy(() => import("./features/categories/CategoriesWorkspace.tsx"));
const NotificationsWorkspace = lazy(() => import("./features/notifications/NotificationsWorkspace.tsx"));
const SettingsWorkspace = lazy(() => import("./features/settings/SettingsWorkspace.tsx"));

function WorkspaceLoading() {
  return <StatePanel kind="loading" compact title="Loading workspace" description="Preparing the records for this area." />;
}

function App() {
  const [authenticated, setAuthenticated] = useState(() => {
    try { return sessionStorage.getItem("finance360-authenticated") === "true"; } catch { return false; }
  });
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [selectedMonth, setSelectedMonth] = useState(() => currentDashboardMonth());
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
  const [role, setRole] = useState<UserRole>("Admin");
  const announceTimeout = useRef<number | undefined>(undefined);
  const currentMemberId = role === "Admin" ? "member-alex" : role === "Member" ? "member-jamie" : "member-taylor";
  const monthLabel = useMemo(() => selectedMonth.split(" ")[0], [selectedMonth]);
  const currentMember = useMemo(() => familyWorkspace.members.find((member) => member.id === currentMemberId), [familyWorkspace.members, currentMemberId]);
  const authorizedTransactions = useMemo(() => transactions.filter((transaction) => canViewRecord(currentMember, transaction.visibility || "shared", transaction.owner || transaction.member)), [transactions, currentMember]);
  const authorizedAccounts = useMemo(() => accounts.filter((account) => canViewRecord(currentMember, account.visibility, account.owner)), [accounts, currentMember]);
  const authorizedBudgets = useMemo(() => budgets.filter((budget) => budget.scope === "Family" ? Boolean(currentMember?.access.viewSharedRecords) : Boolean(currentMember?.access.manageOwnRecords && budget.scope === currentMember?.name)), [budgets, currentMember]);
  const authorizedGoals = useMemo(() => goals.filter((goal) => canViewRecord(currentMember, goal.visibility, goal.owner)), [goals, currentMember]);
  const authorizedLoans = useMemo(() => loans.filter((loan) => canViewRecord(currentMember, loan.visibility, loan.owner)), [loans, currentMember]);
  const authorizedAssets = useMemo(() => assets.filter((asset) => canViewRecord(currentMember, asset.visibility, asset.owner)), [assets, currentMember]);
  const authorizedBills = useMemo(() => bills.filter((bill) => canViewRecord(currentMember, bill.visibility, bill.owner)), [bills, currentMember]);
  const authorizedSplits = useMemo(() => expenseSplits.filter((split) => Boolean(currentMember && split.participantIds.includes(currentMember.id) && (split.visibility === "shared" ? currentMember.access.viewSharedRecords : true))), [expenseSplits, currentMember]);
  const netWorthSummary = useMemo(() => summarizeNetWorth(authorizedAccounts, authorizedTransactions, authorizedAssets, authorizedLoans, true), [authorizedAccounts, authorizedTransactions, authorizedAssets, authorizedLoans]);
  const categoryVisibleTransactions = authorizedTransactions;
  const visibleNotifications = useMemo(() => selectAuthorizedNotifications(generateNotifications({ bills, budgets, loans, goals, transactions, members: familyWorkspace.members, invitations: familyWorkspace.invitations, preferences: notificationPreferences }), currentMember).map((notification) => ({ ...notification, read: readNotificationIds.includes(notification.id) })), [bills, budgets, loans, goals, transactions, familyWorkspace.members, familyWorkspace.invitations, notificationPreferences, currentMember, readNotificationIds]);

  const announce = useCallback((message: string) => {
    setToast(message);
    if (announceTimeout.current) window.clearTimeout(announceTimeout.current);
    announceTimeout.current = window.setTimeout(() => setToast(""), 2800);
  }, []);
  const handleNav = useCallback((label: string) => { setActiveNav(label); setMobileNavOpen(false); }, []);
  const handleRoleChange = useCallback((nextRole: UserRole) => {
    setRole(nextRole);
    setShowModal(false);
    setEditingTransaction(null);
    setMobileNavOpen(false);
  }, []);
  const currentOwner = currentMember?.name || "Family member";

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
  const addGoalContribution = (goalId: string, contribution: Omit<GoalContribution, "id">) => { setGoals((current) => appendGoalContribution(current, goalId, contribution)); };
  const archiveGoal = (goal: Goal) => { if (!goal.archived && !window.confirm("Archive this completed goal? Its contribution history will stay available.")) return; setGoals((current) => toggleGoalArchived(current, goal.id)); announce(goal.archived ? "Goal restored" : "Completed goal archived"); };
  const saveLoan = (draft: LoanDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setLoans((current) => upsertLoan(current, nextDraft, existingId)); announce(existingId ? "Loan details updated" : "Loan added to your liabilities"); };
  const saveLoanPayment = (loanId: string, draft: LoanPaymentDraft) => { setLoans((current) => recordLoanPayment(current, loanId, draft)); };
  const correctPayment = (loanId: string, paymentId: string, draft: LoanPaymentDraft) => { setLoans((current) => correctLoanPayment(current, loanId, paymentId, draft)); };
  const saveAsset = (draft: AssetDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setAssets((current) => upsertAsset(current, nextDraft, existingId)); announce(existingId ? "Asset details updated" : "Asset added to your inventory"); };
  const saveAssetValuation = (assetId: string, draft: AssetValuationDraft) => { setAssets((current) => appendAssetValuation(current, assetId, draft)); };
  const saveAssetTransaction = (assetId: string, draft: AssetTransactionDraft) => { setAssets((current) => appendAssetTransaction(current, assetId, draft)); };
  const saveBill = (draft: BillDraft, existingId?: string) => { const nextDraft = draft.visibility === "private" ? { ...draft, owner: currentOwner } : draft; setBills((current) => upsertBill(current, nextDraft, existingId)); announce(existingId ? "Bill details updated" : "Recurring bill created"); };
  const saveBillPayment = (occurrence: BillOccurrence, draft: BillPaymentDraft) => {
    if (occurrence.transactionId || transactions.some((transaction) => transaction.billOccurrenceId === occurrence.id)) { announce("This bill occurrence already has a linked payment"); return false; }
    const ledgerRecord = buildTransactionRecords({ amount: draft.amount, date: draft.paidDate, type: "expense", account: draft.account, category: occurrence.category, description: occurrence.name, owner: occurrence.owner, visibility: occurrence.visibility } as any)[0];
    const linkedRecord = { ...ledgerRecord, billId: occurrence.billId, billOccurrenceId: occurrence.id };
    setTransactions((current) => current.some((transaction) => transaction.billOccurrenceId === occurrence.id) ? current : [linkedRecord, ...current]);
    setBills((current) => recordBillPayment(current, occurrence, draft, linkedRecord.id || ""));
    return true;
  };
  const rescheduleBill = (occurrence: BillOccurrence, date: string, notes?: string) => { setBills((current) => rescheduleBillOccurrence(current, occurrence, date, notes)); };
  const skipBill = (occurrence: BillOccurrence, notes?: string) => { setBills((current) => skipBillOccurrence(current, occurrence, notes)); };
  const inviteFamilyMember = (draft: FamilyInvitationDraft) => { setFamilyWorkspace((current) => inviteMember(current, draft)); };
  const resendFamilyInvitation = (invitationId: string) => { setFamilyWorkspace((current) => resendInvitation(current, invitationId)); };
  const revokeFamilyInvitation = (invitationId: string) => { setFamilyWorkspace((current) => revokeInvitation(current, invitationId)); };
  const updateFamilyMember = (memberId: string, memberRole: UserRole, access: FamilyAccess) => { setFamilyWorkspace((current) => updateMemberAccess(current, memberId, memberRole, access)); };
  const removeFamilyMember = (memberId: string) => { setFamilyWorkspace((current) => revokeMember(current, memberId)); };
  const saveFamilySettings = (settings: FamilyWorkspaceModel["settings"]) => { setFamilyWorkspace((current) => updateWorkspaceSettings(current, settings)); };
  const saveExpenseSplit = (draft: ExpenseSplitDraft) => { setExpenseSplits((current) => addExpenseSplit(current, draft)); };
  const saveSplitSettlement = (splitId: string, draft: SplitSettlementDraft) => { setExpenseSplits((current) => recordSplitSettlement(current, splitId, draft)); };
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
  const archiveCategory = (category: Category) => { setCategoryRecords((current) => toggleCategoryArchived(current, category.id)); };
  const markNotificationRead = (id: string) => { if (!visibleNotifications.some((notification) => notification.id === id)) return; setReadNotificationIds((current) => current.includes(id) ? current : [...current, id]); };
  const markAllNotificationsRead = () => { setReadNotificationIds((current) => [...new Set([...current, ...visibleNotifications.map((notification) => notification.id)])]); };
  const updateNotificationPreference = (preference: NotificationPreference) => { setNotificationPreferences((current) => current.map((item) => item.type === preference.type ? preference : item)); };
  const activeCategoryOptions = useMemo(() => categoryRecords.filter((category) => !category.archived), [categoryRecords]);

  if (!authenticated) return <AuthFlow onAuthenticated={() => setAuthenticated(true)} />;

  const content = activeNav === "Dashboard"
    ? <DashboardWorkspace monthLabel={monthLabel} period={period} setPeriod={setPeriod} selectedMonth={selectedMonth} setSelectedMonth={setSelectedMonth} setShowModal={setShowModal} transactions={authorizedTransactions} budgets={authorizedBudgets} bills={authorizedBills} goals={authorizedGoals} members={familyWorkspace.members} currentMember={currentMember} currentUserName={currentMember?.name || "Family member"} onNavigate={handleNav} announce={announce} canMutate={role !== "Viewer"} netWorthSummary={netWorthSummary} />
    : activeNav === "Transactions"
      ? <TransactionWorkspace transactions={authorizedTransactions} onCreate={() => { setEditingTransaction(null); setShowModal(true); }} onEdit={(transaction) => { setEditingTransaction(transaction); setShowModal(true); }} onDelete={deleteTransaction} onImport={importTransactions} announce={announce} canMutate={role !== "Viewer"} />
      : activeNav === "Accounts"
        ? <AccountWorkspace accounts={authorizedAccounts} transactions={authorizedTransactions} onSaveAccount={saveAccount} onArchive={archiveAccount} onReconcile={reconcileAccount} onTransfer={transferBetweenAccounts} announce={announce} canMutate={role !== "Viewer"} canViewPrivate />
        : activeNav === "Budgets"
          ? <BudgetWorkspace budgets={authorizedBudgets} transactions={authorizedTransactions} onSaveBudget={saveBudget} announce={announce} canMutate={role !== "Viewer"} canViewPrivate />
            : activeNav === "Goals"
              ? <GoalWorkspace goals={authorizedGoals} accounts={authorizedAccounts} onSaveGoal={saveGoal} onContribution={addGoalContribution} onArchive={archiveGoal} announce={announce} canMutate={role !== "Viewer"} canViewPrivate />
            : activeNav === "Family"
              ? <FamilyWorkspace workspace={familyWorkspace} currentRole={role} onInvite={inviteFamilyMember} onResendInvitation={resendFamilyInvitation} onRevokeInvitation={revokeFamilyInvitation} onUpdateMember={updateFamilyMember} onRemoveMember={removeFamilyMember} onSaveSettings={saveFamilySettings} announce={announce} />
            : activeNav === "Splits"
              ? <ExpenseSplitWorkspace splits={authorizedSplits} members={familyWorkspace.members} currentRole={role} currentMemberId={currentMemberId} onCreate={saveExpenseSplit} onSettle={saveSplitSettlement} announce={announce} />
            : activeNav === "Bills"
              ? <BillsWorkspace bills={authorizedBills} accounts={authorizedAccounts} onSaveBill={saveBill} onPayment={saveBillPayment} onReschedule={rescheduleBill} onSkip={skipBill} announce={announce} canMutate={role !== "Viewer"} canViewPrivate />
              : activeNav === "Debt management"
                ? <DebtWorkspace loans={authorizedLoans} accounts={authorizedAccounts} onSaveLoan={saveLoan} onPayment={saveLoanPayment} onCorrectPayment={correctPayment} announce={announce} canMutate={role !== "Viewer"} canViewPrivate />
                : activeNav === "Investments"
                  ? <InvestmentWorkspace assets={authorizedAssets} accounts={authorizedAccounts} onSaveAsset={saveAsset} onValuation={saveAssetValuation} onTransaction={saveAssetTransaction} announce={announce} canMutate={role !== "Viewer"} canViewPrivate />
                : activeNav === "Annual reports"
                ? <ReportsWorkspace transactions={authorizedTransactions} budgets={authorizedBudgets} goals={authorizedGoals} members={familyWorkspace.members} currentRole={role} currentMemberId={currentMemberId} currency={familyWorkspace.settings.currency} announce={announce} />
                  : activeNav === "Categories"
                    ? <CategoriesWorkspace categories={categoryRecords} transactions={categoryVisibleTransactions} onSaveCategory={saveCategory} onArchiveCategory={archiveCategory} announce={announce} canMutate={role !== "Viewer"} />
                  : activeNav === "Notifications"
                    ? <NotificationsWorkspace notifications={visibleNotifications} preferences={notificationPreferences} onMarkRead={markNotificationRead} onMarkAllRead={markAllNotificationsRead} onUpdatePreference={updateNotificationPreference} onOpenRelated={(notification) => { if (notification.relatedRoute) handleNav(notification.relatedRoute); }} announce={announce} />
                  : activeNav === "Net worth"
                    ? <NetWorthWorkspace announce={announce} canMutate={role !== "Viewer"} summary={netWorthSummary} />
                    : activeNav === "Settings"
                      ? <SettingsWorkspace settings={familyWorkspace.settings} members={familyWorkspace.members} role={role} themePreference={themePreference} onThemePreferenceChange={setThemePreference} onSaveSettings={saveFamilySettings} onNavigate={handleNav} announce={announce} />
                    : <FeaturePlaceholder label={activeNav} role={role} announce={announce} />;

  return <><AppLayout activeNav={activeNav} navItems={navItems} role={role} theme={resolvedTheme} themePreference={themePreference} workspaceName={familyWorkspace.settings.familyName} currentUserName={currentMember?.name || "Family member"} onThemePreferenceChange={setThemePreference} sidebarCollapsed={sidebarCollapsed} mobileNavOpen={mobileNavOpen} onNavigate={handleNav} onToggleSidebar={() => setSidebarCollapsed((value) => !value)} onToggleMobileNav={setMobileNavOpen} onQuickAdd={() => setShowModal(true)} canMutate={role !== "Viewer"} notificationCount={visibleNotifications.filter((notification) => !notification.read).length} onRoleChange={handleRoleChange} announce={announce}><Suspense fallback={<WorkspaceLoading />}>{content}</Suspense></AppLayout>{showModal && role !== "Viewer" && <Suspense fallback={null}><AddTransactionModal accounts={authorizedAccounts} categories={activeCategoryOptions} initialTransaction={editingTransaction} onClose={() => { setShowModal(false); setEditingTransaction(null); }} onAdd={saveTransaction} /></Suspense>}{toast && <ToastNotification message={toast} onDismiss={() => setToast("")} />}</>;
}

export default App;
