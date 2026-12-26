import type { Viewport } from "next";
import { Baloo_2 } from "next/font/google";
import type { ReactNode } from "react";

import "./auth.css";

const baloo = Baloo_2({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800"],
  variable: "--auth-font",
  display: "swap",
});

export const viewport: Viewport = { themeColor: "#f6b52e" };

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <div className={`auth-page ${baloo.variable}`}>{children}</div>;
}
