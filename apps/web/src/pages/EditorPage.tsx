import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { pixelsToSeconds } from "@clipforge/shared";
import { api } from "@/lib/api";
import { getLocalDraft, saveLocalDraft } from "@/services/localProjectStore";
import { useEditorStore } from "@/stores/editorStore";
import { EditorLayout } from "@/editor/EditorLayout";

export function EditorPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const remoteTimer = useRef<number | undefined>(undefined);
  const localTimer = useRef<number | undefined>(undefined);
  const frame = useRef<number | undefined>(undefined);
  const previousTime = useRef<number | undefined>(undefined);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );
  const {
    project,
    saveStatus,
    isPlaying,
    zoom,
    setProject,
    setSaveStatus,
    setPlayhead,
    setPlaying,
    addAssetClip,
    moveClip,
  } = useEditorStore();

  useEffect(() => {
    if (!projectId) return;
    Promise.allSettled([
      api.getProject(projectId),
      getLocalDraft(projectId),
    ]).then(([remote, local]) => {
      const remoteProject =
        remote.status === "fulfilled" ? remote.value : undefined;
      const localProject =
        local.status === "fulfilled" ? local.value : undefined;
      const chosen =
        localProject &&
        (!remoteProject ||
          new Date(localProject.updatedAt) > new Date(remoteProject.updatedAt))
          ? localProject
          : remoteProject;
      if (!chosen) {
        toast.error("Project could not be opened");
        navigate("/");
        return;
      }
      setProject(chosen);
      if (chosen === localProject && remote.status === "rejected")
        setSaveStatus("offline");
      setLoading(false);
    });
  }, [navigate, projectId, setProject, setSaveStatus]);

  const saveNow = useCallback(async () => {
    const current = useEditorStore.getState().project;
    if (!current) return;
    window.clearTimeout(remoteTimer.current);
    window.clearTimeout(localTimer.current);
    await saveLocalDraft({
      ...current,
      playhead: useEditorStore.getState().playhead,
    });
    if (!navigator.onLine) {
      setSaveStatus("offline");
      return;
    }
    setSaveStatus("saving");
    try {
      await api.saveProject({
        ...current,
        playhead: useEditorStore.getState().playhead,
      });
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [setSaveStatus]);

  useEffect(() => {
    if (!project || saveStatus !== "unsaved") return;
    window.clearTimeout(localTimer.current);
    window.clearTimeout(remoteTimer.current);
    localTimer.current = window.setTimeout(
      () =>
        void saveLocalDraft({
          ...project,
          playhead: useEditorStore.getState().playhead,
        }),
      80,
    );
    remoteTimer.current = window.setTimeout(() => void saveNow(), 1500);
    return () => {
      window.clearTimeout(localTimer.current);
      window.clearTimeout(remoteTimer.current);
    };
  }, [project, saveNow, saveStatus]);

  useEffect(() => {
    if (!isPlaying || !project) {
      previousTime.current = undefined;
      if (frame.current) cancelAnimationFrame(frame.current);
      return;
    }
    const tick = (time: number) => {
      const delta = previousTime.current
        ? (time - previousTime.current) / 1000
        : 0;
      previousTime.current = time;
      const state = useEditorStore.getState();
      const next = state.playhead + delta;
      if (next >= (state.project?.duration ?? 0)) {
        state.setPlayhead(0);
        state.setPlaying(false);
        return;
      }
      state.setPlayhead(next);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [isPlaying, project]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.matches("input, textarea, [contenteditable=true]")) return;
      if (event.code === "Space") {
        event.preventDefault();
        setPlaying(!useEditorStore.getState().isPlaying);
      }
      if (event.key === "Delete" || event.key === "Backspace")
        useEditorStore.getState().deleteSelectedClip();
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void saveNow();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [saveNow, setPlaying]);

  function handleDragEnd(event: DragEndEvent) {
    if (!event.over) return;
    const trackId = event.over.data.current?.trackId as string | undefined;
    if (!trackId) return;
    const data = event.active.data.current;
    if (data?.kind === "asset")
      addAssetClip(
        data.assetId as string,
        trackId,
        useEditorStore.getState().playhead,
      );
    if (data?.kind === "clip")
      moveClip(
        data.clipId as string,
        trackId,
        Math.max(0, Number(data.start) + pixelsToSeconds(event.delta.x, zoom)),
      );
  }

  if (loading || !project)
    return (
      <div className="grid min-h-screen place-items-center bg-[#090b0c]">
        <div className="text-center">
          <div className="mx-auto size-8 animate-spin rounded-full border-2 border-zinc-800 border-t-lime-300" />
          <p className="mt-4 text-xs font-semibold tracking-widest text-zinc-600">
            OPENING TIMELINE
          </p>
        </div>
      </div>
    );
  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <EditorLayout onSave={saveNow} />
    </DndContext>
  );
}
