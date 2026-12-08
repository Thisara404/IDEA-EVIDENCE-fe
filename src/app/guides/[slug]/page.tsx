import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react';
import { buildFaqJsonLd, SITE_NAME, SITE_URL } from '../../../lib/seo';
import { getSeoGuide, SEO_GUIDES } from '../../../lib/seo-guides';

export function generateStaticParams() {
  return SEO_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getSeoGuide(slug);
  if (!guide) {
    return { title: 'Guide Not Found' };
  }
  return {
    title: guide.title,
    description: guide.description,
    keywords: guide.keywords,
    alternates: {
      canonical: `/guides/${guide.slug}`,
    },
    openGraph: {
      type: 'article',
      url: `${SITE_URL}/guides/${guide.slug}`,
      title: guide.title,
      description: guide.description,
      siteName: SITE_NAME,
    },
    twitter: {
      card: 'summary_large_image',
      title: guide.title,
      description: guide.description,
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getSeoGuide(slug);
  if (!guide) notFound();

  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.description,
    mainEntityOfPage: `${SITE_URL}/guides/${guide.slug}`,
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Guides',
        item: `${SITE_URL}/guides`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: guide.shortTitle,
        item: `${SITE_URL}/guides/${guide.slug}`,
      },
    ],
  };

  return (
    <article className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      {guide.faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(buildFaqJsonLd(guide.faqs)),
          }}
        />
      )}

      <Link
        href="/guides"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sec transition hover:text-pri"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All playbooks</span>
      </Link>

      <header className="mt-6 border-b border-def pb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-mut">
          {guide.eyebrow} · {guide.readTime}
        </p>
        <h1 className="font-display mt-3 text-3xl font-medium leading-[1.12] text-pri sm:text-5xl">
          {guide.title}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-sec">
          {guide.description}
        </p>
      </header>

      <div className="mt-10 space-y-10">
        {guide.sections.map((section) => (
          <section key={section.heading} className="space-y-3">
            <h2 className="text-xl font-semibold text-pri sm:text-2xl">
              {section.heading}
            </h2>
            <p className="text-[15.5px] leading-relaxed text-sec">
              {section.body}
            </p>
            {section.bullets && section.bullets.length > 0 && (
              <ul className="space-y-2 pt-1">
                {section.bullets.map((b) => (
                  <li
                    key={b}
                    className="flex items-start gap-2.5 text-[14.5px] text-sec"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0"
                      style={{ color: 'var(--verified-solid)' }}
                    />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {guide.faqs.length > 0 && (
          <section className="border-t border-def pt-8">
            <h2 className="text-xl font-semibold text-pri">
              Frequently asked questions
            </h2>
            <div className="mt-4 space-y-3">
              {guide.faqs.map((faq) => (
                <div
                  key={faq.question}
                  className="prism-card rounded-2xl p-4 sm:p-5"
                >
                  <h3 className="text-sm font-semibold text-pri">
                    {faq.question}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-sec">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="mt-12 rounded-3xl border border-def p-6 sm:p-8">
        <h2 className="font-display text-2xl font-medium text-pri">
          Put this playbook to work today
        </h2>
        <p className="mt-2 text-sm text-sec">
          Start with one sentence about your idea—get an instant readiness score,
          customer interview script, and evidence vault.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="btn-brand inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            <span>Validate my idea free</span>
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
    </article>
  );
}
