import { useEffect, useState } from "react";
import {
	CheckCircle2,
	Download,
	Film,
	LoaderCircle,
	TriangleAlert,
} from "lucide-react";
import type { ExportRecord } from "@clipforge/shared";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { useEditorStore } from "@/stores/editorStore";

export function ExportDialog({
	open,
	onOpenChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const project = useEditorStore((state) => state.project);
	const [record, setRecord] = useState<ExportRecord>();
	const [starting, setStarting] = useState(false);
	useEffect(() => {
		if (!record || record.status === "completed" || record.status === "failed")
			return;
		const timer = window.setInterval(
			() =>
				api
					.getExport(record.id)
					.then(setRecord)
					.catch(() => undefined),
			1200,
		);
		return () => window.clearInterval(timer);
	}, [record]);
	async function start() {
		if (!project) return;
		setStarting(true);
		try {
			setRecord(await api.startExport(project.id));
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Could not start export",
			);
		} finally {
			setStarting(false);
		}
	}
	if (!project) return null;
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Export final cut</DialogTitle>
					<DialogDescription>
						Rendered server-side with H.264 video and AAC audio.
					</DialogDescription>
				</DialogHeader>
				<div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
					<div className="flex items-center gap-4">
						<div className="grid size-11 place-items-center rounded-lg bg-zinc-800">
							<Film className="size-5 text-lime-300" />
						</div>
						<div className="flex-1">
							<p className="text-sm font-semibold">{project.name}.mp4</p>
							<p className="mt-1 text-xs text-zinc-500">
								{project.settings.width} × {project.settings.height} ·{" "}
								{project.settings.fps} fps · H.264
							</p>
						</div>
					</div>
				</div>
				{record && (
					<div className="mt-5 space-y-3">
						<div className="flex justify-between text-xs">
							<span className="flex items-center gap-2 font-semibold capitalize text-zinc-300">
								{record.status === "completed" ? (
									<CheckCircle2 className="size-4 text-lime-300" />
								) : record.status === "failed" ? (
									<TriangleAlert className="size-4 text-red-300" />
								) : (
									<LoaderCircle className="size-4 animate-spin text-lime-300" />
								)}
								{record.status}
							</span>
							<span className="text-zinc-500">{record.progress}%</span>
						</div>
						<div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
							<div
								className="h-full bg-lime-300 transition-all"
								style={{ width: `${record.progress}%` }}
							/>
						</div>
						{record.errorMessage && (
							<p className="text-xs text-red-300">{record.errorMessage}</p>
						)}
					</div>
				)}
				<div className="mt-6 flex justify-end">
					{record?.status === "completed" ? (
						<Button asChild>
							<a href={`/api/exports/${record.id}/download`}>
								<Download className="size-4" /> Download MP4
							</a>
						</Button>
					) : (
						<Button
							disabled={
								starting ||
								record?.status === "queued" ||
								record?.status === "processing"
							}
							onClick={() => void start()}
						>
							{starting
								? "Queueing…"
								: record?.status === "failed"
									? "Try again"
									: "Start export"}
						</Button>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
