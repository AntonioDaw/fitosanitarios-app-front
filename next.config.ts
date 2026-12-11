import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    localPatterns: [{ pathname: '/api/laravel-icons/*', search: '' }],
  },
};

export default nextConfig;
