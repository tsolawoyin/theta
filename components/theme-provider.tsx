"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";

import { THEME_COOKIE, resolvedThemeColor } from "@/lib/theme-colors";

function ThemeCookieSync() {
  const { resolvedTheme } = useTheme();

  React.useEffect(() => {
    if (!resolvedTheme) return;

    const theme = resolvedTheme === "dark" ? "dark" : "light";
    document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;

    // The static viewport meta tags follow the OS preference, but the in-app
    // theme can be overridden. Point both at the resolved color so the status
    // bar always matches the canvas the user is actually looking at.
    const color = resolvedThemeColor(theme);
    for (const meta of document.querySelectorAll<HTMLMetaElement>(
      'meta[name="theme-color"]',
    )) {
      meta.setAttribute("content", color);
    }
  }, [resolvedTheme]);

  return null;
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props}>
      <ThemeCookieSync />
      {children}
    </NextThemesProvider>
  );
}
