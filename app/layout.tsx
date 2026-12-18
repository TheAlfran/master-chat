import type { Metadata } from "next";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeScript } from "@/components/atoms/ThemeScript/ThemeScript";
import "./globals.css";

/** Headings, brand and section titles, avatars. */
const display = Plus_Jakarta_Sans({
  variable: "--font-display-face",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
});

/** Messages and UI body copy (variable font, 400–700). */
const body = DM_Sans({
  variable: "--font-body-face",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Master Chat",
  description: "Minimal group chat",
  appleWebApp: {
    capable: true,
    title: "Master Chat",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: the theme script sets inline styles on <html> before React hydrates.
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full flex flex-col font-body">{children}</body>
    </html>
  );
}
