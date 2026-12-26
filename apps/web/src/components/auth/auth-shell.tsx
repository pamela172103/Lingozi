import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

/** Decoration only: words as the app's home page shows them. */
const TILES = [
  ["neighbor", "hàng xóm"],
  ["clean", "sạch"],
  ["baby", "em bé"],
  ["old", "già, cũ"],
  ["window", "cửa sổ"],
] as const;

/** Frame of the sign-in pages, in the look of the study app: amber page, logo, word cards on wide screens, form on a white card. */
export async function AuthShell({ children }: { children: ReactNode }) {
  const t = await getTranslations("Auth");
  return (
    <div className="flex min-h-dvh flex-col text-[17px]">
      <header className="mx-auto w-full max-w-[1080px] px-5 py-3 text-[25px] font-extrabold text-(--auth-on-brand)">
        Lingozi
      </header>
      <div className="mx-auto grid w-full max-w-[1080px] flex-1 content-start items-center gap-10 px-4 pt-2 pb-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:content-center lg:px-5">
        <div className="hidden text-(--auth-on-brand) lg:block">
          <p className="mb-10 max-w-[6.6em] text-[56px] leading-[1.05] font-extrabold">{t("shell.headline")}</p>
          <div className="auth-tiles" aria-hidden="true">
            {TILES.map(([word, meaning]) => (
              <div key={word}>
                <b>{word}</b>
                <span>{meaning}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="mx-auto w-full max-w-[440px]">
          <main className="rounded-card bg-surface p-6 text-primary sm:p-8">{children}</main>
          {/* Legal pages arrive with US-AUTH-10; until then the footer is text, not dead links. */}
          <p className="mt-4 text-center text-sm text-(--auth-on-brand)">
            {t("footer.privacy")} · {t("footer.dataDeletion")}
          </p>
        </div>
      </div>
    </div>
  );
}
