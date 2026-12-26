"use client";

import { useRef, useState } from "react";

import { authRequest, type AuthResult } from "@/lib/auth/api";

/** Sending state shared by the sign-in forms: one request at a time, its failure, and whether the server is still starting. */
export function useAuthForm() {
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [failure, setFailure] = useState<AuthResult>(null);
  const sending = useRef(false);

  async function send(...[path, body]: Parameters<typeof authRequest>): Promise<boolean> {
    if (sending.current) return false;
    sending.current = true;
    setBusy(true);
    setFailure(null);
    const result = await authRequest(path, body, () => setStarting(true));
    sending.current = false;
    setBusy(false);
    setStarting(false);
    setFailure(result);
    return result === null;
  }

  return { busy, starting, failure, send, clear: () => setFailure(null) };
}
