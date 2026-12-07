import { createApiServer } from "./app.js";
import { serviceConfig } from "./config/env.js";
import { createStore } from "./infrastructure/persistence/createStore.js";

const port = Number.parseInt(process.env.PORT || "4010", 10);

async function bootstrap() {
  const store = await createStore(serviceConfig);
  const server = createApiServer({ store });

  server.listen(port, "0.0.0.0", () => {
    const storage = serviceConfig.storageProvider === "mysql" ? "MySQL" : "local JSON";
    console.log(`Finance 360 API listening on http://localhost:${port} (${storage} storage)`);
  });

  const shutdown = () => {
    server.close(async () => {
      await store.close?.();
      process.exit(0);
    });
  };

  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

bootstrap().catch((error) => {
  console.error("Finance 360 API failed to start.", error);
  process.exitCode = 1;
});
