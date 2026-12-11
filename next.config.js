/** @type {import('next').NextConfig} */

const securityHeaders = [
  { key: 'X-Content-Type-Options',  value: 'nosniff' },
  { key: 'X-Frame-Options',         value: 'DENY' },
  { key: 'X-XSS-Protection',        value: '1; mode=block' },
  { key: 'Referrer-Policy',          value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy',       value: 'camera=(), microphone=(), geolocation=()' },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://va.vercel-scripts.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "media-src 'self' https://media.terraformlore.xyz",
      "font-src 'self' data: https://fonts.gstatic.com",
      "connect-src 'self' https://vitals.vercel-insights.com https://va.vercel-scripts.com",
      "frame-src 'self' https://tokens.mathcastles.xyz https://player.vimeo.com",
      "frame-ancestors 'none'",
    ].join('; '),
  },
];

// The notable dreams' renders (public/dreams/<slug>.html, read from chain by
// scripts/build-dreams.mjs) are self-contained: one inline script, one inline style,
// data: fonts. Only this site may frame them, and they may load nothing. Listed after
// the site-wide rule, so these values win for the same keys.
const dreamRenderHeaders = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'none'",
      "script-src 'unsafe-inline'",
      "style-src 'unsafe-inline'",
      'font-src data:',
      'img-src data:',
      "frame-ancestors 'self'",
    ].join('; '),
  },
];

const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/dreams/:file([a-z0-9-]+\\.html)',
        headers: dreamRenderHeaders,
      },
    ];
  },
};

module.exports = nextConfig;
