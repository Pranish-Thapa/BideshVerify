import { describe, it, expect } from 'vitest'
import {
  riskLevelFromScore,
  describeVerificationRisk,
  salaryDeviationPoints,
  deviationPercent,
  computeVerificationScore,
  RISK_BANDS,
} from './scoring'

describe('risk bands', () => {
  it('maps scores to the four published bands', () => {
    expect(riskLevelFromScore(100)).toBe('LOW')
    expect(riskLevelFromScore(90)).toBe('LOW')
    expect(riskLevelFromScore(89)).toBe('MODERATE')
    expect(riskLevelFromScore(70)).toBe('MODERATE')
    expect(riskLevelFromScore(69)).toBe('HIGH')
    expect(riskLevelFromScore(40)).toBe('HIGH')
    expect(riskLevelFromScore(39)).toBe('VERY_HIGH')
    expect(riskLevelFromScore(0)).toBe('VERY_HIGH')
  })

  it('uses the required thresholds', () => {
    expect(RISK_BANDS).toEqual({ low: 90, moderate: 70, high: 40 })
  })

  it('never uses the word Amber in user-facing copy', () => {
    for (const score of [95, 80, 55, 10]) {
      const d = describeVerificationRisk(score)
      const text = `${d.label} ${d.headline} ${d.summary} ${d.action}`
      expect(text.toLowerCase()).not.toContain('amber')
    }
  })

  it('labels bands in plain words', () => {
    expect(describeVerificationRisk(95).label).toBe('LOW RISK')
    expect(describeVerificationRisk(78).label).toBe('MODERATE RISK')
    expect(describeVerificationRisk(50).label).toBe('HIGH RISK')
    expect(describeVerificationRisk(20).label).toBe('VERY HIGH RISK')
  })
})

describe('salary deviation penalties', () => {
  it('applies the graduated table', () => {
    expect(salaryDeviationPoints(0).points).toBe(0)
    expect(salaryDeviationPoints(10).points).toBe(0)
    expect(salaryDeviationPoints(15).points).toBe(-3)
    expect(salaryDeviationPoints(20).points).toBe(-3)
    expect(salaryDeviationPoints(30).points).toBe(-7)
    expect(salaryDeviationPoints(35).points).toBe(-7)
    expect(salaryDeviationPoints(45).points).toBe(-12)
    expect(salaryDeviationPoints(50).points).toBe(-12)
    expect(salaryDeviationPoints(65).points).toBe(-18)
    expect(salaryDeviationPoints(70).points).toBe(-18)
    expect(salaryDeviationPoints(120).points).toBe(-25)
  })

  it('treats deviation as unsigned', () => {
    expect(salaryDeviationPoints(-40).points).toBe(salaryDeviationPoints(40).points)
  })

  it('scores nothing when the deviation is not comparable', () => {
    expect(salaryDeviationPoints(NaN).points).toBe(0)
    expect(deviationPercent(1000, 0)).toBeNaN()
    expect(deviationPercent(800, 1000)).toBeCloseTo(-20)
  })
})

describe('score assembly', () => {
  it('is exactly 100 plus the displayed points', () => {
    const signals = [{ points: 10 }, { points: -7 }, { points: -5 }, { points: 0 }]
    const result = computeVerificationScore(signals)
    expect(result.totalAdjustment).toBe(-2)
    expect(result.rawScore).toBe(98)
    expect(result.score).toBe(98)
    expect(result.clamped).toBe(false)
  })

  it('clamps into 0–100 and says so', () => {
    expect(computeVerificationScore([{ points: -200 }]).score).toBe(0)
    expect(computeVerificationScore([{ points: -200 }]).clamped).toBe(true)
    expect(computeVerificationScore([{ points: 200 }]).score).toBe(100)
    expect(computeVerificationScore([{ points: 200 }]).clamped).toBe(true)
  })

  it('scores an empty run as the starting score', () => {
    const result = computeVerificationScore([])
    expect(result.score).toBe(100)
    expect(result.riskLevel).toBe('LOW')
  })
})
