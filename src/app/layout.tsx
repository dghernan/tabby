import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Courier_Prime } from "next/font/google";
import { caprasimo, specialElite } from "@/lib/fonts";
import "./globals.css";

const barlow = Barlow_Condensed({ weight: "700", subsets: ["latin"], variable: "--font-barlow" });
const courier = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-courier" });

export const metadata: Metadata = {
  title: "tabby",
  description: "split the bill. everyone claims what they had.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fdfaf4",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // data-scroll-behavior: the landing page scrolls smoothly to its sections; route changes stay instant
    <html lang="en" className={`${barlow.variable} ${courier.variable} ${caprasimo.variable} ${specialElite.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
