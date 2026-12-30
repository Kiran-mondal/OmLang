// Security headers for every page and API route.
//
// The site loads Google Tag Manager, the Telegram Web App script and
// Microsoft Clarity, so those origins are named in the CSP. Everything else
// is the site itself.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://telegram.org https://www.clarity.ms",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://*.clarity.ms",
  "font-src 'self' data:",
  "connect-src 'self' https://www.google-analytics.com https://*.analytics.google.com https://*.clarity.ms https://www.googletagmanager.com",
  "frame-src 'self' https://www.googletagmanager.com",
  "frame-ancestors 'self' https://web.telegram.org",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy', value: CSP },
];

export default {
  async headers() {
    return [{ source: '/(.*)', headers }];
  },
};
