import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  return {
    title: "VLADBOT Accounting — Compact Locked Mobile",
    description: "A compact iPhone-focused VLADBOT accounting sheet locked inside its app frame.",
    openGraph: {
      title: "VLADBOT Accounting — Compact Locked Mobile",
      description: "A compact mobile accounting interface with slim rows, tight columns, frozen product identity, and contained scrolling.",
      type: "website",
      images: [{ url: `${origin}/og.png`, width: 1716, height: 916, alt: "VLADBOT all-period accounting sheet" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "VLADBOT Accounting — Compact Locked Mobile",
      description: "A compact mobile accounting interface with slim rows, tight columns, frozen product identity, and contained scrolling.",
      images: [`${origin}/og.png`],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
