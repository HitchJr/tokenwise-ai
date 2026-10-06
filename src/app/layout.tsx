import type { Metadata } from "next";
// Self-hosted fonts: no request to Google, works offline and is GDPR-friendly.
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import { SITE } from "@/config/site";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SITE.name} — What AI can do for your business, and what it costs`,
  description:
    "A plain-English guide to AI for companies: how it works, where it saves money, how tokens are priced — plus a free estimator for your own use case.",
  openGraph: {
    title: SITE.name,
    description: SITE.tagline,
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
