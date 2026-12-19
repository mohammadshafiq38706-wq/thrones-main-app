import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "THRONES — Create Your World",
  description: "Video, Social and Gaming Platform",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
