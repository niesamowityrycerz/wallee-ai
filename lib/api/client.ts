import { getAuthBaseUrl } from "@/lib/auth/config";
import { getStoredTokens, setStoredTokens, type StoredTokens } from "@/lib/auth/storage";

type ApiParamPrimitive = string | number | boolean;
type ApiParamValue = ApiParamPrimitive | ApiParamPrimitive[] | undefined;

function getHeader(response: Response, name: string): string | null {
  const value = response.headers.get(name) ?? response.headers.get(name.toLowerCase());
  return value;
}

function extractTokensFromResponse(response: Response): StoredTokens | null {
  const accessToken = getHeader(response, "access-token");
  const client = getHeader(response, "client");
  const uid = getHeader(response, "uid");
  if (accessToken && client && uid) {
    return { accessToken, client, uid };
  }
  return null;
}

function buildUrl(path: string, params?: Record<string, ApiParamValue>): string {
  const base = getAuthBaseUrl().replace(/\/$/, "");
  const pathNorm = path.startsWith("/") ? path : `/${path}`;
  let url = `${base}${pathNorm}`;
  if (params && Object.keys(params).length > 0) {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (Array.isArray(value)) {
        value.forEach((item) => {
          search.append(key, String(item));
        });
        continue;
      }

      if (value !== undefined) {
        search.append(key, String(value));
      }
    }
    const qs = search.toString();
    if (qs) url += `?${qs}`;
  }
  return url;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const tokens = await getStoredTokens();
  if (!tokens) return {};
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    "access-token": tokens.accessToken,
    client: tokens.client,
    uid: tokens.uid,
  };
}

async function persistRotatedTokens(response: Response): Promise<void> {
  const rotated = extractTokensFromResponse(response);
  if (rotated) {
    await setStoredTokens(rotated);
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  await persistRotatedTokens(response);

  if (response.status === 204) {
    return undefined as T;
  }

  if (!response.ok) {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = await response.text();
    }
    const message =
      typeof body === "object" && body != null && "error" in body && typeof (body as { error: unknown }).error === "string"
        ? (body as { error: string }).error
        : `Request failed (${response.status})`;
    throw new ApiError(message, response.status, body);
  }

  const contentType = response.headers.get("content-type");
  if (!contentType?.includes("application/json")) {
    return undefined as T;
  }

  try {
    return (await response.json()) as T;
  } catch {
    return undefined as T;
  }
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, ApiParamValue>
): Promise<T> {
  const url = buildUrl(path, params);
  const headers = await getAuthHeaders();
  const response = await fetch(url, { method: "GET", headers });
  return handleResponse<T>(response);
}

export async function apiPost<T>(
  path: string,
  body?: Record<string, unknown>,
  params?: Record<string, ApiParamValue>
): Promise<T> {
  const url = buildUrl(path, params);
  const headers = await getAuthHeaders();
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return handleResponse<T>(response);
}

export async function apiPostFormData<T>(
  path: string,
  formData: FormData,
  params?: Record<string, ApiParamValue>
): Promise<T> {
  const url = buildUrl(path, params);
  const tokens = await getStoredTokens();
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (tokens) {
    headers["access-token"] = tokens.accessToken;
    headers["client"] = tokens.client;
    headers["uid"] = tokens.uid;
  }

  const response = await fetch(url, {
    method: "POST",
    headers,
    body: formData,
  });
  return handleResponse<T>(response);
}

export async function apiPatch<T>(
  path: string,
  body?: Record<string, unknown>,
  params?: Record<string, ApiParamValue>
): Promise<T> {
  const url = buildUrl(path, params);
  const headers = await getAuthHeaders();
  const response = await fetch(url, {
    method: "PATCH",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return handleResponse<T>(response);
}

export async function apiDelete<T>(
  path: string,
  params?: Record<string, ApiParamValue>
): Promise<T> {
  const url = buildUrl(path, params);
  const headers = await getAuthHeaders();
  const response = await fetch(url, { method: "DELETE", headers });
  return handleResponse<T>(response);
}

export const apiClient = {
  get: apiGet,
  post: apiPost,
  postFormData: apiPostFormData,
  patch: apiPatch,
  delete: apiDelete,
};
