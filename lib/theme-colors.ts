export const THEME_STORAGE_KEY = "theme";
export const THEME_COOKIE = "theta-theme";
export const MANIFEST_URL = "/manifest.webmanifest";

export const THEME_COLORS = {
  // Keep in sync with --background in app/globals.css so the browser/PWA
  // status bar matches the app canvas.
  light: "#ffffff",
  dark: "#0f1316",
} as const;

export type ResolvedTheme = keyof typeof THEME_COLORS;

export function resolvedThemeColor(theme: string | undefined): string {
  return theme === "dark" ? THEME_COLORS.dark : THEME_COLORS.light;
}
