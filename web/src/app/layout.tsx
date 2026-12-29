import type { Metadata } from "next";
import { Geist, Manrope } from "next/font/google";

import { AppProviders } from "@/shared/components/app-providers";
import { siteUrl } from "@/shared/lib/site-url";

import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: "Rumo", template: "%s | Rumo" },
  description: "Do currículo à evolução profissional.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      className={`${geist.variable} ${manrope.variable} h-full scroll-smooth`}
    >
      <body className="flex min-h-full flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
