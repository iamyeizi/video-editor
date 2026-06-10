import { useRef, useState } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
	Bot,
	Captions,
	FileAudio,
	Image,
	Music2,
	Plus,
	Sparkles,
	Type,
	Upload,
	Video,
	WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import type { Asset } from "@clipforge/shared";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { getAssetPreviewPath } from "@/lib/assets";
import { cn, formatBytes, formatTime } from "@/lib/utils";
import { useEditorStore } from "@/stores/editorStore";

export function LeftPanel() {
	return (
		<aside className="min-h-0 overflow-hidden border-r panel-border bg-[#0d1011]">
			<Tabs defaultValue="media" className="flex h-full flex-col">
				<TabsList className="grid h-12 grid-cols-4 border-b panel-border px-2">
					<TabsTrigger value="media">Media</TabsTrigger>
					<TabsTrigger value="text">Text</TabsTrigger>
					<TabsTrigger value="audio">Audio</TabsTrigger>
					<TabsTrigger value="ai">AI</TabsTrigger>
				</TabsList>
				<TabsContent value="media" className="min-h-0 flex-1">
					<MediaLibrary />
				</TabsContent>
				<TabsContent value="text" className="min-h-0 flex-1">
					<TextTools />
				</TabsContent>
				<TabsContent value="audio" className="min-h-0 flex-1">
					<AudioTools />
				</TabsContent>
				<TabsContent value="ai" className="min-h-0 flex-1">
					<AiTools />
				</TabsContent>
			</Tabs>
		</aside>
	);
}

function MediaLibrary() {
	const input = useRef<HTMLInputElement>(null);
	const [uploading, setUploading] = useState(false);
	const { project, addAsset, addAssetClip } = useEditorStore();
	if (!project) return null;
	async function upload(files: FileList | File[]) {
		setUploading(true);
		for (const file of Array.from(files)) {
			try {
				const asset = await api.uploadAsset(project!.id, file);
				addAsset(asset);
				toast.success(`${file.name} imported`);
			} catch (error) {
				toast.error(
					error instanceof Error
						? error.message
						: `Could not import ${file.name}`,
				);
			}
		}
		setUploading(false);
	}
	return (
		<div className="flex h-full flex-col">
			<div className="p-3">
				<input
					ref={input}
					aria-label="Choose media files"
					className="hidden"
					type="file"
					multiple
					accept="video/*,image/*,audio/*"
					onChange={(event) =>
						event.target.files && void upload(event.target.files)
					}
				/>
				<button
					type="button"
					onClick={() => input.current?.click()}
					onDragOver={(event) => event.preventDefault()}
					onDrop={(event) => {
						event.preventDefault();
						void upload(event.dataTransfer.files);
					}}
					className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-zinc-700 bg-zinc-900/40 py-4 text-xs font-semibold text-zinc-400 transition-colors hover:border-lime-300/50 hover:text-lime-300"
				>
					<Upload className="size-4" />
					{uploading ? "Importing media…" : "Import or drop media"}
				</button>
			</div>
			<div className="flex items-center justify-between px-3 pb-2">
				<span className="text-[10px] font-bold uppercase tracking-[.18em] text-zinc-600">
					Project media
				</span>
				<span className="text-[10px] text-zinc-600">
					{project.assets.length} files
				</span>
			</div>
			<div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-y-auto px-3 pb-3">
				{project.assets.length === 0 ? (
					<div className="col-span-2 py-12 text-center text-xs leading-5 text-zinc-600">
						<Image className="mx-auto mb-3 size-7 opacity-50" />
						Your imported clips,
						<br />
						images and audio live here.
					</div>
				) : (
					project.assets.map((asset) => (
						<AssetCard
							key={asset.id}
							asset={asset}
							onAdd={() => addAssetClip(asset.id)}
						/>
					))
				)}
			</div>
		</div>
	);
}

function AssetCard({ asset, onAdd }: { asset: Asset; onAdd: () => void }) {
	const { attributes, listeners, setNodeRef, transform, isDragging } =
		useDraggable({
			id: `asset-${asset.id}`,
			data: { kind: "asset", assetId: asset.id },
		});
	const selectAsset = useEditorStore((state) => state.selectAsset);
	const selected = useEditorStore(
		(state) => state.selectedAssetId === asset.id,
	);
	const Icon =
		asset.type === "video" ? Video : asset.type === "audio" ? FileAudio : Image;
	return (
		<div
			ref={setNodeRef}
			aria-label={`Select ${asset.name}`}
			style={{
				transform: CSS.Translate.toString(transform),
				opacity: isDragging ? 0.55 : 1,
			}}
			{...listeners}
			{...attributes}
			onClick={() => selectAsset(asset.id)}
			onDoubleClick={onAdd}
			onKeyDown={(event) => {
				if (event.key === "Enter") selectAsset(asset.id);
			}}
			className={cn(
				"group min-w-0 cursor-grab overflow-hidden rounded-lg border bg-zinc-900 active:cursor-grabbing",
				selected ? "border-lime-300" : "border-zinc-800 hover:border-zinc-600",
			)}
		>
			<div className="relative aspect-video overflow-hidden bg-zinc-950">
				{getAssetPreviewPath(asset) ? (
					<img
						src={api.mediaUrl(getAssetPreviewPath(asset))}
						alt=""
						className="size-full object-cover"
					/>
				) : (
					<div className="grid size-full place-items-center">
						<Icon className="size-7 text-zinc-600" />
					</div>
				)}
				<span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] text-zinc-300">
					{asset.duration
						? formatTime(asset.duration).slice(0, 5)
						: asset.type.toUpperCase()}
				</span>
				<button
					type="button"
					aria-label={`Add ${asset.name} to timeline`}
					onPointerDown={(event) => event.stopPropagation()}
					onClick={(event) => {
						event.stopPropagation();
						onAdd();
					}}
					className="absolute right-1 top-1 grid size-6 place-items-center rounded bg-lime-300 text-zinc-950 opacity-0 shadow transition-opacity group-hover:opacity-100"
				>
					<Plus className="size-3.5" />
				</button>
			</div>
			<div className="p-2">
				<p className="truncate text-[11px] font-semibold text-zinc-300">
					{asset.name}
				</p>
				<p className="mt-1 text-[9px] text-zinc-600">
					{formatBytes(asset.sizeBytes)}
				</p>
			</div>
		</div>
	);
}

