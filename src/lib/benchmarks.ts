export type BenchmarkGroup = 'it' | 'non_it' | 'custom';

export interface BenchmarkDims {
  problem: number;
  market: number;
  readiness: number;
  monetization: number;
  founder: number;
}

export interface BenchmarkSpec {
  id: string;
  slug?: string;
  name: string;
  group: BenchmarkGroup;
  categoryTag?: string;
  notes?: string;
  sources?: string[];
  totalPercent: number;
  isDefault?: boolean;
  dims: BenchmarkDims;
  matchScore?: number;
  matchReasons?: string[];
}

export interface BenchmarkVersionSummary {
  versionNumber: number;
  versionTag: string;
  changeType:
    | 'seed'
    | 'json_import'
    | 'set_default'
    | 'benchmark_delete'
    | 'reset_defaults'
    | 'version_restore';
  scope: 'all' | 'it' | 'non_it';
  summary: string;
  diff: { added: string[]; modified: string[]; removed: string[] };
  itCount: number;
  nonItCount: number;
  totalCount: number;
  createdByEmail: string;
  createdByName: string;
  isActive: boolean;
  createdAt?: string;
}

export interface MatchedBenchmarksResponse {
  projectGroup: 'it' | 'non_it';
  inferredSectors: string[];
  recommended: BenchmarkSpec[];
  allRanked: BenchmarkSpec[];
  totalAvailable: number;
  itCount: number;
  nonItCount: number;
}

export const DIMENSION_MAX: BenchmarkDims = {
  problem: 25,
  market: 25,
  readiness: 15,
  monetization: 20,
  founder: 15,
};

export const IT_BENCHMARKS: BenchmarkSpec[] = [
  {
    id: 'airbnb',
    name: 'Airbnb (2008)',
    group: 'it',
    categoryTag: 'Software & Marketplace',
    notes: 'First 3 paying conference airbed guests + photo-tested hosts in NYC.',
    totalPercent: 94,
    dims: { problem: 24, market: 24, readiness: 14, monetization: 18, founder: 14 },
  },
  {
    id: 'uber',
    name: 'Uber (2009)',
    group: 'it',
    categoryTag: 'Mobile App & Dispatch',
    notes: 'SMS black-car dispatch pilot in San Francisco with repeat rides.',
    totalPercent: 99,
    dims: { problem: 24, market: 25, readiness: 15, monetization: 20, founder: 15 },
  },
  {
    id: 'canva',
    name: 'Canva (2012)',
    group: 'it',
    categoryTag: 'SaaS Product',
    notes: '50,000 waitlist signups and paid FusionBooks yearbook validation.',
    totalPercent: 100,
    dims: { problem: 25, market: 25, readiness: 15, monetization: 20, founder: 15 },
  },
];

export const NON_IT_BENCHMARKS: BenchmarkSpec[] = [
  {
    id: 'starbucks_early',
    name: 'Starbucks (Early Café Store)',
    group: 'non_it',
    categoryTag: 'Retail & F&B',
    notes: 'High repeat foot-traffic validation & premium unit margins at Pike Place.',
    totalPercent: 91,
    dims: { problem: 23, market: 23, readiness: 13, monetization: 18, founder: 14 },
  },
  {
    id: 'chobani_batch',
    name: 'Chobani (First Shelf Batch)',
    group: 'non_it',
    categoryTag: 'Physical Product',
    notes: 'Direct local grocer trial shelves & repeat sell-through proof before scale.',
    totalPercent: 93,
    dims: { problem: 23, market: 23, readiness: 14, monetization: 19, founder: 14 },
  },
  {
    id: 'servicemaster_route',
    name: 'ServiceMaster (Local Service Route)',
    group: 'non_it',
    categoryTag: 'Service & Operations',
    notes: 'Recurring B2B/household service contracts with verifiable retention.',
    totalPercent: 88,
    dims: { problem: 22, market: 22, readiness: 13, monetization: 18, founder: 13 },
  },
];

export const PRESET_BENCHMARK_MAP: Record<string, BenchmarkSpec> = Object.fromEntries(
  [...IT_BENCHMARKS, ...NON_IT_BENCHMARKS].map((b) => [b.id, b]),
);

export function isNonItCategory(category?: string): boolean {
  return (
    category === 'physical_product' ||
    category === 'service' ||
    category === 'retail' ||
    category === 'other'
  );
}

function clampInt(val: unknown, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(max, Math.round(n)));
}

