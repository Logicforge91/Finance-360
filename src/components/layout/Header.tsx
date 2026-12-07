import Icon from "../ui/Icon.tsx";
import type { ThemePreference, UserRole } from "../../types/finance.ts";

type HeaderProps = {
  activeNav: string;
  role: UserRole;
  theme: "light" | "dark";
  themePreference: ThemePreference;
  notificationCount: number;
  canMutate: boolean;
  workspaceName: string;
  currentUserName: string;
  onNavigate: (label: string) => void;
  onToggleMobileNav: (open: boolean) => void;
  onQuickAdd: () => void;
  onThemePreferenceChange: (preference: ThemePreference) => void;
  onRoleChange: (role: UserRole) => void;
  announce: (message: string) => void;
};

export default function Header({ activeNav, role, theme, themePreference, notificationCount, canMutate, workspaceName, currentUserName, onNavigate, onToggleMobileNav, onQuickAdd, onThemePreferenceChange, onRoleChange, announce }: HeaderProps) {
  const themeIcon = themePreference === "dark" ? "moon" : themePreference === "system" ? "settings" : "sun";
  const initials = currentUserName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "FM";

  return <header className="topbar"><button className="mobile-menu" aria-label="Open navigation" onClick={() => onToggleMobileNav(true)}><Icon name="menu" size={21} /></button><button className="workspace-switcher" onClick={() => announce("Workspace switcher opened")}><span className="workspace-avatar">FM</span><span><strong>{workspaceName}</strong><small>Family workspace</small></span><Icon name="chevron" size={14} /></button><div className="breadcrumb"><span>Family workspace</span><Icon name="chevronRight" size={14} /><strong>{activeNav}</strong></div><div className="topbar-actions"><label className="global-search"><Icon name="search" size={17} /><span className="sr-only">Search your family finances</span><input aria-label="Search your family finances" placeholder="Search family finances" onKeyDown={(event) => { if (event.key === "Enter") announce("Search is ready for your transactions"); }} /></label>{canMutate && <button className="quick-add-header" onClick={onQuickAdd}><Icon name="plus" size={16} /> <span>Quick add</span></button>}<label className="theme-switcher" title="Choose theme"><Icon name={themeIcon} size={16} /><span className="sr-only">Theme preference</span><select value={themePreference} onChange={(event) => onThemePreferenceChange(event.target.value as ThemePreference)} aria-label="Theme preference"><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label><button className="icon-button notification-button" aria-label={notificationCount ? `Notifications, ${notificationCount} unread` : "Notifications"} onClick={() => onNavigate("Notifications")}><Icon name="bell" size={19} />{notificationCount > 0 && <i />}</button><div className="topbar-divider" /><label className="role-switcher"><span className="sr-only">Preview role</span><select value={role} onChange={(event) => onRoleChange(event.target.value as UserRole)} aria-label="Preview workspace role"><option>Admin</option><option>Member</option><option>Viewer</option></select></label><button className="topbar-profile" onClick={() => announce("Profile menu opened")}><div className="avatar">{initials}</div><span className="profile-label"><strong>{currentUserName}</strong><small>{role}</small></span><Icon name="chevron" size={14} /></button></div></header>;
}
