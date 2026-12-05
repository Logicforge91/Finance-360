import type { ReactNode } from "react";
import StatePanel from "../common/StatePanel.tsx";

type ChartContainerProps = { title: string; description?: string; summary: string; children?: ReactNode; loading?: boolean; empty?: boolean; error?: string; className?: string };

export default function ChartContainer({ title, description, summary, children, loading = false, empty = false, error, className = "" }: ChartContainerProps) {
  return <section className={`chart-container ${className}`} aria-label={title}><div className="chart-container-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div><span className="sr-only">Chart summary: {summary}</span></div>{loading ? <StatePanel kind="loading" compact /> : error ? <StatePanel kind="error" compact title="Chart unavailable" description={error} /> : empty ? <StatePanel kind="empty" compact description="There is not enough authorized data for this chart yet." /> : <div className="chart-container-body">{children}</div>}</section>;
}
