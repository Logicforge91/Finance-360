import Icon from "../ui/Icon.tsx";

export type StatePanelKind = "loading" | "empty" | "error" | "network" | "offline" | "unauthorized" | "expired";

type StatePanelProps = {
  kind: StatePanelKind;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  compact?: boolean;
};

const defaults: Record<StatePanelKind, { icon: string; title: string; description: string }> = {
  loading: { icon: "refresh", title: "Loading your workspace", description: "Your authorized records are being prepared." },
  empty: { icon: "receipt", title: "Nothing here yet", description: "Records will appear here once they are added to this workspace." },
  error: { icon: "warning", title: "Something went wrong", description: "We could not load this information. Try again in a moment." },
  network: { icon: "warning", title: "Connection problem", description: "The service could not be reached. Your saved form input is still available." },
  offline: { icon: "warning", title: "You are offline", description: "Changes will stay local until the connection is restored." },
  unauthorized: { icon: "lock", title: "Access unavailable", description: "You do not have permission to view this workspace area." },
  expired: { icon: "clock", title: "Your session expired", description: "Sign in again to continue safely. Unsaved data should be reviewed before leaving this page." },
};

export default function StatePanel({ kind, title, description, actionLabel, onAction, compact = false }: StatePanelProps) {
  const copy = defaults[kind];
  return <section className={`state-panel state-${kind}${compact ? " state-panel-compact" : ""}`} role={kind === "error" || kind === "network" || kind === "unauthorized" || kind === "expired" ? "alert" : kind === "loading" ? "status" : undefined} aria-live="polite"><span className="state-panel-icon"><Icon name={copy.icon} size={compact ? 18 : 22} /></span><div><strong>{title || copy.title}</strong><p>{description || copy.description}</p>{actionLabel && onAction && <button className="outline-button compact" onClick={onAction}>{actionLabel}</button>}</div></section>;
}
