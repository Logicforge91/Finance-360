import React, { useMemo, useState } from "react";
import AppLayout from "./layouts/AppLayout.tsx";
import AuthFlow from "./features/auth/AuthFlow.tsx";
import DashboardWorkspace from "./features/dashboard/DashboardWorkspace.tsx";
import NetWorthWorkspace from "./features/dashboard/NetWorthWorkspace.tsx";
import TransactionWorkspace from "./features/transactions/TransactionWorkspace.tsx";
import AddTransactionModal from "./features/transactions/AddTransactionModal.tsx";
import AccountWorkspace from "./features/accounts/AccountWorkspace.tsx";
import BudgetWorkspace from "./features/budgets/BudgetWorkspace.tsx";
import GoalWorkspace from "./features/goals/GoalWorkspace.tsx";
import BillsWorkspace from "./features/bills/BillsWorkspace.tsx";
import FamilyWorkspace from "./features/family/FamilyWorkspace.tsx";
import ExpenseSplitWorkspace from "./features/expense-split/ExpenseSplitWorkspace.tsx";
import DebtWorkspace from "./features/loans/DebtWorkspace.tsx";
import InvestmentWorkspace from "./features/investments/InvestmentWorkspace.tsx";
import ReportsWorkspace from "./features/reports/ReportsWorkspace.tsx";
import CategoriesWorkspace from "./features/categories/CategoriesWorkspace.tsx";
import NotificationsWorkspace from "./features/notifications/NotificationsWorkspace.tsx";
import FeaturePlaceholder from "./components/common/FeaturePlaceholder.tsx";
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
import { renameCategoryLinks, selectAuthorizedCategoryTransactions, toggleCategoryArchived, upsertCategory } from "./features/categories/categoryService.ts";
import { generateNotifications, selectAuthorizedNotifications } from "./features/notifications/notificationService.ts";
import { useThemePreference } from "./hooks/useThemePreference.ts";

