export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? "https://api.kurikira.com" : "http://localhost:3000")
)
  .trim()
  .replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const reads = new Map<string, Promise<unknown>>();

export function invalidateWorkspaceReads() {
  reads.clear();
}

export function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  if (options.method && options.method !== "GET") {
    invalidateWorkspaceReads();
    return send<T>(path, options).finally(invalidateWorkspaceReads);
  }
  if (options.signal) return send<T>(path, options);
  const existing = reads.get(path);
  if (existing) return existing as Promise<T>;
  const pending = send<T>(path, options).finally(() => {
    if (reads.get(path) === pending) reads.delete(path);
  });
  reads.set(path, pending);
  return pending;
}

async function send<T>(path: string, options: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      Array.isArray(body.message)
        ? body.message.join(", ")
        : body.message || `Request failed (${response.status})`,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
