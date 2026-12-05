import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The dev badge sits over the −1 button on a phone-sized screen.
  devIndicators: false,
  // Dev only: let a phone on the same Wi-Fi load the dev server by the
  // computer's address (e.g. https://192.168.68.109:3000). Home networks use
  // 192.168.x.x; the address can change, so allow the whole range.
  allowedDevOrigins: ["192.168.*.*"],
};

export default nextConfig;
