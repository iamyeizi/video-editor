import type {
	Asset,
	ExportRecord,
	ProjectState,
	ProjectSummary,
} from "@clipforge/shared";

export const API_URL = import.meta.env.VITE_API_URL ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
	const response = await fetch(`${API_URL}${path}`, {
		...init,
		headers:
			init?.body instanceof FormData
				? init.headers
				: { "Content-Type": "application/json", ...init?.headers },
	});
	if (!response.ok) {
		const body = (await response.json().catch(() => null)) as {
			message?: string;
		} | null;
		throw new Error(body?.message ?? `Request failed (${response.status})`);
	}
	if (response.status === 204) return undefined as T;
	return response.json() as Promise<T>;
}

export const api = {
	listProjects: () => request<ProjectSummary[]>("/api/projects"),
	createProject: (name: string) =>
		request<ProjectState>("/api/projects", {
			method: "POST",
			body: JSON.stringify({ name }),
		}),
	getProject: (id: string) => request<ProjectState>(`/api/projects/${id}`),
	saveProject: (project: ProjectState) =>
		request<ProjectState>(`/api/projects/${project.id}`, {
			method: "PATCH",
			body: JSON.stringify(project),
		}),
	deleteProject: (id: string) =>
		request<void>(`/api/projects/${id}`, { method: "DELETE" }),
	uploadAsset: (projectId: string, file: File) => {
		const form = new FormData();
		form.append("file", file);
		return request<Asset>(`/api/projects/${projectId}/assets`, {
			method: "POST",
			body: form,
		});
	},
	deleteAsset: (id: string) =>
		request<void>(`/api/assets/${id}`, { method: "DELETE" }),
	startExport: (projectId: string) =>
		request<ExportRecord>(`/api/projects/${projectId}/export`, {
			method: "POST",
		}),
	getExport: (id: string) => request<ExportRecord>(`/api/exports/${id}`),
	aiAction: (projectId: string, action: string) =>
		request<{ status: string; message: string }>(
			`/api/projects/${projectId}/ai/${action}`,
			{ method: "POST" },
		),
	mediaUrl: (path?: string) =>
		path ? (path.startsWith("http") ? path : `${API_URL}${path}`) : "",
};
