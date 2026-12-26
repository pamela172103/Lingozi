"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import type { LearnerPage, LearnerRow } from "@/lib/admin/api";

import { ConfirmAccountAction, type AccountAction } from "./account-actions";
import { asDate } from "./day-chart";
import { LoadError } from "./load-error";
import { useAdmin } from "./use-admin";

const SORTS = {
  last: "sortLast",
  created: "sortCreated",
  words: "sortWords",
  answers: "sortAnswers",
  email: "sortEmail",
  blocked: "sortBlocked",
} as const;
const field = "mt-1 h-12 w-full rounded-[12px] border-2 border-border bg-surface px-3.5 focus:border-accent-text";
const button =
  "min-h-11 rounded-control bg-subtle px-4 font-bold enabled:cursor-pointer enabled:hover:brightness-95 disabled:opacity-50";

const rowButton =
  "min-h-11 cursor-pointer rounded-[10px] px-2.5 font-bold whitespace-nowrap underline-offset-4 hover:underline";

/** Every account with its counts: search, order, 20 to a page. Learners can be blocked, unblocked and deleted. */
export function LearnerTable({ onChanged }: { onChanged: () => void }) {
  const t = useTranslations("Admin.list");
  const format = useFormatter();
  const [text, setText] = useState("");
  const [query, setQuery] = useState({ search: "", sort: "last" as keyof typeof SORTS, page: 1 });
  useEffect(() => {
    const timer = setTimeout(
      () => setQuery((q) => (q.search === text.trim() ? q : { ...q, search: text.trim(), page: 1 })),
      300,
    );
    return () => clearTimeout(timer);
  }, [text]);
  const params = new URLSearchParams({ search: query.search, sort: query.sort, page: String(query.page) });
  const { data, failure, loading, retry } = useAdmin<LearnerPage>(`learners?${params}`);
  const [asking, setAsking] = useState<{ row: LearnerRow; action: AccountAction } | null>(null);
  const [done, setDone] = useState("");
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const day = (date: Date) => format.dateTime(date, { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <section className="mt-14" aria-labelledby="learners">
      <h2 id="learners" className="text-[23px] font-extrabold">
        {t("title")}
      </h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_240px]">
        <label className="font-bold">
          {t("search")}
          <input
            type="search"
            maxLength={100}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className={`${field} font-medium`}
          />
        </label>
        <label className="font-bold">
          {t("sort")}
          <select
            value={query.sort}
            onChange={(e) => setQuery((q) => ({ ...q, sort: e.target.value as keyof typeof SORTS, page: 1 }))}
            className={`${field} font-medium`}
          >
            {Object.entries(SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {t(label)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p role="status" className="mt-4 font-bold empty:hidden">
        {done}
      </p>
      {failure && <LoadError retry={retry} />}
      {data && (
        <>
          <p role="status" className="mt-4 text-secondary">
            {data.total ? t("count", { count: data.total }) : t("none")}
          </p>
          {data.total > 0 && (
            <div
              role="region"
              aria-label={t("title")}
              tabIndex={0}
              aria-busy={loading}
              className={`mt-2 overflow-x-auto ${loading ? "opacity-60" : ""}`}
            >
              <table className="w-full min-w-[1140px] text-base [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2 [&_th]:align-bottom [&_th]:text-[15px] [&_th]:leading-tight [&_th]:font-bold [&_th]:text-secondary [&_tr>*:first-child]:pl-0">
                <thead>
                  <tr className="border-b-2 border-border text-left">
                    <th scope="col">{t("email")}</th>
                    <th scope="col">{t("created")}</th>
                    <th scope="col">{t("last")}</th>
                    {(["days", "sets", "words", "learned", "answers", "accuracy"] as const).map((k) => (
                      <th key={k} scope="col" className="text-right">
                        {t(k)}
                      </th>
                    ))}
                    <th scope="col">{t("actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => (
                    <tr key={row.email} className="border-b border-border">
                      <td className="max-w-[300px]">
                        <span className="font-bold break-words">{row.email}</span>
                        {row.isAdmin && (
                          <span className="ml-2 inline-block rounded-lg bg-subtle px-2 text-[14px] font-bold">
                            {t("admin")}
                          </span>
                        )}
                        {row.isBlocked && (
                          <span className="ml-2 inline-block rounded-lg bg-subtle px-2 text-[14px] font-bold text-danger">
                            {t("blocked")}
                          </span>
                        )}
                        {row.name && <span className="block truncate text-secondary">{row.name}</span>}
                      </td>
                      <td className="whitespace-nowrap">{day(new Date(row.createdAt))}</td>
                      <td className="whitespace-nowrap">
                        {row.lastStudied ? (
                          day(asDate(row.lastStudied))
                        ) : (
                          <span className="text-secondary">{t("never")}</span>
                        )}
                      </td>
                      {[row.studyDays, row.sets, row.words, row.learned, row.answers].map((n, i) => (
                        <td key={i} className="text-right tabular-nums">
                          {format.number(n)}
                        </td>
                      ))}
                      <td className="text-right tabular-nums">
                        {row.answers ? format.number(row.correct / row.answers, { style: "percent" }) : "–"}
                      </td>
                      <td className="whitespace-nowrap">
                        {!row.isAdmin &&
                          ([row.isBlocked ? "unblock" : "block", "delete"] as const).map((action) => (
                            <button
                              key={action === "delete" ? action : "block"}
                              type="button"
                              aria-label={t("actionOn", { action: t(action), email: row.email })}
                              onClick={() => setAsking({ row, action })}
                              className={`${rowButton} ${action === "delete" ? "text-danger" : "text-accent-text"}`}
                            >
                              {t(action)}
                            </button>
                          ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 && (
            <div className="mt-4 flex items-center gap-3">
              <button
                type="button"
                className={button}
                disabled={data.page <= 1}
                onClick={() => setQuery((q) => ({ ...q, page: data.page - 1 }))}
              >
                {t("previous")}
              </button>
              <span>{t("page", { page: data.page, pages })}</span>
              <button
                type="button"
                className={button}
                disabled={data.page >= pages}
                onClick={() => setQuery((q) => ({ ...q, page: data.page + 1 }))}
              >
                {t("next")}
              </button>
            </div>
          )}
        </>
      )}
      {asking && (
        <ConfirmAccountAction
          {...asking}
          onClose={() => setAsking(null)}
          onDone={() => {
            setDone(t(`${asking.action}Done`, { email: asking.row.email }));
            retry();
            onChanged();
          }}
        />
      )}
    </section>
  );
}
