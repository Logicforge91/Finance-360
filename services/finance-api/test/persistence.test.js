import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createStore } from "../src/infrastructure/persistence/createStore.js";
import { JsonFileStore } from "../src/infrastructure/persistence/jsonFileStore.js";
import { MysqlStore } from "../src/infrastructure/persistence/mysqlStore.js";

test("JSON store reloads persisted account changes", async () => {
  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "finance360-store-"));
  const filePath = path.join(tempDirectory, "state.json");

  try {
    const store = new JsonFileStore(filePath);
    const workspace = {
      id: "workspace-persistence-test",
      name: "Persistence test",
      currency: "INR",
      members: [],
      accounts: [],
      transactions: [],
    };
    store.addWorkspace(workspace);

    store.addAccount(workspace, {
      id: "account-persistence-test",
      name: "Rainy day cash",
      type: "cash",
      ownerId: "member-alex",
      visibility: "shared",
      currency: "INR",
      openingBalancePaise: 250000,
      openingDate: "2026-12-07",
      lastFour: "2048",
      archived: false,
    });
    await store.persist();

    const reloadedStore = new JsonFileStore(filePath);
    const reloadedWorkspace = reloadedStore.getWorkspace("workspace-persistence-test");

    assert.ok(
      reloadedWorkspace.accounts.some((account) => account.id === "account-persistence-test"),
    );
  } finally {
    await fs.rm(tempDirectory, { recursive: true, force: true });
  }
});

test("store factory uses the local adapter when no database URL is configured", async () => {
  const tempDirectory = await fs.mkdtemp(path.join(os.tmpdir(), "finance360-factory-"));

  try {
    const store = await createStore({ databaseUrl: "", dataFile: path.join(tempDirectory, "state.json") });
    assert.ok(store instanceof JsonFileStore);
  } finally {
    await fs.rm(tempDirectory, { recursive: true, force: true });
  }
});

test("store factory does not silently fall back when MySQL is explicitly selected", async () => {
  await assert.rejects(
    () => createStore({ storageProvider: "mysql", databaseUrl: "" }),
    /DATABASE_URL is not configured/,
  );
});

test("MySQL store initializes and persists through its connection pool", async () => {
  const queries = [];
  let closed = false;
  const pool = {
    async query(text, values) {
      queries.push({ text, values });
      if (text.includes("SELECT payload")) return [[]];
      return [[]];
    },
    async end() {
      closed = true;
    },
  };

  const store = await MysqlStore.create({ connectionString: "mysql://test", pool });
  store.addWorkspace({
    id: "workspace-mysql-test",
    name: "MySQL test",
    currency: "INR",
    members: [],
    accounts: [],
    transactions: [],
  });
  await store.persist();
  await store.close();

  assert.equal(queries.filter(({ text }) => text.includes("CREATE TABLE")).length, 1);
  assert.equal(queries.filter(({ text }) => text.includes("INSERT INTO")).length, 2);
  assert.match(queries.at(-1).values[1], /workspace-mysql-test/);
  assert.equal(closed, true);
});
