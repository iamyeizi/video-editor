import { Worker } from "bullmq";
import { config } from "./config";
import { ensureSchema, getProject, updateExport } from "./db";
import { renderProject } from "./render";
import { ensureStorage } from "./storage";
import { redisConnection } from "./queue";

await Promise.all([ensureSchema(), ensureStorage()]);

const worker = new Worker<{ exportId: string; projectId: string }>(
  "video-exports",
  async (job) => {
    const { exportId, projectId } = job.data;
    const project = await getProject(projectId);
    if (!project) throw new Error(`Project ${projectId} not found`);
    await updateExport(exportId, { status: "processing", progress: 2 });
    try {
      const rendered = await renderProject(
        project,
        exportId,
        async (progress) => {
          await Promise.all([
            job.updateProgress(progress),
            updateExport(exportId, { progress }),
          ]);
        },
      );
      await updateExport(exportId, {
        status: "completed",
        progress: 100,
        storageKey: rendered.storageKey,
        url: `/exports/${rendered.storageKey}`,
        completed: true,
      });
    } catch (error) {
      await updateExport(exportId, {
        status: "failed",
        errorMessage: error instanceof Error ? error.message : "Render failed",
        completed: true,
      });
      throw error;
    }
  },
  { connection: redisConnection, concurrency: 1 },
);

worker.on("failed", (job, error) =>
  console.error("Export failed", job?.id, error),
);

const shutdown = async () => {
  await worker.close();
};
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

console.log(`Clipforge worker connected to ${config.REDIS_URL}`);
