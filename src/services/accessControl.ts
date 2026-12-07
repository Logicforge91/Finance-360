import type { UserRole, WorkspaceMember } from "../types/finance";

export type Permission = "manage_members" | "manage_shared_records" | "manage_own_records" | "view_reports";

const permissions: Record<UserRole, Permission[]> = {
  Admin: ["manage_members", "manage_shared_records", "manage_own_records", "view_reports"],
  Member: ["manage_own_records", "view_reports"],
  Viewer: ["view_reports"],
};

export function canAccess(role: UserRole, permission: Permission) {
  return permissions[role].includes(permission);
}

/**
 * UI-side record filtering. The API must apply the same ownership and sharing
 * policy before returning records or accepting mutations.
 */
export function canViewRecord(member: WorkspaceMember | undefined, visibility: "private" | "shared", owner?: string) {
  if (!member || member.status !== "active") return false;
  if (visibility === "shared") return member.access.viewSharedRecords;
  return Boolean(owner && owner === member.name && member.access.manageOwnRecords);
}

// These checks improve the UI experience only. The API must enforce the same policy
// before returning workspace data or accepting mutations.
export const serverEnforcementNotice = "Permissions are checked server-side before data is returned or changed.";
