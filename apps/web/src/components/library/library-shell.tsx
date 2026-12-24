import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { COLLECTIONS_PATH } from "@/lib/library/collections";
import { LIBRARY_KINDS, libraryPath, type LibraryKind } from "@/lib/library/kinds";
import { PRACTICE_PATH } from "@/lib/practice/api";

const menu = [
  ...LIBRARY_KINDS.map((kind) => ({ key: kind, href: libraryPath(kind) })),
  { key: "game", href: PRACTICE_PATH },
  { key: "collections", href: COLLECTIONS_PATH },
] as const;

/** Shared navigation for the two libraries and the game. */
export async function LibraryShell({
  active,
  children,
}: {
  active: LibraryKind | "game" | "collections";
  children: ReactNode;
}) {
  const t = await getTranslations("Library.nav");
  return (
    <div className="min-h-dvh bg-canvas text-primary md:flex">
      <aside className="border-b border-border bg-surface px-4 py-4 md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:border-r md:border-b-0 md:px-3 md:py-6">
        <p className="px-3 text-xl font-semibold text-accent-text">Lingozi</p>
        <nav aria-label={t("label")} className="mt-3 md:mt-8">
          <p className="hidden px-3 text-xs font-semibold tracking-wide text-muted uppercase md:block">{t("group")}</p>
          <ul className="mt-1 flex flex-wrap gap-1 md:flex-col">
            {menu.map(({ key, href }) => {
              const current = key === active;
              return (
                <li key={key}>
                  <Link
                    href={href}
                    aria-current={current ? "page" : undefined}
                    className={`flex h-10 items-center rounded-control border-l-4 px-3 text-sm font-medium ${
                      current
                        ? "border-accent bg-accent-subtle text-accent-text"
                        : "border-transparent text-secondary hover:bg-subtle"
                    }`}
                  >
                    {t(key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-[720px] lg:mx-0">{children}</div>
      </main>
    </div>
  );
}
