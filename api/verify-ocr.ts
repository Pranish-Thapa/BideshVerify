// Serverless adapter for the Office of the Company Registrar (OCR) Nepal.
//
// Source: https://application.ocr.gov.np/faces/CompanyDetails.jsp
//
// This page is a public JSF (JavaServer Faces 1.2 / RichFaces) form with NO
// CAPTCHA and NO authentication. To query it we do exactly what a browser
// does:
//
//   1. GET the page      -> receive JSESSIONID + javax.faces.ViewState
//   2. POST the form     -> to the form's OWN action URL, which carries the
//                           session as ";jsessionid=..." in the path, with
//                           registrationNumber + ViewState (+ cookie if any)
//   3. Parse the results table that JSF renders back into the same page
//
// Verified against the live site: the form posts to
//   /faces/CompanyDetails.jsp;jsessionid=<id>
// and renders <table id="...:companyDetails"> with <tbody id="...:tb"> when
// there is at least one match. When there is no match the whole results table
// is absent and the plain search form is returned.
//
// Posting to /faces/CompanyDetails.jsp WITHOUT the jsessionid path segment
// loses the JSF view, so the server answers with the empty form — which would
// look identical to "no company found". That is why the action URL is used.
//
// No security control is bypassed. We only replay the ordinary public form
// submission and parse the publicly rendered HTML response.
//
// Honest states:
//   LIVE        -> official source returned one or more company records
//   NOT_FOUND   -> official source rendered the page with an empty result set
//   UNAVAILABLE -> network failure, timeout, TLS failure, or the form
//                  structure changed so we cannot trust the parse

import https from 'https'

const OCR_HOST = 'application.ocr.gov.np'
const OCR_PATH = '/faces/CompanyDetails.jsp'
const OCR_URL = `https://${OCR_HOST}${OCR_PATH}`
const TIMEOUT_MS = 15000

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

export type OcrState = 'LIVE' | 'NOT_FOUND' | 'UNAVAILABLE'

export interface OcrCompany {
  serialNumber?: string
  nepaliName?: string
  englishName?: string
  registrationNumber?: string
  registrationDate?: string
  companyType?: string
  address?: string
  lastCommunication?: string
}

export interface OcrResult {
  state: OcrState
  source: string
  sourceUrl: string
  checkedAt: string
  registrationNumber?: string
  companies?: OcrCompany[]
  matchCount?: number
  message?: string
  errorCode?: string
}

interface RawResponse {
  status: number
  body: string
  headers: Record<string, string | string[] | undefined>
}

/** Minimal promisified HTTPS request with an enforced timeout. */
function request(
  options: https.RequestOptions,
  body?: string,
): Promise<RawResponse> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        ...options,
        // The OCR server presents an incomplete certificate chain. We are only
        // reading public, non-sensitive company records and send no credentials,
        // so we accept the chain rather than failing the lookup entirely.
        rejectUnauthorized: false,
      },
      (res) => {
        let data = ''
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          data += chunk
          // Defensive cap so a pathological response cannot exhaust memory.
          if (data.length > 5_000_000) {
            req.destroy()
            reject(new Error('RESPONSE_TOO_LARGE'))
          }
        })
        res.on('end', () =>
          resolve({
            status: res.statusCode || 0,
            body: data,
            headers: res.headers,
          }),
        )
      },
    )

    req.on('error', reject)
    req.setTimeout(TIMEOUT_MS, () => {
      req.destroy()
      reject(new Error('TIMEOUT'))
    })

    if (body) req.write(body)
    req.end()
  })
}

/** Decode the numeric HTML entities the OCR page uses for Devanagari text. */
function decodeEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_m, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, code) =>
      String.fromCodePoint(parseInt(code, 16)),
    )
    .replace(/&nbsp;/g, ' ')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
}

function stripTags(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim()
}

/** Extract the rendered company rows from the JSF results table. */
function parseCompanies(html: string): OcrCompany[] | null {
  const tbody = html.match(
    /<tbody id="[^"]*companyDetails:tb"[^>]*>([\s\S]*?)<\/tbody>/,
  )
  if (!tbody) return null

  const rows = tbody[1].match(/<tr[\s\S]*?<\/tr>/g) || []
  return rows.map((row) => {
    const cells = (row.match(/<td[^>]*>([\s\S]*?)<\/td>/g) || []).map(stripTags)
    return {
      serialNumber: cells[0] || undefined,
      nepaliName: cells[1] || undefined,
      englishName: cells[2] || undefined,
      registrationNumber: cells[3] || undefined,
      registrationDate: cells[4] || undefined,
      companyType: cells[5] || undefined,
      address: cells[6] || undefined,
      lastCommunication: cells[7] || undefined,
    }
  })
}

/**
 * Query the OCR company registry for a registration number.
 * Exported so it can be unit-tested and reused.
 */
