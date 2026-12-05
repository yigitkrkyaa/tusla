import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { APP_DESCRIPTION, APP_NAME, APP_TAGLINE, getSiteUrl } from "@/lib/config";
import { Header } from "@/components/Header";
import { SettingsProvider } from "@/components/SettingsProvider";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

const mono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${APP_NAME} – ${APP_TAGLINE}`,
    template: `%s – ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  keywords: ["yazma hızı testi", "wpm", "klavye", "türkçe", "on parmak", "typing test"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: APP_NAME,
    title: `${APP_NAME} – ${APP_TAGLINE}`,
    description: APP_DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: `${APP_NAME} – ${APP_TAGLINE}`, description: APP_DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#1f2228",
  width: "device-width",
  initialScale: 1,
};

const themeScript = `try{var s=JSON.parse(localStorage.getItem("tusla:settings")||"{}");var t=["dark","light","sepia","contrast"].indexOf(s.theme)>-1?s.theme:"dark";var f=["small","medium","large"].indexOf(s.fontSize)>-1?s.fontSize:"medium";document.documentElement.dataset.theme=t;document.documentElement.dataset.fontSize=f;}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" data-theme="dark" data-font-size="medium" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${mono.variable} min-h-screen antialiased`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-main focus:px-3 focus:py-1 focus:text-bg">
          İçeriğe geç
        </a>
        <SettingsProvider>
          <Header />
          <main id="main" className="mx-auto w-full max-w-5xl px-4 pb-16">
            {children}
          </main>
        </SettingsProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
