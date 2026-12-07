import { getHealth } from "../modules/health/health.controller.js";
import { login, register } from "../modules/auth/auth.controller.js";
import { verifySessionToken } from "../modules/auth/auth.service.js";
import { getAccount, getAccounts, patchAccount, postAccount, postAccountReconciliation } from "../modules/accounts/account.controller.js";
import { getMembers, getMe, getSummary, patchSettings } from "../modules/workspaces/workspace.controller.js";
import { getWorkspaceData, updateWorkspaceData } from "../modules/workspaces/workspaceData.service.js";
import { inviteMember, revokeMember, updateInvitation, updateMember } from "../modules/workspaces/member.service.js";
import { getAuditLog } from "../modules/workspaces/audit.service.js";
import { getTransaction, getTransactions, patchTransaction, postTransaction, removeTransaction } from "../modules/transactions/transaction.controller.js";
import { requireWorkspaceContext } from "../modules/workspaces/workspace.service.js";
import { HttpError } from "../shared/errors/httpError.js";

export async function routeApiRequest({ request, url, store, config }) {
  if (request.method === "GET" && url.pathname === `${config.apiPrefix}/health`) return { status: 200, body: getHealth() };
  if (!url.pathname.startsWith(`${config.apiPrefix}/`)) throw HttpError.notFound();

  if (url.pathname === `${config.apiPrefix}/auth/register` && request.method === "POST") return register({ request, store, maxBodyBytes: config.maxBodyBytes, sessionSecret: config.sessionSecret });
  if (url.pathname === `${config.apiPrefix}/auth/login` && request.method === "POST") return login({ request, store, maxBodyBytes: config.maxBodyBytes, sessionSecret: config.sessionSecret });

  const segments = url.pathname.slice(config.apiPrefix.length).split("/").filter(Boolean);
  const authSession = authenticateRequest(request, config.sessionSecret);
  request.authSession = authSession;
  const userId = authSession.memberId;
  if (segments[0] === "me" && request.method === "GET") {
    const workspaceId = url.searchParams.get("workspaceId") || authSession.workspaceId || config.defaultWorkspaceId;
    assertSessionWorkspace(authSession, workspaceId);
    const context = requireWorkspaceContext(store, workspaceId, userId);
    return { status: 200, body: getMe(context) };
  }

  if (segments[0] !== "workspaces" || !segments[1]) throw HttpError.notFound();
  assertSessionWorkspace(authSession, segments[1]);
  const context = requireWorkspaceContext(store, segments[1], userId);
  if (segments[2] === "settings" && request.method === "PATCH") return patchSettings(context, { request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "members" && request.method === "GET") return { status: 200, body: getMembers(context) };
  if (segments[2] === "members" && segments[3] && request.method === "PATCH") return updateMember({ ...context, request, maxBodyBytes: config.maxBodyBytes, store }, segments[3]);
  if (segments[2] === "members" && segments[3] && request.method === "DELETE") return revokeMember({ ...context, store }, segments[3]);
  if (segments[2] === "invitations" && !segments[3] && request.method === "POST") return inviteMember({ ...context, request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "invitations" && segments[3] && request.method === "PATCH") return updateInvitation({ ...context, request, maxBodyBytes: config.maxBodyBytes, store }, segments[3]);
  if (segments[2] === "audit-log" && !segments[3] && request.method === "GET") return getAuditLog(context);
  if (segments[2] === "data" && !segments[3] && request.method === "GET") return { status: 200, body: getWorkspaceData(context) };
  if (segments[2] === "data" && !segments[3] && request.method === "PATCH") return updateWorkspaceData({ ...context, request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "summary" && request.method === "GET") return { status: 200, body: getSummary(context) };
  if (segments[2] === "transactions" && !segments[3] && request.method === "GET") return { status: 200, body: getTransactions(context, url.searchParams) };
  if (segments[2] === "transactions" && !segments[3] && request.method === "POST") return postTransaction(context, { request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "transactions" && segments[3] && request.method === "GET") return { status: 200, body: getTransaction(context, segments[3]) };
  if (segments[2] === "transactions" && segments[3] && request.method === "PATCH") return patchTransaction(context, segments[3], { request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "transactions" && segments[3] && request.method === "DELETE") return removeTransaction({ ...context, store }, segments[3]);
  if (segments[2] === "accounts" && !segments[3] && request.method === "GET") return { status: 200, body: getAccounts(context, url.searchParams) };
  if (segments[2] === "accounts" && !segments[3] && request.method === "POST") return postAccount(context, { request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "accounts" && segments[3] && segments[4] === "reconcile" && request.method === "POST") return postAccountReconciliation(context, segments[3], { request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "accounts" && segments[3] && request.method === "GET") return getAccount(context, segments[3]);
  if (segments[2] === "accounts" && segments[3] && request.method === "PATCH") return patchAccount(context, segments[3], { request, maxBodyBytes: config.maxBodyBytes, store });
  throw HttpError.notFound();
}

function authenticateRequest(request, secret) {
  const authorization = request.headers.authorization;
  const token = typeof authorization === "string" && authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const session = verifySessionToken(token, secret);
  if (!session) throw HttpError.unauthorized("Your session is invalid or expired");
  return session;
}

function assertSessionWorkspace(session, workspaceId) {
  if (!workspaceId || session.workspaceId !== workspaceId) throw HttpError.forbidden("This session cannot access that workspace");
}
