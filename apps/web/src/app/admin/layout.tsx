import type { Metadata, Viewport } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { studyFont } from "@/lib/study-font";

import "@/styles/study-look.css";

export const viewport: Viewport = { themeColor: "#f6b52e" };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Admin");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <div className={`study-look min-h-dvh bg-surface text-[17px] ${studyFont.variable}`}>{children}</div>;
}
