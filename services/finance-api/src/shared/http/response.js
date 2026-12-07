export function sendJson(response, status, payload) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}

export function sendEmpty(response, status = 204) {
  response.writeHead(status);
  response.end();
}

export function sendError(response, error) {
  const status = error.status || 500;
  const code = error.code || "internal_error";
  const message = status >= 500 ? "An unexpected server error occurred" : error.message;
  sendJson(response, status, { error: { code, message, status } });
}
