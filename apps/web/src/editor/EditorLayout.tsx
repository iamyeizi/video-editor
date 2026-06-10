import { TopBar } from "./TopBar";
import { LeftPanel } from "./LeftPanel";
import { PreviewPanel } from "./PreviewPanel";
import { InspectorPanel } from "./InspectorPanel";
import { TimelinePanel } from "./TimelinePanel";

export function EditorLayout({ onSave }: { onSave: () => Promise<void> }) {
  return (
    <div className="editor-shell bg-[#090b0c] text-zinc-100">
      <TopBar onSave={onSave} />
      <div className="editor-main">
        <LeftPanel />
        <PreviewPanel />
        <InspectorPanel />
      </div>
      <TimelinePanel />
    </div>
  );
}
