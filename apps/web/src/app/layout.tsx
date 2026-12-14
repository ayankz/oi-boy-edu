import type { Metadata } from "next";
import { Nunito_Sans, Permanent_Marker, Recursive, Source_Code_Pro } from "next/font/google";
import "./globals.css";
import { getLocale, getTranslations } from "@/shared/i18n/index.server";
import { I18nProvider } from "@/shared/i18n";

const display = Permanent_Marker({ adjustFontFallback: false, fallback: [], weight: "400", subsets: ["latin"], variable: "--oi-display" });
const body = Recursive({ adjustFontFallback: false, fallback: [], weight: ["400", "600", "700"], subsets: ["latin"], variable: "--oi-body" });
const mono = Source_Code_Pro({ weight: ["500", "600"], subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--oi-mono", preload: false });
const exercise = Nunito_Sans({ weight: ["400", "600", "700"], subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--oi-exercise", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: "Oi-Boy Academy", description: t("Learn English at your own pace with Oi-Boy Academy.") };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${display.variable} ${body.variable} ${mono.variable} ${exercise.variable} antialiased`}>
      <body className="min-h-screen"><I18nProvider locale={locale}>{children}</I18nProvider></body>
    </html>
  );
}
