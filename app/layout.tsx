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
    title: "VLADBOT Accounting — Non-Overlapping Menu",
    description: "A mobile VLADBOT accounting sheet with a stable three-zone settings drawer that never covers its controls.",
    openGraph: {
      title: "VLADBOT Accounting — Non-Overlapping Menu",
      description: "A stable mobile settings drawer with separate header, scrolling controls, and footer action.",
      type: "website",
      images: [{ url: `${origin}/og.png`, width: 1716, height: 916, alt: "VLADBOT all-period accounting sheet" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "VLADBOT Accounting — Non-Overlapping Menu",
      description: "A stable mobile settings drawer with separate header, scrolling controls, and footer action.",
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
