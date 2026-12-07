export type ApiSession = {
  userId: string;
  memberId: string;
  workspaceId: string;
  token: string;
};

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const runtimeEnv = (import.meta as any).env || {};
const apiBaseUrl = String(runtimeEnv.VITE_API_URL || "http://localhost:4010/api/v1").replace(/\/$/, "");

let activeSession: ApiSession | null = null;

export function setApiSession(session: ApiSession | null) {
  activeSession = session;
}

export async function apiRequest<T>(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (activeSession?.token) headers.set("Authorization", `Bearer ${activeSession.token}`);

  const controller = init.signal ? undefined : new AbortController();
  const timeout = controller ? globalThis.setTimeout(() => controller.abort(), 12_000) : undefined;
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers, signal: init.signal || controller?.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError("The request timed out. Check the service and try again.", 0, "timeout");
    }
    throw new ApiError("The finance service is unavailable. Check your connection and try again.", 0, "network_error");
  } finally {
    if (timeout) globalThis.clearTimeout(timeout);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(payload?.error?.message || "The request could not be completed.", response.status, payload?.error?.code);
  return payload as T;
}
