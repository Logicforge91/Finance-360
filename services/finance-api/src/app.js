import { createServer } from "node:http";
import { URL } from "node:url";
import { serviceConfig } from "./config/env.js";
import { MemoryStore } from "./infrastructure/persistence/memoryStore.js";
import { routeApiRequest } from "./routes/apiRouter.js";
import { applyCors } from "./shared/http/cors.js";
import { sendEmpty, sendError, sendJson } from "./shared/http/response.js";

export function createApiServer({ store = new MemoryStore(), config = serviceConfig } = {}) {
  return createServer(async (request, response) => {
    applyCors(response, request.headers.origin, config.allowedOrigins);
    if (request.method === "OPTIONS") return sendEmpty(response);
    try {
      const result = await routeApiRequest({ request, url: new URL(request.url || "/", "http://localhost"), store, config });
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
