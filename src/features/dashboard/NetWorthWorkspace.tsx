import Icon from "../../components/ui/Icon.tsx";
import CardHeading from "../../components/ui/CardHeading.tsx";
import PageIntro from "../../components/layout/PageIntro.tsx";
import type { NetWorthBreakdown } from "./netWorthService.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";

type NetWorthWorkspaceProps = {
  announce: (message: string) => void;
  canMutate: boolean;
  summary: NetWorthBreakdown;
};

export default function NetWorthWorkspace({ announce, canMutate, summary }: NetWorthWorkspaceProps) {
  const breakdown = [
    { label: "Cash", value: summary.cash, color: "mint" },
    ...summary.assetsByType.slice(0, 2).map((item) => ({ label: item.type, value: item.value, color: item.type === "Real estate" ? "blue" : "purple" })),
    { label: "Credit cards + loans", value: -summary.totalLiabilities, color: "peach" },
  ];
  const remaining = Math.max(0, 300000 - summary.netWorth);

  return <><PageIntro eyebrow="The big picture" title="Net worth" description="Watch the value of everything your family owns, minus what you owe."><button className="outline-button" onClick={() => announce("Net worth snapshot shared")}><Icon name="arrowUpRight" size={16} /> Share snapshot</button>{canMutate && <button className="primary-button" onClick={() => announce("Add an asset from Investments")}><Icon name="plus" size={17} /> Add asset</button>}</PageIntro><div className="networth-grid"><div className="card networth-total"><div className="metric-top"><span>Current net worth</span><span className="metric-icon"><Icon name="wallet" size={16} /></span></div><strong>{formatCurrency(summary.netWorth)}</strong><div className="networth-change"><span className={summary.netWorth >= 0 ? "positive-text" : "negative-text"}><Icon name={summary.netWorth >= 0 ? "arrowUp" : "arrowDown"} size={12} /> {summary.netWorth >= 0 ? "Positive" : "Needs review"}</span><small>from authorized accounts, assets and liabilities</small></div><NetWorthChart value={summary.netWorth} /></div><div className="card breakdown-card"><CardHeading title="Balance sheet" subtitle="Known values from authorized records" /><div className="breakdown-list">{breakdown.map((item) => <Breakdown key={item.label} label={item.label} value={item.value} color={item.color} />)}</div>{summary.unavailableAssets > 0 && <p className="asset-unavailable"><Icon name="help" size={14} /> {summary.unavailableAssets} asset valuation{summary.unavailableAssets === 1 ? " is" : "s are"} unavailable and excluded from known totals.</p>}<button className="text-button" onClick={() => announce("Open Investments and Debt management to update the balance sheet")}>Manage balance sheet <Icon name="arrowUpRight" size={15} /></button></div></div><section className="card milestones-card"><CardHeading title="Your progress" subtitle="Net worth milestones" /><div className="milestones"><Milestone title="First ₹1 lakh" detail={summary.netWorth >= 100000 ? "Reached" : `${formatCurrency(Math.max(0, 100000 - summary.netWorth))} to go`} state={summary.netWorth >= 100000 ? "done" : "current"} value={summary.netWorth >= 100000 ? undefined : "₹1L"} /><Milestone title="Next milestone" detail={summary.netWorth >= 300000 ? "Reached" : `${formatCurrency(remaining)} to go`} state={summary.netWorth >= 300000 ? "done" : "current"} value={summary.netWorth >= 300000 ? undefined : "₹3L"} /><Milestone title="Long-term goal" detail={summary.netWorth >= 500000 ? "Reached — keep investing steadily" : "Build assets and reduce debt"} state={summary.netWorth >= 500000 ? "done" : "future"} value={summary.netWorth >= 500000 ? undefined : "₹5L"} /></div></section></>;
}

function NetWorthChart({ value }: { value: number }) { return <svg className="networth-chart" viewBox="0 0 740 160" preserveAspectRatio="none" role="img" aria-label={`Known net worth is ${formatCurrency(value)}`}><path d="M0 138 C45 136 67 132 102 124 S151 116 183 118 S224 105 260 100 S302 103 340 86 S380 92 423 76 S470 73 505 61 S556 64 598 46 S645 42 678 27 S713 32 740 12" fill="none" stroke="#4ba997" strokeWidth="3" /></svg>; }
function Breakdown({ label, value, color }: { label: string; value: number; color: string }) { return <div className="breakdown-row"><span className={"breakdown-dot dot-" + color} /><span>{label}</span><strong className={value < 0 ? "negative-text" : ""}>{value < 0 ? "-" : ""}{formatCurrency(Math.abs(value))}</strong><small>{value < 0 ? "Liability" : "Known"}</small></div>; }
function Milestone({ title, detail, state, value }: { title: string; detail: string; state: string; value?: string }) { return <div className={"milestone " + state}><span>{value || <Icon name="check" size={15} />}</span><div><strong>{title}</strong><small>{detail}</small></div></div>; }
