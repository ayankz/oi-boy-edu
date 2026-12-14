import type { Metadata } from "next";
import { Golos_Text, Nunito_Sans, Permanent_Marker, Recursive, Source_Code_Pro } from "next/font/google";
import "./globals.css";
import { getLocale, getTranslations } from "@/shared/i18n/index.server";
import { I18nProvider } from "@/shared/i18n";

// Load each family once. globals.css selects semantic roles through html[lang].
const logo = Permanent_Marker({ weight: "400", subsets: ["latin"], variable: "--oi-marker" });
const body = Recursive({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--oi-recursive" });
const exercise = Nunito_Sans({ weight: ["400", "600", "700"], subsets: ["latin"], variable: "--oi-nunito", preload: false });
const localized = Golos_Text({ weight: ["400", "600", "700"], subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--oi-golos", preload: false });
const mono = Source_Code_Pro({ weight: ["500", "600"], subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--oi-mono" });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  return { title: "Oi-Boy Academy", description: t("Learn English at your own pace with Oi-Boy Academy.") };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${logo.variable} ${body.variable} ${exercise.variable} ${localized.variable} ${mono.variable} antialiased`}>
      <body className="min-h-screen"><I18nProvider locale={locale}>{children}</I18nProvider></body>
    </html>
  );
}
