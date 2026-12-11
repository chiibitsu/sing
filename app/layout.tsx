import type { Metadata } from "next";
import { FloatingNotes } from "@/components/floating-notes";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sign my Singer",
  description:
    "Post 30 seconds of you singing. Get signed, get fought over, and watch your value rise.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        {/* Faint floating notes behind everything, just for fun. */}
        <FloatingNotes />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
