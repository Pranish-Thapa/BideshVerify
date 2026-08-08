// Community feedback tests.
//
// A single in-memory Map stands in for the shared Firestore backend. Because
// every call goes through that one store, "Device A submits → Device B reads"
// is a real assertion about shared server-side state, not about any browser
// storage on one machine.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, beforeEach, vi } from 'vitest'

const backend = vi.hoisted(() => ({
  /** collection name -> documents. This is the "server". */
  store: new Map<string, { id: string; data: Record<string, unknown> }[]>(),
  configured: true,
  failReads: false,
  failWrites: false,
  nextId: 0,
  reset() {
    this.store = new Map()
    this.configured = true
    this.failReads = false
    this.failWrites = false
    this.nextId = 0
  },
}))

vi.mock('../firebase', () => ({
  get isFirebaseConfigured() {
    return backend.configured
  },
  get db() {
    return backend.configured ? ({ __fake: true } as unknown) : null
  },
}))

vi.mock('firebase/firestore', () => {
  type Constraint = { field: string; value: unknown }
  const docsIn = (name: string) => {
    if (!backend.store.has(name)) backend.store.set(name, [])
    return backend.store.get(name)!
  }
  return {
    collection: (_db: unknown, name: string) => ({ name }),
    where: (field: string, _op: string, value: unknown): Constraint => ({
      field,
      value,
    }),
    limit: (n: number) => ({ __limit: n }),
    query: (coll: { name: string }, ...rest: unknown[]) => ({
      coll,
      constraints: rest.filter((r): r is Constraint =>
        Boolean(r && typeof r === 'object' && 'field' in (r as object)),
      ),
    }),
    getDocs: async (q: { coll: { name: string }; constraints: Constraint[] }) => {
      if (backend.failReads) throw new Error('firestore unavailable')
      const matches = docsIn(q.coll.name).filter((doc) =>
        q.constraints.every((c) => doc.data[c.field] === c.value),
      )
      return { docs: matches.map((d) => ({ id: d.id, data: () => d.data })) }
    },
    addDoc: async (coll: { name: string }, data: Record<string, unknown>) => {
      if (backend.failWrites) throw new Error('permission denied')
      const id = `doc-${++backend.nextId}`
      docsIn(coll.name).push({ id, data: { ...data } })
      return { id }
    },
  }
})

const {
  getCommunityReports,
  submitCommunityReport,
  flagCommunityReport,
  relativeTime,
  toCommunityDocument,
  ANONYMOUS_AUTHOR,
  COMMUNITY_REPORTS_COLLECTION,
  COMMUNITY_FLAGS_COLLECTION,
  MAX_COMMENT_LENGTH,
} = await import('./communityReports')

const storedReports = () =>
  backend.store.get(COMMUNITY_REPORTS_COLLECTION) ?? []

const submit = (agencyDisplayName: string, comment: string) =>
  submitCommunityReport({
    agencyDisplayName,
    experience: 'negative',
    category: 'Salary',
    comment,
  })

const okReports = async (agency: string) => {
  const result = await getCommunityReports(agency)
  if (result.state !== 'ok') throw new Error(`expected ok, got ${result.state}`)
  return result.reports
}

beforeEach(() => {
  backend.reset()
})

describe('submitting feedback', () => {
  it('stores the report and returns it', async () => {
    const result = await submit(
      'ABC Overseas Pvt. Ltd.',
      'The salary I was promised was different from the final offer.',
    )
    expect(result.ok).toBe(true)
    expect(storedReports()).toHaveLength(1)
  })

  it('rejects an empty comment without writing anything', async () => {
    const result = await submit('ABC Overseas Pvt. Ltd.', '   ')
    expect(result).toMatchObject({ ok: false, code: 'validation' })
    expect(storedReports()).toHaveLength(0)
  })

  it('rejects a comment over the length limit', async () => {
    const result = await submit('ABC Overseas', 'x'.repeat(MAX_COMMENT_LENGTH + 1))
    expect(result).toMatchObject({ ok: false, code: 'validation' })
    expect(storedReports()).toHaveLength(0)
  })

  it('rejects an offer with no usable agency name', async () => {
    const result = await submit('   ', 'They took my money.')
    expect(result).toMatchObject({ ok: false, code: 'validation' })
  })
})

