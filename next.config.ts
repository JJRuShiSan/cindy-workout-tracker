import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The dev badge sits over the −1 button on a phone-sized screen.
  devIndicators: false,
};

export default nextConfig;
