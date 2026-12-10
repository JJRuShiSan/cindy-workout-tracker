import type { Metadata, Viewport } from "next";
import { DM_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { PhoneFrame } from "@/components/phone-frame";
import { Providers } from "@/components/providers";
import { PRIMARY } from "@/lib/theme";
import "./globals.css";

/** The only font (design system): DM Sans SemiBold, self-hosted by Next at build time. */
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["600"], variable: "--font-dm-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: "CindyScore", template: "%s · CindyScore" },
  description: "Hands-free rep counting for the Cindy workout.",
  appleWebApp: { capable: true, title: "CindyScore", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: PRIMARY,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body>
        <Providers>
          <PhoneFrame>{children}</PhoneFrame>
        </Providers>
      </body>
    </html>
  );
}
