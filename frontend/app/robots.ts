import { MetadataRoute } from 'next';

// Pages stay crawlable so search engines can read their noindex directive.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/api/'] } };
}
