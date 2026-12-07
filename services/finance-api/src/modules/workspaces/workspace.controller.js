import { buildSummary, getWorkspaceIdentity, listWorkspaceMembers, updateWorkspaceSettings } from "./workspace.service.js";
import { readJsonBody } from "../../shared/http/body.js";

export function getMe(context) {
  return getWorkspaceIdentity(context);
}

export function getMembers(context) {
  return listWorkspaceMembers(context);
}

export function getSummary(context) {
  return buildSummary(context);
}

export async function patchSettings(context, { request, maxBodyBytes, store }) {
  const value = await readJsonBody(request, maxBodyBytes);
  return { status: 200, body: updateWorkspaceSettings({ ...context, store }, value) };
}
