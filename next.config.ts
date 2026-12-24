import type { NextConfig } from 'next';
import { buildReportOnlyCsp, shouldEnforceCsp } from './lib/csp.js';

const cspHeaderKey = shouldEnforceCsp()
  ? 'Content-Security-Policy'
  : 'Content-Security-Policy-Report-Only';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  { key: 'Origin-Agent-Cluster', value: '?1' },
  { key: cspHeaderKey, value: buildReportOnlyCsp() },
];
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    const headers = process.env.NODE_ENV === 'production'
      ? [...securityHeaders, { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }]
      : securityHeaders;
    return [{ source: '/:path*', headers }];
  },
};
export default nextConfig;
