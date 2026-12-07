import { randomUUID } from "node:crypto";
import { HttpError } from "../../shared/errors/httpError.js";

const auditLimit = 250;

export function recordAuditEvent({ store, workspaceId, actorId, method, pathname, status }) {
  const workspace = store.getWorkspace(workspaceId);
  const actor = store.getMember(workspace, actorId);
  if (!workspace || !actor || !["POST", "PATCH", "DELETE"].includes(method) || status >= 400) return;

  const segments = pathname.split("/").filter(Boolean);
  const resourceType = segments[4] || "workspace";
  const resourceId = segments[5] || undefined;
  const action = method === "POST" ? "created" : method === "PATCH" ? "updated" : "removed";
  const resourceLabel = resourceType.replaceAll("-", " ");
  const auditLog = Array.isArray(workspace.auditLog) ? workspace.auditLog : [];

  workspace.auditLog = [
    {
      id: "audit-" + randomUUID(),
      action,
      resourceType,
      resourceId,
      actorId: actor.id,
      actorName: actor.name,
      summary: action[0].toUpperCase() + action.slice(1) + " " + resourceLabel,
      timestamp: new Date().toISOString(),
    },
    ...auditLog,
  ].slice(0, auditLimit);
}

export function getAuditLog({ workspace, member }) {
  if (!member || member.status !== "active" || !member.access.viewReports) throw HttpError.forbidden("You cannot view the workspace audit log");
  return { status: 200, body: { data: (Array.isArray(workspace.auditLog) ? workspace.auditLog : []).slice(0, 100) } };
}
