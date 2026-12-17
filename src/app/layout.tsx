import type { Metadata, Viewport } from "next";
import { Splash, splashScript } from "@/components/pwa/Splash";
import { RegisterServiceWorker } from "@/components/pwa/RegisterServiceWorker";
import { brand } from "@/lib/brand";
import { themeScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: brand.name, template: `%s · ${brand.shortName}` },
  description: brand.description,
  appleWebApp: { capable: true, title: brand.shortName, statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: brand.background,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh antialiased">
        <script dangerouslySetInnerHTML={{ __html: splashScript }} />
        <Splash />
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
