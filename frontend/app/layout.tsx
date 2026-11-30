import type { Metadata } from "next";
import { Inter, Literata, Noto_Sans_JP, Overpass_Mono } from "next/font/google";
import "./globals.css";
import { LangProvider } from "./i18n";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const serif = Literata({ subsets: ["latin"], variable: "--font-serif", display: "swap" });
// Split into small files that load only when Japanese text is on screen.
const japanese = Noto_Sans_JP({ variable: "--font-ja", display: "swap", preload: false });
const mono = Overpass_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "TransitPulse",
  description: "How busy each Fuji Kyuko corridor hub will be this week, and who is coming. Simulated operational dataset — prototype demonstration.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${japanese.variable} ${serif.variable} ${mono.variable}`}>
      <body className="font-sans antialiased"><LangProvider>{children}</LangProvider></body>
    </html>
  );
}
