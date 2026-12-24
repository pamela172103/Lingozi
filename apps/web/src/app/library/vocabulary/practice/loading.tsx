import { getTranslations } from "next-intl/server";

import { LibraryShell } from "@/components/library/library-shell";

export default async function Loading() {
  const t = await getTranslations("Typing");
  return (
    <LibraryShell active="game">
      <h1 className="text-3xl font-bold text-primary">{t("title")}</h1>
      <p role="status" className="mt-6 rounded-card bg-surface p-6 text-secondary shadow-card">
        {t("loading")}
      </p>
    </LibraryShell>
  );
}
