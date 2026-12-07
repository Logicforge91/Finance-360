import { useState } from "react";
import type { UserRole } from "../../types/finance.ts";
import type { ApiSession } from "../../services/api/client.ts";
import { setApiSession } from "../../services/api/client.ts";

const sessionKey = "finance360-session";

function readSession(): ApiSession | null {
  try {
    const value = sessionStorage.getItem(sessionKey);
    if (!value) return null;
    const session = JSON.parse(value) as ApiSession;
    if (!session.userId || !session.memberId || !session.workspaceId || !session.token) return null;
    setApiSession(session);
    return session;
  } catch {
    return null;
  }
}

function persistSession(session: ApiSession | null) {
  try {
    if (session) sessionStorage.setItem(sessionKey, JSON.stringify(session));
    else {
      sessionStorage.removeItem(sessionKey);
      sessionStorage.removeItem("finance360-authenticated");
      sessionStorage.removeItem("finance360-onboarding-draft");
    }
  } catch {
    // Session persistence is best-effort for private browsing environments.
  }
}

export function useSingleUserSession() {
  const [session, setSession] = useState<ApiSession | null>(readSession);
  const authenticated = Boolean(session);

  const signIn = (nextSession: ApiSession) => {
    setApiSession(nextSession);
    persistSession(nextSession);
    setSession(nextSession);
  };

  const signOut = () => {
    setApiSession(null);
    persistSession(null);
    setSession(null);
  };

  return { authenticated, signIn, signOut, session, role: "Admin" as UserRole };
}
