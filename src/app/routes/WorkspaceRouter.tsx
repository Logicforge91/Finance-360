import { lazy, type ReactNode } from "react";
import FeaturePlaceholder from "../../components/common/FeaturePlaceholder.tsx";
import DashboardWorkspace from "../../features/dashboard/DashboardWorkspace.tsx";
import type { FinanceWorkspaceState } from "../state/useFinanceWorkspace.ts";

const NetWorthWorkspace = lazy(() => import("../../features/dashboard/NetWorthWorkspace.tsx"));
const TransactionWorkspace = lazy(() => import("../../features/transactions/TransactionWorkspace.tsx"));
const AccountWorkspace = lazy(() => import("../../features/accounts/AccountWorkspace.tsx"));
const BudgetWorkspace = lazy(() => import("../../features/budgets/BudgetWorkspace.tsx"));
const GoalWorkspace = lazy(() => import("../../features/goals/GoalWorkspace.tsx"));
const BillsWorkspace = lazy(() => import("../../features/bills/BillsWorkspace.tsx"));
const FamilyWorkspace = lazy(() => import("../../features/family/FamilyWorkspace.tsx"));
const ExpenseSplitWorkspace = lazy(() => import("../../features/expense-split/ExpenseSplitWorkspace.tsx"));
const DebtWorkspace = lazy(() => import("../../features/loans/DebtWorkspace.tsx"));
const InvestmentWorkspace = lazy(() => import("../../features/investments/InvestmentWorkspace.tsx"));
const ReportsWorkspace = lazy(() => import("../../features/reports/ReportsWorkspace.tsx"));
const CategoriesWorkspace = lazy(() => import("../../features/categories/CategoriesWorkspace.tsx"));
const NotificationsWorkspace = lazy(() => import("../../features/notifications/NotificationsWorkspace.tsx"));
const SettingsWorkspace = lazy(() => import("../../features/settings/SettingsWorkspace.tsx"));

type WorkspaceRouterProps = {
  state: FinanceWorkspaceState;
};

