/**
 * Backend explanations cite internal business-rule IDs ("(BR-01)", "per BR-02").
 * They mean nothing to founders, so strip them before display.
 */
export function stripRuleCodes(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/Overridden by BR-\d+(?:\/BR-\d+)* guardrail:\s*/g, '')
    .replace(/Under Business Rule BR-\d+,\s*(\w)/g, (_m, c: string) => c.toUpperCase())
    .replace(/\s*\((?:\s*BR-\d+\s*[,/&]?)+\)/g, '')
    .replace(/\s*(?:per|under)\s+BR-\d+(?:\s*(?:&|and|\/)\s*BR-\d+)*/gi, '')
    .replace(/\bBR-\d+\b\s*/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/** "customer interview" -> "Customer interview" (only the first letter changes). */
export function sentenceCase(text?: string | null): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}
