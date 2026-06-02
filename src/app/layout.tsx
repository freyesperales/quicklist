import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "quicklist — shared lists, no signup",
  description:
    "Shared shopping and todo lists with a 6-letter code. No signup, no account. Codes expire in 7 days.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
