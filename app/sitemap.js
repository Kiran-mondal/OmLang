const BASE_URL = 'https://omlang.quarry.dpdns.org';

// The date the content last actually changed, not the build date.
//
// `new Date()` here would tell Google that every page changed on every deploy,
// and Google learns to ignore lastmod when it is always today. These dates
// change when the page changes, and only then.
const HOME = new Date('2026-12-21');
const DOWNLOAD = new Date('2026-12-21');
const PROJECTS = new Date('2026-12-18');

export default function sitemap() {
  return [
    {
      url: `${BASE_URL}/`,
      lastModified: HOME,
      changeFrequency: 'weekly',
      priority: 1.0,
      // The pictures a search engine can show in results. Both are drawn by
      // OmLang itself, so they are evidence of what the page claims.
      images: [
        `${BASE_URL}/omlang-atoms.svg`,
        `${BASE_URL}/omlang-glyph.svg`,
        `${BASE_URL}/omlang-periodic.svg`,
      ],
    },
    {
      url: `${BASE_URL}/download`,
      lastModified: DOWNLOAD,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/docs`,
      lastModified: new Date('2026-12-23'),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/projects`,
      lastModified: PROJECTS,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
  ];
}
