import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { LibraryShell } from "@/components/library/library-shell";
import { TypingGame } from "@/components/practice/typing-game";
import { COLLECTIONS_API, type Collection } from "@/lib/library/collections";
import { apiGet } from "@/lib/library/server";
import type { ItemPage } from "@/lib/library/types";
import { PRACTICE_PATH, type TypingRound } from "@/lib/practice/api";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Typing");
  return { title: t("title") };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ session?: string; collection?: string; order?: string }>;
}) {
  const t = await getTranslations("Typing");
  const { session, collection, order } = await searchParams;
  const [result, collections, existing] = await Promise.all([
    apiGet<ItemPage>("/api/library/items?kind=word&page=1&pageSize=10"),
    apiGet<Collection[]>(COLLECTIONS_API),
    typeof session === "string" && /^[a-f0-9-]{36}$/i.test(session)
      ? apiGet<TypingRound>(`/api/practice/typing/${encodeURIComponent(session)}`)
      : null,
  ]);
  if ([result.status, collections.status, existing?.status].includes("unauthorized")) redirect("/auth/login");

  const sets = collections.status === "ok" ? collections.data : [];
  const selected = sets.find((set) => set.id === (existing?.status === "ok" ? existing.data.collectionId : collection));

  return (
    <LibraryShell active="game">
      <Link href="/library/vocabulary" className="text-sm font-medium text-accent-text hover:underline">
        {t("back")}
      </Link>
      <h1 className="mt-3 text-3xl font-bold text-primary">{t("title")}</h1>
      {(result.status === "ok" || existing?.status === "ok") && (
        <TypingGame
          key={JSON.stringify([session, collection, order])}
          collections={sets}
          collectionUnavailable={collections.status !== "ok" || (!!collection && !selected)}
          source={selected?.id ?? ""}
          initialOrder={existing?.status === "ok" ? existing.data.order : order === "ordered" ? "ordered" : "random"}
          available={result.status === "ok" ? result.data.totalCount : null}
          initial={existing?.status === "ok" ? existing.data : null}
          unavailable={!!session && existing?.status !== "ok"}
        />
      )}
      {result.status !== "ok" && existing?.status !== "ok" && (
        <div role="alert" className="mt-6 rounded-card border border-border bg-surface p-6">
          <p>{t("failed")}</p>
          <Link className="mt-3 inline-flex text-accent-text underline" href={PRACTICE_PATH}>
            {t("retry")}
          </Link>
        </div>
      )}
    </LibraryShell>
  );
}
