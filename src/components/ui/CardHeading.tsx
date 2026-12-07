import type { ReactNode } from "react";

function CardHeading({ title, subtitle = "", action = null }: { title: string; subtitle?: string; action?: ReactNode }) {
  return <div className="card-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

export default CardHeading;
