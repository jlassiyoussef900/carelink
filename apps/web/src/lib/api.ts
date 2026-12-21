export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function messageFrom(body: unknown, status: number): string {
  if (status === 429) return 'Trop d’essais. Attendez une minute, puis réessayez.';
  const message = (body as { message?: unknown } | null)?.message;
  if (Array.isArray(message)) return message.join('. ');
  if (typeof message === 'string') return message;
  return 'Une erreur est survenue. Réessayez dans un instant.';
}

/**
 * Every call to the API goes through here, so the login cookie is always sent
 * (`credentials: 'include'`). Status 0 means the server could not be reached.
 */
export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      cache: 'no-store',
      ...init,
      credentials: 'include',
      headers: {
        // For a file, the browser writes this header itself.
        ...(!(init.body instanceof FormData) && {
          'Content-Type': 'application/json',
        }),
        ...init.headers,
      },
    });
  } catch {
    throw new ApiError(
      0,
      'Le service ne répond pas. Vérifiez votre connexion, puis réessayez.',
    );
  }
  if (res.status === 204) return undefined as T;
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, messageFrom(body, res.status));
  return body as T;
}

/**
 * Shorter form, for example `api<City[]>('/cities')` or
 * `api('/doctors/me', { method: 'PUT', body })`. Same as apiFetch.
 * `patientId`: act for this family member (see `acting-for.tsx`).
 */
export function api<T>(
  path: string,
  options: { method?: string; body?: unknown; patientId?: string } = {},
): Promise<T> {
  return apiFetch<T>(path, {
    method: options.method,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    headers: options.patientId
      ? { 'X-Patient-Id': options.patientId }
      : undefined,
  });
}
