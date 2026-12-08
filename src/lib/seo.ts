export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://ideaevidence.com'
).replace(/\/+$/, '');

export const SITE_NAME = 'IdeaEvidence';

export const DEFAULT_TITLE =
  'IdeaEvidence — Validate Your Startup & Business Idea with Real Evidence';

export const DEFAULT_DESCRIPTION =
  'Test your startup or small business idea before you build. Chat with an AI validation coach, get a 100-point readiness score, design 48-hour experiments, and log real-world customer evidence.';

export const SITE_KEYWORDS = [
  'idea validation',
  'startup idea validator',
  'business idea validation',
  'AI validation coach',
  'Lean Startup experiments',
  'The Mom Test interview scripts',
  'customer discovery',
  'evidence-based validation',
  'startup scorecard',
  'validate business idea before building',
];

export function buildJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/icon.svg`,
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: DEFAULT_DESCRIPTION,
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
        inLanguage: 'en',
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#app`,
        name: SITE_NAME,
        url: SITE_URL,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        description: DEFAULT_DESCRIPTION,
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        featureList: [
          'AI Discovery & Validation Coach',
          '100-Point IdeaEvidence Framework Scorecard',
          '48-Hour Customer Experiment Designer',
          'Evidence Vault & Hypothesis Risk Matrix',
          'The Mom Test Interview & Outreach Scripts',
        ],
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
    ],
  };
}
