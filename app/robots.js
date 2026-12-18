const BASE_URL = 'https://omlang.quarry.dpdns.org';

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // The API routes return JSON, not pages; keep crawlers out of them.
        disallow: ['/api/'],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
