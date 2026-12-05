import { useMemo, useState } from "react";
import CardHeading from "../../components/ui/CardHeading.tsx";
import Icon from "../../components/ui/Icon.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import type { FinanceNotification, NotificationPreference, NotificationType } from "../../types/finance.ts";
import { cn } from "../../utils/classNames.ts";

type NotificationsWorkspaceProps = {
  notifications: FinanceNotification[];
  preferences: NotificationPreference[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onUpdatePreference: (preference: NotificationPreference) => void;
  onOpenRelated: (notification: FinanceNotification) => void;
  announce: (message: string) => void;
};

type NotificationFilter = "all" | "unread";
type TypeFilter = "all" | NotificationType;

const typeLabels: Record<NotificationType, string> = {
  bill_due: "Bills",
  budget_threshold: "Budgets",
  loan_due: "Loans",
  goal_milestone: "Goals",
  family_access: "Family access",
  system: "System",
};

const typeDescriptions: Record<NotificationType, string> = {
  bill_due: "Upcoming, due and overdue recurring bills",
  budget_threshold: "Budget utilization threshold alerts",
  loan_due: "Loan and EMI due-date reminders",
  goal_milestone: "Savings goal progress milestones",
  family_access: "Membership and invitation updates",
  system: "Important Finance 360 notices",
};

export default function NotificationsWorkspace({ notifications, preferences, onMarkRead, onMarkAllRead, onUpdatePreference, onOpenRelated, announce }: NotificationsWorkspaceProps) {
  const [view, setView] = useState<"inbox" | "preferences">("inbox");
  const [filter, setFilter] = useState<NotificationFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const unreadCount = notifications.filter((notification) => !notification.read).length;
  const visibleNotifications = useMemo(() => notifications.filter((notification) => (filter === "all" || !notification.read) && (typeFilter === "all" || notification.type === typeFilter)), [filter, notifications, typeFilter]);

  return <>
    <PageIntro eyebrow="Stay informed" title="Notifications" description="Relevant reminders for the records and workspace access available to you.">
      {view === "inbox" && unreadCount > 0 && <button className="outline-button" onClick={() => { onMarkAllRead(); announce("All notifications marked as read"); }}><Icon name="check" size={15} /> Mark all read</button>}
      <button className={cn("primary-button", view === "preferences" && "notification-secondary-action")} onClick={() => setView(view === "inbox" ? "preferences" : "inbox")}><Icon name={view === "inbox" ? "settings" : "bell"} size={16} /> {view === "inbox" ? "Preferences" : "Back to inbox"}</button>
    </PageIntro>

    <div className="notification-stats" aria-label="Notification summary"><div><span>Unread</span><strong>{unreadCount}</strong><small>Needs your attention</small></div><div><span>Inbox</span><strong>{notifications.length}</strong><small>Authorized alerts</small></div><div><span>In-app</span><strong>On</strong><small>Private by default</small></div><div><span>Channels</span><strong>3</strong><small>In-app · email · push</small></div></div>

    {view === "inbox" ? <section className="card notifications-inbox-card"><div className="notifications-card-heading"><CardHeading title="Inbox" subtitle="Alerts are generated once per record and reminder window to avoid duplicates." /><div className="notification-view-tabs" role="tablist" aria-label="Notification read state"><button role="tab" aria-selected={filter === "all"} className={cn(filter === "all" && "selected")} onClick={() => setFilter("all")}>All <span>{notifications.length}</span></button><button role="tab" aria-selected={filter === "unread"} className={cn(filter === "unread" && "selected")} onClick={() => setFilter("unread")}>Unread <span>{unreadCount}</span></button></div></div><div className="notifications-toolbar"><label className="transaction-form-field notification-filter-field">Alert type<div className="select-wrap"><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as TypeFilter)}><option value="all">All alert types</option>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><Icon name="chevron" size={14} /></div></label><div className="notification-privacy-note"><Icon name="shield" size={14} /><span>Private records use generic text and never expose details on the lock screen.</span></div></div>{visibleNotifications.length ? <div className="notification-list" role="list">{visibleNotifications.map((notification) => <NotificationRow key={notification.id} notification={notification} onMarkRead={onMarkRead} onOpenRelated={onOpenRelated} />)}</div> : <div className="empty-state notifications-empty"><Icon name="bell" size={22} /><strong>{filter === "unread" ? "You are all caught up" : "No notifications match"}</strong><span>{filter === "unread" ? "New authorized alerts will appear here." : "Try a different alert type filter."}</span></div>}</section> : <NotificationPreferences preferences={preferences} onUpdatePreference={onUpdatePreference} announce={announce} />}
  </>;
}

