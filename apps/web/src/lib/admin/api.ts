/** Reads the admin statistics. Same origin: Next.js proxies /api/* to ASP.NET Core, which checks the permission (ADR 0010). */

export interface LearnerDay {
  date: string;
  newAccounts: number;
  active: number;
}
export interface LearnerOverview {
  total: number;
  new7: number;
  new30: number;
  activeToday: number;
  active7: number;
  active30: number;
  neverStudied: number;
  days: LearnerDay[];
}
export interface LearnerRow {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  isBlocked: boolean;
  createdAt: string;
  lastStudied: string | null;
  studyDays: number;
  answers: number;
  correct: number;
  sets: number;
  words: number;
  learned: number;
}
export interface LearnerPage {
  items: LearnerRow[];
  page: number;
  pageSize: number;
  total: number;
}

export type AdminFailure = "signedOut" | "forbidden" | "failed";
export type AdminResult<T> = { data: T } | { failure: AdminFailure };

/** How long to wait for an API that is starting; on Render's free plan that takes about 40 seconds. */
const WAKE_LIMIT_MS = 90_000;
const WAKE_RETRY_MS = 3_000;

export async function readAdmin<T>(path: string, signal: AbortSignal, onStarting: () => void): Promise<AdminResult<T>> {
  const startedAt = Date.now();
  for (;;) {
    try {
      const response = await fetch(`/api/admin/${path}`, { credentials: "same-origin", cache: "no-store", signal });
      if (response.ok) return { data: (await response.json()) as T };
      if (response.status === 401) return { failure: "signedOut" };
      if (response.status === 403) return { failure: "forbidden" };
      if (![502, 503, 504].includes(response.status) || Date.now() - startedAt > WAKE_LIMIT_MS)
        return { failure: "failed" };
    } catch {
      return { failure: "failed" };
    }
    onStarting();
    await new Promise((resolve) => setTimeout(resolve, WAKE_RETRY_MS));
    if (signal.aborted) return { failure: "failed" };
  }
}
