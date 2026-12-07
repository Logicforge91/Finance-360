import Icon from "../ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";

type NavigationItem = { label: string; route: string; path: string; icon: string };

type SidebarProps = {
  activeNav: string;
  navItems: NavigationItem[];
  collapsed: boolean;
  mobileOpen: boolean;
  notificationCount: number;
  workspaceName: string;
  currentUserName: string;
  onNavigate: (label: string) => void;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  announce: (message: string) => void;
};

const navigationGroups = [
  { label: "Overview", routes: ["Dashboard"] },
  { label: "Money", routes: ["Transactions", "Accounts", "Budgets", "Goals", "Debt management", "Investments", "Bills"] },
  { label: "Family planning", routes: ["Family", "Splits", "Annual reports", "Categories", "Notifications"] },
  { label: "Workspace", routes: ["Settings"] },
];

export default function Sidebar({
  activeNav,
  navItems,
  collapsed,
  mobileOpen,
  notificationCount,
  workspaceName,
  currentUserName,
  onNavigate,
  onToggleCollapse,
  onCloseMobile,
  announce,
}: SidebarProps) {
  const initials = currentUserName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "FM";

  const itemsByRoute = new Map(navItems.map((item) => [item.route, item]));
  const navigate = (route: string) => {
    onNavigate(route);
    onCloseMobile();
  };

  return (
    <aside
      className={cn("sidebar", mobileOpen && "sidebar-open", collapsed && "collapsed")}
      aria-label="Finance 360 navigation"
    >
      <div className="sidebar-brand-row">
        <a className="brand-lockup" href="/dashboard" onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate("Dashboard"); }} aria-label="Open dashboard">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
          <span className="brand-copy"><strong>Finance<span>360</span></strong><small>{workspaceName}</small></span>
        </a>
        <button
          className="sidebar-collapse"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleCollapse}
        >
          <Icon name="chevronRight" size={15} />
        </button>
      </div>

      <div className="sidebar-nav-scroll">
        <nav className="main-nav" aria-label="Primary navigation">
          {navigationGroups.map((group) => {
            const groupItems = group.routes.map((route) => itemsByRoute.get(route)).filter(Boolean) as NavigationItem[];
            if (!groupItems.length) return null;
            return (
              <div className="sidebar-nav-group" key={group.label}>
                <div className="sidebar-section-label">{group.label}</div>
                {groupItems.map((item) => (
                  <a
                    href={item.path}
                    key={item.route}
                    className={cn("nav-item", activeNav === item.route && "active")}
                    aria-label={item.label}
                    aria-current={activeNav === item.route ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    onClick={(event) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate(item.route); }}
                  >
                    <Icon name={item.icon} size={18} />
                    <span>{item.label}</span>
                    {item.label === "Notifications" && notificationCount > 0 && <em>{notificationCount > 99 ? "99+" : notificationCount}</em>}
                  </a>
                ))}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button className="nav-item sidebar-help" onClick={() => announce("Help center opened")}>
          <Icon name="help" size={18} />
          <span>Help center</span>
        </button>
        <div className="upgrade-card">
          <div className="upgrade-icon"><Icon name="sparkles" size={16} /></div>
          <strong>Make money feel simple.</strong>
          <p>Keep your family in sync with one calm financial workspace.</p>
          <button onClick={() => announce("Invite link copied")}>Invite family <Icon name="arrowUpRight" size={14} /></button>
        </div>
        <div className="user-row">
          <div className="avatar avatar-small">{initials}</div>
          <div className="user-row-copy"><strong>{currentUserName}</strong><small>Account owner</small></div>
          <Icon name="shield" size={15} />
        </div>
      </div>
    </aside>
  );
}
