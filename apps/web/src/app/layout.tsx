import type { Metadata } from "next";
import { Permanent_Marker, Recursive, Source_Code_Pro } from "next/font/google";
import "./globals.css";

const display = Permanent_Marker({ weight: "400", subsets: ["latin"], variable: "--oi-display" });
const body = Recursive({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--oi-body" });
const mono = Source_Code_Pro({ weight: ["500", "600"], subsets: ["latin"], variable: "--oi-mono" });

export const metadata: Metadata = { title: "Oi-Boy Academy" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable} antialiased`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
