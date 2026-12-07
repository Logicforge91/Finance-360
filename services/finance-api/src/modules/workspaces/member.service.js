import { randomUUID } from "node:crypto";
import { HttpError } from "../../shared/errors/httpError.js";
import { readJsonBody } from "../../shared/http/body.js";
import { defaultAccessForRole } from "./memberDefaults.js";

const roles = new Set(["Admin", "Member", "Viewer"]);

export async function inviteMember({ request, workspace, member, store, maxBodyBytes }) {
  requireAdmin(member);
  const value = await readJsonBody(request, maxBodyBytes);
  const email = String(value.email || "").trim().toLowerCase();
  const role = roles.has(value.role) ? value.role : "Member";
  if (!/^\S+@\S+\.\S+$/.test(email)) throw HttpError.unprocessable("A valid invitation email is required");
  if (workspace.members.some((candidate) => candidate.email === email && candidate.status === "active")) throw HttpError.conflict("This email already has workspace access");
  if ((workspace.invitations || []).some((invitation) => invitation.email === email && invitation.status === "pending")) throw HttpError.conflict("This email already has a pending invitation");
  const invitedAt = dateKey();
  const invitation = {
    id: `invite-${randomUUID()}`,
    email,
    role,
    access: normalizeAccess(value.access, role),
    invitedAt,
    expiresAt: addDays(invitedAt, 7),
    status: "pending",
  };
  workspace.invitations = [invitation, ...(workspace.invitations || [])];
  store?.touch?.(workspace);
  return { status: 201, body: { data: presentInvitation(invitation) } };
}

export async function updateInvitation({ request, workspace, member, store, maxBodyBytes }, invitationId) {
  requireAdmin(member);
  const value = await readJsonBody(request, maxBodyBytes);
  const invitation = (workspace.invitations || []).find((item) => item.id === invitationId);
  if (!invitation) throw HttpError.notFound("Invitation not found");
  if (value.action === "resend") {
    invitation.invitedAt = dateKey();
    invitation.expiresAt = addDays(invitation.invitedAt, 7);
    invitation.status = "pending";
  } else if (value.action === "revoke") {
    invitation.status = "revoked";
  } else {
    throw HttpError.unprocessable("Invitation action is invalid");
  }
  store?.touch?.(workspace);
  return { status: 200, body: { data: presentInvitation(invitation) } };
}

export async function updateMember({ request, workspace, member, store, maxBodyBytes }, memberId) {
  requireAdmin(member);
  const target = workspace.members.find((item) => item.id === memberId);
  if (!target) throw HttpError.notFound("Member not found");
  if (target.status !== "active") throw HttpError.conflict("Revoked membership cannot be edited");
  if (target.isOwner) throw HttpError.conflict("Workspace owner permissions are managed through workspace settings");
  const value = await readJsonBody(request, maxBodyBytes);
  const role = roles.has(value.role) ? value.role : target.role;
  target.role = role;
  target.access = normalizeAccess(value.access, role);
  store?.touch?.(workspace);
  return { status: 200, body: { data: presentMember(target) } };
}

export function revokeMember({ workspace, member, store }, memberId) {
  requireAdmin(member);
  const target = workspace.members.find((item) => item.id === memberId);
  if (!target) throw HttpError.notFound("Member not found");
  if (target.isOwner && workspace.members.filter((item) => item.isOwner && item.status === "active").length <= 1) throw HttpError.conflict("The last workspace owner cannot be removed");
  target.status = "revoked";
  target.access = { viewSharedRecords: false, manageSharedRecords: false, viewReports: false, manageOwnRecords: false };
  store?.touch?.(workspace);
  return { status: 200, body: { data: presentMember(target) } };
}

function requireAdmin(member) {
  if (!member || member.status !== "active" || member.role !== "Admin") throw HttpError.forbidden("Only workspace administrators can manage membership");
}

function normalizeAccess(access, role) {
  const defaults = defaultAccessForRole(role);
  return Object.fromEntries(Object.keys(defaults).map((key) => [key, access?.[key] === undefined ? defaults[key] : Boolean(access[key])]))
    ;
}

function presentInvitation(invitation) {
  return { ...invitation, access: { ...invitation.access } };
}

function presentMember(member) {
  return { id: member.id, name: member.name, email: member.email, role: member.role, status: member.status, isOwner: Boolean(member.isOwner), access: member.access };
}

function dateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function addDays(value, days) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return dateKey(date);
}
