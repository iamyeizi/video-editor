# Clipforge

Clipforge is a compact, dark-first video editor for short social content. It provides a React timeline editor, local and remote autosave, media uploads, server-side FFmpeg rendering, and background export jobs.

## Stack

- React, TypeScript, Vite, Tailwind CSS
- shadcn/ui-style components built on Radix UI
- Zustand, IndexedDB (`idb`), dnd-kit
- Fastify, Zod, PostgreSQL
- BullMQ, Redis, FFmpeg/FFprobe
- pnpm workspaces and Docker Compose

## Repository layout

```text
apps/web          React editor and project dashboard
apps/api          Fastify API and BullMQ render worker
packages/shared   Shared project model and timeline utilities
db/init.sql       PostgreSQL bootstrap schema
docker-compose.yml
```

## Requirements

For Docker usage, install Docker Engine/Desktop with Compose v2.

For local development, install Node.js 22+, pnpm 10+, PostgreSQL, Redis, FFmpeg, and FFprobe.

## Run with Docker

```bash
cp .env.example .env
docker compose up --build
```

Open [http://localhost:5173](http://localhost:5173).

The web app uses same-origin proxying for `/api`, `/uploads`, and `/exports`,
so the browser can be pointed at the web host without hardcoding the API host.

Services and ports:

| Service  |     Port | Purpose                        |
| -------- | -------: | ------------------------------ |
| web      |     5173 | Nginx-hosted React application |
| api      |     3000 | Fastify API and media files    |
| postgres |     5432 | Project metadata and snapshots |
| redis    |     6379 | Export job queue               |
| worker   | internal | FFmpeg rendering worker        |

Persistent Docker volumes are created for PostgreSQL, uploads, and exports.

## Local development

```bash
corepack enable
pnpm install
cp .env.example .env
pnpm --filter @clipforge/shared build
pnpm dev
pnpm --filter @clipforge/api dev:worker
```

When running outside Docker, change `DATABASE_URL`, `REDIS_URL`, `UPLOADS_DIR`, and `EXPORTS_DIR` in `.env` to local values. If you need to point the frontend at a different API host, set `VITE_API_URL`; otherwise the Vite dev server proxies `/api`, `/uploads`, and `/exports` to `http://localhost:3000`.

Useful commands:

```bash
pnpm typecheck
pnpm test
pnpm build
pnpm format
```

## Basic workflow

1. Create a project from the dashboard.
2. Import video, image, or audio files in the Media panel.
3. Double-click an asset or drag it onto a compatible timeline track.
4. Move, trim, split, duplicate, or delete clips in the timeline.
5. Add text from the Text panel and edit it in the Inspector.
6. Adjust transforms, audio, effects, and keyframes in the Inspector.
7. Press **Export**, start the render, and download the completed MP4.

Projects save to IndexedDB after edits and to PostgreSQL after a 1.5-second debounce. The top bar reports `Saved`, `Unsaved`, `Saving`, `Offline draft`, or `Save error`.

## Export pipeline

1. `POST /api/projects/:id/export` creates an export record.
2. The API enqueues a BullMQ job in Redis.
3. The worker reads the saved project JSON and media from the uploads volume.
4. FFmpeg creates an H.264/AAC MP4 in the exports volume.
5. The editor polls `GET /api/exports/:id` and enables download when complete.

The initial renderer supports a background canvas, video and image layers, text, basic transforms, clip timing, audio mixing and fades, plus brightness, contrast, saturation, blur, and grayscale filters.

## API highlights

```text
GET|POST             /api/projects
GET|PATCH|DELETE     /api/projects/:id
POST|GET             /api/projects/:id/versions
POST|GET             /api/projects/:id/assets
DELETE               /api/assets/:id
POST                  /api/projects/:id/export
GET                   /api/exports/:id
GET                   /api/exports/:id/download
POST                  /api/projects/:id/ai/:action
```

Uploads are MIME-checked, size-limited by `MAX_UPLOAD_MB`, sanitized, probed with FFprobe, and stored by project ID.

## Current limitations

- Authentication and multi-user collaboration are intentionally omitted.
- Keyframes interpolate in preview; export currently uses the clip's base transform.
- Complex text styling and text backgrounds are preview-first and only partially mirrored by FFmpeg.
- Audio waveform rendering is represented by a timeline placeholder.
- Audio detachment and AI actions are prepared but return `not_implemented`.
- Cross-track drag accepts compatible visual or audio tracks; collision resolution and frame-perfect snapping remain basic.
- Very complex compositions may need a more advanced FFmpeg graph planner.

## Next steps

- Generate waveform assets and detect silent video streams.
- Render transform keyframes and richer text styling in FFmpeg.
- Add undo/redo history and keyboard editing commands.
- Add integration tests against PostgreSQL, Redis, and FFmpeg.
- Move filesystem storage behind an S3/MinIO adapter.
