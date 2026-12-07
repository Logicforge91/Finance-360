export const serviceConfig = {
  apiPrefix: "/api/v1",
  maxBodyBytes: 1024 * 1024,
  defaultWorkspaceId: "family-morgan",
  dataFile: process.env.FINANCE_DATA_FILE || "",
  databaseUrl: process.env.DATABASE_URL || "",
  databasePoolMax: parsePositiveInteger(process.env.DATABASE_POOL_MAX, 10),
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
