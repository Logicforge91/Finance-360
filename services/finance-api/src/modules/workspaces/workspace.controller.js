import { buildSummary, getWorkspaceIdentity, listWorkspaceMembers } from "./workspace.service.js";

export function getMe(context) {
  return getWorkspaceIdentity(context);
}

export function getMembers(context) {
  return listWorkspaceMembers(context);
}

export function getSummary(context) {
  return buildSummary(context);
}
