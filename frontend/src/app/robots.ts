import type { MetadataRoute } from 'next';

/** Search engines may list the landing page, Learn, the legal pages and the waitlist. The rest needs an account. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/home', '/markets', '/s/', '/portfolio', '/watchlists', '/alerts', '/news', '/settings',
        '/onboarding', '/institutions', '/fund', '/unlock', '/sign-in', '/sign-up'],
    },
  };
}
