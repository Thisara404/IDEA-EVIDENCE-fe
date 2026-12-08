import { FaqItem } from './seo';

export interface SeoGuideSection {
  heading: string;
  body: string;
  bullets?: string[];
}

export interface SeoGuide {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  eyebrow: string;
  readTime: string;
  keywords: string[];
  sections: SeoGuideSection[];
  faqs: FaqItem[];
}

export const SEO_GUIDES: SeoGuide[] = [
  {
    slug: 'validate-before-company-registration',
    title:
      'How to Validate Your Business Idea Before Registering a Company (IT & Non-IT)',
    shortTitle: 'Validate Before Company Registration',
    description:
      'Thinking about registering a new company or starting a startup? Prove real customer demand, pricing, and unit economics in days before paying incorporation fees or signing a lease.',
    eyebrow: 'Pre-Incorporation Playbook',
    readTime: '4 min read',
    keywords: [
      'validate business idea before registering a company',
      'how to start a startup without wasting money',
      'business registration idea checklist',
      'non-IT startup validation',
    ],
    sections: [
      {
        heading: 'Why evidence comes before company registration',
        body: 'Many first-time founders rush into registering a legal entity, ordering inventory, or hiring developers before confirming anyone will actually pay. Whether you are launching an IT SaaS tool, a neighborhood bakery, a service agency, or a physical product, 5 to 10 days of structured customer discovery can save months of sunk cost.',
        bullets: [
          'Test the painful problem before locking into fixed overhead or legal compliance.',
          'Separate assumptions you hope are true from proof customers confirmed with time or money.',
          'Benchmark your readiness against real-world IT or non-IT peers — or your own local competitors.',
        ],
      },
      {
        heading: 'A 48-hour validation checklist for solo founders, partners & boards',
        body: 'You do not need a finished product to gather credible evidence. Use IdeaEvidence to generate non-leading interview scripts, run a fast smoke test, and log every quote or pre-order into your Evidence Vault.',
        bullets: [
          'Define the riskiest make-or-break assumption across desirability, viability, and feasibility.',
          'Interview 5–10 real target buyers about what they already spend today (never pitch first).',
          'Ask for a concrete commitment: pre-order, paid pilot, waitlist deposit, or scheduled next step.',
        ],
      },
      {
        heading: 'Know when you are ready to incorporate',
        body: 'When your verified evidence score climbs into High Potential (70+) or Green Light (85+), you walk into company registration with clear positioning, proven pricing, and real buyer demand.',
      },
    ],
    faqs: [
      {
        question: 'Can I validate a local shop or service idea before registering?',
        answer:
          'Yes. Non-IT ideas such as cafés, bakeries, retail stores, logistics, or local B2B services can be tested with pop-up batches, pre-orders, and structured customer interviews before signing a lease or incorporating.',
      },
      {
        question: 'How long does pre-registration validation take?',
        answer:
          'You can get your first 100-point readiness score and 48-hour experiment plan in about 5 minutes, and collect your first verified customer signals within one weekend.',
      },
    ],
  },
  {
    slug: 'investor-pitch-evidence-report',
    title:
      'Investor Readiness Evidence Report: How to Pitch VCs & Angel Investors with Real Data',
    shortTitle: 'VC & Angel Proof Reports',
    description:
      'Turn customer interviews, survey metrics, and experiment results into an auditable evidence report that proves to angel investors and VCs your startup idea has real demand.',
    eyebrow: 'Investor Proof & Fundraising',
    readTime: '5 min read',
    keywords: [
      'investor readiness evidence report',
      'how to pitch VC with validation data',
      'angel investor proof of demand',
      'startup survey and customer evidence report',
    ],
    sections: [
      {
        heading: 'What angel investors and VCs actually look for early on',
        body: 'At pre-seed and angel stage, projections in a slide deck rarely persuade sophisticated investors. What stands out immediately is verifiable proof: real customer quotes, repeat usage, pre-orders, retention metrics, and clear pass/fail experiments.',
        bullets: [
          'Verified vs. Self-Assessed separation so investors immediately see what is proven.',
          'Timestamped Evidence Vault linking every customer quote and survey metric to a core hypothesis.',
          'Transparent Risk Matrix showing which critical uncertainties are resolved vs. actively being tested.',
        ],
      },
      {
        heading: 'Works for IT startups and non-IT ventures alike',
        body: 'Whether you are raising angel capital for a software platform or seeking partners and financing for a physical product or regional service company, evidence-backed reporting proves disciplined execution.',
        bullets: [
          'Compare your scorecard against IT leaders (Airbnb, Uber, Canva) or Non-IT leaders (Starbucks, Chobani, ServiceMaster).',
          'Upload your own competitor benchmarks from Excel, Word, or PDF research to contextualize your edge.',
          'Export and share a structured Summary Report during investor due diligence.',
        ],
      },
    ],
    faqs: [
      {
        question: 'What counts as verified evidence in an investor report?',
        answer:
          'Customer interviews, quantitative signup or revenue metrics, pre-orders, and external market research count as verified proof. Founder guesses and unvalidated AI opinions are clearly flagged and excluded from verified confidence.',
      },
      {
        question: 'Can an existing company board use this for a new product line?',
        answer:
          'Yes. Partnerships, co-founders, and company boards of directors can use the Scorecard and Decision Log to approve or pivot new product bets based on documented field data.',
      },
    ],
  },
  {
    slug: 'digital-career-founder-accelerator',
    title:
      'Digital Career & Founder Accelerator: From First Idea to Investor-Ready Track Record',
    shortTitle: 'Digital Career Accelerator',
    description:
      'Built for individuals, co-founders, partnerships, and company teams: validate IT or non-IT ideas step-by-step and build a proven portfolio ready to connect with investors.',
    eyebrow: 'Career & Venture Acceleration',
    readTime: '4 min read',
    keywords: [
      'digital career accelerator',
      'online startup accelerator for first time founders',
      'validate idea for angel investors',
      'founder portfolio of evidence',
    ],
    sections: [
      {
        heading: 'Why validation is the foundation of a digital career accelerator',
        body: 'Traditional accelerators only accept a tiny fraction of founders who already have traction or warm introductions. IdeaEvidence acts as an always-on digital career accelerator — guiding anyone with an idea from a blank page to verifiable, investor-grade execution.',
        bullets: [
          'Step-by-step coaching tailored to solo founders, co-founder teams, partnerships, and corporate directors.',
          'Structured methodology grounded in The Mom Test, Lean Startup, and Jobs-to-be-Done.',
          'Objective 0–100% readiness tracking so you always know the highest-leverage next move.',
        ],
      },
      {
        heading: 'Connecting proven ideas with investors looking for real products',
        body: 'When you complete experiments and verify demand with real customer signals, your workspace becomes a living proof of execution — helping investors discover disciplined builders across both IT and non-IT sectors.',
      },
    ],
    faqs: [
      {
        question: 'Do I need a technical co-founder to start?',
        answer:
          'No. You can start as a solo founder, non-technical builder, partnership, or team. The AI Validation Coach adapts tests to your time, skills, and budget.',
      },
      {
        question: 'Can I bring multiple ideas and compare them?',
        answer:
          'Yes. You can create separate workspaces for each idea, run parallel discovery sprints, and focus your career or capital on the concept with the highest verified evidence.',
      },
    ],
  },
];

export function getSeoGuide(slug: string): SeoGuide | undefined {
  return SEO_GUIDES.find((g) => g.slug === slug);
}
