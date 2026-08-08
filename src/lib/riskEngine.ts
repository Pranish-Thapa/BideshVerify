import { RISK_BANDS } from './verification/scoring'
import type {
  Offer,
  RiskReport,
  RiskSignal,
  RiskLevel,
  DoFEVerificationResult,
  Agency,
  ContractRule,
  ReportSignal,
} from '../types'
import { findAgency } from '../data/agencies'
import { scanContract } from '../data/contractRules'
import { findReportSignals } from '../data/reportSignals'
import { analyzeSalary, type SalaryAnalysis } from './salaryEngine'

// Deterministic risk engine.
// This is a PURE function: it takes structured inputs and returns a score.
// It never touches Firebase, never parses documents, never calls APIs.
// Higher score = more genuine. Start at 100, subtract per signal.

const POINTS = {
  agency_not_found: 30,
  agency_not_active: 30,
  agency_multiple_matches: 10,
  salary_anomaly: 25,
  concerning_clause: 20,
  missing_info: 10,
  report_signal: 15,
} as const

const DOFE_SOURCE = 'Department of Foreign Employment (DoFE)' as const

export function getRiskLevel(score: number): RiskLevel {
  if (score >= RISK_BANDS.low) return 'GREEN'
  if (score >= RISK_BANDS.moderate) return 'AMBER'
  return 'RED'
}

export interface RiskEngineInput {
  offer: Offer
  dofeResult?: DoFEVerificationResult
}

export interface RiskEngineOutput {
  report: RiskReport
  agency?: Agency
  salaryAnalysis?: SalaryAnalysis
  contractFindings: ContractRule[]
  reportSignals: ReportSignal[]
}

