/**
 * Static export for GitHub Pages.
 * Set NEXT_PUBLIC_BASE_PATH="/REPO" when deploying to https://USERNAME.github.io/REPO/.
 * The deploy workflow sets it automatically from actions/configure-pages.
 *
 * Security headers cannot be set by GitHub Pages (static hosting), so none are
 * configured here; add them at your CDN if you front the site with one.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  reactStrictMode: true,
}

module.exports = nextConfig
