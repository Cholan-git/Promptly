import type {
  AIStatus,
  DiscoveryMessage,
  DiscoveryState,
  DocumentRecord,
  DocumentType,
  Project,
  ProjectCreateInput,
  ProjectDetail,
  ProjectUpdateInput,
  SendMessageResult,
  SpecificationRecord,
} from "@/types";

function resolveApiBase(): string {
  const configured = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
  if (!configured) {
    return "/api";
  }
  return configured.endsWith("/api") ? configured : `${configured}/api`;
}

const API_BASE = resolveApiBase();

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...options?.headers,
      },
      ...options,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the Promptly API server. If it is waking up from idle sleep on a free tier, wait a few seconds and try again.",
      503
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let data: unknown = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    const text = await response.text();
    data = text ? { detail: text } : null;
  }

  if (!response.ok) {
    const message =
      data && typeof data === "object" && "detail" in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export const api = {
  getAIStatus: () => request<AIStatus>("/status"),

  // Projects
  listProjects: () => request<Project[]>("/projects"),
  getProject: (id: number) => request<ProjectDetail>(`/projects/${id}`),
  createProject: (payload: ProjectCreateInput) =>
    request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProject: (id: number, payload: ProjectUpdateInput) =>
    request<Project>(`/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: number) =>
    request<void>(`/projects/${id}`, { method: "DELETE" }),

  // Discovery
  getMessages: (projectId: number) =>
    request<DiscoveryState>(`/projects/${projectId}/messages`),
  startDiscovery: (projectId: number) =>
    request<DiscoveryState>(`/projects/${projectId}/discovery/start`, {
      method: "POST",
    }),
  sendMessage: (projectId: number, content: string) =>
    request<SendMessageResult>(`/projects/${projectId}/messages`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  editMessage: (projectId: number, messageId: number, content: string) =>
    request<DiscoveryMessage>(`/projects/${projectId}/messages/${messageId}`, {
      method: "PUT",
      body: JSON.stringify({ content }),
    }),
  finishDiscovery: (projectId: number) =>
    request<{ project_status: string; message: string }>(
      `/projects/${projectId}/discovery/finish`,
      { method: "POST" }
    ),

  // Specifications
  getSpecification: (projectId: number) =>
    request<SpecificationRecord>(`/projects/${projectId}/specification`),
  generateSpecification: (projectId: number) =>
    request<SpecificationRecord>(`/projects/${projectId}/specification/generate`, {
      method: "POST",
    }),
  updateSpecification: (projectId: number, content: string) =>
    request<SpecificationRecord>(`/projects/${projectId}/specification`, {
      method: "PUT",
      body: JSON.stringify({ content }),
    }),
  approveSpecification: (projectId: number) =>
    request<SpecificationRecord>(`/projects/${projectId}/specification/approve`, {
      method: "POST",
    }),

  // Documents
  listDocuments: (projectId: number) =>
    request<DocumentRecord[]>(`/projects/${projectId}/documents`),
  generateDocument: (
    projectId: number,
    docType: DocumentType,
    preferredStack?: string
  ) =>
    request<DocumentRecord>(`/projects/${projectId}/documents/${docType}/generate`, {
      method: "POST",
      body: JSON.stringify(
        preferredStack ? { preferred_stack: preferredStack } : {}
      ),
    }),
  updateDocument: (projectId: number, docType: DocumentType, content: string) =>
    request<DocumentRecord>(`/projects/${projectId}/documents/${docType}`, {
      method: "PUT",
      body: JSON.stringify({ content }),
    }),
};
