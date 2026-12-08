declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: any[]) => void;
  }
}

export const GA_MEASUREMENT_ID = (
  process.env.NEXT_PUBLIC_GA_ID || ''
).trim();

const ATTRIBUTION_KEY = 'idea_evidence_attribution_v1';

export interface AttributionSnapshot {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  landing_path?: string;
  initial_referrer?: string;
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(GA_MEASUREMENT_ID);
}

export function captureAttributionOnce(): AttributionSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const existing = sessionStorage.getItem(ATTRIBUTION_KEY);
    if (existing) {
      return JSON.parse(existing);
    }
    const params = new URLSearchParams(window.location.search);
    const snap: AttributionSnapshot = {
      landing_path: window.location.pathname || '/',
      ...(params.get('utm_source') ? { utm_source: params.get('utm_source')! } : {}),
      ...(params.get('utm_medium') ? { utm_medium: params.get('utm_medium')! } : {}),
      ...(params.get('utm_campaign')
        ? { utm_campaign: params.get('utm_campaign')! }
        : {}),
      ...(params.get('utm_term') ? { utm_term: params.get('utm_term')! } : {}),
      ...(document.referrer
        ? { initial_referrer: document.referrer.slice(0, 200) }
        : {}),
    };
    sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(snap));
    return snap;
  } catch {
    return null;
  }
}

function getAttributionSnapshot(): AttributionSnapshot {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(ATTRIBUTION_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function pageview(url: string): void {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) return;
  window.gtag?.('config', GA_MEASUREMENT_ID, {
    page_path: url,
  });
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
): void {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) return;
  const attribution = getAttributionSnapshot();
  window.gtag?.('event', eventName, {
    ...attribution,
    ...params,
  });
}
