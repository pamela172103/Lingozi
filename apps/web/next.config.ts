import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { getApiOrigin } from "./src/lib/api-origin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  output: "standalone",
  // The standalone server that Render runs leaves public/ out unless a route is said to need it.
  outputFileTracingIncludes: { "/status": ["./public/**/*"] },
  poweredByHeader: false,
  // The browser talks to this origin, except to wake the API (components/api-waker.tsx); /api/* is proxied to ASP.NET Core (ADR 0001, ADR 0004).
  async rewrites() {
    return {
      // The study app is plain HTML, CSS and JavaScript in public/app (ADR 0009).
      beforeFiles: [{ source: "/", destination: "/app/index.html" }],
      afterFiles: [{ source: "/api/:path*", destination: `${getApiOrigin()}/api/:path*` }],
      fallback: [],
    };
  },
  // Addresses of the earlier library and of the earlier sign-in by code.
  async redirects() {
    return [
      { source: "/auth/code", destination: "/auth/login", permanent: false },
      { source: "/library/grammar/:path*", destination: "/#/nguphap", permanent: false },
      { source: "/library/:path*", destination: "/", permanent: false },
    ];
  },
};

export default withNextIntl(nextConfig);
