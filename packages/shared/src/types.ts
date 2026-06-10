export type AspectRatio = "9:16" | "16:9" | "1:1" | "4:5";
export type AssetType = "video" | "image" | "audio";
export type TrackType = "video" | "audio" | "text" | "overlay";
export type ClipType = "video" | "image" | "audio" | "text";
export type SaveStatus = "saved" | "unsaved" | "saving" | "error" | "offline";

export interface ProjectSettings {
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  fps: number;
  backgroundColor: string;
}

export interface Asset {
  id: string;
  projectId: string;
  type: AssetType;
  name: string;
  url: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  duration?: number;
  width?: number;
  height?: number;
  thumbnailUrl?: string;
  waveformUrl?: string;
  createdAt: string;
}

export interface TextClipData {
  value: string;
  fontFamily: string;
  fontSize: number;
  color: string;
  backgroundColor?: string;
  fontWeight?: "normal" | "medium" | "semibold" | "bold";
  align: "left" | "center" | "right";
  strokeColor?: string;
  strokeWidth?: number;
  shadow?: boolean;
}

export type ClipEffect =
  | { id: string; type: "brightness"; value: number }
  | { id: string; type: "contrast"; value: number }
  | { id: string; type: "saturation"; value: number }
  | { id: string; type: "blur"; value: number }
  | { id: string; type: "grayscale"; value: number };

export type KeyframeProperty =
  | "x"
  | "y"
  | "scale"
  | "rotation"
  | "opacity"
  | "volume";

export interface Keyframe {
  id: string;
  time: number;
  property: KeyframeProperty;
  value: number;
  easing: "linear" | "easeIn" | "easeOut" | "easeInOut";
}

export interface ClipAnimation {
  keyframes: Keyframe[];
}

export interface Clip {
  id: string;
  trackId: string;
  assetId?: string;
  type: ClipType;
  name: string;
  start: number;
  duration: number;
  sourceStart?: number;
  sourceEnd?: number;
  transform: {
    x: number;
    y: number;
    scale: number;
    rotation: number;
    opacity: number;
  };
  audio?: {
    volume: number;
    muted: boolean;
    fadeIn: number;
    fadeOut: number;
  };
  text?: TextClipData;
  effects?: ClipEffect[];
  animation?: ClipAnimation;
}

export interface Track {
  id: string;
  projectId: string;
  type: TrackType;
  name: string;
  order: number;
  muted?: boolean;
  locked?: boolean;
  visible?: boolean;
  clips: Clip[];
}

export interface ProjectState {
  id: string;
  name: string;
  settings: ProjectSettings;
  assets: Asset[];
  tracks: Track[];
  playhead: number;
  duration: number;
  selectedClipId?: string;
  selectedAssetId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  settings: ProjectSettings;
  duration: number;
  createdAt: string;
  updatedAt: string;
}

export type ExportStatus = "queued" | "processing" | "completed" | "failed";

export interface ExportRecord {
  id: string;
  projectId: string;
  status: ExportStatus;
  format: string;
  width: number;
  height: number;
  fps: number;
  progress: number;
  url?: string;
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
}
