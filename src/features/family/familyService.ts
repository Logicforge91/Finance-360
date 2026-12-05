import type { FamilyAccess, FamilyInvitationDraft, FamilyWorkspace, UserRole } from "../../types/finance.ts";

export function defaultAccessForRole(role: UserRole): FamilyAccess {
  if (role === "Admin") return { viewSharedRecords: true, manageSharedRecords: true, viewReports: true, manageOwnRecords: true };
  if (role === "Member") return { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: true };
  return { viewSharedRecords: true, manageSharedRecords: false, viewReports: true, manageOwnRecords: false };
}

export function createInvitationId() {
  return `invite-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function inviteMember(workspace: FamilyWorkspace, draft: FamilyInvitationDraft, invitedAt = todayKey()) {
  const invitation = { id: createInvitationId(), email: draft.email.trim().toLowerCase(), role: draft.role, access: draft.access, invitedAt, expiresAt: addDays(invitedAt, 7), status: "pending" as const };
  return { ...workspace, invitations: [invitation, ...workspace.invitations.filter((item) => item.email !== invitation.email || item.status === "revoked")] };
}

export function resendInvitation(workspace: FamilyWorkspace, invitationId: string, invitedAt = todayKey()) {
  return { ...workspace, invitations: workspace.invitations.map((invitation) => invitation.id === invitationId ? { ...invitation, invitedAt, expiresAt: addDays(invitedAt, 7), status: "pending" as const } : invitation) };
}

export function revokeInvitation(workspace: FamilyWorkspace, invitationId: string) {
  return { ...workspace, invitations: workspace.invitations.map((invitation) => invitation.id === invitationId ? { ...invitation, status: "revoked" as const } : invitation) };
}

export function updateMemberAccess(workspace: FamilyWorkspace, memberId: string, role: UserRole, access: FamilyAccess) {
  return { ...workspace, members: workspace.members.map((member) => member.id === memberId ? { ...member, role: member.isOwner ? "Admin" : role, access } : member) };
}

export function revokeMember(workspace: FamilyWorkspace, memberId: string) {
  const member = workspace.members.find((item) => item.id === memberId);
  if (!member || !canRemoveMember(workspace, memberId)) return workspace;
  return { ...workspace, members: workspace.members.map((item) => item.id === memberId ? { ...item, status: "revoked" as const, invitationStatus: "revoked" as const } : item) };
}

export function canRemoveMember(workspace: FamilyWorkspace, memberId: string) {
  const member = workspace.members.find((item) => item.id === memberId);
  if (!member) return false;
  const ownerCount = workspace.members.filter((item) => item.status === "active" && item.isOwner).length;
  return !(member.isOwner && ownerCount <= 1);
}

export function updateWorkspaceSettings(workspace: FamilyWorkspace, settings: FamilyWorkspace["settings"]) {
  const nextOwner = workspace.members.find((member) => member.id === settings.ownerId && member.status === "active");
  const ownerId = nextOwner?.id || workspace.settings.ownerId;
  return {
    ...workspace,
    settings: { ...settings, ownerId, familyName: settings.familyName.trim() || workspace.settings.familyName },
    members: workspace.members.map((member) => {
      if (member.id === ownerId) return { ...member, isOwner: true, role: "Admin" as const, access: defaultAccessForRole("Admin") };
      if (member.isOwner) return { ...member, isOwner: false };
      return member;
    }),
  };
}

export function todayKey(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

export function formatInviteDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + days);
  return todayKey(date);
}
