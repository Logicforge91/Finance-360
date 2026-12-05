import type { Bill, BillDraft, BillOccurrence, BillPaymentDraft, BillStatus } from "../../types/finance.ts";

export function createBillId() {
  return `bill-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function todayKey(date = new Date()) {
  return toDateKey(date);
}

export function formatBillDate(value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  const date = fromDateKey(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", options).format(date);
}

export function getBillOccurrences(bills: Bill[], from: string, to: string, today = todayKey()): BillOccurrence[] {
  const rangeStart = fromDateKey(from);
  const rangeEnd = fromDateKey(to);
  if (Number.isNaN(rangeStart.getTime()) || Number.isNaN(rangeEnd.getTime())) return [];

  return bills.flatMap((bill) => generateDates(bill, rangeStart, rangeEnd).map((originalDate) => {
    const record = bill.occurrences.find((item) => item.originalDueDate === originalDate);
    const dueDate = record?.dueDate || originalDate;
    const status = occurrenceStatus(record?.status, dueDate, today);
    return {
      id: record?.id || `${bill.id}-${originalDate}`,
      billId: bill.id,
      name: bill.name,
      amount: record?.amount ?? bill.amount,
      category: bill.category,
      originalDueDate: originalDate,
      dueDate,
      frequency: bill.frequency,
      status,
      account: record?.account || bill.account,
      owner: bill.owner,
      visibility: bill.visibility,
      reminderDays: bill.reminderDays,
      paidDate: record?.paidDate,
      transactionId: record?.transactionId,
      exception: record?.status === "rescheduled" || record?.status === "skipped" ? record.status : undefined,
      notes: record?.notes,
    } satisfies BillOccurrence;
  })).sort((left, right) => left.dueDate.localeCompare(right.dueDate) || left.name.localeCompare(right.name));
}

export function upsertBill(bills: Bill[], draft: BillDraft, existingId?: string) {
  if (existingId) return bills.map((bill) => bill.id === existingId ? { ...bill, ...draft } : bill);
  return [{ ...draft, id: createBillId(), occurrences: [] }, ...bills];
}

export function recordBillPayment(bills: Bill[], occurrence: BillOccurrence, draft: BillPaymentDraft, transactionId: string) {
  return bills.map((bill) => {
    if (bill.id !== occurrence.billId) return bill;
    const current = bill.occurrences.find((item) => item.originalDueDate === occurrence.originalDueDate);
    if (current?.status === "paid" || current?.transactionId) return bill;
    const nextRecord = {
      id: occurrence.id,
      originalDueDate: occurrence.originalDueDate,
      dueDate: occurrence.dueDate,
      status: "paid" as const,
      amount: draft.amount,
      paidDate: draft.paidDate,
      account: draft.account,
      transactionId,
      notes: draft.notes,
    };
    return { ...bill, occurrences: [...bill.occurrences.filter((item) => item.originalDueDate !== occurrence.originalDueDate), nextRecord] };
  });
}

export function rescheduleBillOccurrence(bills: Bill[], occurrence: BillOccurrence, dueDate: string, notes?: string) {
  return updateOccurrenceRecord(bills, occurrence, {
    id: occurrence.id,
    originalDueDate: occurrence.originalDueDate,
    dueDate,
    status: "rescheduled",
    notes: notes || undefined,
  });
}

export function skipBillOccurrence(bills: Bill[], occurrence: BillOccurrence, notes?: string) {
  return updateOccurrenceRecord(bills, occurrence, {
    id: occurrence.id,
    originalDueDate: occurrence.originalDueDate,
    dueDate: occurrence.dueDate,
    status: "skipped",
    notes: notes || undefined,
  });
}

export function billStatusLabel(status: BillStatus) {
  return status === "due" ? "Due today" : status[0].toUpperCase() + status.slice(1);
}

function updateOccurrenceRecord(bills: Bill[], occurrence: BillOccurrence, record: Bill["occurrences"][number]) {
  return bills.map((bill) => {
    if (bill.id !== occurrence.billId) return bill;
    const existing = bill.occurrences.find((item) => item.originalDueDate === occurrence.originalDueDate);
    if (existing?.status === "paid" || existing?.transactionId) return bill;
    return { ...bill, occurrences: [...bill.occurrences.filter((item) => item.originalDueDate !== occurrence.originalDueDate), record] };
  });
}

function generateDates(bill: Bill, rangeStart: Date, rangeEnd: Date) {
  const firstDate = maxDate(fromDateKey(bill.startDate), fromDateKey(bill.dueDate));
  const endDate = bill.endDate ? fromDateKey(bill.endDate) : undefined;
  if (Number.isNaN(firstDate.getTime()) || (endDate && Number.isNaN(endDate.getTime())) || firstDate > rangeEnd || (endDate && endDate < rangeStart)) return [];

  if (bill.frequency === "one-time") return firstDate >= rangeStart && firstDate <= rangeEnd && (!endDate || firstDate <= endDate) ? [toDateKey(firstDate)] : [];

  const dates: string[] = [];
  let cursor = firstDate;
  let guard = 0;
  while (cursor <= rangeEnd && guard < 1200) {
    if (cursor >= rangeStart && (!endDate || cursor <= endDate)) dates.push(toDateKey(cursor));
    if (endDate && cursor >= endDate) break;
    cursor = nextDate(cursor, bill.frequency);
    guard += 1;
  }
  return dates;
}

function occurrenceStatus(recordStatus: Bill["occurrences"][number]["status"] | undefined, dueDate: string, today: string): BillStatus {
  if (recordStatus === "paid") return "paid";
  if (recordStatus === "skipped") return "skipped";
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "due";
  return "upcoming";
}

function nextDate(date: Date, frequency: Bill["frequency"]) {
  if (frequency === "weekly") return addDays(date, 7);
  if (frequency === "biweekly") return addDays(date, 14);
  if (frequency === "yearly") return addMonths(date, 12);
  if (frequency === "quarterly") return addMonths(date, 3);
  return addMonths(date, 1);
}

function addDays(date: Date, amount: number) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + amount);
  return next;
}

function addMonths(date: Date, amount: number) {
  const day = date.getDate();
  const next = new Date(date.getFullYear(), date.getMonth(), 1);
  next.setMonth(next.getMonth() + amount);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(day, lastDay));
  return next;
}

function fromDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function toDateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function maxDate(left: Date, right: Date) {
  return left > right ? left : right;
}
