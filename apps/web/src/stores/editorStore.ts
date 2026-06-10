import type {
  Asset,
  Clip,
  ClipEffect,
  KeyframeProperty,
  ProjectSettings,
  ProjectState,
  TrackType,
} from "@clipforge/shared";
import {
  createClipFromAsset,
  createTextClip,
  createTrack,
  getProjectDuration,
  moveClip,
  splitClipAtTime,
} from "@clipforge/shared";
import { create } from "zustand";

type ClipPatch = Partial<Omit<Clip, "transform" | "audio" | "text">> & {
  transform?: Partial<Clip["transform"]>;
  audio?: Partial<NonNullable<Clip["audio"]>>;
  text?: Partial<NonNullable<Clip["text"]>>;
};

interface EditorStore {
  project: ProjectState | null;
  selectedClipId?: string;
  selectedAssetId?: string;
  playhead: number;
  isPlaying: boolean;
  zoom: number;
  saveStatus: "saved" | "unsaved" | "saving" | "error" | "offline";
  setProject: (project: ProjectState) => void;
  setSaveStatus: (status: EditorStore["saveStatus"]) => void;
  updateProject: (
    patch: Partial<Pick<ProjectState, "name">> & {
      settings?: Partial<ProjectSettings>;
    },
  ) => void;
  addAsset: (asset: Asset) => void;
  removeAsset: (assetId: string) => void;
  addTrack: (type: TrackType) => void;
  removeTrack: (trackId: string) => void;
  updateTrack: (
    trackId: string,
    patch: Partial<ProjectState["tracks"][number]>,
  ) => void;
  addAssetClip: (assetId: string, trackId?: string, start?: number) => void;
  addTextClip: () => void;
  updateClip: (clipId: string, patch: ClipPatch) => void;
  deleteSelectedClip: () => void;
  duplicateSelectedClip: () => void;
  splitSelectedClip: () => void;
  moveClip: (clipId: string, trackId: string, start: number) => void;
  selectClip: (clipId?: string) => void;
  selectAsset: (assetId?: string) => void;
  setPlayhead: (time: number) => void;
  setPlaying: (playing: boolean) => void;
  setZoom: (zoom: number) => void;
  addEffect: (type: ClipEffect["type"]) => void;
  updateEffect: (id: string, value: number) => void;
  addKeyframe: (property: KeyframeProperty) => void;
  applyAnimationPreset: (
    preset: "fadeIn" | "fadeOut" | "zoomIn" | "zoomOut",
  ) => void;
}

function touched(project: ProjectState): ProjectState {
  return {
    ...project,
    duration: getProjectDuration(project),
    updatedAt: new Date().toISOString(),
  };
}

