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
  async headers() {
    return [
      {
        // Only this site may use the camera (no embedded third-party frames);
        // nothing here needs the microphone or location.
        source: "/:path*",
        headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" }],
      },
      {
        // The pose model and its runtime (~10 MB) rarely change. Cache them for a
        // week, then refresh in the background. Not "immutable": the file names
        // carry no version, so an update must still reach phones.
        source: "/models/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }],
      },
    ];
  },
};

export default nextConfig;
