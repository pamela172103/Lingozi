import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { CreateCollectionDialog } from "@/components/collections/collection-controls";
import { LibraryShell } from "@/components/library/library-shell";
import { addWordsHref, collectionHref, COLLECTIONS_API, type Collection } from "@/lib/library/collections";
import { apiGet } from "@/lib/library/server";

export default async function Page() {
  const t = await getTranslations("Collections");
  const result = await apiGet<Collection[]>(COLLECTIONS_API);
  if (result.status === "unauthorized") redirect("/auth/login");

  return (
    <LibraryShell active="collections">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="mt-2 text-secondary">{t("intro")}</p>
      {result.status !== "ok" ? (
        <p role="alert" className="mt-5 rounded-card bg-surface p-5 text-danger">
          {t("failed")}
        </p>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-3">
            <CreateCollectionDialog />
            <Link
              href={addWordsHref()}
              className="inline-flex min-h-11 items-center rounded-control bg-accent px-4 text-sm font-medium text-on-accent"
            >
              {t("addWords")}
            </Link>
          </div>
          <h2 className="mt-7 text-lg font-semibold">{t("yours")}</h2>
          {result.data.length === 0 ? (
            <p className="mt-2 text-sm text-secondary">{t("noCollections")}</p>
          ) : (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {result.data.map((set) => (
                <li key={set.id} className="min-w-0 rounded-card border border-border bg-surface p-4">
                  <Link
                    href={collectionHref(set.id)}
                    className="font-semibold break-words text-accent-text hover:underline"
                  >
                    {set.name}
                  </Link>
                  <p className="mt-1 text-sm text-secondary">{t("count", { count: set.count })}</p>
                  {set.description && (
                    <p className="mt-2 text-sm break-words whitespace-pre-wrap text-secondary">{set.description}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </LibraryShell>
  );
}
