import type { ReactNode } from "react";
import AccessDeniedState from "./AccessDeniedState.tsx";
import { canAccess, type Permission } from "../../services/accessControl.ts";
import type { UserRole } from "../../types/finance.ts";

type PermissionGuardProps = { role: UserRole; permission: Permission; label: string; children: ReactNode; fallback?: ReactNode };

export default function PermissionGuard({ role, permission, label, children, fallback }: PermissionGuardProps) {
  return canAccess(role, permission) ? <>{children}</> : <>{fallback || <AccessDeniedState label={label} />}</>;
}
