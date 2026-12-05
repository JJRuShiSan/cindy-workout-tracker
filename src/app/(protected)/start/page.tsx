import type { Metadata } from "next";
import { StartScreen } from "@/components/start/start-screen";

export const metadata: Metadata = { title: "Start Cindy" };

/** Start + camera setup on one screen (full screen, its own navbar with the workout tabs). */
export default function StartPage() {
  return <StartScreen />;
}
