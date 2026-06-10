import {
  ChevronDown,
  CirclePlus,
  Diamond,
  Gauge,
  Layers3,
  SlidersHorizontal,
  Sparkles,
  Type,
  Volume2,
} from "lucide-react";
import type { ClipEffect, KeyframeProperty } from "@clipforge/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEditorStore, selectedClip } from "@/stores/editorStore";

export function InspectorPanel() {
  const { project, selectedClipId, selectedAssetId } = useEditorStore();
  const clip = selectedClip(project, selectedClipId);
  const asset = project?.assets.find((item) => item.id === selectedAssetId);
  return (
    <aside className="min-h-0 overflow-hidden border-l panel-border bg-[#0d1011]">
      <div className="flex h-10 items-center justify-between border-b panel-border px-4">
        <span className="text-[10px] font-bold uppercase tracking-[.18em] text-zinc-600">
          Inspector
        </span>
        <ChevronDown className="size-3 text-zinc-700" />
      </div>
      {clip ? (
        <Tabs
          defaultValue="properties"
          className="flex h-[calc(100%-40px)] flex-col"
        >
          <TabsList className="grid grid-cols-3 border-b panel-border p-2">
            <TabsTrigger value="properties">Properties</TabsTrigger>
            <TabsTrigger value="effects">Effects</TabsTrigger>
            <TabsTrigger value="motion">Motion</TabsTrigger>
          </TabsList>
          <TabsContent
            value="properties"
            className="min-h-0 flex-1 overflow-y-auto"
          >
            <Properties clipId={clip.id} />
          </TabsContent>
          <TabsContent
            value="effects"
            className="min-h-0 flex-1 overflow-y-auto"
          >
            <Effects clipId={clip.id} />
          </TabsContent>
          <TabsContent
            value="motion"
            className="min-h-0 flex-1 overflow-y-auto"
          >
            <Motion clipId={clip.id} />
          </TabsContent>
        </Tabs>
      ) : asset ? (
        <div className="p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-zinc-600">
            Selected asset
          </p>
          <h3 className="mt-3 break-words text-sm font-semibold">
            {asset.name}
          </h3>
          <dl className="mt-5 space-y-3 text-xs text-zinc-500">
            <Info label="Type" value={asset.type} />
            <Info
              label="Size"
              value={`${asset.width ?? "—"} × ${asset.height ?? "—"}`}
            />
            <Info
              label="Duration"
              value={
                asset.duration
                  ? `${asset.duration.toFixed(2)} s`
                  : "Still image"
              }
            />
          </dl>
        </div>
      ) : (
        <EmptyInspector />
      )}
    </aside>
  );
}

