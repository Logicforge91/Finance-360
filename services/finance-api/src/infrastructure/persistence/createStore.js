import { serviceConfig } from "../../config/env.js";
import { JsonFileStore } from "./jsonFileStore.js";
import { MysqlStore } from "./mysqlStore.js";

export async function createStore(config = serviceConfig) {
  const provider = config.storageProvider || (config.databaseUrl ? "mysql" : "json");

  if (provider === "mysql") {
    if (!config.databaseUrl) {
      throw new Error("MySQL storage is enabled but DATABASE_URL is not configured");
    }

    return MysqlStore.create({
      connectionString: config.databaseUrl,
      max: config.databasePoolMax,
    });
  }

  if (provider !== "json") {
    throw new Error(`Unsupported storage provider: ${provider}`);
  }

  return new JsonFileStore(config.dataFile || undefined);
}
