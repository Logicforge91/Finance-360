import mysql from "mysql2/promise";
import { createEmptyData } from "../../data/empty.js";
import { MemoryStore } from "./memoryStore.js";

const snapshotId = "finance-360";

/**
 * MySQL persistence adapter.
 *
 * The first database boundary stores the current domain snapshot in a JSON
 * column so the existing API can move from local persistence without changing
 * authorization and money rules. The table is isolated behind this adapter so
 * future normalized migrations can be introduced incrementally.
 */
export class MysqlStore extends MemoryStore {
  static async create({ connectionString, max = 10, pool: providedPool } = {}) {
    const pool = providedPool || mysql.createPool(toMysqlPoolOptions(connectionString, max));
    const store = new MysqlStore(pool);

    try {
      await store.ensureSchema();
      const [rows] = await pool.query(
        "SELECT payload FROM finance360_snapshots WHERE id = ?",
        [snapshotId],
      );
      store.loadSnapshot(parsePayload(rows[0]?.payload));

      if (!rows[0]) {
        await store.persist();
      }

      return store;
    } catch (error) {
      await pool.end();
      throw error;
    }
  }

  constructor(pool) {
    super();
    this.pool = pool;
  }

  async ensureSchema() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS finance360_snapshots (
        id VARCHAR(191) PRIMARY KEY,
        payload JSON NOT NULL,
        updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      ) ENGINE = InnoDB
    `);
  }

  async persist() {
    const payload = {
      users: [...this.users.values()],
      workspaces: [...this.workspaces.values()],
    };

    await this.pool.query(
      `
        INSERT INTO finance360_snapshots (id, payload, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP(3))
        ON DUPLICATE KEY UPDATE
          payload = VALUES(payload),
          updated_at = CURRENT_TIMESTAMP(3)
      `,
      [snapshotId, JSON.stringify(payload)],
    );
  }

  async close() {
    await this.pool.end();
  }
}

function toMysqlPoolOptions(connectionString, connectionLimit) {
  const url = new URL(connectionString);
  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));

  return {
    host: url.hostname,
    port: url.port ? Number.parseInt(url.port, 10) : 3306,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database,
    waitForConnections: true,
    connectionLimit,
    queueLimit: 0,
    charset: "utf8mb4",
  };
}

function parsePayload(value) {
  if (!value) return createEmptyData();
  if (typeof value === "string") return JSON.parse(value);
  return value;
}
