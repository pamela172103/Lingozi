"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

/** A day of the API ("2026-12-26") as a date that prints the same day in every time zone. */
export const asDate = (day: string) => new Date(`${day}T12:00:00Z`);

interface DayChartProps {
  title: string;
  note: string;
  days: { date: string; value: number }[];
  unit: "people" | "accounts";
}

/** Columns for the last 30 days, one measure. Pointing at a day shows its number; the page also has the numbers as a table. */
export function DayChart({ title, note, days, unit }: DayChartProps) {
  const t = useTranslations("Admin.chart");
  const format = useFormatter();
  const [shown, setShown] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.value));
  // An even top keeps the middle line a whole number of people.
  const top = Math.max(2, Math.ceil(max / 2) * 2);
  const short = (day: string) => format.dateTime(asDate(day), { day: "numeric", month: "numeric" });
  const current = shown === null ? undefined : days[shown];

  return (
    <figure className="min-w-0">
      <figcaption>
        <h2 className="text-[21px] leading-tight font-extrabold">{title}</h2>
        <p className="mt-1 text-[15px] leading-snug text-secondary">{note}</p>
      </figcaption>
      <div
        role="img"
        aria-label={t("summary", { title, max, today: days.at(-1)?.value ?? 0 })}
        className="mt-10 grid grid-cols-[auto_1fr] gap-x-2 text-[13px] text-secondary"
        onPointerLeave={() => setShown(null)}
      >
        <div className="flex h-40 flex-col justify-between text-right leading-none tabular-nums">
          {[top, top / 2, 0].map((n) => (
            <span key={n} className="-my-1.5">
              {format.number(n)}
            </span>
          ))}
        </div>
        <div className="relative h-40">
          {[0, 50, 100].map((y) => (
            <span
              key={y}
              className="pointer-events-none absolute inset-x-0 h-px bg-border"
              style={{ top: `${y}%` }}
            ></span>
          ))}
          <div className="absolute inset-0 flex">
            {days.map((day, i) => (
              <div
                key={day.date}
                className="flex h-full flex-1 items-end justify-center px-px"
                onPointerEnter={() => setShown(i)}
                onPointerDown={() => setShown(i)}
              >
                <span
                  className={`w-full max-w-4 rounded-t-[4px] bg-accent-text ${shown !== null && shown !== i ? "opacity-40" : ""}`}
                  style={{ height: `${(day.value / top) * 100}%` }}
                ></span>
              </div>
            ))}
          </div>
          {current && shown !== null && (
            <div
              className="pointer-events-none absolute bottom-full mb-1 rounded-[10px] bg-accent px-2.5 py-1 text-[15px] leading-tight whitespace-nowrap text-on-accent"
              style={
                shown < days.length / 2
                  ? { left: `${(shown / days.length) * 100}%` }
                  : { right: `${(1 - (shown + 1) / days.length) * 100}%` }
              }
            >
              <b>{t(unit, { count: current.value })}</b> · {short(current.date)}
            </div>
          )}
        </div>
        <span></span>
        <div className="mt-2 flex justify-between">
          {[0, Math.floor(days.length / 2), days.length - 1].map((i) => (
            <span key={i}>{days[i] && short(days[i].date)}</span>
          ))}
        </div>
      </div>
    </figure>
  );
}
