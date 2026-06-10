import { useDraggable, useDroppable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  Copy,
  Eye,
  EyeOff,
  Film,
  Image,
  Lock,
  MoreHorizontal,
  Music2,
  Plus,
  Scissors,
  Trash2,
  Type,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Clip, Track, TrackType } from "@clipforge/shared";
import { secondsToPixels } from "@clipforge/shared";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { cn, formatTime } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";

const TRACK_HEIGHT = 44;
const HEADER_WIDTH = 160;

export function TimelinePanel() {
  const {
    project,
    playhead,
    zoom,
    selectedClipId,
    setZoom,
    setPlayhead,
    splitSelectedClip,
    duplicateSelectedClip,
    deleteSelectedClip,
    addTrack,
  } = useEditorStore();
  if (!project) return null;
  const canvasWidth = Math.max(
    1000,
    secondsToPixels(project.duration + 8, zoom),
  );
  const marks = Array.from(
    { length: Math.ceil(project.duration + 9) },
    (_, index) => index,
  );
  const orderedTracks = [...project.tracks].sort((a, b) => a.order - b.order);
  return (
    <section className="flex min-h-0 flex-col border-t panel-border bg-[#0c0f10]">
      <div className="flex h-10 items-center justify-between border-b panel-border px-3">
        <div className="flex items-center gap-1">
          <Tooltip label="Split at playhead">
            <Button
              variant="ghost"
              size="icon"
              disabled={!selectedClipId}
              onClick={splitSelectedClip}
            >
              <Scissors className="size-4" />
            </Button>
          </Tooltip>
          <Tooltip label="Duplicate clip">
            <Button
              variant="ghost"
              size="icon"
              disabled={!selectedClipId}
              onClick={duplicateSelectedClip}
            >
              <Copy className="size-4" />
            </Button>
          </Tooltip>
          <Tooltip label="Delete clip">
            <Button
              variant="ghost"
              size="icon"
              disabled={!selectedClipId}
              onClick={deleteSelectedClip}
            >
              <Trash2 className="size-4" />
            </Button>
          </Tooltip>
          <div className="mx-2 h-5 w-px bg-zinc-800" />
          {(["video", "audio", "text", "overlay"] as TrackType[]).map(
            (type) => (
              <Button
                key={type}
                variant="ghost"
                size="sm"
                onClick={() => addTrack(type)}
              >
                <Plus className="size-3" />
                {type}
              </Button>
            ),
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-zinc-500">
            {formatTime(playhead)} / {formatTime(project.duration)}
          </span>
          <ZoomOut className="size-3.5 text-zinc-600" />
          <input
            aria-label="Timeline zoom"
            type="range"
            min={0.35}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="w-24"
          />
          <ZoomIn className="size-3.5 text-zinc-600" />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <div
          className="relative min-h-full"
          style={{ width: HEADER_WIDTH + canvasWidth }}
        >
          <div className="sticky left-0 top-0 z-30 h-6 w-40 border-b border-r panel-border bg-[#0d1011]" />
          <div
            data-seek
            className="absolute left-40 top-0 z-20 h-6 border-b panel-border bg-[#0d1011]"
            style={{ width: canvasWidth }}
            onPointerDown={(event) =>
              setPlayhead(
                Math.max(
                  0,
                  (event.clientX -
                    event.currentTarget.getBoundingClientRect().left) /
                    (48 * zoom),
                ),
              )
            }
          >
            {marks.map((second) => (
              <div
                key={second}
                className="absolute top-0 h-full border-l border-zinc-800"
                style={{ left: secondsToPixels(second, zoom) }}
              >
                <span className="absolute left-1.5 top-1 text-[9px] text-zinc-600">
                  {second % Math.max(1, Math.ceil(1 / zoom)) === 0
                    ? `${second}s`
                    : ""}
                </span>
              </div>
            ))}
          </div>
          <div className="absolute left-0 top-6">
            <div className="flex flex-col">
              {orderedTracks.map((track) => (
                <TrackHeader key={track.id} track={track} />
              ))}
            </div>
          </div>
          <div
            className="timeline-stripes absolute left-40 top-6"
            style={{
              width: canvasWidth,
              height: project.tracks.length * TRACK_HEIGHT,
            }}
            onPointerDown={(event) => {
              if ((event.target as HTMLElement).dataset.timelineCanvas)
                setPlayhead(
                  Math.max(
                    0,
                    (event.clientX -
                      event.currentTarget.getBoundingClientRect().left) /
                      (48 * zoom),
                  ),
                );
            }}
          >
            <div data-timeline-canvas="true" className="absolute inset-0" />
            {orderedTracks.map((track, index) => (
              <TrackLane
                key={track.id}
                track={track}
                index={index}
                canvasWidth={canvasWidth}
              />
            ))}
            <Playhead
              x={secondsToPixels(playhead, zoom)}
              height={project.tracks.length * TRACK_HEIGHT + 24}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function TrackHeader({ track }: { track: Track }) {
  const { updateTrack, removeTrack } = useEditorStore();
  const Icon =
    track.type === "audio"
      ? Music2
      : track.type === "text"
        ? Type
        : track.type === "overlay"
          ? Image
          : Film;
  return (
    <div
      className="sticky left-0 z-20 flex w-40 items-center gap-2 border-b border-r panel-border bg-[#0d1011] px-2"
      style={{ height: TRACK_HEIGHT }}
    >
      <Icon className="size-3.5 text-zinc-600" />
      <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-zinc-400">
        {track.name}
      </span>
      <Tooltip label={track.locked ? "Unlock track" : "Lock track"}>
        <button
          type="button"
          aria-label={track.locked ? "Unlock track" : "Lock track"}
          onClick={() => updateTrack(track.id, { locked: !track.locked })}
          className="text-zinc-700 hover:text-zinc-300"
        >
          {track.locked ? (
            <Lock className="size-3" />
          ) : (
            <Unlock className="size-3" />
          )}
        </button>
      </Tooltip>
      {track.type === "audio" ? (
        <Tooltip label={track.muted ? "Unmute" : "Mute"}>
          <button
            type="button"
            aria-label={track.muted ? "Unmute track" : "Mute track"}
            onClick={() => updateTrack(track.id, { muted: !track.muted })}
            className="text-zinc-700 hover:text-zinc-300"
          >
            {track.muted ? (
              <VolumeX className="size-3" />
            ) : (
              <Volume2 className="size-3" />
            )}
          </button>
        </Tooltip>
      ) : (
        <Tooltip label={track.visible === false ? "Show" : "Hide"}>
          <button
            type="button"
            aria-label={track.visible === false ? "Show track" : "Hide track"}
            onClick={() =>
              updateTrack(track.id, { visible: track.visible === false })
            }
            className="text-zinc-700 hover:text-zinc-300"
          >
            {track.visible === false ? (
              <EyeOff className="size-3" />
            ) : (
              <Eye className="size-3" />
            )}
          </button>
        </Tooltip>
      )}
      <button
        type="button"
        aria-label={`Remove ${track.name}`}
        onDoubleClick={() => removeTrack(track.id)}
        title="Double click to remove track"
        className="text-zinc-700 hover:text-red-300"
      >
        <MoreHorizontal className="size-3.5" />
      </button>
    </div>
  );
}

function TrackLane({
  track,
  index,
  canvasWidth,
}: {
  track: Track;
  index: number;
  canvasWidth: number;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `track-${track.id}`,
    data: { trackId: track.id, trackType: track.type },
  });
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "absolute left-0 border-b panel-border transition-colors",
        isOver && "bg-lime-300/[.06]",
      )}
      style={{
        top: index * TRACK_HEIGHT,
        width: canvasWidth,
        height: TRACK_HEIGHT,
      }}
    >
      {track.clips.map((clip) => (
        <TimelineClip key={clip.id} clip={clip} track={track} />
      ))}
    </div>
  );
}

