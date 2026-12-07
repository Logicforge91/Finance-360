import { createServer } from "node:http";
import { URL } from "node:url";
import { serviceConfig } from "./config/env.js";
import { MemoryStore } from "./infrastructure/persistence/memoryStore.js";
import { recordAuditEvent } from "./modules/workspaces/audit.service.js";
import { routeApiRequest } from "./routes/apiRouter.js";
import { applyCors } from "./shared/http/cors.js";
import { sendEmpty, sendError, sendJson } from "./shared/http/response.js";

export function createApiServer({ store = new MemoryStore(), config = serviceConfig } = {}) {
  return createServer(async (request, response) => {
    applyCors(response, request.headers.origin, config.allowedOrigins);
    if (request.method === "OPTIONS") return sendEmpty(response);
    try {
      const url = new URL(request.url || "/", "http://localhost");
      const result = await routeApiRequest({ request, url, store, config });
      if (url.pathname.startsWith(config.apiPrefix + "/workspaces/")) {
        const workspaceId = url.pathname.split("/").filter(Boolean)[3];
        recordAuditEvent({ store, workspaceId, actorId: request.authSession?.memberId, method: request.method, pathname: url.pathname, status: result.status });
      }
      if (typeof store.persist === "function" && !["GET", "HEAD"].includes(request.method)) {
        await store.persist();
      }
      return sendJson(response, result.status, result.body);
    } catch (error) {
      if (error.status >= 500 || !error.status) console.error(error);
      return sendError(response, error);
    }
  });
}
