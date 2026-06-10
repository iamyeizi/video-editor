import type { Clip, ProjectState } from "@clipforge/shared";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { config } from "./config";

function escapeFilterText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "\\%");
}

function filterForClip(clip: Clip): string {
  const values = new Map(
    (clip.effects ?? []).map((effect) => [effect.type, effect.value]),
  );
  const brightness = values.get("brightness");
  const contrast = values.get("contrast");
  const saturation = values.get("saturation");
  const filters: string[] = [];
  if (
    brightness !== undefined ||
    contrast !== undefined ||
    saturation !== undefined
  ) {
    filters.push(
      `eq=brightness=${brightness ?? 0}:contrast=${contrast ?? 1}:saturation=${saturation ?? 1}`,
    );
  }
  const blur = values.get("blur");
  if (blur && blur > 0) filters.push(`gblur=sigma=${Math.min(20, blur)}`);
  const grayscale = values.get("grayscale");
  if (grayscale && grayscale > 0) filters.push("hue=s=0");
  return filters.length ? `,${filters.join(",")}` : "";
}

export function buildFfmpegArgs(
  project: ProjectState,
  outputPath: string,
): string[] {
  const { width, height, fps, backgroundColor } = project.settings;
  const duration = Math.max(0.5, project.duration);
  const args = [
    "-y",
    "-f",
    "lavfi",
    "-i",
    `color=c=${backgroundColor.replace("#", "0x")}:s=${width}x${height}:r=${fps}:d=${duration}`,
  ];
  const mediaClips = project.tracks
    .flatMap((track) => (track.visible === false ? [] : track.clips))
    .filter((clip) => clip.assetId);
  const inputIndexes = new Map<string, number>();
  for (const clip of mediaClips) {
    const asset = project.assets.find(
      (candidate) => candidate.id === clip.assetId,
    );
    if (!asset) continue;
    const input = join(config.UPLOADS_DIR, asset.storageKey);
    if (asset.type === "image")
      args.push("-loop", "1", "-t", String(clip.duration), "-i", input);
    else
      args.push(
        "-ss",
        String(clip.sourceStart ?? 0),
        "-t",
        String(clip.duration),
        "-i",
        input,
      );
    inputIndexes.set(clip.id, inputIndexes.size + 1);
  }

  const filters: string[] = ["[0:v]null[base]"];
  let currentVideo = "[base]";
  let visualCount = 0;
  const orderedTracks = [...project.tracks]
    .filter((track) => track.type !== "audio" && track.visible !== false)
    .sort((a, b) => b.order - a.order);
  for (const track of orderedTracks) {
    for (const clip of track.clips) {
      if (clip.type === "text" && clip.text) {
        const out = `[vtext${visualCount++}]`;
        const x = `(w-text_w)/2+${clip.transform.x}`;
        const y = `(h-text_h)/2+${clip.transform.y}`;
        const color = clip.text.color.replace("#", "0x");
        filters.push(
          `${currentVideo}drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='${escapeFilterText(clip.text.value)}':fontsize=${clip.text.fontSize}:fontcolor=${color}:x=${x}:y=${y}:alpha=${clip.transform.opacity}:enable='between(t,${clip.start},${clip.start + clip.duration})'${out}`,
        );
        currentVideo = out;
        continue;
      }
      const index = inputIndexes.get(clip.id);
      if (!index || clip.type === "audio") continue;
      const prepared = `[prep${visualCount}]`;
      const out = `[v${visualCount++}]`;
      const rotation = (clip.transform.rotation * Math.PI) / 180;
      filters.push(
        `[${index}:v]scale='min(${width},iw*${clip.transform.scale})':'min(${height},ih*${clip.transform.scale})':force_original_aspect_ratio=decrease,format=rgba,colorchannelmixer=aa=${clip.transform.opacity},rotate=${rotation}:ow=rotw(${rotation}):oh=roth(${rotation})${filterForClip(clip)},setpts=PTS-STARTPTS+${clip.start}/TB${prepared}`,
      );
      filters.push(
        `${currentVideo}${prepared}overlay=x=(W-w)/2+${clip.transform.x}:y=(H-h)/2+${clip.transform.y}:enable='between(t,${clip.start},${clip.start + clip.duration})'${out}`,
      );
      currentVideo = out;
    }
  }

  const audioLabels: string[] = [];
  let audioCount = 0;
  for (const clip of mediaClips) {
    if (clip.type !== "audio" && clip.type !== "video") continue;
    const parentTrack = project.tracks.find((track) =>
      track.clips.some((candidate) => candidate.id === clip.id),
    );
    if (parentTrack?.muted) continue;
    const index = inputIndexes.get(clip.id);
    if (!index || clip.audio?.muted) continue;
    const label = `[a${audioCount++}]`;
    const chain = [
      `[${index}:a]atrim=0:${clip.duration}`,
      "asetpts=PTS-STARTPTS",
      `volume=${clip.audio?.volume ?? 1}`,
    ];
    if ((clip.audio?.fadeIn ?? 0) > 0)
      chain.push(`afade=t=in:st=0:d=${clip.audio?.fadeIn}`);
    if ((clip.audio?.fadeOut ?? 0) > 0)
      chain.push(
        `afade=t=out:st=${Math.max(0, clip.duration - (clip.audio?.fadeOut ?? 0))}:d=${clip.audio?.fadeOut}`,
      );
    chain.push(
      `adelay=${Math.round(clip.start * 1000)}|${Math.round(clip.start * 1000)}${label}`,
    );
    filters.push(chain.join(","));
    audioLabels.push(label);
  }
  let audioMap: string | undefined;
  let silentAudioIndex: number | undefined;
  if (audioLabels.length) {
    audioMap = "[aout]";
    filters.push(
      `${audioLabels.join("")}amix=inputs=${audioLabels.length}:duration=longest:normalize=0[aout]`,
    );
  } else {
    silentAudioIndex = inputIndexes.size + 1;
    args.push("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo");
  }

  if (filters.length) args.push("-filter_complex", filters.join(";"));
  args.push("-map", currentVideo);
  if (audioMap) args.push("-map", audioMap, "-c:a", "aac", "-b:a", "192k");
  else args.push("-map", `${silentAudioIndex}:a`, "-c:a", "aac", "-shortest");
  args.push(
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "20",
    "-pix_fmt",
    "yuv420p",
    "-r",
    String(fps),
    "-t",
    String(duration),
    "-movflags",
    "+faststart",
    outputPath,
  );
  return args;
}

export async function renderProject(
  project: ProjectState,
  exportId: string,
  onProgress: (progress: number) => Promise<void>,
): Promise<{ path: string; storageKey: string }> {
  await mkdir(config.EXPORTS_DIR, { recursive: true });
  const storageKey = `${exportId}.mp4`;
  const path = join(config.EXPORTS_DIR, storageKey);
  const args = buildFfmpegArgs(project, path);
  await new Promise<void>((resolve, reject) => {
    const child = spawn("ffmpeg", args, {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      const text = String(chunk);
      stderr += text;
      const match = text.match(/time=(\d+):(\d+):(\d+\.\d+)/);
      if (match) {
        const seconds =
          Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
        void onProgress(
          Math.min(
            95,
            Math.round((seconds / Math.max(project.duration, 0.5)) * 100),
          ),
        );
      }
    });
    child.once("error", reject);
    child.once("close", (code) =>
      code === 0
        ? resolve()
        : reject(
            new Error(`FFmpeg exited with ${code}: ${stderr.slice(-3000)}`),
          ),
    );
  });
  return { path, storageKey };
}
