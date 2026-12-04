import { Suspense } from "react";
import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { IBM_Plex_Mono, IBM_Plex_Sans, Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import AppProvider from "@/app/provider/app-provider";
import AuthProvider from "@/user/provider/user-provider";
import AppSidebar from "@/components/shared/app-sidebar";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  MANIFEST_URL,
  THEME_COLORS,
  THEME_COOKIE,
  THEME_STORAGE_KEY,
} from "@/lib/theme-colors";

// The theme color is read from a cookie, so the document shell must render at
// request time instead of being prerendered with a device-dependent color.
export const instant = false;

const APP_NAME = "Qbase";
const APP_DEFAULT_TITLE = "Qbase";
const APP_TITLE_TEMPLATE = "%s - Qbase";
const APP_DESCRIPTION = "Build question banks, share them, and study from them.";

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-plex-mono",
});

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

// Mirrors the saved theme into a cookie before paint so the manifest served on
// the next launch uses the right colors. It must not touch <head> nodes: those
// are owned by React, and mutating them during hydration breaks the router.
const themeCookieScript = `
(function () {
  try {
    var stored = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
    var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    var theme = stored === "dark" || stored === "light"
      ? stored
      : (prefersDark ? "dark" : "light");
    document.cookie = ${JSON.stringify(THEME_COOKIE)} + "=" + theme + "; path=/; max-age=31536000; samesite=lax";
  } catch (error) {}
})();
`;

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: APP_DEFAULT_TITLE,
    template: APP_TITLE_TEMPLATE,
  },
  description: APP_DESCRIPTION,
  manifest: MANIFEST_URL,
  icons: {
    icon: [
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/icon-48.png",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: APP_DEFAULT_TITLE,
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: {
      default: APP_DEFAULT_TITLE,
      template: APP_TITLE_TEMPLATE,
    },
    description: APP_DESCRIPTION,
  },
};

const viewportBase: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export async function generateViewport(): Promise<Viewport> {
  const cookieJar = await cookies();
  const theme = cookieJar.get(THEME_COOKIE)?.value;
  const selectedTheme = theme === "dark" || theme === "light" ? theme : null;

  return {
    ...viewportBase,
    themeColor: selectedTheme
      ? THEME_COLORS[selectedTheme]
      : [
          { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
          { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
        ],
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        "font-sans",
        bricolageGrotesque.variable,
        figtree.variable,
      )}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeCookieScript }} />
      </head>
      <body className="min-h-dvh flex flex-col">
        <Suspense fallback={null}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <AppProvider>
              <AuthProvider>
                <TooltipProvider>
                  <SerwistProvider
                    swUrl="/serwist/sw.js"
                    disable={process.env.NODE_ENV !== "production"}
                    reloadOnOnline={false}
                  >
                    <Suspense fallback={null}>
                      <AppSidebar />
                    </Suspense>
                    {children}
                    <Toaster />
                  </SerwistProvider>
                </TooltipProvider>
              </AuthProvider>
            </AppProvider>
          </ThemeProvider>
        </Suspense>
      </body>
    </html>
  );
}
