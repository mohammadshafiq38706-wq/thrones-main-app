import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import PageBuilderPreviewBridge from "./components/PageBuilderPreviewBridge";

export const metadata: Metadata = {
  title: "THRONES — Create Your World",
  description: "Video, Social and Gaming Platform",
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
      <body><PageBuilderPreviewBridge />{children}</body>
    </html>
  );
}
