import { cookies } from "next/headers";
import type { MetadataRoute } from "next";

import { THEME_COOKIE, THEME_COLORS } from "@/lib/theme-colors";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const cookieStore = await cookies();
  const theme = cookieStore.get(THEME_COOKIE)?.value;
  const color =
    theme === "light" ? THEME_COLORS.light : THEME_COLORS.dark;

  return {
    id: "/",
    name: "Qbase",
    short_name: "Qbase",
    description: "Build question banks, share them, and study from them.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    theme_color: color,
    background_color: color,
    lang: "en",
    categories: ["education", "productivity"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "New bank",
        short_name: "New",
        url: "/new",
        icons: [
          {
            src: "/icon-48.png",
            sizes: "48x48",
            type: "image/png",
          },
        ],
      },
      {
        name: "Browse banks",
        short_name: "Browse",
        url: "/banks/browse",
        icons: [
          {
            src: "/icon-48.png",
            sizes: "48x48",
            type: "image/png",
          },
        ],
      },
    ],
  };
}
