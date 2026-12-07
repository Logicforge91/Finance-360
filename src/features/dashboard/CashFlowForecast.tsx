import CardHeading from "../../components/ui/CardHeading.tsx";
import Icon from "../../components/ui/Icon.tsx";
import type { CashFlowForecast as Forecast } from "./forecastService.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import { cn } from "../../utils/classNames.ts";

export default function CashFlowForecast({ forecast }: { forecast: Forecast }) {
  const obligations = forecast.expectedExpenses + forecast.scheduledBills + forecast.scheduledDebt;
  const scale = Math.max(forecast.expectedIncome, obligations, 1);
  return <section className="card forecast-card" aria-label="30 day cash flow forecast">
    <CardHeading title="30-day cash-flow forecast" subtitle="A planning estimate based on authorized history and scheduled obligations." action={<span className={cn("forecast-confidence", forecast.confidence.toLowerCase())}><Icon name="sparkles" size={13} /> {forecast.confidence} confidence</span>} />
    <div className="forecast-grid">
      <div><span>Expected inflow</span><strong className="income-amount">+{formatCurrency(forecast.expectedIncome)}</strong><small>Based on the last 90 days</small></div>
      <div><span>Scheduled outflow</span><strong className="negative-text">-{formatCurrency(obligations)}</strong><small>Spend, bills and EMI</small></div>
      <div><span>Projected balance</span><strong className={forecast.projectedBalance >= 0 ? "income-amount" : "negative-text"}>{formatCurrency(forecast.projectedBalance)}</strong><small>Current balance plus forecast</small></div>
    </div>
    <div className="forecast-breakdown" aria-label="Forecast outflow breakdown">
      <div className="forecast-bar-track"><i className="forecast-bar-income" style={{ width: Math.min(100, forecast.expectedIncome / scale * 100) + "%" }} /><i className="forecast-bar-obligation" style={{ width: Math.min(100, obligations / scale * 100) + "%" }} /></div>
      <div className="forecast-legend"><span><i className="legend-income" /> Expected income</span><span><i className="legend-expense" /> Outflow</span><span>Bills {formatCurrency(forecast.scheduledBills)} · EMI {formatCurrency(forecast.scheduledDebt)}</span></div>
    </div>
  </section>;
}
