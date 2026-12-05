import type { ReactNode } from "react";
import Icon from "../ui/Icon.tsx";

export default function FilterDrawer({ open, title = "Filters", onClose, onReset, children }: { open: boolean; title?: string; onClose: () => void; onReset?: () => void; children: ReactNode }) {
  if (!open) return null;
  return <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><aside className="filter-drawer" role="dialog" aria-modal="true" aria-labelledby="filter-drawer-title"><div className="drawer-heading"><div><span className="eyebrow">Narrow your view</span><h2 id="filter-drawer-title">{title}</h2></div><button className="close-button" aria-label={`Close ${title}`} onClick={onClose}><Icon name="close" size={18} /></button></div><div className="drawer-body">{children}</div><div className="drawer-actions">{onReset && <button className="text-button" onClick={onReset}>Reset filters</button>}<button className="primary-button" onClick={onClose}>Apply filters</button></div></aside></div>;
}
