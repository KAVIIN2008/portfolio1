import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kavin S — Creative Developer",
  description: "The digital portfolio of Kavin S, built with a little extra energy.",
};

export const viewport: Viewport = {
  themeColor: "#050805",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}