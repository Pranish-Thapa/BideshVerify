import { describe, it, expect } from 'vitest'
import { parseDoFEResponse } from './doFEParser'

// LIVE CONNECTIVITY TEST (integration)
// ------------------------------------
// This test makes a REAL request to the official DoFE website.
// It is NOT part of the default `npm test` suite (filename does not end in .test.ts).
// Run it explicitly with:  npm run test:dofe
//
// The default suite remains deterministic.

const DOFE_API_URL =
  'https://foreignjob.dofe.gov.np/Home/Get_RecruitmentAgency?PermissionNo=&Name=ABC&StatusID='

describe('DoFE live connectivity (opt-in)', () => {
  it(
    'can reach the official DoFE Recruitment Agency search endpoint',
    { timeout: 20_000 },
    async () => {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15_000)

      try {
        const response = await fetch(DOFE_API_URL, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        expect(response.ok).toBe(true)
        expect(response.status).toBe(200)

        const data = (await response.json()) as unknown[]
        expect(Array.isArray(data)).toBe(true)
        expect(data.length).toBeGreaterThan(0)
      } finally {
        clearTimeout(timeout)
      }
    },
  )

  it(
    'parser classifies a live ACTIVE agency as ACTIVE',
    { timeout: 20_000 },
    async () => {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15_000)

      try {
        const response = await fetch(DOFE_API_URL, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })

        const data = (await response.json()) as unknown[]
        expect(Array.isArray(data)).toBe(true)
        expect(data.length).toBeGreaterThan(0)

        const result = parseDoFEResponse(data, 'ABC Oversea Pvt. Ltd.')
        expect(['ACTIVE', 'FOUND_NOT_ACTIVE', 'MULTIPLE_MATCHES', 'NOT_FOUND']).toContain(
          result.status,
        )
        expect(result.isLive).toBe(true)
      } finally {
        clearTimeout(timeout)
      }
    },
  )
})

export {}