export function clampBenchmarkDims(
  raw: Partial<Record<keyof BenchmarkDims, unknown>>,
): BenchmarkDims {
  const values = [
    raw.problem,
    raw.market,
    raw.readiness,
    raw.monetization,
    raw.founder,
  ].map((v) => Number(v) || 0);

  // If the user uploaded 0-100% scores across pillars, scale them into IdeaEvidence's 25/25/15/20/15 weights.
  const looksLikePercentages = values.some((v) => v > 25);
  if (looksLikePercentages) {
    return {
      problem: clampInt((values[0] / 100) * DIMENSION_MAX.problem, DIMENSION_MAX.problem),
      market: clampInt((values[1] / 100) * DIMENSION_MAX.market, DIMENSION_MAX.market),
      readiness: clampInt((values[2] / 100) * DIMENSION_MAX.readiness, DIMENSION_MAX.readiness),
      monetization: clampInt((values[3] / 100) * DIMENSION_MAX.monetization, DIMENSION_MAX.monetization),
      founder: clampInt((values[4] / 100) * DIMENSION_MAX.founder, DIMENSION_MAX.founder),
    };
  }

  return {
    problem: clampInt(raw.problem, DIMENSION_MAX.problem),
    market: clampInt(raw.market, DIMENSION_MAX.market),
    readiness: clampInt(raw.readiness, DIMENSION_MAX.readiness),
    monetization: clampInt(raw.monetization, DIMENSION_MAX.monetization),
    founder: clampInt(raw.founder, DIMENSION_MAX.founder),
  };
}

export function computeBenchmarkTotal(dims: BenchmarkDims): number {
  return dims.problem + dims.market + dims.readiness + dims.monetization + dims.founder;
}

export function createBenchmarkSpec(input: {
  id?: string;
  name: string;
  group?: BenchmarkGroup;
  categoryTag?: string;
  notes?: string;
  dims: Partial<Record<keyof BenchmarkDims, unknown>>;
}): BenchmarkSpec {
  const dims = clampBenchmarkDims(input.dims);
  const cleanName = (input.name || 'Custom Competitor').trim().slice(0, 80);
  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return {
    id: input.id || `custom_${slug || 'bench'}_${Date.now().toString(36)}`,
    name: cleanName,
    group: input.group || 'custom',
    categoryTag: input.categoryTag?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
    totalPercent: computeBenchmarkTotal(dims),
    dims,
  };
}

function triggerFileDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadBenchmarkTemplate(format: 'csv' | 'doc' | 'json') {
  if (format === 'csv') {
    const csv = [
      'Competitor Name,Category,Problem (0-25),Market (0-25),Readiness (0-15),Monetization (0-20),Founder Fit (0-15),Evidence & Notes',
      '"Local Artisan Bakery (Example)",Retail & F&B,21,20,12,17,13,"80 daily repeat buyers on morning commute; pre-orders on weekends"',
      '"Competitor 2 Name",Service / Product,0,0,0,0,0,"Fill your scores and proof notes, then upload this file"',
      '"Competitor 3 Name",Service / Product,0,0,0,0,0,"Add as many competitor rows as you want"',
    ].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8;',
    });
    triggerFileDownload(blob, 'idea-evidence-competitor-template.csv');
    return;
  }

  if (format === 'doc') {
    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>IdeaEvidence Competitor Comparison Worksheet</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; color: #111827; padding: 28px; line-height: 1.5; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  p.sub { color: #4B5563; font-size: 13px; margin-top: 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { border: 1px solid #D1D5DB; padding: 10px 12px; text-align: left; font-size: 13px; }
  th { background: #F3F4F6; width: 38%; }
</style>
</head>
<body>
  <h1>IdeaEvidence — Competitor / Benchmark Comparison Worksheet</h1>
  <p class="sub">Fill in the values below in Word (or save as PDF / TXT after editing) and upload it back into IdeaEvidence (+ Add Comparison).</p>
  <table>
    <tr><th>Competitor Name:</th><td>Example: Neighborhood Coffee &amp; Pastry Shop</td></tr>
    <tr><th>Category:</th><td>Retail &amp; F&amp;B / Physical Product / Service / Software</td></tr>
    <tr><th>Problem Score (0-25):</th><td>21</td></tr>
    <tr><th>Market Score (0-25):</th><td>20</td></tr>
    <tr><th>Readiness Score (0-15):</th><td>12</td></tr>
    <tr><th>Monetization Score (0-20):</th><td>17</td></tr>
    <tr><th>Founder Fit Score (0-15):</th><td>13</td></tr>
    <tr><th>Evidence &amp; Notes:</th><td>Strong repeat walk-in demand; profitable weekend catering boxes.</td></tr>
  </table>
</body>
</html>`;
    const blob = new Blob([html], { type: 'application/msword;charset=utf-8;' });
    triggerFileDownload(blob, 'idea-evidence-competitor-worksheet.doc');
    return;
  }

  const jsonPayload = [
    {
      name: 'Example Local Competitor',
      categoryTag: 'Retail & F&B',
      dims: {
        problem: 21,
        market: 20,
        readiness: 12,
        monetization: 17,
        founder: 13,
      },
      notes: 'Proven recurring foot traffic and verified catering pre-orders.',
    },
  ];
  const blob = new Blob([JSON.stringify(jsonPayload, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerFileDownload(blob, 'idea-evidence-competitor-template.json');
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function stripHtmlForWorksheet(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/(tr|p|div|li|h[1-6]|br\s*\/?)>/gi, '\n')
    .replace(/<\/(th|td)>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .trim();
}

function extractTextFromPdfBuffer(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let raw = '';
  const limit = Math.min(bytes.length, 1024 * 1024);
  for (let i = 0; i < limit; i += 1) {
    const c = bytes[i];
    raw += c >= 9 && c <= 126 ? String.fromCharCode(c) : ' ';
  }

  // Extract literal PDF text strings inside parentheses: (Some text) Tj / TJ
  const tokens: string[] = [];
  const parensRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = parensRegex.exec(raw)) !== null) {
    const cleaned = match[1]
      .replace(/\\n/g, '\n')
      .replace(/\\r/g, ' ')
      .replace(/\\([()\\])/g, '$1')
      .trim();
    if (cleaned.length >= 2 && /[a-zA-Z0-9]/.test(cleaned)) {
      tokens.push(cleaned);
    }
  }
  if (tokens.length >= 3) {
    return tokens.join('\n');
  }

  // Fallback: extract longest readable English runs
  const runs = raw.match(/[A-Za-z0-9][A-Za-z0-9 ,.:;/%()\-]{4,}/g) || [];
  return runs.join('\n');
}

export async function extractTextFromUploadedFile(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf') {
    const buf = await file.arrayBuffer();
    return extractTextFromPdfBuffer(buf);
  }
  const text = await file.text();
  if (ext === 'doc' || ext === 'html' || ext === 'htm' || /<html|<table/i.test(text)) {
    return stripHtmlForWorksheet(text);
  }
  return text;
}

function parseNumberFromLine(text: string, patterns: RegExp[]): number | null {
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1] !== undefined) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

function buildHeuristicBenchmark(fileName: string, rawText: string): BenchmarkSpec {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2 && !/^ideaevidence/i.test(l));

  const titleMatch = rawText.match(/(?:competitor|company|business|brand|name)\s*[:\-]\s*([^\n\r]+)/i);
  const fallbackName = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  const guessedName = (
    titleMatch?.[1] ||
    (lines[0] && lines[0].length <= 64 ? lines[0] : '') ||
    fallbackName ||
    'Uploaded Competitor'
  ).slice(0, 72);

  const lower = rawText.toLowerCase();
  const hasStrongProof = /(revenue|profit|sales|customer|paying|growth|users|orders|retention|margin|repeat)/i.test(lower);
  const hasMarketSignals = /(market|demand|segment|channel|traffic|store|location|local|b2b|retail)/i.test(lower);
  const hasPricing = /(\$|usd|price|pricing|subscription|fee|margin|unit economics|mrr|arr)/i.test(lower);

  return createBenchmarkSpec({
    name: guessedName,
    group: 'custom',
    categoryTag: 'Extracted from document',
    notes: lines.slice(0, 3).join(' · ').slice(0, 300),
    dims: {
      problem: hasStrongProof ? 20 : 16,
      market: hasMarketSignals ? 20 : 15,
      readiness: hasStrongProof ? 11 : 9,
      monetization: hasPricing ? 16 : 12,
      founder: 11,
    },
  });
}

export function parseBenchmarksFromText(
  fileName: string,
  content: string,
): BenchmarkSpec[] {
  const trimmed = (content || '').trim();
  if (!trimmed) return [];

  // 1. JSON array or { benchmarks: [...] }
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.benchmarks)
          ? parsed.benchmarks
          : [parsed];
      const mapped = list
        .filter((item: any) => item && (item.name || item.title))
        .map((item: any) =>
          createBenchmarkSpec({
            name: String(item.name || item.title),
            group: item.group === 'it' || item.group === 'non_it' ? item.group : 'custom',
            categoryTag: item.categoryTag || item.category,
            notes: item.notes || item.evidence || item.summary,
            dims: item.dims || {
              problem: item.problem,
              market: item.market,
              readiness: item.readiness,
              monetization: item.monetization,
              founder: item.founder ?? item.founderFit,
            },
          }),
        );
      if (mapped.length > 0) return mapped;
    } catch {
      // fall through to other formats
    }
  }

  // 2. CSV / TSV table
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length >= 2 && (lines[0].includes(',') || lines[0].includes('\t'))) {
    const delimiter = lines[0].includes('\t') ? '\t' : ',';
    const headers = splitCsvLine(lines[0], delimiter).map((h) => h.toLowerCase());
    const findIdx = (kw: string[]) =>
      headers.findIndex((h) => kw.some((k) => h.includes(k)));

    const nameIdx = findIdx(['competitor', 'company', 'name', 'brand']);
    const catIdx = findIdx(['category', 'industry', 'sector', 'type']);
    const probIdx = findIdx(['problem']);
    const mktIdx = findIdx(['market']);
    const readyIdx = findIdx(['readiness', 'ready', 'validation']);
    const monIdx = findIdx(['monetization', 'revenue', 'pricing']);
    const fndIdx = findIdx(['founder']);
    const notesIdx = findIdx(['note', 'evidence', 'summary', 'proof']);

    if (nameIdx !== -1 && (probIdx !== -1 || mktIdx !== -1 || monIdx !== -1)) {
      const results: BenchmarkSpec[] = [];
      for (let i = 1; i < lines.length; i += 1) {
        const cols = splitCsvLine(lines[i], delimiter);
        const name = (cols[nameIdx] || '').trim();
        if (!name || /competitor \d+ name/i.test(name)) continue;
        const p = probIdx >= 0 ? Number(cols[probIdx]) || 0 : 0;
        const m = mktIdx >= 0 ? Number(cols[mktIdx]) || 0 : 0;
        const r = readyIdx >= 0 ? Number(cols[readyIdx]) || 0 : 0;
        const mo = monIdx >= 0 ? Number(cols[monIdx]) || 0 : 0;
        const f = fndIdx >= 0 ? Number(cols[fndIdx]) || 0 : 0;
        if (p + m + r + mo + f === 0 && /fill your scores|add as many/i.test(cols[notesIdx] || '')) {
          continue;
        }
        results.push(
          createBenchmarkSpec({
            name,
            group: 'custom',
            categoryTag: catIdx >= 0 ? cols[catIdx] : undefined,
            notes: notesIdx >= 0 ? cols[notesIdx] : undefined,
            dims: { problem: p, market: m, readiness: r, monetization: mo, founder: f },
          }),
        );
      }
      if (results.length > 0) return results;
    }
  }

  // 3. Key-value worksheet (Word .doc / TXT / PDF)
  const problem = parseNumberFromLine(trimmed, [
    /problem(?:\s+score)?(?:\s*\([^)]*\))?\s*[:\-]\s*(\d+(?:\.\d+)?)/i,
  ]);
  const market = parseNumberFromLine(trimmed, [
    /market(?:\s+score)?(?:\s*\([^)]*\))?\s*[:\-]\s*(\d+(?:\.\d+)?)/i,
  ]);
  const readiness = parseNumberFromLine(trimmed, [
    /(?:validation\s+)?readiness(?:\s+score)?(?:\s*\([^)]*\))?\s*[:\-]\s*(\d+(?:\.\d+)?)/i,
  ]);
  const monetization = parseNumberFromLine(trimmed, [
    /monetization(?:\s+score)?(?:\s*\([^)]*\))?\s*[:\-]\s*(\d+(?:\.\d+)?)/i,
  ]);
  const founder = parseNumberFromLine(trimmed, [
    /founder(?:\s+fit)?(?:\s+score)?(?:\s*\([^)]*\))?\s*[:\-]\s*(\d+(?:\.\d+)?)/i,
  ]);

  if (
    problem !== null ||
    market !== null ||
    readiness !== null ||
    monetization !== null ||
    founder !== null
  ) {
    const nameMatch = trimmed.match(/competitor\s+name\s*[:\-]\s*([^\n\r]+)/i);
    const catMatch = trimmed.match(/category\s*[:\-]\s*([^\n\r]+)/i);
    const notesMatch = trimmed.match(/(?:evidence\s*&\s*notes|notes|evidence)\s*[:\-]\s*([^\n\r]+)/i);
    return [
      createBenchmarkSpec({
        name:
          (nameMatch?.[1] || fileName.replace(/\.[^/.]+$/, '') || 'Uploaded Competitor').trim(),
        group: 'custom',
        categoryTag: catMatch?.[1]?.trim(),
        notes: notesMatch?.[1]?.trim(),
        dims: {
          problem: problem ?? 0,
          market: market ?? 0,
          readiness: readiness ?? 0,
          monetization: monetization ?? 0,
          founder: founder ?? 0,
        },
      }),
    ];
  }

  // 4. Unstructured competitor research text / PDF
  return [buildHeuristicBenchmark(fileName, trimmed)];
}
