import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import staticFiles from "@fastify/static";
import { ZodError } from "zod";
import { config } from "./config";
import { AppError } from "./errors";
import { registerRoutes } from "./routes";

export async function buildApp() {
	const app = Fastify({
		logger: true,
		bodyLimit: config.MAX_UPLOAD_MB * 1024 * 1024,
	});
	await app.register(cors, { origin: true });
	await app.register(multipart);
	await app.register(staticFiles, {
		root: config.UPLOADS_DIR,
		prefix: "/uploads/",
		decorateReply: false,
	});
	await app.register(staticFiles, {
		root: config.EXPORTS_DIR,
		prefix: "/exports/",
		decorateReply: false,
	});
	await registerRoutes(app);
	app.setErrorHandler((error, request, reply) => {
		request.log.error(error);
		if (error instanceof ZodError)
			return reply.code(400).send({
				code: "VALIDATION_ERROR",
				message: "Invalid request",
				details: error.issues,
			});
		if (error instanceof AppError)
			return reply
				.code(error.statusCode)
				.send({ code: error.code, message: error.message });
		return reply
			.code(500)
			.send({ code: "INTERNAL_ERROR", message: "Unexpected server error" });
	});
	return app;
}
