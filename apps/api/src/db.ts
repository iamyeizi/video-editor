import type {
  ExportRecord,
  ProjectState,
  ProjectSummary,
} from "@clipforge/shared";
import { Pool } from "pg";
import { config } from "./config";

export const db = new Pool({ connectionString: config.DATABASE_URL, max: 10 });

const schema = `
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY, name TEXT NOT NULL, aspect_ratio TEXT NOT NULL,
  width INTEGER NOT NULL, height INTEGER NOT NULL, fps INTEGER NOT NULL,
  duration NUMERIC DEFAULT 0, project_json JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(), updated_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY, project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  type TEXT NOT NULL, name TEXT NOT NULL, file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL, storage_key TEXT NOT NULL, url TEXT NOT NULL,
  duration NUMERIC, width INTEGER, height INTEGER, size_bytes BIGINT,
  thumbnail_url TEXT, waveform_url TEXT, created_at TIMESTAMP DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS exports (
  id UUID PRIMARY KEY, project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  status TEXT NOT NULL, format TEXT NOT NULL, width INTEGER NOT NULL,
  height INTEGER NOT NULL, fps INTEGER NOT NULL, progress INTEGER DEFAULT 0,
  storage_key TEXT, url TEXT, error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW(), completed_at TIMESTAMP
);
CREATE TABLE IF NOT EXISTS project_versions (
  id UUID PRIMARY KEY, project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL, snapshot_json JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);`;

export async function ensureSchema(): Promise<void> {
  await db.query(schema);
}

function projectFromRow(row: Record<string, unknown>): ProjectState {
  return row.project_json as ProjectState;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const { rows } = await db.query(
    "SELECT project_json FROM projects ORDER BY updated_at DESC",
  );
  return rows.map((row) => {
    const project = projectFromRow(row);
    return {
      id: project.id,
      name: project.name,
      settings: project.settings,
      duration: project.duration,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    };
  });
}

export async function getProject(id: string): Promise<ProjectState | null> {
  const { rows } = await db.query(
    "SELECT project_json FROM projects WHERE id = $1",
    [id],
  );
  return rows[0] ? projectFromRow(rows[0]) : null;
}

export async function saveProject(
  project: ProjectState,
): Promise<ProjectState> {
  const now = new Date().toISOString();
  const saved = { ...project, updatedAt: now };
  await db.query(
    `INSERT INTO projects (id, name, aspect_ratio, width, height, fps, duration, project_json, created_at, updated_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, aspect_ratio=EXCLUDED.aspect_ratio,
       width=EXCLUDED.width, height=EXCLUDED.height, fps=EXCLUDED.fps, duration=EXCLUDED.duration,
       project_json=EXCLUDED.project_json, updated_at=EXCLUDED.updated_at`,
    [
      saved.id,
      saved.name,
      saved.settings.aspectRatio,
      saved.settings.width,
      saved.settings.height,
      saved.settings.fps,
      saved.duration,
      saved,
      saved.createdAt,
      now,
    ],
  );
  return saved;
}

export async function deleteProject(id: string): Promise<boolean> {
  const result = await db.query("DELETE FROM projects WHERE id = $1", [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function createVersion(project: ProjectState): Promise<number> {
  const count = await db.query(
    "SELECT COUNT(*)::int AS count FROM project_versions WHERE project_id = $1",
    [project.id],
  );
  const version = Number(count.rows[0]?.count ?? 0) + 1;
  await db.query(
    "INSERT INTO project_versions (id, project_id, version_number, snapshot_json) VALUES ($1,$2,$3,$4)",
    [crypto.randomUUID(), project.id, version, project],
  );
  return version;
}

export async function listVersions(projectId: string): Promise<unknown[]> {
  const { rows } = await db.query(
    'SELECT id, version_number AS "versionNumber", created_at AS "createdAt" FROM project_versions WHERE project_id = $1 ORDER BY version_number DESC',
    [projectId],
  );
  return rows;
}

export async function insertAsset(
  asset: ProjectState["assets"][number],
  fileName: string,
): Promise<void> {
  await db.query(
    `INSERT INTO assets (id, project_id, type, name, file_name, mime_type, storage_key, url, duration, width, height, size_bytes, thumbnail_url, waveform_url)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
    [
      asset.id,
      asset.projectId,
      asset.type,
      asset.name,
      fileName,
      asset.mimeType,
      asset.storageKey,
      asset.url,
      asset.duration ?? null,
      asset.width ?? null,
      asset.height ?? null,
      asset.sizeBytes,
      asset.thumbnailUrl ?? null,
      asset.waveformUrl ?? null,
    ],
  );
}

export async function removeAsset(
  id: string,
): Promise<{
  projectId: string;
  storageKey: string;
  thumbnailUrl?: string;
} | null> {
  const { rows } = await db.query(
    "DELETE FROM assets WHERE id = $1 RETURNING project_id, storage_key, thumbnail_url",
    [id],
  );
  if (!rows[0]) return null;
  return {
    projectId: rows[0].project_id as string,
    storageKey: rows[0].storage_key as string,
    thumbnailUrl: rows[0].thumbnail_url as string | undefined,
  };
}

export async function createExportRecord(
  project: ProjectState,
): Promise<ExportRecord> {
  const record: ExportRecord = {
    id: crypto.randomUUID(),
    projectId: project.id,
    status: "queued",
    format: "mp4",
    width: project.settings.width,
    height: project.settings.height,
    fps: project.settings.fps,
    progress: 0,
    createdAt: new Date().toISOString(),
  };
  await db.query(
    "INSERT INTO exports (id, project_id, status, format, width, height, fps, progress, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
    [
      record.id,
      record.projectId,
      record.status,
      record.format,
      record.width,
      record.height,
      record.fps,
      record.progress,
      record.createdAt,
    ],
  );
  return record;
}

export async function updateExport(
  id: string,
  patch: {
    status?: string;
    progress?: number;
    storageKey?: string;
    url?: string;
    errorMessage?: string;
    completed?: boolean;
  },
): Promise<void> {
  await db.query(
    `UPDATE exports SET status=COALESCE($2,status), progress=COALESCE($3,progress), storage_key=COALESCE($4,storage_key),
     url=COALESCE($5,url), error_message=COALESCE($6,error_message), completed_at=CASE WHEN $7 THEN NOW() ELSE completed_at END WHERE id=$1`,
    [
      id,
      patch.status ?? null,
      patch.progress ?? null,
      patch.storageKey ?? null,
      patch.url ?? null,
      patch.errorMessage ?? null,
      patch.completed ?? false,
    ],
  );
}

export async function getExport(id: string): Promise<ExportRecord | null> {
  const { rows } = await db.query(
    `SELECT id, project_id AS "projectId", status, format, width, height, fps, progress, url,
     error_message AS "errorMessage", created_at AS "createdAt", completed_at AS "completedAt" FROM exports WHERE id=$1`,
    [id],
  );
  return (rows[0] as ExportRecord | undefined) ?? null;
}
