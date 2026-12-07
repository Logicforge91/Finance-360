import { serviceConfig } from "../../config/env.js";
import { JsonFileStore } from "./jsonFileStore.js";
import { MysqlStore } from "./mysqlStore.js";

export async function createStore(config = serviceConfig) {
  if (config.databaseUrl) {
    return MysqlStore.create({
      connectionString: config.databaseUrl,
      max: config.databasePoolMax,
    });
  }

  return new JsonFileStore(config.dataFile || undefined);
}
