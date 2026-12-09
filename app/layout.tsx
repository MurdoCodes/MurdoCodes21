import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-space-grotesk",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-jetbrains-mono",
});

// Absolute base for link previews. Set NEXT_PUBLIC_SITE_URL once you have a
// custom domain; on Vercel it otherwise uses the project's production URL.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Lidel Kim B Daddie | MurdoCodes Portfolio",
  description:
    "MurdoCodes Portfolio: Full Stack Developer with 10+ years of experience, now AI-first and training in AI engineering. Building scalable SaaS, React Native apps & automation with TypeScript & Node.js.",
  openGraph: {
    title: "Lidel Kim B Daddie | MurdoCodes Portfolio",
    description:
      "AI-first Full Stack Developer with 10+ years of experience in SaaS, automation & AI-powered apps.",
    type: "profile",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lidel Kim B Daddie | MurdoCodes Portfolio",
    description: "AI-first Full Stack Developer with 10+ years of experience in SaaS, automation & AI-powered apps.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-bg text-text font-sans antialiased">{children}</body>
    </html>
  );
}
