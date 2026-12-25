import { cookies } from "next/headers";

import { getApiOrigin } from "@/lib/api-origin";

export type ApiResult<T> =
  { status: "ok"; data: T } | { status: "unauthorized" } | { status: "not-found" } | { status: "error" };

/** The API host answers these while the API is starting (after a deploy or after it slept), so the request is worth repeating. */
const STARTING = new Set([502, 503, 504]);
/** Stop starting new attempts after this long and show the error with its "Thử lại" button. */
const RETRY_WINDOW_MS = 30_000;
const MAX_DELAY_MS = 4_000;

/** A GET that waits for an API that is still starting. Any other answer, including 500, is returned at once. */
async function getWhenReady(url: string, init: RequestInit): Promise<Response> {
  const deadline = Date.now() + RETRY_WINDOW_MS;
  for (let delay = 1_000; ; delay = Math.min(delay * 2, MAX_DELAY_MS)) {
    const last = Date.now() + delay >= deadline;
    try {
      // React remembers equal fetches while it renders a page, failures included. A signal opts out, so each attempt is a real one.
      const response = await fetch(url, { ...init, signal: new AbortController().signal });
      if (last || !STARTING.has(response.status)) return response;
    } catch (error) {
      if (last) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

/** Calls the API from the Next.js server with the visitor's cookies, so the API sees the same session as the browser (ADR 0001). */
export async function apiGet<T>(path: string): Promise<ApiResult<T>> {
  try {
    const cookieHeader = (await cookies()).toString();
    const response = await getWhenReady(`${getApiOrigin()}${path}`, {
      headers: cookieHeader ? { Cookie: cookieHeader } : {},
      cache: "no-store",
    });
    if (response.status === 401) return { status: "unauthorized" };
    if (response.status === 404) return { status: "not-found" };
    if (!response.ok) {
      console.error("Library API answered", response.status);
      return { status: "error" };
    }
    return { status: "ok", data: (await response.json()) as T };
  } catch (error) {
    // Only the kind of failure: no address, cookie or user data.
    console.error("Library API unreachable:", error instanceof Error ? error.name : "unknown");
    return { status: "error" };
  }
}
