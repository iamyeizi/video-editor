import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .default("postgresql://postgres:postgres@localhost:5432/video_editor"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  API_PORT: z.coerce.number().int().positive().default(3000),
  UPLOADS_DIR: z.string().default("./data/uploads"),
  EXPORTS_DIR: z.string().default("./data/exports"),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(500),
  PUBLIC_API_URL: z.string().url().default("http://localhost:3000"),
});

export const config = envSchema.parse(process.env);
