import type { ContractRule } from '../types'

// Deterministic contract rules for detecting potentially concerning clauses.
// These are illustrative prototype rules, not legal determinations.
// A detected clause is a warning signal requiring verification, never a fraud declaration.

export const contractRules: ContractRule[] = [
  // Passport / document retention
  { ruleId: 'passport_retention', pattern: 'passport', explanation: 'The contract mentions passport retention or holding.', severity: 'high' },
  { ruleId: 'keep_passport', pattern: 'keep passport', explanation: 'The contract mentions keeping your passport.', severity: 'high' },
  { ruleId: 'company_hold', pattern: 'company will hold', explanation: 'The contract mentions the company holding documents.', severity: 'high' },
  { ruleId: 'documents_retained', pattern: 'documents will be retained', explanation: 'The contract mentions retaining your documents.', severity: 'high' },

  // Overtime / pay
  { ruleId: 'no_overtime', pattern: 'no overtime', explanation: 'The contract mentions no overtime pay.', severity: 'warning' },
  { ruleId: 'without_overtime', pattern: 'without overtime', explanation: 'The contract mentions working without overtime pay.', severity: 'warning' },
  { ruleId: 'unpaid_overtime', pattern: 'unpaid overtime', explanation: 'The contract mentions unpaid overtime.', severity: 'high' },

  // Deductions
  { ruleId: 'unclear_deductions', pattern: 'deduction', explanation: 'The contract mentions deductions without clear explanation.', severity: 'warning' },
  { ruleId: 'deduct', pattern: 'deduct', explanation: 'The contract mentions deductions without clear explanation.', severity: 'warning' },

  // Unclear salary
  { ruleId: 'salary_decided', pattern: 'salary will be decided', explanation: 'The contract does not state a clear salary.', severity: 'high' },
  { ruleId: 'salary_determined', pattern: 'salary to be determined', explanation: 'The contract does not state a clear salary.', severity: 'high' },
  { ruleId: 'salary_depends', pattern: 'salary depends', explanation: 'The contract does not state a clear salary.', severity: 'high' },

  // No written contract
  { ruleId: 'no_contract', pattern: 'no contract', explanation: 'The contract mentions there is no written contract.', severity: 'high' },
  { ruleId: 'verbal_only', pattern: 'verbal', explanation: 'The contract mentions verbal agreement only.', severity: 'high' },

  // Payment pressure
  { ruleId: 'pay_immediately', pattern: 'pay immediately', explanation: 'The offer pressures immediate payment.', severity: 'high' },
  { ruleId: 'urgent', pattern: 'urgent', explanation: 'The offer pressures urgent payment or decision.', severity: 'warning' },
  { ruleId: 'limited_seats', pattern: 'limited seats', explanation: 'The offer pressures a quick decision with limited seats.', severity: 'warning' },
  { ruleId: 'last_chance', pattern: 'last chance', explanation: 'The offer pressures a quick decision with a last-chance message.', severity: 'warning' },

  // Payment method red flags
  { ruleId: 'personal_account', pattern: 'personal account', explanation: 'The offer asks for payment to a personal account.', severity: 'high' },
  { ruleId: 'cash_only', pattern: 'cash only', explanation: 'The offer asks for payment in cash only.', severity: 'high' },

  // Working hours
  { ruleId: 'hours_12', pattern: '12 hours', explanation: 'The contract mentions 12-hour working days.', severity: 'warning' },
  { ruleId: 'hours_14', pattern: '14 hours', explanation: 'The contract mentions 14-hour working days.', severity: 'high' },
  { ruleId: 'hours_16', pattern: '16 hours', explanation: 'The contract mentions 16-hour working days.', severity: 'high' },

  // Rest / leave
  { ruleId: 'no_rest', pattern: 'no rest', explanation: 'The contract mentions no rest days.', severity: 'warning' },
  { ruleId: 'no_weekly_off', pattern: 'no weekly off', explanation: 'The contract mentions no weekly day off.', severity: 'warning' },
  { ruleId: 'no_leave', pattern: 'no leave', explanation: 'The contract mentions no leave or vacation.', severity: 'warning' },
  { ruleId: 'no_holiday', pattern: 'no holiday', explanation: 'The contract mentions no holidays.', severity: 'warning' },

  // Rights restrictions
  { ruleId: 'no_complaint', pattern: 'no complaint', explanation: 'The contract mentions not being allowed to complain.', severity: 'high' },
  { ruleId: 'no_contact', pattern: 'no contact', explanation: 'The contract mentions restrictions on contacting family.', severity: 'high' },
  { ruleId: 'no_termination', pattern: 'no termination', explanation: 'The contract mentions no right to terminate employment.', severity: 'warning' },
  { ruleId: 'no_resign', pattern: 'no resign', explanation: 'The contract mentions no right to resign.', severity: 'warning' },
  { ruleId: 'no_notice', pattern: 'no notice', explanation: 'The contract mentions no notice period.', severity: 'warning' },

  // Transfer / relocation
  { ruleId: 'work_anywhere', pattern: 'work anywhere', explanation: 'The contract mentions working anywhere the company decides.', severity: 'warning' },
  { ruleId: 'transfer', pattern: 'transfer', explanation: 'The contract mentions transfer to other employers or locations.', severity: 'warning' },

  // Bond / penalty
  { ruleId: 'bond', pattern: 'bond', explanation: 'The contract mentions a bond or penalty for leaving early.', severity: 'warning' },
  { ruleId: 'penalty', pattern: 'penalty', explanation: 'The contract mentions penalties without clear explanation.', severity: 'warning' },
  { ruleId: 'fine', pattern: 'fine', explanation: 'The contract mentions fines without clear explanation.', severity: 'warning' },

  // Overpromises
  { ruleId: 'guaranteed_visa', pattern: 'guaranteed visa', explanation: 'The offer claims a guaranteed visa, which requires verification.', severity: 'warning' },
  { ruleId: 'guaranteed_job', pattern: 'guaranteed job', explanation: 'The offer claims a guaranteed job, which requires verification.', severity: 'warning' },
  { ruleId: 'no_interview', pattern: 'no interview', explanation: 'The offer mentions no interview required.', severity: 'warning' },
  { ruleId: 'no_documents', pattern: 'no documents', explanation: 'The offer mentions no documents required.', severity: 'warning' },
  { ruleId: 'free_visa', pattern: 'free visa', explanation: 'The offer mentions a free visa, which requires verification.', severity: 'warning' },
  { ruleId: 'free_ticket', pattern: 'free ticket', explanation: 'The offer mentions a free ticket, which requires verification.', severity: 'warning' },
  { ruleId: 'no_fee', pattern: 'no fee', explanation: 'The offer mentions no recruitment fee, which requires verification.', severity: 'warning' },

  // Missing employer / job info
  { ruleId: 'missing_employer', pattern: 'employer', explanation: 'The contract does not clearly identify the employer.', severity: 'warning' },
  { ruleId: 'missing_job', pattern: 'job', explanation: 'The contract does not clearly describe the job duties.', severity: 'warning' },
  { ruleId: 'no_company_info', pattern: 'company info', explanation: 'The offer does not provide clear company information.', severity: 'warning' },
  { ruleId: 'no_address', pattern: 'address', explanation: 'The offer does not provide a clear company address.', severity: 'warning' },
  { ruleId: 'no_phone', pattern: 'phone', explanation: 'The offer does not provide a clear contact phone number.', severity: 'warning' },
  { ruleId: 'no_email', pattern: 'email', explanation: 'The offer does not provide a clear contact email.', severity: 'warning' },
  { ruleId: 'no_website', pattern: 'website', explanation: 'The offer does not provide a company website.', severity: 'warning' },

  // Missing license / permit
  { ruleId: 'no_registration', pattern: 'registration', explanation: 'The offer does not mention agency registration details.', severity: 'warning' },
  { ruleId: 'no_license', pattern: 'license', explanation: 'The offer does not mention agency license details.', severity: 'warning' },
  { ruleId: 'no_permit', pattern: 'permit', explanation: 'The offer does not mention a work permit or pre-permission number.', severity: 'warning' },
  { ruleId: 'no_lot', pattern: 'lot', explanation: 'The offer does not mention a lot or pre-permission number.', severity: 'warning' },

  // Missing documentation
  { ruleId: 'no_contract_copy', pattern: 'contract copy', explanation: 'The offer does not mention providing a contract copy.', severity: 'warning' },
  { ruleId: 'no_receipt', pattern: 'receipt', explanation: 'The offer does not mention providing a payment receipt.', severity: 'warning' },
  { ruleId: 'no_invoice', pattern: 'invoice', explanation: 'The offer does not mention providing an invoice.', severity: 'warning' },
  { ruleId: 'no_bank_account', pattern: 'bank account', explanation: 'The offer does not mention a company bank account.', severity: 'warning' },

  // Missing worker protections
  { ruleId: 'no_insurance', pattern: 'no insurance', explanation: 'The contract mentions no insurance coverage.', severity: 'warning' },
  { ruleId: 'no_medical', pattern: 'no medical', explanation: 'The contract mentions no medical insurance or care.', severity: 'warning' },
  { ruleId: 'no_safety', pattern: 'no safety', explanation: 'The contract mentions no safety equipment or measures.', severity: 'warning' },
  { ruleId: 'no_orientation', pattern: 'orientation', explanation: 'The offer does not mention pre-departure orientation.', severity: 'warning' },
  { ruleId: 'no_embassy', pattern: 'embassy', explanation: 'The offer does not mention embassy registration.', severity: 'warning' },
  { ruleId: 'no_consulate', pattern: 'consulate', explanation: 'The offer does not mention consulate registration.', severity: 'warning' },
]

// Helper to scan contract text for concerning clauses
export function scanContract(text: string): ContractRule[] {
  const lower = text.toLowerCase()
  const found: ContractRule[] = []
  const seen = new Set<string>()

  for (const rule of contractRules) {
    if (seen.has(rule.ruleId)) continue
    if (lower.includes(rule.pattern.toLowerCase())) {
      found.push(rule)
      seen.add(rule.ruleId)
    }
  }

  return found
}