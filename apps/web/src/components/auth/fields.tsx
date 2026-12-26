"use client";

import { useTranslations } from "next-intl";
import {
  useEffect,
  useEffectEvent,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

import type { AuthFailure } from "@/lib/auth/api";

const buttonBase =
  "flex h-12 w-full items-center justify-center rounded-control px-4 text-[17px] font-bold transition-[filter]";
export const outlineButton = `${buttonBase} bg-subtle text-primary enabled:hover:brightness-95 disabled:cursor-not-allowed`;
export const textLink = "font-bold text-accent-text underline underline-offset-[3px]";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  ref?: Ref<HTMLInputElement>;
}

/** One labelled input with its hint and error. A password can be shown while typing. */
export function Field({ id, label, hint, error, type = "text", ...input }: FieldProps) {
  const t = useTranslations("Auth.form");
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  // Text typed (or filled in by the browser) before the page's code has loaded is still in the box, but the form does not know it
  // and would empty the box at the next change.
  const adoptEarlyText = useEffectEvent(() => {
    const target = document.getElementById(id) as HTMLInputElement | null;
    if (target?.value && target.value !== input.value) input.onChange?.({ target } as ChangeEvent<HTMLInputElement>);
  });
  useEffect(() => adoptEarlyText(), []);
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="font-bold text-primary">
          {label}
        </label>
        {secret && (
          <button
            type="button"
            aria-controls={id}
            aria-pressed={shown}
            onClick={() => setShown(!shown)}
            className="min-h-6 cursor-pointer text-base font-bold text-accent-text"
          >
            {t("showPassword")}
          </button>
        )}
      </div>
      <input
        {...input}
        id={id}
        name={id}
        type={secret && shown ? "text" : type}
        required
        aria-invalid={!!error}
        aria-describedby={described || undefined}
        className={`mt-1 h-12 w-full rounded-[12px] border-2 bg-surface px-3.5 text-[17px] text-primary focus:border-accent-text focus:outline-0 ${
          error ? "border-danger" : "border-border"
        }`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-[15px] text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-base font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const never = () => () => undefined;

/**
 * Disabled until the page's code runs: before that the browser itself would send the form, with the password in the address.
 * A disabled submit button also stops the Enter key.
 */
export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  const ready = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return (
    <button
      type="submit"
      disabled={!ready}
      aria-disabled={busy}
      className={`${buttonBase} mt-6 bg-accent text-on-accent hover:brightness-95 ${busy ? "cursor-not-allowed" : ""}`}
    >
      {busy && (
        <span
          aria-hidden="true"
          className="mr-2 inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
        />
      )}
      {children}
    </button>
  );
}

/** What went wrong with the whole form, or that the server is still starting. */
export function FormMessage({
  failure,
  starting,
  children,
}: {
  failure: AuthFailure | null;
  starting: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations("Auth");
  if (starting) {
    return (
      <p role="status" className="mt-4 text-base text-secondary">
        {t("form.starting")}
      </p>
    );
  }
  if (!failure) return null;
  return (
    <p role="alert" className="mt-4 text-base font-semibold text-danger">
      {t(`error.${failure.error}`, { minutes: failure.minutes, remaining: failure.remaining })} {children}
    </p>
  );
}
