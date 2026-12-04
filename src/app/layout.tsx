import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CindyTracker", template: "%s · CindyTracker" },
  description: "Count your Cindy rounds with one tap per set: 5 pull-ups, 10 push-ups, 15 air squats.",
  applicationName: "CindyTracker",
  appleWebApp: { capable: true, title: "CindyTracker", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
