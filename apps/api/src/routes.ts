import type { FastifyInstance } from "fastify";
import type { Asset, AssetType, ProjectState } from "@clipforge/shared";
import { createEmptyProject } from "@clipforge/shared";
import { z } from "zod";
import { stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { join } from "node:path";
import { config } from "./config";
import { AppError } from "./errors";
import {
	createExportRecord,
	createVersion,
	deleteProject,
	getExport,
	getProject,
	insertAsset,
	listProjects,
	listVersions,
	removeAsset,
	saveProject,
} from "./db";
import { exportQueue } from "./queue";
import {
	deleteStoredFile,
	makeThumbnail,
	probeMedia,
	saveUpload,
} from "./storage";

const idSchema = z.string().uuid();
const projectSchema = z
	.object({
		id: z.string().uuid(),
		name: z.string().min(1).max(120),
		settings: z.object({
			aspectRatio: z.enum(["9:16", "16:9", "1:1", "4:5"]),
			width: z.number().int().min(240).max(7680),
			height: z.number().int().min(240).max(7680),
			fps: z.number().int().min(12).max(120),
			backgroundColor: z.string().regex(/^#[0-9a-f]{6}$/i),
		}),
		assets: z.array(z.any()),
		tracks: z.array(z.any()),
		playhead: z.number().min(0),
		duration: z.number().min(0),
		createdAt: z.string(),
		updatedAt: z.string(),
	})
	.passthrough();

function assetType(mime: string): AssetType | null {
	if (mime.startsWith("video/")) return "video";
	if (mime.startsWith("image/")) return "image";
	if (mime.startsWith("audio/")) return "audio";
	return null;
}

export async function registerRoutes(app: FastifyInstance): Promise<void> {
	app.get("/api/health", async () => ({ status: "ok" }));
	app.get("/api/projects", async () => listProjects());

	app.post("/api/projects", async (request, reply) => {
		const body = z
			.object({ name: z.string().min(1).max(120).default("Untitled cut") })
			.parse(request.body ?? {});
		const project = await saveProject(createEmptyProject(body.name));
		return reply.code(201).send(project);
	});

	app.get("/api/projects/:id", async (request) => {
		const id = idSchema.parse((request.params as { id: string }).id);
		const project = await getProject(id);
		if (!project)
			throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
		return project;
	});

	app.patch("/api/projects/:id", async (request) => {
		const id = idSchema.parse((request.params as { id: string }).id);
		const project = projectSchema.parse(request.body) as ProjectState;
		if (project.id !== id)
			throw new AppError("Project id mismatch", 400, "PROJECT_ID_MISMATCH");
		return saveProject(project);
	});

	app.delete("/api/projects/:id", async (request, reply) => {
		const id = idSchema.parse((request.params as { id: string }).id);
		if (!(await deleteProject(id)))
			throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
		return reply.code(204).send();
	});

	app.post("/api/projects/:id/versions", async (request, reply) => {
		const id = idSchema.parse((request.params as { id: string }).id);
		const project = await getProject(id);
		if (!project) throw new AppError("Project not found", 404);
		return reply.code(201).send({ version: await createVersion(project) });
	});

	app.get("/api/projects/:id/versions", async (request) =>
		listVersions(idSchema.parse((request.params as { id: string }).id)),
	);

	app.post("/api/projects/:id/assets", async (request, reply) => {
		const projectId = idSchema.parse((request.params as { id: string }).id);
		const project = await getProject(projectId);
		if (!project) throw new AppError("Project not found", 404);
		const file = await request.file({
			limits: { fileSize: config.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
		});
		if (!file)
			throw new AppError("A media file is required", 400, "FILE_REQUIRED");
		const type = assetType(file.mimetype);
		if (!type)
			throw new AppError(
				"Unsupported media type",
				415,
				"UNSUPPORTED_MEDIA_TYPE",
			);
		const id = crypto.randomUUID();
		const stored = await saveUpload(file, projectId, id);
		const metadata = await probeMedia(stored.path);
		const fileStats = await stat(stored.path);
		const thumbnailUrl =
			type === "video"
				? await makeThumbnail(stored.path, projectId, id).catch(() => undefined)
				: undefined;
		const asset: Asset = {
			id,
			projectId,
			type,
			name: file.filename,
			mimeType: file.mimetype,
			storageKey: stored.storageKey,
			url: `/uploads/${stored.storageKey}`,
			sizeBytes: fileStats.size,
			duration: metadata.duration,
			width: metadata.width,
			height: metadata.height,
			thumbnailUrl,
			createdAt: new Date().toISOString(),
		};
		await insertAsset(asset, stored.fileName);
		project.assets.push(asset);
		await saveProject(project);
		return reply.code(201).send(asset);
	});

	app.get("/api/projects/:id/assets", async (request) => {
		const project = await getProject(
			idSchema.parse((request.params as { id: string }).id),
		);
		if (!project) throw new AppError("Project not found", 404);
		return project.assets;
	});

	app.delete("/api/assets/:id", async (request, reply) => {
		const id = idSchema.parse((request.params as { id: string }).id);
		const removed = await removeAsset(id);
		if (!removed) throw new AppError("Asset not found", 404);
		await deleteStoredFile(removed.storageKey);
		const project = await getProject(removed.projectId);
		if (project) {
			project.assets = project.assets.filter((asset) => asset.id !== id);
			project.tracks = project.tracks.map((track) => ({
				...track,
				clips: track.clips.filter((clip) => clip.assetId !== id),
			}));
			await saveProject(project);
		}
		return reply.code(204).send();
	});

	app.post("/api/projects/:id/export", async (request, reply) => {
		const id = idSchema.parse((request.params as { id: string }).id);
		const project = await getProject(id);
		if (!project) throw new AppError("Project not found", 404);
		const record = await createExportRecord(project);
		await exportQueue.add(
			"render",
			{ exportId: record.id, projectId: id },
			{
				attempts: 2,
				backoff: { type: "exponential", delay: 2000 },
				removeOnComplete: 50,
			},
		);
		return reply.code(202).send(record);
	});

	app.get("/api/exports/:id", async (request) => {
		const record = await getExport(
			idSchema.parse((request.params as { id: string }).id),
		);
		if (!record) throw new AppError("Export not found", 404);
		return record;
	});

	app.get("/api/exports/:id/download", async (request, reply) => {
		const record = await getExport(
			idSchema.parse((request.params as { id: string }).id),
		);
		if (!record?.url || record.status !== "completed")
			throw new AppError("Export is not ready", 409, "EXPORT_NOT_READY");
		reply
			.header(
				"Content-Disposition",
				`attachment; filename=clipforge-${record.id}.mp4`,
			)
			.type("video/mp4");
		return reply.send(
			createReadStream(join(config.EXPORTS_DIR, `${record.id}.mp4`)),
		);
	});

	const aiActions = [
		"auto-captions",
		"remove-silence",
		"text-to-speech",
		"auto-resize",
	];
	for (const action of aiActions) {
		app.post(`/api/projects/:projectId/ai/${action}`, async () => ({
			status: "not_implemented",
			message: "This AI feature is prepared but not implemented yet.",
		}));
	}
}
