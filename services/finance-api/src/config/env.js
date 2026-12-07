import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const serviceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: process.env.FINANCE_API_ENV_FILE || path.join(serviceRoot, ".env") });

export const serviceConfig = {
  apiPrefix: "/api/v1",
  maxBodyBytes: 1024 * 1024,
  defaultWorkspaceId: process.env.DEFAULT_WORKSPACE_ID || "",
  sessionSecret: process.env.SESSION_SECRET || "finance360-local-development-secret-change-me",
  dataFile: process.env.FINANCE_DATA_FILE || "",
  databaseUrl: process.env.DATABASE_URL || "",
  databasePoolMax: parsePositiveInteger(process.env.DATABASE_POOL_MAX, 10),
  storageProvider: String(process.env.FINANCE_STORAGE || (process.env.DATABASE_URL ? "mysql" : "json")).toLowerCase(),
  allowedOrigins: new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
  ]),
};

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value || "", 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}
