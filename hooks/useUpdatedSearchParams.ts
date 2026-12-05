"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback } from "react";

type ParamValue = string | number | boolean | null | undefined;

type ParamUpdates = Record<string, ParamValue>;

/**
 * Updates URL search parameters without triggering
 * Next.js route navigation.
 *
 * This is especially useful with a static export where
 * dynamic URLs are handled by the static server + client.
 */
export function useUpdateSearchParams() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setParams = useCallback(
    (
      updates: ParamUpdates,
      options?: {
        replace?: boolean;
        scroll?: boolean;
      },
    ) => {
      const params = new URLSearchParams(searchParams.toString());

      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === undefined || value === "") {
          params.delete(key);
        } else {
          params.set(key, String(value));
        }
      });

      const queryString = params.toString();

      const newUrl = queryString ? `${pathname}?${queryString}` : pathname;

      const { replace = true, scroll = false } = options ?? {};

      if (replace) {
        window.history.replaceState(null, "", newUrl);
      } else {
        window.history.pushState(null, "", newUrl);
      }
      window.dispatchEvent(new Event("locationchange"));

      if (scroll) {
        window.scrollTo(0, 0);
      }
    },
    [pathname, searchParams],
  );

  const getParam = useCallback(
    (key: string) => searchParams.get(key),
    [searchParams],
  );

  return {
    setParams,
    getParam,
    searchParams,
  };
}