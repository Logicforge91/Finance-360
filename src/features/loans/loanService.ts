import type { Loan, LoanDraft, LoanPayment, LoanPaymentDraft } from "../../types/finance.ts";

export function createLoanId() {
  return `loan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createLoanPaymentId() {
  return `loan-payment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loanMetrics(loan: Loan) {
  const paidPrincipal = loan.payments.reduce((total, payment) => total + payment.principal, 0);
  const paidInterest = loan.payments.reduce((total, payment) => total + payment.interest, 0);
  const totalPaid = loan.payments.reduce((total, payment) => total + payment.amount, 0);
  const outstandingPrincipal = Math.max(0, loan.principal - paidPrincipal);
  const monthlyInterest = outstandingPrincipal * (loan.interestRate / 100) / 12;
  const estimatedInterest = Math.min(loan.emi, Math.max(0, monthlyInterest));
  const estimatedPrincipal = Math.max(0, Math.min(outstandingPrincipal, loan.emi - estimatedInterest));
  const progress = loan.principal > 0 ? Math.min(100, (paidPrincipal / loan.principal) * 100) : 0;
  return { paidPrincipal, paidInterest, totalPaid, outstandingPrincipal, progress, estimatedPrincipal, estimatedInterest, isClosed: loan.status === "closed" || outstandingPrincipal <= 0 };
}

export function simulateDebtPayoff(loans: Loan[], extraMonthlyPayment = 0, strategy: "avalanche" | "snowball" = "avalanche") {
  const balances = loans.filter((loan) => loan.status === "active").map((loan) => {
    const metrics = loanMetrics(loan);
    return { balance: metrics.outstandingPrincipal, rate: loan.interestRate, emi: loan.emi };
  }).filter((loan) => loan.balance > 0);
  const extra = Math.max(0, extraMonthlyPayment);
  let months = 0;
  let totalInterest = 0;

  while (balances.some((loan) => loan.balance > 0.01) && months < 600) {
    balances.forEach((loan) => {
      if (loan.balance <= 0) return;
      const interest = loan.balance * loan.rate / 100 / 12;
      loan.balance += interest;
      totalInterest += interest;
      loan.balance = Math.max(0, loan.balance - Math.min(loan.emi, loan.balance));
    });

    let remainingExtra = extra;
    while (remainingExtra > 0.01) {
      const target = [...balances].filter((loan) => loan.balance > 0.01).sort((left, right) => strategy === "avalanche" ? right.rate - left.rate || left.balance - right.balance : left.balance - right.balance || right.rate - left.rate)[0];
      if (!target) break;
      const applied = Math.min(target.balance, remainingExtra);
      target.balance -= applied;
      remainingExtra -= applied;
    }
    months += 1;
  }

  return { months, totalInterest, totalPaid: loans.reduce((total, loan) => total + loanMetrics(loan).outstandingPrincipal, 0) + totalInterest };
}

export function loanDueState(loan: Loan, today = new Date()) {
  const metrics = loanMetrics(loan);
  if (metrics.isClosed) return { label: "Closed", tone: "closed", overdue: false };
  const due = new Date(`${loan.dueDate}T00:00:00`);
  const overdue = !Number.isNaN(due.getTime()) && due.getTime() < today.getTime();
  return overdue ? { label: "Overdue", tone: "overdue", overdue: true } : { label: "Active", tone: "active", overdue: false };
}

export function upsertLoan(loans: Loan[], draft: LoanDraft, existingId?: string) {
  if (existingId) return loans.map((loan) => loan.id === existingId ? { ...loan, ...draft } : loan);
  return [{ ...draft, id: createLoanId(), payments: [] }, ...loans];
}

function nextMonth(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  parsed.setMonth(parsed.getMonth() + 1);
  return parsed.toISOString().slice(0, 10);
}

export function recordLoanPayment(loans: Loan[], loanId: string, draft: LoanPaymentDraft) {
  return loans.map((loan) => {
    if (loan.id !== loanId) return loan;
    const payment: LoanPayment = { ...draft, id: createLoanPaymentId(), estimated: false, corrected: false };
    const updated = { ...loan, payments: [...loan.payments, payment], dueDate: nextMonth(draft.date) };
    return { ...updated, status: loanMetrics(updated).isClosed ? "closed" as const : "active" as const };
  });
}

export function correctLoanPayment(loans: Loan[], loanId: string, paymentId: string, draft: LoanPaymentDraft) {
  return loans.map((loan) => loan.id === loanId
    ? { ...loan, payments: loan.payments.map((payment) => payment.id === paymentId ? { ...payment, ...draft, estimated: false, corrected: true } : payment), status: loanMetrics({ ...loan, payments: loan.payments.map((payment) => payment.id === paymentId ? { ...payment, ...draft, estimated: false, corrected: true } : payment) }).isClosed ? "closed" as const : "active" as const }
    : loan);
}

export function deleteLoan(loans: Loan[], loanId: string) {
  return loans.filter((loan) => loan.id !== loanId);
}
