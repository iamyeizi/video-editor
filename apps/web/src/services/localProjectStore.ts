import type { ProjectState } from "@clipforge/shared";
import { openDB } from "idb";

const dbPromise = openDB("clipforge", 1, {
  upgrade(db) {
    if (!db.objectStoreNames.contains("projects"))
      db.createObjectStore("projects", { keyPath: "id" });
  },
});

export async function saveLocalDraft(project: ProjectState): Promise<void> {
  await (await dbPromise).put("projects", project);
}

export async function getLocalDraft(
  projectId: string,
): Promise<ProjectState | undefined> {
  return (await dbPromise).get("projects", projectId) as Promise<
    ProjectState | undefined
  >;
}

export async function deleteLocalDraft(projectId: string): Promise<void> {
  await (await dbPromise).delete("projects", projectId);
}