function TextTools() {
	const { project, addTextClip, setPlayhead, selectClip } = useEditorStore();
	const textClips =
		project?.tracks
			.filter((track) => track.type === "text")
			.flatMap((track) => track.clips) ?? [];
	return (
		<div className="h-full overflow-y-auto p-3">
			<Button className="w-full" onClick={addTextClip}>
				<Type className="size-4" /> Add text
			</Button>
			<button
				type="button"
				onClick={addTextClip}
				className="mt-4 w-full rounded-lg border border-zinc-800 bg-zinc-900/40 p-5 text-center hover:border-zinc-600"
			>
				<span className="font-display text-xl font-bold">Headline</span>
				<span className="mt-2 block text-[10px] text-zinc-600">
					Bold social title
				</span>
			</button>
			<div className="mt-6 flex items-center justify-between">
				<span className="text-[10px] font-bold uppercase tracking-[.18em] text-zinc-600">
					Subtitles
				</span>
				<Button variant="ghost" size="sm" onClick={addTextClip}>
					<Plus className="size-3" /> Add subtitle
				</Button>
			</div>
			<div className="mt-2 space-y-1">
				{textClips.map((clip) => (
					<button
						type="button"
						key={clip.id}
						onClick={() => {
							selectClip(clip.id);
							setPlayhead(clip.start);
						}}
						className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left hover:bg-zinc-800"
					>
						<Captions className="size-3.5 text-zinc-600" />
						<span className="min-w-0 flex-1 truncate text-xs text-zinc-300">
							{clip.text?.value}
						</span>
						<span className="text-[9px] text-zinc-600">
							{clip.start.toFixed(1)}s
						</span>
					</button>
				))}
			</div>
		</div>
	);
}

function AudioTools() {
	const { project, addAssetClip } = useEditorStore();
	const audio = project?.assets.filter((asset) => asset.type === "audio") ?? [];
	return (
		<div className="h-full overflow-y-auto p-3">
			<div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4">
				<Music2 className="size-5 text-lime-300" />
				<h3 className="mt-3 text-sm font-semibold">Sound layer</h3>
				<p className="mt-1 text-xs leading-5 text-zinc-600">
					Import music or voice-over in Media, then place it on the audio track.
				</p>
			</div>
			<div className="mt-5 space-y-1">
				{audio.map((asset) => (
					<button
						type="button"
						key={asset.id}
						onClick={() => addAssetClip(asset.id)}
						className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-zinc-800"
					>
						<FileAudio className="size-4 text-lime-300" />
						<span className="min-w-0 flex-1 truncate text-xs">
							{asset.name}
						</span>
						<Plus className="size-3 text-zinc-600" />
					</button>
				))}
			</div>
			<Button
				variant="outline"
				className="mt-5 w-full"
				onClick={() =>
					toast.info("Audio extraction is prepared for a later worker job.")
				}
			>
				Detach video audio
			</Button>
		</div>
	);
}

const aiTools = [
	{ id: "auto-captions", label: "Auto captions", icon: Captions },
	{ id: "remove-silence", label: "Remove silence", icon: WandSparkles },
	{ id: "text-to-speech", label: "Text to speech", icon: Bot },
	{ id: "auto-resize", label: "Auto resize", icon: Sparkles },
	{ id: "remove-background", label: "Remove background", icon: Image },
	{ id: "beat-sync", label: "Beat sync", icon: Music2 },
];
function AiTools() {
	const project = useEditorStore((state) => state.project);
	async function run(id: string) {
		if (!project) return;
		if (["remove-background", "beat-sync"].includes(id)) {
			toast.info("Not implemented yet");
			return;
		}
		try {
			const result = await api.aiAction(project.id, id);
			toast.info(result.message);
		} catch {
			toast.info("Not implemented yet");
		}
	}
	return (
		<div className="h-full overflow-y-auto p-3">
			<div className="mb-4 rounded-lg border border-lime-300/15 bg-lime-300/[.04] p-4">
				<Sparkles className="size-5 text-lime-300" />
				<p className="mt-3 text-xs leading-5 text-zinc-400">
					Automation hooks are wired into the project API. Processing models
					come next.
				</p>
			</div>
			<div className="space-y-1">
				{aiTools.map(({ id, label, icon: Icon }) => (
					<button
						type="button"
						key={id}
						onClick={() => void run(id)}
						className="flex w-full items-center gap-3 rounded-lg border border-transparent px-3 py-3 text-left hover:border-zinc-800 hover:bg-zinc-900"
					>
						<Icon className="size-4 text-zinc-500" />
						<span className="flex-1 text-xs font-semibold text-zinc-300">
							{label}
						</span>
						<span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[8px] font-bold tracking-wider text-zinc-600">
							SOON
						</span>
					</button>
				))}
			</div>
		</div>
	);
}
