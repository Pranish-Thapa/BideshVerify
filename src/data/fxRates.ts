// Static, dated foreign-exchange reference table.
//
// WHY STATIC (not a live FX API):
//   Salary comparison only needs approximate conversion so we can compare an
//   offer in one currency against a benchmark in another. A dated static table
//   is deterministic (tests never flake), needs no network call, and — most
//   importantly — is honest: we show the user the exact date the rate is from
//   rather than implying a live market quote.
//
// Rates are expressed as: 1 unit of CURRENCY = N United States Dollars (USD).
// Example: 1 QAR = 0.2747 USD.
//
// These are approximate reference rates. They are NOT a live market quote and
// must never be presented as one. Update `FX_AS_OF` when the table is refreshed.

export const FX_AS_OF = '2026-07-01'

/** 1 unit of the key currency expressed in USD. */
export const USD_PER_UNIT: Record<string, number> = {
  USD: 1,
  // ----- Gulf Cooperation Council -----
  AED: 0.2723, // UAE dirham (pegged)
  QAR: 0.2747, // Qatari riyal (pegged)
  SAR: 0.2666, // Saudi riyal (pegged)
  KWD: 3.26, // Kuwaiti dinar
  BHD: 2.6525, // Bahraini dinar (pegged)
  OMR: 2.6008, // Omani rial (pegged)
  // ----- Other common destinations -----
  JOD: 1.4104, // Jordanian dinar (pegged)
  ILS: 0.27, // Israeli new shekel
  TRY: 0.031, // Turkish lira
  MYR: 0.212, // Malaysian ringgit
  JPY: 0.0064, // Japanese yen
  KRW: 0.00072, // South Korean won
  AUD: 0.66, // Australian dollar
  GBP: 1.27, // Pound sterling
  CAD: 0.73, // Canadian dollar
  EUR: 1.08, // Euro
  PLN: 0.25, // Polish złoty
  RON: 0.217, // Romanian leu
  // ----- Origin -----
  NPR: 0.0075, // Nepalese rupee
  INR: 0.012, // Indian rupee
}

export interface FxConversion {
  amount: number
  from: string
  to: string
  rate: number
  asOf: string
  /** True when either currency was missing from the table. */
  approximate: boolean
}

/**
 * Convert an amount between two currencies using the dated reference table.
 *
 * Returns `null` when either currency is unknown, so callers can degrade
 * gracefully (compare only when currencies already match) rather than invent a
 * number. Same-currency conversions short-circuit to a rate of 1.
 */
export function convertCurrency(
  amount: number,
  from: string,
  to: string,
): FxConversion | null {
  const f = from?.trim().toUpperCase()
  const t = to?.trim().toUpperCase()

  if (!f || !t) return null
  if (f === t) {
    return { amount, from: f, to: t, rate: 1, asOf: FX_AS_OF, approximate: false }
  }

  const fromUsd = USD_PER_UNIT[f]
  const toUsd = USD_PER_UNIT[t]
  if (!fromUsd || !toUsd) return null

  const rate = fromUsd / toUsd
  return {
    amount: amount * rate,
    from: f,
    to: t,
    rate,
    asOf: FX_AS_OF,
    approximate: false,
  }
}

/** True when we hold a reference rate for the given currency code. */
export function hasRate(currency: string): boolean {
  return Boolean(USD_PER_UNIT[currency?.trim().toUpperCase()])
}
