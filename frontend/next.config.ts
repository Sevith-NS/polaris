import tls from "node:tls";
import type { NextConfig } from "next";

// A company network can answer for Clerk with a certificate of its own. The
// computer trusts it, but Node only trusts its built-in list. Then the server
// can't check who is signed in, and sends people back to the sign-in page for
// ever. So in development Node also trusts what the computer trusts, as run.sh
// does for the backend. (@types/node 20 doesn't know these two functions.)
const certificates = tls as typeof tls & {
  getCACertificates?(list: "default" | "system"): string[];
  setDefaultCACertificates?(list: string[]): void;
};
if (process.env.NODE_ENV === "development" && certificates.getCACertificates) {
  certificates.setDefaultCACertificates?.(
    [...certificates.getCACertificates("default"), ...certificates.getCACertificates("system")],
  );
}

/**
 * Baseline security headers, applied to every route.
 *
 * The Content-Security-Policy is not here: it needs a fresh nonce per request,
 * so src/proxy.ts sets it.
 */
const securityHeaders = [
  // Stop the browser second-guessing a declared Content-Type: a JSON or text
  // response that happens to contain markup must not be sniffed into HTML.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No framing: there is no legitimate embed of this app, and denying it
  // removes clickjacking of the authenticated views outright.
  { key: "X-Frame-Options", value: "DENY" },
  // Send the origin cross-site, the full URL same-origin. Screener and movers
  // URLs carry the symbol being viewed in ?q=, which should not travel to
  // third-party hosts in a Referer.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Nothing here uses these, so hand them back rather than leave them granted.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  // `experimental.turbopackUseSystemTlsCerts` used to sit here, to make the
  // build-time Google Fonts fetch work behind a TLS-intercepting proxy. Next
  // removed the option (it does not typecheck on 16.4), so if a build ever
  // fails on a self-signed certificate again, point NODE_EXTRA_CA_CERTS at the
  // proxy's root CA instead — the Node-level equivalent of what run.sh does
  // for the backend.
  // Never publish source maps for the browser bundle.
  productionBrowserSourceMaps: false,
  // The prices of the stories in Your fund are read on the server, so they go along with that page.
  outputFileTracingIncludes: { "/fund/[story]": ["./src/paid/fund/data/*.json"] },
  // Don't tell scanners which framework to look up.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // v1 URLs keep working after the v2 information architecture change.
  async redirects() {
    return [
      { source: "/screener", has: [{ type: "query", key: "q", value: "(?<sym>.+)" }], destination: "/s/:sym", permanent: true },
      { source: "/screener", destination: "/markets", permanent: true },
      { source: "/movers", destination: "/markets/movers", permanent: true },
      { source: "/discover", has: [{ type: "query", key: "tab", value: "(?<tab>ideas|levels|screens)" }], destination: "/markets/:tab", permanent: true },
      { source: "/discover", destination: "/markets/ideas", permanent: true },
      { source: "/dashboard", destination: "/home", permanent: true },
      { source: "/login", destination: "/sign-in", permanent: true },
      { source: "/geotrade/:path*", destination: "/markets", permanent: true },
      { source: "/community", destination: "/home", permanent: true },
      // Institutions was called Big money for a few days.
      { source: "/big-money/order-book", destination: "/institutions/order-book", permanent: false },
      { source: "/big-money/india", destination: "/institutions/fii-dii", permanent: false },
      { source: "/big-money/bets", destination: "/institutions/short-interest", permanent: false },
      { source: "/big-money/world", destination: "/institutions/global-flows", permanent: false },
      { source: "/big-money/:path*", destination: "/institutions", permanent: false },
      // Your fund had one story before, and links to its runs.
      { source: "/fund", has: [{ type: "query", key: "run" }], destination: "/fund/2008", permanent: true },
    ];
  },
};

export default nextConfig;
