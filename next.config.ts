import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "http://192.168.88.15:3000",
    "192.168.88.15",
    "http://localhost:3000",
  ],
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
