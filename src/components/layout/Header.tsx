import { useEffect, useRef, useState } from "react";
import Icon from "../ui/Icon.tsx";
import type { ThemePreference } from "../../types/finance.ts";
import { useConfirm } from "../common/ConfirmationProvider.tsx";

type HeaderProps = {
  activeNav: string;
  themePreference: ThemePreference;
  notificationCount: number;
  canMutate: boolean;
  workspaceName: string;
  currentUserName: string;
  onNavigate: (label: string) => void;
  onToggleMobileNav: (open: boolean) => void;
  onQuickAdd: () => void;
  onThemePreferenceChange: (preference: ThemePreference) => void;
  onLogout: () => void;
  announce: (message: string) => void;
};

export default function Header({
  activeNav,
  themePreference,
  notificationCount,
  canMutate,
  workspaceName,
  currentUserName,
  onNavigate,
  onToggleMobileNav,
  onQuickAdd,
  onThemePreferenceChange,
  onLogout,
  announce,
}: HeaderProps) {
  const confirmAction = useConfirm();
  const [profileOpen, setProfileOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const workspaceMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const themeIcon = themePreference === "dark" ? "moon" : themePreference === "system" ? "settings" : "sun";
  const initials = currentUserName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "FM";

  useEffect(() => {
    if (!profileOpen && !workspaceOpen) return undefined;

    const closeMenus = (event: PointerEvent) => {
      const target = event.target as Node;
      if (workspaceOpen && workspaceMenuRef.current && !workspaceMenuRef.current.contains(target)) setWorkspaceOpen(false);
      if (profileOpen && profileMenuRef.current && !profileMenuRef.current.contains(target)) setProfileOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setWorkspaceOpen(false);
      setProfileOpen(false);
    };

    document.addEventListener("pointerdown", closeMenus);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeMenus);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [profileOpen, workspaceOpen]);

  const handleLogout = () => {
    setProfileOpen(false);
    void confirmAction({ title: "Log out of Finance 360?", description: "Your workspace will stay safely stored. You can sign back in whenever you are ready.", confirmLabel: "Log out" }).then((confirmed) => {
      if (!confirmed) return;
      announce("You have been signed out");
      onLogout();
    });
  };

  return (
    <header className="topbar">
      <button className="mobile-menu" aria-label="Open navigation" onClick={() => onToggleMobileNav(true)}>
        <Icon name="menu" size={21} />
      </button>

      <div className="workspace-menu-wrap" ref={workspaceMenuRef}>
        <button
          className="workspace-switcher"
          aria-expanded={workspaceOpen}
          aria-haspopup="menu"
          onClick={() => { setWorkspaceOpen((open) => !open); setProfileOpen(false); }}
        >
          <span className="workspace-avatar">FM</span>
          <span>
            <strong>{workspaceName}</strong>
            <small>Family workspace</small>
          </span>
          <Icon name="chevron" size={14} />
        </button>

        {workspaceOpen && (
          <div className="workspace-menu" role="menu" aria-label="Workspace menu">
            <div className="workspace-menu-heading">
              <small>Current workspace</small>
              <strong>{workspaceName}</strong>
              <span>Single-user owner account</span>
            </div>
            <div className="workspace-current">
              <span className="workspace-current-icon"><Icon name="shield" size={16} /></span>
              <span><strong>Private by default</strong><small>Your financial records stay in this workspace.</small></span>
              <Icon name="check" size={15} />
            </div>
            <button className="workspace-menu-item" role="menuitem" onClick={() => { setWorkspaceOpen(false); onNavigate("Settings"); }}>
              <Icon name="settings" size={16} />
              <span>Workspace settings</span>
              <Icon name="chevronRight" size={15} />
            </button>
          </div>
        )}
      </div>

      <div className="breadcrumb">
        <span>Family workspace</span>
        <Icon name="chevronRight" size={14} />
        <strong>{activeNav}</strong>
      </div>

      <div className="topbar-actions">
        <label className="global-search">
          <Icon name="search" size={17} />
          <span className="sr-only">Search your family finances</span>
          <input
            aria-label="Search your family finances"
            placeholder="Search family finances"
            onKeyDown={(event) => {
              if (event.key === "Enter") announce("Search is ready for your transactions");
            }}
          />
        </label>

        {canMutate && (
          <button className="quick-add-header" onClick={onQuickAdd}>
            <Icon name="plus" size={16} />
            <span>Quick add</span>
          </button>
        )}

        <label className="theme-switcher" title="Choose theme">
          <Icon name={themeIcon} size={16} />
          <span className="sr-only">Theme preference</span>
          <select
            value={themePreference}
            onChange={(event) => onThemePreferenceChange(event.target.value as ThemePreference)}
            aria-label="Theme preference"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
            <option value="system">System</option>
          </select>
        </label>

        <button
          className="icon-button notification-button"
          aria-label={notificationCount ? `Notifications, ${notificationCount} unread` : "Notifications"}
          onClick={() => onNavigate("Notifications")}
        >
          <Icon name="bell" size={19} />
          {notificationCount > 0 && <i />}
        </button>

        <div className="topbar-divider" />

        <div className="profile-menu-wrap" ref={profileMenuRef}>
          <button
            className="topbar-profile"
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            onClick={() => { setProfileOpen((open) => !open); setWorkspaceOpen(false); }}
          >
            <div className="avatar">{initials}</div>
            <span className="profile-label">
              <strong>{currentUserName}</strong>
              <small>Account owner</small>
            </span>
            <Icon name="chevron" size={14} />
          </button>

          {profileOpen && (
            <div className="profile-menu" role="menu" aria-label="Account menu">
              <div className="profile-menu-heading">
                <strong>{currentUserName}</strong>
                <small>Single-user owner account</small>
              </div>
              <button className="profile-menu-item" role="menuitem" onClick={handleLogout}>
                <Icon name="logout" size={16} />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
