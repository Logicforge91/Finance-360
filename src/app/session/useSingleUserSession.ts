import { useState } from "react";
import type { UserRole } from "../../types/finance.ts";

/**
 * The current product mode is one signed-in workspace owner.
 * Family members still participate in shared records, but they are not
 * alternate client sessions or role previews.
 */
export const singleUserSession = {
  memberId: "member-alex",
  role: "Admin" as UserRole,
} as const;

function readAuthenticationState() {
  try {
    return sessionStorage.getItem("finance360-authenticated") === "true";
  } catch {
    return false;
  }
}

function clearAuthenticationState() {
  try {
    sessionStorage.removeItem("finance360-authenticated");
    sessionStorage.removeItem("finance360-onboarding-draft");
  } catch {
    // Session persistence is best-effort for private browsing environments.
  }
}

export function useSingleUserSession() {
  const [authenticated, setAuthenticated] = useState(readAuthenticationState);

  const signIn = () => {
    try {
      sessionStorage.setItem("finance360-authenticated", "true");
    } catch {
      // Session persistence is best-effort for private browsing environments.
    }
    setAuthenticated(true);
  };

  const signOut = () => {
    clearAuthenticationState();
    setAuthenticated(false);
  };

  return { authenticated, signIn, signOut, session: singleUserSession };
}
