import type { Metadata } from "next";
import { Inter } from "next/font/google";
// Tailwind + design tokens for every route — admin, the public menu (/menu) and the themed
// website (/site). Public pages paint their own theme on top via --t-* variables.
import "../orycms/styles.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Restaurant & Café Management OS",
  description: "Orders, kitchen, tables, menu, inventory and billing for restaurants and cafés.",
  icons: { icon: "/favicon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