function NotificationRow({ notification, onMarkRead, onOpenRelated }: { notification: FinanceNotification; onMarkRead: (id: string) => void; onOpenRelated: (notification: FinanceNotification) => void }) {
  const icon = notification.type === "bill_due" ? "calendar" : notification.type === "loan_due" ? "card" : notification.type === "budget_threshold" ? "chart" : notification.type === "goal_milestone" ? "sparkles" : notification.type === "family_access" ? "users" : "bell";
  return <article className={cn("notification-row", !notification.read && "unread")} role="listitem"><span className={cn("notification-row-icon", notification.type)}><Icon name={icon} size={17} /></span><div className="notification-row-copy"><div className="notification-row-meta"><span>{typeLabels[notification.type]}</span><time dateTime={notification.timestamp}>{formatNotificationTime(notification.timestamp)}</time>{!notification.read && <b>Unread</b>}</div><strong>{notification.title}</strong><p>{notification.message}</p>{notification.relatedRoute ? <button className="notification-related-link" onClick={() => onOpenRelated(notification)}>View {notification.relatedLabel || "related record"} <Icon name="arrowUpRight" size={13} /></button> : <span className="notification-private-label"><Icon name="lock" size={12} /> Private details hidden</span>}</div><div className="notification-row-action">{!notification.read && <button className="icon-button" aria-label={`Mark ${notification.title} as read`} onClick={() => onMarkRead(notification.id)}><Icon name="check" size={16} /></button>}</div></article>;
}

function NotificationPreferences({ preferences, onUpdatePreference, announce }: { preferences: NotificationPreference[]; onUpdatePreference: (preference: NotificationPreference) => void; announce: (message: string) => void }) {
  return <section className="card notification-preferences-card"><div className="notifications-card-heading"><CardHeading title="Notification preferences" subtitle="Choose where each alert type can reach you. Email and push delivery depend on account support." /><span className="preference-status"><Icon name="shield" size={13} /> Workspace access applied</span></div><div className="notification-preference-list">{preferences.map((preference) => <PreferenceRow key={preference.type} preference={preference} onUpdate={(next) => { onUpdatePreference(next); announce(`${typeLabels[next.type]} preferences updated`); }} />)}</div><div className="notification-lock-screen-note"><Icon name="lock" size={15} /><div><strong>Lock-screen privacy</strong><span>Notifications for private records use generic wording. Related links are only shown after the record passes the current workspace access check.</span></div></div></section>;
}

function PreferenceRow({ preference, onUpdate }: { preference: NotificationPreference; onUpdate: (preference: NotificationPreference) => void }) {
  const updateChannel = (channel: "inApp" | "email" | "push", value: boolean) => onUpdate({ ...preference, [channel]: value });
  return <article className="notification-preference-row"><div className="notification-preference-copy"><span className={cn("notification-row-icon", preference.type)}><Icon name={preference.type === "bill_due" ? "calendar" : preference.type === "loan_due" ? "card" : preference.type === "budget_threshold" ? "chart" : preference.type === "goal_milestone" ? "sparkles" : preference.type === "family_access" ? "users" : "bell"} size={16} /></span><div><strong>{typeLabels[preference.type]}</strong><p>{typeDescriptions[preference.type]}</p></div></div><div className="notification-preference-controls"><label className="notification-switch"><input type="checkbox" checked={preference.inApp} onChange={(event) => updateChannel("inApp", event.target.checked)} /><span>In-app</span></label><label className="notification-switch"><input type="checkbox" checked={preference.email} onChange={(event) => updateChannel("email", event.target.checked)} /><span>Email</span></label><label className="notification-switch"><input type="checkbox" checked={preference.push} onChange={(event) => updateChannel("push", event.target.checked)} /><span>Push</span></label></div>{(preference.type === "budget_threshold" || preference.type === "goal_milestone") && <label className="notification-number-field">Threshold<input type="number" min="1" max="100" value={preference.threshold} onChange={(event) => onUpdate({ ...preference, threshold: Math.min(100, Math.max(1, Number(event.target.value) || 1)) })} /><span>%</span></label>}{(preference.type === "bill_due" || preference.type === "loan_due") && <label className="notification-number-field">Reminder<input type="number" min="0" max="60" value={preference.reminderDays} onChange={(event) => onUpdate({ ...preference, reminderDays: Math.min(60, Math.max(0, Number(event.target.value) || 0)) })} /><span>days before</span></label>}</article>;
}

function formatNotificationTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}
