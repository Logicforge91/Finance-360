import { createApiServer } from "./app.js";

const port = Number.parseInt(process.env.PORT || "4010", 10);
const server = createApiServer();

server.listen(port, "0.0.0.0", () => {
  console.log(`Finance 360 API listening on http://localhost:${port}`);
});

process.on("SIGTERM", () => server.close());
process.on("SIGINT", () => server.close());
