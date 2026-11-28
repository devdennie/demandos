import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { Suspense, type ReactNode } from "react";

import { Shell } from "@/components/shell";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "DemandOS — Livingstone",
    template: "%s · DemandOS",
  },
  description: "Stop guessing. Start converting. Fill the gaps, not the hotspots.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB" className={`${outfit.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
          <Shell>{children}</Shell>
        </Suspense>
      </body>
    </html>
  );
}
