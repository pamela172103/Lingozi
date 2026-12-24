import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { CollectionAction, CollectionForm } from "@/components/collections/collection-controls";
import { LibraryShell } from "@/components/library/library-shell";
import {
  addWordsHref,
  COLLECTIONS_API,
  COLLECTIONS_PATH,
  collectionHref,
  type CollectionDetail,
  type CollectionPage,
} from "@/lib/library/collections";
import { apiGet } from "@/lib/library/server";
import { PRACTICE_PATH } from "@/lib/practice/api";

const panel = "mt-5 rounded-card border border-border bg-surface p-5 shadow-card";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string; pickPage?: string; q?: string }>;
}) {
  const t = await getTranslations("Collections");
  const { id } = await params;
  const query = await searchParams;
  const page = /^\d{1,8}$/.test(query.page ?? "") ? Number(query.page) : 1;
  const pickPage = /^\d{1,8}$/.test(query.pickPage ?? "") ? Number(query.pickPage) : 1;
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 100) : "";
  const href = collectionHref(id);
  const url = (members: number, candidates: number) =>
    new URLSearchParams({ page: String(members), pickPage: String(candidates), q }).toString();
  const result = await apiGet<CollectionDetail>(`${COLLECTIONS_API}/${encodeURIComponent(id)}?${url(page, pickPage)}`);
  if (result.status === "unauthorized") redirect("/auth/login");

  function list(data: CollectionPage, action: "add" | "remove", label: string, onPage: (page: number) => string) {
    return (
      <>
        {data.items.length === 0 ? (
          <p className="mt-2 text-sm text-secondary">{t(action === "add" ? "noCandidates" : "noWords")}</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {data.items.map((word) => (
              <li key={word.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0 flex-1 break-words">
                  <Link
                    href={`/library/vocabulary/${word.id}`}
                    className="font-medium text-accent-text hover:underline"
                  >
                    {word.term}
                  </Link>
                  {word.meaning && <p className="text-sm text-secondary">{word.meaning}</p>}
                </div>
                <CollectionAction collectionId={id} wordId={word.id} action={action} word={word.term} />
              </li>
            ))}
          </ul>
        )}
        {data.totalPages > 1 && (
          <nav aria-label={label} className="mt-3 flex flex-wrap items-center gap-4 text-sm">
            {data.page > 1 && (
              <Link href={onPage(data.page - 1)} className="py-3 text-accent-text underline">
                {t("previous")}
              </Link>
            )}
            <span>{t("page", { page: data.page, total: data.totalPages })}</span>
            {data.page < data.totalPages && (
              <Link href={onPage(data.page + 1)} className="py-3 text-accent-text underline">
                {t("next")}
              </Link>
            )}
          </nav>
        )}
      </>
    );
  }

  return (
    <LibraryShell active="collections">
      <Link href={COLLECTIONS_PATH} className="text-sm font-medium text-accent-text hover:underline">
        {t("back")}
      </Link>
      {result.status !== "ok" ? (
        <h1 role={result.status === "error" ? "alert" : undefined} className="mt-3 text-xl font-semibold">
          {t(result.status === "not-found" ? "missing" : "failed")}
        </h1>
      ) : (
        <>
          <h1 className="mt-3 text-3xl font-bold break-words">{result.data.collection.name}</h1>
          <p className="mt-2 text-sm text-secondary">{t("count", { count: result.data.collection.count })}</p>
          {result.data.collection.description && (
            <p className="mt-1 break-words whitespace-pre-wrap text-secondary">{result.data.collection.description}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={addWordsHref(id)}
              className="inline-flex min-h-11 items-center rounded-control border border-border-strong bg-surface px-4 text-sm font-medium hover:bg-subtle"
            >
              {t("addWords")}
            </Link>
            {result.data.collection.count > 0 && (
              <Link
                href={`${PRACTICE_PATH}?collection=${encodeURIComponent(id)}`}
                className="inline-flex min-h-11 items-center rounded-control bg-accent px-4 text-sm font-medium text-on-accent"
              >
                {t("practice")}
              </Link>
            )}
          </div>
          <section className={panel}>
            <h2 className="text-lg font-semibold">{t("members")}</h2>
            {list(result.data.members, "remove", t("members"), (p) => `${href}?${url(p, result.data.candidates.page)}`)}
          </section>
          <section className={panel}>
            <h2 className="text-lg font-semibold">{t("picker")}</h2>
            <form action={href} className="mt-3 flex flex-wrap items-end gap-2">
              <input type="hidden" name="page" value={result.data.members.page} />
              <label className="min-w-0 flex-1 text-sm font-medium">
                {t("search")}
                <input
                  type="search"
                  name="q"
                  defaultValue={q}
                  maxLength={100}
                  className="mt-1 min-h-11 w-full rounded-control border border-border-strong bg-canvas px-3 text-base"
                />
              </label>
              <button className="min-h-11 rounded-control border border-border-strong px-3 text-sm font-medium">
                {t("find")}
              </button>
            </form>
            {list(result.data.candidates, "add", t("picker"), (p) => `${href}?${url(result.data.members.page, p)}`)}
          </section>
          <section className={panel}>
            <h2 className="mb-3 text-lg font-semibold">{t("edit")}</h2>
            <CollectionForm key={result.data.collection.version} collection={result.data.collection} />
            <div className="mt-4 border-t border-border pt-4">
              <CollectionAction collectionId={id} action="delete" />
            </div>
          </section>
        </>
      )}
    </LibraryShell>
  );
}