function App() {
  const [authenticated, setAuthenticated] = useState(() => {
    try { return sessionStorage.getItem("finance360-authenticated") === "true"; } catch { return false; }
  });
  const [activeNav, setActiveNav] = useState("Dashboard");
  const [selectedMonth, setSelectedMonth] = useState("November 2024");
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
  const currentMemberId = role === "Admin" ? "member-alex" : role === "Member" ? "member-jamie" : "member-taylor";
  const monthLabel = useMemo(() => selectedMonth.split(" ")[0], [selectedMonth]);
  const currentMember = useMemo(() => familyWorkspace.members.find((member) => member.id === currentMemberId), [familyWorkspace.members, currentMemberId]);
  const categoryVisibleTransactions = useMemo(() => selectAuthorizedCategoryTransactions(transactions, currentMember), [transactions, currentMember]);
  const visibleNotifications = useMemo(() => selectAuthorizedNotifications(generateNotifications({ bills, budgets, loans, goals, transactions, members: familyWorkspace.members, invitations: familyWorkspace.invitations, preferences: notificationPreferences }), currentMember).map((notification) => ({ ...notification, read: readNotificationIds.includes(notification.id) })), [bills, budgets, loans, goals, transactions, familyWorkspace.members, familyWorkspace.invitations, notificationPreferences, currentMember, readNotificationIds]);

  const announce = (message: string) => { setToast(message); window.setTimeout(() => setToast(""), 2800); };
  const handleNav = (label: string) => { setActiveNav(label); setMobileNavOpen(false); };

  const addTransaction = (draft: any) => {
    setTransactions((current) => [...buildTransactionRecords(draft), ...current]);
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
    const imported = buildImportedTransactionRecords(rows);
    setTransactions((current) => [...imported, ...current]);
    announce(imported.length + " transactions imported");
  };
  const saveAccount = (draft: AccountDraft, existingId?: string) => { setAccounts((current) => upsertAccount(current, draft, existingId)); announce(existingId ? "Account details updated" : "Account added to your workspace"); };
  const archiveAccount = (account: Account) => { if (!account.archived && !window.confirm("Archive this account? Its linked transaction history will stay available.")) return; setAccounts((current) => toggleAccountArchived(current, account.id)); announce(account.archived ? "Account restored" : "Account archived; history preserved"); };
  const reconcileAccount = (account: Account, statementBalance: number) => { setAccounts((current) => reconcileAccountRecords(current, account.id, statementBalance)); announce("Account reconciliation saved"); };
  const transferBetweenAccounts = (draft: AccountTransferDraft) => { setTransactions((current) => [...buildAccountTransferTransactions(draft), ...current]); announce("Transfer posted as two linked ledger entries"); };
  const saveBudget = (draft: BudgetDraft, existingId?: string) => { setBudgets((current) => upsertBudget(current, draft, existingId)); announce(existingId ? "Budget updated" : "Budget created"); };
  const saveGoal = (draft: GoalDraft, existingId?: string) => { setGoals((current) => upsertGoal(current, draft, existingId)); announce(existingId ? "Savings goal updated" : "Savings goal created"); };
  const addGoalContribution = (goalId: string, contribution: Omit<GoalContribution, "id">) => { setGoals((current) => appendGoalContribution(current, goalId, contribution)); };
  const archiveGoal = (goal: Goal) => { if (!goal.archived && !window.confirm("Archive this completed goal? Its contribution history will stay available.")) return; setGoals((current) => toggleGoalArchived(current, goal.id)); announce(goal.archived ? "Goal restored" : "Completed goal archived"); };
  const saveLoan = (draft: LoanDraft, existingId?: string) => { setLoans((current) => upsertLoan(current, draft, existingId)); announce(existingId ? "Loan details updated" : "Loan added to your liabilities"); };
  const saveLoanPayment = (loanId: string, draft: LoanPaymentDraft) => { setLoans((current) => recordLoanPayment(current, loanId, draft)); };
  const correctPayment = (loanId: string, paymentId: string, draft: LoanPaymentDraft) => { setLoans((current) => correctLoanPayment(current, loanId, paymentId, draft)); };
  const saveAsset = (draft: AssetDraft, existingId?: string) => { setAssets((current) => upsertAsset(current, draft, existingId)); announce(existingId ? "Asset details updated" : "Asset added to your inventory"); };
  const saveAssetValuation = (assetId: string, draft: AssetValuationDraft) => { setAssets((current) => appendAssetValuation(current, assetId, draft)); };
  const saveAssetTransaction = (assetId: string, draft: AssetTransactionDraft) => { setAssets((current) => appendAssetTransaction(current, assetId, draft)); };
  const saveBill = (draft: BillDraft, existingId?: string) => { setBills((current) => upsertBill(current, draft, existingId)); announce(existingId ? "Bill details updated" : "Recurring bill created"); };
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
    ? <DashboardWorkspace monthLabel={monthLabel} period={period} setPeriod={setPeriod} selectedMonth={selectedMonth} setSelectedMonth={setSelectedMonth} setShowModal={setShowModal} transactions={transactions} onNavigate={handleNav} announce={announce} canMutate={role !== "Viewer"} />
    : activeNav === "Transactions"
      ? <TransactionWorkspace transactions={transactions} onCreate={() => { setEditingTransaction(null); setShowModal(true); }} onEdit={(transaction) => { setEditingTransaction(transaction); setShowModal(true); }} onDelete={deleteTransaction} onImport={importTransactions} announce={announce} canMutate={role !== "Viewer"} />
      : activeNav === "Accounts"
        ? <AccountWorkspace accounts={accounts} transactions={transactions} onSaveAccount={saveAccount} onArchive={archiveAccount} onReconcile={reconcileAccount} onTransfer={transferBetweenAccounts} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} />
        : activeNav === "Budgets"
          ? <BudgetWorkspace budgets={budgets} transactions={transactions} onSaveBudget={saveBudget} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} />
            : activeNav === "Goals"
              ? <GoalWorkspace goals={goals} accounts={accounts} onSaveGoal={saveGoal} onContribution={addGoalContribution} onArchive={archiveGoal} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} />
            : activeNav === "Family"
              ? <FamilyWorkspace workspace={familyWorkspace} currentRole={role} onInvite={inviteFamilyMember} onResendInvitation={resendFamilyInvitation} onRevokeInvitation={revokeFamilyInvitation} onUpdateMember={updateFamilyMember} onRemoveMember={removeFamilyMember} onSaveSettings={saveFamilySettings} announce={announce} />
            : activeNav === "Splits"
              ? <ExpenseSplitWorkspace splits={expenseSplits} members={familyWorkspace.members} currentRole={role} currentMemberId={currentMemberId} onCreate={saveExpenseSplit} onSettle={saveSplitSettlement} announce={announce} />
            : activeNav === "Bills"
              ? <BillsWorkspace bills={bills} accounts={accounts} onSaveBill={saveBill} onPayment={saveBillPayment} onReschedule={rescheduleBill} onSkip={skipBill} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} />
              : activeNav === "Debt management"
                ? <DebtWorkspace loans={loans} accounts={accounts} onSaveLoan={saveLoan} onPayment={saveLoanPayment} onCorrectPayment={correctPayment} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} />
                : activeNav === "Investments"
                  ? <InvestmentWorkspace assets={assets} accounts={accounts} onSaveAsset={saveAsset} onValuation={saveAssetValuation} onTransaction={saveAssetTransaction} announce={announce} canMutate={role !== "Viewer"} canViewPrivate={role !== "Viewer"} />
                : activeNav === "Annual reports"
                  ? <ReportsWorkspace transactions={transactions} budgets={budgets} goals={goals} members={familyWorkspace.members} currentRole={role} currentMemberId={currentMemberId} currency={familyWorkspace.settings.currency} announce={announce} />
                  : activeNav === "Categories"
                    ? <CategoriesWorkspace categories={categoryRecords} transactions={categoryVisibleTransactions} onSaveCategory={saveCategory} onArchiveCategory={archiveCategory} announce={announce} canMutate={role !== "Viewer"} />
                  : activeNav === "Notifications"
                    ? <NotificationsWorkspace notifications={visibleNotifications} preferences={notificationPreferences} onMarkRead={markNotificationRead} onMarkAllRead={markAllNotificationsRead} onUpdatePreference={updateNotificationPreference} onOpenRelated={(notification) => { if (notification.relatedRoute) handleNav(notification.relatedRoute); }} announce={announce} />
                  : activeNav === "Net worth"
                    ? <NetWorthWorkspace announce={announce} canMutate={role !== "Viewer"} />
                    : <FeaturePlaceholder label={activeNav} role={role} announce={announce} />;

  return <><AppLayout activeNav={activeNav} navItems={navItems} role={role} theme={resolvedTheme} themePreference={themePreference} onThemePreferenceChange={setThemePreference} sidebarCollapsed={sidebarCollapsed} mobileNavOpen={mobileNavOpen} onNavigate={handleNav} onToggleSidebar={() => setSidebarCollapsed((value) => !value)} onToggleMobileNav={setMobileNavOpen} onQuickAdd={() => setShowModal(true)} canMutate={role !== "Viewer"} notificationCount={visibleNotifications.filter((notification) => !notification.read).length} onRoleChange={setRole} announce={announce}>{content}</AppLayout>{showModal && role !== "Viewer" && <AddTransactionModal accounts={accounts} categories={activeCategoryOptions} initialTransaction={editingTransaction} onClose={() => { setShowModal(false); setEditingTransaction(null); }} onAdd={saveTransaction} />}{toast && <ToastNotification message={toast} onDismiss={() => setToast("")} />}</>;
}

export default App;
