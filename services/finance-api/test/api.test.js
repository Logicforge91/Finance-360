import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { createApiServer } from "../src/app.js";
import { serviceConfig } from "../src/config/env.js";
import { createSeedData } from "../src/data/seed.js";
import { createSessionToken } from "../src/modules/auth/auth.service.js";
import { MemoryStore } from "../src/infrastructure/persistence/memoryStore.js";

let server;
let baseUrl;

test.before(async () => {
  server = createApiServer({ store: new MemoryStore(createSeedData()) });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

async function request(path, options = {}) {
  const { userId, token, body, ...init } = options;
  const authToken = token || (userId ? createSessionToken({ userId, memberId: userId, workspaceId: "family-morgan" }, serviceConfig.sessionSecret) : "");
  const response = await fetch(`${baseUrl}${path}`, { headers: { "Content-Type": "application/json", ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) }, ...init, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, body: await response.json() };
}

test("health endpoint is public", async () => {
  const result = await request("/api/v1/health");
  assert.equal(result.status, 200);
  assert.equal(result.body.status, "ok");
});

test("protected endpoints require an active workspace member", async () => {
  assert.equal((await request("/api/v1/workspaces/family-morgan/summary")).status, 401);
  assert.equal((await request("/api/v1/workspaces/family-morgan/summary", { userId: "unknown" })).status, 403);
});

test("browser-supplied member headers cannot impersonate a session", async () => {
  const response = await fetch(`${baseUrl}/api/v1/workspaces/family-morgan/summary`, { headers: { "X-User-Id": "member-alex" } });
  assert.equal(response.status, 401);
});

test("sessions cannot cross workspace boundaries", async () => {
  const token = createSessionToken({ userId: "member-alex", memberId: "member-alex", workspaceId: "family-morgan" }, serviceConfig.sessionSecret);
  assert.equal((await request("/api/v1/workspaces/another-workspace/summary", { token })).status, 403);
});

test("private records stay hidden from other family members", async () => {
  const alex = await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-alex" });
  const jamie = await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-jamie" });
  const taylor = await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-taylor" });
  assert.equal(alex.body.data.some((item) => item.description.includes("Private")), true);
  assert.equal(jamie.body.data.some((item) => item.description.includes("Private")), false);
  assert.equal(taylor.body.data.some((item) => item.description.includes("Private")), false);
});

test("transaction creation uses paise-safe amounts and current owner", async () => {
  const result = await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-jamie", method: "POST", body: { type: "expense", amount: "1234.56", date: "2026-12-07", accountId: "account-main", category: "Family", visibility: "private", description: "Jamie private record" } });
  assert.equal(result.status, 201);
  assert.equal(result.body.data.amountPaise, 123456);
  assert.equal(result.body.data.ownerId, "member-jamie");
  assert.equal((await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-alex" })).body.data.some((item) => item.description === "Jamie private record"), false);
});

test("invalid amounts are rejected", async () => {
  const result = await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-alex", method: "POST", body: { type: "expense", amount: "10.999", date: "2026-12-07", accountId: "account-main" } });
  assert.equal(result.status, 422);
});

test("transfers create linked entries without income or expense totals", async () => {
  const before = await request("/api/v1/workspaces/family-morgan/summary", { userId: "member-alex" });
  const invalid = await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-alex", method: "POST", body: { type: "transfer", amount: "100.00", date: "2026-12-07", accountId: "account-main", destinationAccountId: "account-main", description: "Invalid transfer" } });
  assert.equal(invalid.status, 422);
  const valid = await request("/api/v1/workspaces/family-morgan/transactions", { userId: "member-alex", method: "POST", body: { type: "transfer", amount: "100.00", date: "2026-12-07", accountId: "account-main", destinationAccountId: "account-family-card", description: "Family transfer" } });
  assert.equal(valid.status, 201);
  assert.equal(valid.body.data.length, 2);
  const after = await request("/api/v1/workspaces/family-morgan/summary", { userId: "member-alex" });
  assert.equal(after.body.data.totals.incomePaise, before.body.data.totals.incomePaise);
  assert.equal(after.body.data.totals.expensesPaise, before.body.data.totals.expensesPaise);
});

test("accounts support masked identifiers, reconciliation, and archival", async () => {
  const created = await request("/api/v1/workspaces/family-morgan/accounts", {
    userId: "member-alex",
    method: "POST",
    body: { name: "Rainy day wallet", type: "wallet", openingBalance: "1500.50", lastFour: "4321", visibility: "private" },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.openingBalancePaise, 150050);
  assert.equal(created.body.data.maskedIdentifier, "•••• 4321");

  const accountId = created.body.data.id;
  const reconciled = await request(`/api/v1/workspaces/family-morgan/accounts/${accountId}/reconcile`, {
    userId: "member-alex",
    method: "POST",
    body: { statementBalance: "1400.25" },
  });
  assert.equal(reconciled.status, 200);
  assert.equal(reconciled.body.data.reconciledBalancePaise, 140025);

  const archived = await request(`/api/v1/workspaces/family-morgan/accounts/${accountId}`, {
    userId: "member-alex",
    method: "PATCH",
    body: { archived: true },
  });
  assert.equal(archived.status, 200);
  assert.equal(archived.body.data.archived, true);
  const activeAccounts = await request("/api/v1/workspaces/family-morgan/accounts", { userId: "member-alex" });
  assert.equal(activeAccounts.body.data.some((account) => account.id === accountId), false);
  const archivedAccounts = await request("/api/v1/workspaces/family-morgan/accounts?includeArchived=true", { userId: "member-alex" });
  assert.equal(archivedAccounts.body.data.some((account) => account.id === accountId), true);
});

test("transactions support detail, update, and delete with authorization", async () => {
  const created = await request("/api/v1/workspaces/family-morgan/transactions", {
    userId: "member-alex",
    method: "POST",
    body: { type: "expense", amount: "25.00", date: "2026-12-07", accountId: "account-main", category: "Other", description: "Temporary record" },
  });
  assert.equal(created.status, 201);
  const transactionId = created.body.data.id;

  const updated = await request(`/api/v1/workspaces/family-morgan/transactions/${transactionId}`, {
    userId: "member-alex",
    method: "PATCH",
    body: { amount: "30.10", description: "Updated record", status: "pending" },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.amountPaise, 3010);
  assert.equal(updated.body.data.description, "Updated record");

  const hiddenUpdate = await request(`/api/v1/workspaces/family-morgan/transactions/${transactionId}`, {
    userId: "member-taylor",
    method: "PATCH",
    body: { description: "Should not change" },
  });
  assert.equal(hiddenUpdate.status, 403);

  const removed = await request(`/api/v1/workspaces/family-morgan/transactions/${transactionId}`, { userId: "member-alex", method: "DELETE" });
  assert.equal(removed.status, 200);
  assert.deepEqual(removed.body.data.deletedIds, [transactionId]);
  assert.equal((await request(`/api/v1/workspaces/family-morgan/transactions/${transactionId}`, { userId: "member-alex" })).status, 404);
});

test("workspace settings are owner-only and validated", async () => {
  const denied = await request("/api/v1/workspaces/family-morgan/settings", {
    userId: "member-jamie",
    method: "PATCH",
    body: { name: "Not allowed" },
  });
  assert.equal(denied.status, 403);

  const updated = await request("/api/v1/workspaces/family-morgan/settings", {
    userId: "member-alex",
    method: "PATCH",
    body: { name: "Morgan Family Home", currency: "INR" },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.name, "Morgan Family Home");
});

test("registration and login create dynamic workspaces without seed records", async () => {
  const email = `dynamic-${Date.now()}@example.com`;
  const registered = await request("/api/v1/auth/register", {
    method: "POST",
    body: { name: "Dynamic Owner", email, password: "SecurePass123!", familyName: "Dynamic family", currency: "INR" },
  });
  assert.equal(registered.status, 201);
  assert.ok(registered.body.data.workspaceId);
  const session = await request(`/api/v1/me?workspaceId=${registered.body.data.workspaceId}`, { userId: registered.body.data.memberId });
  assert.equal(session.status, 200);
  assert.equal(session.body.data.name, "Dynamic Owner");
  assert.equal(session.body.workspace.name, "Dynamic family");
  assert.deepEqual((await request(`/api/v1/workspaces/${registered.body.data.workspaceId}/accounts`, { userId: registered.body.data.memberId })).body.data, []);

  const loggedIn = await request("/api/v1/auth/login", { method: "POST", body: { email, password: "SecurePass123!" } });
  assert.equal(loggedIn.status, 200);
  assert.equal(loggedIn.body.data.memberId, registered.body.data.memberId);
});

test("workspace module data persists and follows record visibility", async () => {
  const saved = await request("/api/v1/workspaces/family-morgan/data", {
    userId: "member-alex",
    method: "PATCH",
    body: {
      data: {
        goals: [{ id: "goal-persistence", name: "Family reserve", target: 100000, visibility: "shared" }],
        categories: [{ id: "category-persistence", name: "Family planning", scope: "Family" }],
        readNotificationIds: ["notification-1"],
      },
    },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.data.goals[0].ownerId, "member-alex");
  assert.deepEqual(saved.body.data.readNotificationIds, ["notification-1"]);

  const visibleToFamily = await request("/api/v1/workspaces/family-morgan/data", { userId: "member-taylor" });
  assert.equal(visibleToFamily.status, 200);
  assert.equal(visibleToFamily.body.data.goals.some((goal) => goal.id === "goal-persistence"), true);
});

test("admins can manage invitations and member access server-side", async () => {
  const invited = await request("/api/v1/workspaces/family-morgan/invitations", {
    userId: "member-alex",
    method: "POST",
    body: { email: `invite-${Date.now()}@example.com`, role: "Viewer" },
  });
  assert.equal(invited.status, 201);
  const invitationId = invited.body.data.id;
  const listed = await request("/api/v1/workspaces/family-morgan/members", { userId: "member-alex" });
  assert.equal(listed.body.invitations.some((invitation) => invitation.id === invitationId), true);

  const updated = await request("/api/v1/workspaces/family-morgan/members/member-jamie", {
    userId: "member-alex",
    method: "PATCH",
    body: { role: "Viewer" },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.role, "Viewer");

  const revoked = await request(`/api/v1/workspaces/family-morgan/invitations/${invitationId}`, {
    userId: "member-alex",
    method: "PATCH",
    body: { action: "revoke" },
  });
  assert.equal(revoked.status, 200);
  assert.equal(revoked.body.data.status, "revoked");

  const denied = await request("/api/v1/workspaces/family-morgan/invitations", {
    userId: "member-jamie",
    method: "POST",
    body: { email: "blocked@example.com", role: "Member" },
  });
  assert.equal(denied.status, 403);
});

test("audit log records successful workspace mutations without private payloads", async () => {
  const result = await request("/api/v1/workspaces/family-morgan/audit-log", { userId: "member-alex" });
  assert.equal(result.status, 200);
  assert.equal(Array.isArray(result.body.data), true);
  assert.equal(result.body.data.some((event) => event.action === "created" && event.resourceType === "transactions"), true);
  assert.equal(result.body.data.every((event) => !("body" in event) && !("password" in event)), true);
});
