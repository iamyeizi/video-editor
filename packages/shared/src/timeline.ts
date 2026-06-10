import type { Clip, ProjectState } from "./types";
import { createId } from "./id";

export const BASE_PIXELS_PER_SECOND = 48;

export function secondsToPixels(time: number, zoom: number): number {
  return Math.max(0, time) * BASE_PIXELS_PER_SECOND * zoom;
}

export function pixelsToSeconds(px: number, zoom: number): number {
  return Math.max(0, px) / (BASE_PIXELS_PER_SECOND * zoom);
}

export function getProjectDuration(project: ProjectState): number {
  const clipEnd = project.tracks.reduce(
    (max, track) =>
      track.clips.reduce(
        (trackMax, clip) => Math.max(trackMax, clip.start + clip.duration),
        max,
      ),
    0,
  );
  return Math.max(1, clipEnd);
}

export function getActiveClipsAtTime(
  project: ProjectState,
  time: number,
): Clip[] {
  return project.tracks
    .filter((track) => track.visible !== false)
    .sort((a, b) => b.order - a.order)
    .flatMap((track) => track.clips)
    .filter((clip) => time >= clip.start && time < clip.start + clip.duration);
}

export function interpolateProperty(
  clip: Clip,
  property: "x" | "y" | "scale" | "rotation" | "opacity" | "volume",
  localTime: number,
): number | undefined {
  const frames = (clip.animation?.keyframes ?? [])
    .filter((frame) => frame.property === property)
    .sort((a, b) => a.time - b.time);
  if (frames.length === 0) return undefined;
  const nextIndex = frames.findIndex((frame) => frame.time >= localTime);
  if (nextIndex === -1) return frames.at(-1)?.value;
  if (nextIndex === 0) return frames[0]?.value;
  const previous = frames[nextIndex - 1];
  const next = frames[nextIndex];
  if (!previous || !next) return undefined;
  const progress =
    (localTime - previous.time) / Math.max(0.001, next.time - previous.time);
  const eased =
    next.easing === "easeIn"
      ? progress ** 2
      : next.easing === "easeOut"
        ? 1 - (1 - progress) ** 2
        : next.easing === "easeInOut"
          ? progress < 0.5
            ? 2 * progress ** 2
            : 1 - (-2 * progress + 2) ** 2 / 2
          : progress;
  return previous.value + (next.value - previous.value) * eased;
}

export function splitClipAtTime(
  project: ProjectState,
  clipId: string,
  time: number,
): ProjectState {
  return {
    ...project,
    tracks: project.tracks.map((track) => {
      const clip = track.clips.find((candidate) => candidate.id === clipId);
      if (!clip || time <= clip.start || time >= clip.start + clip.duration)
        return track;
      const leftDuration = time - clip.start;
      const rightDuration = clip.duration - leftDuration;
      const right: Clip = {
							...clip,
							id: createId(),
							name: `${clip.name} B`,
							start: time,
							duration: rightDuration,
							sourceStart: (clip.sourceStart ?? 0) + leftDuration,
						};
      return {
        ...track,
        clips: track.clips.flatMap((candidate) =>
          candidate.id === clipId
            ? [
                {
                  ...candidate,
                  duration: leftDuration,
                  sourceEnd: (candidate.sourceStart ?? 0) + leftDuration,
                },
                right,
              ]
            : candidate,
        ),
      };
    }),
  };
}

export function moveClip(
  project: ProjectState,
  clipId: string,
  newTrackId: string,
  newStart: number,
): ProjectState {
  let moving: Clip | undefined;
  const stripped = project.tracks.map((track) => ({
    ...track,
    clips: track.clips.filter((clip) => {
      if (clip.id === clipId) moving = clip;
      return clip.id !== clipId;
    }),
  }));
  if (!moving || !stripped.some((track) => track.id === newTrackId))
    return project;
  return {
    ...project,
    tracks: stripped.map((track) =>
      track.id === newTrackId
        ? {
            ...track,
            clips: [
              ...track.clips,
              { ...moving!, trackId: newTrackId, start: Math.max(0, newStart) },
            ],
          }
        : track,
    ),
  };
}

export function trimClip(
  project: ProjectState,
  clipId: string,
  side: "left" | "right",
  newTime: number,
): ProjectState {
  return {
    ...project,
    tracks: project.tracks.map((track) => ({
      ...track,
      clips: track.clips.map((clip) => {
        if (clip.id !== clipId) return clip;
        if (side === "left") {
          const end = clip.start + clip.duration;
          const start = Math.min(Math.max(0, newTime), end - 0.1);
          const delta = start - clip.start;
          return {
            ...clip,
            start,
            duration: end - start,
            sourceStart: (clip.sourceStart ?? 0) + delta,
          };
        }
        return {
          ...clip,
          duration: Math.max(0.1, newTime - clip.start),
          sourceEnd:
            (clip.sourceStart ?? 0) + Math.max(0.1, newTime - clip.start),
        };
      }),
    })),
  };
}
