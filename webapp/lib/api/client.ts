const API_URL = process.env.NEXT_PUBLIC_API_URL;

if (!API_URL && typeof window !== "undefined") {
  // Fail loudly in dev rather than silently hitting the wrong host.
  // eslint-disable-next-line no-console
  console.warn(
    "NEXT_PUBLIC_API_URL is not set. Copy .env.example to .env.local and point it at your FastAPI backend."
  );
}

/** Every business-scoped endpoint requires auth. Keeping the token here (instead of
 *  threading it through every hook/call site) means a live backend actually gets
 *  authenticated requests. */
export const TOKEN_STORAGE_KEY = "ledgerai.access_token";
export const REFRESH_TOKEN_STORAGE_KEY = "ledgerai.refresh_token";

export function getStoredToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY) ?? undefined;
}

export function setStoredToken(token: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export function getStoredRefreshToken(): string | undefined {
  if (typeof window === "undefined") return undefined;
  return window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY) ?? undefined;
}

export function setStoredRefreshToken(token: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
}

export function clearStoredRefreshToken() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

/** Endpoints that legitimately work without a session. Everything else is
 *  account-scoped and must never be requested before authentication. */
const PUBLIC_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/signup",
  "/api/auth/refresh",
  "/api/auth/verify-email",
  "/api/auth/request-password-reset",
  "/api/auth/reset-password",
]);

/** Fired when a previously valid session could not be refreshed. The auth
 *  provider listens for it to clear account state and show reauthentication. */
export const AUTH_EXPIRED_EVENT = "riva:auth-expired";

function notifyAuthExpired() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  token?: string;
  /** Internal: marks the single automatic refresh-retry so it never loops. */
  _retried?: boolean;
}

/** Default request timeout (ms). Matches the backend's per-endpoint timeouts so
 *  a hung/slow server fails fast on the client instead of leaving the fetch
 *  (and the browser tab's connection) open indefinitely. */
export const DEFAULT_TIMEOUT_MS = 60_000;

/** Endpoints where a 401 is an answer, not an expired token (never auto-refreshed). */
const NO_REFRESH_PATHS = new Set(["/api/auth/login", "/api/auth/signup", "/api/auth/refresh"]);

// Keep each refresh tied to the session that initiated it. A late 401
// must neither rotate a new user's credentials nor replay a write as them.
let refreshing: { token: string; result: Promise<boolean> } | undefined;

export function refreshSession(): Promise<boolean> {
  const token = getStoredRefreshToken();
  if (!token) return Promise.resolve(false);
  if (refreshing?.token === token) return refreshing.result;
  const result = performTokenRefresh(token).finally(() => {
    if (refreshing?.result === result) refreshing = undefined;
  });
  refreshing = { token, result };
  return result;
}

async function performTokenRefresh(refreshToken: string): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL ?? ""}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Deliberately NO Authorization header: refresh must work with an
      // expired access token, and refresh tokens are never API credentials.
      body: JSON.stringify({ refresh_token: refreshToken }),
      signal: controller.signal,
    });
    if (res.status === 401 || res.status === 403) return false;
    if (!res.ok) throw new ApiError("Session service unavailable", res.status);
    const data = await res.json();
    if (getStoredRefreshToken() !== refreshToken) return false;
    if (!data?.access_token || !data?.refresh_token) throw new ApiError("Invalid session response", 502);
    setStoredToken(data.access_token);
    setStoredRefreshToken(data.refresh_token);
    return true;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const base = API_URL ?? "";
  const token = options.token ?? getStoredToken();

  // Defense in depth: a guest must never even send an account-scoped request.
  // The backend still enforces authorization — this only prevents the request
  // from leaving the device (and therefore from populating any client cache).
  const pathname = path.split("?")[0] ?? path;
  if (!token && !PUBLIC_PATHS.has(pathname)) {
    throw new ApiError("Authentication required", 401);
  }

  // Caller cancellation and deadline both apply, including body reads.
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  else options.signal?.addEventListener("abort", cancel, { once: true });
  const timeoutId = setTimeout(cancel, DEFAULT_TIMEOUT_MS);
  const signal = controller.signal;

  try {
    const res = await fetch(`${base}${path}`, {
      cache: "no-store",
      method: options.method ?? "GET",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal,
    });

    if (!res.ok) {
      let detail = res.statusText;
      try {
        const data = await res.json();
        detail = data?.detail ?? data?.message ?? detail;
      } catch {
        // response wasn't JSON — keep statusText
      }

      // One transparent refresh-and-retry on 401 (expired access token).
      // Bounded: at most one retry per request, auth endpoints excluded,
      // and a failed refresh clears local auth state instead of looping.
      if (res.status === 401 && !options._retried && !NO_REFRESH_PATHS.has(path)) {
        if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
        if (token !== getStoredToken()) throw new ApiError("Session changed", 409);
        if (await refreshSession()) {
          return apiRequest<T>(path, { ...options, token: undefined, _retried: true });
        }
        if (token !== getStoredToken()) throw new ApiError("Session changed", 409);
        clearStoredToken();
        clearStoredRefreshToken();
        // The session is gone: let the auth provider tear down account state
        // and surface reauthentication instead of silently showing stale data.
        if (token) notifyAuthExpired();
      }
      throw new ApiError(detail, res.status);
    }

    // Some endpoints (e.g. successful DELETE) may return no body.
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (err) {
    // Distinguish a default-timeout abort from a genuine failure so callers can
    // show "timed out" rather than a generic network error.
    if (!options.signal?.aborted && err instanceof Error && err.name === "AbortError") {
      throw new ApiError("Request timed out", 408);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    options.signal?.removeEventListener("abort", cancel);
  }
}
