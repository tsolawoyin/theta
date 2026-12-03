/// <reference lib="esnext" />
/// <reference lib="webworker" />

import {
  CacheFirst,
  CacheableResponsePlugin,
  ExpirationPlugin,
  NetworkFirst,
  Serwist,
  StaleWhileRevalidate,
  type PrecacheEntry,
  type SerwistGlobalConfig,
} from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const DAY = 24 * 60 * 60;
const STATIC_CACHE_MAX_AGE = 30 * DAY;
const PAGE_CACHE_MAX_AGE = DAY;
const BANK_CACHE_MAX_ENTRIES = 24;

const PAGE_CACHE_NAMES = [
  "pages",
  "pages-rsc",
  "pages-rsc-prefetch",
  "others",
  "bank-rsc",
] as const;

function isRsc(request: Request) {
  return request.headers.get("RSC") === "1";
}

function isAppGet({
  request,
  url,
  sameOrigin,
}: {
  request: Request;
  url: URL;
  sameOrigin: boolean;
}) {
  return (
    sameOrigin &&
    request.method === "GET" &&
    !url.pathname.startsWith("/api/") &&
    !url.pathname.startsWith("/auth/") &&
    !url.pathname.startsWith("/serwist/")
  );
}

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,

  runtimeCaching: [
    // Bank RSC must be checked before the generic RSC handlers. Only exact
    // bank URLs are cached, so an offline shell can never load the wrong bank.
    {
      matcher: ({ request, url, sameOrigin }) =>
        isAppGet({ request, url, sameOrigin }) &&
        isRsc(request) &&
        url.pathname.startsWith("/bank/"),
      handler: new NetworkFirst({
        cacheName: "bank-rsc",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: BANK_CACHE_MAX_ENTRIES,
            maxAgeSeconds: PAGE_CACHE_MAX_AGE,
          }),
        ],
      }),
    },

    {
      matcher: ({ request }) => request.destination === "style",
      handler: new StaleWhileRevalidate({
        cacheName: "styles",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 50,
            maxAgeSeconds: STATIC_CACHE_MAX_AGE,
          }),
        ],
      }),
    },

    {
      matcher: ({ request }) => request.destination === "script",
      handler: new StaleWhileRevalidate({
        cacheName: "scripts",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 50,
            maxAgeSeconds: STATIC_CACHE_MAX_AGE,
          }),
        ],
      }),
    },

    {
      matcher: ({ request }) => request.destination === "font",
      handler: new CacheFirst({
        cacheName: "fonts",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 30,
            maxAgeSeconds: 365 * DAY,
          }),
        ],
      }),
    },

    {
      matcher: ({ request }) => request.destination === "image",
      handler: new CacheFirst({
        cacheName: "images",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 100,
            maxAgeSeconds: STATIC_CACHE_MAX_AGE,
          }),
        ],
      }),
    },

    {
      matcher: ({ request, url, sameOrigin }) =>
        isAppGet({ request, url, sameOrigin }) &&
        isRsc(request) &&
        request.headers.get("Next-Router-Prefetch") === "1",
      handler: new NetworkFirst({
        cacheName: "pages-rsc-prefetch",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 32,
            maxAgeSeconds: PAGE_CACHE_MAX_AGE,
          }),
        ],
      }),
    },

    {
      matcher: ({ request, url, sameOrigin }) =>
        isAppGet({ request, url, sameOrigin }) && isRsc(request),
      handler: new NetworkFirst({
        cacheName: "pages-rsc",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 32,
            maxAgeSeconds: PAGE_CACHE_MAX_AGE,
          }),
        ],
      }),
    },

    {
      matcher: ({ request, url, sameOrigin }) =>
        isAppGet({ request, url, sameOrigin }) &&
        request.destination === "document",
      handler: new NetworkFirst({
        cacheName: "pages",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 32,
            maxAgeSeconds: PAGE_CACHE_MAX_AGE,
          }),
        ],
      }),
    },

    {
      matcher: ({ request, url, sameOrigin }) =>
        isAppGet({ request, url, sameOrigin }),
      handler: new NetworkFirst({
        cacheName: "others",
        plugins: [
          new CacheableResponsePlugin({ statuses: [0, 200] }),
          new ExpirationPlugin({
            maxEntries: 32,
            maxAgeSeconds: PAGE_CACHE_MAX_AGE,
          }),
        ],
      }),
    },
  ],

  fallbacks: {
    entries: [
      {
        url: "/offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();

self.addEventListener("message", (event) => {
  if (event.data?.type !== "CLEAR_PAGE_CACHES") {
    return;
  }

  event.waitUntil(
    Promise.all(PAGE_CACHE_NAMES.map((name) => caches.delete(name))).then(() => {
      event.ports[0]?.postMessage("cleared");
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all(PAGE_CACHE_NAMES.map((name) => caches.delete(name))),
  );
});
