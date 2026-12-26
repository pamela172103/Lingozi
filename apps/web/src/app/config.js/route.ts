import { getApiOrigin } from "@/lib/api-origin";
import { wakeUrl } from "@/lib/wake-api";

export const dynamic = "force-dynamic";

/** Tells the study app (public/app) which address wakes a sleeping API (ADR 0001, 2026-12-25). Nothing else is exposed. */
export function GET() {
  return new Response(`window.LINGOZI_WAKE_URL = ${JSON.stringify(wakeUrl(getApiOrigin()))};\n`, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-store" },
  });
}
