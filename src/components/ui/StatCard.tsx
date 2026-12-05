import type { ReactNode } from "react";

type StatCardProps = { label: string; value: ReactNode; detail?: ReactNode; icon?: ReactNode; tone?: "default" | "income" | "expense" | "warning"; loading?: boolean };

export default function StatCard({ label, value, detail, icon, tone = "default", loading = false }: StatCardProps) {
  return <article className={`stat-card stat-card-${tone}${loading ? " is-loading" : ""}`} aria-busy={loading}>{icon && <span className="stat-card-icon">{icon}</span>}<span>{label}</span>{loading ? <strong className="stat-card-skeleton" aria-label="Loading" /> : <strong>{value}</strong>}{detail && <small>{detail}</small>}</article>;
}
