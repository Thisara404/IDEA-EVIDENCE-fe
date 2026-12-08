'use client';

import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  FlaskConical,
  Gauge,
  LayoutList,
  MessageSquareText,
  ShieldCheck,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import React, { useEffect, useRef, useState } from 'react';
import { trackEvent } from '../../lib/analytics';
import { buildFaqJsonLd, HOME_FAQS } from '../../lib/seo';
import { SEO_GUIDES } from '../../lib/seo-guides';
import { BrandLogo } from '../BrandLogo';

const WorkspaceShowcase = dynamic(
  () => import('./WorkspaceShowcase').then((m) => m.WorkspaceShowcase),
  {
    ssr: false,
    loading: () => (
      <div className="prism-card min-h-[520px] rounded-[22px] p-6">
        <div className="skeleton h-8 w-64 rounded-xl" />
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          <div className="skeleton h-48 rounded-2xl lg:col-span-2" />
          <div className="skeleton h-48 rounded-2xl" />
        </div>
        <div className="mt-4 skeleton h-44 rounded-2xl" />
      </div>
    ),
  },
);

function DeferredWorkspaceShowcase() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '280px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  return (
    <div ref={hostRef} className="min-h-[520px]">
      {visible ? (
        <WorkspaceShowcase />
      ) : (
        <div className="prism-card min-h-[520px] rounded-[22px] p-6">
          <div className="skeleton h-8 w-64 rounded-xl" />
          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className="skeleton h-48 rounded-2xl lg:col-span-2" />
            <div className="skeleton h-48 rounded-2xl" />
          </div>
          <div className="mt-4 skeleton h-44 rounded-2xl" />
        </div>
      )}
    </div>
  );
}

const STEPS = [
  {
    icon: MessageSquareText,
    title: 'Tell the story',
    body: "Describe your idea in your own words — all at once, or one sentence at a time. The coach only asks about what's missing: who the customer is, the problem, how people cope today, and how you'll make money.",
  },
  {
    icon: Gauge,
    title: 'Get an honest score',
    body: 'IdeaEvidence Framework rates problem, market, validation readiness, monetization and founder fit: 100 points across 20 criteria. Every point starts as self-assessed, so you can see exactly what still needs proof.',
  },
  {
    icon: FlaskConical,
    title: 'Prove it with evidence',
    body: 'Your workspace turns the riskiest assumptions into small experiments. Log interviews, sign-ups and pre-sales; points only become verified when real-world evidence backs them.',
  },
];

const VERDICTS = [
  { range: '85–100', label: 'Green Light', tone: 'var(--verified-solid)' },
  { range: '70–84', label: 'High Potential', tone: 'var(--brand-solid)' },
  { range: '50–69', label: 'Refine & Explore', tone: 'var(--unverified-solid)' },
  { range: '0–49', label: 'Rework Required', tone: 'var(--risk-solid)' },
];

const PRINCIPLES = [
  {
    icon: ShieldCheck,
    title: 'AI opinions never count as proof',
    body: 'The coach can draft and suggest, but a hypothesis can only be marked supported once verified, real-world evidence backs it.',
  },
  {
    icon: ClipboardCheck,
    title: 'Nothing changes without your OK',
    body: 'Every suggestion arrives as a card you approve. Evidence has to quote what you actually reported, so the coach cannot invent it.',
  },
  {
    icon: BookOpen,
    title: 'Grounded in proven methods',
    body: 'Interview scripts follow The Mom Test, experiments follow Lean Startup, and problems are framed as Jobs-to-be-Done.',
  },
  {
    icon: LayoutList,
    title: 'One place from idea to decision',
    body: 'A risk board, experiments, an evidence vault, and a clear recommendation to proceed, pivot, test further or stop — with the final call left to you.',
  },
];