function Properties({ clipId }: { clipId: string }) {
  const { project, updateClip } = useEditorStore();
  const clip = selectedClip(project, clipId);
  if (!clip) return null;
  return (
    <div className="divide-y divide-zinc-800">
      <Section icon={Layers3} title="Timing">
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="Start"
            value={clip.start}
            step={0.1}
            onChange={(start) => updateClip(clipId, { start })}
          />
          <NumberField
            label="Duration"
            value={clip.duration}
            step={0.1}
            onChange={(duration) => updateClip(clipId, { duration })}
          />
        </div>
      </Section>
      <Section icon={SlidersHorizontal} title="Transform">
        <div className="grid grid-cols-2 gap-2">
          <NumberField
            label="Position X"
            value={clip.transform.x}
            onChange={(x) => updateClip(clipId, { transform: { x } })}
          />
          <NumberField
            label="Position Y"
            value={clip.transform.y}
            onChange={(y) => updateClip(clipId, { transform: { y } })}
          />
          <NumberField
            label="Scale"
            value={clip.transform.scale}
            step={0.05}
            onChange={(scale) => updateClip(clipId, { transform: { scale } })}
          />
          <NumberField
            label="Rotation"
            value={clip.transform.rotation}
            onChange={(rotation) =>
              updateClip(clipId, { transform: { rotation } })
            }
          />
        </div>
        <RangeField
          label="Opacity"
          value={clip.transform.opacity}
          min={0}
          max={1}
          step={0.01}
          onChange={(opacity) => updateClip(clipId, { transform: { opacity } })}
        />
      </Section>
      {clip.text && (
        <Section icon={Type} title="Text">
          <label className="block text-[10px] font-semibold text-zinc-600">
            Content
            <textarea
              value={clip.text.value}
              onChange={(event) =>
                updateClip(clipId, { text: { value: event.target.value } })
              }
              className="mt-2 min-h-20 w-full resize-none rounded-md border border-zinc-700 bg-zinc-900 p-3 text-sm text-zinc-100 outline-none focus:border-lime-300/60"
            />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <NumberField
              label="Size"
              value={clip.text.fontSize}
              onChange={(fontSize) =>
                updateClip(clipId, { text: { fontSize } })
              }
            />
            <ColorField
              label="Color"
              value={clip.text.color}
              onChange={(color) => updateClip(clipId, { text: { color } })}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <SelectField
              label="Weight"
              value={clip.text.fontWeight ?? "normal"}
              options={["normal", "medium", "semibold", "bold"]}
              onChange={(fontWeight) =>
                updateClip(clipId, {
                  text: {
                    fontWeight: fontWeight as NonNullable<
                      typeof clip.text
                    >["fontWeight"],
                  },
                })
              }
            />
            <SelectField
              label="Align"
              value={clip.text.align}
              options={["left", "center", "right"]}
              onChange={(align) =>
                updateClip(clipId, {
                  text: { align: align as "left" | "center" | "right" },
                })
              }
            />
          </div>
          <label className="mt-3 flex items-center justify-between text-xs text-zinc-400">
            Drop shadow
            <input
              type="checkbox"
              checked={clip.text.shadow ?? false}
              onChange={(event) =>
                updateClip(clipId, { text: { shadow: event.target.checked } })
              }
            />
          </label>
        </Section>
      )}
      {clip.audio && (
        <Section icon={Volume2} title="Audio">
          <RangeField
            label="Volume"
            value={clip.audio.volume}
            min={0}
            max={2}
            step={0.01}
            onChange={(volume) => updateClip(clipId, { audio: { volume } })}
          />
          <label className="mt-3 flex items-center justify-between text-xs text-zinc-400">
            Muted
            <input
              type="checkbox"
              checked={clip.audio.muted}
              onChange={(event) =>
                updateClip(clipId, { audio: { muted: event.target.checked } })
              }
            />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <NumberField
              label="Fade in"
              value={clip.audio.fadeIn}
              step={0.1}
              onChange={(fadeIn) => updateClip(clipId, { audio: { fadeIn } })}
            />
            <NumberField
              label="Fade out"
              value={clip.audio.fadeOut}
              step={0.1}
              onChange={(fadeOut) => updateClip(clipId, { audio: { fadeOut } })}
            />
          </div>
        </Section>
      )}
    </div>
  );
}

const effectConfig: Array<{
  type: ClipEffect["type"];
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { type: "brightness", label: "Brightness", min: -1, max: 1, step: 0.01 },
  { type: "contrast", label: "Contrast", min: 0, max: 2, step: 0.01 },
  { type: "saturation", label: "Saturation", min: 0, max: 3, step: 0.01 },
  { type: "blur", label: "Blur", min: 0, max: 20, step: 0.1 },
  { type: "grayscale", label: "Grayscale", min: 0, max: 1, step: 0.01 },
];
const KEYFRAME_PROPERTIES: KeyframeProperty[] = ["x", "y", "scale", "opacity"];
function Effects({ clipId }: { clipId: string }) {
  const { project, addEffect, updateEffect } = useEditorStore();
  const clip = selectedClip(project, clipId);
  if (!clip) return null;
  return (
    <div className="p-4">
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
        <Gauge className="size-4 text-lime-300" />
        <p className="mt-2 text-xs leading-5 text-zinc-500">
          CSS preview and matching FFmpeg filters are applied during export.
        </p>
      </div>
      <div className="mt-5 space-y-4">
        {clip.effects?.map((effect) => {
          const config = effectConfig.find(
            (item) => item.type === effect.type,
          )!;
          return (
            <RangeField
              key={effect.id}
              label={config.label}
              value={effect.value}
              min={config.min}
              max={config.max}
              step={config.step}
              onChange={(value) => updateEffect(effect.id, value)}
            />
          );
        })}
      </div>
      <div className="mt-6">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-zinc-600">
          Add effect
        </p>
        <div className="grid grid-cols-2 gap-2">
          {effectConfig
            .filter(
              (config) =>
                !clip.effects?.some((effect) => effect.type === config.type),
            )
            .map((config) => (
              <Button
                key={config.type}
                variant="outline"
                size="sm"
                onClick={() => addEffect(config.type)}
              >
                <CirclePlus className="size-3" />
                {config.label}
              </Button>
            ))}
        </div>
      </div>
    </div>
  );
}

