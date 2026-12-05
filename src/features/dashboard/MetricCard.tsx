import React from "react";
import Icon from "../../components/ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";

function MetricCard({ label, value, change, detail, icon, tone, positive = false }) {
  return <div className={cn("metric-card", "metric-" + tone)}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon name={icon} size={16} /></span></div><strong>{value}</strong><div className="metric-bottom"><span className={positive || tone === "teal" ? "positive-text" : "neutral-text"}><Icon name={positive || tone === "teal" ? "arrowUp" : "arrowDown"} size={12} /> {change}</span><small>{detail}</small></div></div>;
}

export default MetricCard;
