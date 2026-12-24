import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['127.0.0.1'],
  turbopack: { root: process.cwd() },
  images: {
    localPatterns: [{ pathname: '/api/laravel-icons/*', search: '' }],
  },
};

export default nextConfig;
