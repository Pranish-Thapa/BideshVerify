// Salary string parser.
//
// Turns the messy free-text salary that appears on real job offers into a
// structured value the salary engine can compare. It NEVER guesses a number
// out of nothing — if it cannot read an amount it says so, and the engine then
// reports "salary unavailable" rather than inventing a comparison.
//
// Handles:
//   • thousands separators .............. "3,500"  "3 500"
//   • currency symbols .................. "$12"  "QAR 3,500"  "﷼2000"
//   • currency codes (prefix or suffix) . "AED 4000"  "4000 AED"
//   • ranges ............................ "QAR 3,000–4,000" → midpoint 3,500
//   • period hints ...................... "/month" "per year" "monthly" "12/hr"
//   • decimals .......................... "12.50/hour"

export type SalaryPeriod = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly'

export interface ParsedSalary {
  /** The value to use for comparison (midpoint when a range was given). */
  amount: number
  currency?: string
  period: SalaryPeriod
  /** Low end when a range was provided (else equal to amount). */
  rangeLow?: number
  /** High end when a range was provided (else equal to amount). */
  rangeHigh?: number
  isRange: boolean
  /** True when the period was explicit in the text (vs. assumed monthly). */
  periodExplicit: boolean
  /** True when a currency was detected in the text. */
  currencyDetected: boolean
  /** The exact substring we read the number(s) from, for display. */
  original: string
}

// Map of currency symbols → ISO codes. Kept small and unambiguous.
const SYMBOL_TO_CODE: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '¥': 'JPY',
  '₩': 'KRW',
  '₹': 'INR',
  '₨': 'NPR',
  '﷼': 'SAR', // generic riyal glyph; country context refines it downstream
  '₺': 'TRY',
  '₪': 'ILS',
  '₱': 'PHP',
  'zł': 'PLN',
}

// Known ISO codes we may see spelled out in offers.
const KNOWN_CODES = new Set([
  'USD', 'EUR', 'GBP', 'JPY', 'KRW', 'INR', 'NPR', 'AED', 'QAR', 'SAR',
  'KWD', 'BHD', 'OMR', 'JOD', 'ILS', 'TRY', 'MYR', 'AUD', 'CAD', 'PLN',
  'RON', 'PHP',
])

// Period keyword → canonical period. Order matters (check longer first).
const PERIOD_HINTS: { rx: RegExp; period: SalaryPeriod }[] = [
  { rx: /\b(per\s*year|yearly|annually|annual|p\.?a\.?|\/\s*(yr|year|annum))\b/i, period: 'yearly' },
  { rx: /\b(per\s*month|monthly|\/\s*(mo|month)|p\.?m\.?)\b/i, period: 'monthly' },
  { rx: /\b(per\s*week|weekly|\/\s*(wk|week))\b/i, period: 'weekly' },
  { rx: /\b(per\s*day|daily|\/\s*day)\b/i, period: 'daily' },
  { rx: /\b(per\s*hour|hourly|\/\s*(hr|hour)|p\.?h\.?)\b/i, period: 'hourly' },
]

function detectPeriod(text: string): { period: SalaryPeriod; explicit: boolean } {
  for (const { rx, period } of PERIOD_HINTS) {
    if (rx.test(text)) return { period, explicit: true }
  }
  // Default assumption for foreign-employment offers is a monthly wage.
  return { period: 'monthly', explicit: false }
}

function detectCurrency(text: string): string | undefined {
  const upper = text.toUpperCase()

  // ISO code as a whole word (prefix or suffix)
  for (const code of KNOWN_CODES) {
    if (new RegExp(`\\b${code}\\b`).test(upper)) return code
  }
  // Symbol
  for (const [sym, code] of Object.entries(SYMBOL_TO_CODE)) {
    if (text.includes(sym)) return code
  }
  return undefined
}

/**
 * Extract numeric tokens from a salary string, handling thousands separators
 * and decimals. Returns the raw numbers in the order they appear.
 */
function extractNumbers(text: string): number[] {
  // Normalise unicode range dashes to a plain hyphen so ranges split cleanly.
  const cleaned = text.replace(/[–—~]/g, '-')

  // Match numbers like 3,500 | 3.500 | 3 500 | 35000 | 12.50
  const matches = cleaned.match(/\d[\d.,\s]*\d|\d/g)
  if (!matches) return []

  return matches
    .map((raw) => {
      let s = raw.replace(/\s/g, '')

      const hasComma = s.includes(',')
      const hasDot = s.includes('.')

      if (hasComma && hasDot) {
        // Assume the last separator is the decimal point.
        if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
          s = s.replace(/\./g, '').replace(',', '.') // European "1.234,56"
        } else {
          s = s.replace(/,/g, '') // US "1,234.56"
        }
      } else if (hasComma) {
        // Comma as thousands separator unless it looks like a decimal (e.g. "12,50")
        const parts = s.split(',')
        if (parts.length === 2 && parts[1].length === 2) {
          s = `${parts[0]}.${parts[1]}`
        } else {
          s = s.replace(/,/g, '')
        }
      }
      // Lone dots are treated as decimal points and left as-is.
      return parseFloat(s)
    })
    .filter((n) => !isNaN(n) && n > 0)
}

/**
 * Parse a free-text salary. Returns null when no usable number is present so
 * the caller can honestly report the salary as unreadable.
 *
 * @param raw      the salary text from the offer
 * @param fallbackCurrency currency to use when none is present in the text
 */
export function parseSalary(
  raw: string,
  fallbackCurrency?: string,
): ParsedSalary | null {
  if (!raw || typeof raw !== 'string') return null
  const text = raw.trim()
  if (!text) return null

  const numbers = extractNumbers(text)
  if (numbers.length === 0) return null

  const { period, explicit } = detectPeriod(text)
  const detected = detectCurrency(text)
  const currency = detected ?? fallbackCurrency?.trim().toUpperCase() ?? undefined

  // A range needs two distinct, plausibly-ordered numbers. Two identical
  // numbers (or a number followed by a period like "12/hour") is not a range.
  const looksLikeRange = /\d[\s]*-[\s]*\d/.test(text.replace(/[–—~]/g, '-'))
  if (looksLikeRange && numbers.length >= 2) {
    const low = Math.min(numbers[0], numbers[1])
    const high = Math.max(numbers[0], numbers[1])
    if (high > low) {
      return {
        amount: Math.round(((low + high) / 2) * 100) / 100,
        currency,
        period,
        rangeLow: low,
        rangeHigh: high,
        isRange: true,
        periodExplicit: explicit,
        currencyDetected: Boolean(detected),
        original: text,
      }
    }
  }

  const amount = numbers[0]
  return {
    amount,
    currency,
    period,
    rangeLow: amount,
    rangeHigh: amount,
    isRange: false,
    periodExplicit: explicit,
    currencyDetected: Boolean(detected),
    original: text,
  }
}
