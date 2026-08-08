import { describe, it, expect } from 'vitest'
import { parseDoFEResponse, normalizeDoFEStatus } from './doFEParser'
import type { RawDoFEAgency } from './doFEParser'

// Test fixtures based on CAPTURED/SANITIZED DoFE API responses.
// These are NOT dependent on live DoFE availability.

const activeAgency: RawDoFEAgency = {
  id: 439,
  name: 'ABC OVERSEAS PVT. LTD.',
  permissionNo: '509/061/62',
  district: 'Kathmandu',
  address: 'Sinamangal-9,SHAMBHUMARG, Kathmandu,BAGMATI',
  telephone: '977-1-4478783',
  statusName: 'Active',
  website: 'http://www.abcoverseas.com',
  email: 'abcoverseas@gmail.com',
}

const inactiveAgency: RawDoFEAgency = {
  id: 4189,
  name: 'ABC HR PVT. LTD.',
  permissionNo: '1176/073/74',
  district: 'Lalitpur',
  address: 'lalitpurn.p.-9,EKANTAKUNA, Lalitpur,BAGMATI',
  telephone: '015535263',
  statusName: 'Deactivated By System (Renewal Expired)',
  website: 'http://www.abchr.org',
  email: 'abchrnepal@gmail.com',
}

const blockedAgency: RawDoFEAgency = {
  id: 999,
  name: 'XYZ MANPOWER PVT. LTD.',
  permissionNo: '123/060/61',
  district: 'Kathmandu',
  statusName: 'Blocked',
}

const suspendedAgency: RawDoFEAgency = {
  id: 1000,
  name: 'TEST SUSPENDED PVT. LTD.',
  permissionNo: '456/060/61',
  district: 'Lalitpur',
  statusName: 'Suspended',
}

const matchesArray: RawDoFEAgency[] = [activeAgency, inactiveAgency]

describe('parseDoFEResponse', () => {
  describe('ACTIVE result', () => {
    it('classifies a single active agency as ACTIVE', () => {
      const result = parseDoFEResponse([activeAgency], 'ABC Overseas Pvt. Ltd.')
      expect(result.status).toBe('ACTIVE')
      expect(result.agency).toBe('ABC OVERSEAS PVT. LTD.')
      expect(result.licenseNumber).toBe('509/061/62')
      expect(result.originalStatus).toBe('Active')
      expect(result.isLive).toBe(true)
      expect(result.source).toBe('Department of Foreign Employment (DoFE)')
      expect(result.status).not.toBe('reference_only')
    })

    it('matches agencies regardless of name formatting', () => {
      const result = parseDoFEResponse(
        [activeAgency],
        'ABC Overseas Private Limited',
      )
      expect(result.status).toBe('ACTIVE')
    })

    it('matches case-insensitive and punctuation-free names', () => {
      const result = parseDoFEResponse([activeAgency], 'abc overseas pvt ltd')
      expect(result.status).toBe('ACTIVE')
    })
  })

  describe('FOUND_NOT_ACTIVE results', () => {
    it('classifies a deactivated agency as FOUND_NOT_ACTIVE', () => {
      const result = parseDoFEResponse([inactiveAgency], 'ABC HR Pvt. Ltd.')
      expect(result.status).toBe('FOUND_NOT_ACTIVE')
      expect(result.originalStatus).toBe('Deactivated By System (Renewal Expired)')
    })

    it('classifies a blocked agency as FOUND_NOT_ACTIVE', () => {
      const result = parseDoFEResponse([blockedAgency], 'XYZ Manpower Pvt. Ltd.')
      expect(result.status).toBe('FOUND_NOT_ACTIVE')
      expect(result.originalStatus).toBe('Blocked')
    })

    it('classifies a suspended agency as FOUND_NOT_ACTIVE', () => {
      const result = parseDoFEResponse([suspendedAgency], 'Test Suspended Pvt. Ltd.')
      expect(result.status).toBe('FOUND_NOT_ACTIVE')
      expect(result.originalStatus).toBe('Suspended')
    })
  })

  describe('NOT_FOUND result', () => {
    it('classifies an empty array as NOT_FOUND', () => {
      const result = parseDoFEResponse([], 'Nonexistent Agency Ltd.')
      expect(result.status).toBe('NOT_FOUND')
      expect(result.error).toBeUndefined()
    })

    it('classifies unmatched results as NOT_FOUND', () => {
      const result = parseDoFEResponse(
        [activeAgency],
        'Completely Different Agency',
      )
      expect(result.status).toBe('NOT_FOUND')
    })
  })

  describe('MULTIPLE_MATCHES result', () => {
    it('classifies multiple similar agencies as MULTIPLE_MATCHES', () => {
      const result = parseDoFEResponse(matchesArray, 'ABC Overseas Pvt. Ltd.')
      expect(result.status).toBe('MULTIPLE_MATCHES')
      expect(result.matches).toBeDefined()
      expect(result.matches!.length).toBeGreaterThanOrEqual(2)
    })

    it('returns the possible matches with details', () => {
      const result = parseDoFEResponse(matchesArray, 'ABC Pvt. Ltd.')
      expect(result.status).toBe('MULTIPLE_MATCHES')
      if (result.matches) {
        expect(result.matches[0]).toHaveProperty('name')
        expect(result.matches[0]).toHaveProperty('permissionNo')
        expect(result.matches[0]).toHaveProperty('statusName')
      }
    })
  })

  describe('UNAVAILABLE result', () => {
    it('classifies invalid JSON structure as UNAVAILABLE', () => {
      const result = parseDoFEResponse({ error: 'something' }, 'Test Agency')
      expect(result.status).toBe('UNAVAILABLE')
      expect(result.error).toBeTruthy()
    })

    it('classifies null as UNAVAILABLE', () => {
      const result = parseDoFEResponse(null, 'Test Agency')
      expect(result.status).toBe('UNAVAILABLE')
    })

    it('classifies a string as UNAVAILABLE', () => {
      const result = parseDoFEResponse('not json', 'Test Agency')
      expect(result.status).toBe('UNAVAILABLE')
    })
  })

  describe('never claims live in reference mode', () => {
    it('always flags results as live from the parser', () => {
      const result = parseDoFEResponse([activeAgency], 'ABC Overseas Pvt. Ltd.')
      expect(result.isLive).toBe(true)
      expect(result.source).not.toBe('Demo/reference verification')
    })
  })
})

describe('normalizeDoFEStatus', () => {
  it('maps Active to ACTIVE', () => {
    expect(normalizeDoFEStatus('Active')).toBe('ACTIVE')
  })

  it('maps non-active statuses to FOUND_NOT_ACTIVE', () => {
    expect(normalizeDoFEStatus('Inactive')).toBe('FOUND_NOT_ACTIVE')
    expect(normalizeDoFEStatus('Blocked')).toBe('FOUND_NOT_ACTIVE')
    expect(normalizeDoFEStatus('Suspended')).toBe('FOUND_NOT_ACTIVE')
    expect(normalizeDoFEStatus('PrePermissionBlocked')).toBe('FOUND_NOT_ACTIVE')
    expect(normalizeDoFEStatus('FinalApprovalBlocked')).toBe('FOUND_NOT_ACTIVE')
    expect(normalizeDoFEStatus('Deactivated By System (Renewal Expired)')).toBe(
      'FOUND_NOT_ACTIVE',
    )
  })
})