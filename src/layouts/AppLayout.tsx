import type { ReactNode } from "react";
import Icon from "../components/ui/Icon.tsx";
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
  onToggleTheme,
  onRoleChange,
  announce,
}: AppLayoutProps) {
  return <div className={cn("app-shell", theme === "dark" && "theme-dark", role === "Viewer" && "viewer-mode")}>
    <aside className={cn("sidebar", mobileNavOpen && "sidebar-open", sidebarCollapsed && "collapsed")}>
      <div className="brand-lockup"><div className="brand-mark"><span /><span /><span /></div><div><strong>finance<span>360</span></strong><small>Family finance hub</small></div></div>
      <button className="sidebar-collapse" aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={onToggleSidebar}><Icon name="chevronRight" size={15} /></button>
      <div className="sidebar-section-label">Workspace</div>
      <nav className="main-nav" aria-label="Primary navigation">{navItems.map((item) => <button key={item.label} className={cn("nav-item", activeNav === item.route && "active")} onClick={() => onNavigate(item.route)}><Icon name={item.icon} size={18} /><span>{item.label}</span>{item.label === "Transactions" && <em>12</em>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-section-label">Your space</div><button className="nav-item" onClick={() => announce("Help center opened")}><Icon name="help" size={18} /><span>Help center</span></button><div className="upgrade-card"><div className="upgrade-icon"><Icon name="sparkles" size={16} /></div><strong>Make money feel simple.</strong><p>Invite your family and stay in sync.</p><button onClick={() => announce("Invite link copied")}>Invite family <Icon name="arrowUpRight" size={14} /></button></div><div className="user-row"><div className="avatar avatar-small">AM</div><div><strong>Alex Morgan</strong><small>{role} workspace role</small></div><Icon name="more" size={17} /></div></div>
    </aside>
    {mobileNavOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => onToggleMobileNav(false)} />}
    <main className="main-content">
      <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => onToggleMobileNav(true)}><Icon name="menu" size={21} /></button><button className="workspace-switcher" onClick={() => announce("Workspace switcher opened")}><span className="workspace-avatar">FM</span><span><strong>Morgan family</strong><small>Personal workspace</small></span><Icon name="chevron" size={14} /></button><div className="breadcrumb"><span>Family workspace</span><Icon name="chevronRight" size={14} /><strong>{activeNav}</strong></div><div className="topbar-actions"><label className="global-search"><Icon name="search" size={17} /><span className="sr-only">Search your family finances</span><input aria-label="Search your family finances" placeholder="Search family finances" onKeyDown={(event) => { if (event.key === "Enter") announce("Search is ready for your transactions"); }} /></label>{canMutate && <button className="quick-add-header" onClick={onQuickAdd}><Icon name="plus" size={16} /> <span>Quick add</span></button>}<button className="icon-button theme-button" aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"} onClick={onToggleTheme}><Icon name={theme === "light" ? "moon" : "sun"} size={18} /></button><button className="icon-button notification-button" aria-label="Notifications" onClick={() => announce("You have 3 new notifications")}><Icon name="bell" size={19} /><i /></button><div className="topbar-divider" /><label className="role-switcher"><span className="sr-only">Preview role</span><select value={role} onChange={(event) => onRoleChange(event.target.value as UserRole)} aria-label="Preview workspace role"><option>Admin</option><option>Member</option><option>Viewer</option></select></label><button className="topbar-profile" onClick={() => announce("Profile menu opened")}><div className="avatar">AM</div><span className="profile-label"><strong>Alex Morgan</strong><small>{role}</small></span><Icon name="chevron" size={14} /></button></div></header>
      <div className="content-wrap">{children}</div>
    </main>
  </div>;
}
