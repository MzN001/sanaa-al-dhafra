// Static export for Capacitor (./out). Cross-platform way to set MOBILE_EXPORT=1.
// Set NEXT_PUBLIC_API_BASE_URL (e.g. in .env.production.local) to the deployed
// server build's origin so the app can reach /api/ai/*; see .env.example.
import { spawnSync } from "node:child_process";

const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, MOBILE_EXPORT: "1" },
});
process.exit(result.status ?? 1);
