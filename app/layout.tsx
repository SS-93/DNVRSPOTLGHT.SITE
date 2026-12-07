import type { Metadata, Viewport } from "next";
import { Inter, Baloo_2, Anton } from "next/font/google";
import "@fontsource-variable/geist-mono";
import { org } from "@/config/organization";
import SiteBackground from "@/components/site/SiteBackground";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Chunky/rounded, closer to the logos' sticker-badge type than the previous
// classical serif (Cinzel) — see components/ui/Eyebrow.tsx and SESSION_NOTES.
const baloo = Baloo_2({
  subsets: ["latin"],
  variable: "--font-baloo",
  weight: ["500", "600", "700", "800"],
  display: "swap",
});
const anton = Anton({ subsets: ["latin"], variable: "--font-anton", weight: "400", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export const metadata: Metadata = {
  metadataBase: new URL(`https://${org.domain}`),
  title: {
    default: `${org.name} — ${org.tagline}`,
    template: `%s · ${org.name}`,
  },
  description: org.description,
  openGraph: {
    title: `${org.name} — ${org.tagline}`,
    description: org.description,
    url: `https://${org.domain}`,
    siteName: org.name,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${baloo.variable} ${anton.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col overflow-x-clip bg-background text-white">
        {/* Mounted once, fixed behind every page — see SiteBackground.tsx for
            why it never needs remounting per-route and how it stays behind
            every component's own opaque surface. */}
        <SiteBackground />
        {children}
      </body>
    </html>
  );
}
