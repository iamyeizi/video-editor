import { mkdir, rm } from "node:fs/promises";
import { basename, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { createWriteStream } from "node:fs";
import { spawn } from "node:child_process";
import type { MultipartFile } from "@fastify/multipart";
import { config } from "./config";

export function sanitizeFileName(name: string): string {
  const clean = basename(name)
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-");
  return clean.slice(-120) || "asset";
}

export async function ensureStorage(): Promise<void> {
  await Promise.all([
    mkdir(config.UPLOADS_DIR, { recursive: true }),
    mkdir(config.EXPORTS_DIR, { recursive: true }),
  ]);
}

export async function saveUpload(
  file: MultipartFile,
  projectId: string,
  assetId: string,
): Promise<{ storageKey: string; path: string; fileName: string }> {
  const fileName = `${assetId}-${sanitizeFileName(file.filename)}`;
  const projectDir = join(config.UPLOADS_DIR, projectId);
  await mkdir(projectDir, { recursive: true });
  const path = join(projectDir, fileName);
  await pipeline(file.file, createWriteStream(path));
  return { storageKey: `${projectId}/${fileName}`, path, fileName };
}

function run(command: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += String(chunk)));
    child.stderr.on("data", (chunk) => (stderr += String(chunk)));
    child.once("error", reject);
    child.once("close", (code) =>
      code === 0
        ? resolve(stdout)
        : reject(new Error(`${command} failed: ${stderr}`)),
    );
  });
}

export async function probeMedia(
  path: string,
): Promise<{ duration?: number; width?: number; height?: number }> {
  const output = await run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration:stream=codec_type,width,height",
    "-of",
    "json",
    path,
  ]);
  const data = JSON.parse(output) as {
    format?: { duration?: string };
    streams?: Array<{ codec_type?: string; width?: number; height?: number }>;
  };
  const video = data.streams?.find((stream) => stream.codec_type === "video");
  return {
    duration: data.format?.duration ? Number(data.format.duration) : undefined,
    width: video?.width,
    height: video?.height,
  };
}

export async function makeThumbnail(
  path: string,
  projectId: string,
  assetId: string,
): Promise<string> {
  const fileName = `${assetId}-thumb.jpg`;
  const outputPath = join(config.UPLOADS_DIR, projectId, fileName);
  await run("ffmpeg", [
    "-y",
    "-ss",
    "0.1",
    "-i",
    path,
    "-frames:v",
    "1",
    "-vf",
    "scale=480:-2",
    outputPath,
  ]);
  return `/uploads/${projectId}/${fileName}`;
}

export async function deleteStoredFile(storageKey: string): Promise<void> {
  await rm(join(config.UPLOADS_DIR, storageKey), { force: true });
}
