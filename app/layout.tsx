import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "./thrones-design.css";

export const metadata: Metadata = {
  title: "THRONES — Create Your World",
  description: "Watch, create, play and connect on THRONES.",
  applicationName: "THRONES",
  appleWebApp: { capable: true, title: "THRONES", statusBarStyle: "black-translucent" },
  viewport: { width: "device-width", initialScale: 1, viewportFit: "cover" },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <Script
          id="google-adsense-account"
          async
          strategy="beforeInteractive"
          crossOrigin="anonymous"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9817141422139102"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
