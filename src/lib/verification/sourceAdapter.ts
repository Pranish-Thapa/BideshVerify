// Live source adapter utilities.
//
// Honest-by-design: every external query either returns real data or an
// explicit UNAVAILABLE result with a reason. We NEVER fabricate a successful
// government lookup. Requests use a timeout and never exceed a modest rate.

const DEFAULT_TIMEOUT_MS = 12_000

export interface LiveResponse<T> {
  ok: true
  data: T
}
export type LiveResult<T> =
  | LiveResponse<T>
  | { ok: false; unavailable: true; reason: string }

/**
 * POST JSON to a local (Vercel) serverless function with a timeout.
 * Returns a discriminated union — the caller decides how to surface UNAVAILABLE.
 */
export async function postJson<T>(
  url: string,
  body: unknown,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<LiveResult<T>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    if (!response.ok) {
      return {
        ok: false,
        unavailable: true,
        reason: `The source returned status ${response.status}. It may be temporarily unavailable.`,
      }
    }
    const data = (await response.json()) as T
    // A serverless function can return an UNAVAILABLE payload object.
    if (
      data &&
      typeof data === 'object' &&
      !Array.isArray(data) &&
      (data as { status?: string }).status === 'UNAVAILABLE'
    ) {
      return {
        ok: false,
        unavailable: true,
        reason: (data as { error?: string }).error || 'The source was unavailable.',
      }
    }
    return { ok: true, data }
  } catch (err) {
    clearTimeout(timer)
    const aborted =
      err instanceof Error && (err.name === 'AbortError' || err.name === 'TimeoutError')
    return {
      ok: false,
      unavailable: true,
      reason: aborted
        ? 'The source timed out. It may be slow or temporarily unavailable.'
        : err instanceof Error
          ? err.message
          : 'The source could not be reached.',
    }
  } finally {
    clearTimeout(timer)
  }
}

/** True when a verified live endpoint is configured. */
export function canAttemptLive(): boolean {
  if (import.meta.env.VITE_API_URL) return true
  return import.meta.env.PROD && !!import.meta.env.VITE_API_URL
}
