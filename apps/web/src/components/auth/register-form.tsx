"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useRef, useState, type FormEvent } from "react";

import { isValidEmail, normalizeEmail } from "@/lib/auth/email";
import { isLongEnough, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/auth/password";

import { Field, FormMessage, SubmitButton, textLink } from "./fields";
import { useAuthForm } from "./use-auth-form";

/** Creates an account with email and password, then opens the app signed in (ADR 0004, amended 2026-12-26). */
export function RegisterForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const form = useAuthForm();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [wrong, setWrong] = useState<"email" | "password" | "repeat" | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const repeatRef = useRef<HTMLInputElement>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const first = !isValidEmail(email)
      ? "email"
      : !isLongEnough(password)
        ? "password"
        : repeat !== password
          ? "repeat"
          : null;
    setWrong(first);
    if (first) {
      form.clear();
      ({ email: emailRef, password: passwordRef, repeat: repeatRef })[first].current?.focus();
      return;
    }
    if (await form.send("register", { email: normalizeEmail(email), password })) router.replace("/");
  }

  const taken = form.failure?.error === "emailTaken";
  return (
    <>
      <h1 className="text-[34px] leading-[1.15] font-extrabold text-primary">{t("register.title")}</h1>
      <p className="mt-1 text-balance text-secondary">{t("register.subtitle")}</p>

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
          error={wrong === "email" ? t("error.invalidEmail") : null}
        />
        <Field
          ref={passwordRef}
          id="password"
          type="password"
          label={t("form.password")}
          hint={t("form.passwordHint", { min: PASSWORD_MIN_LENGTH })}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={wrong === "password" ? t("error.passwordShort", { min: PASSWORD_MIN_LENGTH }) : null}
        />
        <Field
          ref={repeatRef}
          id="repeat"
          type="password"
          label={t("form.repeat")}
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          value={repeat}
          onChange={(event) => setRepeat(event.target.value)}
          error={wrong === "repeat" ? t("error.passwordMismatch") : null}
        />
        <FormMessage failure={form.failure} starting={form.starting}>
          {(taken || form.failure?.error === "needsEmailCode") && (
            <Link href={taken ? "/auth/login" : "/auth/forgot"} className={textLink}>
              {t(taken ? "register.login" : "login.forgot")}
            </Link>
          )}
        </FormMessage>
        <SubmitButton busy={form.busy}>{form.busy ? t("register.sending") : t("register.submit")}</SubmitButton>
      </form>

      <p className="mt-4 text-base text-secondary">
        {t("register.haveAccount")}{" "}
        <Link href="/auth/login" className={textLink}>
          {t("register.login")}
        </Link>
      </p>
    </>
  );
}
