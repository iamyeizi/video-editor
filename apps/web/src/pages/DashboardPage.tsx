import { useEffect, useState } from "react";
import {
  ArrowRight,
  Clapperboard,
  Clock3,
  MoreHorizontal,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { ProjectSummary } from "@clipforge/shared";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function DashboardPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [newOpen, setNewOpen] = useState(false);
  const [name, setName] = useState("My next cut");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api
      .listProjects()
      .then(setProjects)
      .catch((error) => toast.error(error.message))
      .finally(() => setLoading(false));
  }, []);

  async function createProject() {
    setCreating(true);
    try {
      const project = await api.createProject(name.trim() || "Untitled cut");
      navigate(`/editor/${project.id}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not create project",
      );
      setCreating(false);
    }
  }

  async function removeProject(id: string) {
    if (!window.confirm("Delete this project and its saved timeline?")) return;
    try {
      await api.deleteProject(id);
      setProjects((items) => items.filter((item) => item.id !== id));
      toast.success("Project deleted");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not delete project",
      );
    }
  }

  return (
    <main className="dashboard-grid min-h-screen bg-[#090b0c]">
      <header className="flex h-16 items-center justify-between border-b border-white/8 px-8">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-lg bg-lime-300 text-zinc-950">
            <Clapperboard className="size-5" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">
            CLIPFORGE
          </span>
          <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] font-bold tracking-widest text-zinc-500">
            BETA
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm text-zinc-500">
          <Sparkles className="size-4 text-lime-300" />
          Built for quick social cuts
          <div className="ml-3 grid size-8 place-items-center rounded-full bg-zinc-800 text-xs font-bold text-zinc-300">
            DE
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1320px] px-10 py-14">
        <div className="reveal flex items-end justify-between border-b border-zinc-800 pb-10">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[.22em] text-lime-300">
              Your workspace
            </p>
            <h1 className="font-display max-w-2xl text-5xl font-bold leading-[1.05] tracking-[-.04em]">
              Make the cut.
              <br />
              <span className="text-zinc-600">Keep the momentum.</span>
            </h1>
          </div>
          <Button size="lg" onClick={() => setNewOpen(true)}>
            <Plus className="size-4" /> New project
          </Button>
        </div>

        <div className="mt-10 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent projects</h2>
          <span className="text-xs text-zinc-600">
            {projects.length} saved project{projects.length === 1 ? "" : "s"}
          </span>
        </div>
        {loading ? (
          <div className="mt-8 h-48 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40" />
        ) : projects.length === 0 ? (
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="mt-8 flex w-full items-center justify-center gap-4 rounded-xl border border-dashed border-zinc-700 py-20 text-zinc-500 transition-colors hover:border-lime-300/60 hover:bg-lime-300/[.03] hover:text-zinc-200"
          >
            <span className="grid size-12 place-items-center rounded-full bg-zinc-900">
              <Plus />
            </span>
            <span className="text-left">
              <b className="block text-sm text-zinc-200">
                Start your first edit
              </b>
              <small>Vertical 1080 × 1920 canvas, ready to go</small>
            </span>
          </button>
        ) : (
          <div className="mt-7 grid grid-cols-3 gap-5">
            {projects.map((project, index) => (
              <article
                key={project.id}
                style={{ animationDelay: `${index * 60}ms` }}
                className="reveal group overflow-hidden rounded-xl border border-zinc-800 bg-[#101314] transition-all hover:-translate-y-1 hover:border-zinc-600 hover:shadow-2xl hover:shadow-black/40"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/editor/${project.id}`)}
                  className="block w-full text-left"
                >
                  <div className="relative aspect-[16/8] overflow-hidden bg-[#15191a] p-6">
                    <div className="absolute inset-0 opacity-40 [background:radial-gradient(circle_at_30%_20%,#bef26422,transparent_36%),linear-gradient(135deg,transparent_40%,#ffffff08)]" />
                    <div
                      className={`mx-auto h-full rounded-md bg-zinc-950 shadow-xl ${project.settings.aspectRatio === "9:16" ? "w-[30%]" : project.settings.aspectRatio === "1:1" ? "w-[55%]" : "w-[70%]"}`}
                    >
                      <div className="h-1/2 bg-gradient-to-br from-zinc-700 to-zinc-900" />
                      <div className="p-2">
                        <div className="h-1 w-2/3 rounded bg-lime-300/70" />
                        <div className="mt-2 h-1 w-full rounded bg-zinc-700" />
                        <div className="mt-1 h-1 w-4/5 rounded bg-zinc-800" />
                      </div>
                    </div>
                    <span className="absolute bottom-3 right-3 rounded bg-black/70 px-2 py-1 text-[10px] text-zinc-300">
                      {project.settings.aspectRatio}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-zinc-100">
                          {project.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-zinc-600">
                          <Clock3 className="size-3" />
                          Edited{" "}
                          {new Date(project.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <MoreHorizontal className="size-4 text-zinc-600" />
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-zinc-800 pt-4 text-xs text-zinc-500">
                      <span>
                        {project.settings.width} × {project.settings.height} ·{" "}
                        {project.settings.fps} fps
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-zinc-300 group-hover:text-lime-300">
                        Open <ArrowRight className="size-3" />
                      </span>
                    </div>
                  </div>
                </button>
                <div className="flex justify-end border-t border-zinc-800 px-4 py-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-zinc-600 hover:text-red-300"
                    onClick={() => void removeProject(project.id)}
                  >
                    <Trash2 className="size-3.5" /> Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start a new cut</DialogTitle>
            <DialogDescription>
              We’ll create a 9:16 project. Canvas settings can be changed in the
              editor.
            </DialogDescription>
          </DialogHeader>
          <label
            htmlFor="new-project-name"
            className="space-y-2 text-xs font-semibold text-zinc-400"
          >
            Project name
            <Input
              id="new-project-name"
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void createProject();
              }}
            />
          </label>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setNewOpen(false)}>
              Cancel
            </Button>
            <Button disabled={creating} onClick={() => void createProject()}>
              {creating ? "Creating…" : "Create project"}
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
