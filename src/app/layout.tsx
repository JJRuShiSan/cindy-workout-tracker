import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PhoneFrame } from "@/components/phone-frame";
import { Providers } from "@/components/providers";
import { PAPER } from "@/lib/theme";
import "./globals.css";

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
    <html lang="en">
      <body>
        <Providers>
          <PhoneFrame>{children}</PhoneFrame>
        </Providers>
      </body>
    </html>
  );
}