export function MarketingLanding({
  promptBox,
  onGetStarted,
}: {
  promptBox: React.ReactNode;
  onGetStarted: () => void;
}) {
  const scrollToPrompt = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => document.getElementById('idea-prompt')?.focus(), 450);
  };

  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 pb-16 pt-16 text-center sm:px-8 sm:pt-24">
        <p className="text-[13px] font-medium text-mut">
          Business &amp; idea validation for first-time founders
        </p>
        <h1 className="font-display mx-auto mt-4 max-w-3xl text-[42px] font-medium leading-[1.05] text-pri sm:text-6xl">
          Find out if your idea is worth building - before you spend big on it.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base text-sec sm:text-lg">
          Opening a neighborhood bakery, launching a café, offering a local service, or building an
          app? Tell our AI coach your idea in plain words — it asks practical customer questions,
          scores readiness out of 100%, and maps small real-world tests you can run this week.
        </p>

        <div className="mx-auto mt-10 max-w-3xl text-left">{promptBox}</div>

        <p className="mt-5 text-[13px] text-mut">
          Free to try · Works for shops, cafés, bakeries, services &amp; apps · About 5 minutes to your first score
        </p>
      </section>

      {/* Product preview */}
      <section className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-mut">
              Product preview
            </h2>
            <p className="mt-1 text-lg font-semibold text-pri">
              Your idea, scored  and what to prove next
            </p>
          </div>
          <p className="max-w-sm text-[13.5px] text-sec">
            Try it: change a score, compare the curve, or open the risk matrix.
          </p>
        </div>
        <DeferredWorkspaceShowcase />
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-y border-def"
        style={{ backgroundColor: 'var(--bg-surface)' }}
      >
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="max-w-2xl">
            <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-mut">
              How it works
            </h2>
            <p className="font-display mt-3 text-4xl font-medium text-pri sm:text-5xl">
              From a hunch to a decision in three steps
            </p>
          </div>

          <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="relative">
                  <div className="flex items-center gap-3">
                    <span className="subtle-bg flex h-10 w-10 items-center justify-center rounded-xl border border-def">
                      <Icon className="h-[18px] w-[18px] text-pri" />
                    </span>
                    <span className="mono text-[13px] text-mut">0{i + 1}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-pri">{step.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-sec">{step.body}</p>
                </li>
              );
            })}
          </ol>

          <div className="mt-16 rounded-2xl border border-def p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-pri">The IdeaEvidence Framework verdict scale</p>
              <p className="text-[13px] text-mut">
                Problem 25 · Market 25 · Readiness 15 · Monetization 20 · Founder fit 15
              </p>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {VERDICTS.map((v) => (
                <div key={v.label} className="subtle-bg rounded-xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: v.tone }} />
                    <span className="text-[13.5px] font-semibold text-pri">{v.label}</span>
                  </div>
                  <p className="mono mt-1 text-[13px] text-mut">{v.range}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Why evidence */}
      <section id="why-evidence" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
            <div>
              <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-mut">
                Why evidence
              </h2>
              <p className="font-display mt-3 text-4xl font-medium text-pri sm:text-5xl">
                Opinions are cheap. Evidence isn&apos;t.
              </p>
              <p className="mt-5 text-base text-sec">
                Most startups don&apos;t fail because the product was hard to build — they fail
                because nobody needed it. IdeaEvidence keeps a clear line between what you believe
                and what you&apos;ve actually proven.
              </p>
            </div>

            <div className="grid gap-px overflow-hidden rounded-2xl border border-def bg-[var(--border-default)] sm:grid-cols-2">
              {PRINCIPLES.map((p) => {
                const Icon = p.icon;
                return (
                  <div key={p.title} className="p-6" style={{ backgroundColor: 'var(--bg-surface)' }}>
                    <Icon className="h-5 w-5 text-pri" />
                    <h3 className="mt-4 text-[15px] font-semibold text-pri">{p.title}</h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-sec">{p.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Built for Every Founder & Venture Stage */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div className="mb-8 max-w-2xl">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-mut">
            Built for every founder &amp; venture stage
          </h2>
          <p className="font-display mt-2.5 text-3xl font-medium text-pri sm:text-4xl">
            From pre-registration spark to investor-ready proof
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Link
            href="/guides/validate-before-company-registration"
            className="prism-card prism-card-interactive flex flex-col justify-between rounded-2xl p-6"
          >
            <div>
              <span className="subtle-bg inline-flex h-10 w-10 items-center justify-center rounded-xl border border-def">
                <Building2 className="h-[18px] w-[18px] text-pri" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-pri">
                Before Registering a Company (IT &amp; Non-IT)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-sec">
                Prove real customer demand, pricing, and local or digital traction
                before paying incorporation fees, signing a lease, or writing code.
              </p>
            </div>
            <span
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              <span>Pre-registration checklist</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/guides/investor-pitch-evidence-report"
            className="prism-card prism-card-interactive flex flex-col justify-between rounded-2xl p-6"
          >
            <div>
              <span className="subtle-bg inline-flex h-10 w-10 items-center justify-center rounded-xl border border-def">
                <FileCheck2 className="h-[18px] w-[18px] text-pri" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-pri">
                VC &amp; Angel Investor Proof Reports
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-sec">
                Show investors audited survey data, real customer quotes, and
                experiment pass/fail results proving your idea is backed by real
                evidence.
              </p>
            </div>
            <span
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              <span>Investor report guide</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            href="/guides/digital-career-founder-accelerator"
            className="prism-card prism-card-interactive flex flex-col justify-between rounded-2xl p-6"
          >
            <div>
              <span className="subtle-bg inline-flex h-10 w-10 items-center justify-center rounded-xl border border-def">
                <Briefcase className="h-[18px] w-[18px] text-pri" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-pri">
                Digital Career &amp; Founder Accelerator
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-sec">
                Built for solo builders, co-founders, partnerships, and company
                boards—turn validated products into an investor-discoverable track
                record.
              </p>
            </div>
            <span
              className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              <span>Explore accelerator path</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </div>
      </section>

      {/* Frequently Asked Questions + FAQPage JSON-LD */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(buildFaqJsonLd(HOME_FAQS)),
          }}
        />
        <div className="mb-6 max-w-2xl">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-mut">
            Frequently asked questions
          </h2>
          <p className="font-display mt-2 text-3xl font-medium text-pri sm:text-4xl">
            Answers for founders, investors &amp; teams
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {HOME_FAQS.map((faq) => (
            <details
              key={faq.question}
              className="disclosure prism-card rounded-2xl px-5 py-4"
            >
              <summary className="text-sm font-semibold text-pri">
                <span>{faq.question}</span>
                <ChevronDown className="disclosure-chevron h-4 w-4 shrink-0 text-mut" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-sec">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <div
          className="rounded-3xl px-6 py-14 text-center sm:px-12"
          style={{ backgroundColor: 'var(--ink)', color: 'var(--on-ink)' }}
        >
          <p className="font-display text-4xl font-medium sm:text-5xl">Start with one sentence.</p>
          <p className="mx-auto mt-4 max-w-xl text-base opacity-75">
            Describe your idea and get your first IdeaEvidence Framework score in minutes. Then decide what to
            test before you spend months building.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                trackEvent('cta_click', {
                  location: 'closing_cta',
                  label: 'Score my idea',
                });
                scrollToPrompt();
              }}
              className="inline-flex items-center gap-2 rounded-lg px-5 py-3 text-[14.5px] font-semibold transition hover:opacity-90"
              style={{ backgroundColor: 'var(--on-ink)', color: 'var(--ink)' }}
            >
              Score my idea
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                trackEvent('cta_click', {
                  location: 'closing_cta',
                  label: 'Create a free account',
                });
                onGetStarted();
              }}
              className="rounded-lg border px-5 py-3 text-[14.5px] font-semibold transition hover:opacity-80"
              style={{ borderColor: 'currentColor', opacity: 0.85 }}
            >
              Create a free account
            </button>
          </div>
        </div>
      </section>

      <footer className="border-t border-def">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[13px] text-mut sm:px-8">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span>· Evidence-first idea validation &amp; founder accelerator</span>
          </div>
          <nav className="flex flex-wrap items-center gap-4 text-[12.5px]">
            <Link href="/guides" className="text-sec transition hover:text-pri">
              Playbooks
            </Link>
            {SEO_GUIDES.map((g) => (
              <Link
                key={g.slug}
                href={`/guides/${g.slug}`}
                className="text-sec transition hover:text-pri"
              >
                {g.shortTitle}
              </Link>
            ))}
          </nav>
          <span>Early preview · © 2026 IdeaEvidence</span>
        </div>
      </footer>
    </div>
  );
}
