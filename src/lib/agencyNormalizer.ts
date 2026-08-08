// Agency name normalization layer.
// Maps various spellings of the same agency to a canonical comparable form.
// Conservative by design — we never want to merge two different agencies.

/**
 * Normalize an agency name for comparison.
 *
 * Handles:
 * - capitalization
 * - punctuation
 * - whitespace (including Unicode whitespace)
 * - Pvt. / Pvt / Private Limited
 * - Ltd. / Ltd / Limited
 * - common suffixes
 *
 * Example:
 *   "ABC Overseas Pvt. Ltd."  → "abc overseas pvt ltd"
 *   "ABC OVERSEAS PVT LTD"    → "abc overseas pvt ltd"
 *   "ABC Overseas Pvt Ltd."   → "abc overseas pvt ltd"
 *   "ABC Overseas Private Limited" → "abc overseas pvt ltd"
 */
export function normalizeAgencyName(input: string): string {
  if (!input) return ''

  let s = input
    // Normalize Unicode whitespace to ASCII space
    .replace(/\s+/g, ' ')
    // Lowercase
    .toLowerCase()
    // Trim
    .trim()

  // Normalize company suffixes
  s = s
    .replace(/\bprivate\s+limited\b/g, 'pvt ltd')
    .replace(/\bprivate\s+ltd\b/g, 'pvt ltd')
    .replace(/\bpvt\.?\s*ltd\.?\b/g, 'pvt ltd')
    .replace(/\bltd\.?\b/g, 'ltd')
    .replace(/\bpvt\.?\b/g, 'pvt')
    .replace(/\bco\.?\b/g, 'co')
    .replace(/\binc\.?\b/g, 'inc')
    .replace(/\bcorp\.?\b/g, 'corp')
    .replace(/\bcorporation\b/g, 'corp')
    .replace(/\bcompany\b/g, 'co')

  // Remove remaining punctuation (keep letters, digits, spaces)
  s = s.replace(/[^\p{L}\p{N}\s]/gu, ' ')

  // Collapse whitespace again after punctuation removal
  s = s.replace(/\s+/g, ' ').trim()

  return s
}

/**
 * Check whether two agency names are equivalent after normalization.
 */
export function areAgencyNamesEqual(a: string, b: string): boolean {
  const na = normalizeAgencyName(a)
  const nb = normalizeAgencyName(b)
  if (!na || !nb) return false
  return na === nb
}

/**
 * Compute a simple similarity score between two normalized agency names.
 * Returns 0..1. Used to rank MULTIPLE_MATCHES candidates.
 */
export function agencyNameSimilarity(a: string, b: string): number {
  const na = normalizeAgencyName(a)
  const nb = normalizeAgencyName(b)
  if (!na || !nb) return 0
  if (na === nb) return 1

  // Token-based Jaccard similarity
  const tokensA = new Set(na.split(' '))
  const tokensB = new Set(nb.split(' '))

  let intersection = 0
  for (const token of tokensA) {
    if (tokensB.has(token)) intersection++
  }

  const union = tokensA.size + tokensB.size - intersection
  if (union === 0) return 0

  return intersection / union
}