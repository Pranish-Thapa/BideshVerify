// Seeded fee-reference data (DEMO DATA — illustrative caps, not official).
// For fee reasonableness check: if fee > cap → warning.

export interface FeeReference {
  country: string
  capNpr: number
  note: string
}

export const defaultFeeCapNpr = 250_000

export const feeReferences: FeeReference[] = [
  { country: 'qatar', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'doha', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'united arab emirates', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'uae', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'dubai', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'saudi arabia', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'saudi', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'kuwait', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'bahrain', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'oman', capNpr: 200_000, note: 'Gulf route reference cap' },
  { country: 'malaysia', capNpr: 200_000, note: 'Southeast Asia route reference cap' },
  { country: 'japan', capNpr: 350_000, note: 'Higher-cost route reference cap' },
  { country: 'south korea', capNpr: 350_000, note: 'Higher-cost route reference cap' },
  { country: 'korea', capNpr: 350_000, note: 'Higher-cost route reference cap' },
  { country: 'israel', capNpr: 350_000, note: 'Higher-cost route reference cap' },
  { country: 'europe', capNpr: 350_000, note: 'European route reference cap' },
]

export function getFeeCapNpr(country: string): number {
  const c = country.trim().toLowerCase()
  const ref = feeReferences.find((f) => c.includes(f.country) || f.country.includes(c))
  return ref ? ref.capNpr : defaultFeeCapNpr
}

export function isFeeReasonable(country: string, feeNpr: number): boolean {
  return feeNpr <= getFeeCapNpr(country)
}