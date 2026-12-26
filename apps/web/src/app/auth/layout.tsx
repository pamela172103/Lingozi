import type { Viewport } from "next";
import type { ReactNode } from "react";

import { studyFont } from "@/lib/study-font";

import "@/styles/study-look.css";
import "./auth.css";

export const viewport: Viewport = { themeColor: "#f6b52e" };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className={`study-look auth-page ${studyFont.variable}`}>{children}</div>;
}
