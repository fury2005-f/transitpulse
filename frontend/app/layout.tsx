import type { Metadata } from "next";
import { Barlow, Barlow_Semi_Condensed, Overpass_Mono } from "next/font/google";
import Sidebar from "./components/Sidebar";
import "./globals.css";

const sans = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
const display = Barlow_Semi_Condensed({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });
const mono = Overpass_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "TransitPulse Shuttles",
  description: "Airport shuttle demand, vans and drivers for the week. All data is synthetic.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body className="font-sans antialiased">
        <Sidebar />
        <div className="lg:pl-56">{children}</div>
      </body>
    </html>
  );
}

