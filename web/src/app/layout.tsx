import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { I18nProvider } from "@/components/i18n-provider";
import { LiveErrors } from "@/components/live";
import { BRAND } from "@/lib/brand";
import { HOME } from "@/lib/sila/home";

const DESCRIPTION = "Все участники внешнеторговой сделки, от иностранного поставщика до таможни и банков, работают в одной экосистеме с одними проверенными данными. Документы каждой партии проверяются до прибытия товаров.";
const TITLE = `${BRAND.name.en} | Экосистема внешней торговли и таможни`;

export const metadata: Metadata = {
  // a link to the site, shared in a chat or a post, shows its card (app/opengraph-image.png) and name: the image's address
  // is the Russian site's (its own domain once it has one), whichever deployment serves the page
  metadataBase: new URL("https://sila-ru.onrender.com"),
  title: { default: TITLE, template: `%s | ${BRAND.name.en}` },
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: BRAND.name.en, title: TITLE, description: DESCRIPTION, url: "/", locale: "ru_RU" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  // what search engines may read is the server's to say (server/src/http/search.ts): the same build serves Test, hidden
  // whole, and Production, whose public pages are searched
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f5f8fc" };


// The language chosen on this device, before first paint: the page opens in it (Russian, until someone picks English)
const setLangFirst = `try{var l=localStorage.getItem("lang");if(l==="en"||l==="ru")document.documentElement.lang=l}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={HOME.language} dir="ltr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setLangFirst }} />
      </head>
      <body className="min-h-full">
        <I18nProvider>{children}<LiveErrors /></I18nProvider>
      </body>
    </html>
  );
}
