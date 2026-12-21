import { RIVA_LOADING_BOOTSTRAP_SCRIPT } from "../../design-system/RivaLoading";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./providers";
import { THEME_BOOTSTRAP_SCRIPT } from "@/lib/theme/ThemeProvider";
import { ServiceWorkerRegistration } from "./ServiceWorkerRegistration";
import { LiquidLensInstaller } from "./LiquidLensInstaller";

// Keep the font variables on html, where the locale-specific UI stacks resolve.
const ibmPlexSans = localFont({
  src: [
    { path: "../../design-system/fonts/IBMPlexSans-400.woff2", weight: "400" },
    { path: "../../design-system/fonts/IBMPlexSans-500.woff2", weight: "500" },
    { path: "../../design-system/fonts/IBMPlexSans-600.woff2", weight: "600" },
    { path: "../../design-system/fonts/IBMPlexSans-700.woff2", weight: "700" },
  ],
  variable: "--font-ibm-plex-sans",
  display: "swap",
});
const jetbrainsMono = localFont({
  src: "../../design-system/fonts/JetBrainsMono.woff2",
  weight: "100 800",
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RIVA Web",
  description: "RIVA — talk to your books",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

/**
 * Mobile viewport. `viewportFit: "cover"` lets content extend under the notch
 * and home indicator so the floating Liquid Glass navigation can sit flush with
 * the bottom edge; every fixed element is then responsible for its own
 * `env(safe-area-inset-*)` padding (see `MobileTabBar` and `ChatInput`).
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#F7F7F3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${ibmPlexSans.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* Sets .dark on <html> before paint so there's no light->dark flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: RIVA_LOADING_BOOTSTRAP_SCRIPT }} />
      </head>
      <body className="font-sans">
        <Providers>{children}</Providers>
        <ServiceWorkerRegistration />
        <LiquidLensInstaller />
      </body>
    </html>
  );
}