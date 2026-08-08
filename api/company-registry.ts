// Vercel serverless function: /api/company-registry
//
// OCR (Office of Company Registrar) company registration verification.
//
// Investigation of https://application.ocr.gov.np/faces/CompanyDetails.jsp
// shows the company search is a server-side JavaServer Faces (JSF) 1.2 /
// RichFaces 3.2.2 application. Its "Search Company by Registration Number"
// form:
//
//   - is an HTML form POST to /faces/CompanyDetails.jsp;jsessionid=...
//   - requires a `javax.faces.ViewState` hidden field returned in the page
//   - requires a JSESSIONID session cookie obtained from the GET
//   - the raw page also includes anti-back-button JS and a `window.history`
//     guard, and the actual result rendering depends on RichFaces AJAX
//   - the TLS certificate is self-signed (fails standard certificate
//     verification) which itself blocks a normal programmatic request.
//
// Replicating this reliably server-side would require maintaining a JSF
// session (cookie + ViewState + component tree state) and executing
// RichFaces AJAX, which is fragile and frequently returns partial/obfuscated
// HTML. Per the project's strict rules we do NOT attempt to bypass session,
// anti-back-button, or certificate restrictions.
//
// Therefore this adapter truthfully returns UNAVAILABLE with a clear
// explanation and the manual source link. It never fabricates a company
// result and never treats "we cannot automate this" as "company not found".

interface VercelRequest {
  method?: string
  body?: unknown
}

interface VercelResponse {
  status(code: number): VercelResponse
  json(data: unknown): void
  end(): void
  setHeader(name: string, value: string): void
}

const OCR_PORTAL_URL = 'https://application.ocr.gov.np/faces/CompanyDetails.jsp'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' })
  }

  const body = (req.body || {}) as Record<string, unknown>
  const { registrationNumber } = body as { registrationNumber?: string }

  if (
    !registrationNumber ||
    typeof registrationNumber !== 'string' ||
    !registrationNumber.trim()
  ) {
    return res.status(400).json({
      state: 'UNAVAILABLE',
      source: 'OCR',
      errorCode: 'INVALID_INPUT',
      message: 'A non-empty registration number is required.',
      sourceUrl: OCR_PORTAL_URL,
    })
  }

  // Honest UNAVAILABLE due to the JSF session requirement + self-signed cert.
  return res.status(200).json({
    state: 'UNAVAILABLE',
    source: 'OCR',
    registrationNumber: registrationNumber.trim(),
    errorCode: 'SESSION_REQUIRED',
    message:
      'The official OCR company search requires a JavaServer Faces browser session (session cookie + ViewState) and its certificate does not verify for programmatic requests. Check the registration manually at ' +
      OCR_PORTAL_URL +
      '. This does not mean the registration is invalid.',
    sourceUrl: OCR_PORTAL_URL,
    checkedAt: new Date().toISOString(),
  })
}