export function runRiskEngine(input: RiskEngineInput): RiskEngineOutput {
  const { offer, dofeResult } = input
  const signals: RiskSignal[] = []
  const recommendations: string[] = []

  // 1. Agency verification — LIVE DoFE result takes precedence
  const agency = offer.agency ? findAgency(offer.agency) : undefined
  const dofe = dofeResult

  // Handle the 5 DoFE states
  if (dofe && dofe.isLive) {
    switch (dofe.status) {
      case 'ACTIVE': {
        // Positive signal — no deduction, but responsible wording
        recommendations.push(
          `Agency "${dofe.agency || offer.agency}" found with ACTIVE status in the DoFE Recruitment Agency portal. This confirms registration at the time of checking, not that the offer is genuine.`,
        )
        break
      }

      case 'FOUND_NOT_ACTIVE': {
        signals.push({
          type: 'agency_not_active',
          label: 'Agency found but NOT ACTIVE in DoFE records',
          points: POINTS.agency_not_active,
          what: `The agency was found in the DoFE Recruitment Agency portal, but its status is "${dofe.originalStatus || 'NOT ACTIVE'}".`,
          why: 'A non-active status is a significant warning signal. It may indicate a suspended, blocked, or expired licence.',
          verify:
            'Verify the agency and offer through official DoFE/FEPB channels before making any payment.',
          source: DOFE_SOURCE,
        })
        recommendations.push(
          `Agency "${dofe.agency || offer.agency}" is NOT ACTIVE in DoFE records (status: ${dofe.originalStatus || 'unknown'}). Verify through official channels before paying.`,
        )
        break
      }

      case 'NOT_FOUND': {
        signals.push({
          type: 'agency_not_found',
          label: 'Agency not found in DoFE Recruitment Agency search',
          points: POINTS.agency_not_found,
          what: 'The agency was not found in the DoFE Recruitment Agency portal search.',
          why: 'This does not by itself prove fraud. It means we could not confirm the agency is registered with DoFE.',
          verify:
            'Verify the agency details through official DoFE/FEPB channels.',
          source: DOFE_SOURCE,
        })
        recommendations.push(
          `Agency "${offer.agency}" was not found in the DoFE Recruitment Agency search. Verify the agency details through official channels.`,
        )
        break
      }

      case 'MULTIPLE_MATCHES': {
        signals.push({
          type: 'agency_multiple_matches',
          label: 'Multiple agencies with similar names found',
          points: POINTS.agency_multiple_matches,
          what: `The DoFE search returned ${dofe.matches?.length || 0} agencies with similar names. Please confirm which agency appears on your offer.`,
          why: 'Similar agency names need confirmation to avoid checking the wrong agency.',
          verify: 'Match the license/permission number on your offer to the DoFE record.',
          source: DOFE_SOURCE,
        })
        recommendations.push(
          'Confirm which of the matching agencies appears on your offer before relying on the verification result.',
        )
        break
      }

      case 'UNAVAILABLE': {
        // Do NOT falsely penalize as "not found" — mark live verification unavailable
        recommendations.push(
          'Live DoFE verification is temporarily unavailable. Your other verification checks can still continue.',
        )
        break
      }

      default:
        break
    }
  }

  // 2. Reference data fallback — ONLY when live DoFE verification was not attempted.
  //    Any live DoFE result (ACTIVE / FOUND_NOT_ACTIVE / NOT_FOUND /
  //    MULTIPLE_MATCHES / UNAVAILABLE) takes precedence and is handled above.
  //    In particular, UNAVAILABLE must NOT be treated as NOT_FOUND.
  const dofeAttempted = dofe?.isLive === true

  if (!dofeAttempted && !agency) {
    signals.push({
      type: 'agency_not_found',
      label: 'Agency not found in available data',
      points: POINTS.agency_not_found,
      what: 'The recruitment agency was not found in the available reference data.',
      why: 'This means we could not confirm the agency is licensed. It is a risk signal, not proof of fraud.',
      verify:
        'Verify the agency with the Department of Foreign Employment (DoFE) or Foreign Employment Promotion Board (FEPB).',
      // Never attribute this signal to DoFE — live DoFE was not involved.
      source: undefined,
    })
    recommendations.push('Verify the recruitment agency with DoFE/FEPB before paying.')
  } else if (!dofeAttempted && agency) {
    recommendations.push(
      `Agency "${agency.name}" found in reference data. Confirm its license status with DoFE.`,
    )
  }

  // 3. Salary analysis (Global Salary Engine)
  const salaryAnalysis = analyzeSalary({
    country: offer.country,
    jobTitle: offer.job,
    salary: offer.salary,
    currency: offer.currency,
    dofeSalary: dofeResult?.salary ? parseFloat(dofeResult.salary) : undefined,
  })

  if (salaryAnalysis.penalty > 0) {
    signals.push({
      type: 'salary_anomaly',
      label: 'Salary/reference anomaly',
      points: salaryAnalysis.penalty,
      what: salaryAnalysis.explanation,
      why: 'A salary significantly outside the expected range may indicate misleading information. This requires independent verification.',
      verify: salaryAnalysis.whatToVerify,
    })
    recommendations.push('Confirm the salary with reliable sources for this job and destination.')
  }

  // 4. Contract risk scanner
  const contractFindings = offer.contractText ? scanContract(offer.contractText) : []
  if (contractFindings.length > 0) {
    signals.push({
      type: 'concerning_clause',
      label: 'Potentially concerning clause detected',
      points: POINTS.concerning_clause,
      what: `The contract contains ${contractFindings.length} potentially concerning clause(s): ${contractFindings.map((c) => c.explanation).join(' ')}`,
      why: 'These clauses may indicate conditions that require careful review before payment.',
      verify: 'Review the contract conditions carefully and ask for clarification on any concerning terms.',
    })
    recommendations.push('Review the contract conditions carefully and ask for clarification.')
  }

  // 5. Offer completeness
  const missing: string[] = []
  if (!offer.employer) missing.push('employer')
  if (!offer.job) missing.push('job')
  if (!offer.salary) missing.push('salary')
  if (!offer.agency) missing.push('agency')
  if (!offer.fee) missing.push('recruitment fee')
  if (!offer.offerDate) missing.push('offer date')

  if (missing.length > 0) {
    signals.push({
      type: 'missing_info',
      label: 'Important information missing',
      points: POINTS.missing_info,
      what: `The following important information is missing: ${missing.join(', ')}.`,
      why: 'Missing information makes it harder to verify the offer and may indicate an incomplete or misleading offer.',
      verify: 'Ask the agency to provide the missing information in writing.',
    })
    recommendations.push(`Ask the agency to provide the missing information: ${missing.join(', ')}.`)
  }

  // 6. Report/community signals
  const reportSignals = offer.agency ? findReportSignals(offer.agency) : []
  if (reportSignals.length > 0) {
    signals.push({
      type: 'report_signal',
      label: 'Available report signal',
      points: POINTS.report_signal,
      what: `There are ${reportSignals.length} reported signal(s) associated with this agency: ${reportSignals.map((r) => r.category).join(', ')}.`,
      why: 'These are reported signals, not proven facts. They indicate the agency should be verified carefully.',
      verify: 'Investigate the reported signals and verify the agency independently.',
    })
    recommendations.push('Investigate the reported signals associated with this agency.')
  }

  // Calculate score
  let score = 100
  for (const signal of signals) {
    score -= signal.points
  }
  score = Math.max(0, Math.min(100, score))

  const riskLevel = getRiskLevel(score)

  // Add responsible positioning note
  recommendations.push('This result identifies risk signals and does not prove fraud.')

  const report: RiskReport = {
    reportId: `report-${Date.now()}`,
    offerId: offer.offerId || `offer-${Date.now()}`,
    score,
    riskLevel,
    signals,
    recommendations,
    dofeResult,
    createdAt: new Date().toISOString(),
  }

  return { report, agency, salaryAnalysis, contractFindings, reportSignals }
}