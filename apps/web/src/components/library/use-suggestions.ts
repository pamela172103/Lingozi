"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { findSuggestions } from "@/lib/library/api";
import type { ApiKind } from "@/lib/library/kinds";
import type { Suggestions } from "@/lib/library/types";

/** How long the user must stop typing before a lookup is sent (srs US-LIB-08 AC-01: 250 ms). */
export const SUGGEST_DELAY_MS = 250;

/**
 * Suggestions for the term typed now, and `lookupNow` to skip the rest of the wait (called when the user leaves the field).
 * A lookup starts after the user stops typing for 250 ms; an older answer never replaces a newer one,
 * and a lookup for a term that has since changed is dropped.
 */
export function useSuggestions(kind: ApiKind, term: string): [suggestions: Suggestions | null, lookupNow: () => void] {
  const trimmed = term.trim();
  const key = `${kind}|${trimmed}`;
  const [answer, setAnswer] = useState<{ key: string; data: Suggestions | null }>({ key: "", data: null });
  const waiting = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!trimmed) return;
    const controller = new AbortController();
    const lookup = async () => {
      clearTimeout(timer);
      waiting.current = null;
      const data = await findSuggestions(kind, trimmed, controller.signal);
      if (!controller.signal.aborted) setAnswer({ key, data });
    };
    const timer = setTimeout(lookup, SUGGEST_DELAY_MS);
    waiting.current = lookup;
    return () => {
      clearTimeout(timer);
      waiting.current = null;
      controller.abort();
    };
    // `key` already carries `kind` and `trimmed`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const lookupNow = useCallback(() => waiting.current?.(), []);
  return [answer.key === key ? answer.data : null, lookupNow];
}
