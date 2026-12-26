"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, type FormEvent } from "react";

import { pageAfterSignIn } from "@/lib/auth/next-page";
import { isValidEmail, normalizeEmail } from "@/lib/auth/email";

import { Field, FormMessage, outlineButton, SubmitButton, textLink } from "./fields";
import { useAuthForm } from "./use-auth-form";

/**
 * Sign-in with email and password (ADR 0004, amended 2026-12-26). Google and Facebook stay visible but disabled until
 * US-AUTH-04 and US-AUTH-05 exist, so no button looks usable when it is not (AGENTS.md §6).
 */
export function LoginForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const form = useAuthForm();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [missing, setMissing] = useState<"email" | "password" | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const noteId = useId();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const wrong = !isValidEmail(email) ? "email" : password === "" ? "password" : null;
    setMissing(wrong);
    if (wrong) {
      form.clear();
      (wrong === "email" ? emailRef : passwordRef).current?.focus();
      return;
    }
    if (await form.send("login", { email: normalizeEmail(email), password })) router.replace(pageAfterSignIn());
  }

  return (
    <>
      <h1 className="text-[34px] leading-[1.15] font-extrabold text-primary">{t("login.title")}</h1>
      <p className="mt-1 text-balance text-secondary">{t("login.subtitle")}</p>

      <form noValidate onSubmit={onSubmit} className="mt-2">
        <Field
          ref={emailRef}
          id="email"
          type="email"
          label={t("form.email")}
          inputMode="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={missing === "email" ? t("error.invalidEmail") : null}
        />
        <Field
          ref={passwordRef}
          id="password"
          type="password"
          label={t("form.password")}
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={missing === "password" ? t("error.passwordMissing") : null}
        />
        <FormMessage failure={form.failure} starting={form.starting}>
          {form.failure?.error === "wrongCredentials" && t("login.earlierAccount")}
        </FormMessage>
        <SubmitButton busy={form.busy}>{form.busy ? t("login.sending") : t("login.submit")}</SubmitButton>
      </form>

      <p className="mt-4 text-base">
        <Link href="/auth/forgot" className={textLink}>
          {t("login.forgot")}
        </Link>
      </p>
      <p className="mt-2 text-base text-secondary">
        {t("login.noAccount")}{" "}
        <Link href="/auth/register" className={textLink}>
          {t("login.register")}
        </Link>
      </p>

      <p className="mt-5 text-center text-base text-muted">{t("login.or")}</p>
      <div className="mt-3 flex flex-col gap-3">
        {["Google", "Facebook"].map((provider) => (
          <button
            key={provider}
            type="button"
            disabled
            aria-describedby={`${noteId}-${provider}`}
            className={outlineButton}
          >
            {t("login.provider", { provider })}
            <span id={`${noteId}-${provider}`} className="ml-2 text-[15px] font-medium text-muted">
              {t("login.comingSoon")}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
