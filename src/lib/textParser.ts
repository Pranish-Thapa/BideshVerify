import type { Offer } from '../types'

// Text parser for extracting offer fields from pasted text.
// This is a simple, deterministic parser — NOT OCR.
// It extracts as many fields as it can from free-form text.

export interface ParsedOffer {
  offer: Offer
  confidence: Record<string, number>
}

const COUNTRY_KEYWORDS: Record<string, string[]> = {
  Qatar: ['qatar', 'doha'],
  UAE: ['uae', 'united arab emirates', 'dubai', 'abu dhabi', 'sharjah'],
  'Saudi Arabia': ['saudi', 'saudi arabia', 'riyadh', 'jeddah', 'dammam'],
  Malaysia: ['malaysia', 'kuala lumpur'],
  Japan: ['japan', 'tokyo', 'osaka'],
  Kuwait: ['kuwait'],
  Oman: ['oman', 'muscat'],
  Bahrain: ['bahrain'],
  'South Korea': ['south korea', 'korea', 'seoul'],
  Turkey: ['turkey', 'istanbul', 'ankara'],
  Israel: ['israel', 'tel aviv'],
  Jordan: ['jordan', 'amman'],
}

const CURRENCY_KEYWORDS: Record<string, string[]> = {
  QAR: ['qar', 'qatari riyal', 'riyal'],
  AED: ['aed', 'dirham', 'uae dirham'],
  SAR: ['sar', 'saudi riyal'],
  MYR: ['myr', 'ringgit'],
  JPY: ['jpy', 'yen'],
  KWD: ['kwd', 'kuwaiti dinar'],
  OMR: ['omr', 'omani rial'],
  BHD: ['bhd', 'bahraini dinar'],
  KRW: ['krw', 'won'],
  TRY: ['try', 'lira', 'turkish lira'],
  ILS: ['ils', 'shekel', 'israeli shekel'],
  JOD: ['jod', 'jordanian dinar'],
  NPR: ['npr', 'nepali rupee', 'rupees'],
}

const JOB_KEYWORDS: Record<string, string[]> = {
  'Security Guard': ['security guard', 'security', 'guard'],
  Driver: ['driver', 'driving'],
  'Construction Worker': ['construction', 'construction worker', 'labourer', 'laborer'],
  Electrician: ['electrician'],
  Plumber: ['plumber'],
  Welder: ['welder', 'welding'],
  Cleaner: ['cleaner', 'cleaning'],
  Cook: ['cook', 'chef'],
  Waiter: ['waiter', 'waitress', 'server'],
  Salesman: ['salesman', 'sales', 'salesperson'],
  'Factory Worker': ['factory', 'factory worker', 'production'],
  'Plantation Worker': ['plantation', 'plantation worker'],
  Caregiver: ['caregiver', 'care giver', 'caretaker'],
  'Fishery Worker': ['fishery', 'fishing'],
  'Agriculture Worker': ['agriculture', 'agricultural', 'farm'],
}

const AGENCY_KEYWORDS = [
  'manpower',
  'recruitment',
  'overseas',
  'agency',
  'recruiter',
  'consultancy',
  'pvt ltd',
  'pvt. ltd.',
  'services',
]

function extractCountry(text: string): { value: string; confidence: number } {
  const lower = text.toLowerCase()
  for (const [country, keywords] of Object.entries(COUNTRY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        return { value: country, confidence: 0.9 }
      }
    }
  }
  return { value: '', confidence: 0 }
}

function extractCurrency(text: string): { value: string; confidence: number } {
  const lower = text.toLowerCase()
  for (const [currency, keywords] of Object.entries(CURRENCY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        return { value: currency, confidence: 0.9 }
      }
    }
  }
  return { value: '', confidence: 0 }
}

function extractJob(text: string): { value: string; confidence: number } {
  const lower = text.toLowerCase()
  for (const [job, keywords] of Object.entries(JOB_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) {
        return { value: job, confidence: 0.85 }
      }
    }
  }
  return { value: '', confidence: 0 }
}

function extractSalary(text: string): { value: string; confidence: number } {
  // Look for patterns like "salary of 2500", "salary: 2500", "QAR 2500", "2500 per month"
  const patterns = [
    /salary[:\s]+([\d,]+)/i,
    /salary of\s+([\d,]+)/i,
    /monthly salary[:\s]+([\d,]+)/i,
    /([\d,]+)\s*(?:per month|monthly|\/month)/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return { value: match[1].replace(/,/g, ''), confidence: 0.8 }
    }
  }
  return { value: '', confidence: 0 }
}

function extractFee(text: string): { value: string; confidence: number } {
  const patterns = [
    /fee[:\s]+([\d,]+)/i,
    /recruitment fee[:\s]+([\d,]+)/i,
    /service charge[:\s]+([\d,]+)/i,
    /([\d,]+)\s*(?:npr|rs\.?|rupees)/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return { value: match[1].replace(/,/g, ''), confidence: 0.8 }
    }
  }
  return { value: '', confidence: 0 }
}

function extractAgency(text: string): { value: string; confidence: number } {
  // Look for lines containing agency keywords
  const lines = text.split('\n')
  for (const line of lines) {
    const lower = line.toLowerCase()
    if (AGENCY_KEYWORDS.some((kw) => lower.includes(kw))) {
      // Clean up the line
      const cleaned = line
        .replace(/^(agency|recruitment agency|manpower|company|recruiter)[:\s-]*/i, '')
        .replace(/[:\s-]+$/g, '')
        .trim()
      if (cleaned.length > 2) {
        return { value: cleaned, confidence: 0.7 }
      }
    }
  }
  return { value: '', confidence: 0 }
}

function extractEmployer(text: string): { value: string; confidence: number } {
  const patterns = [
    /employer[:\s]+([^\n]+)/i,
    /company[:\s]+([^\n]+)/i,
    /employer name[:\s]+([^\n]+)/i,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match && match[1].trim().length > 2) {
      return { value: match[1].trim(), confidence: 0.7 }
    }
  }
  return { value: '', confidence: 0 }
}

function extractDate(text: string): { value: string; confidence: number } {
  const patterns = [
    /date[:\s]+(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})/i,
    /offer date[:\s]+(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4})/i,
    /(\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2})/,
  ]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) {
      return { value: match[1], confidence: 0.7 }
    }
  }
  return { value: '', confidence: 0 }
}

export function parseOfferText(text: string): ParsedOffer {
  const country = extractCountry(text)
  const currency = extractCurrency(text)
  const job = extractJob(text)
  const salary = extractSalary(text)
  const fee = extractFee(text)
  const agency = extractAgency(text)
  const employer = extractEmployer(text)
  const offerDate = extractDate(text)

  const offer: Offer = {
    country: country.value,
    job: job.value,
    salary: salary.value,
    currency: currency.value,
    employer: employer.value,
    agency: agency.value,
    fee: fee.value,
    offerDate: offerDate.value,
    contractText: text,
  }

  return {
    offer,
    confidence: {
      country: country.confidence,
      job: job.confidence,
      salary: salary.confidence,
      currency: currency.confidence,
      employer: employer.confidence,
      agency: agency.confidence,
      fee: fee.confidence,
      offerDate: offerDate.confidence,
    },
  }
}