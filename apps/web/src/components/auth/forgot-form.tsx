"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { isValidEmail, normalizeEmail } from "@/lib/auth/email";
import { isLongEnough, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/auth/password";

import { Field, FormMessage, SubmitButton, textLink } from "./fields";
import { useAuthForm } from "./use-auth-form";

/** Forgotten password: ask for a 6-digit code by email, then set a new password with it (ADR 0004, amended 2026-12-26). */
export function ForgotForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const form = useAuthForm();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [wrong, setWrong] = useState<"email" | "code" | "password" | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sentTo) codeRef.current?.focus();
  }, [sentTo]);

  async function askForCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valid = isValidEmail(email);
    setWrong(valid ? null : "email");
    if (!valid) {
      form.clear();
      emailRef.current?.focus();
      return;
    }
    const address = normalizeEmail(email);
    if (await form.send("password/forgot", { email: address })) setSentTo(address);
  }

  async function setNewPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const first = !/^\d{6}$/u.test(code.trim()) ? "code" : !isLongEnough(password) ? "password" : null;
    setWrong(first);
    if (first) {
      form.clear();
      (first === "code" ? codeRef : passwordRef).current?.focus();
      return;
    }
    if (await form.send("password/reset", { email: sentTo!, code: code.trim(), password })) router.replace("/");
  }

  return (
    <>
      <h1 className="text-[34px] leading-[1.15] font-extrabold text-primary">{t("forgot.title")}</h1>
      <p className="mt-1 text-balance text-secondary">
        {sentTo ? t("forgot.sent", { email: sentTo }) : t("forgot.subtitle")}
      </p>

      {sentTo ? (
        <form key="reset" noValidate onSubmit={setNewPassword} className="mt-2">
          <Field
            ref={codeRef}
            id="code"
            label={t("forgot.code")}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            error={wrong === "code" ? t("error.codeFormat") : null}
          />
          <Field
            ref={passwordRef}
            id="password"
            type="password"
            label={t("forgot.newPassword")}
            hint={t("form.passwordHint", { min: PASSWORD_MIN_LENGTH })}
            autoComplete="new-password"
            maxLength={PASSWORD_MAX_LENGTH}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={wrong === "password" ? t("error.passwordShort", { min: PASSWORD_MIN_LENGTH }) : null}
          />
          <FormMessage failure={form.failure} starting={form.starting} />
          <SubmitButton busy={form.busy}>{form.busy ? t("forgot.saving") : t("forgot.save")}</SubmitButton>
          <button
            type="button"
            className={`mt-4 text-base ${textLink}`}
            onClick={() => {
              form.clear();
              setWrong(null);
              setCode("");
              setSentTo(null);
            }}
          >
            {t("forgot.again")}
          </button>
        </form>
      ) : (
        <form key="ask" noValidate onSubmit={askForCode} className="mt-2">
          <Field
            ref={emailRef}
            id="email"
            type="email"
            label={t("form.email")}
            inputMode="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={wrong === "email" ? t("error.invalidEmail") : null}
          />
          <FormMessage failure={form.failure} starting={form.starting} />
          <SubmitButton busy={form.busy}>{form.busy ? t("forgot.sending") : t("forgot.submit")}</SubmitButton>
        </form>
      )}

      <p className="mt-4 text-base">
        <Link href="/auth/login" className={textLink}>
          {t("forgot.back")}
        </Link>
      </p>
    </>
  );
}
