/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['firebase-admin'],
  },
  reactStrictMode: true,

  // ── Important: all pages use Firebase client SDK which cannot run at build time
  // (it requires real API keys). Disable static generation globally so pages
  // are always rendered server-side on first request instead of at build time.
  // This is the correct setting for Firebase + Next.js App Router apps.
  output: 'standalone',
};

module.exports = nextConfig;
