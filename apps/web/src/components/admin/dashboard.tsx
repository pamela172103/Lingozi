"use client";

import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect } from "react";

import type { LearnerOverview } from "@/lib/admin/api";
import { authRequest } from "@/lib/auth/api";

import { asDate, DayChart } from "./day-chart";
import { LearnerTable } from "./learner-table";
import { LoadError } from "./load-error";
import { useAdmin } from "./use-admin";

const TILES = ["new7", "activeToday", "active7", "active30", "neverStudied"] as const;

/** The admin page: how many accounts there are, how many study, and the list (ADR 0010). */
export function AdminDashboard() {
  const t = useTranslations("Admin");
  const format = useFormatter();
  const router = useRouter();
  const { data, failure, starting, retry } = useAdmin<LearnerOverview>("overview");
  const signedOut = failure === "signedOut";
  useEffect(() => {
    if (signedOut) router.replace("/auth/login?next=/admin");
  }, [signedOut, router]);

  async function signOut() {
    if (!(await authRequest("logout", {}))) router.replace("/auth/login?next=/admin");
  }

  const link =
    "flex min-h-11 cursor-pointer items-center rounded-[12px] px-2 text-base font-bold whitespace-nowrap sm:px-3 sm:text-[17px]";
  return (
    <>
      <header className="bg-(--look-brand) text-(--look-on-brand)">
        <div className="mx-auto flex min-h-16 max-w-[1240px] flex-wrap items-center gap-x-1 px-4 py-2 sm:px-5">
          <p className="mr-auto text-[22px] font-extrabold whitespace-nowrap sm:text-[25px]">
            Lingozi <span className="text-[17px] font-bold sm:text-[19px]">{t("title")}</span>
          </p>
          {/* The study app is a plain page outside the Next.js router, so this is a full navigation. */}
          <a href="/" className={link}>
            {t("openApp")}
          </a>
          <button type="button" onClick={signOut} className={link}>
            {t("signOut")}
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-5 pt-8 pb-20 text-primary">
        {failure === "forbidden" ? (
          <>
            <h1 className="text-[34px] leading-[1.15] font-extrabold">{t("forbiddenTitle")}</h1>
            <p className="mt-2 text-secondary">{t("forbidden")}</p>
          </>
        ) : (
          <>
            <h1 className="text-[34px] leading-[1.15] font-extrabold">{t("heading")}</h1>
            <p className="mt-2 max-w-[68ch] text-secondary">{t("intro")}</p>
            {failure === "failed" && <LoadError retry={retry} />}
            {!data && !failure && (
              <p role="status" className="mt-6">
                {t(starting ? "starting" : "loading")}
              </p>
            )}
            {data && (
              <>
                <div className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-[auto_1fr]">
                  <div>
                    <p className="font-bold">{t("tile.total")}</p>
                    <p className="text-[64px] leading-none font-extrabold">{format.number(data.total)}</p>
                    <p className="text-secondary">{t("tile.totalNote", { count: data.new30 })}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-4 self-center sm:grid-cols-3 lg:grid-cols-5">
                    {TILES.map((key) => (
                      <div key={key} className="flex flex-col-reverse justify-end">
                        <dt className="leading-tight text-secondary">{t(`tile.${key}`)}</dt>
                        <dd className="text-[30px] leading-tight font-extrabold">{format.number(data[key])}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="mt-12 grid items-end gap-10 md:grid-cols-2">
                  <DayChart
                    title={t("chart.active")}
                    note={t("chart.activeNote")}
                    unit="people"
                    days={data.days.map((d) => ({ date: d.date, value: d.active }))}
                  />
                  <DayChart
                    title={t("chart.new")}
                    note={t("chart.newNote")}
                    unit="accounts"
                    days={data.days.map((d) => ({ date: d.date, value: d.newAccounts }))}
                  />
                </div>
                <details className="mt-6">
                  <summary className="cursor-pointer font-bold text-accent-text">{t("chart.table")}</summary>
                  <table className="mt-3 text-base [&_td]:py-1 [&_td]:pr-8 [&_th]:py-1 [&_th]:pr-8 [&_th]:text-left">
                    <thead>
                      <tr>
                        <th scope="col">{t("chart.date")}</th>
                        <th scope="col">{t("chart.active")}</th>
                        <th scope="col">{t("chart.new")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...data.days].reverse().map((d) => (
                        <tr key={d.date}>
                          <td>
                            {format.dateTime(asDate(d.date), { day: "2-digit", month: "2-digit", year: "numeric" })}
                          </td>
                          <td>{format.number(d.active)}</td>
                          <td>{format.number(d.newAccounts)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
                <LearnerTable onChanged={retry} />
              </>
            )}
          </>
        )}
      </main>
    </>
  );
}
