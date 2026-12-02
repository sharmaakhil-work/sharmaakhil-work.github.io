import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://sharmaakhil-work.github.io"),
  title: "Akhil Sharma | Senior Backend Engineer, LLM Systems",
  description:
    "Senior backend engineer, 7 years. Agents, retrieval, evals and LLM cost engineering in production, plus billing-grade correctness. Case studies from production.",
  openGraph: {
    title: "Akhil Sharma | Senior Backend Engineer, LLM Systems",
    description: "Production LLM systems, built like billing systems. Case studies from production.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      <body className="min-h-[100dvh] font-sans">{children}</body>
    </html>
  );
}
