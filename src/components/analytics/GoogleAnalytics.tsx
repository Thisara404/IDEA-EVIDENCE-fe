'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import React, { Suspense, useEffect } from 'react';
import {
  captureAttributionOnce,
  GA_MEASUREMENT_ID,
  pageview,
} from '../../lib/analytics';

function RoutePageviewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    captureAttributionOnce();
  }, []);

  useEffect(() => {
    if (!GA_MEASUREMENT_ID || !pathname) return;
    const query = searchParams?.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    pageview(url);
  }, [pathname, searchParams]);

  return null;
}

export function GoogleAnalytics() {
  useEffect(() => {
    captureAttributionOnce();
  }, []);

  if (!GA_MEASUREMENT_ID) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`}
        strategy="afterInteractive"
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){window.dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}', {
            send_page_view: false
          });
        `}
      </Script>
      <Suspense fallback={null}>
        <RoutePageviewTracker />
      </Suspense>
    </>
  );
}
