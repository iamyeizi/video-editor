import type { AspectRatio } from "@clipforge/shared";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useEditorStore } from "@/stores/editorStore";
import { cn } from "@/lib/utils";

const ratios: Array<{ value: AspectRatio; width: number; height: number }> = [
  { value: "9:16", width: 1080, height: 1920 },
  { value: "16:9", width: 1920, height: 1080 },
  { value: "1:1", width: 1080, height: 1080 },
  { value: "4:5", width: 1080, height: 1350 },
];

export function ProjectSettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { project, updateProject } = useEditorStore();
  if (!project) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Project settings</DialogTitle>
          <DialogDescription>
            Set the output canvas. Existing transforms stay in project
            coordinates.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-xs font-semibold text-zinc-500">
              Aspect ratio
            </p>
            <div className="grid grid-cols-4 gap-2">
              {ratios.map((ratio) => (
                <button
                  type="button"
                  key={ratio.value}
                  onClick={() =>
                    updateProject({
                      settings: {
                        aspectRatio: ratio.value,
                        width: ratio.width,
                        height: ratio.height,
                      },
                    })
                  }
                  className={cn(
                    "rounded-lg border px-3 py-3 text-xs font-bold",
                    project.settings.aspectRatio === ratio.value
                      ? "border-lime-300 bg-lime-300/10 text-lime-300"
                      : "border-zinc-700 text-zinc-500 hover:border-zinc-500",
                  )}
                >
                  {ratio.value}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Width">
              <Input
                type="number"
                value={project.settings.width}
                onChange={(event) =>
                  updateProject({
                    settings: { width: Number(event.target.value) },
                  })
                }
              />
            </Field>
            <Field label="Height">
              <Input
                type="number"
                value={project.settings.height}
                onChange={(event) =>
                  updateProject({
                    settings: { height: Number(event.target.value) },
                  })
                }
              />
            </Field>
            <Field label="FPS">
              <Input
                type="number"
                min={12}
                max={120}
                value={project.settings.fps}
                onChange={(event) =>
                  updateProject({
                    settings: { fps: Number(event.target.value) },
                  })
                }
              />
            </Field>
          </div>
          <Field label="Canvas background">
            <div className="flex gap-2">
              <Input
                type="color"
                className="w-12"
                value={project.settings.backgroundColor}
                onChange={(event) =>
                  updateProject({
                    settings: { backgroundColor: event.target.value },
                  })
                }
              />
              <Input
                value={project.settings.backgroundColor}
                onChange={(event) =>
                  updateProject({
                    settings: { backgroundColor: event.target.value },
                  })
                }
              />
            </div>
          </Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="space-y-2 text-xs font-semibold text-zinc-500">
      {label}
      {children}
    </label>
  );
}
