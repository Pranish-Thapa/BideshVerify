import { describe, it, expect } from 'vitest'
import {
  describeRisk,
  tierFromScore,
  bandFromTier,
  clampScore,
  formatScore,
  deriveConfidence,
  describeConfidence,
  containsProhibitedClaim,
  RISK_THRESHOLDS,
} from './riskLanguage'
import { getRiskLevel } from './riskEngine'

describe('tierFromScore', () => {
  it('maps the documented boundaries', () => {
    expect(tierFromScore(100)).toBe('LOW')
    expect(tierFromScore(90)).toBe('LOW')
    expect(tierFromScore(89)).toBe('MEDIUM')
    expect(tierFromScore(70)).toBe('MEDIUM')
    expect(tierFromScore(69)).toBe('HIGH')
    expect(tierFromScore(40)).toBe('HIGH')
    expect(tierFromScore(39)).toBe('CRITICAL')
    expect(tierFromScore(0)).toBe('CRITICAL')
  })

  it('treats out-of-range and non-finite input safely', () => {
    expect(tierFromScore(120)).toBe('LOW')
    expect(tierFromScore(-40)).toBe('CRITICAL')
    expect(tierFromScore(Number.NaN)).toBe('CRITICAL')
  })
})

describe('consistency with the risk engine', () => {
  /**
   * This is the important guarantee: the plain-language tier shown to the user
   * must never contradict the technical band the engine computed. If someone
   * retunes getRiskLevel without updating RISK_THRESHOLDS, this fails.
   */
  it('never disagrees with getRiskLevel across the full score range', () => {
    const mismatches: Array<{ score: number; band: string; derived: string }> =
      []
    for (let score = 0; score <= 100; score++) {
      const engineBand = getRiskLevel(score)
      const derivedBand = bandFromTier(tierFromScore(score))
      if (engineBand !== derivedBand) {
        mismatches.push({ score, band: engineBand, derived: derivedBand })
      }
    }
    expect(mismatches).toEqual([])
  })

  it('exposes the engine band alongside the plain tier', () => {
    expect(describeRisk(92).band).toBe('GREEN')
    expect(describeRisk(75).band).toBe('AMBER')
    expect(describeRisk(39).band).toBe('RED')
    expect(describeRisk(10).band).toBe('RED')
  })

  it('splits CRITICAL out of RED without changing the band', () => {
    const high = describeRisk(40)
    const critical = describeRisk(10)
    expect(high.tier).toBe('HIGH')
    expect(critical.tier).toBe('CRITICAL')
    expect(high.band).toBe(critical.band)
  })

  it('keeps thresholds ordered', () => {
    expect(RISK_THRESHOLDS.low).toBeGreaterThan(RISK_THRESHOLDS.medium)
    expect(RISK_THRESHOLDS.medium).toBeGreaterThan(RISK_THRESHOLDS.high)
  })
})

describe('describeRisk copy', () => {
  const scores = [100, 90, 75, 74, 60, 50, 49, 30, 29, 0]

  it('always returns non-empty, user-facing copy', () => {
    for (const s of scores) {
      const r = describeRisk(s)
      expect(r.headline.length).toBeGreaterThan(0)
      expect(r.summary.length).toBeGreaterThan(0)
      expect(r.action.length).toBeGreaterThan(0)
    }
  })

  it('never makes a defamatory or legally definitive claim', () => {
    for (const s of scores) {
      const r = describeRisk(s)
      const combined = `${r.headline} ${r.summary} ${r.action}`
      expect(containsProhibitedClaim(combined)).toBe(false)
    }
  })

  it('never describes any result as safe or guaranteed', () => {
    for (const s of scores) {
      const r = describeRisk(s)
      const combined = `${r.headline} ${r.summary} ${r.action}`.toLowerCase()
      expect(combined).not.toMatch(/\bguaranteed\b/)
      expect(combined).not.toMatch(/\b(?:is safe|is genuine|is legitimate)\b/)
    }
  })

  it('still recommends verification even at the best score', () => {
    expect(describeRisk(100).action.toLowerCase()).toMatch(/confirm|verif/)
  })
})

describe('containsProhibitedClaim', () => {
  it('flags defamatory phrasing', () => {
    expect(containsProhibitedClaim('This company is a fraud')).toBe(true)
    expect(containsProhibitedClaim('a fraudulent agency was found')).toBe(true)
    expect(containsProhibitedClaim('This is a scam')).toBe(true)
    expect(containsProhibitedClaim('guaranteed safe offer')).toBe(true)
  })

  it('allows careful signal-based phrasing', () => {
    expect(
      containsProhibitedClaim('Several warning signs detected — verify before paying.'),
    ).toBe(false)
    expect(
      containsProhibitedClaim('The agency was not found in the records we checked.'),
    ).toBe(false)
    expect(
      containsProhibitedClaim('Potential warning sign: fee appears unusually high.'),
    ).toBe(false)
  })
})

describe('clampScore / formatScore', () => {
  it('clamps into 0-100', () => {
    expect(clampScore(-5)).toBe(0)
    expect(clampScore(140)).toBe(100)
    expect(clampScore(67.4)).toBe(67)
    expect(clampScore(Number.NaN)).toBe(0)
  })

  it('formats without implying false precision', () => {
    expect(formatScore(68)).toBe('68 / 100')
    expect(formatScore(68.7)).toBe('69 / 100')
  })
})

describe('deriveConfidence', () => {
  it('is HIGH only when a live source carried the assessment', () => {
    expect(deriveConfidence({ live: 3, reference: 1, unavailable: 0 })).toBe(
      'HIGH',
    )
  })

  it('drops to MEDIUM when something could not be checked', () => {
    expect(deriveConfidence({ live: 2, reference: 0, unavailable: 1 })).toBe(
      'MEDIUM',
    )
  })

  it('is LOW when only reference data was available', () => {
    expect(deriveConfidence({ live: 0, reference: 3, unavailable: 1 })).toBe(
      'LOW',
    )
  })

  it('is UNAVAILABLE when nothing could be checked', () => {
    expect(deriveConfidence({ live: 0, reference: 0, unavailable: 4 })).toBe(
      'UNAVAILABLE',
    )
    expect(deriveConfidence({ live: 0, reference: 0, unavailable: 0 })).toBe(
      'UNAVAILABLE',
    )
  })

  it('never reports HIGH confidence without a live source', () => {
    for (let reference = 0; reference <= 5; reference++) {
      for (let unavailable = 0; unavailable <= 5; unavailable++) {
        expect(
          deriveConfidence({ live: 0, reference, unavailable }),
        ).not.toBe('HIGH')
      }
    }
  })

  it('describes every level with user-facing copy', () => {
    for (const level of ['HIGH', 'MEDIUM', 'LOW', 'UNAVAILABLE'] as const) {
      const d = describeConfidence(level)
      expect(d.level).toBe(level)
      expect(d.label.length).toBeGreaterThan(0)
      expect(d.detail.length).toBeGreaterThan(0)
    }
  })
})
