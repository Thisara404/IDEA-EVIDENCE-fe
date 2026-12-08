import type { MetadataRoute } from 'next';
import { SITE_URL } from '../lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/guides', '/guides/', '/login', '/register'],
      disallow: [
        '/api/',
        '/admin',
        '/admin/',
        '/dashboard',
        '/chat',
        '/chat/',
        '/projects/',
        '/settings',
        '/assessment',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
