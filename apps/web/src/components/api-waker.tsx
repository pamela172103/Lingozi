"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { wakeApi } from "@/lib/wake-api";

/** The host puts the API to sleep after about 15 minutes; check again on the first action after this long. */
const CHECK_AGAIN_MS = 10 * 60_000;

/**
 * Wakes the API from the browser, because requests from the web server do not wake it on Render's free plan (ADR 0001, 2026-12-25).
 * When the API had been asleep, the page is refreshed once it answers, so an error shown meanwhile goes away by itself.
 */
export function ApiWaker({ url }: { url: string }) {
  const router = useRouter();
  useEffect(() => {
    const stop = new AbortController();
    let running = false;
    let checkedAt = 0;
    async function check() {
      if (running || Date.now() - checkedAt < CHECK_AGAIN_MS) return;
      running = true;
      const result = await wakeApi(url, stop.signal);
      running = false;
      if (result !== "unreachable") checkedAt = Date.now();
      if (result === "woken" && !stop.signal.aborted) router.refresh();
    }
    const onAction = () => void check();
    onAction();
    window.addEventListener("pointerdown", onAction, { signal: stop.signal });
    window.addEventListener("keydown", onAction, { signal: stop.signal });
    return () => stop.abort();
  }, [url, router]);
  return null;
}
