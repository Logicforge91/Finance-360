import { navItems } from "../../data/navigationData.ts";

export type WorkspaceNavigationItem = (typeof navItems)[number];

const dashboardPath = "/dashboard";

export function getWorkspacePath(label: string) {
  return navItems.find((item) => item.route === label)?.path || dashboardPath;
}

export function getWorkspaceLabel(pathname: string) {
  const normalizedPath = normalizePath(pathname);
  if (normalizedPath === "/" || normalizedPath === "/app") return "Dashboard";
  return navItems.find((item) => item.path === normalizedPath)?.route || null;
}

export function ensureWorkspacePath(pathname: string) {
  const normalizedPath = normalizePath(pathname);
  if (normalizedPath === "/" || normalizedPath === "/app") return dashboardPath;
  return navItems.some((item) => item.path === normalizedPath) ? normalizedPath : dashboardPath;
}

function normalizePath(pathname: string) {
  const withoutTrailingSlash = pathname.replace(/\/+$/, "");
  return withoutTrailingSlash || "/";
}
