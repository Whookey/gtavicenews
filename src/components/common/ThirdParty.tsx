'use client';

import Script from 'next/script';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Third-party scripts, loaded so they cannot damage Core Web Vitals.
 *
 * V1 put both the AdSense loader and gtag in <head> as plain `async` tags. An
 * async script in <head> still competes with the page for bandwidth and main
 * thread during the exact window that decides LCP, and gtag's inline config
 * block executed before any content had painted.
 *
 * `afterInteractive` moves them behind hydration, which is the correct
 * trade: an ad impression a few hundred milliseconds later costs almost
 * nothing, while a slower LCP costs ranking on every page (#33, #60).
 */

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? 'ca-pub-6022163568235763';
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? 'G-SH6W27MTYV';

export default function ThirdParty() {
  return (
    <>
      <Script
        id="adsense"
        strategy="afterInteractive"
        crossOrigin="anonymous"
        src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
      />
      <Script id="ga-loader" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
      <Script id="ga-config" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}',{send_page_view:false});`}
      </Script>
      <PageViews />
    </>
  );
}

/**
 * Manual page_view on route change.
 *
 * `send_page_view: false` above and an explicit call here, because gtag's
 * automatic pageview fires once on load and never again in an App Router SPA
 * navigation — which silently under-counts every page a reader reaches by
 * clicking rather than landing.
 */
function PageViews() {
  const pathname = usePathname();

  useEffect(() => {
    const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
    if (typeof gtag !== 'function') return;
    gtag('event', 'page_view', {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [pathname]);

  return null;
}
