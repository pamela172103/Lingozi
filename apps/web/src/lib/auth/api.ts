/** Browser calls to the auth API. Same origin only: Next.js proxies /api/* to ASP.NET Core (ADR 0001). */

const XSRF_COOKIE = "XSRF-TOKEN";
const DEFAULT_RETRY_AFTER_SECONDS = 60;
/** How long to wait for an API that is starting; on Render's free plan that takes about 40 seconds. */
const WAKE_LIMIT_MS = 90_000;
const WAKE_RETRY_MS = 3_000;

const KNOWN_ERRORS = {
  "ERR-AUTH-400-01": "invalidEmail",
  "ERR-AUTH-400-03": "codeUnavailable",
  "ERR-AUTH-400-05": "session",
  "ERR-AUTH-400-06": "weakPassword",
  "ERR-AUTH-401-01": "wrongCode",
  "ERR-AUTH-401-03": "wrongCredentials",
  "ERR-AUTH-403-02": "codeLocked",
  "ERR-AUTH-403-03": "accountLocked",
  "ERR-AUTH-403-04": "accountBlocked",
  "ERR-AUTH-409-03": "emailTaken",
  "ERR-AUTH-409-04": "needsEmailCode",
  "ERR-AUTH-429-01": "rateLimited",
  "ERR-AUTH-503-01": "emailUnavailable",
} as const;

export type AuthError = (typeof KNOWN_ERRORS)[keyof typeof KNOWN_ERRORS] | "network";
export interface AuthFailure {
  error: AuthError;
  /** Whole minutes until the next try makes sense (at least 1). */
  minutes: number;
  remaining: number;
}
/** Null when the request succeeded. */
export type AuthResult = AuthFailure | null;

function readXsrfToken(): string | null {
  const entry = document.cookie.split("; ").find((c) => c.startsWith(`${XSRF_COOKIE}=`));
  return entry ? decodeURIComponent(entry.slice(XSRF_COOKIE.length + 1)) : null;
}

async function ensureXsrfToken(forceRefresh: boolean): Promise<string> {
  const existing = forceRefresh ? null : readXsrfToken();
  if (existing) return existing;
  await fetch("/api/auth/antiforgery", { credentials: "same-origin", cache: "no-store" });
  return readXsrfToken() ?? "";
}

async function failureOf(response: Response): Promise<AuthFailure | "starting"> {
  let body: { code?: unknown; remainingAttempts?: unknown } = {};
  try {
    body = ((await response.json()) as typeof body | null) ?? {};
  } catch {
    // Not a problem document.
  }
  const known = KNOWN_ERRORS[body.code as keyof typeof KNOWN_ERRORS];
  if (!known && [502, 503, 504].includes(response.status)) return "starting";
  const seconds = Number.parseInt(response.headers.get("Retry-After") ?? "", 10);
  return {
    error: known ?? "network",
    minutes: Math.max(1, Math.ceil((seconds > 0 ? seconds : DEFAULT_RETRY_AFTER_SECONDS) / 60)),
    remaining: typeof body.remainingAttempts === "number" ? body.remainingAttempts : 0,
  };
}

/**
 * Sends one request that changes something. Takes a fresh antiforgery token once when the server refuses the old one (ERR-AUTH-400-05), and keeps
 * trying while the API is still starting: until it answers, it has not handled the request.
 */
export async function sendRequest(
  method: "POST" | "DELETE",
  url: string,
  body?: Record<string, string>,
  onStarting: () => void = () => undefined,
): Promise<AuthResult> {
  const startedAt = Date.now();
  let refreshed = false;
  for (;;) {
    let failure: AuthFailure | "starting";
    try {
      const token = await ensureXsrfToken(refreshed);
      const response = await fetch(url, {
        method,
        credentials: "same-origin",
        headers: { ...(body && { "Content-Type": "application/json" }), "X-XSRF-TOKEN": token },
        body: body && JSON.stringify(body),
      });
      if (response.ok) return null;
      failure = await failureOf(response);
    } catch {
      return { error: "network", minutes: 1, remaining: 0 };
    }
    if (failure === "starting") {
      if (Date.now() - startedAt > WAKE_LIMIT_MS) return { error: "network", minutes: 1, remaining: 0 };
      onStarting();
      await new Promise((resolve) => setTimeout(resolve, WAKE_RETRY_MS));
      continue;
    }
    if (failure.error === "session" && !refreshed) {
      refreshed = true;
      continue;
    }
    return failure;
  }
}

export function authRequest(
  path: "register" | "login" | "logout" | "password/forgot" | "password/reset",
  body: Record<string, string>,
  onStarting?: () => void,
): Promise<AuthResult> {
  return sendRequest("POST", `/api/auth/${path}`, body, onStarting);
}
