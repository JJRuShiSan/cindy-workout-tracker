import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import type { ReactNode } from "react";
import { PhoneFrame } from "@/components/phone-frame";
import { Providers } from "@/components/providers";
import { PAPER } from "@/lib/theme";
import "./globals.css";

/** Main font, self-hosted by Next at build time (no request to Google from the browser). */
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { default: "CindyTracker", template: "%s · CindyTracker" },
  description: "Hands-free rep counting for the Cindy workout.",
  appleWebApp: { capable: true, title: "CindyTracker", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: PAPER,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={figtree.variable}>
      <body>
        <Providers>
          <PhoneFrame>{children}</PhoneFrame>
        </Providers>
      </body>
    </html>
  );
}