export async function lookupCompany(
  registrationNumber: string,
): Promise<OcrResult> {
  const checkedAt = new Date().toISOString()
  const base = {
    source: 'Office of the Company Registrar (OCR) Nepal',
    sourceUrl: OCR_URL,
    checkedAt,
    registrationNumber,
  }

  try {
    // --- Step 1: GET the form to obtain the session + ViewState ---
    const page = await request({
      host: OCR_HOST,
      path: OCR_PATH,
      method: 'GET',
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
      },
    })

    if (page.status !== 200) {
      return {
        ...base,
        state: 'UNAVAILABLE',
        errorCode: `HTTP_${page.status}`,
        message: `The OCR registry returned HTTP ${page.status}. This does not mean the company is unregistered.`,
      }
    }

    const setCookie = page.headers['set-cookie']
    const cookie = (Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [])
      .map((c) => c.split(';')[0])
      .join('; ')

    const viewState = (page.body.match(
      /name="javax\.faces\.ViewState"[^>]*value="([^"]+)"/,
    ) || [])[1]
    const formMatch = page.body.match(/<form id="(j_id[^"]+)"[^>]*action="([^"]+)"/)
    const formId = formMatch?.[1]
    // The action carries ";jsessionid=..." — posting anywhere else loses the view.
    const postPath = formMatch?.[2] || OCR_PATH
    const regInput = (page.body.match(/name="([^"]*registrationNumber)"/) || [])[1]
    const submitInput = (page.body.match(
      /<input type="submit" name="([^"]+)" value="Search"/,
    ) || [])[1]

    if (!viewState || !formId || !regInput) {
      return {
        ...base,
        state: 'UNAVAILABLE',
        errorCode: 'FORM_STRUCTURE_CHANGED',
        message:
          'The OCR search form structure has changed, so we cannot reliably query it. This does not mean the company is unregistered.',
      }
    }

    // --- Step 2: POST the same fields a browser would submit ---
    const fields = new URLSearchParams()
    fields.set(formId, formId)
    fields.set(regInput, registrationNumber)
    if (submitInput) fields.set(submitInput, 'Search')
    fields.set('javax.faces.ViewState', viewState)
    const payload = fields.toString()

    const result = await request(
      {
        host: OCR_HOST,
        path: postPath,
        method: 'POST',
        headers: {
          'User-Agent': USER_AGENT,
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(payload),
          Cookie: cookie,
          Referer: OCR_URL,
          Accept: 'text/html,application/xhtml+xml',
        },
      },
      payload,
    )

    if (result.status !== 200) {
      return {
        ...base,
        state: 'UNAVAILABLE',
        errorCode: `HTTP_${result.status}`,
        message: `The OCR registry returned HTTP ${result.status} for the search. This does not mean the company is unregistered.`,
      }
    }

    // --- Step 3: Parse the rendered results table ---
    const companies = parseCompanies(result.body)

    if (companies === null) {
      // OCR renders the results table only when there is at least one match.
      // A response that is still the working search form (it contains the
      // registration-number input and a fresh ViewState) is therefore a
      // confirmed "no record" answer from the official source. Anything else
      // is an unexpected page and must stay UNAVAILABLE.
      const isSearchForm =
        /name="[^"]*registrationNumber"/.test(result.body) &&
        /name="javax\.faces\.ViewState"/.test(result.body)
      if (isSearchForm) {
        return {
          ...base,
          state: 'NOT_FOUND',
          matchCount: 0,
          message:
            'The OCR registry returned no company for this registration number.',
        }
      }
      return {
        ...base,
        state: 'UNAVAILABLE',
        errorCode: 'UNEXPECTED_RESPONSE',
        message:
          'The OCR registry returned an unexpected response. This does not mean the company is unregistered.',
      }
    }

    if (companies.length === 0) {
      return {
        ...base,
        state: 'NOT_FOUND',
        matchCount: 0,
        message:
          'The OCR registry returned no company for this registration number.',
      }
    }

    return {
      ...base,
      state: 'LIVE',
      companies,
      matchCount: companies.length,
    }
  } catch (err) {
    const code = err instanceof Error ? err.message : 'UNKNOWN'
    return {
      ...base,
      state: 'UNAVAILABLE',
      errorCode: code === 'TIMEOUT' ? 'TIMEOUT' : 'NETWORK_ERROR',
      message:
        code === 'TIMEOUT'
          ? 'The OCR registry timed out. This does not mean the company is unregistered.'
          : 'The OCR registry could not be reached. This does not mean the company is unregistered.',
    }
  }
}

// ------------------------------------------------------------------ //
// Serverless handler                                                  //
// ------------------------------------------------------------------ //

interface ApiRequest {
  method?: string
  body?: unknown
  query?: Record<string, string | string[] | undefined>
}

interface ApiResponse {
  status: (code: number) => ApiResponse
  json: (data: unknown) => void
  setHeader: (name: string, value: string) => void
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate')

  if (req.method !== 'POST' && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  let registrationNumber = ''
  if (req.method === 'POST') {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    registrationNumber = String(
      (body as { registrationNumber?: unknown }).registrationNumber ?? '',
    ).trim()
  } else {
    const q = req.query?.registrationNumber
    registrationNumber = String(Array.isArray(q) ? q[0] : q || '').trim()
  }

  // Only digits are valid OCR registration numbers.
  if (!registrationNumber || !/^\d{1,12}$/.test(registrationNumber)) {
    res.status(400).json({
      state: 'UNAVAILABLE',
      source: 'Office of the Company Registrar (OCR) Nepal',
      sourceUrl: OCR_URL,
      checkedAt: new Date().toISOString(),
      errorCode: 'INVALID_INPUT',
      message: 'A numeric company registration number is required.',
    })
    return
  }

  const result = await lookupCompany(registrationNumber)
  res.status(200).json(result)
}