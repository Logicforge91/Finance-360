import { canViewRecord, isActiveMember } from "../../domain/access.js";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";

const dataKeys = [
  "categories",
  "budgets",
  "goals",
  "loans",
  "assets",
  "bills",
  "expenseSplits",
  "notificationPreferences",
  "readNotificationIds",
];

export function createEmptyWorkspaceData() {
  return {
    categories: [],
    budgets: [],
    goals: [],
    loans: [],
    assets: [],
    bills: [],
    expenseSplits: [],
    notificationPreferences: [],
    readNotificationIds: [],
  };
}

export function getWorkspaceData({ workspace, member }) {
  if (!isActiveMember(member)) throw HttpError.forbidden("Workspace access denied");
  const data = normalizeWorkspaceData(workspace);
  return {
    data: {
      categories: member.access.viewSharedRecords ? data.categories : [],
      budgets: filterRecords(data.budgets, member),
      goals: filterRecords(data.goals, member),
      loans: filterRecords(data.loans, member),
      assets: filterRecords(data.assets, member),
      bills: filterRecords(data.bills, member),
      expenseSplits: data.expenseSplits.filter((split) => canViewSplit(member, split)),
      notificationPreferences: data.notificationPreferences,
      readNotificationIds: data.readNotificationIds,
    },
  };
}

export async function updateWorkspaceData({ request, workspace, member, store, maxBodyBytes }) {
  if (!isActiveMember(member)) throw HttpError.forbidden("Workspace access denied");
  if (!member.access.manageOwnRecords && !member.access.manageSharedRecords) {
    throw HttpError.forbidden("You cannot update workspace records");
  }

  const value = await readJsonBody(request, maxBodyBytes);
  const incoming = value.data && typeof value.data === "object" ? value.data : value;
  const current = normalizeWorkspaceData(workspace);

  for (const key of dataKeys) {
    if (incoming[key] === undefined) continue;
    if (!Array.isArray(incoming[key])) throw HttpError.unprocessable(`${key} must be an array`);
    if (key === "notificationPreferences" || key === "readNotificationIds") {
      current[key] = structuredClone(incoming[key]);
      continue;
    }
    current[key] = mergeAuthorizedRecords(current[key], incoming[key], member, key);
  }

  workspace.data = current;
  store?.touch?.(workspace);
  return { status: 200, body: getWorkspaceData({ workspace, member }) };
}

function normalizeWorkspaceData(workspace) {
  const existing = workspace.data && typeof workspace.data === "object" ? workspace.data : {};
  const empty = createEmptyWorkspaceData();
  workspace.data = { ...empty, ...existing };
  for (const key of dataKeys) if (!Array.isArray(workspace.data[key])) workspace.data[key] = [];
  return workspace.data;
}

function filterRecords(records, member) {
  return records.filter((record) => {
    if (record.scope && record.scope !== "Family" && record.ownerId && record.ownerId !== member.id) return false;
    return canViewRecord(member, { ...record, ownerId: record.ownerId || member.id, visibility: record.visibility || (record.scope === "Family" ? "shared" : "private") });
  });
}

function canViewSplit(member, split) {
  if (!split.participantIds?.includes(member.id)) return false;
  return split.visibility !== "shared" || member.access.viewSharedRecords;
}

function mergeAuthorizedRecords(currentRecords, incomingRecords, member, key) {
  const nextById = new Map(currentRecords.filter((record) => record?.id).map((record) => [record.id, record]));
  for (const rawRecord of incomingRecords) {
    if (!rawRecord || typeof rawRecord !== "object") continue;
    const record = structuredClone(rawRecord);
    if (!record.id) continue;
    const existing = nextById.get(record.id);
    const ownerId = record.ownerId || existing?.ownerId || member.id;
    const visibility = record.visibility || (record.scope === "Family" ? "shared" : "private");
    const canWrite = visibility === "shared" ? member.access.manageSharedRecords : ownerId === member.id && member.access.manageOwnRecords;
    if (!canWrite) continue;
    record.ownerId = ownerId;
    nextById.set(record.id, record);
  }
  return [...nextById.values()];
}
