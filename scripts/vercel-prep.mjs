// Vercel build step: the API route handlers are named `route.api.ts` so the
// mobile static export can skip them (see next.config.ts). Vercel's Next.js
// builder expects the standard `route.ts` name, so rename them for that build
// only. Runs on Vercel's build machine; never changes the repository.
import { readdirSync, renameSync, statSync } from "node:fs";
import { join } from "node:path";

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name === "route.api.ts") renameSync(p, join(dir, "route.ts"));
  }
}
walk("app");
console.log("vercel-prep: API routes renamed to route.ts");
