import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable server components and app router (default in Next.js 13+)
  experimental: {
    optimizePackageImports: ['@mui/icons-material', '@mui/material'],
  },
  // Ensure API routes are not cached
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
  // PWA-related: allow service worker
  async rewrites() {
    return [];
  },
};

export default nextConfig;
