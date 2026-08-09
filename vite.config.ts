import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'

/**
 * Run the serverless functions in `api/` during `npm run dev`.
 *
 * In production these files are deployed as serverless endpoints, but the Vite
 * dev server knows nothing about them: a request to `/api/verify-ocr` used to
 * fall through to index.html, so the client parsed HTML as JSON and every live
 * lookup (OCR, DoFE lot, agency, salary) reported SOURCE UNAVAILABLE locally.
 *
 * This dev-only middleware loads the same handler module and adapts the Node
 * request/response to the tiny `{ status().json() }` shape the handlers expect.
 */
function devApiRoutes(): Plugin {
  return {
    name: 'bidhesh-dev-api',
    apply: 'serve',
    /**
     * Expose non-VITE_ secrets from `.env` to the handlers below.
     *
     * Vite loads `.env` into `import.meta.env` for the client and only for
     * `VITE_`-prefixed keys; it never touches `process.env`. The functions in
     * `api/` read their secrets from `process.env` because that is what Vercel
     * provides in production, so without this they see `undefined` locally and
     * return "not configured" (this is what kept /api/chat from working).
     *
     * Only non-VITE_ keys are copied, and only when not already set, so a real
     * shell variable still wins. Dev-only: the plugin is `apply: 'serve'`.
     */
    config(_config, { mode }) {
      const env = loadEnv(mode, process.cwd(), '')
      for (const [key, value] of Object.entries(env)) {
        if (!key.startsWith('VITE_') && process.env[key] === undefined) {
          process.env[key] = value
        }
      }
    },
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        void serveApi(server, req, res, next)
      })
    },
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => resolve(raw))
    req.on('error', () => resolve(''))
  })
}

async function serveApi(
  server: ViteDevServer,
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
): Promise<void> {
  const url = req.url || ''
  if (!url.startsWith('/api/')) return next()

  const [pathname, search = ''] = url.split('?')
  const route = pathname.replace('/api/', '').replace(/[^a-zA-Z0-9-_]/g, '')
  const file = path.resolve(process.cwd(), 'api', `${route}.ts`)
  if (!route || !fs.existsSync(file)) return next()

  const raw = await readBody(req)
  let body: unknown = {}
  try {
    body = raw ? JSON.parse(raw) : {}
  } catch {
    body = raw
  }

  const query: Record<string, string> = {}
  new URLSearchParams(search).forEach((value, key) => {
    query[key] = value
  })

  const shim = {
    status(code: number) {
      res.statusCode = code
      return shim
    },
    json(data: unknown) {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(data))
    },
    setHeader(name: string, value: string) {
      res.setHeader(name, value)
    },
  }

  try {
    const mod = await server.ssrLoadModule(file)
    const handler = (mod as { default?: (rq: unknown, rs: unknown) => unknown })
      .default
    if (typeof handler !== 'function') return next()
    await handler({ method: req.method, body, query }, shim)
  } catch (err) {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        errorCode: 'DEV_API_ERROR',
        message: err instanceof Error ? err.message : String(err),
      }),
    )
  }
}

export default defineConfig({
  plugins: [react(), devApiRoutes()],
  server: {
    port: 5173,
  },
  build: {
    rollupOptions: {
      output: {
        /**
         * Split large third-party libraries into their own chunks.
         *
         * Route-level lazy loading (see src/App.tsx) already separates the
         * pages, but the vendor bundle stayed large because Firebase, PDF.js
         * and Tesseract are heavy. Grouping them means a visitor on the
         * landing page never downloads the OCR or auth code, and each chunk
         * caches independently across deploys.
         */
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined

          if (id.includes('firebase') || id.includes('@firebase')) {
            return 'vendor-firebase'
          }
          if (id.includes('tesseract')) return 'vendor-ocr'
          if (id.includes('pdfjs')) return 'vendor-pdf'
          if (id.includes('recharts') || id.includes('d3-')) {
            return 'vendor-charts'
          }
          // Keep the whole React ecosystem in one chunk. `scheduler` and
          // `@remix-run/router` are internal dependencies of react-dom and
          // react-router — separating them creates a circular chunk graph.
          if (
            /[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|react-is|use-sync-external-store)[\\/]/.test(
              id,
            ) ||
            id.includes('@remix-run')
          ) {
            return 'vendor-react'
          }
          return 'vendor'
        },
      },
    },
    // Individual chunks are now well under this; keeps the warning meaningful.
    chunkSizeWarningLimit: 600,
  },
})