function Motion({ clipId }: { clipId: string }) {
  const { project, addKeyframe, applyAnimationPreset } = useEditorStore();
  const clip = selectedClip(project, clipId);
  if (!clip) return null;
  return (
    <div className="p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">
        Presets
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {(["fadeIn", "fadeOut", "zoomIn", "zoomOut"] as const).map((preset) => (
          <Button
            key={preset}
            variant="outline"
            size="sm"
            onClick={() => applyAnimationPreset(preset)}
          >
            <Sparkles className="size-3" />
            {preset.replace(/([A-Z])/g, " $1")}
          </Button>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between">
        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-600">
          Keyframes
        </p>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {KEYFRAME_PROPERTIES.map((property) => (
          <Button
            key={property}
            variant="secondary"
            size="sm"
            onClick={() => addKeyframe(property)}
          >
            <Diamond className="size-3 fill-lime-300 text-lime-300" />
            {property}
          </Button>
        ))}
      </div>
      <div className="mt-5 space-y-1">
        {[...(clip.animation?.keyframes ?? [])]
          .sort((a, b) => a.time - b.time)
          .map((frame) => (
            <div
              key={frame.id}
              className="flex items-center gap-2 rounded-md border border-zinc-800 px-2.5 py-2 text-[10px]"
            >
              <Diamond className="size-3 fill-lime-300 text-lime-300" />
              <span className="flex-1 font-semibold capitalize text-zinc-300">
                {frame.property}
              </span>
              <span className="text-zinc-600">{frame.time.toFixed(2)}s</span>
              <span className="w-10 text-right text-zinc-500">
                {frame.value.toFixed(2)}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Layers3;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="p-4">
      <h3 className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-zinc-500">
        <Icon className="size-3.5" />
        {title}
      </h3>
      {children}
    </section>
  );
}
function NumberField({
  label,
  value,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="text-[10px] font-semibold text-zinc-600">
      {label}
      <Input
        type="number"
        className="mt-1 h-8"
        step={step}
        value={Number(value.toFixed(3))}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
function RangeField({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block text-[10px] font-semibold text-zinc-600">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="font-mono text-zinc-500">{value.toFixed(2)}</span>
      </span>
      <input
        type="range"
        className="mt-2 w-full"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}
function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-[10px] font-semibold text-zinc-600">
      {label}
      <div className="mt-1 flex gap-1">
        <Input
          type="color"
          className="h-8 w-9 p-1"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <Input
          className="h-8 px-2"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </label>
  );
}
function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-[10px] font-semibold text-zinc-600">
      {label}
      <select
        className="mt-1 h-8 w-full rounded-md border border-zinc-700 bg-zinc-900 px-2 text-xs text-zinc-300"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt>{label}</dt>
      <dd className="capitalize text-zinc-300">{value}</dd>
    </div>
  );
}
function EmptyInspector() {
  return (
    <div className="grid h-[calc(100%-40px)] place-items-center px-10 text-center">
      <div>
        <SlidersHorizontal className="mx-auto size-7 text-zinc-700" />
        <p className="mt-3 text-xs font-semibold text-zinc-500">
          Select a clip
        </p>
        <p className="mt-1 text-[11px] leading-5 text-zinc-700">
          Transform, audio, text, effects and motion controls will appear here.
        </p>
      </div>
    </div>
  );
}
