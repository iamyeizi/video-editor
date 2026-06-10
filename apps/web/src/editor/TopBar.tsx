import {
  ArrowLeft,
  Check,
  ChevronDown,
  CloudOff,
  Download,
  LoaderCircle,
  Settings2,
  TriangleAlert,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip } from "@/components/ui/tooltip";
import { useEditorStore } from "@/stores/editorStore";
import { ExportDialog } from "./ExportDialog";
import { ProjectSettingsDialog } from "./ProjectSettingsDialog";

const statusMap = {
  saved: { icon: Check, text: "Saved", className: "text-zinc-500" },
  unsaved: { icon: ChevronDown, text: "Unsaved", className: "text-amber-300" },
  saving: { icon: LoaderCircle, text: "Saving", className: "text-zinc-400" },
  error: { icon: TriangleAlert, text: "Save error", className: "text-red-300" },
  offline: {
    icon: CloudOff,
    text: "Offline draft",
    className: "text-amber-300",
  },
};

export function TopBar({ onSave }: { onSave: () => Promise<void> }) {
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const { project, saveStatus, updateProject } = useEditorStore();
  if (!project) return null;
  const StatusIcon = statusMap[saveStatus].icon;
  return (
    <header className="flex items-center justify-between border-b panel-border bg-[#0d1011] px-3">
      <div className="flex min-w-0 items-center gap-2">
        <Tooltip label="Back to projects">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
            <ArrowLeft className="size-4" />
          </Button>
        </Tooltip>
        <div className="mx-1 h-5 w-px bg-zinc-800" />
        <div className="grid size-7 place-items-center rounded-md bg-lime-300 font-display text-xs font-bold text-zinc-950">
          CF
        </div>
        <Input
          aria-label="Project name"
          className="h-8 w-52 border-transparent bg-transparent px-2 font-semibold hover:border-zinc-700 focus:bg-zinc-900"
          value={project.name}
          onChange={(event) => updateProject({ name: event.target.value })}
        />
        <button
          type="button"
          onClick={() => void onSave()}
          className={`flex items-center gap-1.5 text-[11px] ${statusMap[saveStatus].className}`}
        >
          <StatusIcon
            className={`size-3 ${saveStatus === "saving" ? "animate-spin" : ""}`}
          />
          {statusMap[saveStatus].text}
        </button>
      </div>
      <div className="absolute left-1/2 flex -translate-x-1/2 items-center rounded-md border border-zinc-800 bg-zinc-900/70 p-1 text-[11px] text-zinc-500">
        <span className="rounded bg-zinc-800 px-2 py-1 font-semibold text-zinc-200">
          Edit
        </span>
        <span className="px-2 py-1">Review</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="mr-2 text-[11px] text-zinc-600">
          {project.settings.width} × {project.settings.height} ·{" "}
          {project.settings.fps} fps
        </span>
        <Tooltip label="Project settings">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings2 className="size-4" />
          </Button>
        </Tooltip>
        <Button onClick={() => setExportOpen(true)}>
          <Download className="size-4" /> Export
        </Button>
      </div>
      <ProjectSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
      />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </header>
  );
}
