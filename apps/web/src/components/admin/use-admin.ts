"use client";

import { useEffect, useState } from "react";

import { readAdmin, type AdminFailure } from "@/lib/admin/api";

interface State<T> {
  key: string;
  data: T | null;
  failure: AdminFailure | null;
  starting: boolean;
}

/** Loads one admin address. While a new one loads, the earlier data stays, so the page does not jump. */
export function useAdmin<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const key = `${path}#${attempt}`;
  const [state, setState] = useState<State<T>>({ key: "", data: null, failure: null, starting: false });

  useEffect(() => {
    const stop = new AbortController();
    void readAdmin<T>(path, stop.signal, () => {
      if (!stop.signal.aborted) setState((old) => ({ ...old, starting: true }));
    }).then((result) => {
      if (stop.signal.aborted) return;
      setState((old) =>
        "data" in result
          ? { key, data: result.data, failure: null, starting: false }
          : { key, data: old.data, failure: result.failure, starting: false },
      );
    });
    return () => stop.abort();
  }, [path, key]);

  const loading = state.key !== key;
  return {
    data: state.data,
    failure: loading ? null : state.failure,
    loading,
    starting: loading && state.starting,
    retry: () => setAttempt((n) => n + 1),
  };
}
