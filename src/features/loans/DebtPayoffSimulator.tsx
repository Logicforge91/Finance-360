import { useMemo, useState } from "react";
import CardHeading from "../../components/ui/CardHeading.tsx";
import Icon from "../../components/ui/Icon.tsx";
import type { Loan } from "../../types/finance.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";
import { simulateDebtPayoff } from "./loanService.ts";

export default function DebtPayoffSimulator({ loans }: { loans: Loan[] }) {
  const [extraPayment, setExtraPayment] = useState("0");
  const [strategy, setStrategy] = useState<"avalanche" | "snowball">("avalanche");
  const extra = Math.max(0, Number(extraPayment) || 0);
  const baseline = useMemo(() => simulateDebtPayoff(loans), [loans]);
  const scenario = useMemo(() => simulateDebtPayoff(loans, extra, strategy), [loans, extra, strategy]);
  const monthsSaved = Math.max(0, baseline.months - scenario.months);
  const interestSaved = Math.max(0, baseline.totalInterest - scenario.totalInterest);

  return <section className="card debt-simulator-card">
    <CardHeading title="Debt payoff simulator" subtitle="Explore an estimate before changing your repayment plan." action={<span className="estimate-label"><Icon name="clock" size={13} /> Estimate only</span>} />
    <div className="debt-simulator-controls">
      <label className="transaction-form-field">Extra monthly payment<div className="input-prefix"><span>₹</span><input inputMode="decimal" min="0" step="100" value={extraPayment} onChange={(event) => setExtraPayment(event.target.value)} placeholder="0" /></div></label>
      <label className="transaction-form-field">Strategy<div className="select-wrap"><select value={strategy} onChange={(event) => setStrategy(event.target.value as "avalanche" | "snowball")}><option value="avalanche">Avalanche · highest interest first</option><option value="snowball">Snowball · smallest balance first</option></select><Icon name="chevron" size={14} /></div></label>
    </div>
    <div className="debt-simulator-results">
      <div><span>Payoff time</span><strong>{scenario.months} months</strong><small>{monthsSaved ? monthsSaved + " months faster" : "Current plan baseline"}</small></div>
      <div><span>Estimated interest</span><strong>{formatCurrency(scenario.totalInterest)}</strong><small>{interestSaved ? formatCurrency(interestSaved) + " saved" : "No interest reduction yet"}</small></div>
      <div><span>Monthly plan</span><strong>{formatCurrency(extra)}</strong><small>Additional payment</small></div>
    </div>
    <p className="debt-simulator-note"><Icon name="shield" size={14} /> This does not submit payments or change loan records. Confirm terms with your lender before acting.</p>
  </section>;
}
