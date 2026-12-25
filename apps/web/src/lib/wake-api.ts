const GIVE_UP_MS = 90_000;
const PAUSE_MS = 2_000;
/** An API that is awake answers well within this time. */
const AWAKE_MS = 3_000;

/** Address the browser calls to wake the API; null on a developer's machine and in CI, where the API never sleeps. */
export function wakeUrl(apiOrigin: string): string | null {
  return new URL(apiOrigin).hostname === "localhost" ? null : `${apiOrigin}/health/live`;
}

/**
 * Asks the API's public health address until it answers. Sends no cookie and no user data.
 * `awake`: it answered at once. `woken`: it was asleep and answers now.
 */
export async function wakeApi(url: string, signal: AbortSignal): Promise<"awake" | "woken" | "unreachable"> {
  const started = Date.now();
  for (let failed = false; !signal.aborted && Date.now() - started < GIVE_UP_MS; failed = true) {
    try {
      const response = await fetch(url, {
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        signal,
      });
      if (response.ok) return failed || Date.now() - started > AWAKE_MS ? "woken" : "awake";
    } catch {
      // The host's own 502 page cannot be read across origins and lands here too.
    }
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }
  return "unreachable";
}
