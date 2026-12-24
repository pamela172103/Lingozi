import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { AddWordsForm } from "@/components/collections/add-words-form";
import { LibraryShell } from "@/components/library/library-shell";
import { collectionHref, COLLECTIONS_API, COLLECTIONS_PATH, type Collection } from "@/lib/library/collections";
import { apiGet } from "@/lib/library/server";

export default async function Page({ searchParams }: { searchParams: Promise<{ collection?: string }> }) {
  const t = await getTranslations("Collections");
  const { collection } = await searchParams;
  const result = await apiGet<Collection[]>(COLLECTIONS_API);
  if (result.status === "unauthorized") redirect("/auth/login");
  const selected = result.status === "ok" && result.data.find((set) => set.id === collection);
  const back = selected ? collectionHref(selected.id) : COLLECTIONS_PATH;

  return (
    <LibraryShell active="collections">
      <Link href={back} className="text-sm font-medium text-accent-text hover:underline">
        {t(selected ? "backToCollection" : "back")}
      </Link>
      <h1 className="mt-3 mb-5 text-3xl font-bold">{t("addWords")}</h1>
      {result.status === "ok" ? (
        <AddWordsForm collections={result.data} initialCollectionId={selected ? selected.id : ""} cancelHref={back} />
      ) : (
        <p role="alert" className="rounded-card bg-surface p-5 text-danger">
          {t("failed")}
        </p>
      )}
    </LibraryShell>
  );
}