describe('retrieving feedback', () => {
  it('returns the reports for that agency, newest first', async () => {
    const agency = 'ABC Overseas Pvt. Ltd.'
    backend.store.set(COMMUNITY_REPORTS_COLLECTION, [
      {
        id: 'a',
        data: {
          ...toCommunityDocument(
            { agencyDisplayName: agency, experience: 'neutral', comment: 'older' },
            'abc overseas pvt ltd',
            '2024-01-01T00:00:00.000Z',
          ),
        },
      },
      {
        id: 'b',
        data: {
          ...toCommunityDocument(
            { agencyDisplayName: agency, experience: 'negative', comment: 'newer' },
            'abc overseas pvt ltd',
            '2024-06-01T00:00:00.000Z',
          ),
        },
      },
    ])
    const reports = await okReports(agency)
    expect(reports.map((r) => r.comment)).toEqual(['newer', 'older'])
  })

  it('never returns reports that are not published', async () => {
    await submit('ABC Overseas Pvt. Ltd.', 'Published and visible.')
    storedReports().push({
      id: 'hidden-1',
      data: {
        agencyKey: 'abc overseas pvt ltd',
        agencyDisplayName: 'ABC Overseas Pvt. Ltd.',
        experience: 'negative',
        comment: 'Hidden by a moderator.',
        createdAt: '2030-01-01T00:00:00.000Z',
        status: 'hidden',
      },
    })
    const reports = await okReports('ABC Overseas Pvt. Ltd.')
    expect(reports).toHaveLength(1)
    expect(reports[0].comment).toBe('Published and visible.')
  })
})

describe('agency matching uses the shared normalizer', () => {
  it('matches the same agency written with different capitalization', async () => {
    await submit('ABC Overseas Pvt. Ltd.', 'Salary was lower than promised.')
    const reports = await okReports('ABC OVERSEAS PVT LTD')
    expect(reports).toHaveLength(1)
  })

  it('matches the same agency written with different punctuation', async () => {
    await submit('ABC Overseas Pvt. Ltd.', 'Contract was changed on arrival.')
    for (const variant of [
      'ABC Overseas Pvt.Ltd',
      'ABC  Overseas   Pvt Ltd.',
      'ABC Overseas Private Limited',
    ]) {
      expect(await okReports(variant)).toHaveLength(1)
    }
  })

  it('keeps different agencies completely separate', async () => {
    await submit('ABC Overseas Pvt. Ltd.', 'Bad experience with ABC.')
    await submit('XYZ Manpower Pvt. Ltd.', 'Good experience with XYZ.')

    const abc = await okReports('ABC Overseas Pvt. Ltd.')
    const xyz = await okReports('XYZ Manpower Pvt. Ltd.')

    expect(abc).toHaveLength(1)
    expect(abc[0].comment).toBe('Bad experience with ABC.')
    expect(xyz).toHaveLength(1)
    expect(xyz[0].comment).toBe('Good experience with XYZ.')
    expect(await okReports('Unrelated Overseas Pvt. Ltd.')).toHaveLength(0)
  })
})

describe('anonymity', () => {
  it('writes only the anonymous fields — no identity ever reaches Firestore', async () => {
    await submit('ABC Overseas Pvt. Ltd.', 'They asked for an extra fee.')
    const stored = storedReports()[0].data
    expect(Object.keys(stored).sort()).toEqual([
      'agencyDisplayName',
      'agencyKey',
      'category',
      'comment',
      'createdAt',
      'experience',
      'status',
    ])
    for (const forbidden of ['name', 'email', 'phone', 'profile', 'uid', 'userId']) {
      expect(stored).not.toHaveProperty(forbidden)
    }
  })

  it('publishes every report under the same anonymous author label', () => {
    expect(ANONYMOUS_AUTHOR).toBe('Anonymous worker')
  })

  it('omits the category entirely when none is chosen', () => {
    const doc = toCommunityDocument(
      { agencyDisplayName: 'ABC Overseas', experience: 'neutral', comment: 'ok' },
      'abc overseas',
    )
    expect(doc).not.toHaveProperty('category')
    expect(doc.status).toBe('published')
  })
})

