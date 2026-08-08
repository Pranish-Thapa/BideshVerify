var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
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
function devApiRoutes() {
    return {
        name: 'bidhesh-dev-api',
        apply: 'serve',
        configureServer: function (server) {
            server.middlewares.use(function (req, res, next) {
                void serveApi(server, req, res, next);
            });
        },
    };
}
function readBody(req) {
    return new Promise(function (resolve) {
        var raw = '';
        req.on('data', function (chunk) {
            raw += chunk;
        });
        req.on('end', function () { return resolve(raw); });
        req.on('error', function () { return resolve(''); });
    });
}
function serveApi(server, req, res, next) {
    return __awaiter(this, void 0, void 0, function () {
        var url, _a, pathname, _b, search, route, file, raw, body, query, shim, mod, handler, err_1;
        return __generator(this, function (_c) {
            switch (_c.label) {
                case 0:
                    url = req.url || '';
                    if (!url.startsWith('/api/'))
                        return [2 /*return*/, next()];
                    _a = url.split('?'), pathname = _a[0], _b = _a[1], search = _b === void 0 ? '' : _b;
                    route = pathname.replace('/api/', '').replace(/[^a-zA-Z0-9-_]/g, '');
                    file = path.resolve(process.cwd(), 'api', "".concat(route, ".ts"));
                    if (!route || !fs.existsSync(file))
                        return [2 /*return*/, next()];
                    return [4 /*yield*/, readBody(req)];
                case 1:
                    raw = _c.sent();
                    body = {};
                    try {
                        body = raw ? JSON.parse(raw) : {};
                    }
                    catch (_d) {
                        body = raw;
                    }
                    query = {};
                    new URLSearchParams(search).forEach(function (value, key) {
                        query[key] = value;
                    });
                    shim = {
                        status: function (code) {
                            res.statusCode = code;
                            return shim;
                        },
                        json: function (data) {
                            res.setHeader('Content-Type', 'application/json');
                            res.end(JSON.stringify(data));
                        },
                        setHeader: function (name, value) {
                            res.setHeader(name, value);
                        },
                    };
                    _c.label = 2;
                case 2:
                    _c.trys.push([2, 5, , 6]);
                    return [4 /*yield*/, server.ssrLoadModule(file)];
                case 3:
                    mod = _c.sent();
                    handler = mod
                        .default;
                    if (typeof handler !== 'function')
                        return [2 /*return*/, next()];
                    return [4 /*yield*/, handler({ method: req.method, body: body, query: query }, shim)];
                case 4:
                    _c.sent();
                    return [3 /*break*/, 6];
                case 5:
                    err_1 = _c.sent();
                    res.statusCode = 500;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({
                        errorCode: 'DEV_API_ERROR',
                        message: err_1 instanceof Error ? err_1.message : String(err_1),
                    }));
                    return [3 /*break*/, 6];
                case 6: return [2 /*return*/];
            }
        });
    });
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
                manualChunks: function (id) {
                    if (!id.includes('node_modules'))
                        return undefined;
                    if (id.includes('firebase') || id.includes('@firebase')) {
                        return 'vendor-firebase';
                    }
                    if (id.includes('tesseract'))
                        return 'vendor-ocr';
                    if (id.includes('pdfjs'))
                        return 'vendor-pdf';
                    if (id.includes('recharts') || id.includes('d3-')) {
                        return 'vendor-charts';
                    }
                    // Keep the whole React ecosystem in one chunk. `scheduler` and
                    // `@remix-run/router` are internal dependencies of react-dom and
                    // react-router — separating them creates a circular chunk graph.
                    if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler|react-is|use-sync-external-store)[\\/]/.test(id) ||
                        id.includes('@remix-run')) {
                        return 'vendor-react';
                    }
                    return 'vendor';
                },
            },
        },
        // Individual chunks are now well under this; keeps the warning meaningful.
        chunkSizeWarningLimit: 600,
    },
});
