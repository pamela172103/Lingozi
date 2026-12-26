"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import type { LearnerRow } from "@/lib/admin/api";
import { sendRequest } from "@/lib/auth/api";

export type AccountAction = "block" | "unblock" | "delete";

const button = "min-h-11 cursor-pointer rounded-control px-4 font-bold hover:brightness-95 disabled:opacity-50";

interface ConfirmProps {
  row: LearnerRow;
  action: AccountAction;
  onClose: () => void;
  onDone: () => void;
}

/** Says what will happen to the account and does it. Deleting cannot be undone, so the email has to be typed first. */
export function ConfirmAccountAction({ row, action, onClose, onDone }: ConfirmProps) {
  const t = useTranslations("Admin.action");
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [starting, setStarting] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => dialog.current?.showModal(), []);
  const ready = action !== "delete" || typed.trim().toLowerCase() === row.email.toLowerCase();

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    setFailed(false);
    const url = `/api/admin/learners/${row.id}`;
    const failure = await (action === "delete"
      ? sendRequest("DELETE", url, undefined, () => setStarting(true))
      : sendRequest("POST", `${url}/${action}`, undefined, () => setStarting(true)));
    setBusy(false);
    setStarting(false);
    if (failure) return setFailed(true);
    // Closing gives the focus back to the button that opened the dialog.
    dialog.current?.close();
    onDone();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => busy && event.preventDefault()}
      className="m-auto w-[min(480px,calc(100vw-32px))] rounded-card bg-surface p-6 text-primary backdrop:bg-black/50"
    >
      <form onSubmit={submit}>
        <h2 id={titleId} className="text-[23px] leading-tight font-extrabold">
          {t(`${action}Title`)}
        </h2>
        <p className="mt-2 font-bold break-words">{row.email}</p>
        <p className="mt-2 text-secondary">{t(`${action}Text`)}</p>
        {action === "delete" && (
          <label className="mt-4 block font-bold">
            {t("typeEmail")}
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="mt-1 h-12 w-full rounded-[12px] border-2 border-border bg-surface px-3.5 font-medium focus:border-accent-text"
            />
          </label>
        )}
        <p role="alert" className="mt-3 font-semibold text-danger empty:hidden">
          {failed && t("failed")}
        </p>
        <p role="status" className="mt-3 text-secondary empty:hidden">
          {starting && t("starting")}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => dialog.current?.close()}
            className={`${button} bg-subtle`}
          >
            {t("cancel")}
          </button>
          <button
            type="submit"
            disabled={busy || !ready}
            className={`${button} ${action === "delete" ? "bg-danger text-surface" : "bg-accent text-on-accent"}`}
          >
            {t(busy ? "working" : action)}
          </button>
        </div>
      </form>
    </dialog>
  );
}
