import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { createApiServer } from "../src/app.js";
import { MemoryStore } from "../src/infrastructure/persistence/memoryStore.js";

let server;
let baseUrl;

test.before(async () => {
  server = createApiServer({ store: new MemoryStore() });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => server.close());

async function request(path, options = {}) {
  const { userId, body, ...init } = options;
  const response = await fetch(`${baseUrl}${path}`, { headers: { "Content-Type": "application/json", ...(userId ? { "X-User-Id": userId } : {}) }, ...init, body: body ? JSON.stringify(body) : undefined });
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
