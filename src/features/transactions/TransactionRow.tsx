import React from "react";
import Icon from "../../components/ui/Icon.tsx";
import { cn } from "../../utils/classNames.ts";

function TransactionRow({ transaction }) {
  return <div className="transaction-row"><div className="transaction-name"><span className={cn("transaction-icon", "icon-" + transaction.color)}><Icon name={transaction.icon} size={16} /></span><div><strong>{transaction.merchant}</strong><small>{transaction.category}</small></div></div><span className="table-category">{transaction.category}</span><span className="table-date">{transaction.date}</span><strong className={cn("table-amount", transaction.type === "income" && "income-amount")}>{transaction.amount}</strong><button className="more-button" aria-label={"More options for " + transaction.merchant}><Icon name="more" size={17} /></button></div>;
}

export default TransactionRow;
