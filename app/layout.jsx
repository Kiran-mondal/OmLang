import './globals.css';
import Script from 'next/script';
import Navbar from './Navbar'; // 👈 নতুন মেনুবার ইমপোর্ট করা হলো

export const metadata = {
  title: 'OmLang | The Modern Programming Language',
  description: 'OmLang is an open-source, multi-target programming language supporting Web, APK, and Local execution with built-in matrix logic.',
  keywords: ['OmLang', 'Programming Language', 'Compiler', 'Open Source', 'Matrix Math', 'Web IDE'],
  verification: {
    google: 'ViFkQdkRUnzWSJQ2Nyxhn0ntjw_cndqipV2e1WmN2Xc',
  },
  openGraph: {
    title: 'OmLang | Write Once, Run Anywhere',
    description: 'Explore the next generation of programming with OmLang.',
    url: 'https://omlang.quarry.dpdns.org', 
    siteName: 'OmLang',
    type: 'website',
  },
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
      </head>
      <body className="flex min-h-dvh flex-col bg-[#0d1117] font-sans text-white">
        {/* 👇 এখানে মেনুবার যুক্ত করা হলো 👇 */}
        <Navbar />

        <main className="flex w-full flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
