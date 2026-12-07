import { getBillOccurrences, todayKey } from "../bills/billService.ts";
import type { Bill, Budget, FinanceNotification, Goal, Loan, NotificationPreference, NotificationType, Transaction, WorkspaceInvitation, WorkspaceMember } from "../../types/finance.ts";
import { canViewRecord } from "../../services/accessControl.ts";

type NotificationGenerationInput = {
  bills: Bill[];
  budgets: Budget[];
  loans: Loan[];
  goals: Goal[];
  transactions: Transaction[];
  members: WorkspaceMember[];
  invitations: WorkspaceInvitation[];
  preferences: NotificationPreference[];
  now?: Date;
};

const defaultPreference: NotificationPreference = { type: "system", inApp: true, email: false, push: false, threshold: 0, reminderDays: 0 };
const notificationTypes: NotificationType[] = ["bill_due", "budget_threshold", "loan_due", "goal_milestone", "family_access", "system"];

export function createDefaultNotificationPreferences(preferences: NotificationPreference[] = []) {
  return notificationTypes.map((type) => preferences.find((preference) => preference.type === type) || { ...defaultPreference, type });
}

export function generateNotifications({ bills, budgets, loans, goals, transactions, members, invitations, preferences, now = new Date() }: NotificationGenerationInput) {
  const today = todayKey(now);
  const from = shiftDateKey(today, -45);
  const to = shiftDateKey(today, 60);
  const generated: FinanceNotification[] = [];

  bills.forEach((bill) => {
    const preference = getPreference(preferences, "bill_due");
    if (!preference.inApp) return;
    getBillOccurrences(bills.filter((candidate) => candidate.id === bill.id), from, to, today)
      .filter((occurrence) => occurrence.status !== "paid" && occurrence.status !== "skipped")
      .filter((occurrence) => occurrence.dueDate <= shiftDateKey(today, Math.max(0, preference.reminderDays)) || occurrence.status === "overdue")
      .forEach((occurrence) => {
        const privateRecord = bill.visibility === "private";
        const context = privateRecord ? privateMessage("bill") : { title: `${occurrence.name} ${occurrence.status === "overdue" ? "is overdue" : "is due soon"}`, message: `${formatAmount(occurrence.amount)} · due ${formatDate(occurrence.dueDate)}.` };
        pushNotification(generated, {
          type: "bill_due",
          title: context.title,
          message: context.message,
          timestamp: `${occurrence.dueDate}T09:00:00`,
          visibility: bill.visibility,
          owner: bill.owner,
          members,
          dedupeKey: `bill_due:${occurrence.id}`,
          relatedRoute: privateRecord ? undefined : "Bills",
          relatedRecordId: privateRecord ? undefined : occurrence.id,
          relatedLabel: privateRecord ? undefined : occurrence.name,
        });
      });
  });

  loans.filter((loan) => loan.status === "active").forEach((loan) => {
    const preference = getPreference(preferences, "loan_due");
    if (!preference.inApp || (loan.dueDate > shiftDateKey(today, Math.max(0, preference.reminderDays)) && loan.dueDate >= today)) return;
    const privateRecord = loan.visibility === "private";
    const context = privateRecord ? privateMessage("loan") : { title: `${loan.loanType} repayment ${loan.dueDate < today ? "is overdue" : "is due soon"}`, message: `${formatAmount(loan.emi)} · due ${formatDate(loan.dueDate)}.` };
    pushNotification(generated, {
      type: "loan_due",
      title: context.title,
      message: context.message,
      timestamp: `${loan.dueDate}T09:00:00`,
      visibility: loan.visibility,
      owner: loan.owner,
      members,
      dedupeKey: `loan_due:${loan.id}:${loan.dueDate}`,
      relatedRoute: privateRecord ? undefined : "Debt management",
      relatedRecordId: privateRecord ? undefined : loan.id,
      relatedLabel: privateRecord ? undefined : loan.lender,
    });
  });

  budgets.forEach((budget) => {
    const history = budget.history?.[0];
    const allocated = history?.allocated ?? budget.allocations.reduce((sum, allocation) => sum + allocation.limit, 0);
    if (!history || allocated <= 0) return;
    const preference = getPreference(preferences, "budget_threshold");
    const utilization = (history.spent / allocated) * 100;
    if (!preference.inApp || utilization < preference.threshold) return;
    const visibility = budget.scope === "Family" ? "shared" : "private";
    const context = visibility === "private" ? privateMessage("budget") : { title: `${budget.name} is ${Math.round(utilization)}% used`, message: `${formatAmount(history.spent)} spent of ${formatAmount(allocated)} planned.` };
    pushNotification(generated, {
      type: "budget_threshold",
      title: context.title,
      message: context.message,
      timestamp: `${periodEndKey(budget.period) || today}T09:00:00`,
      visibility,
      owner: budget.scope,
      members,
      dedupeKey: `budget_threshold:${budget.id}:${budget.period}:${preference.threshold}`,
      relatedRoute: visibility === "private" ? undefined : "Budgets",
      relatedRecordId: visibility === "private" ? undefined : budget.id,
      relatedLabel: visibility === "private" ? undefined : budget.name,
    });
  });

  goals.filter((goal) => !goal.archived && goal.target > 0).forEach((goal) => {
    const preference = getPreference(preferences, "goal_milestone");
    const saved = goal.contributions.reduce((sum, contribution) => sum + (contribution.type === "withdrawal" ? -contribution.amount : contribution.amount), 0);
    const progress = (saved / goal.target) * 100;
    if (!preference.inApp || progress < preference.threshold) return;
    const context = goal.visibility === "private" ? privateMessage("goal") : { title: `${goal.name} reached ${Math.min(100, Math.round(progress))}%`, message: `${formatAmount(Math.max(0, goal.target - saved))} remaining to reach the target.` };
    pushNotification(generated, {
      type: "goal_milestone",
      title: context.title,
      message: context.message,
      timestamp: `${goal.deadline}T09:00:00`,
      visibility: goal.visibility,
      owner: goal.owner,
      members,
      dedupeKey: `goal_milestone:${goal.id}:${preference.threshold}`,
      relatedRoute: goal.visibility === "private" ? undefined : "Goals",
      relatedRecordId: goal.visibility === "private" ? undefined : goal.id,
      relatedLabel: goal.visibility === "private" ? undefined : goal.name,
    });
  });

  const admins = members.filter((member) => member.status === "active" && member.access.manageSharedRecords);
  const hasInvitationAttention = invitations.some((invitation) => invitation.status === "pending" || invitation.status === "expired");
  if (hasInvitationAttention && getPreference(preferences, "family_access").inApp) {
    members.filter((member) => member.status === "active" && member.access.manageSharedRecords).forEach((member) => {
      if (admins.length === 0) return;
      pushNotification(generated, {
        type: "family_access",
        title: "Family access needs attention",
        message: "Review pending or expired invitations in your family workspace.",
        timestamp: `${today}T09:00:00`,
        visibility: "shared",
        owner: "Family",
        members: [member],
        dedupeKey: `family_access:${today}`,
        relatedRoute: "Family",
        relatedLabel: "Family management",
      });
    });
  }

  // The transaction input is intentionally accepted by this generator so future system alerts
  // can use the same permission boundary without creating a second data path.
  void transactions;
  return dedupeNotifications(generated);
}

