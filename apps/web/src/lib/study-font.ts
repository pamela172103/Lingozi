import { Baloo_2 } from "next/font/google";

/** The study app's font, self-hosted at build time, for the pages that share its look (styles/study-look.css). */
export const studyFont = Baloo_2({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800"],
  variable: "--look-font",
  display: "swap",
});
