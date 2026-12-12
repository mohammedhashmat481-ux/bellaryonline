export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const ADMIN_TOKEN_KEY = 'bo_admin_token';

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function clearAdminToken() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options?: { signal?: AbortSignal; admin?: boolean }
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options?.admin) {
    const token = getAdminToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  let res: Response;
  try {
    res = await fetch(`/api/v1${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: options?.signal,
    });
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK_ERROR', 'Could not reach the server. Check your internet connection.');
  }

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = {};
    }
  }

  if (!res.ok) {
    if (options?.admin && res.status === 401 && !path.startsWith('/auth/admin/login')) {
      clearAdminToken();
      if (window.location.pathname !== '/admin/login') {
        window.history.replaceState({}, '', '/admin/login');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
    }
    throw new ApiError(
      res.status,
      String(json.error || 'REQUEST_FAILED'),
      String(json.message || `Request failed (${res.status})`),
      json.issues ?? json.details
    );
  }

  return json as T;
}

export const apiGet = <T>(path: string, signal?: AbortSignal) =>
  request<T>('GET', path, undefined, { signal });
export const apiPost = <T>(path: string, body?: unknown, signal?: AbortSignal) =>
  request<T>('POST', path, body, { signal });
export const apiPut = <T>(path: string, body?: unknown, signal?: AbortSignal) =>
  request<T>('PUT', path, body, { signal });
export const apiPatch = <T>(path: string, body?: unknown, signal?: AbortSignal) =>
  request<T>('PATCH', path, body, { signal });
export const apiDelete = <T>(path: string, signal?: AbortSignal) =>
  request<T>('DELETE', path, undefined, { signal });

export const adminApi = {
  get: <T>(path: string, signal?: AbortSignal) =>
    request<T>('GET', path, undefined, { signal, admin: true }),
  post: <T>(path: string, body?: unknown, signal?: AbortSignal) =>
    request<T>('POST', path, body, { signal, admin: true }),
  put: <T>(path: string, body?: unknown, signal?: AbortSignal) =>
    request<T>('PUT', path, body, { signal, admin: true }),
  patch: <T>(path: string, body?: unknown, signal?: AbortSignal) =>
    request<T>('PATCH', path, body, { signal, admin: true }),
  delete: <T>(path: string, signal?: AbortSignal) =>
    request<T>('DELETE', path, undefined, { signal, admin: true }),
  uploadImages: async (files: File[]): Promise<string[]> => {
    const fd = new FormData();
    for (const f of files) {
      fd.append('files', f);
    }
    const token = getAdminToken();
    const res = await fetch('/api/v1/admin/uploads', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd,
    });
    const json = (await res.json().catch(() => ({}))) as {
      urls?: string[];
      error?: string;
      message?: string;
    };
    if (!res.ok) {
      if (res.status === 401) {
        clearAdminToken();
        window.history.replaceState({}, '', '/admin/login');
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
      throw new ApiError(res.status, json.error || 'UPLOAD_ERROR', json.message || 'Image upload failed');
    }
    return json.urls ?? [];
  },
};
