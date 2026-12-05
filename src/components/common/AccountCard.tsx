import Icon from "../ui/Icon.tsx";
import type { Account } from "../../types/finance.ts";
import { formatCurrency } from "../../utils/formatCurrency.ts";

export default function AccountCard({ account, balance, onOpen }: { account: Account; balance?: number; onOpen?: () => void }) {
  const content = <><span className="account-card-icon"><Icon name={account.type === "credit_card" ? "card" : "wallet"} size={17} /></span><div><strong>{account.name}</strong><small>{account.type.replace("_", " ")} · {account.lastFour ? `•••• ${account.lastFour}` : "Identifier not provided"}</small></div><b>{formatCurrency(balance ?? account.reconciledBalance ?? account.openingBalance)}</b></>;
  return onOpen ? <button className="account-card" onClick={onOpen}>{content}</button> : <article className="account-card">{content}</article>;
}
