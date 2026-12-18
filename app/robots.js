const BASE_URL = 'https://omlang.quarry.dpdns.org';

// API routes return JSON, not pages; nothing else on this site is private.
const DISALLOW = ['/api/'];

// Search engines, Bing's tooling, and the crawlers that AI assistants use to
// fetch and cite pages. Each gets an explicit block so the intent survives even
// when a crawler ignores the wildcard group.
const CRAWLERS = [
  'Bingbot',
  'BingPreview',
  'msnbot',
  'adidxbot',
  'Googlebot',
  'Google-Extended',
  'OAI-SearchBot',
  'ChatGPT-User',
  'Claude-SearchBot',
  'Claude-User',
  'ClaudeBot',
  'GPTBot',
  'PerplexityBot',
  'Perplexity-User',
];

export default function robots() {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: DISALLOW },
      ...CRAWLERS.map((userAgent) => ({ userAgent, allow: '/', disallow: DISALLOW })),
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
