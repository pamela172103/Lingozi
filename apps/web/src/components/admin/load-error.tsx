"use client";

import { useTranslations } from "next-intl";

export function LoadError({ retry }: { retry: () => void }) {
  const t = useTranslations("Admin");
  return (
    <div role="alert" className="mt-6 flex flex-wrap items-center gap-3 font-semibold text-danger">
      {t("error")}
      <button
        type="button"
        onClick={retry}
        className="min-h-11 cursor-pointer rounded-control bg-subtle px-4 font-bold text-primary"
      >
        {t("retry")}
      </button>
    </div>
  );
}
