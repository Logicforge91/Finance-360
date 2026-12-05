import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { BottomNavigation, Header, Sidebar } from "../components/layout/index.ts";
import StatePanel from "../components/common/StatePanel.tsx";
import { useOnlineStatus } from "../hooks/useOnlineStatus.ts";
import { cn } from "../utils/classNames.ts";
import type { UserRole } from "../types/finance.ts";

type AppLayoutProps = {
  children: ReactNode;
  activeNav: string;
  navItems: Array<{ label: string; route: string; icon: string }>;
  role: UserRole;
  theme: "light" | "dark";
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  onNavigate: (label: string) => void;
  onToggleSidebar: () => void;
  onToggleMobileNav: (open: boolean) => void;
  onQuickAdd: () => void;
  canMutate: boolean;
  notificationCount: number;
  onToggleTheme: () => void;
  onRoleChange: (role: UserRole) => void;
  announce: (message: string) => void;
};

export default function AppLayout({
  children,
  activeNav,
  navItems,
  role,
  theme,
  sidebarCollapsed,
  mobileNavOpen,
  onNavigate,
  onToggleSidebar,
  onToggleMobileNav,
  onQuickAdd,
  canMutate,
  notificationCount,
  onToggleTheme,
  onRoleChange,
  announce,
}: AppLayoutProps) {
  const online = useOnlineStatus();
  const [showOfflineNotice, setShowOfflineNotice] = useState(false);
  useEffect(() => { if (!online) setShowOfflineNotice(true); }, [online]);
  return <div className={cn("app-shell", theme === "dark" && "theme-dark", role === "Viewer" && "viewer-mode")}>
    <Sidebar activeNav={activeNav} navItems={navItems} role={role} collapsed={sidebarCollapsed} mobileOpen={mobileNavOpen} notificationCount={notificationCount} onNavigate={onNavigate} onToggleCollapse={onToggleSidebar} onCloseMobile={() => onToggleMobileNav(false)} announce={announce} />
    {mobileNavOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => onToggleMobileNav(false)} />}
    <main className="main-content"><Header activeNav={activeNav} role={role} theme={theme} notificationCount={notificationCount} canMutate={canMutate} onNavigate={onNavigate} onToggleMobileNav={onToggleMobileNav} onQuickAdd={onQuickAdd} onToggleTheme={onToggleTheme} onRoleChange={onRoleChange} announce={announce} /><div className="content-wrap">{!online && showOfflineNotice && <div className="offline-banner"><StatePanel kind="offline" compact /><button className="icon-button" aria-label="Dismiss offline notice" onClick={() => setShowOfflineNotice(false)}>×</button></div>}{children}</div><BottomNavigation activeNav={activeNav} canMutate={canMutate} onNavigate={onNavigate} onQuickAdd={onQuickAdd} onMore={() => onToggleMobileNav(true)} announce={announce} /></main>
  </div>;
}
