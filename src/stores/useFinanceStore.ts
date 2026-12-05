import { useState } from "react";

export function useFinanceStore() {
  const [activeMember, setActiveMember] = useState("Everyone");

  return {
    activeMember,
    setActiveMember,
  };
}
