import { buildApp } from "./app";
import { config } from "./config";
import { db, ensureSchema } from "./db";
import { exportQueue } from "./queue";
import { ensureStorage } from "./storage";

await Promise.all([ensureSchema(), ensureStorage()]);
const app = await buildApp();

const shutdown = async () => {
  await app.close();
  await db.end();
  await exportQueue.close();
};
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

await app.listen({ host: "0.0.0.0", port: config.API_PORT });
