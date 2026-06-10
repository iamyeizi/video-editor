import { useEffect, useRef } from "react";
import { Maximize2, Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import type { Clip } from "@clipforge/shared";
import { getActiveClipsAtTime, interpolateProperty } from "@clipforge/shared";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { api } from "@/lib/api";
import { cn, formatTime } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";

export function PreviewPanel() {
  const {
    project,
    playhead,
    isPlaying,
    selectedClipId,
    setPlaying,
    setPlayhead,
    selectClip,
    updateClip,
  } = useEditorStore();
  const stage = useRef<HTMLDivElement>(null);
  if (!project) return null;
  const active = getActiveClipsAtTime(project, playhead);
  const ratio = project.settings.width / project.settings.height;
  function startMove(event: React.PointerEvent, clip: Clip) {
    event.preventDefault();
    event.stopPropagation();
    selectClip(clip.id);
    const bounds = stage.current?.getBoundingClientRect();
    if (!bounds) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const original = clip.transform;
    const onMove = (move: PointerEvent) =>
      updateClip(clip.id, {
        transform: {
          x:
            original.x +
            (move.clientX - startX) * (project!.settings.width / bounds.width),
          y:
            original.y +
            (move.clientY - startY) *
              (project!.settings.height / bounds.height),
        },
      });
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }
  return (
    <section className="flex min-h-0 flex-col bg-[#0a0c0d]">
      <div className="flex h-10 items-center justify-between border-b panel-border px-4">
        <span className="text-[10px] font-bold uppercase tracking-[.18em] text-zinc-600">
          Program monitor
        </span>
        <div className="flex items-center gap-1 text-[10px] text-zinc-600">
          <span>Fit</span>
          <span className="rounded bg-zinc-900 px-1.5 py-0.5">42%</span>
        </div>
      </div>
      <div
        className="checkerboard relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-7"
        onClick={() => selectClip(undefined)}
      >
        <div
          ref={stage}
          className="preview-stage relative max-h-full max-w-full overflow-hidden bg-black"
          style={{
            aspectRatio: String(ratio),
            height: ratio <= 1 ? "94%" : "auto",
            width: ratio > 1 ? "88%" : "auto",
            backgroundColor: project.settings.backgroundColor,
            containerType: "size",
          }}
          onClick={(event) => event.stopPropagation()}
        >
          {active.map((clip) => (
            <ActiveClip
              key={clip.id}
              clip={clip}
              playhead={playhead}
              playing={isPlaying}
              selected={clip.id === selectedClipId}
              onPointerDown={(event) => startMove(event, clip)}
            />
          ))}
          {active.length === 0 && (
            <div className="absolute inset-0 grid place-items-center">
              <div className="text-center text-zinc-700">
                <Play className="mx-auto size-8" />
                <p className="mt-2 text-[10px] font-bold uppercase tracking-widest">
                  Empty frame
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="flex h-12 items-center justify-center gap-4 border-t panel-border bg-[#0d1011]">
        <span className="w-20 text-right font-mono text-[11px] text-zinc-500">
          {formatTime(playhead)}
        </span>
        <Tooltip label="Restart">
          <Button variant="ghost" size="icon" onClick={() => setPlayhead(0)}>
            <RotateCcw className="size-3.5" />
          </Button>
        </Tooltip>
        <Button
          size="icon"
          className="rounded-full"
          onClick={() => setPlaying(!isPlaying)}
        >
          {isPlaying ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="ml-0.5 size-4 fill-current" />
          )}
        </Button>
        <Tooltip label="Preview volume">
          <Button variant="ghost" size="icon">
            <Volume2 className="size-4" />
          </Button>
        </Tooltip>
        <span className="w-20 font-mono text-[11px] text-zinc-600">
          {formatTime(project.duration)}
        </span>
        <Tooltip label="Fullscreen preview">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => stage.current?.requestFullscreen()}
          >
            <Maximize2 className="size-4" />
          </Button>
        </Tooltip>
      </div>
    </section>
  );
}

function ActiveClip({
  clip,
  playhead,
  playing,
  selected,
  onPointerDown,
}: {
  clip: Clip;
  playhead: number;
  playing: boolean;
  selected: boolean;
  onPointerDown: (event: React.PointerEvent) => void;
}) {
  const project = useEditorStore((state) => state.project)!;
  const asset = project.assets.find((item) => item.id === clip.assetId);
  const localTime = playhead - clip.start;
  const x = interpolateProperty(clip, "x", localTime) ?? clip.transform.x;
  const y = interpolateProperty(clip, "y", localTime) ?? clip.transform.y;
  const scale =
    interpolateProperty(clip, "scale", localTime) ?? clip.transform.scale;
  const rotation =
    interpolateProperty(clip, "rotation", localTime) ?? clip.transform.rotation;
  const opacity =
    interpolateProperty(clip, "opacity", localTime) ?? clip.transform.opacity;
  const effects = new Map(
    (clip.effects ?? []).map((effect) => [effect.type, effect.value]),
  );
  const filter = `brightness(${1 + (effects.get("brightness") ?? 0)}) contrast(${effects.get("contrast") ?? 1}) saturate(${effects.get("saturation") ?? 1}) blur(${effects.get("blur") ?? 0}px) grayscale(${effects.get("grayscale") ?? 0})`;
  const style: React.CSSProperties = {
    transform: `translate(${(x / project.settings.width) * 100}%, ${(y / project.settings.height) * 100}%) scale(${scale}) rotate(${rotation}deg)`,
    opacity,
    filter,
  };
  if (clip.type === "text" && clip.text)
    return (
      <div
        onPointerDown={onPointerDown}
        className={cn(
          "absolute left-1/2 top-1/2 max-w-[90%] -translate-x-1/2 -translate-y-1/2 cursor-move select-none whitespace-pre-wrap",
          selected && "outline outline-1 outline-lime-300 outline-offset-4",
        )}
        style={{
          ...style,
          color: clip.text.color,
          backgroundColor: clip.text.backgroundColor,
          fontFamily: clip.text.fontFamily,
          fontSize: `${(clip.text.fontSize / project.settings.height) * 100}cqh`,
          fontWeight: clip.text.fontWeight,
          textAlign: clip.text.align,
          textShadow: clip.text.shadow
            ? "0 3px 14px rgba(0,0,0,.7)"
            : undefined,
          WebkitTextStroke: clip.text.strokeWidth
            ? `${clip.text.strokeWidth}px ${clip.text.strokeColor}`
            : undefined,
        }}
      >
        {clip.text.value}
      </div>
    );
  if (!asset) return null;
  if (clip.type === "audio")
    return (
      <SyncedAudio
        url={api.mediaUrl(asset.url)}
        clip={clip}
        playhead={playhead}
        playing={playing}
      />
    );
  if (clip.type === "image")
    return (
      <img
        onPointerDown={onPointerDown}
        src={api.mediaUrl(asset.url)}
        alt=""
        draggable={false}
        className={cn(
          "absolute inset-0 size-full cursor-move object-contain",
          selected &&
            "outline outline-1 outline-lime-300 outline-offset-[-2px]",
        )}
        style={style}
      />
    );
  return (
    <SyncedVideo
      url={api.mediaUrl(asset.url)}
      clip={clip}
      playhead={playhead}
      playing={playing}
      style={style}
      selected={selected}
      onPointerDown={onPointerDown}
    />
  );
}

function SyncedVideo({
  url,
  clip,
  playhead,
  playing,
  style,
  selected,
  onPointerDown,
}: {
  url: string;
  clip: Clip;
  playhead: number;
  playing: boolean;
  style: React.CSSProperties;
  selected: boolean;
  onPointerDown: (event: React.PointerEvent) => void;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const target = Math.max(0, playhead - clip.start + (clip.sourceStart ?? 0));
    if (Math.abs(node.currentTime - target) > 0.18) node.currentTime = target;
    if (playing) void node.play().catch(() => undefined);
    else node.pause();
  }, [clip.sourceStart, clip.start, playhead, playing]);
  return (
    <video
      ref={ref}
      src={url}
      muted={clip.audio?.muted ?? false}
      playsInline
      onPointerDown={onPointerDown}
      className={cn(
        "absolute inset-0 size-full cursor-move object-contain",
        selected && "outline outline-1 outline-lime-300 outline-offset-[-2px]",
      )}
      style={style}
    />
  );
}

function SyncedAudio({
  url,
  clip,
  playhead,
  playing,
}: {
  url: string;
  clip: Clip;
  playhead: number;
  playing: boolean;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.volume = Math.min(1, Math.max(0, clip.audio?.volume ?? 1));
    node.muted = clip.audio?.muted ?? false;
    const target = Math.max(0, playhead - clip.start + (clip.sourceStart ?? 0));
    if (Math.abs(node.currentTime - target) > 0.18) node.currentTime = target;
    if (playing) void node.play().catch(() => undefined);
    else node.pause();
  }, [
    clip.audio?.muted,
    clip.audio?.volume,
    clip.sourceStart,
    clip.start,
    playhead,
    playing,
  ]);
  return <audio ref={ref} src={url} />;
}
