import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";

import { createSerwistRoute } from "@serwist/turbopack";
// If you are using Next.js versions older than 15.0.0, add the
// `nextConfig` option so that Serwist can configure the service
// worker according to your options. Serwist 10 and newer will
// only support Next.js 15.0.0 and above.
// import nextConfig from "$cwd/next.config.mjs";

// This is optional!
// A revision helps Serwist version a precached page. This
// avoids outdated precached responses being used. Using
// `git rev-parse HEAD` might not the most efficient way
// of determining a revision, however. You may prefer to use
// the hashes of every extra file you precache.
const gitResult = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" });
const gitRevision = gitResult.status === 0 ? gitResult.stdout.trim() : "";
const hash = createHash("sha256").update(gitRevision);

for (const file of ["app/manifest.ts", "app/manifest.json"]) {
  // These are build-time revision inputs only; they should not be traced into
  // the deployed server output.
  if (existsSync(/*turbopackIgnore: true*/ file)) {
    hash.update(readFileSync(/*turbopackIgnore: true*/ file));
  }
}

hash.update(readFileSync("app/offline/page.tsx"));
const revision = hash.digest("hex");

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  additionalPrecacheEntries: [{ url: "/offline", revision }],
  swSrc: "app/sw.ts",
  // nextConfig,
  // If set to `false`, Serwist will attempt to use `esbuild-wasm`.
  useNativeEsbuild: true,
});
