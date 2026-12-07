import type { ExpenseSplit, ExpenseSplitDraft, SplitMethod, SplitSettlementDraft, SplitShare } from "../../types/finance.ts";

export function createExpenseSplitId() {
  return `split-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createSplitSettlementId() {
  return `split-settlement-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createExpenseSplit(draft: ExpenseSplitDraft): ExpenseSplit {
  const expense = draft.expense.trim();
  if (!expense) throw new Error("Enter an expense name.");
  if (!Number.isSafeInteger(draft.amountPaise) || draft.amountPaise <= 0) throw new Error("Enter a positive amount.");

  const participantIds = uniqueParticipantIds(draft.participantIds);
  if (participantIds.length < 2) throw new Error("Choose at least two participants.");
  if (!participantIds.includes(draft.payerId)) throw new Error("The payer must be one of the participants.");

  return {
    id: createExpenseSplitId(),
    expense,
    amountPaise: draft.amountPaise,
    date: draft.date,
    payerId: draft.payerId,
    participantIds,
    method: draft.method,
    shares: allocateShares(draft.amountPaise, draft.method, participantIds, draft.allocations),
    visibility: draft.visibility,
    notes: draft.notes?.trim() || undefined,
    settlements: [],
  };
}

export function addExpenseSplit(splits: ExpenseSplit[], draft: ExpenseSplitDraft) {
  return [createExpenseSplit(draft), ...splits];
}

export function recordSplitSettlement(splits: ExpenseSplit[], splitId: string, draft: SplitSettlementDraft) {
  const split = splits.find((item) => item.id === splitId);
  if (!split) throw new Error("This shared expense is no longer available.");
  if (!split.participantIds.includes(draft.fromParticipantId)) throw new Error("The payer must settle with an authorized participant.");
  if (draft.fromParticipantId === split.payerId) throw new Error("The payer does not owe a reimbursement for this split.");
  if (!draft.date) throw new Error("Choose a settlement date.");
  if (!Number.isSafeInteger(draft.amountPaise) || draft.amountPaise <= 0) throw new Error("Enter a positive settlement amount.");

  const outstanding = getParticipantOutstanding(split, draft.fromParticipantId);
  if (draft.amountPaise > outstanding) throw new Error("Settlement cannot exceed this participant's outstanding share.");

  return splits.map((item) => item.id === splitId
    ? { ...item, settlements: [...item.settlements, { ...draft, id: createSplitSettlementId(), toParticipantId: item.payerId }] }
    : item);
}

export function allocateShares(totalPaise: number, method: SplitMethod, participantIds: string[], allocations: ExpenseSplitDraft["allocations"]): SplitShare[] {
  if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) throw new Error("Enter a positive amount.");
  const ids = uniqueParticipantIds(participantIds);
  if (ids.length < 2) throw new Error("Choose at least two participants.");
  const allocationByParticipant = new Map(allocations.map((allocation) => [allocation.participantId, allocation]));
  if (method !== "equal" && (allocations.length !== ids.length || ids.some((id) => !allocationByParticipant.has(id)))) throw new Error("Add an allocation for every participant.");

  if (method === "exact") {
    const shares = ids.map((participantId) => {
      const amountPaise = allocationByParticipant.get(participantId)?.amountPaise;
      if (!Number.isSafeInteger(amountPaise) || amountPaise < 0) throw new Error("Exact shares must use non-negative paise amounts.");
      return { participantId, amountPaise };
    });
    if (sumShares(shares) !== totalPaise) throw new Error("Exact shares must sum to the total amount.");
    return shares;
  }

  if (method === "percentage") {
    const percentages = ids.map((participantId) => {
      const percentageBasisPoints = allocationByParticipant.get(participantId)?.percentageBasisPoints;
      if (!Number.isSafeInteger(percentageBasisPoints) || percentageBasisPoints < 0) throw new Error("Percentages must be non-negative values.");
      return { participantId, percentageBasisPoints };
    });
    if (percentages.reduce((sum, item) => sum + item.percentageBasisPoints, 0) !== 10000) throw new Error("Percentages must add up to 100%.");
    return distributeRemainder(totalPaise, percentages.map((item) => ({ participantId: item.participantId, weight: item.percentageBasisPoints, percentageBasisPoints: item.percentageBasisPoints })));
  }

  return distributeRemainder(totalPaise, ids.map((participantId) => ({ participantId, weight: 1 })));
}

export function getParticipantShare(split: ExpenseSplit, participantId: string) {
  return split.shares.find((share) => share.participantId === participantId)?.amountPaise || 0;
}

export function getParticipantSettled(split: ExpenseSplit, participantId: string) {
  return split.settlements.reduce((total, settlement) => settlement.fromParticipantId === participantId ? total + settlement.amountPaise : total, 0);
}

export function getParticipantOutstanding(split: ExpenseSplit, participantId: string) {
  if (participantId === split.payerId) return 0;
  return Math.max(0, getParticipantShare(split, participantId) - getParticipantSettled(split, participantId));
}

export function getSplitBalance(split: ExpenseSplit, participantId: string) {
  const ownShare = getParticipantShare(split, participantId);
  const base = participantId === split.payerId ? split.amountPaise - ownShare : -ownShare;
  return split.settlements.reduce((balance, settlement) => {
    if (settlement.fromParticipantId === participantId) return balance + settlement.amountPaise;
    if (settlement.toParticipantId === participantId) return balance - settlement.amountPaise;
    return balance;
  }, base);
}

export function getSplitOutstandingTotal(split: ExpenseSplit) {
  return split.participantIds.reduce((total, participantId) => total + getParticipantOutstanding(split, participantId), 0);
}

export function getSplitSettlementStatus(split: ExpenseSplit) {
  const outstanding = getSplitOutstandingTotal(split);
  if (outstanding === 0) return "settled" as const;
  return split.settlements.length ? "partial" as const : "unsettled" as const;
}

export function getVisibleExpenseSplits(splits: ExpenseSplit[], participantId: string) {
  return splits.filter((split) => split.participantIds.includes(participantId));
}

function uniqueParticipantIds(participantIds: string[]) {
  return [...new Set(participantIds)];
}

function sumShares(shares: SplitShare[]) {
  return shares.reduce((sum, share) => sum + share.amountPaise, 0);
}

function distributeRemainder(totalPaise: number, weightedParticipants: Array<{ participantId: string; weight: number; percentageBasisPoints?: number }>): SplitShare[] {
  const weightTotal = weightedParticipants.reduce((sum, participant) => sum + participant.weight, 0);
  const floors = weightedParticipants.map((participant) => {
    const numerator = totalPaise * participant.weight;
    return { ...participant, amountPaise: Math.floor(numerator / weightTotal), remainder: numerator % weightTotal };
  });
  let remainder = totalPaise - floors.reduce((sum, participant) => sum + participant.amountPaise, 0);
  const ranked = [...floors].sort((left, right) => right.remainder - left.remainder || left.participantId.localeCompare(right.participantId));
  for (const participant of ranked) {
    if (remainder <= 0) break;
    participant.amountPaise += 1;
    remainder -= 1;
  }
  const amounts = new Map(floors.map((participant) => [participant.participantId, participant]));
  return weightedParticipants.map((participant) => ({ participantId: participant.participantId, amountPaise: amounts.get(participant.participantId)?.amountPaise || 0, ...(participant.percentageBasisPoints === undefined ? {} : { percentageBasisPoints: participant.percentageBasisPoints }) }));
}
