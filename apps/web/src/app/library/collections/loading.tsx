import { getTranslations } from "next-intl/server";

import { LibraryShell } from "@/components/library/library-shell";

export default async function Loading() {
  const t = await getTranslations("Collections");
  return (
    <LibraryShell active="collections">
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p role="status" className="mt-5 text-secondary">
        {t("loading")}
      </p>
    </LibraryShell>
  );
}
