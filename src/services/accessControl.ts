import type { UserRole } from "../types/finance";

export type Permission = "manage_members" | "manage_shared_records" | "manage_own_records" | "view_reports";

const permissions: Record<UserRole, Permission[]> = {
  Admin: ["manage_members", "manage_shared_records", "manage_own_records", "view_reports"],
  Member: ["manage_own_records", "view_reports"],
  Viewer: ["view_reports"],
};

export function canAccess(role: UserRole, permission: Permission) {
  return permissions[role].includes(permission);
}

// These checks improve the UI experience only. The API must enforce the same policy
// before returning workspace data or accepting mutations.
export const serverEnforcementNotice = "Permissions are checked server-side before data is returned or changed.";
