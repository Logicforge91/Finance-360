import { useMemo } from "react";

export function useFamilySummary(member: string) {
  return useMemo(() => ({
    member,
    label: member === "Everyone" ? "Shared family view" : member + "'s view",
  }), [member]);
}
