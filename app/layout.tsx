import type { Metadata } from "next";
import { Patrick_Hand } from "next/font/google";
import { FloatingNotes } from "@/components/floating-notes";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// A plain, friendly handwriting font for the cassette labels.
const hand = Patrick_Hand({ weight: "400", subsets: ["latin"], variable: "--font-hand", display: "swap" });

export const metadata: Metadata = {
  // So shared links show their picture from the real address.
  metadataBase: new URL("https://sing.chiibitsu.com"),
  title: "Sign my Singer",
  description:
    "Post 30 seconds of you singing. Get signed, get fought over, and watch your value rise.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={hand.variable}>
      <body className="flex min-h-screen flex-col antialiased">
        {/* Faint floating notes behind everything, just for fun. */}
        <FloatingNotes />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
