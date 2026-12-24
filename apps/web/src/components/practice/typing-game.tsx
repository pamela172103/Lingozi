"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { collectionHref, type Collection } from "@/lib/library/collections";
import { LIMITS } from "@/lib/library/kinds";
import {
  checkTyping,
  PRACTICE_PATH,
  startTyping,
  typingClue,
  type RoundAnswer,
  type TypingOrder,
  type TypingRound,
} from "@/lib/practice/api";

const primary =
  "inline-flex min-h-11 justify-center items-center rounded-control bg-accent px-5 py-2 text-sm font-semibold text-on-accent hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50";
const secondary =
  "inline-flex min-h-11 justify-center items-center rounded-control border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-primary hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50";
const card = "rounded-card border border-border bg-surface p-5 shadow-card sm:p-7";
const sizes = [5, 10, 20] as const;

export function TypingGame({
  available,
  collections,
  collectionUnavailable,
  source,
  initial,
  initialOrder,
  unavailable,
}: {
  available: number | null;
  collections: Collection[];
  collectionUnavailable: boolean;
  source: string;
  initial: TypingRound | null;
  initialOrder: TypingOrder;
  unavailable: boolean;
}) {
  const t = useTranslations("Typing");
  const [round, setRound] = useState(initial);
  const [count, setCount] = useState(10);
  const [collection, setCollection] = useState(source);
  const [order, setOrder] = useState(initialOrder);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<RoundAnswer | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [hintCount, setHintCount] = useState(0);
  const [example, setExample] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<"expired" | "empty" | "failed" | "unavailable" | null>(
    unavailable ? "unavailable" : null,
  );
  const busyRef = useRef(false);
  const [pendingStart, setPendingStart] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);
  const question = round?.question;
  const selected = collections.find((set) => set.id === collection);
  const availableCount = selected?.count ?? available;

  useEffect(() => {
    if (feedback) nextRef.current?.focus();
    else if (question) inputRef.current?.focus();
    else if (round) summaryRef.current?.focus();
  }, [feedback, question, round]);

  async function run(action: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const id = pendingStart ?? crypto.randomUUID();
      setPendingStart(id);
      const result = await startTyping(id, count, selected?.id ?? null, order);
      if ("error" in result) {
        setError(result.error);
        if (result.error === "empty" || result.error === "unavailable") setPendingStart(null);
        return;
      }

      window.history.replaceState(null, "", `${PRACTICE_PATH}?session=${result.data.id}`);
      setPendingStart(null);
      setRound(result.data);
    });
  }

  function submit(value: string | null) {
    if (!round || !question) return;
    void run(async () => {
      const result = await checkTyping(round.id, question.id, value);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      const graded = result.data.results.find((item) => item.id === question.id);
      if (!graded) {
        setError("failed");
        return;
      }
      setFeedback(graded);
      setRound(result.data);
    });
  }

  function next() {
    setAnswer("");
    setFeedback(null);
    setHint(null);
    setExample(null);
    setHintCount(0);
    setError(null);
  }

  function showClue(kind: "hint" | "example") {
    if (!round || !question) return;
    const letters = kind === "hint" ? hintCount + 1 : 0;
    void run(async () => {
      const result = await typingClue(round.id, question.id, letters);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      if (kind === "example") {
        setExample(result.data.example);
      } else {
        setHint(result.data.hint ?? t("noHint"));
        setHintCount(result.data.hint ? letters : 3);
      }
    });
  }

  return (
    <div className="mt-5 space-y-4">
      {error && (
        <div role="alert" className="rounded-control border border-danger bg-surface p-3 text-sm text-danger">
          {t(error)}
          {error === "expired" && (
            <Link href="/auth/login" className="ml-2 underline">
              {t("signIn")}
            </Link>
          )}
        </div>
      )}
      {!round && (
        <section className={card}>
          <h2 className="text-xl font-semibold">{t("setup")}</h2>
          <p className="mt-2 text-secondary">{t("intro")}</p>
          {available === 0 && !selected ? (
            <div className="mt-5 rounded-control bg-subtle p-4">
              <p>{t("empty")}</p>
              <Link className={`${primary} mt-4`} href="/library/vocabulary/new">
                {t("addWord")}
              </Link>
            </div>
          ) : (
            <form onSubmit={start} className="mt-6 flex flex-wrap items-end gap-3">
              {(collections.length > 0 || collectionUnavailable) && (
                <div className="min-w-0 basis-full">
                  <label className="block text-sm font-medium" htmlFor="round-source">
                    {t("source")}
                  </label>
                  <select
                    id="round-source"
                    value={collection}
                    onChange={(event) => {
                      setCollection(event.target.value);
                      setError(null);
                    }}
                    disabled={busy || pendingStart !== null}
                    className="mt-2 min-h-11 max-w-full rounded-control border border-border-strong bg-surface px-3"
                  >
                    <option value="">{t("allWords")}</option>
                    {collections.map((set) => (
                      <option key={set.id} value={set.id}>
                        {set.name}
                      </option>
                    ))}
                  </select>
                  {collectionUnavailable && <p className="mt-2 text-sm text-danger">{t("sourceUnavailable")}</p>}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium" htmlFor="round-order">
                  {t("order")}
                </label>
                <select
                  id="round-order"
                  value={order}
                  onChange={(event) => setOrder(event.target.value === "ordered" ? "ordered" : "random")}
                  disabled={busy || pendingStart !== null}
                  className="mt-2 min-h-11 rounded-control border border-border-strong bg-surface px-3"
                >
                  <option value="random">{t("random")}</option>
                  <option value="ordered">{t("ordered")}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium" htmlFor="round-size">
                  {t("roundSize")}
                </label>
                <select
                  id="round-size"
                  value={count}
                  onChange={(event) => setCount(Number(event.target.value))}
                  disabled={busy || pendingStart !== null}
                  className="mt-2 min-h-11 rounded-control border border-border-strong bg-surface px-3"
                >
                  {sizes.map((size) => (
                    <option key={size} value={size}>
                      {t("words", { count: size })}
                    </option>
                  ))}
                </select>
              </div>
              <button className={primary} disabled={busy || availableCount === 0}>
                {t(busy ? "starting" : "start")}
              </button>
              {availableCount !== null && (
                <p className="basis-full text-sm text-secondary">
                  {t(selected ? "collectionCount" : "available", { count: availableCount })}
                </p>
              )}
              {selected && availableCount === 0 && (
                <p className="basis-full text-sm">
                  {t("emptyCollection")}{" "}
                  <Link href={collectionHref(selected.id)} className="text-accent-text underline">
                    {t("addToCollection")}
                  </Link>
                </p>
              )}
            </form>
          )}
        </section>
      )}
      {round && (question || feedback) && (
        <section className={card}>
          <div className="mb-5 flex items-center justify-between gap-3 text-sm font-medium text-secondary">
            <p>{t("position", { number: feedback?.number ?? question?.number ?? 0, total: round.total })}</p>
            <p>{t("correctCount", { count: round.correct })}</p>
          </div>
          <progress
            aria-label={t("progress")}
            className="mb-6 block h-2 w-full accent-accent"
            max={round.total}
            value={round.results.length}
          />
          <p className="text-sm font-medium text-accent-text">{t("prompt")}</p>
          <h2 className="mt-2 text-2xl font-bold break-words whitespace-pre-wrap">
            {feedback?.meaning ?? question?.meaning}
          </h2>
          {feedback ? (
            <div className="mt-6 space-y-4">
              <div role="status" className="rounded-control bg-subtle p-4">
                <p className={feedback.correct ? "font-semibold text-success" : "font-semibold text-danger"}>
                  {t(feedback.correct ? "right" : feedback.submitted ? "wrong" : "skipped")}
                </p>
                <p className="mt-1 break-words">{t("expected", { word: feedback.expected })}</p>
              </div>
              <button ref={nextRef} type="button" className={primary} onClick={next}>
                {t(question ? "next" : "viewResults")}
              </button>
            </div>
          ) : (
            question && (
              <form
                className="mt-5 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (answer.trim()) submit(answer);
                }}
              >
                {question.partOfSpeech && <p className="text-sm text-secondary">{question.partOfSpeech}</p>}
                <div>
                  <label htmlFor="typing-answer" className="text-sm font-medium">
                    {t("answer")}
                  </label>
                  <input
                    id="typing-answer"
                    ref={inputRef}
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    maxLength={LIMITS.term}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    readOnly={busy}
                    className="mt-2 min-h-12 w-full rounded-control border border-border-strong bg-canvas px-4 text-base"
                  />
                </div>
                {(hint || example) && (
                  <div role="status" className="space-y-1 rounded-control bg-accent-subtle p-3 text-sm break-words">
                    {hint && <p>{t("hintValue", { hint })}</p>}
                    {example && <p>{t("exampleValue", { example })}</p>}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className={primary} disabled={busy || !answer.trim()}>
                    {t("check")}
                  </button>
                  <button
                    type="button"
                    className={secondary}
                    disabled={busy || hintCount === 3}
                    onClick={() => showClue("hint")}
                  >
                    {t("hint", { count: 3 - hintCount })}
                  </button>
                  {question.hasExample && (
                    <button
                      type="button"
                      className={secondary}
                      disabled={busy || !!example}
                      onClick={() => showClue("example")}
                    >
                      {t("example")}
                    </button>
                  )}
                  <button type="button" className={secondary} disabled={busy} onClick={() => submit(null)}>
                    {t("skip")}
                  </button>
                </div>
              </form>
            )
          )}
        </section>
      )}
      {round && !question && !feedback && (
        <section className={card}>
          <h2 ref={summaryRef} tabIndex={-1} className="text-xl font-semibold">
            {t("complete")}
          </h2>
          <p className="mt-2 text-secondary">
            {t("score", {
              correct: round.correct,
              total: round.total,
              percent: Math.round((100 * round.correct) / round.total),
            })}
          </p>
          <h3 className="mt-6 font-semibold">{t("review")}</h3>
          {round.correct === round.total ? (
            <p className="mt-2 text-sm text-success">{t("allRight")}</p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {round.results
                .filter((item) => !item.correct)
                .map((item) => (
                  <li key={item.id} className="py-3 text-sm break-words">
                    <p className="font-semibold">{item.expected}</p>
                    <p className="text-secondary">{item.meaning}</p>
                    <p className="mt-1 text-danger">
                      {item.submitted ? t("submitted", { word: item.submitted }) : t("skipped")}
                    </p>
                  </li>
                ))}
            </ul>
          )}
          <button
            type="button"
            className={`${primary} mt-7`}
            onClick={() => {
              const params = new URLSearchParams();
              if (selected) params.set("collection", selected.id);
              if (order === "ordered") params.set("order", order);
              window.history.replaceState(null, "", params.size ? `${PRACTICE_PATH}?${params}` : PRACTICE_PATH);
              setRound(null);
              next();
            }}
          >
            {t("playAgain")}
          </button>
        </section>
      )}
    </div>
  );
}
