export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://ideaevidence.com'
).replace(/\/+$/, '');

export const SITE_NAME = 'IdeaEvidence';

export const DEFAULT_TITLE =
  'IdeaEvidence — Startup & Business Idea Validation, Investor Proof Reports & Digital Career Accelerator';

export const DEFAULT_DESCRIPTION =
  'Validate any IT or non-IT business idea before registering a company or spending big. Get an honest 100-point readiness score, run real customer surveys and 48h experiments, and build verifiable evidence reports for VC & angel investors — built for solo founders, co-founders, partnerships, and company boards.';

export const SITE_KEYWORDS = [
  'how to start a startup',
  'validate business idea before registering a company',
  'startup idea validation platform',
  'business idea validator for IT and non-IT products',
  'investor readiness evidence report',
  'proof of validation for VC and angel investors',
  'pitch deck customer survey evidence',
  'digital career accelerator for founders',
  'validate idea before company registration',
  'co-founder and partnership idea validation',
  'startup scorecard 100 points',
  'AI validation coach',
  'Lean Startup experiments',
  'The Mom Test interview scripts',
  'customer discovery evidence vault',
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const HOME_FAQS: FaqItem[] = [
  {
    question:
      'Should I validate my business idea before registering a company?',
    answer:
      'Yes. Registering a company, signing a lease, or building software before proving customer demand is the #1 cause of wasted capital. IdeaEvidence gives you a structured 100-point readiness score, customer interview scripts, and 48-hour validation tests so you can verify real demand before incorporation.',
  },
  {
    question:
      'Does IdeaEvidence work for non-IT businesses as well as tech startups?',
    answer:
      'Yes. Whether you are launching a neighborhood bakery, café, retail shop, physical product, local service route, or SaaS app, you get tailored risk hypotheses, real-world experiments, and industry-appropriate IT or non-IT benchmarks — plus the ability to upload your own competitor comparisons.',
  },
  {
    question:
      'How does IdeaEvidence help me prove my idea to VC or angel investors?',
    answer:
      'Investors back evidence, not guesses. IdeaEvidence separates your self-assessed claims from verified real-world proof — logging customer quotes, survey outcomes, pre-orders, and experiment results into an auditable scorecard and summary report you can share in VC and angel investor pitches.',
  },
  {
    question:
      'Who can use IdeaEvidence — solo founders, partnerships, or company boards?',
    answer:
      'Anyone building a venture. Whether you are an individual exploring a new career path, co-founders testing a shared idea, a partnership evaluating a new service line, or an existing company with a board of directors assessing a new product bet, IdeaEvidence provides a shared, evidence-first workspace.',
  },
  {
    question:
      'How is IdeaEvidence evolving into a digital career & founder accelerator?',
    answer:
      'IdeaEvidence is built to take founders from first spark to investor-ready proof. As you validate your idea with verified customer evidence, you build a credible track record that prepares you to present directly to angel investors, VCs, and accelerator partners looking for proven ideas.',
  },
];

export function buildFaqJsonLd(faqs: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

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
        audience: {
          '@type': 'Audience',
          audienceType:
            'Startup Founders, Entrepreneurs, Co-Founders, Partnerships, Company Boards, Angel & VC Applicants',
        },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        featureList: [
          'AI Discovery & Validation Coach',
          '100-Point IT & Non-IT Readiness Scorecard',
          'Pre-Company-Registration Demand Validation',
          'VC & Angel Investor Proof & Survey Evidence Report',
          'Custom Competitor Upload (Excel, Word, PDF, JSON)',
          'Digital Career & Founder Accelerator Roadmap',
        ],
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
      },
    ],
  };
}
