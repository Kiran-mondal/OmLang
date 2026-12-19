import './globals.css';
import Script from 'next/script';
import Navbar from './Navbar'; // 👈 নতুন মেনুবার ইমপোর্ট করা হলো

const SITE = 'https://omlang.quarry.dpdns.org';

export const metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'OmLang — matrices, charts and turtle graphics built in',
    template: '%s | OmLang',
  },
  description:
    'OmLang runs in a browser tab and in a terminal. Matrices with determinant and transpose, charts and turtle graphics with no library to install, and its own keywords. Free, open source, nothing to sign up for.',
  applicationName: 'OmLang',
  keywords: [
    'OmLang', 'programming language', 'learn to code', 'matrix language',
    'charts without a library', 'turtle graphics', 'browser IDE',
    'open source language', 'Bengali programming language', 'compiler',
  ],
  authors: [{ name: 'Kiran Mondal', url: 'https://github.com/Kiran-mondal' }],
  creator: 'Kiran Mondal',
  publisher: 'OmLang',
  category: 'technology',
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  openGraph: {
    type: 'website',
    siteName: 'OmLang',
    locale: 'en_IN',
    url: SITE,
    title: 'OmLang — matrices, charts and turtle graphics built in',
    description:
      'Runs in a browser tab and a terminal. Matrices with determinant and transpose, charts and turtle drawing, no library to install. Free.',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: 'OmLang: matrices, charts and turtle graphics built in',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OmLang — matrices, charts and turtle graphics built in',
    description:
      'Runs in a browser tab and a terminal. Matrices, charts and turtle drawing, no library to install. Free.',
    images: ['/og.png'],
  },
  verification: {
    google: 'ViFkQdkRUnzWSJQ2Nyxhn0ntjw_cndqipV2e1WmN2Xc',
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/og.png' }],
  },
};

// Structured data, so a search engine or an assistant can describe the site
// without guessing from the prose.
const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: SITE,
      name: 'OmLang',
      description:
        'A free programming language that runs in the browser and the terminal, with matrices, charts and turtle graphics built in.',
      inLanguage: 'en',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'OmLang',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Web, Linux, macOS, Windows',
      url: SITE,
      downloadUrl: `${SITE}/download`,
      license: 'https://github.com/Kiran-mondal/OmLang/blob/main/LICENSE',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      author: { '@type': 'Person', name: 'Kiran Mondal' },
      description:
        'OmLang is a small programming language with English-like keywords of its own, a matrix type with determinant and transpose, and chart and turtle drawing built in.',
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        
        <Script
          src="https://www.googletagmanager.com/gtm.js?id=GTM-KG7Z6RJG"
          strategy="afterInteractive"
        />

        {/* Google Tag Manager: second container */}
        <Script
          id="gtm-NKDT73LX"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-NKDT73LX"
          strategy="afterInteractive"
        />

        {/* Google Tag Manager: third container */}
        <Script
          id="gtm-5QTBPSK3"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-5QTBPSK3"
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>

        {/* Telegram Web App Script */}
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />

        {/* Microsoft Clarity */}
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "zumoyb5v0k");`}
        </Script>
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="flex min-h-dvh flex-col bg-[#0d1117] font-sans text-white">
        {/* 👇 এখানে মেনুবার যুক্ত করা হলো 👇 */}
        <Navbar />

        <main className="flex w-full flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