function TimelineClip({ clip, track }: { clip: Clip; track: Track }) {
  const { zoom, selectedClipId, selectClip, updateClip } = useEditorStore();
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: `clip-${clip.id}`,
      disabled: track.locked,
      data: {
        kind: "clip",
        clipId: clip.id,
        clipType: clip.type,
        start: clip.start,
      },
    });
  const left = secondsToPixels(clip.start, zoom);
  const width = Math.max(24, secondsToPixels(clip.duration, zoom));
  const colors =
    clip.type === "audio"
      ? "border-amber-300/30 bg-amber-300/15 text-amber-100"
      : clip.type === "text"
        ? "border-fuchsia-300/30 bg-fuchsia-300/15 text-fuchsia-100"
        : clip.type === "image"
          ? "border-sky-300/30 bg-sky-300/15 text-sky-100"
          : "border-lime-300/30 bg-lime-300/15 text-lime-100";
  function trim(side: "left" | "right", event: React.PointerEvent) {
    event.stopPropagation();
    const startX = event.clientX;
    const original = { start: clip.start, duration: clip.duration };
    const end = original.start + original.duration;
    const move = (pointer: PointerEvent) => {
      const delta = (pointer.clientX - startX) / (48 * zoom);
      if (side === "right")
        updateClip(clip.id, {
          duration: Math.max(0.1, original.duration + delta),
        });
      else {
        const next = Math.min(end - 0.1, Math.max(0, original.start + delta));
        updateClip(clip.id, { start: next, duration: end - next });
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  return (
    <div
      ref={setNodeRef}
      aria-label={`Select clip ${clip.name}`}
      {...listeners}
      {...attributes}
      onClick={(event) => {
        event.stopPropagation();
        selectClip(clip.id);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") selectClip(clip.id);
      }}
      className={cn(
        "group absolute top-1 flex h-9 cursor-grab items-center overflow-hidden rounded-md border px-2 text-[10px] font-semibold shadow-sm active:cursor-grabbing",
        colors,
        selectedClipId === clip.id && "clip-selected",
        track.locked && "cursor-not-allowed opacity-55",
      )}
      style={{
        left,
        width,
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.75 : 1,
        zIndex: isDragging ? 40 : 2,
      }}
    >
      <button
        type="button"
        aria-label={`Trim start of ${clip.name}`}
        onPointerDown={(event) => trim("left", event)}
        className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize bg-white/0 group-hover:bg-white/20"
      />
      <span className="truncate">{clip.name}</span>
      {clip.type === "audio" && (
        <span className="pointer-events-none absolute inset-x-2 bottom-1 flex h-2 items-end gap-px opacity-40">
          {Array.from({ length: 24 }, (_, index) => (
            <i
              key={index}
              className="w-px bg-current"
              style={{ height: `${30 + ((index * 37) % 70)}%` }}
            />
          ))}
        </span>
      )}
      <button
        type="button"
        aria-label={`Trim end of ${clip.name}`}
        onPointerDown={(event) => trim("right", event)}
        className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize bg-white/0 group-hover:bg-white/20"
      />
    </div>
  );
}

function Playhead({ x, height }: { x: number; height: number }) {
  const { zoom, setPlayhead } = useEditorStore();
  function drag(event: React.PointerEvent) {
    event.stopPropagation();
    const parent = event.currentTarget.parentElement;
    if (!parent) return;
    const bounds = parent.getBoundingClientRect();
    const move = (pointer: PointerEvent) =>
      setPlayhead((pointer.clientX - bounds.left) / (48 * zoom));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }
  return (
    <div
      onPointerDown={drag}
      className="absolute -top-6 z-50 w-px cursor-ew-resize bg-lime-300"
      style={{ left: x, height }}
    >
      <div className="absolute -left-[5px] top-0 h-0 w-0 border-x-[5px] border-t-[7px] border-x-transparent border-t-lime-300" />
    </div>
  );
}