function mutateClip(
  project: ProjectState,
  clipId: string,
  mutate: (clip: Clip) => Clip,
): ProjectState {
  return touched({
    ...project,
    tracks: project.tracks.map((track) => ({
      ...track,
      clips: track.clips.map((clip) =>
        clip.id === clipId ? mutate(clip) : clip,
      ),
    })),
  });
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  project: null,
  playhead: 0,
  isPlaying: false,
  zoom: 1,
  saveStatus: "saved",
  setProject: (project) =>
    set({
      project,
      playhead: project.playhead,
      selectedClipId: project.selectedClipId,
      selectedAssetId: project.selectedAssetId,
      saveStatus: "saved",
    }),
  setSaveStatus: (saveStatus) => set({ saveStatus }),
  updateProject: (patch) =>
    set((state) =>
      state.project
        ? {
            project: touched({
              ...state.project,
              ...patch,
              settings: { ...state.project.settings, ...patch.settings },
            }),
            saveStatus: "unsaved",
          }
        : state,
    ),
  addAsset: (asset) =>
    set((state) =>
      state.project
        ? {
            project: touched({
              ...state.project,
              assets: [
                ...state.project.assets.filter((item) => item.id !== asset.id),
                asset,
              ],
            }),
            saveStatus: "unsaved",
          }
        : state,
    ),
  removeAsset: (assetId) =>
    set((state) =>
      state.project
        ? {
            project: touched({
              ...state.project,
              assets: state.project.assets.filter(
                (asset) => asset.id !== assetId,
              ),
            }),
            saveStatus: "unsaved",
          }
        : state,
    ),
  addTrack: (type) =>
    set((state) =>
      state.project
        ? {
            project: touched({
              ...state.project,
              tracks: [
                ...state.project.tracks,
                createTrack(
                  state.project.id,
                  type,
                  `${type[0]?.toUpperCase()}${type.slice(1)} ${state.project.tracks.filter((track) => track.type === type).length + 1}`,
                  state.project.tracks.length,
                ),
              ],
            }),
            saveStatus: "unsaved",
          }
        : state,
    ),
  removeTrack: (trackId) =>
    set((state) =>
      state.project
        ? {
            project: touched({
              ...state.project,
              tracks: state.project.tracks.filter(
                (track) => track.id !== trackId,
              ),
            }),
            selectedClipId: undefined,
            saveStatus: "unsaved",
          }
        : state,
    ),
  updateTrack: (trackId, patch) =>
    set((state) =>
      state.project
        ? {
            project: touched({
              ...state.project,
              tracks: state.project.tracks.map((track) =>
                track.id === trackId ? { ...track, ...patch } : track,
              ),
            }),
            saveStatus: "unsaved",
          }
        : state,
    ),
  addAssetClip: (assetId, requestedTrackId, start) =>
    set((state) => {
      const project = state.project;
      if (!project) return state;
      const asset = project.assets.find((item) => item.id === assetId);
      if (!asset) return state;
      const compatible =
        asset.type === "audio"
          ? ["audio"]
          : asset.type === "image"
            ? ["video", "overlay"]
            : ["video", "overlay"];
      const track =
        project.tracks.find(
          (item) =>
            item.id === requestedTrackId && compatible.includes(item.type),
        ) ?? project.tracks.find((item) => compatible.includes(item.type));
      if (!track || track.locked) return state;
      const clip = createClipFromAsset(
        asset,
        track.id,
        start ?? state.playhead,
      );
      return {
        project: touched({
          ...project,
          tracks: project.tracks.map((item) =>
            item.id === track.id
              ? { ...item, clips: [...item.clips, clip] }
              : item,
          ),
        }),
        selectedClipId: clip.id,
        saveStatus: "unsaved",
      };
    }),
  addTextClip: () =>
    set((state) => {
      const project = state.project;
      if (!project) return state;
      let track = project.tracks.find((item) => item.type === "text");
      const tracks = track
        ? project.tracks
        : [
            createTrack(project.id, "text", "Titles", 0),
            ...project.tracks.map((item) => ({
              ...item,
              order: item.order + 1,
            })),
          ];
      track = track ?? tracks[0];
      if (!track) return state;
      const clip = createTextClip(track.id, state.playhead);
      return {
        project: touched({
          ...project,
          tracks: tracks.map((item) =>
            item.id === track!.id
              ? { ...item, clips: [...item.clips, clip] }
              : item,
          ),
        }),
        selectedClipId: clip.id,
        saveStatus: "unsaved",
      };
    }),
  updateClip: (clipId, patch) =>
    set((state) =>
      state.project
        ? {
            project: mutateClip(state.project, clipId, (clip) => ({
              ...clip,
              ...patch,
              duration:
                patch.duration === undefined
                  ? clip.duration
                  : Math.max(0.1, patch.duration),
              start:
                patch.start === undefined
                  ? clip.start
                  : Math.max(0, patch.start),
              transform: { ...clip.transform, ...patch.transform },
              audio: patch.audio
                ? {
                    ...(clip.audio ?? {
                      volume: 1,
                      muted: false,
                      fadeIn: 0,
                      fadeOut: 0,
                    }),
                    ...patch.audio,
                  }
                : clip.audio,
              text: patch.text
                ? {
                    ...(clip.text ?? {
                      value: "Text",
                      fontFamily: "Manrope",
                      fontSize: 64,
                      color: "#ffffff",
                      align: "center",
                    }),
                    ...patch.text,
                  }
                : clip.text,
            })),
            saveStatus: "unsaved",
          }
        : state,
    ),
  deleteSelectedClip: () =>
    set((state) =>
      state.project && state.selectedClipId
        ? {
            project: touched({
              ...state.project,
              tracks: state.project.tracks.map((track) => ({
                ...track,
                clips: track.clips.filter(
                  (clip) => clip.id !== state.selectedClipId,
                ),
              })),
            }),
            selectedClipId: undefined,
            saveStatus: "unsaved",
          }
        : state,
    ),
  duplicateSelectedClip: () =>
    set((state) => {
      const project = state.project;
      const id = state.selectedClipId;
      if (!project || !id) return state;
      let duplicate: Clip | undefined;
      const tracks = project.tracks.map((track) => ({
        ...track,
        clips: track.clips.flatMap((clip) =>
          clip.id === id
            ? [
                clip,
                (duplicate = {
                  ...clip,
                  id: crypto.randomUUID(),
                  start: clip.start + clip.duration + 0.15,
                  name: `${clip.name} copy`,
                }),
              ]
            : clip,
        ),
      }));
      return {
        project: touched({ ...project, tracks }),
        selectedClipId: duplicate?.id,
        saveStatus: "unsaved",
      };
    }),
  splitSelectedClip: () =>
    set((state) =>
      state.project && state.selectedClipId
        ? {
            project: touched(
              splitClipAtTime(
                state.project,
                state.selectedClipId,
                state.playhead,
              ),
            ),
            saveStatus: "unsaved",
          }
        : state,
    ),
  moveClip: (clipId, trackId, start) =>
    set((state) =>
      state.project
        ? {
            project: touched(moveClip(state.project, clipId, trackId, start)),
            saveStatus: "unsaved",
          }
        : state,
    ),
  selectClip: (selectedClipId) =>
    set({ selectedClipId, selectedAssetId: undefined }),
  selectAsset: (selectedAssetId) =>
    set({ selectedAssetId, selectedClipId: undefined }),
  setPlayhead: (time) =>
    set((state) => ({
      playhead: Math.max(0, Math.min(state.project?.duration ?? 0, time)),
    })),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setZoom: (zoom) => set({ zoom: Math.min(3, Math.max(0.35, zoom)) }),
  addEffect: (type) => {
    const { project, selectedClipId } = get();
    if (!project || !selectedClipId) return;
    const clip = project.tracks
      .flatMap((t) => t.clips)
      .find((c) => c.id === selectedClipId);
    if (!clip || clip.effects?.some((e) => e.type === type)) return;
    const value =
      type === "brightness"
        ? 0
        : type === "blur" || type === "grayscale"
          ? 0
          : 1;
    get().updateClip(selectedClipId, {
      effects: [
        ...(clip.effects ?? []),
        { id: crypto.randomUUID(), type, value } as ClipEffect,
      ],
    });
  },
  updateEffect: (id, value) => {
    const { project, selectedClipId } = get();
    if (!project || !selectedClipId) return;
    const clip = project.tracks
      .flatMap((t) => t.clips)
      .find((c) => c.id === selectedClipId);
    if (clip)
      get().updateClip(selectedClipId, {
        effects: (clip.effects ?? []).map((effect) =>
          effect.id === id ? { ...effect, value } : effect,
        ),
      });
  },
  addKeyframe: (property) => {
    const { project, selectedClipId, playhead } = get();
    if (!project || !selectedClipId) return;
    const clip = project.tracks
      .flatMap((t) => t.clips)
      .find((c) => c.id === selectedClipId);
    if (!clip) return;
    const localTime = Math.max(
      0,
      Math.min(clip.duration, playhead - clip.start),
    );
    const value =
      property === "volume"
        ? (clip.audio?.volume ?? 1)
        : clip.transform[property];
    get().updateClip(selectedClipId, {
      animation: {
        keyframes: [
          ...(clip.animation?.keyframes ?? []).filter(
            (frame) =>
              !(
                frame.property === property &&
                Math.abs(frame.time - localTime) < 0.01
              ),
          ),
          {
            id: crypto.randomUUID(),
            time: localTime,
            property,
            value,
            easing: "easeInOut",
          },
        ],
      },
    });
  },
  applyAnimationPreset: (preset) => {
    const { project, selectedClipId } = get();
    if (!project || !selectedClipId) return;
    const clip = project.tracks
      .flatMap((t) => t.clips)
      .find((c) => c.id === selectedClipId);
    if (!clip) return;
    const property = preset.startsWith("fade") ? "opacity" : "scale";
    const from =
      preset === "fadeIn"
        ? 0
        : preset === "fadeOut"
          ? 1
          : preset === "zoomIn"
            ? 0.85
            : 1.15;
    const to =
      preset === "fadeIn"
        ? 1
        : preset === "fadeOut"
          ? 0
          : preset === "zoomIn"
            ? 1
            : 1;
    get().updateClip(selectedClipId, {
      animation: {
        keyframes: [
          ...(clip.animation?.keyframes ?? []).filter(
            (f) => f.property !== property,
          ),
          {
            id: crypto.randomUUID(),
            time: 0,
            property,
            value: from,
            easing: "easeInOut",
          },
          {
            id: crypto.randomUUID(),
            time: clip.duration,
            property,
            value: to,
            easing: "easeInOut",
          },
        ],
      },
    });
  },
}));

export function selectedClip(
  project: ProjectState | null,
  clipId?: string,
): Clip | undefined {
  return project?.tracks
    .flatMap((track) => track.clips)
    .find((clip) => clip.id === clipId);
}
