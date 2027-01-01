/**
 * Clerk session handling for every request.
 *
 * Protection is not decided here by URL pattern (Clerk deprecated that: path
 * matching can drift from how Next routes requests). Instead each protected
 * surface checks for itself on the server:
 *   - app/(app)/layout.tsx and app/onboarding/layout.tsx call auth.protect()
 *   - app/api/backend/* refuses any request without a session
 *   - the Polaris API verifies the session token again on every call
 */
import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';

/**
 * Content-Security-Policy, minted per request. `strict` gives every response
 * a fresh nonce plus 'strict-dynamic': Next stamps the nonce on its own
 * scripts, and browsers then ignore host allowlists and 'unsafe-inline' for
 * script-src, so injected markup cannot run script. Clerk's defaults cover its
 * own hosts; the extra directives close plugins, <base> hijacking and framing.
 */
const clerk = clerkMiddleware({
  contentSecurityPolicy: {
    strict: true,
    directives: {
      'object-src': ['none'],
      'base-uri': ['self'],
      'frame-ancestors': ['none'],
      // Clerk's sign-in card draws a data: SVG. Images cannot run script.
      'img-src': ['data:'],
      // Learn plays videos inside the page, from YouTube's address without cookies.
      'frame-src': ['https://www.youtube-nocookie.com'],
    },
  },
});

/**
 * Brokers send people back with login values in the query, and Angel One's is a
 * live access token. When a session needs refreshing, Clerk redirects through
 * its own site with the whole address inside. So the values move to the
 * fragment before Clerk sees them: browsers carry it through redirects and
 * never send it to a server. BrokerCallback reads it there.
 */
function hideBrokerLogin(req: NextRequest): NextResponse | null {
  if (!req.nextUrl.pathname.startsWith('/settings/brokers/callback')) return null;
  const url = new URL(req.url);
  const login = new URLSearchParams();
  for (const [name, value] of [...url.searchParams]) {
    if (name.startsWith('__clerk')) continue; // Clerk's own answer, on the way back
    login.append(name, value);
    url.searchParams.delete(name);
  }
  if (!login.size) return null;
  url.hash = login.toString();
  return NextResponse.redirect(url);
}

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  return hideBrokerLogin(req) ?? clerk(req, event);
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files unless found in search params.
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
    '/__clerk/:path*',
  ],
};
