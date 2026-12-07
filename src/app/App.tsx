import { lazy, Suspense } from "react";
import AppLayout from "../layouts/AppLayout.tsx";
import AuthFlow from "../features/auth/AuthFlow.tsx";
import StatePanel from "../components/common/StatePanel.tsx";
import AppErrorBoundary from "../components/common/AppErrorBoundary.tsx";
import ToastNotification from "../components/common/ToastNotification.tsx";
import navItems from "../data/navigation.ts";
import { WorkspaceRouter } from "./routes/index.ts";
import { useFinanceWorkspace } from "./state/index.ts";

const AddTransactionModal = lazy(() => import("../features/transactions/AddTransactionModal.tsx"));

function WorkspaceLoading() {
  return <StatePanel kind="loading" compact title="Loading workspace" description="Preparing the records for this area." />;
}

export default function App() {
  const state = useFinanceWorkspace();

  if (!state.authenticated) return <AuthFlow onAuthenticated={state.signIn} />;

  return <>
    <AppLayout
      activeNav={state.activeNav}
      navItems={navItems}
      theme={state.resolvedTheme}
      themePreference={state.themePreference}
      workspaceName={state.familyWorkspace.settings.familyName}
      currentUserName={state.currentMember?.name || state.currentOwner}
      onThemePreferenceChange={state.setThemePreference}
      sidebarCollapsed={state.sidebarCollapsed}
      mobileNavOpen={state.mobileNavOpen}
      onNavigate={state.handleNav}
      onToggleSidebar={() => state.setSidebarCollapsed((value) => !value)}
      onToggleMobileNav={state.setMobileNavOpen}
      onQuickAdd={() => state.setShowModal(true)}
      onLogout={state.signOut}
      canMutate
      notificationCount={state.visibleNotifications.filter((notification) => !notification.read).length}
      announce={state.announce}
    >
      <AppErrorBoundary>
        {state.workspaceStatus === "loading" && <WorkspaceLoading />}
        {state.workspaceStatus === "error" && <StatePanel kind="error" title="Workspace unavailable" description={state.workspaceError} actionLabel="Retry" onAction={state.reloadWorkspace} />}
        {state.workspaceStatus === "ready" && <Suspense fallback={<WorkspaceLoading />}><WorkspaceRouter state={state} /></Suspense>}
      </AppErrorBoundary>
    </AppLayout>

    {state.showModal && <Suspense fallback={null}>
      <AddTransactionModal
        accounts={state.accounts}
        categories={state.activeCategoryOptions}
        initialTransaction={state.editingTransaction}
        onClose={() => { state.setShowModal(false); state.setEditingTransaction(null); }}
        onAdd={state.saveTransaction}
      />
    </Suspense>}

    {state.toast && <ToastNotification message={state.toast} onDismiss={state.dismissToast} />}
  </>;
}
