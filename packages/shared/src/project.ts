import type {
  Asset,
  Clip,
  ProjectSettings,
  ProjectState,
  Track,
  TrackType,
} from "./types";

export const DEFAULT_SETTINGS: ProjectSettings = {
  aspectRatio: "9:16",
  width: 1080,
  height: 1920,
  fps: 30,
  backgroundColor: "#0d0f10",
};

export function createEmptyProject(name = "Untitled cut"): ProjectState {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  return {
    id,
    name,
    settings: { ...DEFAULT_SETTINGS },
    assets: [],
    tracks: [
      createTrack(id, "text", "Titles", 0),
      createTrack(id, "overlay", "Overlay", 1),
      createTrack(id, "video", "Main video", 2),
      createTrack(id, "audio", "Audio", 3),
    ],
    playhead: 0,
    duration: 15,
    createdAt: now,
    updatedAt: now,
  };
}

export function createTrack(
  projectId: string,
  type: TrackType,
  name: string,
  order: number,
): Track {
  return {
    id: crypto.randomUUID(),
    projectId,
    type,
    name,
    order,
    visible: true,
    clips: [],
  };
}

export function createClipFromAsset(
  asset: Asset,
  trackId: string,
  start = 0,
): Clip {
  const duration = Math.max(
    0.5,
    asset.duration ?? (asset.type === "image" ? 5 : 8),
  );
  return {
    id: crypto.randomUUID(),
    trackId,
    assetId: asset.id,
    type: asset.type,
    name: asset.name,
    start: Math.max(0, start),
    duration,
    sourceStart: 0,
    sourceEnd: duration,
    transform: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    audio:
      asset.type === "audio" || asset.type === "video"
        ? { volume: 1, muted: false, fadeIn: 0, fadeOut: 0 }
        : undefined,
    effects: [],
    animation: { keyframes: [] },
  };
}

export function createTextClip(trackId: string, start = 0): Clip {
  return {
    id: crypto.randomUUID(),
    trackId,
    type: "text",
    name: "New title",
    start,
    duration: 3,
    transform: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
    text: {
      value: "Make the moment count",
      fontFamily: "Manrope",
      fontSize: 72,
      color: "#ffffff",
      fontWeight: "bold",
      align: "center",
      shadow: true,
    },
    effects: [],
    animation: { keyframes: [] },
  };
}
