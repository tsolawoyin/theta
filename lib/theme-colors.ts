export const THEME_STORAGE_KEY = "theme";
export const THEME_COOKIE = "qbase-theme";
export const MANIFEST_URL = "/manifest.webmanifest";

export const THEME_COLORS = {
  dark: "#0f1316",
  light: "#ffffff",
} as const;

export type ResolvedTheme = keyof typeof THEME_COLORS;

export function resolvedThemeColor(theme: string | undefined): string {
  return theme === "dark" ? THEME_COLORS.dark : THEME_COLORS.light;
}