export default function WorkspaceRouter({ state }: WorkspaceRouterProps): ReactNode {
  const {
    activeNav,
    period,
    setPeriod,
    selectedMonth,
    setSelectedMonth,
    setShowModal,
    transactions,
    budgets,
    bills,
    goals,
    currentMember,
    familyWorkspace,
    currentMemberId,
    netWorthSummary,
    currentOwner,
    accounts,
    loans,
    assets,
    expenseSplits,
    categoryRecords,
    notificationPreferences,
    visibleNotifications,
    singleUserRole,
    themePreference,
    setThemePreference,
    handleNav,
    announce,
    setEditingTransaction,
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
    canMutate,
    canManageSharedRecords,
    auditLog,
  } = state;

  if (activeNav === "Dashboard") {
    return <DashboardWorkspace period={period} setPeriod={setPeriod} selectedMonth={selectedMonth} setSelectedMonth={setSelectedMonth} setShowModal={setShowModal} transactions={transactions} budgets={budgets} bills={bills} loans={loans} goals={goals} members={familyWorkspace.members} currentMember={currentMember} currentUserName={currentMember?.name || currentOwner} onNavigate={handleNav} announce={announce} canMutate={canMutate} netWorthSummary={netWorthSummary} />;
  }
  if (activeNav === "Transactions") {
    return <TransactionWorkspace transactions={transactions} onCreate={() => { setEditingTransaction(null); setShowModal(true); }} onEdit={(transaction) => { setEditingTransaction(transaction); setShowModal(true); }} onDelete={deleteTransaction} onImport={importTransactions} canMutate={canMutate} />;
  }
  if (activeNav === "Accounts") {
    return <AccountWorkspace accounts={accounts} transactions={transactions} onSaveAccount={saveAccount} onArchive={archiveAccount} onReconcile={reconcileAccount} onTransfer={transferBetweenAccounts} announce={announce} canMutate={canMutate} canViewPrivate={Boolean(currentMember?.access.manageOwnRecords)} />;
  }
  if (activeNav === "Budgets") {
    return <BudgetWorkspace budgets={budgets} transactions={transactions} onSaveBudget={saveBudget} announce={announce} canMutate={canMutate} canViewPrivate={Boolean(currentMember?.access.manageOwnRecords)} />;
  }
  if (activeNav === "Goals") {
    return <GoalWorkspace goals={goals} accounts={accounts} onSaveGoal={saveGoal} onContribution={addGoalContribution} onArchive={archiveGoal} announce={announce} canMutate={canMutate} canViewPrivate={Boolean(currentMember?.access.manageOwnRecords)} />;
  }
  if (activeNav === "Family") {
    return <FamilyWorkspace workspace={familyWorkspace} currentRole={singleUserRole} onInvite={inviteFamilyMember} onResendInvitation={resendFamilyInvitation} onRevokeInvitation={revokeFamilyInvitation} onUpdateMember={updateFamilyMember} onRemoveMember={removeFamilyMember} onSaveSettings={saveFamilySettings} announce={announce} />;
  }
  if (activeNav === "Splits") {
    return <ExpenseSplitWorkspace splits={expenseSplits} members={familyWorkspace.members} currentRole={singleUserRole} currentMemberId={currentMemberId} onCreate={saveExpenseSplit} onSettle={saveSplitSettlement} announce={announce} canMutate={canManageSharedRecords} />;
  }
  if (activeNav === "Bills") {
    return <BillsWorkspace bills={bills} accounts={accounts} onSaveBill={saveBill} onPayment={saveBillPayment} onReschedule={rescheduleBill} onSkip={skipBill} announce={announce} canMutate={canMutate} canViewPrivate={Boolean(currentMember?.access.manageOwnRecords)} />;
  }
  if (activeNav === "Debt management") {
    return <DebtWorkspace loans={loans} accounts={accounts} onSaveLoan={saveLoan} onPayment={saveLoanPayment} onCorrectPayment={correctPayment} announce={announce} canMutate={canMutate} canViewPrivate={Boolean(currentMember?.access.manageOwnRecords)} />;
  }
  if (activeNav === "Investments") {
    return <InvestmentWorkspace assets={assets} accounts={accounts} onSaveAsset={saveAsset} onValuation={saveAssetValuation} onTransaction={saveAssetTransaction} announce={announce} canMutate={canMutate} canViewPrivate={Boolean(currentMember?.access.manageOwnRecords)} />;
  }
  if (activeNav === "Annual reports") {
    return <ReportsWorkspace transactions={transactions} budgets={budgets} goals={goals} members={familyWorkspace.members} currentMemberId={currentMemberId} currency={familyWorkspace.settings.currency} announce={announce} />;
  }
  if (activeNav === "Categories") {
    return <CategoriesWorkspace categories={categoryRecords} transactions={transactions} onSaveCategory={saveCategory} onArchiveCategory={archiveCategory} announce={announce} canMutate={canManageSharedRecords} />;
  }
  if (activeNav === "Notifications") {
    return <NotificationsWorkspace notifications={visibleNotifications} preferences={notificationPreferences} onMarkRead={markNotificationRead} onMarkAllRead={markAllNotificationsRead} onUpdatePreference={updateNotificationPreference} onOpenRelated={(notification) => { if (notification.relatedRoute) handleNav(notification.relatedRoute); }} announce={announce} />;
  }
  if (activeNav === "Net worth") {
    return <NetWorthWorkspace announce={announce} canMutate summary={netWorthSummary} />;
  }
  if (activeNav === "Settings") {
    return <SettingsWorkspace settings={familyWorkspace.settings} members={familyWorkspace.members} auditLog={auditLog} themePreference={themePreference} onThemePreferenceChange={setThemePreference} onSaveSettings={saveFamilySettings} onNavigate={handleNav} announce={announce} />;
  }
  return <FeaturePlaceholder label={activeNav} role={singleUserRole} announce={announce} />;
}
