import { ArrowRight, BookOpen } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import React from 'react';
import { SEO_GUIDES } from '../../lib/seo-guides';

export const metadata: Metadata = {
  title: 'Founder & Validation Playbooks',
  description:
    'Practical playbooks for validating IT and non-IT business ideas before company registration, building investor evidence reports, and accelerating your founder journey.',
  alternates: {
    canonical: '/guides',
  },
};

export default function GuidesIndexPage() {
  return (
    <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-mut">
          IdeaEvidence Playbooks
        </p>
        <h1 className="font-display mt-3 text-4xl font-medium leading-[1.1] text-pri sm:text-5xl">
          Validation &amp; investor readiness guides
        </h1>
        <p className="mt-4 text-base leading-relaxed text-sec">
          Step-by-step frameworks for solo founders, co-founders, partnerships, and
          company boards—covering pre-registration checks, VC &amp; angel proof
          reports, and digital career acceleration.
        </p>
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {SEO_GUIDES.map((guide) => (
          <Link
            key={guide.slug}
            href={`/guides/${guide.slug}`}
            className="prism-card prism-card-interactive flex flex-col justify-between rounded-3xl p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-mut">
                <span className="inline-flex items-center gap-1.5 font-semibold text-sec">
                  <BookOpen className="h-3.5 w-3.5" />
                  {guide.eyebrow}
                </span>
                <span>{guide.readTime}</span>
              </div>
              <h2 className="mt-4 text-lg font-semibold leading-snug text-pri">
                {guide.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-sec">
                {guide.description}
              </p>
            </div>

            <span
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--brand-soft-fg)' }}
            >
              <span>Read playbook</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>

      <div className="mt-14 rounded-3xl border border-def p-6 text-center sm:p-10">
        <h2 className="font-display text-2xl font-medium text-pri sm:text-3xl">
          Ready to score your own idea?
        </h2>
        <p className="mx-auto mt-2.5 max-w-xl text-sm text-sec">
          Describe your IT or non-IT business idea in plain words and get an honest
          100-point readiness score plus your first 48-hour test plan.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            <span>Score my idea free</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/register"
            className="btn-ghost rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            Create free account
          </Link>
        </div>
      </div>
    </div>
  );
}
