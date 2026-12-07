import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { BottomNavigation, Header, Sidebar } from "../components/layout/index.ts";
import StatePanel from "../components/common/StatePanel.tsx";
import { useOnlineStatus } from "../hooks/useOnlineStatus.ts";
import { cn } from "../utils/classNames.ts";
import type { ThemePreference } from "../types/finance.ts";

type AppLayoutProps = {
  children: ReactNode;
  activeNav: string;
  navItems: Array<{ label: string; route: string; path: string; icon: string }>;
  theme: "light" | "dark";
  themePreference: ThemePreference;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  onNavigate: (label: string) => void;
  onToggleSidebar: () => void;
  onToggleMobileNav: (open: boolean) => void;
  onQuickAdd: () => void;
  onLogout: () => void;
  canMutate: boolean;
  notificationCount: number;
  workspaceName: string;
  currentUserName: string;
  onThemePreferenceChange: (preference: ThemePreference) => void;
  announce: (message: string) => void;
};

export default function AppLayout({
  children,
  activeNav,
  navItems,
  theme,
  themePreference,
  sidebarCollapsed,
  mobileNavOpen,
  onNavigate,
  onToggleSidebar,
  onToggleMobileNav,
  onQuickAdd,
  onLogout,
  canMutate,
  notificationCount,
  workspaceName,
  currentUserName,
  onThemePreferenceChange,
  announce,
}: AppLayoutProps) {
  const online = useOnlineStatus();
  const [showOfflineNotice, setShowOfflineNotice] = useState(false);

  useEffect(() => {
    if (!online) setShowOfflineNotice(true);
  }, [online]);

  return (
    <div className={cn("app-shell", theme === "dark" && "theme-dark")}>
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("main-content")?.focus();
        }}
      >
        Skip to content
      </a>

      <Sidebar
        activeNav={activeNav}
        navItems={navItems}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileNavOpen}
        notificationCount={notificationCount}
        workspaceName={workspaceName}
        currentUserName={currentUserName}
        onNavigate={onNavigate}
        onToggleCollapse={onToggleSidebar}
        onCloseMobile={() => onToggleMobileNav(false)}
        announce={announce}
      />

      {mobileNavOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => onToggleMobileNav(false)}
        />
      )}

      <main className="main-content" id="main-content" tabIndex={-1}>
        <Header
          activeNav={activeNav}
          themePreference={themePreference}
          notificationCount={notificationCount}
          canMutate={canMutate}
          workspaceName={workspaceName}
          currentUserName={currentUserName}
          onNavigate={onNavigate}
          onToggleMobileNav={onToggleMobileNav}
          onQuickAdd={onQuickAdd}
          onThemePreferenceChange={onThemePreferenceChange}
          onLogout={onLogout}
          announce={announce}
        />

        <div className="content-wrap">
          {!online && showOfflineNotice && (
            <div className="offline-banner" role="status">
              <StatePanel kind="offline" compact />
              <button
                className="icon-button"
                aria-label="Dismiss offline notice"
                onClick={() => setShowOfflineNotice(false)}
              >
                ×
              </button>
            </div>
          )}
          {children}
        </div>

        <BottomNavigation
          activeNav={activeNav}
          canMutate={canMutate}
          onNavigate={onNavigate}
          onQuickAdd={onQuickAdd}
          onMore={() => onToggleMobileNav(true)}
          announce={announce}
        />
      </main>
    </div>
  );
}
