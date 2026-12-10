// Client-side fetch for the admin pages: unwraps the { success, data | error } envelope and
// keeps the error code, so a page can show a specific error message instead of a generic toast.

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string | undefined,
  ) {
    super(message);
  }
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const body = (await res.json().catch(() => null)) as { success?: boolean; data?: T; error?: { code?: string; message: string } } | null;
  if (!res.ok || !body?.success) throw new ApiError(body?.error?.message ?? "Request failed.", res.status, body?.error?.code);
  return body.data as T;
}
