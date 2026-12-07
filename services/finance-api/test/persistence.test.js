import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { JsonFileStore } from "../src/infrastructure/persistence/jsonFileStore.js";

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