export function selectAuthorizedNotifications(notifications: FinanceNotification[], member?: WorkspaceMember) {
  if (!member || member.status !== "active") return [];
  return notifications.filter((notification) => notification.audienceMemberIds.includes(member.id));
}

export function getNotificationPreference(preferences: NotificationPreference[], type: NotificationType) {
  return getPreference(preferences, type);
}

function pushNotification(target: FinanceNotification[], input: { type: NotificationType; title: string; message: string; timestamp: string; visibility: "private" | "shared"; owner: string; members: WorkspaceMember[] | WorkspaceMember; dedupeKey: string; relatedRoute?: string; relatedRecordId?: string; relatedLabel?: string }) {
  const audience = getAudience(input.owner, input.visibility, Array.isArray(input.members) ? input.members : [input.members]);
  if (audience.length === 0) return;
  target.push({ id: `notification-${input.dedupeKey}`, type: input.type, title: input.title, message: input.message, timestamp: input.timestamp, read: false, channel: "in_app", relatedRoute: input.relatedRoute, relatedRecordId: input.relatedRecordId, relatedLabel: input.relatedLabel, visibility: input.visibility, audienceMemberIds: audience, dedupeKey: input.dedupeKey });
}

function getAudience(owner: string, visibility: "private" | "shared", members: WorkspaceMember[]) {
  return members.filter((member) => canViewRecord(member, visibility, owner)).map((member) => member.id);
}

function getPreference(preferences: NotificationPreference[], type: NotificationType) {
  return preferences.find((preference) => preference.type === type) || { ...defaultPreference, type };
}

function privateMessage(recordType: string) {
  return { title: "Private reminder", message: `You have a private ${recordType} reminder. Open Finance 360 to review it.` };
}

function dedupeNotifications(notifications: FinanceNotification[]) {
  return [...new Map(notifications.map((notification) => [notification.dedupeKey, notification])).values()].sort((left, right) => right.timestamp.localeCompare(left.timestamp));
}

function formatAmount(amount: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
}

function formatDate(value: string) {
  const date = fromDateKey(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(date);
}

function periodEndKey(period: string) {
  const match = period.match(/^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})$/);
  if (!match) return "";
  const month = new Date(`${match[1]} 1, ${match[2]}`).getMonth();
  return toDateKey(new Date(Number(match[2]), month + 1, 0));
}

function shiftDateKey(value: string, amount: number) {
  const date = fromDateKey(value);
  date.setDate(date.getDate() + amount);
  return toDateKey(date);
}

function fromDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function toDateKey(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
