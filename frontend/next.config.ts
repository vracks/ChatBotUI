import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  async rewrites() {
    const backendUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080';
    return {
      // afterFiles: only activates when no matching API route file exists.
      // /api/chat/stream is handled by the streaming route handler instead.
      beforeFiles: [],
      afterFiles: [
        {
          source: '/api/:path*',
          destination: `${backendUrl}/api/:path*`,
        },
        {
          source: '/auth/:path*',
          destination: `${backendUrl}/auth/:path*`,
        },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
