import Icon from "../ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";

type BottomNavigationProps = { activeNav: string; canMutate: boolean; onNavigate: (label: string) => void; onQuickAdd: () => void; onMore: () => void; announce: (message: string) => void };

export default function BottomNavigation({ activeNav, canMutate, onNavigate, onQuickAdd, onMore, announce }: BottomNavigationProps) {
  const items = [{ label: "Home", route: "Dashboard", icon: "grid" }, { label: "Activity", route: "Transactions", icon: "receipt" }, { label: "Add", route: "Add", icon: "plus" }, { label: "Budget", route: "Budgets", icon: "chart" }, { label: "More", route: "More", icon: "more" }];
  return <nav className="bottom-navigation" aria-label="Mobile navigation">{items.map((item) => <button key={item.label} className={cn("bottom-nav-item", activeNav === item.route && "active", item.route === "Add" && "bottom-nav-add")} aria-current={activeNav === item.route ? "page" : undefined} onClick={() => { if (item.route === "Add") { if (canMutate) onQuickAdd(); else announce("Viewer access is read-only"); } else if (item.route === "More") onMore(); else onNavigate(item.route); }}><span><Icon name={item.icon} size={item.route === "Add" ? 20 : 18} /></span><small>{item.label}</small></button>)}</nav>;
}
