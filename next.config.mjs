import { join } from 'node:path';

process.env.DATA_DIR ??= join(import.meta.dirname, '.data');
const dev = process.env.NODE_ENV === 'development';
const csp = ["default-src 'self'", "script-src 'self' 'unsafe-inline'" + (dev ? " 'unsafe-eval'" : ''), "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https://images.unsplash.com", "font-src 'self'", "connect-src 'self'", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-src https://www.google.com", "frame-ancestors 'none'"].join('; ');
/** @type {import('next').NextConfig} */
export default {
  poweredByHeader: false,
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
  outputFileTracingIncludes: { '/**': ['./node_modules/@electric-sql/pglite/dist/*.{wasm,data}'] },
  outputFileTracingExcludes: { '/**': ['./public/**', './.data/**', './scripts/**', './docs/**'] },
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  headers: async () => [
    { source: '/:path*', headers: [{ key: 'Content-Security-Policy', value: csp }, { key: 'X-Content-Type-Options', value: 'nosniff' }, { key: 'X-Frame-Options', value: 'DENY' }, { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }, { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }, { key: 'Strict-Transport-Security', value: 'max-age=31536000' }] },
    { source: '/ferramentas/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
  ],
};