describe('empty state', () => {
  it('reports an empty list rather than an error when nobody has posted', async () => {
    const result = await getCommunityReports('Brand New Overseas Pvt. Ltd.')
    expect(result).toEqual({ state: 'ok', reports: [] })
  })

  it('returns an empty list for a blank agency name', async () => {
    expect(await getCommunityReports('')).toEqual({ state: 'ok', reports: [] })
  })
})

describe('failure handling is honest', () => {
  it('surfaces a Firestore read failure instead of pretending there is no feedback', async () => {
    await submit('ABC Overseas Pvt. Ltd.', 'Something happened.')
    backend.failReads = true
    const result = await getCommunityReports('ABC Overseas Pvt. Ltd.')
    expect(result.state).toBe('error')
  })

  it('reports a submission failure instead of claiming success', async () => {
    backend.failWrites = true
    const result = await submit('ABC Overseas Pvt. Ltd.', 'This should not save.')
    expect(result).toMatchObject({ ok: false, code: 'error' })
    expect(storedReports()).toHaveLength(0)
  })

  it('says Firebase is unconfigured and stores nothing', async () => {
    backend.configured = false
    const read = await getCommunityReports('ABC Overseas Pvt. Ltd.')
    expect(read.state).toBe('unconfigured')

    const write = await submit('ABC Overseas Pvt. Ltd.', 'Nowhere to save this.')
    expect(write).toMatchObject({ ok: false, code: 'unconfigured' })
    expect(storedReports()).toHaveLength(0)
  })
})

describe('cross-device sharing', () => {
  it('lets a second device read feedback submitted on the first', async () => {
    // Device A — worker submits after being cheated.
    const deviceA = await submit(
      'ABC Overseas Pvt. Ltd.',
      'The salary I was promised was different from the final offer.',
    )
    expect(deviceA.ok).toBe(true)

    // The only place the report now exists is the shared backend.
    expect(storedReports()).toHaveLength(1)

    // Device B — a different user verifies the same agency later, typing the
    // name slightly differently. It reads from the same shared collection.
    const deviceB = await okReports('ABC OVERSEAS PVT. LTD')
    expect(deviceB).toHaveLength(1)
    expect(deviceB[0].comment).toBe(
      'The salary I was promised was different from the final offer.',
    )

    // Device B verifying a different agency must not see it.
    expect(await okReports('XYZ Manpower Pvt. Ltd.')).toHaveLength(0)
  })

  it('uses no browser storage as a database', () => {
    const source = readFileSync(
      fileURLToPath(new URL('./communityReports.ts', import.meta.url)),
      'utf8',
    )
    // Strip comments first: the file *mentions* localStorage only to explain
    // why it is never used.
    const code = source
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '')
    expect(code).not.toMatch(/localStorage|sessionStorage|indexedDB/i)
  })
})

describe('moderation', () => {
  it('records a flag in its own collection without hiding the report', async () => {
    await submit('ABC Overseas Pvt. Ltd.', 'Rude staff at the office.')
    const reportId = storedReports()[0].id

    const flag = await flagCommunityReport(reportId, 'abusive')
    expect(flag.ok).toBe(true)
    expect(backend.store.get(COMMUNITY_FLAGS_COLLECTION)).toHaveLength(1)

    // A user report is a request for review, not a verdict.
    expect(await okReports('ABC Overseas Pvt. Ltd.')).toHaveLength(1)
  })

  it('refuses to flag when Firebase is unconfigured', async () => {
    backend.configured = false
    const flag = await flagCommunityReport('doc-1')
    expect(flag.ok).toBe(false)
  })
})

describe('relativeTime', () => {
  it('describes an age in plain language', () => {
    const now = Date.parse('2024-06-10T00:00:00.000Z')
    expect(relativeTime('2024-06-08T00:00:00.000Z', now)).toBe('2 days ago')
    expect(relativeTime('2024-06-09T23:00:00.000Z', now)).toBe('1 hour ago')
    expect(relativeTime('2024-06-09T23:59:50.000Z', now)).toBe('just now')
    expect(relativeTime('not-a-date', now)).toBe('recently')
  })
})
