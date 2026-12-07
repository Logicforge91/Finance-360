export const serviceConfig = {
  apiPrefix: "/api/v1",
  maxBodyBytes: 1024 * 1024,
  defaultWorkspaceId: "family-morgan",
  allowedOrigins: new Set([
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5175",
    "http://127.0.0.1:5175",
  ]),
};
