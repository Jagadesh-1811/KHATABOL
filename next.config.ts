import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Ensure Node.js-only backend packages like firebase-admin are treated as server externals
  serverExternalPackages: ['firebase-admin', '@google-cloud/firestore', '@google-cloud/storage'],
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
  // PWA-related: rewrite /firebase-messaging-sw.js to dynamic API route
  async rewrites() {
    return [
      {
        source: '/firebase-messaging-sw.js',
        destination: '/api/firebase-messaging-sw',
      },
    ];
  },
};

export default nextConfig;
