import { getHealth } from "../modules/health/health.controller.js";
import { getAccounts, postAccount } from "../modules/accounts/account.controller.js";
import { getMembers, getMe, getSummary } from "../modules/workspaces/workspace.controller.js";
import { getTransactions, postTransaction } from "../modules/transactions/transaction.controller.js";
import { requireWorkspaceContext } from "../modules/workspaces/workspace.service.js";
import { HttpError } from "../shared/errors/httpError.js";

export async function routeApiRequest({ request, url, store, config }) {
  if (request.method === "GET" && url.pathname === `${config.apiPrefix}/health`) return { status: 200, body: getHealth() };
  if (!url.pathname.startsWith(`${config.apiPrefix}/`)) throw HttpError.notFound();

  const segments = url.pathname.slice(config.apiPrefix.length).split("/").filter(Boolean);
  const userId = request.headers["x-user-id"];
  if (segments[0] === "me" && request.method === "GET") {
    const context = requireWorkspaceContext(store, url.searchParams.get("workspaceId") || config.defaultWorkspaceId, userId);
    return { status: 200, body: getMe(context) };
  }

  if (segments[0] !== "workspaces" || !segments[1]) throw HttpError.notFound();
  const context = requireWorkspaceContext(store, segments[1], userId);
  if (segments[2] === "members" && request.method === "GET") return { status: 200, body: getMembers(context) };
  if (segments[2] === "summary" && request.method === "GET") return { status: 200, body: getSummary(context) };
  if (segments[2] === "transactions" && request.method === "GET") return { status: 200, body: getTransactions(context, url.searchParams) };
  if (segments[2] === "transactions" && request.method === "POST") return postTransaction(context, { request, maxBodyBytes: config.maxBodyBytes, store });
  if (segments[2] === "accounts" && request.method === "GET") return { status: 200, body: getAccounts(context) };
  if (segments[2] === "accounts" && request.method === "POST") return postAccount(context, { request, maxBodyBytes: config.maxBodyBytes, store });
  throw HttpError.notFound();
}
